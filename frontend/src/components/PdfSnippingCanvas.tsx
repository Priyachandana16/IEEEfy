'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import { SourceMapBox } from '@/lib/types';

interface PdfSnippingCanvasProps {
  pdfUrl: string;
  sourceMap: SourceMapBox[];
  editMode: boolean;
  activeBlockId?: string | null;
  patching: boolean;
  onPatchSubmit: (payload: {
    page_number: number;
    bounding_box: { x: number; y: number; width: number; height: number };
    user_prompt: string;
    block_id?: string;
    section_label?: string;
  }) => Promise<void>;
  externalZoomDelta?: number;
}

interface SelectionRect {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const QUICK_ACTIONS = [
  'Make clearer',
  'More technical',
  'Shorter',
  'Fix grammar',
  'Add citation',
];

export function PdfSnippingCanvas({
  pdfUrl,
  sourceMap,
  editMode,
  activeBlockId,
  patching,
  onPatchSubmit,
  externalZoomDelta = 0,
}: PdfSnippingCanvasProps) {
  const [numPages, setNumPages] = useState(0);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [fitScale, setFitScale] = useState<number | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState('');

  const [dragStart, setDragStart] = useState<{ page: number; x: number; y: number } | null>(null);
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [prompt, setPrompt] = useState('');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pageCanvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const renderTasksRef = useRef<Record<number, { cancel: () => void; promise: Promise<unknown> } | null>>({});
  const pageBaseWidthRef = useRef<number>(612);
  const pdfDocRef = useRef<{
    numPages: number;
    getPage: (n: number) => Promise<{
      getViewport: (opts: { scale: number }) => { width: number; height: number };
      render: (opts: {
        canvasContext: CanvasRenderingContext2D;
        canvas: HTMLCanvasElement;
        viewport: unknown;
      }) => {
        cancel: () => void;
        promise: Promise<void>;
      };
    }>;
  } | null>(null);

  useEffect(() => {
    if (externalZoomDelta !== 0) {
      setZoomMultiplier((z) =>
        Math.max(0.65, Math.min(1.75, Number((z + externalZoomDelta).toFixed(2))))
      );
    }
  }, [externalZoomDelta]);

  const computeFitScale = useCallback(() => {
    const el = containerRef.current;
    if (!el) return 1;
    // Account for horizontal padding (px-3 sm:px-5) + border so page never overflows horizontally
    const horizontalChrome = el.clientWidth < 640 ? 28 : 44;
    const availableWidth = Math.max(240, el.clientWidth - horizontalChrome);
    const targetWidth = Math.min(760, availableWidth);
    return targetWidth / pageBaseWidthRef.current;
  }, []);

  // Recompute fit-to-width cleanly on container resize (mobile rotation, desktop panel toggle)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (pdfDocRef.current) {
        setFitScale(computeFitScale());
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [computeFitScale]);

