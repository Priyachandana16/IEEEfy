'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { RequireAuth, useAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { PdfThumbnail } from '@/components/PdfThumbnail';
import { RazorpayModal } from '@/components/RazorpayModal';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Dropzone,
  Input,
  Progress,
  Select,
  Sheet,
  Stepper,
  Textarea,
  useToast,
} from '@/components/ui';
import { api } from '@/lib/api';
import { PUBLICATION_TEMPLATES, getTemplateMeta } from '@/lib/templates';
import { Project, PublicationTemplate } from '@/lib/types';

const DRAFT_STORAGE_PREFIX = 'ieeefy_wizard_draft_';
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function stripSectionPrefix(heading: string): string {
  return (heading || '').replace(/^(?:[IVX]+|\d+)\.\s+/i, '').trim();
}

function formatSectionPrefix(index: number, templateId: string): string {
  if (templateId.startsWith('ieee')) {
    return `${ROMAN_NUMERALS[index] || index + 1}.`;
  }
  return `${index + 1}.`;
}

function WizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  const { pushToast } = useToast();

  const initialTemplate = searchParams.get('template') || 'ieee_conf';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Step 1: Project details
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [description, setDescription] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [newPoint, setNewPoint] = useState('');
  const [basePdf, setBasePdf] = useState<File | null>(null);
  const [repoZip, setRepoZip] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; description?: string }>({});

  // Step 2: Template & pages
  const [templateId, setTemplateId] = useState(initialTemplate);
  const [targetPages, setTargetPages] = useState(6);
  const [previewTpl, setPreviewTpl] = useState<PublicationTemplate | null>(null);

  // Step 3: Outline & figures
  const [ingesting, setIngesting] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [slotBusy, setSlotBusy] = useState<string | null>(null);
  const [aiPaySlotId, setAiPaySlotId] = useState<string | null>(null);
  const sectionInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Step 4: Generation progress
  const [synthStage, setSynthStage] = useState(0);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!profile) return;
    try {
      const saved = window.localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${profile.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.authors) setAuthors(parsed.authors);
        if (parsed.githubUrl) setGithubUrl(parsed.githubUrl);
        if (parsed.description) setDescription(parsed.description);
        if (Array.isArray(parsed.keyPoints)) setKeyPoints(parsed.keyPoints);
        if (parsed.templateId && !searchParams.get('template')) setTemplateId(parsed.templateId);
        if (parsed.targetPages) setTargetPages(parsed.targetPages);
      } else if (profile.full_name) {
        setAuthors(
          profile.institution_name
            ? `${profile.full_name} — ${profile.institution_name}`
            : profile.full_name
        );
      }
    } catch {
      // ignore localStorage read errors
    }
  }, [profile, searchParams]);

  useEffect(() => {
    if (!profile) return;
    try {
      window.localStorage.setItem(
        `${DRAFT_STORAGE_PREFIX}${profile.id}`,
        JSON.stringify({
          title,
          authors,
          githubUrl,
          description,
          keyPoints,
          templateId,
          targetPages,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [profile, title, authors, githubUrl, description, keyPoints, templateId, targetPages]);

  const addKeyPoint = () => {
    const trimmed = newPoint.trim();
    if (!trimmed) return;
    setKeyPoints((prev) => [...prev, trimmed]);
    setNewPoint('');
  };

  const validateStep1 = (): boolean => {
    const errs: { title?: string; description?: string } = {};
    if (!title.trim()) errs.title = 'Enter a paper title.';
    if (!description.trim()) errs.description = 'Describe what your project does.';
    setFieldErrors(errs);

    if (errs.title) {
      const el = document.getElementById('wizard-title');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return false;
    }
    if (errs.description) {
      const el = document.getElementById('wizard-description');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return false;
    }
    return true;
  };

  const handleBuildOutline = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    setValidationError('');
    setIngesting(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('authors', authors.trim() || profile?.full_name || 'Author');
      fd.append('template_id', templateId);
      fd.append('target_pages', String(targetPages));
      fd.append('github_url', githubUrl.trim());
      fd.append('description', description.trim());
      fd.append('key_points_json', JSON.stringify(keyPoints));
      fd.append('user_id', profile?.id || 'guest');
      if (basePdf) fd.append('base_pdf', basePdf);
      if (repoZip) fd.append('repo_zip', repoZip);

      const res = await api.wizardIngest(fd);
      setProject(res.project);
      setStep(3);
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Could not analyze project files.');
    } finally {
      setIngesting(false);
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    if (!project?.outline_script?.sections) return;
    const list = [...project.outline_script.sections];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    setProject({
      ...project,
      outline_script: { ...project.outline_script, sections: list },
    });
  };

  const removeSection = (index: number) => {
    if (!project?.outline_script?.sections) return;
    const list = project.outline_script.sections.filter((_, i) => i !== index);
    setProject({
      ...project,
      outline_script: { ...project.outline_script, sections: list },
    });
  };

  const addSection = () => {
    if (!project) return;
    const current = project.outline_script?.sections || [];
    const nextIdx = current.length + 1;
    const newIndex = current.length;
    setProject({
      ...project,
      outline_script: {
        ...project.outline_script,
        sections: [
          ...current,
          {
            block_id: `blk_sec_${nextIdx}`,
            heading: `Section ${nextIdx}`,
            purpose: 'Describe your methodology or results here.',
            target_words: 400,
          },
        ],
      },
    });
    // Focus and select the newly added section heading so the user can name it right away
    setTimeout(() => {
      const input = sectionInputRefs.current[newIndex];
      if (input) {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus();
        input.select();
      }
    }, 30);
  };

  const handleUploadSlotFile = async (slotId: string, file: File) => {
    if (!project) return;
    setSlotBusy(slotId);
    try {
      const res = await api.uploadSlotImage(project.id, slotId, file);
      setProject(res.project);
      pushToast({ tone: 'success', title: 'Figure image attached' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSlotBusy(null);
    }
  };

  const handleGenerateAiDiagram = async (slotId: string) => {
    if (!project) return;
    setSlotBusy(slotId);
    try {
      const res = await api.generateSlotAiDiagram(project.id, slotId);
      setProject(res.project);
      pushToast({ tone: 'success', title: 'Diagram generated at 300 DPI' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Diagram generation failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSlotBusy(null);
    }
  };

  const handleSynthesize = async () => {
    if (!project) return;
    setStep(4);
    setValidationError('');
    setSynthStage(1);

    // Send cleanly renumbered headings matching current order
    const renumberedOutline = {
      ...project.outline_script,
      sections: (project.outline_script?.sections || []).map((sec, idx) => ({
        ...sec,
        heading: `${formatSectionPrefix(idx, templateId)} ${stripSectionPrefix(sec.heading) || `Section ${idx + 1}`}`,
      })),
    };

    const timer = setInterval(() => {
      setSynthStage((s) => (s < 3 ? s + 1 : s));
    }, 3200);

    try {
      const res = await api.synthesizeProject(project.id, {
        outline_override: renumberedOutline,
        template_id: templateId,
        target_pages: targetPages,
      });
      clearInterval(timer);
      setSynthStage(4);
      if (profile) {
        window.localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${profile.id}`);
      }
      pushToast({
        tone: 'success',
        title: 'Your paper is ready',
        description: 'Opening the PDF studio.',
      });
      setTimeout(() => {
        router.push(`/workspace/${res.project.id}`);
      }, 650);
    } catch (err) {
      clearInterval(timer);
      setValidationError(err instanceof Error ? err.message : 'Paper generation failed.');
      setStep(3);
    }
  };

  const selectedTpl = getTemplateMeta(templateId);
  const extraPages = Math.max(0, targetPages - 6);
  const estimatedUnlockTotal = 199 + extraPages * 100;

  const renderSummaryContent = () => (
    <div className="space-y-4 text-sm">
      <div>
        <p className="text-xs text-[var(--text-muted)]">Paper title</p>
        <p className="mt-0.5 font-medium text-[var(--text)]">
          {title.trim() || 'Untitled paper'}
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--text-muted)]">Template</p>
        <p className="mt-0.5 font-medium text-[var(--text)]">{selectedTpl.name}</p>
        <p className="text-xs text-[var(--text-muted)]">
          {selectedTpl.columns === 2 ? 'Two-column' : 'Single-column'} • {targetPages} pages
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--text-muted)]">Inputs attached</p>
        <ul className="mt-1 space-y-1 text-xs text-[var(--text-muted)]">
          <li>GitHub URL: {githubUrl.trim() ? 'Added' : 'None'}</li>
          <li>Source ZIP: {repoZip ? repoZip.name : 'None'}</li>
          <li>Base PDF: {basePdf ? basePdf.name : 'None'}</li>
          <li>Key points: {keyPoints.length}</li>
        </ul>
      </div>
      <div className="border-t border-[var(--border)] pt-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-[var(--text-muted)]">Preview &amp; outline</span>
          <span className="font-semibold text-[var(--success)]">Free</span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between">
          <span className="text-xs text-[var(--text-muted)]">Full export unlock later</span>
          <span className="tabular-nums font-semibold text-[var(--text)]">
            ₹{estimatedUnlockTotal}
          </span>
        </div>
        {extraPages > 0 && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Includes ₹199 base (6 pages) + {extraPages} extra page(s) at ₹100/page.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium sm:text-4xl">Create a new paper</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Drafts save automatically on this device.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSummaryOpen(true)}
            className="lg:hidden"
          >
            <ClipboardList className="h-4 w-4" />
            <span>Summary</span>
          </Button>
        </div>

        <div className="mb-8">
          <Stepper
            currentStep={step}
            steps={[
              { number: 1, label: 'Project details' },
              { number: 2, label: 'Template' },
              { number: 3, label: 'Outline & figures' },
              { number: 4, label: 'Generate paper' },
            ]}
          />
        </div>

        {validationError && (
          <div className="mb-6 rounded-[12px] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">
            {validationError}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {/* STEP 1 */}
            {step === 1 && (
              <Card className="space-y-6 p-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input
                    id="wizard-title"
                    label="Paper title *"
                    value={title}
                    error={fieldErrors.title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (fieldErrors.title && e.target.value.trim()) {
                        setFieldErrors((prev) => ({ ...prev, title: undefined }));
                      }
                    }}
                    placeholder="e.g. Low-Latency Traffic Detection Using YOLOv8"
                  />
                  <Input
                    label="Authors & college / department"
                    value={authors}
                    onChange={(e) => setAuthors(e.target.value)}
                    placeholder="Your name(s), Department, Institution"
                  />
                </div>

                <Input
                  label="Public GitHub repository URL (optional)"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  hint="We read source files only and ignore node_modules and binaries."
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Dropzone
                    label="Or upload source code (.zip)"
                    accept=".zip"
                    maxSizeMb={50}
                    file={repoZip}
                    onFileChange={setRepoZip}
                  />
                  <Dropzone
                    label="Base reference paper (.pdf, optional)"
                    accept=".pdf"
                    maxSizeMb={20}
                    file={basePdf}
                    onFileChange={setBasePdf}
                    hint="Used to frame your baseline without copying text."
                  />
                </div>

                <Textarea
                  id="wizard-description"
                  label="What does your project do? *"
                  rows={4}
                  value={description}
                  error={fieldErrors.description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description && e.target.value.trim()) {
                      setFieldErrors((prev) => ({ ...prev, description: undefined }));
                    }
                  }}
                  placeholder="Explain the problem, your approach, datasets or APIs used, and any accuracy or speed results."
                />

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[var(--text)]">
                    Key points you want included
                  </label>
                  {keyPoints.map((pt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-sm"
                    >
                      <span>{pt}</span>
                      <button
                        type="button"
                        onClick={() => setKeyPoints((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove key point"
                        className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={newPoint}
                      onChange={(e) => setNewPoint(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addKeyPoint();
                        }
                      }}
                      placeholder="Add a result, dataset, or algorithm highlight..."
                      className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
                    />
                    <Button type="button" variant="secondary" onClick={addKeyPoint}>
                      <Plus className="h-4 w-4" />
                      <span>Add</span>
                    </Button>
                  </div>
                </div>

                <div className="flex justify-end border-t border-[var(--border)] pt-4">
                  <Button
                    onClick={() => {
                      if (!validateStep1()) return;
                      setStep(2);
                    }}
                  >
                    <span>Next: Choose template</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )}

            {/* STEP 2 WITH REAL PDF PREVIEWS */}
            {step === 2 && (
              <div className="space-y-6">
                <Card className="p-6">
                  <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-semibold">Choose a template</h2>
                      <p className="text-sm text-[var(--text-muted)]">
                        Selected: <strong className="text-[var(--text)]">{selectedTpl.name}</strong>
                      </p>
                    </div>

                    <div className="w-full sm:w-48">
                      <Select
                        label="Target pages"
                        value={targetPages}
                        onChange={(e) => setTargetPages(Number(e.target.value))}
                      >
                        {[4, 5, 6, 7, 8, 9, 10, 12].map((p) => (
                          <option key={p} value={p}>
                            {p} pages {p > 6 ? `(+₹${(p - 6) * 100})` : '(base)'}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {PUBLICATION_TEMPLATES.map((tpl) => {
                      const active = tpl.id === templateId;
                      return (
                        <div
                          key={tpl.id}
                          className={`flex flex-col justify-between rounded-[12px] border p-4 transition ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() => setTemplateId(tpl.id)}
                              className="block w-full text-left"
                            >
                              <PdfThumbnail
                                pdfUrl={api.templateSamplePdfUrl(tpl.id)}
                                alt={`${tpl.name} PDF preview`}
                                className="mb-3 max-h-40"
                              />
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="text-xs font-medium text-[var(--text-muted)]">
                                    {tpl.publisher} • {tpl.columns === 2 ? '2-column' : '1-column'}
                                  </span>
                                  <h3 className="mt-0.5 text-sm font-semibold text-[var(--text)]">
                                    {tpl.name}
                                  </h3>
                                </div>
                                {active && (
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                                {tpl.description}
                              </p>
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-xs">
                            <button
                              type="button"
                              onClick={() => setPreviewTpl(tpl)}
                              className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>Zoom preview</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTemplateId(tpl.id)}
                              className="font-medium text-[var(--accent)]"
                            >
                              {active ? 'Selected' : 'Select'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button variant="secondary" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </Button>
                  <Button loading={ingesting} onClick={handleBuildOutline}>
                    {ingesting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Reading project &amp; building outline...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Create outline (free)</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3 WITH LIVE POSITIONAL NUMBERING */}
            {step === 3 && project && (
              <div className="space-y-6">
                <Card className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                    <div>
                      <h2 className="text-lg font-semibold">Review &amp; customize sections</h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Rename, reorder, add, or remove sections before generating the full text.
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={addSection}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add section</span>
                    </Button>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {(project.outline_script?.sections || []).map((sec, idx, arr) => {
                      const cleanTitle = stripSectionPrefix(sec.heading);
                      const livePrefix = formatSectionPrefix(idx, templateId);
                      return (
                        <div
                          key={sec.block_id || idx}
                          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums shrink-0 rounded bg-[var(--surface)] px-2 py-1 text-xs font-semibold text-[var(--accent)]">
                              {livePrefix}
                            </span>
                            <input
                              ref={(el) => {
                                sectionInputRefs.current[idx] = el;
                              }}
                              value={cleanTitle}
                              onChange={(e) => {
                                const next = { ...project.outline_script };
                                const list = [...(next.sections || [])];
                                list[idx] = { ...list[idx], heading: e.target.value };
                                next.sections = list;
                                setProject({ ...project, outline_script: next });
                              }}
                              aria-label={`Section ${idx + 1} heading`}
                              placeholder={`Section ${idx + 1}`}
                              className="min-h-[36px] min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                            />
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSection(idx, -1)}
                              aria-label="Move section up"
                              className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface)] disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveSection(idx, 1)}
                              aria-label="Move section down"
                              className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface)] disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={arr.length <= 2}
                              onClick={() => removeSection(idx)}
                              aria-label="Remove section"
                              className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--danger)] disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="mt-1 px-2 text-xs text-[var(--text-muted)]">{sec.purpose}</p>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">Figures &amp; diagrams</h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Upload your own screenshots for free, or generate clean diagrams for ₹49
                        each.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {(project.media_slots || []).map((slot) => (
                      <div
                        key={slot.id}
                        className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text)]">
                              {slot.title}
                            </span>
                            <Badge tone={slot.source === 'pending' ? 'neutral' : 'success'}>
                              {slot.source === 'pending'
                                ? 'Optional'
                                : slot.source === 'user_upload'
                                  ? 'Uploaded'
                                  : 'AI diagram'}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-[var(--text-muted)]">{slot.caption}</p>

                          {slot.file_path && (
                            <div className="mt-3 overflow-hidden rounded-[8px] border border-[var(--border)] bg-white p-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={`${api.mediaUrl(project.id, slot.filename)}?t=${Date.now()}`}
                                alt={slot.title}
                                className="max-h-36 w-full object-contain"
                              />
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>Upload image</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadSlotFile(slot.id, f);
                              }}
                            />
                          </label>

                          <Button
                            size="sm"
                            variant="secondary"
                            loading={slotBusy === slot.id}
                            onClick={() => setAiPaySlotId(slot.id)}
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>Generate diagram — ₹49</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button variant="secondary" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" />
                    <span>Change template</span>
                  </Button>
                  <Button onClick={handleSynthesize}>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate paper</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 4: REAL PROGRESS EXPERIENCE */}
            {step === 4 && (
              <Card className="space-y-6 p-6 sm:p-8">
                <div>
                  <h2 className="text-xl font-semibold">Generating your paper</h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    This usually takes 30–50 seconds. You can safely check the Dashboard if you
                    step away—your paper will appear there once compiled.
                  </p>
                </div>

                <Progress
                  value={synthStage === 1 ? 25 : synthStage === 2 ? 50 : synthStage === 3 ? 80 : 100}
                  label="Overall progress"
                />

                <div className="space-y-2.5">
                  {[
                    { idx: 1, label: 'Reading your repository and reference context' },
                    { idx: 2, label: 'Planning section structure and equations' },
                    { idx: 3, label: `Writing ${targetPages}-page draft in ${selectedTpl.short_name}` },
                    { idx: 4, label: 'Typesetting PDF, Word, and LaTeX files' },
                  ].map((st) => {
                    const done = synthStage > st.idx;
                    const active = synthStage === st.idx;
                    return (
                      <div
                        key={st.idx}
                        className={`flex items-center gap-3 rounded-[10px] border px-4 py-3 text-sm ${
                          done
                            ? 'border-emerald-600/25 bg-emerald-600/10 text-[var(--text)]'
                            : active
                              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text)]'
                              : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                        ) : active ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
                        ) : (
                          <span className="h-4 w-4 shrink-0 rounded-full border border-[var(--border-strong)]" />
                        )}
                        <span>{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>

          <aside className="hidden lg:col-span-4 lg:block">
            <Card className="sticky top-24 p-6">
              <h2 className="text-sm font-semibold text-[var(--text)]">Paper summary</h2>
              <div className="mt-4">{renderSummaryContent()}</div>
            </Card>
          </aside>
        </div>
      </main>

      <Sheet
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        title="Paper summary"
        side="bottom"
      >
        {renderSummaryContent()}
      </Sheet>

      <Dialog
        open={Boolean(previewTpl)}
        onClose={() => setPreviewTpl(null)}
        title={previewTpl?.name || 'Template preview'}
        description={previewTpl?.description}
        maxWidth="max-w-2xl"
      >
        {previewTpl && (
          <div className="space-y-4">
            <PdfThumbnail
              pdfUrl={api.templateSamplePdfUrl(previewTpl.id)}
              alt={`Sample page for ${previewTpl.name}`}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPreviewTpl(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setTemplateId(previewTpl.id);
                  setPreviewTpl(null);
                }}
              >
                Use this template
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {aiPaySlotId && project && (
        <RazorpayModal
          open={Boolean(aiPaySlotId)}
          onClose={() => setAiPaySlotId(null)}
          projectId={project.id}
          itemType="ai_diagram"
          title="Generate AI technical diagram"
          description={`Creates a clean 300-DPI diagram for "${
            project.media_slots.find((s) => s.id === aiPaySlotId)?.title || 'your figure'
          }".`}
          unlocks={[
            'High-resolution 300-DPI PNG embedded in PDF & Word',
            'Included inside your LaTeX source ZIP',
          ]}
          amountInr={49}
          onSuccess={() => {
            const target = aiPaySlotId;
            setAiPaySlotId(null);
            handleGenerateAiDiagram(target);
          }}
        />
      )}
    </div>
  );
}

export default function NewPaperWizardPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
        <WizardContent />
      </Suspense>
    </RequireAuth>
  );
}
