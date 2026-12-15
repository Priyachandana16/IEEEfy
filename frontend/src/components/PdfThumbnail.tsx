'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui';

const thumbnailCache = new Map<string, string>();

interface PdfThumbnailProps {
  pdfUrl: string;
  alt: string;
  className?: string;
}

export function PdfThumbnail({ pdfUrl, alt, className = '' }: PdfThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(() => thumbnailCache.get(pdfUrl) || null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const cached = thumbnailCache.get(pdfUrl);
    if (cached) {
      setDataUrl(cached);
      setError(false);
      return;
    }
    setDataUrl(null);
  }, [pdfUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || dataUrl) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [dataUrl]);

  useEffect(() => {
    if (!visible || dataUrl) return;
    let cancelled = false;
    let activeTask: { cancel: () => void; promise: Promise<unknown> } | null = null;

    async function renderFirstPage() {
      setError(false);
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ url: pdfUrl }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const targetWidth = Math.max(360, containerRef.current?.clientWidth || 360);
        const scale = (targetWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        // Dedicated offscreen canvas per render avoids "same canvas during multiple render()" errors
        const offscreen = document.createElement('canvas');
        offscreen.width = Math.floor(viewport.width);
        offscreen.height = Math.floor(viewport.height);
        const ctx = offscreen.getContext('2d');
        if (!ctx || cancelled) return;

        activeTask = page.render({ canvasContext: ctx, canvas: offscreen, viewport });
        await activeTask.promise;
        if (cancelled) return;

        const url = offscreen.toDataURL('image/png');
        thumbnailCache.set(pdfUrl, url);
        setDataUrl(url);
      } catch (err) {
        const name = (err as { name?: string })?.name || '';
        if (!cancelled && name !== 'RenderingCancelledException') {
          setError(true);
        }
      }
    }

    renderFirstPage();
    return () => {
      cancelled = true;
      try {
        activeTask?.cancel();
      } catch {
        // ignore cancellation errors
      }
    };
  }, [pdfUrl, visible, dataUrl]);

  return (
    <div
      ref={containerRef}
      aria-label={alt}
      className={`relative overflow-hidden rounded-[10px] border border-[var(--border)] bg-white ${className}`}
    >
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt={alt} className="block w-full object-cover object-top" />
      ) : error ? (
        <div className="flex aspect-[8.5/11] w-full items-center justify-center bg-[var(--surface-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
          Preview unavailable
        </div>
      ) : (
        <Skeleton className="aspect-[8.5/11] w-full rounded-none" />
      )}
    </div>
  );
}
