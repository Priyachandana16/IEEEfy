'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, BookOpen, LayoutDashboard, Plus } from 'lucide-react';
import { getStoredProfile } from '@/lib/supabase';
import { UserProfile } from '@/lib/types';

interface NavbarProps {
  theme?: 'dark' | 'light';
}

export function Navbar({ theme = 'light' }: NavbarProps) {
  const pathname = usePathname();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    setProfile(getStoredProfile());
  }, [pathname]);

  const isDark = theme === 'dark';

  const navItems = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/workspace/demo-ieee-transformer', label: 'Studio Demo' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/institution', label: 'Institutions' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'border-white/10 bg-[#0A0A0C]/85 text-[#F4F4F0]'
          : 'border-[#E5E4DF] bg-[#FAF9F6]/90 text-[#111111]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
              isDark
                ? 'border-[#C8A96A]/40 bg-[#121216] text-[#C8A96A]'
                : 'border-[#111111]/15 bg-[#111111] text-[#FAF9F6]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-editorial text-2xl leading-none tracking-tight">IEEEfy</span>
            <span
              className={`font-mono-tech text-[9px] uppercase tracking-[0.2em] ${
                isDark ? 'text-[#C8A96A]' : 'text-[#5A5A5E]'
              }`}
            >
              Research Press
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href.split('/').slice(0, 2).join('/')));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors ${
                  active
                    ? isDark
                      ? 'font-medium text-[#C8A96A]'
                      : 'font-medium text-[#111111]'
                    : isDark
                      ? 'text-[#F4F4F0]/70 hover:text-[#F4F4F0]'
                      : 'text-[#5A5A5E] hover:text-[#111111]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/auth"
            className={`hidden items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:inline-flex ${
              isDark
                ? 'border-white/15 bg-white/5 text-[#F4F4F0]/90 hover:border-[#C8A96A]/50'
                : 'border-[#E5E4DF] bg-white text-[#111111] hover:border-[#111111]/40'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>{profile?.full_name ? profile.full_name.split(' ')[0] : 'Sign In'}</span>
          </Link>

          <Link
            href="/new"
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-all ${
              isDark
                ? 'bg-[#C8A96A] text-[#0A0A0C] hover:bg-[#d6b97d]'
                : 'bg-[#111111] text-[#FAF9F6] hover:bg-[#26262a]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Paper</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
          </Link>
        </div>
      </div>
    </header>
  );
}

