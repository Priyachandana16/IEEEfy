'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Code,
  Crop,
  Download,
  FileArchive,
  FileText,
  History,
  Loader2,
  Lock,
  Mic,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PdfSnippingCanvas } from '@/components/PdfSnippingCanvas';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';
import { api } from '@/lib/api';
import { getTemplateMeta } from '@/lib/templates';
import { Project, VisualEdit } from '@/lib/types';

export default function WorkspaceStudioPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);

  const [project, setProject] = useState<Project | null>(null);
  const [visualEdits, setVisualEdits] = useState<VisualEdit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [snipMode, setSnipMode] = useState(true);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [patching, setPatching] = useState(false);
  const [shieldRunning, setShieldRunning] = useState(false);
  const [recompiling, setRecompiling] = useState(false);
  const [showLatex, setShowLatex] = useState(false);
  const [pdfVersion, setPdfVersion] = useState(1);
  const [statusNote, setStatusNote] = useState('');

  const [payModal, setPayModal] = useState<{
    itemType: PaymentItemType;
    title: string;
    description: string;
    amount: number;
    onAfterUnlock?: () => void;
  } | null>(null);

  const loadWorkspace = async () => {
    try {
      const res = await api.getProject(projectId);
      setProject(res.project);
      setVisualEdits(res.visual_edits || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const handlePatchSubmit = async (payload: {
    page_number: number;
    bounding_box: { x: number; y: number; width: number; height: number };
    user_prompt: string;
    block_id?: string;
  }) => {
    if (!project) return;
    setPatching(true);
    setStatusNote('');
    try {
      const res = await api.visualPatch(project.id, payload);
      setProject(res.project);
      setVisualEdits(res.visual_edits);
      setPdfVersion((v) => v + 1);
      setStatusNote(`Patched ${res.edit.block_id}: ${res.edit.change_summary}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Surgical patch failed');
    } finally {
      setPatching(false);
    }
  };

  const executePlagiarismShield = async () => {
    if (!project) return;
    setShieldRunning(true);
    setStatusNote('');
    try {
      const res = await api.runPlagiarismShield(project.id);
      setProject(res.project);
      setPdfVersion((v) => v + 1);
      setStatusNote(
        `Antigravity Shield complete: Similarity ${res.metrics.similarity_score}%, AI Risk ${res.metrics.ai_score}%`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plagiarism Shield failed');
    } finally {
      setShieldRunning(false);
    }
  };

  const handleShieldClick = () => {
    if (!project) return;
    if (!project.plagiarism_shield_unlocked) {
      setPayModal({
        itemType: 'plagiarism_shield',
        title: '1-Click Plagiarism & AI Shield',
        description:
          'Multi-pass academic humanization & base-paper similarity reduction (<10% target).',
        amount: 99,
        onAfterUnlock: () => executePlagiarismShield(),
      });
      return;
    }
    executePlagiarismShield();
  };

  const handleExport = (fmt: 'pdf' | 'docx' | 'tex') => {
    if (!project) return;
    if ((fmt === 'docx' || fmt === 'tex') && !project.is_paid) {
      setPayModal({
        itemType: 'base_paper',
        title: 'Unlock Base Paper Export (6 Pages)',
        description:
          'Unlock watermark-free PDF, editable Word (.docx), and full LaTeX source bundle (.zip).',
        amount: 199,
        onAfterUnlock: () => {
          setPdfVersion((v) => v + 1);
        },
      });
      return;
    }
    window.open(api.exportUrl(project.id, fmt), '_blank');
  };

  const handleRecompile = async () => {
    if (!project) return;
    setRecompiling(true);
    try {
      const res = await api.recompileProject(project.id);
      setProject(res.project);
      setPdfVersion((v) => v + 1);
      setStatusNote('LaTeX & PDF recompiled cleanly.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recompile failed');
    } finally {
      setRecompiling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0C] text-[#F4F4F0]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C8A96A]" />
        <span className="font-mono-tech text-xs">Loading Visual Snipping Studio...</span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] p-6 text-[#F4F4F0]">
        <p className="font-editorial text-3xl">Project Not Found</p>
        <p className="mt-2 text-xs text-[#F4F4F0]/60">{error}</p>
        <Link href="/dashboard" className="mt-4 rounded bg-[#C8A96A] px-4 py-2 text-xs text-[#0A0A0C]">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const tpl = getTemplateMeta(project.template_id);
  const sections = project.paper_content?.sections || [];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0A0A0C] text-[#F4F4F0]">
      {/* STUDIO TOP BAR */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0A0A0C] px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#121216] px-2.5 py-1.5 text-xs text-[#F4F4F0]/80 hover:border-[#C8A96A]/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-editorial text-lg leading-none text-[#F4F4F0]">
              {project.title}
            </h1>
            <p className="mt-0.5 font-mono-tech text-[10px] text-[#C8A96A]">
              {tpl.short_name} • {project.page_count || project.target_pages} Pages •{' '}
              {project.is_paid ? 'Full Export Unlocked' : 'Preview Mode (₹199 to Unlock)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSnipMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              snipMode
                ? 'bg-[#2563EB] text-white'
                : 'border border-white/15 bg-[#121216] text-[#F4F4F0]/80'
            }`}
          >
            <Crop className="h-3.5 w-3.5" />
            <span>Select Region</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLatex((v) => !v)}
            className="hidden items-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-3 py-1.5 text-xs text-[#F4F4F0]/80 hover:border-[#C8A96A]/50 md:inline-flex"
          >
            <Code className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>{showLatex ? 'PDF Canvas' : 'LaTeX Source'}</span>
          </button>

          <button
            type="button"
            disabled={recompiling}
            onClick={handleRecompile}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-3 py-1.5 text-xs text-[#F4F4F0]/80 hover:border-[#C8A96A]/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${recompiling ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Compile</span>
          </button>
        </div>
      </header>

      {statusNote && (
        <div className="flex items-center justify-between border-b border-[#C8A96A]/30 bg-[#C8A96A]/10 px-4 py-1.5 text-xs text-[#F4F4F0]">
          <span>{statusNote}</span>
          <button onClick={() => setStatusNote('')} className="text-[11px] opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* 3-PANE STUDIO WORKSPACE */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: OUTLINE, VERSION HISTORY & EXPORTS */}
        <aside className="hidden flex-col justify-between overflow-y-auto border-r border-white/10 bg-[#121216] p-4 lg:col-span-3 lg:flex">
          <div className="space-y-6">
            <div>
              <p className="mb-2 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C8A96A]">
                Manuscript Outline
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setActiveBlockId('blk_abstract')}
                  className={`w-full rounded px-2.5 py-1.5 text-left text-xs transition ${
                    activeBlockId === 'blk_abstract'
                      ? 'bg-[#C8A96A]/20 text-[#C8A96A]'
                      : 'text-[#F4F4F0]/75 hover:bg-white/5'
                  }`}
                >
                  Abstract & Index Terms
                </button>
                {sections.map((sec) => (
                  <button
                    key={sec.block_id}
                    type="button"
                    onClick={() => setActiveBlockId(sec.block_id)}
                    className={`w-full truncate rounded px-2.5 py-1.5 text-left text-xs transition ${
                      activeBlockId === sec.block_id
                        ? 'bg-[#C8A96A]/20 text-[#C8A96A]'
                        : 'text-[#F4F4F0]/75 hover:bg-white/5'
                    }`}
                  >
                    {sec.heading}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#F4F4F0]/50">
                <History className="h-3.5 w-3.5" />
                <span>Snip Edit History ({visualEdits.length})</span>
              </div>
              {visualEdits.length === 0 ? (
                <p className="text-[11px] text-[#F4F4F0]/45">
                  Drag any rectangle on the PDF to perform a surgical block patch.
                </p>
              ) : (
                <div className="space-y-2">
                  {visualEdits.slice(0, 6).map((ed) => (
                    <div
                      key={ed.id}
                      className="rounded-md border border-white/10 bg-[#0A0A0C] p-2.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#93C5FD]">
                        <span>{ed.block_id}</span>
                        <span>Pg {ed.page_number}</span>
                      </div>
                      <p className="mt-1 text-[#F4F4F0]/85">&ldquo;{ed.user_prompt}&rdquo;</p>
                      <p className="mt-1 text-[10px] text-[#F4F4F0]/50">{ed.change_summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* EXPORT CONTROLS */}
          <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C8A96A]">
              Export Formats
            </p>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="flex w-full items-center justify-between rounded-md border border-white/15 bg-[#0A0A0C] px-3 py-2 text-xs hover:border-[#C8A96A]"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Compiled PDF</span>
              </span>
              <Download className="h-3.5 w-3.5 opacity-60" />
            </button>
            <button
              type="button"
              onClick={() => handleExport('docx')}
              className="flex w-full items-center justify-between rounded-md border border-white/15 bg-[#0A0A0C] px-3 py-2 text-xs hover:border-[#C8A96A]"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-blue-400" />
                <span>Word (.docx)</span>
              </span>
              {project.is_paid ? (
                <Download className="h-3.5 w-3.5 opacity-60" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#C8A96A]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleExport('tex')}
              className="flex w-full items-center justify-between rounded-md border border-white/15 bg-[#0A0A0C] px-3 py-2 text-xs hover:border-[#C8A96A]"
            >
              <span className="flex items-center gap-2">
                <FileArchive className="h-3.5 w-3.5 text-emerald-400" />
                <span>LaTeX Source (.zip)</span>
              </span>
              {project.is_paid ? (
                <Download className="h-3.5 w-3.5 opacity-60" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#C8A96A]" />
              )}
            </button>
          </div>
        </aside>

        {/* CENTER PANE: HIGH-DPI PDF + SNIPPING OVERLAY OR LATEX INSPECTOR */}
        <section className="min-h-0 overflow-hidden lg:col-span-6">
          {showLatex ? (
            <div className="h-full overflow-auto bg-[#0A0A0C] p-6">
              <pre className="font-mono-tech text-xs leading-relaxed text-[#F4F4F0]/85">
                {project.latex_source || '% LaTeX source will appear after synthesis.'}
              </pre>
            </div>
          ) : (
            <PdfSnippingCanvas
              pdfUrl={api.pdfUrl(project.id, pdfVersion)}
              sourceMap={project.source_map || []}
              snipMode={snipMode}
              activeBlockId={activeBlockId}
              patching={patching}
              onPatchSubmit={handlePatchSubmit}
            />
          )}
        </section>

        {/* RIGHT PANE: ACTION DOCK */}
        <aside className="overflow-y-auto border-l border-white/10 bg-[#121216] p-4 lg:col-span-3">
          <div className="space-y-5">
            {/* UNLOCK CARD IF UNPAID */}
            {!project.is_paid && (
              <div className="rounded-xl border border-[#C8A96A]/45 bg-[#C8A96A]/10 p-4">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C8A96A]">
                  Watermarked Preview Active
                </p>
                <h3 className="mt-1 font-editorial text-2xl text-[#F4F4F0]">
                  Unlock Clean Export
                </h3>
                <p className="mt-1 text-xs text-[#F4F4F0]/75">
                  Remove preview watermark and download clean PDF, editable DOCX, and LaTeX ZIP.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPayModal({
                      itemType: 'base_paper',
                      title: 'Base IEEE Paper (Up to 6 Pages)',
                      description: 'Full watermark-free PDF, DOCX & LaTeX source export.',
                      amount: 199,
                      onAfterUnlock: () => setPdfVersion((v) => v + 1),
                    })
                  }
                  className="mt-3 w-full rounded-md bg-[#C8A96A] px-3 py-2 text-xs font-medium text-[#0A0A0C] hover:bg-[#d8bb7f]"
                >
                  Unlock Full Paper — ₹199
                </button>
              </div>
            )}

            {/* 1-CLICK PLAGIARISM & AI-SCORE SHIELD */}
            <div className="rounded-xl border border-white/10 bg-[#0A0A0C] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#C8A96A]" />
                  <span className="font-mono-tech text-[11px] uppercase tracking-wider">
                    Antigravity Shield
                  </span>
                </div>
                {project.plagiarism_shield_unlocked && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[9px] text-emerald-400">
                    CLEARED
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/10 bg-[#121216] p-3">
                  <span className="font-mono-tech text-[10px] text-[#F4F4F0]/55">Similarity</span>
                  <p className="mt-1 font-editorial text-3xl text-[#F4F4F0]">
                    {project.similarity_score}%
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#121216] p-3">
                  <span className="font-mono-tech text-[10px] text-[#F4F4F0]/55">AI Risk</span>
                  <p className="mt-1 font-editorial text-3xl text-[#F4F4F0]">{project.ai_score}%</p>
                </div>
              </div>

              <button
                type="button"
                disabled={shieldRunning}
                onClick={handleShieldClick}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[#F4F4F0] px-3 py-2.5 text-xs font-medium text-[#0A0A0C] transition hover:bg-white disabled:opacity-60"
              >
                {shieldRunning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Running Multi-Pass Humanizer...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-[#854D0E]" />
                    <span>
                      {project.plagiarism_shield_unlocked
                        ? 'Re-Run Auto-Refine & Humanize'
                        : 'Auto-Refine & Humanize (₹99)'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* ADD PAGES */}
            <div className="rounded-xl border border-white/10 bg-[#0A0A0C] p-4">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#F4F4F0]/60">
                Page Expansion
              </p>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-xs text-[#F4F4F0]/80">
                  Target: <strong>{project.target_pages} pages</strong>
                </span>
                <span className="font-mono-tech text-xs text-[#C8A96A]">+₹100 / page</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPayModal({
                    itemType: 'extra_page',
                    title: 'Expand Manuscript (+1 Page)',
                    description: 'Adds 1 extra page budget and deeper synthesis capacity.',
                    amount: 100,
                    onAfterUnlock: () => setStatusNote('Page budget expanded by +1 page!'),
                  })
                }
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-3 py-2 text-xs text-[#F4F4F0] hover:border-[#C8A96A]"
              >
                <Plus className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Add +1 Page (₹100)</span>
              </button>
            </div>

            {/* VIVA PREP STUDIO LINK */}
            <div className="rounded-xl border border-white/10 bg-[#0A0A0C] p-4">
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-[#C8A96A]" />
                <span className="font-mono-tech text-[11px] uppercase tracking-wider">
                  Viva & Review Prep
                </span>
              </div>
              <p className="mt-2 text-xs text-[#F4F4F0]/65">
                Generate 30 tricky professor questions, architecture cheat-sheet, and mock defense
                grading.
              </p>
              <Link
                href={`/viva/${project.id}`}
                className="mt-3 flex w-full items-center justify-center rounded-md border border-[#C8A96A]/50 bg-[#C8A96A]/10 px-3 py-2 text-xs font-medium text-[#C8A96A] hover:bg-[#C8A96A] hover:text-[#0A0A0C]"
              >
                Open Viva Prep Studio →
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {payModal && (
        <RazorpayModal
          open={Boolean(payModal)}
          onClose={() => setPayModal(null)}
          projectId={project.id}
          itemType={payModal.itemType}
          title={payModal.title}
          description={payModal.description}
          amountInr={payModal.amount}
          onSuccess={(updated) => {
            if (updated) setProject(updated);
            payModal.onAfterUnlock?.();
          }}
        />
      )}
    </div>
  );
}

