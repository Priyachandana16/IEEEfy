'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Crop, FileText, Mic, Plus, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { api } from '@/lib/api';
import { getStoredProfile } from '@/lib/supabase';
import { getTemplateMeta } from '@/lib/templates';
import { Project, UserProfile } from '@/lib/types';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'border-[#E5E4DF] bg-[#FAF9F6] text-[#5A5A5E]' },
  outlined: { label: 'Script Ready', cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  drafting: { label: 'Drafting', cls: 'border-blue-200 bg-blue-50 text-blue-800' },
  refining: { label: 'Refining', cls: 'border-indigo-200 bg-indigo-50 text-indigo-800' },
  plagiarism_cleared: {
    label: 'Plagiarism Cleared',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  published: { label: 'Published', cls: 'border-[#C8A96A] bg-[#C8A96A]/15 text-[#854D0E]' },
};

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile(getStoredProfile());
    api
      .listProjects('all')
      .then((res) => setProjects(res.projects))
      .catch((err) => setError(err instanceof Error ? err.message : 'Backend unavailable'))
      .finally(() => setLoading(false));
  }, []);

  const vivaReadyCount = projects.filter((p) => p.viva_unlocked).length;
  const clearedCount = projects.filter((p) => p.plagiarism_shield_unlocked).length;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111111]">
      <Navbar theme="light" />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E5E4DF] pb-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
              Scholar Command Center
            </p>
            <h1 className="mt-2 font-editorial text-4xl sm:text-5xl">
              Welcome back, {profile?.full_name?.split(' ')[0] || 'Scholar'}.
            </h1>
            <p className="mt-2 text-sm text-[#5A5A5E]">
              {profile?.institution_name || 'Engineering Research Workspace'} • Role:{' '}
              <span className="font-mono-tech uppercase text-[#111111]">
                {profile?.role || 'student'}
              </span>
            </p>
          </div>

          <Link
            href="/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-5 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272b]"
          >
            <Plus className="h-4 w-4 text-[#C8A96A]" />
            <span>New Manuscript Wizard</span>
          </Link>
        </div>

        {/* QUICK STATS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="editorial-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                Remaining Credits
              </span>
              <Sparkles className="h-4 w-4 text-[#C8A96A]" />
            </div>
            <p className="mt-2 font-editorial text-4xl">{profile?.credits_balance ?? 100}</p>
            <p className="mt-1 text-xs text-[#5A5A5E]">Free outline & Page-1 previews active</p>
          </div>

          <div className="editorial-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                Active Manuscripts
              </span>
              <Users className="h-4 w-4 text-[#C8A96A]" />
            </div>
            <p className="mt-2 font-editorial text-4xl">{projects.length}</p>
            <p className="mt-1 text-xs text-[#5A5A5E]">
              {clearedCount} cleared Antigravity Plagiarism Shield
            </p>
          </div>

          <div className="editorial-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                Viva Prep Sessions
              </span>
              <Mic className="h-4 w-4 text-[#C8A96A]" />
            </div>
            <p className="mt-2 font-editorial text-4xl">{vivaReadyCount}</p>
            <p className="mt-1 text-xs text-[#5A5A5E]">30-question defense & mock grading rooms</p>
          </div>
        </div>

        {/* MANUSCRIPTS LIST */}
        <div className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-editorial text-2xl">Your Manuscripts</h2>
            <span className="font-mono-tech text-xs text-[#5A5A5E]">
              {loading ? 'Syncing...' : `${projects.length} projects`}
            </span>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              Backend API note: {error}. Start the FastAPI service on port 8000 to view and edit
              live manuscripts.
            </div>
          )}

          {!loading && projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E4DF] bg-white p-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#C8A96A]" />
              <h3 className="mt-3 font-editorial text-2xl">No manuscripts drafted yet</h3>
              <p className="mx-auto mt-2 max-w-md text-xs text-[#5A5A5E]">
                Start the 4-step wizard to ingest a GitHub repository and base PDF into an
                authentic IEEE, Elsevier, or Springer manuscript.
              </p>
              <Link
                href="/new"
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#111111] px-5 py-2.5 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Paper</span>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              {projects.map((proj) => {
                const tpl = getTemplateMeta(proj.template_id);
                const badge = STATUS_BADGE[proj.status] || STATUS_BADGE.draft;
                return (
                  <div
                    key={proj.id}
                    className="editorial-card flex flex-col justify-between gap-5 rounded-xl p-6 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-[10px] font-medium ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[#5A5A5E]">
                          {tpl.short_name} • {proj.target_pages} Pages target
                        </span>
                        {proj.is_paid && (
                          <span className="rounded bg-[#111111] px-2 py-0.5 font-mono-tech text-[10px] text-[#C8A96A]">
                            UNLOCKED
                          </span>
                        )}
                      </div>

                      <h3 className="font-editorial text-2xl leading-snug text-[#111111]">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-[#5A5A5E]">{proj.authors}</p>

                      <div className="flex flex-wrap items-center gap-4 pt-1 font-mono-tech text-[11px] text-[#5A5A5E]">
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                          Similarity: <strong className="text-[#111111]">{proj.similarity_score}%</strong>
                        </span>
                        <span>
                          AI Risk: <strong className="text-[#111111]">{proj.ai_score}%</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/viva/${proj.id}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#111111] transition hover:border-[#111111]"
                      >
                        <Mic className="h-3.5 w-3.5 text-[#C8A96A]" />
                        <span>Viva Studio</span>
                      </Link>
                      <Link
                        href={`/workspace/${proj.id}`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-[#27272b]"
                      >
                        <Crop className="h-3.5 w-3.5 text-[#C8A96A]" />
                        <span>Open Visual Studio</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

