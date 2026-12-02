'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Mail, Microscope, Sparkles, UserCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { isSupabaseConfigured, saveStoredProfile, supabase } from '@/lib/supabase';
import { UserRole } from '@/lib/types';

const ROLES: Array<{ id: UserRole; label: string; sub: string; icon: React.ReactNode }> = [
  {
    id: 'student',
    label: 'B.Tech / M.Tech Student',
    sub: 'Capstone IEEE papers, 6-page conference templates & Viva prep.',
    icon: <GraduationCap className="h-4 w-4 text-[#C8A96A]" />,
  },
  {
    id: 'phd',
    label: 'PhD Scholar',
    sub: 'IEEE Transactions, Elsevier ScienceDirect & Springer LNCS.',
    icon: <Microscope className="h-4 w-4 text-[#C8A96A]" />,
  },
  {
    id: 'hod',
    label: 'Professor / HOD',
    sub: 'Departmental reviews, plagiarism audits & cohort oversight.',
    icon: <UserCheck className="h-4 w-4 text-[#C8A96A]" />,
  },
];

export default function AuthPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('Aarav Sharma');
  const [email, setEmail] = useState('aarav.sharma@iitb.ac.in');
  const [institution, setInstitution] = useState('Dept. of Computer Science & Engineering');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [error, setError] = useState('');

  const handleMagicOrLocalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: sbErr } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: fullName, role, institution_name: institution },
          },
        });
        if (sbErr) throw sbErr;
        setMagicLinkSent(true);
      }

      const synced = await api.syncProfile({
        email,
        full_name: fullName,
        role,
        institution_name: institution,
      });
      saveStoredProfile(synced.profile);
      if (!isSupabaseConfigured) {
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError('');
    if (isSupabaseConfigured && supabase) {
      const { error: sbErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });
      if (sbErr) setError(sbErr.message);
      return;
    }
    // Instant local session fallback when Supabase OAuth env vars are unset
    setLoading(true);
    try {
      const synced = await api.syncProfile({
        id: 'demo-user',
        email,
        full_name: fullName,
        role,
        institution_name: institution,
      });
      saveStoredProfile(synced.profile);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* LEFT: OBSIDIAN EDITORIAL PANEL */}
      <div className="flex flex-col justify-between bg-[#0A0A0C] p-8 text-[#F4F4F0] lg:col-span-5 lg:p-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#C8A96A]/40 bg-[#121216] text-[#C8A96A]">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="font-editorial text-2xl">IEEEfy</span>
          </Link>

          <div className="mt-16">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
              Academic Onboarding
            </p>
            <h1 className="mt-3 font-editorial text-4xl leading-tight sm:text-5xl">
              Your research desk, calibrated for peer review.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#F4F4F0]/70">
              Sign in with Google or an academic magic link. Choose your scholarly role so IEEEfy
              tailors template defaults, citation density, and Viva examiner rigor.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-xl border border-white/10 bg-[#121216] p-5">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[#C8A96A]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>INCLUDED ON SIGN-IN</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#F4F4F0]/75">
            Instant access to the live TensorMesh-Lite Studio demo, 100 preview credits, and free
            Page-1 manuscript compilation across all 10 templates.
          </p>
        </div>
      </div>

      {/* RIGHT: IVORY ONBOARDING FORM */}
      <div className="flex items-center justify-center bg-[#FAF9F6] p-6 text-[#111111] lg:col-span-7 lg:p-12">
        <div className="w-full max-w-lg rounded-2xl border border-[#E5E4DF] bg-white p-7 shadow-sm sm:p-9">
          <h2 className="font-editorial text-3xl">Enter the Studio</h2>
          <p className="mt-1 text-xs text-[#5A5A5E]">
            {isSupabaseConfigured
              ? 'Secured with Supabase Auth (Google OAuth & Magic Link).'
              : 'Instant Academic Session Mode active (add Supabase keys in .env.local for OAuth).'}
          </p>

          <button
            type="button"
            onClick={handleGoogleOAuth}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-4 py-2.5 text-xs font-medium text-[#111111] transition hover:border-[#111111]"
          >
            <span className="font-mono-tech text-sm font-bold text-[#2563EB]">G</span>
            <span>Continue with Google Academic / Gmail</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E4DF]" />
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#5A5A5E]">
              Or Email Magic Link
            </span>
            <div className="h-px flex-1 bg-[#E5E4DF]" />
          </div>

          {magicLinkSent ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
              <h3 className="mt-3 font-editorial text-2xl text-emerald-950">Magic Link Dispatched</h3>
              <p className="mt-2 text-xs text-emerald-800">
                Check <strong>{email}</strong> to confirm your session, or proceed straight to the
                dashboard.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-xs font-medium text-white"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleMagicOrLocalLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  Select Scholarly Role
                </label>
                <div className="grid gap-2.5">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id)}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${
                        role === r.id
                          ? 'border-[#111111] bg-[#FAF9F6]'
                          : 'border-[#E5E4DF] bg-white hover:border-[#C8A96A]'
                      }`}
                    >
                      <div className="mt-0.5">{r.icon}</div>
                      <div>
                        <p className="text-xs font-semibold text-[#111111]">{r.label}</p>
                        <p className="mt-0.5 text-[11px] text-[#5A5A5E]">{r.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                    Full Name
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                    Institution
                  </label>
                  <input
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                  Academic Email
                </label>
                <div className="relative">
                  <Mail className="absolute top-2.5 left-3 h-4 w-4 text-[#5A5A5E]" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-4 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#252529] disabled:opacity-60"
              >
                <span>{loading ? 'Preparing Command Center...' : 'Continue to Command Center'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

