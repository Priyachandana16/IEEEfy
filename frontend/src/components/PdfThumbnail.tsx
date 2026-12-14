'use client';

import React, { useEffect, useRef, useState } from 'react';

interface PdfThumbnailProps {
  pdfUrl: string;
  alt: string;
  className?: string;
}

export function PdfThumbnail({ pdfUrl, alt, className = '' }: PdfThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    async function renderFirstPage() {
      setStatus('loading');
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ url: pdfUrl }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(260, containerRef.current?.clientWidth || 320);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (targetWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvasContext: ctx, canvas, viewport }).promise;
        if (!cancelled) setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    renderFirstPage();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, visible]);

  return (
    <div
      ref={containerRef}
      aria-label={alt}
      className={`relative overflow-hidden rounded-[10px] border border-[var(--border)] bg-white ${className}`}
    >
      {status === 'loading' && (
        <div className="aspect-[8.5/11] w-full animate-pulse bg-[var(--surface-subtle)]" />
      )}
      {status === 'error' && (
        <div className="flex aspect-[8.5/11] w-full items-center justify-center bg-[var(--surface-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
          Preview available when backend is running
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={status === 'ready' ? 'block w-full' : 'hidden'}
      />
    </div>
  );
}
