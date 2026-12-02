'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileCode2,
  FileUp,
  GitBranch,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { RazorpayModal } from '@/components/RazorpayModal';
import { api } from '@/lib/api';
import { getStoredProfile } from '@/lib/supabase';
import { PUBLICATION_TEMPLATES, getTemplateMeta } from '@/lib/templates';
import { Project } from '@/lib/types';

function WizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTemplate = searchParams.get('template') || 'ieee_conf';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Ingestion
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('Aarav Sharma, Priya Nair — Dept. of CSE');
  const [githubUrl, setGithubUrl] = useState('');
  const [description, setDescription] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>([
    'Core system architecture and module interactions',
    'Quantitative benchmark metrics vs baseline',
  ]);
  const [newPoint, setNewPoint] = useState('');
  const [basePdf, setBasePdf] = useState<File | null>(null);
  const [repoZip, setRepoZip] = useState<File | null>(null);

  // Step 2: Template & Layout
  const [templateId, setTemplateId] = useState(initialTemplate);
  const [targetPages, setTargetPages] = useState(6);

  // Step 3: Script & Media Slotter
  const [ingesting, setIngesting] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [slotBusy, setSlotBusy] = useState<string | null>(null);
  const [aiPaySlotId, setAiPaySlotId] = useState<string | null>(null);

  // Step 4: Synthesis Progress
  const [synthStage, setSynthStage] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const p = getStoredProfile();
    if (p?.full_name && authors.startsWith('Aarav Sharma')) {
      setAuthors(`${p.full_name} — ${p.institution_name || 'Dept. of Engineering'}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addKeyPoint = () => {
    const trimmed = newPoint.trim();
    if (!trimmed) return;
    setKeyPoints((prev) => [...prev, trimmed]);
    setNewPoint('');
  };

  const handleIngestAndBuildOutline = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Please provide both a Paper Title and Project Description.');
      return;
    }
    setError('');
    setIngesting(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('authors', authors.trim() || 'Research Author');
      fd.append('template_id', templateId);
      fd.append('target_pages', String(targetPages));
      fd.append('github_url', githubUrl.trim());
      fd.append('description', description.trim());
      fd.append('key_points_json', JSON.stringify(keyPoints));
      fd.append('user_id', getStoredProfile().id || 'demo-user');
      if (basePdf) fd.append('base_pdf', basePdf);
      if (repoZip) fd.append('repo_zip', repoZip);

      const res = await api.wizardIngest(fd);
      setProject(res.project);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ingestion failed');
    } finally {
      setIngesting(false);
    }
  };

  const handleUploadSlotFile = async (slotId: string, file: File) => {
    if (!project) return;
    setSlotBusy(slotId);
    setError('');
    try {
      const res = await api.uploadSlotImage(project.id, slotId, file);
      setProject(res.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setSlotBusy(null);
    }
  };

  const handleGenerateAiDiagram = async (slotId: string) => {
    if (!project) return;
    setSlotBusy(slotId);
    setError('');
    try {
      const res = await api.generateSlotAiDiagram(project.id, slotId);
      setProject(res.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Diagram generation failed');
    } finally {
      setSlotBusy(null);
    }
  };

  const handleSynthesizeAndCompile = async () => {
    if (!project) return;
    setStep(4);
    setError('');
    setSynthStage(1);

    const timer = setInterval(() => {
      setSynthStage((s) => (s < 3 ? s + 1 : s));
    }, 1800);

    try {
      const res = await api.synthesizeProject(project.id, {
        outline_override: project.outline_script,
        template_id: templateId,
        target_pages: targetPages,
      });
      clearInterval(timer);
      setSynthStage(4);
      setTimeout(() => {
        router.push(`/workspace/${res.project.id}`);
      }, 650);
    } catch (err) {
      clearInterval(timer);
      setError(err instanceof Error ? err.message : 'Synthesis failed');
      setStep(3);
    }
  };

  const extraPages = Math.max(0, targetPages - 6);
  const selectedTpl = getTemplateMeta(templateId);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111111]">
      <Navbar theme="light" />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
        {/* WIZARD PROGRESS HEADER */}
        <div className="mb-8 border-b border-[#E5E4DF] pb-6">
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
            4-Step Paper Creation Wizard
          </p>
          <h1 className="mt-1 font-editorial text-4xl">Craft Your Manuscript</h1>

          <div className="mt-6 grid grid-cols-4 gap-2">
            {[
              { num: 1, label: '1. Ingestion' },
              { num: 2, label: '2. Template & Layout' },
              { num: 3, label: '3. Script & Media' },
              { num: 4, label: '4. Synthesis & Compile' },
            ].map((item) => (
              <div
                key={item.num}
                className={`rounded-md border px-3 py-2 font-mono-tech text-[11px] transition ${
                  step === item.num
                    ? 'border-[#111111] bg-[#111111] text-[#FAF9F6]'
                    : step > item.num
                      ? 'border-[#C8A96A]/50 bg-[#C8A96A]/15 text-[#111111]'
                      : 'border-[#E5E4DF] bg-white text-[#5A5A5E]'
                }`}
              >
                {item.label}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* STEP 1: INGESTION */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 rounded-2xl border border-[#E5E4DF] bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  Paper Title *
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Adaptive Transformer Partitioning for Edge NPUs"
                  className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  Authors & Affiliation
                </label>
                <input
                  value={authors}
                  onChange={(e) => setAuthors(e.target.value)}
                  placeholder="Student 1, Student 2, Prof. Guide — Dept. of CSE"
                  className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>Public GitHub Repo URL</span>
                </label>
                <input
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/project-repo"
                  className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>Or Upload Source Code (.zip)</span>
                </label>
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => setRepoZip(e.target.files?.[0] || null)}
                  className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#5A5A5E]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                <FileUp className="h-3.5 w-3.5" />
                <span>Upload Base Reference Paper (.pdf, optional)</span>
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setBasePdf(e.target.files?.[0] || null)}
                className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#5A5A5E]"
              />
              <p className="mt-1 text-[11px] text-[#5A5A5E]">
                IEEEfy extracts equations and baseline context from your base PDF while guarding
                against verbatim overlap.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                Project Technical Description *
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your methodology, dataset/inputs, model or system pipeline, and experimental results..."
                className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                Must-Include Key Points
              </label>
              <div className="space-y-2">
                {keyPoints.map((pt, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <span>• {pt}</span>
                    <button
                      type="button"
                      onClick={() => setKeyPoints((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-[#5A5A5E] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  value={newPoint}
                  onChange={(e) => setNewPoint(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addKeyPoint();
                    }
                  }}
                  placeholder="Add a technical contribution, dataset name, or metric..."
                  className="flex-1 rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={addKeyPoint}
                  className="inline-flex items-center gap-1 rounded-md border border-[#111111] px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!title.trim() || !description.trim()) {
                    setError('Please enter a Paper Title and Technical Description before continuing.');
                    return;
                  }
                  setError('');
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-6 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272b]"
              >
                <span>Choose Publication Template</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: TEMPLATE & LAYOUT */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E5E4DF] pb-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-editorial text-2xl">Select from 10 Publication Templates</h2>
                  <p className="text-xs text-[#5A5A5E]">
                    Selected: <strong>{selectedTpl.name}</strong> ({selectedTpl.columns}-Column)
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-4 py-2.5">
                  <Layers className="h-4 w-4 text-[#C8A96A]" />
                  <div className="text-xs">
                    <span className="font-medium">Target Pages:</span>
                    <span className="ml-2 font-mono-tech text-[#5A5A5E]">
                      {extraPages > 0 ? `+₹${extraPages * 100} extra` : 'Included in ₹199'}
                    </span>
                  </div>
                  <select
                    value={targetPages}
                    onChange={(e) => setTargetPages(Number(e.target.value))}
                    className="rounded border border-[#E5E4DF] bg-white px-2 py-1 font-mono-tech text-xs outline-none"
                  >
                    {[4, 5, 6, 7, 8, 9, 10, 12].map((p) => (
                      <option key={p} value={p}>
                        {p} Pages
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {PUBLICATION_TEMPLATES.map((tpl) => {
                  const active = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        active
                          ? 'border-[#111111] bg-[#FAF9F6] ring-1 ring-[#111111]'
                          : 'border-[#E5E4DF] bg-white hover:border-[#C8A96A]'
                      }`}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div>
                          <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#5A5A5E]">
                            {tpl.publisher} • {tpl.columns}-Column
                          </span>
                          <h3 className="mt-1 font-editorial text-xl text-[#111111]">{tpl.name}</h3>
                        </div>
                        {active && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#C8A96A]">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-[#5A5A5E]">{tpl.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E4DF] bg-white px-4 py-2.5 text-xs font-medium text-[#111111]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Ingestion</span>
              </button>
              <button
                type="button"
                disabled={ingesting}
                onClick={handleIngestAndBuildOutline}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-6 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272b] disabled:opacity-60"
              >
                {ingesting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#C8A96A]" />
                    <span>Parsing Repo & Generating Script...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#C8A96A]" />
                    <span>Generate Script & Figure Slots (Free)</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: SCRIPT & MEDIA SLOTTER */}
        {step === 3 && project && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6">
              <div className="border-b border-[#E5E4DF] pb-4">
                <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                  AI-Structured Manuscript Script
                </p>
                <h2 className="mt-1 font-editorial text-3xl">{project.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#5A5A5E]">
                  {project.outline_script?.abstract_angle}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {(project.outline_script?.sections || []).map((sec, idx) => (
                  <div
                    key={sec.block_id || idx}
                    className="rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        value={sec.heading}
                        onChange={(e) => {
                          const next = { ...project.outline_script };
                          const list = [...(next.sections || [])];
                          list[idx] = { ...list[idx], heading: e.target.value };
                          next.sections = list;
                          setProject({ ...project, outline_script: next });
                        }}
                        className="w-full bg-transparent font-medium text-[#111111] outline-none"
                      />
                      <span className="shrink-0 font-mono-tech text-[10px] text-[#5A5A5E]">
                        ~{sec.target_words} words
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5A5A5E]">{sec.purpose}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* MEDIA SLOTTER */}
            <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6">
              <div className="mb-4">
                <h3 className="font-editorial text-2xl">Figure & Diagram Slots</h3>
                <p className="text-xs text-[#5A5A5E]">
                  Upload your own screenshots/charts for free, or auto-generate crisp 300-DPI
                  vector-grade diagrams with AI (₹49/diagram).
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(project.media_slots || []).map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C8A96A]">
                          {slot.id.toUpperCase()}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 font-mono-tech text-[10px] text-[#5A5A5E]">
                          {slot.source === 'pending'
                            ? 'Optional Slot'
                            : slot.source === 'user_upload'
                              ? 'Uploaded (Free)'
                              : 'AI Generated (300 DPI)'}
                        </span>
                      </div>
                      <h4 className="mt-2 font-medium text-[#111111]">{slot.title}</h4>
                      <p className="mt-1 text-xs text-[#5A5A5E]">{slot.caption}</p>

                      {slot.file_path && (
                        <div className="mt-3 overflow-hidden rounded-lg border border-[#E5E4DF] bg-white p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`${api.mediaUrl(project.id, slot.filename)}?t=${Date.now()}`}
                            alt={slot.title}
                            className="max-h-40 w-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#111111]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Upload Image (Free)</span>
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

                      <button
                        type="button"
                        disabled={slotBusy === slot.id}
                        onClick={() => setAiPaySlotId(slot.id)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-3 py-1.5 text-xs font-medium text-[#C8A96A] transition hover:bg-[#26262a] disabled:opacity-60"
                      >
                        {slotBusy === slot.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>Generate with AI (₹49)</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E4DF] bg-white px-4 py-2.5 text-xs font-medium text-[#111111]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Change Template</span>
              </button>
              <button
                type="button"
                onClick={handleSynthesizeAndCompile}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-6 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272b]"
              >
                <Sparkles className="h-4 w-4 text-[#C8A96A]" />
                <span>Synthesize & Compile Paper</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 4: SYNTHESIS & COMPILE PROGRESS */}
        {step === 4 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-xl rounded-2xl border border-[#111111] bg-[#0A0A0C] p-8 text-[#F4F4F0]"
          >
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
              Live Compilation Pipeline
            </p>
            <h2 className="mt-2 font-editorial text-3xl">Synthesizing & Typesetting...</h2>

            <div className="mt-6 space-y-3">
              {[
                { idx: 1, label: 'Parsing GitHub repository & architectural symbols' },
                { idx: 2, label: 'Extracting base-paper context & mathematical formulation' },
                { idx: 3, label: `Drafting ${targetPages}-page sections via gpt-4o-mini` },
                { idx: 4, label: `Compiling ${selectedTpl.short_name} LaTeX, PDF & DOCX` },
              ].map((st) => {
                const done = synthStage > st.idx;
                const active = synthStage === st.idx;
                return (
                  <div
                    key={st.idx}
                    className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-xs transition ${
                      done
                        ? 'border-[#C8A96A]/40 bg-[#C8A96A]/10 text-[#F4F4F0]'
                        : active
                          ? 'border-white/30 bg-[#121216] text-[#F4F4F0]'
                          : 'border-white/10 bg-[#0A0A0C] text-[#F4F4F0]/45'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A96A]" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#C8A96A]" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-white/20" />
                    )}
                    <span>{st.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </main>

      {aiPaySlotId && project && (
        <RazorpayModal
          open={Boolean(aiPaySlotId)}
          onClose={() => setAiPaySlotId(null)}
          projectId={project.id}
          itemType="ai_diagram"
          title="AI Technical Diagram (300 DPI)"
          description={`Auto-generate crisp publication diagram for ${aiPaySlotId.toUpperCase()} via gpt-4o-mini + Matplotlib.`}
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
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <WizardContent />
    </Suspense>
  );
}

