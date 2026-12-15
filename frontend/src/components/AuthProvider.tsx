'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import {
  clearStoredProfile,
  getStoredProfile,
  isSupabaseConfigured,
  saveStoredProfile,
  supabase,
} from '@/lib/supabase';
import { UserProfile } from '@/lib/types';

interface AuthContextValue {
  profile: UserProfile | null;
  loading: boolean;
  setLocalSession: (profile: UserProfile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  profile: null,
  loading: true,
  setLocalSession: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncFromSupabaseUser = useCallback(
    async (user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      const email = user.email || '';
      const meta = user.user_metadata || {};
      const stored = getStoredProfile();
      try {
        const res = await api.syncProfile({
          id: user.id,
          email,
          full_name: (meta.full_name as string) || stored?.full_name || '',
          role: (meta.role as string) || stored?.role || 'student',
          institution_name: (meta.institution_name as string) || stored?.institution_name || '',
        });
        const merged: UserProfile = {
          ...res.profile,
          onboarding_completed: Boolean(res.profile.full_name && res.profile.full_name !== 'Researcher'),
        };
        saveStoredProfile(merged);
        setProfile(merged);
      } catch {
        const fallback: UserProfile = {
          id: user.id,
          email,
          full_name: (meta.full_name as string) || stored?.full_name || '',
          role: ((meta.role as UserProfile['role']) || stored?.role || 'student'),
          institution_name: (meta.institution_name as string) || stored?.institution_name || '',
          onboarding_completed: Boolean(meta.full_name || stored?.full_name),
        };
        saveStoredProfile(fallback);
        setProfile(fallback);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session?.user) {
          await syncFromSupabaseUser(data.session.user);
        } else {
          // Never seed stale localStorage profile when Supabase auth is enabled
          clearStoredProfile();
          setProfile(null);
        }
        setLoading(false);
        return;
      }

      // Local auth session when Supabase keys aren't configured
      const local = getStoredProfile();
      if (active) {
        setProfile(local);
        setLoading(false);
      }
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          await syncFromSupabaseUser(session.user);
        } else {
          clearStoredProfile();
          setProfile(null);
        }
      });
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [syncFromSupabaseUser]);

  const setLocalSession = (next: UserProfile) => {
    saveStoredProfile(next);
    setProfile(next);
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    clearStoredProfile();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ profile, loading, setLocalSession, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !profile) {
      const next = typeof window !== 'undefined' ? window.location.pathname : '/dashboard';
      router.replace(`/auth?next=${encodeURIComponent(next)}`);
    }
  }, [loading, profile, router]);

  if (loading || !profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="h-5 w-36 animate-pulse rounded bg-[var(--surface-subtle)]" />
          <div className="h-4 w-full animate-pulse rounded bg-[var(--surface-subtle)]" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
