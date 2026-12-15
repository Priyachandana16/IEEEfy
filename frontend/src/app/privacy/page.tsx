import React from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl font-medium">Privacy policy</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: December 2026</p>

        <Card className="mt-8 space-y-5 p-6 text-sm leading-relaxed text-[var(--text-muted)] sm:p-8">
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">1. What we collect</h2>
            <p className="mt-1.5">
              We store your email, optional profile details (name, role, college), uploaded project
              files, and generated manuscripts solely to run the IEEEfy service for your account.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">2. Ownership &amp; AI processing</h2>
            <p className="mt-1.5">
              You retain 100% ownership of your code, diagrams, and manuscripts. Uploaded excerpts
              and manuscript text are sent to OpenAI&apos;s API solely to draft, edit, and review
              your paper; we do not sell your data or use your private repositories to train models.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">3. Deleting your data</h2>
            <p className="mt-1.5">
              You can delete any paper from your Dashboard at any time, or email{' '}
              <a href="mailto:support@ieeefy.in" className="text-[var(--accent)] underline">
                support@ieeefy.in
              </a>{' '}
              to remove your account completely.
            </p>
          </section>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
