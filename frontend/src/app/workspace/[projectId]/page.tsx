'use client';

import React, { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Code,
  Command,
  Crop,
  Download,
  Edit3,
  FileArchive,
  FileText,
  HelpCircle,
  History,
  Layers,
  Lock,
  Mic,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { RequireAuth } from '@/components/AuthProvider';
import { PdfSnippingCanvas } from '@/components/PdfSnippingCanvas';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';
import {
  Badge,
  Button,
  Dialog,
  Kbd,
  Sheet,
  Skeleton,
  Tabs,
  Textarea,
  Tooltip,
  buttonClasses,
  useToast,
} from '@/components/ui';
import { PaymentRequiredError, api } from '@/lib/api';
import { getTemplateMeta } from '@/lib/templates';
import { Project, VisualEdit } from '@/lib/types';

interface PendingDiff {
  blockId: string;
  sectionLabel: string;
  previousText: string;
  updatedText: string;
  changeSummary: string;
  userPrompt: string;
  pageNumber: number;
  boundingBox: { x: number; y: number; width: number; height: number };
}

interface PlaceholderMatch {
  blockId: string;
  sectionLabel: string;
  token: string;
}

const PLACEHOLDER_REGEX = /\[(?![0-9,\s–-]+\])([^\[\]\n]{2,80})\]/g;

function extractPlaceholders(project: Project | null): PlaceholderMatch[] {
  if (!project?.paper_content) return [];
  const matches: PlaceholderMatch[] = [];
  const scan = (blockId: string, sectionLabel: string, text?: string) => {
    if (!text) return;
    const found = text.matchAll(PLACEHOLDER_REGEX);
    for (const m of found) {
      matches.push({ blockId, sectionLabel, token: m[0] });
    }
  };
  scan('blk_title', 'Title', project.paper_content.title);
  scan('blk_abstract', 'Abstract', project.paper_content.abstract);
  for (const sec of project.paper_content.sections || []) {
    scan(sec.block_id, sec.heading, sec.content);
  }
  return matches;
}

function renderHighlightedText(text: string) {
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  for (const match of text.matchAll(PLACEHOLDER_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      parts.push(text.slice(lastIdx, start));
    }
    parts.push(
      <mark
        key={`${start}-${match[0]}`}
        className="rounded bg-amber-400/30 px-1 py-0.5 font-medium text-[var(--text)]"
      >
        {match[0]}
      </mark>
    );
    lastIdx = start + match[0].length;
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx));
  return parts;
}

/** Simple word-level LCS diff to highlight changed words cleanly in Before / After */
function computeWordDiff(before: string, after: string) {
  const a = before.split(/(\s+)/);
  const b = after.split(/(\s+)/);
  // Limit DP size on huge blocks gracefully
  if (a.length * b.length > 60000) {
    return {
      beforeTokens: a.map((text) => ({ text, changed: false })),
      afterTokens: b.map((text) => ({ text, changed: true })),
    };
  }
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const beforeTokens: Array<{ text: string; changed: boolean }> = [];
  const afterTokens: Array<{ text: string; changed: boolean }> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      beforeTokens.push({ text: a[i], changed: false });
      afterTokens.push({ text: b[j], changed: false });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      beforeTokens.push({ text: a[i], changed: a[i].trim().length > 0 });
      i++;
    } else {
      afterTokens.push({ text: b[j], changed: b[j].trim().length > 0 });
      j++;
    }
  }
  while (i < m) {
    beforeTokens.push({ text: a[i], changed: a[i].trim().length > 0 });
    i++;
  }
  while (j < n) {
    afterTokens.push({ text: b[j], changed: b[j].trim().length > 0 });
    j++;
  }
  return { beforeTokens, afterTokens };
}

