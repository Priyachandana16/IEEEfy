import React from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl font-medium">Terms of use</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: December 2026</p>

        <Card className="mt-8 space-y-5 p-6 text-sm leading-relaxed text-[var(--text-muted)] sm:p-8">
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">1. Academic responsibility</h2>
            <p className="mt-1.5">
              IEEEfy is a drafting, formatting, and study tool. You are responsible for reviewing
              every equation, citation, experimental figure, and claim before submitting to a
              university, conference, or journal.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">2. Estimates &amp; trademarks</h2>
            <p className="mt-1.5">
              Originality and AI-pattern scores displayed in the Studio are estimates and do not
              guarantee outcomes in third-party institutional tools. IEEE, Springer, Elsevier, and
              ACM are trademarks of their respective organizations; IEEEfy is not affiliated with them.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[var(--text)]">3. Payments</h2>
            <p className="mt-1.5">
              All fees are displayed in INR inclusive of applicable GST before checkout.
            </p>
          </section>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
