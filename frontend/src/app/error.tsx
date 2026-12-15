'use client';

import React from 'react';
import Link from 'next/link';
import { Button, buttonClasses } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-center text-[var(--text)]">
      <p className="text-sm font-semibold text-[var(--danger)]">Something went wrong</p>
      <h1 className="mt-2 font-display text-3xl font-medium">We hit an unexpected error</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">
        {error.message || 'Please try reloading the page or return to the dashboard.'}
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={buttonClasses({ variant: 'secondary' })}>
          Go home
        </Link>
      </div>
    </div>
  );
}
