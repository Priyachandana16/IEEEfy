'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, LogOut, Menu, Moon, Plus, Sun } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useTheme } from '@/components/ThemeProvider';
import { Button, IconButton, Sheet, buttonClasses } from '@/components/ui';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/sample', label: 'Sample paper' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/institution', label: 'For colleges' },
  ];

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--accent)] text-white">
              <BookOpen className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[var(--text)]">
              IEEEfy
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-[8px] px-3 py-1.5 text-sm transition duration-150 ${
                    active
                      ? 'bg-[var(--surface-subtle)] font-medium text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <IconButton
            label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            variant="ghost"
            onClick={toggleTheme}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
          </IconButton>

          <div className="hidden items-center gap-2 md:flex">
            {profile ? (
              <>
                <Link
                  href="/dashboard"
                  className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                >
                  {profile.full_name ? profile.full_name.split(' ')[0] : profile.email.split('@')[0]}
                </Link>
                <IconButton label="Sign out" variant="ghost" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" strokeWidth={1.75} />
                </IconButton>
              </>
            ) : (
              <Link
                href="/auth"
                className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
              >
                Sign in
              </Link>
            )}

            <Link
              href={profile ? '/new' : '/auth?next=/new'}
              className={buttonClasses({ variant: 'primary', size: 'md' })}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              <span>Create paper</span>
            </Link>
          </div>

          <div className="md:hidden">
            <IconButton
              label="Open navigation menu"
              variant="secondary"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>
      </div>

      <Sheet
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Menu"
        side="right"
      >
        <div className="flex flex-col gap-2">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center rounded-[10px] px-3.5 text-base font-medium ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="my-3 h-px bg-[var(--border)]" />

          {profile ? (
            <div className="space-y-3">
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <p className="text-sm font-medium text-[var(--text)]">
                  {profile.full_name || 'Signed in'}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">{profile.email}</p>
              </div>
              <Link
                href="/new"
                onClick={() => setMobileOpen(false)}
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                <span>Create paper</span>
              </Link>
              <Button variant="secondary" className="w-full" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
                <span>Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <Link
                href="/auth?next=/new"
                onClick={() => setMobileOpen(false)}
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
              >
                Create your paper — free preview
              </Link>
              <Link
                href="/auth"
                onClick={() => setMobileOpen(false)}
                className={buttonClasses({ variant: 'secondary', size: 'md', className: 'w-full' })}
              >
                Sign in
              </Link>
            </div>
          )}
        </div>
      </Sheet>
    </header>
  );
}
