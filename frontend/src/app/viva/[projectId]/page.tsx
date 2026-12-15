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
  Clock,
  Copy,
  Layers,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { RequireAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';
import {
  Badge,
  Button,
  Card,
  Progress,
  Select,
  Skeleton,
  Tabs,
  Textarea,
  buttonClasses,
  useToast,
} from '@/components/ui';
import { PaymentRequiredError, api } from '@/lib/api';
import { Project, VivaQuestion } from '@/lib/types';

function VivaContent({ projectId }: { projectId: string }) {
  const { pushToast } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [vivaStage, setVivaStage] = useState(0);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('cheatsheet');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [expandedQ, setExpandedQ] = useState<number | null>(1);

  // Flashcard study mode
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Mock Viva + timer + progress
  const [simIndex, setSimIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [grading, setGrading] = useState(false);
  const [listening, setListening] = useState(false);
  const [scoresByQ, setScoresByQ] = useState<Record<number, number>>({});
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
    unlocks: string[];
    amount: number;
  } | null>(null);

  useEffect(() => {
    api
      .getProject(projectId)
      .then((res) => setProject(res.project))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load Viva room'))
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    if (project?.title) {
      document.title = `${project.title} · Viva Prep · IEEEfy`;
    } else {
      document.title = 'Viva Prep · IEEEfy';
    }
  }, [project?.title]);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const openVivaPayModal = (tier: 'solo' | 'team') => {
    if (tier === 'team') {
      setPayModal({
        itemType: 'viva_team',
        tier: 'team',
        title: 'Upgrade to Team Viva room',
        description: 'Role-tagged defense questions for 4 teammates and shareable practice room.',
        unlocks: ['Questions tagged for 4 teammates', 'Shareable team link', 'Timed mock viva'],
        amount: 499,
      });
    } else {
      setPayModal({
        itemType: 'viva_solo',
        tier: 'solo',
        title: 'Viva prep (individual)',
        description: '30 examiner questions, cheat-sheet, flashcards, and timed mock viva.',
        unlocks: ['30 custom Q&As', 'Flashcard study mode', 'Timed mock viva + grading'],
        amount: 300,
      });
    }
  };

  const handleGenerateViva = async (tier: 'solo' | 'team') => {
    if (!project) return;
    setGenerating(true);
    setVivaStage(1);
    setError('');
    const timer = setInterval(() => {
      setVivaStage((s) => (s < 3 ? s + 1 : s));
    }, 4500);
    try {
      const res = await api.generateViva(project.id, tier);
      clearInterval(timer);
      setVivaStage(4);
      setProject(res.project);
      pushToast({ tone: 'success', title: '30 Viva questions ready' });
    } catch (err) {
      clearInterval(timer);
      if (err instanceof PaymentRequiredError) {
        setGenerating(false);
        openVivaPayModal(tier);
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not generate Viva pack.');
    } finally {
      clearInterval(timer);
      setGenerating(false);
    }
  };

  const handleGradeAnswer = async (q: VivaQuestion) => {
    if (!project || !studentAnswer.trim()) return;
    setGrading(true);
    setTimerRunning(false);
    setGradeResult(null);
    try {
      const res = await api.gradeVivaAnswer(project.id, {
        question: q.question,
        ideal_answer: q.ideal_answer,
        student_answer: studentAnswer.trim(),
      });
      setGradeResult(res.grade);
      setScoresByQ((prev) => ({ ...prev, [q.id]: res.grade.score }));
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Grading failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGrading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      pushToast({
        tone: 'info',
        title: 'Voice input unavailable in this browser',
        description: 'Type your answer in the text box instead.',
      });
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

  const copyTeamLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast({ tone: 'success', title: 'Team link copied to clipboard' });
    } catch {
      pushToast({ tone: 'info', title: 'Copy the URL from your browser address bar' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <Navbar />
        <div className="mx-auto max-w-6xl space-y-4 p-6">
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="text-2xl font-semibold">Paper not found</h1>
          <Link href="/dashboard" className={buttonClasses({ className: 'mt-4' })}>
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const viva = project.viva_data;
  const questions = viva?.questions || [];
  const categories = ['ALL', ...Array.from(new Set(questions.map((q) => q.category)))];
  const difficulties = ['ALL', ...Array.from(new Set(questions.map((q) => q.difficulty)))];
  const roles = ['ALL', ...Array.from(new Set(questions.map((q) => q.assigned_role).filter(Boolean)))];

  const filteredQuestions = questions.filter((q) => {
    if (categoryFilter !== 'ALL' && q.category !== categoryFilter) return false;
    if (difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter) return false;
    if (roleFilter !== 'ALL' && q.assigned_role !== roleFilter) return false;
    return true;
  });

  const currentCard = questions[cardIndex % Math.max(1, questions.length)];
  const currentSimQ = questions[simIndex % Math.max(1, questions.length)];
  const answeredCount = Object.keys(scoresByQ).length;
  const avgScore =
    answeredCount > 0
      ? (Object.values(scoresByQ).reduce((a, b) => a + b, 0) / answeredCount).toFixed(1)
      : '—';

  const formatTimer = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 md:flex-row md:items-end">
          <div>
            <Link
              href={`/workspace/${project.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to paper studio</span>
            </Link>
            <h1 className="mt-2 font-display text-3xl font-medium sm:text-4xl">
              Viva &amp; review prep
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{project.title}</p>
          </div>

          {viva && (
            <div className="flex flex-wrap items-center gap-2">
              {project.viva_tier === 'team' ? (
                <Button size="sm" variant="secondary" onClick={copyTeamLink}>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy team link</span>
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => openVivaPayModal('team')}>
                  <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Upgrade to team — ₹499</span>
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                loading={generating}
                onClick={() => handleGenerateViva((project.viva_tier as 'solo' | 'team') || 'solo')}
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Refresh questions</span>
              </Button>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-6 rounded-[12px] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-[var(--danger)]">
            {error}
          </div>
        )}

        {generating ? (
          <Card className="mx-auto mt-8 max-w-2xl space-y-6 p-6 sm:p-8">
            <div>
              <h2 className="text-xl font-semibold">Preparing your Viva room</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Reading your manuscript and codebase to craft 30 examiner questions (~40 seconds).
              </p>
            </div>
            <Progress
              value={vivaStage === 1 ? 25 : vivaStage === 2 ? 55 : vivaStage === 3 ? 82 : 100}
              label="Preparation progress"
            />
            <div className="space-y-2.5">
              {[
                { idx: 1, label: 'Analyzing your paper and repository architecture' },
                { idx: 2, label: 'Writing 30 tricky panel questions & ideal answers' },
                { idx: 3, label: 'Building your 60-second defense cheat-sheet' },
                { idx: 4, label: 'Finalizing flashcards & mock viva simulator' },
              ].map((st) => {
                const done = vivaStage > st.idx;
                const active = vivaStage === st.idx;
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
        ) : !viva ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <Badge>Individual</Badge>
                <h2 className="mt-3 text-2xl font-semibold">Solo Viva prep</h2>
                <p className="tabular-nums mt-2 text-3xl font-semibold">₹300</p>
                <ul className="mt-5 space-y-2.5 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                    <span>30 likely panel questions from your paper &amp; code</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                    <span>60-second cheat-sheet &amp; flashcards</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                    <span>Timed mock viva with typed or voice answers</span>
                  </li>
                </ul>
              </div>
              <Button
                className="mt-7 w-full"
                loading={generating}
                onClick={() => {
                  if (project.viva_unlocked) handleGenerateViva('solo');
                  else {
                    setPayModal({
                      itemType: 'viva_solo',
                      tier: 'solo',
                      title: 'Viva prep (individual)',
                      description: '30 examiner questions, cheat-sheet, flashcards, and timed mock viva.',
                      unlocks: ['30 custom Q&As', 'Flashcard study mode', 'Timed mock viva + grading'],
                      amount: 300,
                    });
                  }
                }}
              >
                {project.viva_unlocked ? 'Generate Viva pack' : 'Unlock solo Viva prep — ₹300'}
              </Button>
            </Card>

            <Card className="flex flex-col justify-between border-[var(--accent)] p-6 ring-1 ring-[var(--accent)] sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="accent">Team of 4</Badge>
                  <span className="text-xs text-[var(--text-muted)]">₹125 / member</span>
                </div>
                <h2 className="mt-3 text-2xl font-semibold">Team Viva room</h2>
                <p className="tabular-nums mt-2 text-3xl font-semibold">₹499</p>
                <ul className="mt-5 space-y-2.5 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span>Questions assigned across 4 member roles</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                    <span>Shareable link for your whole team</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                    <span>Unlimited mock viva practice &amp; scoring</span>
                  </li>
                </ul>
              </div>
              <Button
                variant="secondary"
                className="mt-7 w-full"
                loading={generating}
                onClick={() => {
                  if (project.viva_unlocked && project.viva_tier === 'team') {
                    handleGenerateViva('team');
                  } else {
                    openVivaPayModal('team');
                  }
                }}
              >
                {project.viva_unlocked && project.viva_tier === 'team'
                  ? 'Generate team Viva pack'
                  : project.viva_unlocked
                    ? 'Upgrade to team — ₹499'
                    : 'Unlock team Viva room — ₹499'}
              </Button>
            </Card>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Progress summary */}
            <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-[200px] flex-1">
                <Progress
                  value={Math.round((answeredCount / Math.max(1, questions.length)) * 100)}
                  label={`Mock Viva progress (${answeredCount} of ${questions.length} practiced)`}
                />
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span>
                  Avg score: <strong className="tabular-nums">{avgScore}</strong>/10
                </span>
              </div>
            </Card>

            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { id: 'cheatsheet', label: 'Cheat-sheet', icon: <BookOpen className="h-4 w-4" /> },
                {
                  id: 'questions',
                  label: `Questions (${questions.length})`,
                  icon: <ShieldAlert className="h-4 w-4" />,
                },
                { id: 'flashcards', label: 'Flashcards', icon: <Layers className="h-4 w-4" /> },
                { id: 'simulator', label: 'Mock viva', icon: <Mic className="h-4 w-4" /> },
              ]}
            />

            {tab === 'cheatsheet' && (
              <div className="grid gap-5 lg:grid-cols-2">
                <Card className="p-6 lg:col-span-2">
                  <h2 className="text-sm font-semibold text-[var(--accent)]">
                    60-second opening pitch
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-[var(--text)]">
                    {viva.cheat_sheet.elevator_pitch}
                  </p>
                </Card>

                <Card className="p-6">
                  <h2 className="text-sm font-semibold">Core novelty</h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-muted)]">
                    {viva.cheat_sheet.core_novelty.map((item, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="tabular-nums font-semibold text-[var(--accent)]">
                          {i + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-6">
                  <h2 className="text-sm font-semibold">Architecture flow</h2>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                    {viva.cheat_sheet.architecture_flow.map((step, i) => (
                      <li
                        key={i}
                        className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2"
                      >
                        {step}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-6">
                  <h2 className="text-sm font-semibold">Key numbers to remember</h2>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                    {viva.cheat_sheet.key_metrics_to_quote.map((m, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-6">
                  <h2 className="text-sm font-semibold">Handling tough objections</h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-muted)]">
                    {viva.cheat_sheet.likely_weakness_rebuttals.map((r, i) => (
                      <li
                        key={i}
                        className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3"
                      >
                        {r}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            )}

            {tab === 'questions' && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Select
                    label="Category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c === 'ALL' ? 'All categories' : c}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Difficulty"
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value)}
                  >
                    {difficulties.map((d) => (
                      <option key={d} value={d}>
                        {d === 'ALL' ? 'All levels' : d}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Team role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r === 'ALL' ? 'All members' : r}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2.5">
                  {filteredQuestions.map((q) => {
                    const isOpen = expandedQ === q.id;
                    return (
                      <Card key={q.id} className="overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedQ(isOpen ? null : q.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-start justify-between gap-4 p-4 text-left"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone="accent">Q{q.id}</Badge>
                              <Badge>{q.category}</Badge>
                              <Badge tone={q.difficulty === 'Grill' ? 'warning' : 'neutral'}>
                                {q.difficulty}
                              </Badge>
                              {q.assigned_role && <Badge>{q.assigned_role}</Badge>}
                              {scoresByQ[q.id] !== undefined && (
                                <Badge tone="success">Score: {scoresByQ[q.id]}/10</Badge>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-semibold text-[var(--text)]">
                              {q.question}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="space-y-3 border-t border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-sm">
                            <div>
                              <p className="text-xs font-semibold text-[var(--success)]">
                                Recommended answer
                              </p>
                              <p className="mt-1 leading-relaxed text-[var(--text)]">
                                {q.ideal_answer}
                              </p>
                            </div>
                            {q.follow_up_trap && (
                              <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
                                <span className="font-semibold text-[var(--warning)]">
                                  Possible follow-up:
                                </span>{' '}
                                <span className="text-[var(--text-muted)]">{q.follow_up_trap}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'flashcards' && currentCard && (
              <Card className="mx-auto max-w-2xl p-6 sm:p-8">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>
                    Card <strong className="tabular-nums">{cardIndex + 1}</strong> of{' '}
                    <strong className="tabular-nums">{questions.length}</strong>
                  </span>
                  <div className="flex gap-1.5">
                    <Badge>{currentCard.category}</Badge>
                    <Badge>{currentCard.difficulty}</Badge>
                  </div>
                </div>

                <div
                  onClick={() => setCardFlipped((f) => !f)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setCardFlipped((f) => !f);
                    }
                  }}
                  className="mt-5 flex min-h-[220px] cursor-pointer flex-col justify-center rounded-[14px] border border-[var(--border)] bg-[var(--surface-subtle)] p-6 text-center transition hover:border-[var(--accent)]"
                >
                  {!cardFlipped ? (
                    <>
                      <p className="text-xs font-medium text-[var(--accent)]">Question (tap to flip)</p>
                      <p className="mt-3 text-lg font-semibold leading-snug text-[var(--text)]">
                        {currentCard.question}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-[var(--success)]">Ideal answer</p>
                      <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
                        {currentCard.ideal_answer}
                      </p>
                    </>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCardIndex((i) => (i - 1 + questions.length) % questions.length);
                      setCardFlipped(false);
                    }}
                  >
                    Previous
                  </Button>
                  <Button variant="ghost" onClick={() => setCardFlipped((f) => !f)}>
                    {cardFlipped ? 'Show question' : 'Reveal answer'}
                  </Button>
                  <Button
                    onClick={() => {
                      setCardIndex((i) => (i + 1) % questions.length);
                      setCardFlipped(false);
                    }}
                  >
                    Next
                  </Button>
                </div>
              </Card>
            )}

            {tab === 'simulator' && currentSimQ && (
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="space-y-4 p-6 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Question <strong className="tabular-nums">{simIndex + 1}</strong> of{' '}
                      <strong className="tabular-nums">{questions.length}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!timerRunning && secondsLeft === 0) setSecondsLeft(120);
                          setTimerRunning((r) => !r);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                          secondsLeft <= 20
                            ? 'border-red-500/40 bg-red-500/10 text-[var(--danger)]'
                            : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{formatTimer(secondsLeft)}</span>
                        <span>{timerRunning ? 'Pause' : 'Start timer'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSecondsLeft(120);
                          setTimerRunning(false);
                        }}
                        aria-label="Reset timer"
                        className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="text-xl font-semibold leading-snug">{currentSimQ.question}</h2>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        Your defense answer
                      </span>
                      <Button size="sm" variant="secondary" onClick={toggleVoiceInput}>
                        {listening ? (
                          <MicOff className="h-3.5 w-3.5 text-[var(--danger)]" />
                        ) : (
                          <Mic className="h-3.5 w-3.5 text-[var(--accent)]" />
                        )}
                        <span>{listening ? 'Listening...' : 'Speak answer'}</span>
                      </Button>
                    </div>
                    <Textarea
                      rows={5}
                      value={studentAnswer}
                      onChange={(e) => setStudentAnswer(e.target.value)}
                      placeholder="Explain your architecture, trade-offs, or results clearly..."
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      loading={grading}
                      disabled={!studentAnswer.trim()}
                      onClick={() => handleGradeAnswer(currentSimQ)}
                      className="flex-1"
                    >
                      {grading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Evaluating...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Grade my answer</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSimIndex((i) => (i + 1) % questions.length);
                        setStudentAnswer('');
                        setGradeResult(null);
                        setSecondsLeft(120);
                        setTimerRunning(false);
                      }}
                    >
                      Next question →
                    </Button>
                  </div>
                </Card>

                <Card className="p-6 lg:col-span-5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Award className="h-4 w-4 text-[var(--accent)]" />
                    <span>Examiner feedback</span>
                  </div>

                  {!gradeResult ? (
                    <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
                      Submit an answer to see your score out of 10, what you missed, and a sharper
                      way to phrase it in front of the panel.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4 text-sm">
                      <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-3">
                        <span className="tabular-nums text-4xl font-semibold text-[var(--accent)]">
                          {gradeResult.score}/10
                        </span>
                        <Badge tone={gradeResult.score >= 7 ? 'success' : 'warning'}>
                          {gradeResult.verdict}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[var(--success)]">What worked</p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                          {gradeResult.strengths}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[var(--warning)]">
                          Points to add
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                          {gradeResult.missing_points}
                        </p>
                      </div>
                      <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
                        <p className="text-xs font-semibold text-[var(--accent)]">
                          Stronger phrasing
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text)]">
                          {gradeResult.polished_response}
                        </p>
                      </div>
                    </div>
                  )}
                </Card>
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
          unlocks={payModal.unlocks}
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

export default function VivaStudioPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  return (
    <RequireAuth>
      <VivaContent projectId={projectId} />
    </RequireAuth>
  );
}