  useEffect(() => {
    let cancelled = false;
    async function loadPdf() {
      setLoadingPdf(true);
      setPdfError('');
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ url: pdfUrl }).promise;
        if (cancelled) return;
        const firstPage = await doc.getPage(1);
        if (cancelled) return;
        pageBaseWidthRef.current = firstPage.getViewport({ scale: 1 }).width;
        pdfDocRef.current = doc as unknown as typeof pdfDocRef.current;
        // Compute fitScale BEFORE rendering pages so first paint is never cropped
        setFitScale(computeFitScale());
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setPdfError(err instanceof Error ? err.message : 'Unable to load compiled PDF.');
        }
      } finally {
        if (!cancelled) setLoadingPdf(false);
      }
    }
    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, computeFitScale]);

  useEffect(() => {
    let cancelled = false;
    const activeTasks = renderTasksRef.current;

    async function renderPages() {
      const doc = pdfDocRef.current;
      if (!doc || numPages === 0 || !fitScale) return;

      const effectiveScale = fitScale * zoomMultiplier;
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

      for (let p = 1; p <= numPages; p++) {
        if (cancelled) return;
        const canvas = pageCanvasRefs.current[p];
        if (!canvas) continue;

        // Cancel any previous render task on this same canvas before starting a new one
        const prevTask = activeTasks[p];
        if (prevTask) {
          try {
            prevTask.cancel();
            await prevTask.promise.catch(() => {});
          } catch {
            // ignore cancellation error
          }
          activeTasks[p] = null;
        }
        if (cancelled) return;

        const page = await doc.getPage(p);
        if (cancelled) return;
        const viewport = page.getViewport({ scale: effectiveScale });
        const outputViewport = page.getViewport({ scale: effectiveScale * dpr });
        canvas.width = Math.floor(outputViewport.width);
        canvas.height = Math.floor(outputViewport.height);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        const task = page.render({ canvasContext: ctx, canvas, viewport: outputViewport });
        activeTasks[p] = task;
        try {
          await task.promise;
        } catch (err) {
          const name = (err as { name?: string })?.name || '';
          if (name !== 'RenderingCancelledException') {
            throw err;
          }
        } finally {
          if (activeTasks[p] === task) {
            activeTasks[p] = null;
          }
        }
      }
    }

    renderPages();
    return () => {
      cancelled = true;
      Object.keys(activeTasks).forEach((k) => {
        const idx = Number(k);
        try {
          activeTasks[idx]?.cancel();
        } catch {
          // ignore
        }
        activeTasks[idx] = null;
      });
    };
  }, [numPages, fitScale, zoomMultiplier, pdfUrl]);

  const getRelativePoint = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleMouseDown = (page: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!editMode || patching) return;
    const pt = getRelativePoint(e);
    setDragStart({ page, x: pt.x, y: pt.y });
    setSelection({ page, x: pt.x, y: pt.y, width: 0.01, height: 0.01 });
    setPrompt('');
  };

  const handleMouseMove = (page: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart || dragStart.page !== page || !editMode) return;
    const pt = getRelativePoint(e);
    setSelection({
      page,
      x: Math.min(dragStart.x, pt.x),
      y: Math.min(dragStart.y, pt.y),
      width: Math.abs(pt.x - dragStart.x),
      height: Math.abs(pt.y - dragStart.y),
    });
  };

  const handleMouseUp = () => {
    if (!dragStart) return;
    setDragStart(null);
    if (selection && selection.width < 0.02 && selection.height < 0.02) {
      setSelection({
        ...selection,
        width: 0.22,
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

  const submitInstruction = async (instructionText: string) => {
    if (!selection || !instructionText.trim()) return;
    await onPatchSubmit({
      page_number: selection.page,
      bounding_box: {
        x: Number(selection.x.toFixed(4)),
        y: Number(selection.y.toFixed(4)),
        width: Number(selection.width.toFixed(4)),
        height: Number(selection.height.toFixed(4)),
      },
      user_prompt: instructionText.trim(),
      block_id: matchedBox?.block_id,
      section_label: matchedBox?.label,
    });
    setSelection(null);
    setPrompt('');
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs sm:px-4">
        <div className="min-w-0">
          {editMode ? (
            <p className="truncate font-medium text-[var(--accent)]">
              Select &amp; edit active — drag a box over any section to rewrite it
            </p>
          ) : (
            <p className="truncate text-[var(--text-muted)]">
              {numPages > 0 ? `${numPages} pages • Fit to width` : 'Loading document...'}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomMultiplier(1)}
            className="tabular-nums rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            title="Reset to fit width"
          >
            {Math.round(zoomMultiplier * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* PDF Pages Area */}
      <div
        ref={containerRef}
        className="studio-canvas-bg relative flex-1 overflow-auto px-3 py-5 sm:px-5 sm:py-6"
      >
        {loadingPdf && (
          <div className="flex h-64 items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>Rendering PDF pages...</span>
          </div>
        )}

        {pdfError && (
          <div className="mx-auto max-w-md rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-[var(--danger)]">
            {pdfError}
          </div>
        )}

        <div className="mx-auto flex flex-col items-center gap-6">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
            const pageBoxes = sourceMap.filter((b) => b.page === pageNum);
            const activeSel = selection?.page === pageNum ? selection : null;

            const placeAbove = activeSel ? activeSel.y + activeSel.height > 0.62 : false;
            const anchorRight = activeSel ? activeSel.x > 0.44 : false;

            return (
              <div
                key={`${pdfUrl}-${pageNum}`}
                id={`pdf-page-${pageNum}`}
                className={`relative max-w-full select-none rounded-md border border-[var(--border)] bg-white shadow-[var(--shadow-md)] ${
                  editMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
                onMouseDown={(e) => handleMouseDown(pageNum, e)}
                onMouseMove={(e) => handleMouseMove(pageNum, e)}
                onMouseUp={handleMouseUp}
              >
                <canvas
                  ref={(el) => {
                    pageCanvasRefs.current[pageNum] = el;
                  }}
                  className="block rounded-md bg-white"
                />

                {/* Active outline section highlight */}
                {activeBlockId &&
                  pageBoxes
                    .filter((b) => b.block_id === activeBlockId)
                    .map((b, idx) => (
                      <div
                        key={`${b.block_id}-${idx}`}
                        className="pointer-events-none absolute rounded border-2 border-[var(--accent)]/60 bg-[var(--accent)]/8"
                        style={{
                          left: `${b.x * 100}%`,
                          top: `${b.y * 100}%`,
                          width: `${b.width * 100}%`,
                          height: `${b.height * 100}%`,
                        }}
                      />
                    ))}

                {/* Dragged selection box */}
                {activeSel && (
                  <div
                    className="pointer-events-none absolute rounded border-2 border-[var(--accent)] bg-[var(--accent)]/10"
                    style={{
                      left: `${activeSel.x * 100}%`,
                      top: `${activeSel.y * 100}%`,
                      width: `${activeSel.width * 100}%`,
                      height: `${activeSel.height * 100}%`,
                    }}
                  >
                    <span className="absolute -top-6 left-0 max-w-[220px] truncate rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-white shadow-sm">
                      {matchedBox ? matchedBox.label : `Page ${pageNum}`}
                    </span>
                  </div>
                )}

                {/* Viewport-clamped Popover (vertical + horizontal collision handling) */}
                {activeSel && !dragStart && (
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="absolute z-30 w-[min(320px,calc(100%-16px))] rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[var(--text)] shadow-[var(--shadow-md)]"
                    style={{
                      ...(anchorRight
                        ? { right: `${Math.max(2, Math.min(20, (1 - (activeSel.x + activeSel.width)) * 100))}%` }
                        : { left: `${Math.max(2, Math.min(38, activeSel.x * 100))}%` }),
                      ...(placeAbove
                        ? { bottom: `${Math.max(4, (1 - activeSel.y) * 100 + 2)}%` }
                        : { top: `${Math.min(72, (activeSel.y + activeSel.height) * 100 + 2)}%` }),
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--text)]">
                        Edit {matchedBox ? matchedBox.label : `Page ${pageNum}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelection(null)}
                        aria-label="Cancel selection"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {QUICK_ACTIONS.map((action) => (
                        <button
                          key={action}
                          type="button"
                          disabled={patching}
                          onClick={() => submitInstruction(action)}
                          className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                        >
                          {action}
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
                            submitInstruction(prompt);
                          }
                        }}
                        placeholder="Describe what to change..."
                        className="min-h-[38px] min-w-0 flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        type="button"
                        disabled={patching || !prompt.trim()}
                        onClick={() => submitInstruction(prompt)}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[8px] bg-[var(--accent)] px-3 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                      >
                        {patching ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>Apply</span>
                      </button>
                    </div>
                  </div>
                )}

                <span className="tabular-nums absolute right-2.5 bottom-2.5 rounded bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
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
