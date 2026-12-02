'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Crop, Loader2, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import { SourceMapBox } from '@/lib/types';

interface PdfSnippingCanvasProps {
  pdfUrl: string;
  sourceMap: SourceMapBox[];
  snipMode: boolean;
  activeBlockId?: string | null;
  patching: boolean;
  onPatchSubmit: (payload: {
    page_number: number;
    bounding_box: { x: number; y: number; width: number; height: number };
    user_prompt: string;
    block_id?: string;
  }) => Promise<void>;
}

interface SelectionRect {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const QUICK_CHIPS = [
  'Make more technical',
  'Shorten by 3 lines',
  'Fix column alignment',
  'Add mathematical rigor',
];

export function PdfSnippingCanvas({
  pdfUrl,
  sourceMap,
  snipMode,
  activeBlockId,
  patching,
  onPatchSubmit,
}: PdfSnippingCanvasProps) {
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.22);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState('');

  // Dragging state
  const [dragStart, setDragStart] = useState<{ page: number; x: number; y: number } | null>(null);
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [prompt, setPrompt] = useState('');

  const pageCanvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const pdfDocRef = useRef<unknown>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadPdf() {
      setLoadingPdf(true);
      setPdfError('');
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const loadingTask = pdfjs.getDocument({ url: pdfUrl });
        const doc = await loadingTask.promise;
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setPdfError(err instanceof Error ? err.message : 'Unable to render compiled PDF');
        }
      } finally {
        if (!cancelled) setLoadingPdf(false);
      }
    }
    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  useEffect(() => {
    let cancelled = false;
    async function renderPages() {
      const doc = pdfDocRef.current as {
        numPages: number;
        getPage: (n: number) => Promise<{
          getViewport: (opts: { scale: number }) => { width: number; height: number };
          render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
        }>;
      } | null;
      if (!doc || numPages === 0) return;

      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      for (let p = 1; p <= numPages; p++) {
        if (cancelled) return;
        const canvas = pageCanvasRefs.current[p];
        if (!canvas) continue;
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale });
        const outputViewport = page.getViewport({ scale: scale * dpr });
        canvas.width = Math.floor(outputViewport.width);
        canvas.height = Math.floor(outputViewport.height);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvasContext: ctx, viewport: outputViewport }).promise;
      }
    }
    renderPages();
    return () => {
      cancelled = true;
    };
  }, [numPages, scale, pdfUrl]);

  const getRelativePoint = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleMouseDown = (page: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!snipMode || patching) return;
    const pt = getRelativePoint(e);
    setDragStart({ page, x: pt.x, y: pt.y });
    setSelection({ page, x: pt.x, y: pt.y, width: 0.005, height: 0.005 });
    setPrompt('');
  };

  const handleMouseMove = (page: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart || dragStart.page !== page || !snipMode) return;
    const pt = getRelativePoint(e);
    const x = Math.min(dragStart.x, pt.x);
    const y = Math.min(dragStart.y, pt.y);
    const width = Math.abs(pt.x - dragStart.x);
    const height = Math.abs(pt.y - dragStart.y);
    setSelection({ page, x, y, width, height });
  };

  const handleMouseUp = () => {
    if (!dragStart) return;
    setDragStart(null);
    if (selection && selection.width < 0.02 && selection.height < 0.02) {
      // Treat tiny click as targeting the block under cursor
      setSelection({
        ...selection,
        width: 0.16,
        height: 0.08,
      });
    }
  };

  const findBestMatchedBox = (sel: SelectionRect | null): SourceMapBox | null => {
    if (!sel) return null;
    const candidates = sourceMap.filter((b) => b.page === sel.page);
    let best: SourceMapBox | null = null;
    let bestArea = -1;
    const sx2 = sel.x + sel.width;
    const sy2 = sel.y + sel.height;
    for (const b of candidates) {
      const bx2 = b.x + b.width;
      const by2 = b.y + b.height;
      const ox = Math.max(0, Math.min(sx2, bx2) - Math.max(sel.x, b.x));
      const oy = Math.max(0, Math.min(sy2, by2) - Math.max(sel.y, b.y));
      const area = ox * oy;
      if (area > bestArea) {
        bestArea = area;
        best = b;
      }
    }
    return best;
  };

  const matchedBox = findBestMatchedBox(selection);

  const submitPatch = async () => {
    if (!selection || !prompt.trim()) return;
    await onPatchSubmit({
      page_number: selection.page,
      bounding_box: {
        x: Number(selection.x.toFixed(4)),
        y: Number(selection.y.toFixed(4)),
        width: Number(selection.width.toFixed(4)),
        height: Number(selection.height.toFixed(4)),
      },
      user_prompt: prompt.trim(),
      block_id: matchedBox?.block_id,
    });
    setSelection(null);
    setPrompt('');
  };

  return (
    <div className="flex h-full flex-col">
      {/* Canvas Zoom & Snip Status Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#121216] px-4 py-2 text-xs text-[#F4F4F0]">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono-tech text-[11px] ${
              snipMode
                ? 'bg-[#2563EB] text-white'
                : 'border border-white/15 bg-white/5 text-[#F4F4F0]/75'
            }`}
          >
            <Crop className="h-3.5 w-3.5" />
            <span>{snipMode ? 'Snip Mode Active — Drag a box on any page' : 'Inspect Mode'}</span>
          </span>
          <span className="hidden font-mono-tech text-[11px] text-[#F4F4F0]/50 sm:inline">
            {numPages > 0 ? `${numPages} compiled pages` : 'Loading document...'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
            className="rounded border border-white/10 bg-white/5 p-1.5 hover:border-[#C8A96A]/50"
            title="Zoom Out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-12 text-center font-mono-tech text-[11px] text-[#F4F4F0]/80">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
            className="rounded border border-white/10 bg-white/5 p-1.5 hover:border-[#C8A96A]/50"
            title="Zoom In"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable PDF Pages */}
      <div className="studio-canvas-bg relative flex-1 overflow-y-auto px-4 py-8">
        {loadingPdf && (
          <div className="flex h-64 items-center justify-center gap-2 font-mono-tech text-xs text-[#F4F4F0]/70">
            <Loader2 className="h-4 w-4 animate-spin text-[#C8A96A]" />
            <span>Rendering high-DPI PDF canvas...</span>
          </div>
        )}

        {pdfError && (
          <div className="mx-auto max-w-md rounded-lg border border-red-400/30 bg-red-950/50 p-4 text-xs text-red-200">
            {pdfError}
          </div>
        )}

        <div className="mx-auto flex flex-col items-center gap-8">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
            const pageBoxes = sourceMap.filter((b) => b.page === pageNum);
            const activeSel = selection?.page === pageNum ? selection : null;

            return (
              <div
                key={`${pdfUrl}-${pageNum}`}
                id={`pdf-page-${pageNum}`}
                className={`relative select-none rounded shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] ${
                  snipMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
                onMouseDown={(e) => handleMouseDown(pageNum, e)}
                onMouseMove={(e) => handleMouseMove(pageNum, e)}
                onMouseUp={handleMouseUp}
              >
                <canvas
                  ref={(el) => {
                    pageCanvasRefs.current[pageNum] = el;
                  }}
                  className="block rounded bg-white"
                />

                {/* Active Outline Block Highlight */}
                {activeBlockId &&
                  pageBoxes
                    .filter((b) => b.block_id === activeBlockId)
                    .map((b, idx) => (
                      <div
                        key={`${b.block_id}-${idx}`}
                        className="pointer-events-none absolute rounded border border-[#C8A96A] bg-[#C8A96A]/10"
                        style={{
                          left: `${b.x * 100}%`,
                          top: `${b.y * 100}%`,
                          width: `${b.width * 100}%`,
                          height: `${b.height * 100}%`,
                        }}
                      />
                    ))}

                {/* Precision Blue Snipping-Tool Selection Box */}
                {activeSel && (
                  <div
                    className="pointer-events-none absolute rounded border-2 border-[#2563EB] bg-[#2563EB]/12 shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
                    style={{
                      left: `${activeSel.x * 100}%`,
                      top: `${activeSel.y * 100}%`,
                      width: `${activeSel.width * 100}%`,
                      height: `${activeSel.height * 100}%`,
                    }}
                  >
                    <span className="absolute -top-5 left-0 rounded bg-[#2563EB] px-1.5 py-0.5 font-mono-tech text-[9px] font-medium whitespace-nowrap text-white">
                      {matchedBox ? `${matchedBox.label} (${matchedBox.block_id})` : `Page ${pageNum} Region`}
                    </span>
                  </div>
                )}

                {/* Floating Command Bar when selection finished */}
                {activeSel && !dragStart && (
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="absolute z-30 w-80 rounded-xl border border-[#2563EB]/40 bg-[#121216]/95 p-3.5 text-[#F4F4F0] shadow-2xl backdrop-blur-md"
                    style={{
                      left: `${Math.min(58, Math.max(4, activeSel.x * 100))}%`,
                      top: `${Math.min(76, (activeSel.y + activeSel.height) * 100 + 2)}%`,
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#93C5FD]">
                        What should we fix here?
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelection(null)}
                        className="rounded p-0.5 text-[#F4F4F0]/50 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {QUICK_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setPrompt(chip)}
                          className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-[#F4F4F0]/80 hover:border-[#2563EB] hover:text-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        autoFocus
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            submitPatch();
                          }
                        }}
                        placeholder="e.g. Tighten equation & cite [2]..."
                        className="flex-1 rounded-md border border-white/15 bg-[#0A0A0C] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#2563EB]"
                      />
                      <button
                        type="button"
                        disabled={patching || !prompt.trim()}
                        onClick={submitPatch}
                        className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
                      >
                        {patching ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>Patch</span>
                      </button>
                    </div>
                  </div>
                )}

                <span className="absolute right-2 bottom-2 rounded bg-black/65 px-2 py-0.5 font-mono-tech text-[10px] text-white/80">
                  Page {pageNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