function WorkspaceContent({ projectId }: { projectId: string }) {
  const { pushToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [visualEdits, setVisualEdits] = useState<VisualEdit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modes & panels
  const [editMode, setEditMode] = useState(true);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState('edit');
  const [showLatex, setShowLatex] = useState(false);
  const [zoomDelta, setZoomDelta] = useState(0);
  const [pdfVersion, setPdfVersion] = useState(1);

  // Mobile sheets
  const [mobileSheet, setMobileSheet] = useState<'outline' | 'panel' | 'more' | null>(null);

  // Operations
  const [patching, setPatching] = useState(false);
  const [shieldRunning, setShieldRunning] = useState(false);
  const [recompiling, setRecompiling] = useState(false);

  // Before / After Diff dialog
  const [pendingDiff, setPendingDiff] = useState<PendingDiff | null>(null);

  // Direct text editor dialog
  const [directEdit, setDirectEdit] = useState<{
    blockId: string;
    heading: string;
    content: string;
  } | null>(null);
  const [savingDirect, setSavingDirect] = useState(false);

  // Placeholder warning before export
  const [pendingExportFmt, setPendingExportFmt] = useState<'pdf' | 'docx' | 'tex' | null>(null);

  // Command palette (Cmd+K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  // Payment unlock modal
  const [payModal, setPayModal] = useState<{
    itemType: PaymentItemType;
    title: string;
    description: string;
    unlocks: string[];
    amount: number;
    onAfterUnlock?: () => void;
  } | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await api.getProject(projectId);
      setProject(res.project);
      setVisualEdits(res.visual_edits || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load paper studio');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Dynamic browser title for the Studio
  useEffect(() => {
    if (project?.title) {
      document.title = `${project.title} · IEEEfy Studio`;
    } else {
      document.title = 'Studio · IEEEfy';
    }
  }, [project?.title]);

  const placeholders = useMemo(() => extractPlaceholders(project), [project]);
  const placeholderBlocks = useMemo(
    () => new Set(placeholders.map((p) => p.blockId)),
    [placeholders]
  );

  const wordDiff = useMemo(() => {
    if (!pendingDiff) return null;
    return computeWordDiff(pendingDiff.previousText, pendingDiff.updatedText);
  }, [pendingDiff]);

  const humanLabelForBlock = useCallback(
    (blockId: string) => {
      if (blockId === 'blk_abstract') return 'Abstract';
      if (blockId === 'blk_title') return 'Title';
      const found = project?.paper_content?.sections?.find((s) => s.block_id === blockId);
      return found?.heading || 'Selected section';
    },
    [project]
  );

  const handlePatchSubmit = async (payload: {
    page_number: number;
    bounding_box: { x: number; y: number; width: number; height: number };
    user_prompt: string;
    block_id?: string;
    section_label?: string;
  }) => {
    if (!project) return;
    setPatching(true);
    try {
      const res = await api.visualPatch(project.id, {
        page_number: payload.page_number,
        bounding_box: payload.bounding_box,
        user_prompt: payload.user_prompt,
        block_id: payload.block_id,
      });
      setProject(res.project);
      setVisualEdits(res.visual_edits);
      setPdfVersion((v) => v + 1);

      const label = payload.section_label || humanLabelForBlock(res.edit.block_id);
      if (res.edit.previous_block && res.edit.updated_block) {
        setPendingDiff({
          blockId: res.edit.block_id,
          sectionLabel: label,
          previousText: res.edit.previous_block,
          updatedText: res.edit.updated_block,
          changeSummary: res.edit.change_summary,
          userPrompt: payload.user_prompt,
          pageNumber: payload.page_number,
          boundingBox: payload.bounding_box,
        });
      }
      pushToast({
        tone: 'success',
        title: `Updated ${label}`,
        description: res.edit.change_summary,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not apply edit',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setPatching(false);
    }
  };

  const handleUndoEdit = useCallback(
    async (editItem?: VisualEdit) => {
      if (!project) return;
      const target = editItem || visualEdits[0];
      if (!target || !target.previous_block) {
        pushToast({ tone: 'info', title: 'Nothing to revert yet' });
        return;
      }
      try {
        const res = await api.updateBlockContent(project.id, {
          block_id: target.block_id,
          content: target.previous_block,
          change_summary: `Reverted ${humanLabelForBlock(target.block_id)}`,
        });
        setProject(res.project);
        setVisualEdits(res.visual_edits);
        setPdfVersion((v) => v + 1);
        setPendingDiff(null);
        pushToast({ tone: 'success', title: 'Reverted to previous version' });
      } catch (err) {
        pushToast({
          tone: 'error',
          title: 'Revert failed',
          description: err instanceof Error ? err.message : 'Unable to revert version.',
        });
      }
    },
    [project, visualEdits, humanLabelForBlock, pushToast]
  );

  const handleSaveDirectEdit = async () => {
    if (!project || !directEdit) return;
    setSavingDirect(true);
    try {
      const res = await api.updateBlockContent(project.id, {
        block_id: directEdit.blockId,
        heading: directEdit.blockId.startsWith('blk_sec') ? directEdit.heading : undefined,
        content: directEdit.content,
        change_summary: `Manual edit to ${directEdit.heading}`,
      });
      setProject(res.project);
      setVisualEdits(res.visual_edits);
      setPdfVersion((v) => v + 1);
      setDirectEdit(null);
      pushToast({ tone: 'success', title: 'Section saved and recompiled' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSavingDirect(false);
    }
  };

  const executeOriginalityPass = async () => {
    if (!project) return;
    setShieldRunning(true);
    try {
      const res = await api.runPlagiarismShield(project.id);
      setProject(res.project);
      setPdfVersion((v) => v + 1);
      pushToast({
        tone: 'success',
        title: 'Originality pass complete',
        description: `Estimated overlap ${res.metrics.similarity_score}%, AI-pattern score ${res.metrics.ai_score}%.`,
      });
    } catch (err) {
      if (err instanceof PaymentRequiredError) {
        setPayModal({
          itemType: 'plagiarism_shield',
          title: 'Originality & tone pass',
          description:
            'Rewrites repetitive phrasing, varies sentence cadence, and reduces overlap with your base PDF.',
          unlocks: [
            'Full multi-pass phrasing rewrite',
            'Updated overlap & AI-pattern estimate',
          ],
          amount: 99,
          onAfterUnlock: () => executeOriginalityPass(),
        });
        return;
      }
      pushToast({
        tone: 'error',
        title: 'Originality pass failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setShieldRunning(false);
    }
  };

  const openBaseUnlockModal = (after?: () => void) => {
    setPayModal({
      itemType: 'base_paper',
      title: 'Unlock full paper export',
      description: 'Remove preview watermark and export clean PDF, Word, and LaTeX files.',
      unlocks: [
        'Clean, watermark-free compiled PDF',
        'Editable Word (.docx) document',
        'Full LaTeX (.tex + figures) ZIP bundle',
      ],
      amount: 199,
      onAfterUnlock: () => {
        setPdfVersion((v) => v + 1);
        after?.();
      },
    });
  };

  const proceedExport = async (fmt: 'pdf' | 'docx' | 'tex') => {
    if (!project) return;
    if ((fmt === 'docx' || fmt === 'tex') && !project.is_paid) {
      openBaseUnlockModal();
      return;
    }
    try {
      const url = api.exportUrl(project.id, fmt);
      const res = await fetch(url, { method: 'GET' });
      if (res.status === 402) {
        openBaseUnlockModal();
        return;
      }
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      window.open(url, '_blank');
    } catch (err) {
      if (err instanceof PaymentRequiredError) {
        openBaseUnlockModal();
        return;
      }
      pushToast({
        tone: 'error',
        title: 'Export error',
        description: err instanceof Error ? err.message : 'Unable to download file.',
      });
    }
  };

  const handleExport = (fmt: 'pdf' | 'docx' | 'tex') => {
    if (placeholders.length > 0) {
      setPendingExportFmt(fmt);
      return;
    }
    proceedExport(fmt);
  };

  const handleRecompile = useCallback(async () => {
    if (!project) return;
    setRecompiling(true);
    try {
      const res = await api.recompileProject(project.id);
      setProject(res.project);
      setPdfVersion((v) => v + 1);
      pushToast({ tone: 'success', title: 'PDF recompiled' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Recompile failed',
        description: err instanceof Error ? err.message : 'Unable to recompile.',
      });
    } finally {
      setRecompiling(false);
    }
  }, [project, pushToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdQuery('');
        setCmdIndex(0);
        setCmdOpen((o) => !o);
        return;
      }
      if (typing) return;

      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setEditMode((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndoEdit();
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setZoomDelta(0.15);
        setTimeout(() => setZoomDelta(0), 10);
      } else if (e.key === '-') {
        e.preventDefault();
        setZoomDelta(-0.15);
        setTimeout(() => setZoomDelta(0), 10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndoEdit]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] p-6">
        <div className="mx-auto max-w-7xl space-y-4">
          <Skeleton className="h-12 w-full" />
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="hidden h-[70vh] lg:col-span-3 lg:block" />
            <Skeleton className="h-[70vh] lg:col-span-6" />
            <Skeleton className="hidden h-[70vh] lg:col-span-3 lg:block" />
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-center text-[var(--text)]">
        <h1 className="text-2xl font-semibold">Paper not found</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          {error || 'This project may have been removed or is unavailable.'}
        </p>
        <Link href="/dashboard" className={buttonClasses({ className: 'mt-6' })}>
          Back to dashboard
        </Link>
      </div>
    );
  }

  const tpl = getTemplateMeta(project.template_id);
  const sections = project.paper_content?.sections || [];
  const editedBlocks = new Set(visualEdits.map((v) => v.block_id));

  const openDirectEditor = (blockId: string) => {
    if (blockId === 'blk_abstract') {
      setDirectEdit({
        blockId,
        heading: 'Abstract',
        content: project.paper_content?.abstract || '',
      });
      return;
    }
    const sec = sections.find((s) => s.block_id === blockId);
    if (sec) {
      setDirectEdit({
        blockId: sec.block_id,
        heading: sec.heading,
        content: sec.content,
      });
    }
  };

  const renderOutlinePanel = () => (
    <div className="space-y-6">
      {placeholders.length > 0 && (
        <div className="rounded-[10px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
          <p className="font-semibold text-[var(--warning)]">
            {placeholders.length} {placeholders.length === 1 ? 'value still needs' : 'values still need'} your input
          </p>
          <p className="mt-0.5 text-[var(--text-muted)]">
            Replace bracketed placeholders like <span className="font-code">{placeholders[0].token}</span> using the pencil icon.
          </p>
        </div>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[var(--text-muted)]">Document outline</h2>
          <span className="text-xs text-[var(--text-muted)]">{sections.length + 1} sections</span>
        </div>
        <div className="space-y-1">
          <div
            className={`group flex items-center justify-between rounded-[8px] px-2.5 py-2 text-sm transition ${activeBlockId === 'blk_abstract'
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
              }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveBlockId('blk_abstract');
                setMobileSheet(null);
              }}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <span className="truncate font-medium">Abstract</span>
              {placeholderBlocks.has('blk_abstract') && (
                <Badge tone="warning" className="shrink-0">Fill in</Badge>
              )}
              {editedBlocks.has('blk_abstract') && (
                <Badge tone="accent" className="shrink-0">Edited</Badge>
              )}
            </button>
            <button
              type="button"
              onClick={() => openDirectEditor('blk_abstract')}
              aria-label="Edit Abstract directly"
              className="rounded p-1.5 text-[var(--text-muted)] opacity-80 hover:text-[var(--text)] group-hover:opacity-100"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          </div>

          {sections.map((sec) => (
            <div
              key={sec.block_id}
              className={`group flex items-center justify-between rounded-[8px] px-2.5 py-2 text-sm transition ${activeBlockId === sec.block_id
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveBlockId(sec.block_id);
                  setMobileSheet(null);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span className="truncate">{sec.heading}</span>
                {placeholderBlocks.has(sec.block_id) && (
                  <Badge tone="warning" className="shrink-0">Fill in</Badge>
                )}
                {editedBlocks.has(sec.block_id) && (
                  <Badge tone="accent" className="shrink-0">Edited</Badge>
                )}
              </button>
              <button
                type="button"
                onClick={() => openDirectEditor(sec.block_id)}
                aria-label={`Edit ${sec.heading} directly`}
                className="rounded p-1.5 text-[var(--text-muted)] opacity-80 hover:text-[var(--text)] group-hover:opacity-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Version history */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
            <History className="h-3.5 w-3.5" />
            <span>Version history ({visualEdits.length})</span>
          </h2>
          {visualEdits.length > 0 && (
            <button
              type="button"
              onClick={() => handleUndoEdit()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <Undo2 className="h-3 w-3" />
              <span>Revert last</span>
            </button>
          )}
        </div>

        {visualEdits.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Your edits will appear here so you can restore any earlier version.
          </p>
        ) : (
          <div className="space-y-2">
            {visualEdits.slice(0, 6).map((ed) => (
              <div
                key={ed.id}
                className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-[var(--text)]">
                    {humanLabelForBlock(ed.block_id)}
                  </span>
                  {ed.previous_block && (
                    <button
                      type="button"
                      onClick={() => handleUndoEdit(ed)}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Revert</span>
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[var(--text-muted)]">{ed.change_summary || ed.user_prompt}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderRightPanel = () => (
    <div className="space-y-5">
      <Tabs
        value={rightTab}
        onChange={setRightTab}
        className="w-full justify-between"
        items={[
          { id: 'edit', label: 'Edit' },
          { id: 'originality', label: 'Check' },
          { id: 'pages', label: 'Pages' },
          { id: 'export', label: 'Export' },
          { id: 'viva', label: 'Viva' },
        ]}
      />

      {rightTab === 'edit' && (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            <h3 className="text-sm font-semibold text-[var(--text)]">How to edit</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Draw a box over any paragraph on the PDF to rewrite just that section with AI, or
              click the pencil beside any section in the outline to edit directly.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={editMode ? 'primary' : 'secondary'}
                onClick={() => setEditMode((v) => !v)}
              >
                <Crop className="h-3.5 w-3.5" />
                <span>{editMode ? 'Select & edit: On' : 'Turn on Select & edit'}</span>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  openDirectEditor(activeBlockId || sections[0]?.block_id || 'blk_abstract')
                }
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit text directly</span>
              </Button>
            </div>
          </div>

          {placeholders.length > 0 && (
            <div className="rounded-[12px] border border-amber-500/35 bg-amber-500/10 p-4 text-xs">
              <p className="font-semibold text-[var(--warning)]">
                {placeholders.length} placeholder{placeholders.length === 1 ? '' : 's'} to fill in
              </p>
              <ul className="mt-2 space-y-1.5">
                {placeholders.slice(0, 5).map((p, idx) => (
                  <li key={`${p.blockId}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => openDirectEditor(p.blockId)}
                      className="text-left text-[var(--text)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent)]"
                    >
                      {p.sectionLabel}: <span className="font-code">{p.token}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--text-muted)]">
            <p className="font-medium text-[var(--text)]">Keyboard shortcuts</p>
            <div className="mt-2.5 space-y-2">
              <div className="flex justify-between">
                <span>Command menu</span>
                <span><Kbd>⌘</Kbd> <Kbd>K</Kbd></span>
              </div>
              <div className="flex justify-between">
                <span>Toggle select &amp; edit</span>
                <Kbd>E</Kbd>
              </div>
              <div className="flex justify-between">
                <span>Revert last edit</span>
                <span><Kbd>⌘</Kbd> <Kbd>Z</Kbd></span>
              </div>
            </div>
          </div>
        </div>
      )}

      {rightTab === 'originality' && (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-semibold text-[var(--text)]">Originality estimate</h3>
              </div>
              <Tooltip text="Estimated using TF-IDF n-gram overlap against your uploaded base PDF and sentence-length cadence variance. Not a guarantee for third-party detectors.">
                <button
                  type="button"
                  aria-label="How this is calculated"
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>How it works</span>
                </button>
              </Tooltip>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                <span className="text-xs text-[var(--text-muted)]">Est. overlap</span>
                <p className="tabular-nums mt-1 text-2xl font-semibold text-[var(--text)]">
                  {project.similarity_score}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                <span className="text-xs text-[var(--text-muted)]">Est. AI pattern</span>
                <p className="tabular-nums mt-1 text-2xl font-semibold text-[var(--text)]">
                  {project.ai_score}%
                </p>
              </div>
            </div>

            <Button
              loading={shieldRunning}
              onClick={() => {
                if (!project.plagiarism_shield_unlocked) {
                  setPayModal({
                    itemType: 'plagiarism_shield',
                    title: 'Originality & tone pass',
                    description:
                      'Rewrites repetitive phrasing, varies sentence cadence, and reduces overlap with your base PDF.',
                    unlocks: [
                      'Full multi-pass phrasing rewrite',
                      'Updated overlap & AI-pattern estimate',
                    ],
                    amount: 99,
                    onAfterUnlock: () => executeOriginalityPass(),
                  });
                } else {
                  executeOriginalityPass();
                }
              }}
              className="mt-4 w-full"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {shieldRunning
                  ? 'Rewriting for originality...'
                  : project.plagiarism_shield_unlocked
                    ? 'Run originality pass again'
                    : 'Run originality pass — ₹99'}
              </span>
            </Button>
          </div>
        </div>
      )}

      {rightTab === 'pages' && (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold text-[var(--text)]">Paper length</h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Current target:{' '}
            <strong className="tabular-nums text-[var(--text)]">{project.target_pages} pages</strong>{' '}
            ({project.page_count} compiled).
          </p>
          <Button
            variant="secondary"
            onClick={() =>
              setPayModal({
                itemType: 'extra_page',
                title: 'Add 1 extra page',
                description: 'Expands your page budget by +1 page for deeper methodology or results.',
                unlocks: ['+1 page budget on this project'],
                amount: 100,
                onAfterUnlock: () =>
                  pushToast({ tone: 'success', title: 'Page budget increased by +1 page' }),
              })
            }
            className="mt-4 w-full"
          >
            <Plus className="h-4 w-4" />
            <span>Add 1 page — ₹100</span>
          </Button>
        </div>
      )}

      {rightTab === 'export' && (
        <div className="space-y-3">
          {placeholders.length > 0 && (
            <div className="flex items-start gap-2 rounded-[12px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
              <div>
                <p className="font-semibold text-[var(--warning)]">
                  {placeholders.length} value{placeholders.length === 1 ? '' : 's'} still need your input
                </p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  Fill in bracketed placeholders before your final submission.
                </p>
              </div>
            </div>
          )}

          {!project.is_paid && (
            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
              <p className="text-sm font-semibold text-[var(--text)]">
                Unlock clean PDF, Word &amp; LaTeX
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Your preview is watermarked. One payment unlocks all three formats for this paper.
              </p>
              <Button onClick={() => openBaseUnlockModal()} className="mt-3 w-full" size="sm">
                Unlock full paper — ₹199
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent)]" />
                <span>{project.is_paid ? 'Download clean PDF' : 'Download preview PDF'}</span>
              </span>
              <Download className="h-4 w-4 text-[var(--text-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => handleExport('docx')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent)]" />
                <span>Word document (.docx)</span>
              </span>
              {project.is_paid ? (
                <Download className="h-4 w-4 text-[var(--text-muted)]" />
              ) : (
                <Lock className="h-4 w-4 text-[var(--text-muted)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleExport('tex')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
            >
              <span className="flex items-center gap-2">
                <FileArchive className="h-4 w-4 text-[var(--accent)]" />
                <span>LaTeX source (.zip)</span>
              </span>
              {project.is_paid ? (
                <Download className="h-4 w-4 text-[var(--text-muted)]" />
              ) : (
                <Lock className="h-4 w-4 text-[var(--text-muted)]" />
              )}
            </button>
          </div>
        </div>
      )}

      {rightTab === 'viva' && (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--text)]">Viva &amp; review prep</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Practice 30 likely examiner questions generated from your paper and code, study the
            60-second cheat-sheet, and get live feedback on your answers.
          </p>
          <Link
            href={`/viva/${project.id}`}
            className={buttonClasses({ className: 'mt-4 w-full' })}
          >
            Open Viva prep
          </Link>
        </div>
      )}
    </div>
  );

  const commandActions: Array<{ label: string; shortcut?: string; action: () => void }> = [
    {
      label: editMode ? 'Turn off Select & edit' : 'Turn on Select & edit',
      shortcut: 'E',
      action: () => {
        setEditMode((v) => !v);
        setCmdOpen(false);
      },
    },
    {
      label: 'Run originality pass',
      action: () => {
        setRightTab('originality');
        setCmdOpen(false);
      },
    },
    {
      label: 'Recompile PDF',
      action: () => {
        handleRecompile();
        setCmdOpen(false);
      },
    },
    {
      label: 'Download PDF',
      action: () => {
        handleExport('pdf');
        setCmdOpen(false);
      },
    },
    {
      label: 'Open Viva prep',
      action: () => {
        window.location.href = `/viva/${project.id}`;
      },
    },
    ...sections.map((s) => ({
      label: `Jump to ${s.heading}`,
      action: () => {
        setActiveBlockId(s.block_id);
        setCmdOpen(false);
      },
    })),
  ].filter((item) => item.label.toLowerCase().includes(cmdQuery.toLowerCase()));

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]">
      {/* Studio header — compact on phones so nothing overflows */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[var(--text)]">{project.title}</h1>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {tpl.short_name} • {project.page_count || project.target_pages} pages
              {placeholders.length > 0 ? ` • ${placeholders.length} to fill` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1.5 sm:flex">
            <Button
              size="sm"
              variant={editMode ? 'primary' : 'secondary'}
              onClick={() => setEditMode((v) => !v)}
            >
              <Crop className="h-3.5 w-3.5" />
              <span>{editMode ? 'Select & edit' : 'Browse'}</span>
            </Button>

            <div className="hidden md:block">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowLatex((v) => !v)}
              >
                <Code className="h-3.5 w-3.5" />
                <span>{showLatex ? 'PDF' : 'LaTeX'}</span>
              </Button>
            </div>

            <Button
              size="sm"
              variant="secondary"
              onClick={handleRecompile}
              loading={recompiling}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${recompiling ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setCmdQuery('');
                setCmdIndex(0);
                setCmdOpen(true);
              }}
              aria-label="Open command menu"
            >
              <Command className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Commands</span>
            </Button>
          </div>

          {/* Compact mobile More trigger */}
          <div className="sm:hidden">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMobileSheet('more')}
              aria-label="More studio actions"
            >
              <MoreHorizontal className="h-4 w-4" />
              <span>More</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main 3-pane workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <aside className="hidden overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-3 lg:block">
          {renderOutlinePanel()}
        </aside>

        <section className="min-h-0 overflow-hidden lg:col-span-6">
          {showLatex ? (
            <div className="h-full overflow-auto bg-[var(--surface-subtle)] p-5">
              <pre className="font-code text-xs leading-relaxed text-[var(--text)]">
                {project.latex_source || '% LaTeX source will appear after generation.'}
              </pre>
            </div>
          ) : (
            <PdfSnippingCanvas
              pdfUrl={api.pdfUrl(project.id, pdfVersion)}
              sourceMap={project.source_map || []}
              editMode={editMode}
              activeBlockId={activeBlockId}
              patching={patching}
              onPatchSubmit={handlePatchSubmit}
              externalZoomDelta={zoomDelta}
            />
          )}
        </section>

        <aside className="hidden overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-3 lg:block">
          {renderRightPanel()}
        </aside>
      </div>

      {/* Mobile bottom toolbar */}
      <nav
        aria-label="Studio tools"
        className="grid h-14 shrink-0 grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
      >
        <button
          type="button"
          onClick={() => setMobileSheet('outline')}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--text-muted)]"
        >
          <Layers className="h-4 w-4" />
          <span>Outline</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRightTab('edit');
            setMobileSheet('panel');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${editMode ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
            }`}
        >
          <Edit3 className="h-4 w-4" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRightTab('export');
            setMobileSheet('panel');
          }}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--text-muted)]"
        >
          <Download className="h-4 w-4" />
          <span>Export</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRightTab('originality');
            setMobileSheet('panel');
          }}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--text-muted)]"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Check</span>
        </button>
      </nav>

      {/* Mobile Sheets */}
      <Sheet
        open={mobileSheet === 'outline'}
        onClose={() => setMobileSheet(null)}
        title="Sections & history"
        side="bottom"
      >
        {renderOutlinePanel()}
      </Sheet>

      <Sheet
        open={mobileSheet === 'panel'}
        onClose={() => setMobileSheet(null)}
        title="Paper tools"
        side="bottom"
      >
        {renderRightPanel()}
      </Sheet>

      <Sheet
        open={mobileSheet === 'more'}
        onClose={() => setMobileSheet(null)}
        title="Studio actions"
        side="bottom"
      >
        <div className="space-y-2.5">
          <Button
            variant={editMode ? 'primary' : 'secondary'}
            className="w-full"
            onClick={() => {
              setEditMode((v) => !v);
              setMobileSheet(null);
            }}
          >
            <Crop className="h-4 w-4" />
            <span>{editMode ? 'Select & edit: On' : 'Turn on Select & edit'}</span>
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setShowLatex((v) => !v);
              setMobileSheet(null);
            }}
          >
            <Code className="h-4 w-4" />
            <span>{showLatex ? 'Show PDF' : 'View LaTeX source'}</span>
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            loading={recompiling}
            onClick={() => {
              handleRecompile();
              setMobileSheet(null);
            }}
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh PDF</span>
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setMobileSheet(null);
              setCmdQuery('');
              setCmdIndex(0);
              setCmdOpen(true);
            }}
          >
            <Command className="h-4 w-4" />
            <span>Command menu</span>
          </Button>
        </div>
      </Sheet>

      {/* Before / After Diff Dialog with word-level highlighting + Keep / Revert */}
      <Dialog
        open={Boolean(pendingDiff)}
        onClose={() => setPendingDiff(null)}
        title={`Review edit — ${pendingDiff?.sectionLabel || ''}`}
        description={pendingDiff?.changeSummary}
        maxWidth="max-w-2xl"
      >
        {pendingDiff && wordDiff && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
                <p className="text-xs font-semibold text-[var(--text-muted)]">Before</p>
                <p className="mt-2 max-h-60 overflow-y-auto text-xs leading-relaxed text-[var(--text-muted)]">
                  {wordDiff.beforeTokens.map((tok, i) =>
                    tok.changed ? (
                      <span
                        key={i}
                        className="rounded bg-red-500/15 px-0.5 text-[var(--danger)] line-through"
                      >
                        {tok.text}
                      </span>
                    ) : (
                      <React.Fragment key={i}>{tok.text}</React.Fragment>
                    )
                  )}
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-3.5">
                <p className="text-xs font-semibold text-[var(--accent)]">After</p>
                <p className="mt-2 max-h-60 overflow-y-auto text-xs leading-relaxed text-[var(--text)]">
                  {wordDiff.afterTokens.map((tok, i) =>
                    tok.changed ? (
                      <mark
                        key={i}
                        className="rounded bg-emerald-500/20 px-0.5 font-medium text-[var(--text)]"
                      >
                        {tok.text}
                      </mark>
                    ) : (
                      <React.Fragment key={i}>{tok.text}</React.Fragment>
                    )
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => handleUndoEdit()}>
                <Undo2 className="h-4 w-4" />
                <span>Revert</span>
              </Button>
              <Button
                variant="secondary"
                loading={patching}
                onClick={() =>
                  handlePatchSubmit({
                    page_number: pendingDiff.pageNumber,
                    bounding_box: pendingDiff.boundingBox,
                    user_prompt: `${pendingDiff.userPrompt} (give another phrasing)`,
                    block_id: pendingDiff.blockId,
                    section_label: pendingDiff.sectionLabel,
                  })
                }
              >
                <RefreshCw className="h-4 w-4" />
                <span>Try again</span>
              </Button>
              <Button onClick={() => setPendingDiff(null)}>
                <Check className="h-4 w-4" />
                <span>Keep</span>
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Direct Text Editor Dialog with placeholder highlighting */}
      <Dialog
        open={Boolean(directEdit)}
        onClose={() => setDirectEdit(null)}
        title={`Edit ${directEdit?.heading || 'section'}`}
        description="Edit the text directly and recompile the PDF."
        maxWidth="max-w-2xl"
      >
        {directEdit && (
          <div className="space-y-4">
            {Array.from(directEdit.content.matchAll(PLACEHOLDER_REGEX)).length > 0 && (
              <div className="rounded-[10px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed">
                <p className="mb-1 font-semibold text-[var(--warning)]">
                  Highlighted placeholders in this section:
                </p>
                <p className="line-clamp-3 text-[var(--text-muted)]">
                  {renderHighlightedText(directEdit.content)}
                </p>
              </div>
            )}

            <Textarea
              label="Section text"
              rows={10}
              value={directEdit.content}
              onChange={(e) => setDirectEdit({ ...directEdit, content: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDirectEdit(null)}>
                Cancel
              </Button>
              <Button loading={savingDirect} onClick={handleSaveDirectEdit}>
                Save &amp; recompile
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Pre-export warning if [placeholders] remain */}
      <Dialog
        open={Boolean(pendingExportFmt)}
        onClose={() => setPendingExportFmt(null)}
        title={`${placeholders.length} ${placeholders.length === 1 ? 'value still needs' : 'values still need'} your input`}
        description="Your paper contains bracketed placeholders so results are never invented."
      >
        <div className="space-y-4">
          <ul className="max-h-44 space-y-1.5 overflow-y-auto rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs">
            {placeholders.slice(0, 8).map((p, idx) => (
              <li key={idx} className="text-[var(--text)]">
                <span className="font-medium">{p.sectionLabel}:</span>{' '}
                <span className="font-code text-[var(--warning)]">{p.token}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                const firstBlock = placeholders[0]?.blockId;
                setPendingExportFmt(null);
                if (firstBlock) openDirectEditor(firstBlock);
              }}
            >
              Fill them in
            </Button>
            <Button
              onClick={() => {
                const fmt = pendingExportFmt!;
                setPendingExportFmt(null);
                proceedExport(fmt);
              }}
            >
              Download anyway
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Command Palette with ArrowUp / ArrowDown / Enter */}
      <Dialog open={cmdOpen} onClose={() => setCmdOpen(false)} title="Command menu">
        <div className="space-y-3">
          <input
            autoFocus
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdIndex(0);
            }}
            onKeyDown={(e) => {
              if (commandActions.length === 0) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCmdIndex((i) => (i + 1) % commandActions.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCmdIndex((i) => (i - 1 + commandActions.length) % commandActions.length);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                const target = commandActions[Math.min(cmdIndex, commandActions.length - 1)];
                target?.action();
              }
            }}
            placeholder="Type a command or section name..."
            className="min-h-[42px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <div role="listbox" className="max-h-64 space-y-1 overflow-y-auto">
            {commandActions.map((cmd, idx) => {
              const selected = idx === Math.min(cmdIndex, commandActions.length - 1);
              return (
                <button
                  key={idx}
                  role="option"
                  aria-selected={selected}
                  type="button"
                  onMouseEnter={() => setCmdIndex(idx)}
                  onClick={cmd.action}
                  className={`flex min-h-[40px] w-full items-center justify-between rounded-[8px] px-3 text-left text-sm transition ${
                    selected
                      ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                      : 'hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span>{cmd.label}</span>
                  {cmd.shortcut && <Kbd>{cmd.shortcut}</Kbd>}
                </button>
              );
            })}
          </div>
        </div>
      </Dialog>

      {payModal && (
        <RazorpayModal
          open={Boolean(payModal)}
          onClose={() => setPayModal(null)}
          projectId={project.id}
          itemType={payModal.itemType}
          title={payModal.title}
          description={payModal.description}
          unlocks={payModal.unlocks}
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

export default function WorkspaceStudioPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  return (
    <RequireAuth>
      <WorkspaceContent projectId={projectId} />
    </RequireAuth>
  );
}
