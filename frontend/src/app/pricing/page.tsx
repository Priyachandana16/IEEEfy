'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';
import { Badge, Button, Card, buttonClasses, useToast } from '@/components/ui';

const PRICING_ROWS: Array<{
  tier: string;
  priceInr: number;
  priceLabel: string;
  itemType?: PaymentItemType;
  included: string;
  unlocks: string[];
}> = [
  {
    tier: 'Free preview',
    priceInr: 0,
    priceLabel: '₹0',
    included: 'Upload your repo or ZIP, generate your editable outline, and view Page 1 watermarked.',
    unlocks: ['Repo & base PDF reading', 'Editable section outline', 'Watermarked Page 1 preview'],
  },
  {
    tier: 'Full paper (up to 6 pages)',
    priceInr: 199,
    priceLabel: '₹199',
    itemType: 'base_paper',
    included: 'Any of the 10 templates, box-select PDF editing, and clean PDF + Word + LaTeX export.',
    unlocks: ['Clean PDF export', 'Editable Word (.docx)', 'LaTeX source (.zip)'],
  },
  {
    tier: 'Extra page',
    priceInr: 100,
    priceLabel: '₹100 / page',
    itemType: 'extra_page',
    included: 'Add 7th page and beyond when your methodology or results need more space.',
    unlocks: ['+1 page synthesis capacity', 'Full recompilation'],
  },
  {
    tier: 'AI diagram',
    priceInr: 49,
    priceLabel: '₹49 / figure',
    itemType: 'ai_diagram',
    included: 'Generate crisp 300-DPI architecture diagrams or result plots if you lack figures.',
    unlocks: ['300-DPI PNG figure', 'Embedded in PDF, Word & LaTeX'],
  },
  {
    tier: 'Originality pass',
    priceInr: 99,
    priceLabel: '₹99 / paper',
    itemType: 'plagiarism_shield',
    included: 'Multi-pass phrasing rewrite to vary sentence cadence and lower overlap with base PDFs.',
    unlocks: ['Full-paper rewrite pass', 'Overlap & AI-pattern estimate', 'Unlimited re-runs'],
  },
  {
    tier: 'Viva prep (individual)',
    priceInr: 300,
    priceLabel: '₹300',
    itemType: 'viva_solo',
    included: '30 likely examiner questions, 60-second cheat-sheet, flashcards, and graded mock viva.',
    unlocks: ['30 custom Q&As', 'Flashcard study mode', 'Timed mock viva + AI feedback'],
  },
  {
    tier: 'Viva prep (team of 4)',
    priceInr: 499,
    priceLabel: '₹499',
    itemType: 'viva_team',
    included: 'Role-tagged defense questions for 4 teammates plus a shareable team study link.',
    unlocks: ['Questions tagged per teammate', 'Shareable team link', 'Timed mock viva + AI feedback'],
  },
];

export default function PricingPage() {
  const { pushToast } = useToast();
  const [teamSize, setTeamSize] = useState(4);
  const [includeOriginality, setIncludeOriginality] = useState(true);
  const [includeViva, setIncludeViva] = useState(false);
  const [modalItem, setModalItem] = useState<{
    itemType: PaymentItemType;
    title: string;
    description: string;
    unlocks: string[];
    amount: number;
  } | null>(null);

  const totalCost =
    199 + (includeOriginality ? 99 : 0) + (includeViva ? (teamSize > 1 ? 499 : 300) : 0);
  const perStudent = Math.round(totalCost / teamSize);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          <Badge tone="accent">Pay per paper • INR incl. GST</Badge>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Simple pricing built for student teams.
          </h1>
          <p className="mt-3 text-base text-[var(--text-muted)]">
            No monthly subscription. Start with a free preview and unlock exports via UPI, GPay,
            PhonePe, or cards only when you like the draft.
          </p>
        </div>

        {/* Team split calculator */}
        <Card className="mt-10 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                <Users className="h-4 w-4" />
                <span>Team cost calculator</span>
              </div>
              <h2 className="tabular-nums text-3xl font-semibold">
                ₹{perStudent} <span className="text-base font-normal text-[var(--text-muted)]">per student</span>
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[var(--text-muted)]">Team size:</span>
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTeamSize(n)}
                    className={`min-h-[38px] rounded-[8px] border px-3 text-xs font-medium transition ${
                      teamSize === n
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
                    }`}
                  >
                    {n} {n === 1 ? 'person' : 'members'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-sm">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeOriginality}
                    onChange={(e) => setIncludeOriginality(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Originality pass (+₹99)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeViva}
                    onChange={(e) => setIncludeViva(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Viva prep ({teamSize > 1 ? '+₹499 team' : '+₹300 solo'})</span>
                </label>
              </div>
            </div>

            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-6 lg:min-w-[280px]">
              <p className="text-xs text-[var(--text-muted)]">Total bundle (incl. 18% GST)</p>
              <p className="tabular-nums mt-1 text-4xl font-semibold">₹{totalCost}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Includes full 6-page paper in any template
              </p>
              <Link
                href="/auth?next=/new"
                className={buttonClasses({ variant: 'primary', className: 'mt-5 w-full' })}
              >
                Start free preview →
              </Link>
            </div>
          </div>
        </Card>

        {/* Transparent pricing table */}
        <Card className="mt-10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Item</th>
                  <th className="px-5 py-3.5 font-medium">Price (incl. GST)</th>
                  <th className="px-5 py-3.5 font-medium">What&apos;s included</th>
                  <th className="px-5 py-3.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {PRICING_ROWS.map((row) => (
                  <tr key={row.tier}>
                    <td className="px-5 py-4 font-medium text-[var(--text)]">{row.tier}</td>
                    <td className="tabular-nums px-5 py-4 text-base font-semibold text-[var(--text)]">
                      {row.priceLabel}
                    </td>
                    <td className="px-5 py-4 text-xs leading-relaxed text-[var(--text-muted)]">
                      {row.included}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {row.itemType ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setModalItem({
                              itemType: row.itemType!,
                              title: row.tier,
                              description: row.included,
                              unlocks: row.unlocks,
                              amount: row.priceInr,
                            })
                          }
                        >
                          Buy {row.priceLabel.split(' ')[0]}
                        </Button>
                      ) : (
                        <Link href="/auth?next=/new" className={buttonClasses({ size: 'sm' })}>
                          Try free
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Card className="p-6">
            <h3 className="text-base font-semibold">GST &amp; receipts</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
              All prices listed include 18% GST. Every payment creates a downloadable receipt in
              your Dashboard → Usage &amp; receipts tab.
            </p>
          </Card>
          <Card className="p-6">
            <h3 className="text-base font-semibold">Refund guarantee</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
              If a compilation bug stops you from downloading or a duplicate charge happens,
              we refund 100% within 5–7 business days.{' '}
              <Link href="/refunds" className="text-[var(--accent)] underline underline-offset-4">
                Read refund policy
              </Link>
              .
            </p>
          </Card>
        </div>
      </main>

      <Footer />

      {modalItem && (
        <RazorpayModal
          open={Boolean(modalItem)}
          onClose={() => setModalItem(null)}
          itemType={modalItem.itemType}
          title={modalItem.title}
          description={modalItem.description}
          unlocks={modalItem.unlocks}
          amountInr={modalItem.amount}
          onSuccess={() => {
            pushToast({
              tone: 'success',
              title: `Payment confirmed for ${modalItem.title}`,
            });
          }}
        />
      )}
    </div>
  );
}
