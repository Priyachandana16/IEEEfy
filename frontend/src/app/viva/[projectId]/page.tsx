'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';
import { api } from '@/lib/api';
import { Project, VivaQuestion } from '@/lib/types';

export default function VivaStudioPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<'cheatsheet' | 'questions' | 'simulator'>('cheatsheet');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [expandedQ, setExpandedQ] = useState<number | null>(1);

  // Simulator state
  const [simIndex, setSimIndex] = useState(0);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [grading, setGrading] = useState(false);
  const [listening, setListening] = useState(false);
  const [gradeResult, setGradeResult] = useState<{
    score: number;
    verdict: string;
    strengths: string;
    missing_points: string;
    polished_response: string;
    next_follow_up?: string;
  } | null>(null);

  const [payModal, setPayModal] = useState<{
    itemType: PaymentItemType;
    tier: 'solo' | 'team';
    title: string;
    description: string;
    amount: number;
  } | null>(null);

  useEffect(() => {
    api
      .getProject(projectId)
      .then((res) => setProject(res.project))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load project'))
      .finally(() => setLoading(false));
  }, [projectId]);

  const handleGenerateViva = async (tier: 'solo' | 'team') => {
    if (!project) return;
    setGenerating(true);
    setError('');
    try {
      const res = await api.generateViva(project.id, tier);
      setProject(res.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Viva generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleGradeAnswer = async (q: VivaQuestion) => {
    if (!project || !studentAnswer.trim()) return;
    setGrading(true);
    setGradeResult(null);
    try {
      const res = await api.gradeVivaAnswer(project.id, {
        question: q.question,
        ideal_answer: q.ideal_answer,
        student_answer: studentAnswer.trim(),
      });
      setGradeResult(res.grade);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grading failed');
    } finally {
      setGrading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice recognition is not supported in this browser; please type your defense answer.');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript || '';
      setStudentAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0C] text-[#F4F4F0]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C8A96A]" />
        <span className="font-mono-tech text-xs">Loading Viva Prep Studio...</span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] text-[#F4F4F0]">
        <p className="font-editorial text-3xl">Manuscript Not Found</p>
        <Link href="/dashboard" className="mt-4 rounded bg-[#C8A96A] px-4 py-2 text-xs text-[#0A0A0C]">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const viva = project.viva_data;
  const questions = viva?.questions || [];
  const categories = ['ALL', ...Array.from(new Set(questions.map((q) => q.category)))];
  const filteredQuestions =
    categoryFilter === 'ALL' ? questions : questions.filter((q) => q.category === categoryFilter);
  const currentSimQ = questions[simIndex % Math.max(1, questions.length)];

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F0]">
      <Navbar theme="dark" />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div>
            <Link
              href={`/workspace/${project.id}`}
              className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#C8A96A] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Visual Studio</span>
            </Link>
            <h1 className="mt-2 font-editorial text-4xl sm:text-5xl">AI Viva & Review Prep Studio</h1>
            <p className="mt-1 text-xs text-[#F4F4F0]/65">{project.title}</p>
          </div>

          {viva && (
            <button
              type="button"
              disabled={generating}
              onClick={() => handleGenerateViva((project.viva_tier as 'solo' | 'team') || 'solo')}
              className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#121216] px-4 py-2 text-xs text-[#F4F4F0] hover:border-[#C8A96A]"
            >
              {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#C8A96A]" />}
              <span>Regenerate 30 Questions</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-400/30 bg-red-950/50 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* LOCKED / NOT YET GENERATED STATE */}
        {!viva ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="obsidian-card flex flex-col justify-between rounded-2xl p-7">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                  Individual Defense Room
                </span>
                <h2 className="mt-2 font-editorial text-3xl">Solo Scholar Viva Prep</h2>
                <p className="mt-2 font-editorial text-4xl text-[#C8A96A]">₹300</p>
                <ul className="mt-5 space-y-2.5 text-xs text-[#F4F4F0]/80">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>30 tricky professor/panel questions & ideal answers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>60-second Architecture Defense Cheat-Sheet</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>Interactive Mock Viva Simulator with live AI grading</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={() => {
                  if (project.viva_unlocked) {
                    handleGenerateViva('solo');
                  } else {
                    setPayModal({
                      itemType: 'viva_solo',
                      tier: 'solo',
                      title: 'Viva & Review Prep (Individual)',
                      description: '30 custom panel questions, defense cheat-sheet, and AI Mock Viva.',
                      amount: 300,
                    });
                  }
                }}
                className="mt-7 w-full rounded-lg bg-[#C8A96A] px-4 py-3 text-sm font-medium text-[#0A0A0C] transition hover:bg-[#d8bb7f] disabled:opacity-60"
              >
                {generating
                  ? 'Generating 30 Panel Questions...'
                  : project.viva_unlocked
                    ? 'Generate Viva Pack Now'
                    : 'Unlock Solo Viva Room — ₹300'}
              </button>
            </div>

            <div className="obsidian-card flex flex-col justify-between rounded-2xl border-[#C8A96A]/45 p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    B.Tech / Capstone Team of 4
                  </span>
                  <span className="rounded bg-[#C8A96A]/20 px-2 py-0.5 font-mono-tech text-[10px] text-[#C8A96A]">
                    ₹125 / member
                  </span>
                </div>
                <h2 className="mt-2 font-editorial text-3xl">Shared Team Viva Room</h2>
                <p className="mt-2 font-editorial text-4xl text-[#C8A96A]">₹499</p>
                <ul className="mt-5 space-y-2.5 text-xs text-[#F4F4F0]/80">
                  <li className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#C8A96A]" />
                    <span>Role-tagged questions for all 4 project teammates</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>Codebase + Equation cross-examination traps</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>Unlimited Mock Viva voice & text grading</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={() => {
                  if (project.viva_unlocked) {
                    handleGenerateViva('team');
                  } else {
                    setPayModal({
                      itemType: 'viva_team',
                      tier: 'team',
                      title: 'Viva & Review Prep (Team of 4)',
                      description: 'Shared team Viva room with role-specific defense prep for 4 members.',
                      amount: 499,
                    });
                  }
                }}
                className="mt-7 w-full rounded-lg border border-[#C8A96A] bg-[#121216] px-4 py-3 text-sm font-medium text-[#C8A96A] transition hover:bg-[#C8A96A] hover:text-[#0A0A0C] disabled:opacity-60"
              >
                {generating
                  ? 'Synthesizing Team Viva Room...'
                  : project.viva_unlocked
                    ? 'Generate Team Viva Pack'
                    : 'Unlock Team Viva Room — ₹499'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* STUDIO MODE TABS */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
              {[
                { id: 'cheatsheet', label: 'Architecture Cheat-Sheet', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { id: 'questions', label: `Top ${questions.length} Panel Questions`, icon: <ShieldAlert className="h-3.5 w-3.5" /> },
                { id: 'simulator', label: 'Interactive Mock Viva Simulator', icon: <Mic className="h-3.5 w-3.5" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as 'cheatsheet' | 'questions' | 'simulator')}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition ${
                    activeTab === t.id
                      ? 'bg-[#C8A96A] text-[#0A0A0C]'
                      : 'border border-white/15 bg-[#121216] text-[#F4F4F0]/80 hover:border-[#C8A96A]/50'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* TAB 1: ARCHITECTURE CHEAT-SHEET */}
            {activeTab === 'cheatsheet' && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#121216] p-6 lg:col-span-2">
                  <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    60-Second Opening Pitch
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#F4F4F0]/90">
                    {viva.cheat_sheet.elevator_pitch}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121216] p-6">
                  <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    Core Novelty Points
                  </p>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#F4F4F0]/85">
                    {viva.cheat_sheet.core_novelty.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono-tech text-[#C8A96A]">0{i + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121216] p-6">
                  <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    Architecture Flow
                  </p>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#F4F4F0]/85">
                    {viva.cheat_sheet.architecture_flow.map((step, i) => (
                      <li key={i} className="rounded border border-white/10 bg-[#0A0A0C] px-3 py-2">
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121216] p-6">
                  <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    Key Metrics to Quote Under Pressure
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-[#F4F4F0]/85">
                    {viva.cheat_sheet.key_metrics_to_quote.map((m, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C8A96A]" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121216] p-6">
                  <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    Likely Weakness Rebuttals
                  </p>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#F4F4F0]/85">
                    {viva.cheat_sheet.likely_weakness_rebuttals.map((r, i) => (
                      <li key={i} className="rounded border border-white/10 bg-[#0A0A0C] p-3">
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 2: 30 PANEL QUESTIONS */}
            {activeTab === 'questions' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-md border px-3 py-1 font-mono-tech text-[11px] transition ${
                        categoryFilter === cat
                          ? 'border-[#C8A96A] bg-[#C8A96A]/15 text-[#C8A96A]'
                          : 'border-white/10 bg-[#121216] text-[#F4F4F0]/65'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredQuestions.map((q) => {
                    const isOpen = expandedQ === q.id;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-white/10 bg-[#121216] transition hover:border-white/20"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedQ(isOpen ? null : q.id)}
                          className="flex w-full items-start justify-between gap-4 p-4 text-left"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                              <span className="text-[#C8A96A]">Q{q.id}</span>
                              <span className="rounded bg-white/10 px-2 py-0.5 text-[#F4F4F0]/80">
                                {q.category}
                              </span>
                              <span className="rounded border border-[#C8A96A]/30 px-2 py-0.5 text-[#C8A96A]">
                                {q.difficulty}
                              </span>
                              {q.assigned_role && (
                                <span className="text-[#F4F4F0]/50">{q.assigned_role}</span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-medium text-[#F4F4F0]">{q.question}</p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-[#C8A96A]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[#F4F4F0]/50" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="space-y-3 border-t border-white/10 bg-[#0A0A0C] p-4 text-xs">
                            <div>
                              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-emerald-400">
                                Ideal Panel Answer
                              </span>
                              <p className="mt-1 leading-relaxed text-[#F4F4F0]/90">
                                {q.ideal_answer}
                              </p>
                            </div>
                            {q.follow_up_trap && (
                              <div className="rounded border border-amber-400/20 bg-amber-500/5 p-2.5">
                                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#C8A96A]">
                                  Follow-Up Trap to Watch For:
                                </span>
                                <p className="mt-0.5 text-[#F4F4F0]/75">{q.follow_up_trap}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: INTERACTIVE MOCK VIVA SIMULATOR */}
            {activeTab === 'simulator' && currentSimQ && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-white/10 bg-[#121216] p-6 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                      Examiner Question {simIndex + 1} of {questions.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSimIndex((i) => (i + 1) % questions.length);
                        setStudentAnswer('');
                        setGradeResult(null);
                      }}
                      className="rounded border border-white/15 px-3 py-1 font-mono-tech text-[11px] hover:border-[#C8A96A]"
                    >
                      Next Question →
                    </button>
                  </div>

                  <h3 className="font-editorial text-2xl leading-snug text-[#F4F4F0]">
                    &ldquo;{currentSimQ.question}&rdquo;
                  </h3>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-mono-tech text-[10px] uppercase tracking-wider text-[#F4F4F0]/60">
                        Your Spoken / Written Defense
                      </label>
                      <button
                        type="button"
                        onClick={toggleVoiceInput}
                        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] transition ${
                          listening
                            ? 'bg-red-500/20 text-red-300'
                            : 'border border-white/15 bg-[#0A0A0C] text-[#F4F4F0]/80'
                        }`}
                      >
                        {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[#C8A96A]" />}
                        <span>{listening ? 'Stop Mic' : 'Dictate Answer'}</span>
                      </button>
                    </div>
                    <textarea
                      rows={5}
                      value={studentAnswer}
                      onChange={(e) => setStudentAnswer(e.target.value)}
                      placeholder="Explain your design choice, complexity, or evaluation results concisely as if addressing an external examiner..."
                      className="w-full rounded-lg border border-white/15 bg-[#0A0A0C] p-3.5 text-sm text-[#F4F4F0] outline-none focus:border-[#C8A96A]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={grading || !studentAnswer.trim()}
                    onClick={() => handleGradeAnswer(currentSimQ)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8A96A] px-4 py-3 text-sm font-medium text-[#0A0A0C] transition hover:bg-[#d8bb7f] disabled:opacity-50"
                  >
                    {grading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Examiner Evaluating Response...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Submit for Real-Time Examiner Grading</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121216] p-6 lg:col-span-5">
                  <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-widest text-[#C8A96A]">
                    <Award className="h-4 w-4" />
                    <span>Examiner Scorecard</span>
                  </div>

                  {!gradeResult ? (
                    <p className="mt-4 text-xs leading-relaxed text-[#F4F4F0]/55">
                      Submit your response to receive a 1–10 panel grade, missing technical points,
                      and a polished 2-sentence authoritative phrasing.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4 text-xs">
                      <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
                        <span className="font-editorial text-4xl text-[#C8A96A]">
                          {gradeResult.score}/10
                        </span>
                        <span className="rounded bg-white/10 px-2.5 py-1 font-mono-tech text-[11px]">
                          {gradeResult.verdict}
                        </span>
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-emerald-400">
                          Strengths
                        </p>
                        <p className="mt-1 text-[#F4F4F0]/85">{gradeResult.strengths}</p>
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-amber-300">
                          Missing Technical Points
                        </p>
                        <p className="mt-1 text-[#F4F4F0]/85">{gradeResult.missing_points}</p>
                      </div>
                      <div className="rounded-lg border border-[#C8A96A]/30 bg-[#0A0A0C] p-3">
                        <p className="font-mono-tech text-[10px] uppercase text-[#C8A96A]">
                          Polished Panel Delivery
                        </p>
                        <p className="mt-1 leading-relaxed text-[#F4F4F0]">
                          {gradeResult.polished_response}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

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
            const tier = payModal.tier;
            setPayModal(null);
            handleGenerateViva(tier);
          }}
        />
      )}
    </div>
  );
}

