import React from 'react';
import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui';

export default function RefundsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl font-medium">Refund policy</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Clear, student-friendly protection</p>

        <Card className="mt-8 space-y-5 p-6 text-sm leading-relaxed text-[var(--text-muted)] sm:p-8">
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">When you qualify for a full refund</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>A technical issue prevents your PDF, Word, or LaTeX export from downloading.</li>
              <li>You were charged twice for the same order or experienced a UPI debit without unlock.</li>
              <li>You contact us within 7 days of purchase before downloading final unwatermarked files.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">How to request a refund</h2>
            <p className="mt-1.5">
              Email{' '}
              <a href="mailto:support@ieeefy.in" className="text-[var(--accent)] underline">
                support@ieeefy.in
              </a>{' '}
              or send a message via our{' '}
              <Link href="/contact" className="text-[var(--accent)] underline">
                contact page
              </Link>{' '}
              with your Order ID from Dashboard → Receipts. Approved refunds return to your original
              UPI or card within 5–7 business days.
            </p>
          </section>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
