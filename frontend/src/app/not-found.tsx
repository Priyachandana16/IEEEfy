import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { buttonClasses } from '@/components/ui/buttonStyles';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
        <p className="text-sm font-semibold text-[var(--accent)]">404</p>
        <h1 className="mt-2 font-display text-4xl font-medium">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/" className={buttonClasses({ variant: 'primary' })}>
            Go home
          </Link>
          <Link href="/dashboard" className={buttonClasses({ variant: 'secondary' })}>
            Open dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
