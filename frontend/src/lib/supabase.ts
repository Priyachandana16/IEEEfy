import { createClient } from '@supabase/supabase-js';
import { UserProfile } from './types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const LOCAL_USER_KEY = 'ieeefy_user_profile';

export function getStoredProfile(): UserProfile {
  if (typeof window === 'undefined') {
    return {
      id: 'demo-user',
      full_name: 'Aarav Sharma',
      email: 'aarav.sharma@iitb.ac.in',
      role: 'student',
      institution_name: 'Department of Computer Science',
      credits_balance: 120,
    };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    id: 'demo-user',
    full_name: 'Aarav Sharma',
    email: 'aarav.sharma@iitb.ac.in',
    role: 'student',
    institution_name: 'Department of Computer Science',
    credits_balance: 120,
  };
}

export function saveStoredProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_USER_KEY);
  } catch {
    // ignore
  }
}

