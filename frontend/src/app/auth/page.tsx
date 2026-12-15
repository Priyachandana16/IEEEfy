'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, GraduationCap, Mail, Microscope, RotateCw, UserCheck } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { Button, Card, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { UserRole } from '@/lib/types';

const ROLES: Array<{ id: UserRole; label: string; sub: string; icon: React.ReactNode }> = [
  {
    id: 'student',
    label: 'B.Tech / M.Tech student',
    sub: 'Project papers, conference templates, and Viva practice.',
    icon: <GraduationCap className="h-4 w-4 text-[var(--accent)]" />,
  },
  {
    id: 'phd',
    label: 'PhD scholar',
    sub: 'Journal manuscripts, Elsevier, Springer, and IEEE formats.',
    icon: <Microscope className="h-4 w-4 text-[var(--accent)]" />,
  },
  {
    id: 'hod',
    label: 'Professor / HOD',
    sub: 'Department reviews, originality checks, and student mentoring.',
    icon: <UserCheck className="h-4 w-4 text-[var(--accent)]" />,
  },
];

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const { profile, setLocalSession } = useAuth();

  // Step 1: sign in (nothing pre-filled)
  const [email, setEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 2: onboarding after first sign-in
  const [fullName, setFullName] = useState('');
  const [institution, setInstitution] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [savingProfile, setSavingProfile] = useState(false);

  const needsOnboarding = Boolean(profile && !profile.onboarding_completed);

  useEffect(() => {
    if (profile && profile.onboarding_completed) {
      router.replace(nextPath);
    }
  }, [profile, nextPath, router]);

  const sendMagicLink = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: sbErr } = await supabase.auth.signInWithOtp({
          email: cleaned,
          options: {
            emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (sbErr) throw sbErr;
        setLinkSent(true);
      } else {
        // Local session mode when Supabase env vars are not configured
        const synced = await api.syncProfile({
          email: cleaned,
          role: 'student',
        });
        const existingName = (synced.profile.full_name || '').trim();
        const isReturning = Boolean(existingName && existingName !== 'Researcher');
        setLocalSession({
          ...synced.profile,
          full_name: isReturning ? existingName : '',
          onboarding_completed: isReturning,
        });
        if (isReturning) {
          router.push(nextPath);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send sign-in link.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    if (isSupabaseConfigured && supabase) {
      const { error: sbErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (sbErr) setError(sbErr.message);
      return;
    }
    setError('Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable Google login, or sign in with your email below.');
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!fullName.trim()) {
      setError('Enter your full name to continue.');
      return;
    }
    setSavingProfile(true);
    setError('');
    try {
      const synced = await api.syncProfile({
        id: profile.id,
        email: profile.email,
        full_name: fullName.trim(),
        role,
        institution_name: institution.trim(),
      });
      setLocalSession({
        ...synced.profile,
        onboarding_completed: true,
      });
      router.push(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:py-20">
        {needsOnboarding && profile ? (
          <Card className="p-6 sm:p-8">
            <h1 className="font-display text-3xl font-medium">Complete your profile</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Signed in as <strong className="text-[var(--text)]">{profile.email}</strong>. Tell us
              a little about yourself so we can pre-fill author credits properly.
            </p>

            <form onSubmit={handleCompleteOnboarding} className="mt-6 space-y-4">
              <Input
                label="Full name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
              />

              <Input
                label="College or department"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. Dept. of CSE, RVCE Bengaluru"
              />

              <div className="space-y-2">
                <span className="block text-sm font-medium text-[var(--text)]">Your role</span>
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`flex w-full items-start gap-3 rounded-[10px] border p-3 text-left transition ${
                      role === r.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="mt-0.5">{r.icon}</div>
                    <div>
                      <p className="text-sm font-medium text-[var(--text)]">{r.label}</p>
                      <p className="text-xs text-[var(--text-muted)]">{r.sub}</p>
                    </div>
                  </button>
                ))}
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-[var(--danger)]">
                  {error}
                </p>
              )}

              <Button type="submit" loading={savingProfile} className="w-full" size="lg">
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        ) : linkSent ? (
          <Card className="p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/10 text-[var(--success)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-medium">Check your inbox</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              We sent a one-click sign-in link to <strong className="text-[var(--text)]">{email}</strong>.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button variant="secondary" loading={loading} onClick={() => sendMagicLink()}>
                <RotateCw className="h-4 w-4" />
                <span>Resend link</span>
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setLinkSent(false);
                  setEmail('');
                }}
              >
                Use a different email
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="p-6 sm:p-8">
            <h1 className="font-display text-3xl font-medium">Sign in to IEEEfy</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Save your manuscripts, edit in the PDF studio, and access your receipts.
            </p>

            <Button
              type="button"
              variant="secondary"
              onClick={handleGoogleSignIn}
              className="mt-6 w-full"
              size="lg"
            >
              <span className="font-semibold text-[var(--accent)]">G</span>
              <span>Continue with Google</span>
            </Button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-xs text-[var(--text-muted)]">or continue with email</span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <form onSubmit={sendMagicLink} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu.in"
                autoComplete="email"
              />

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-[var(--danger)]">
                  {error}
                </p>
              )}

              <Button type="submit" loading={loading} className="w-full" size="lg">
                <Mail className="h-4 w-4" />
                <span>{isSupabaseConfigured ? 'Send sign-in link' : 'Continue with email'}</span>
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
              By signing in you agree to our{' '}
              <Link href="/terms" className="underline underline-offset-4 hover:text-[var(--text)]">
                Terms
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="underline underline-offset-4 hover:text-[var(--text)]">
                Privacy policy
              </Link>
              .
            </p>
          </Card>
        )}
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
      <AuthContent />
    </Suspense>
  );
}
