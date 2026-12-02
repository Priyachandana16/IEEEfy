'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import { PaymentItemType, RazorpayModal } from '@/components/RazorpayModal';

const PRICING_ROWS: Array<{
  tier: string;
  priceInr: number;
  priceLabel: string;
  itemType?: PaymentItemType;
  included: string;
  perMember: string;
}> = [
  {
    tier: 'Free Hook (Preview)',
    priceInr: 0,
    priceLabel: '₹0',
    included:
      'Upload repo/base paper, generate full structured script/outline, and preview Page 1 watermarked.',
    perMember: 'Free forever',
  },
  {
    tier: 'Base IEEE Paper (Up to 6 Pages)',
    priceInr: 199,
    priceLabel: '₹199',
    itemType: 'base_paper',
    included:
      'Full 6-page paper in any of the 10 templates, Snipping-Tool visual edits, clean PDF + DOCX + LaTeX export.',
    perMember: '₹50 / student (Team of 4)',
  },
  {
    tier: 'Extra Pages',
    priceInr: 100,
    priceLabel: '₹100 / page',
    itemType: 'extra_page',
    included: 'Dynamic add-on for 7+ page papers (scales cleanly with synthesis & compile pass).',
    perMember: '₹25 / student per page',
  },
  {
    tier: 'AI Diagram / Chart Pack',
    priceInr: 49,
    priceLabel: '₹49 / diagram',
    itemType: 'ai_diagram',
    included: 'Auto-generated 300-DPI architecture diagrams & result graphs if you have no images.',
    perMember: '₹12 / student',
  },
  {
    tier: '1-Click Plagiarism & AI Shield',
    priceInr: 99,
    priceLabel: '₹99 / paper',
    itemType: 'plagiarism_shield',
    included: 'Full multi-pass academic humanization & similarity reduction (<10% target).',
    perMember: '₹25 / student',
  },
  {
    tier: 'Viva & Review Prep (Individual)',
    priceInr: 300,
    priceLabel: '₹300',
    itemType: 'viva_solo',
    included: '30+ custom panel questions, defense cheat-sheet, and AI Mock Viva simulator.',
    perMember: 'Solo scholar',
  },
  {
    tier: 'Viva & Review Prep (Team of 4)',
    priceInr: 499,
    priceLabel: '₹499',
    itemType: 'viva_team',
    included: 'Shared team Viva room with role-specific questions for all 4 members.',
    perMember: '₹125 / student',
  },
];

export default function PricingPage() {
  const [teamSize, setTeamSize] = useState(4);
  const [includeShield, setIncludeShield] = useState(true);
  const [includeViva, setIncludeViva] = useState(false);
  const [modalItem, setModalItem] = useState<{
    itemType: PaymentItemType;
    title: string;
    description: string;
    amount: number;
  } | null>(null);
  const [toast, setToast] = useState('');

  const totalCost =
    199 + (includeShield ? 99 : 0) + (includeViva ? (teamSize > 1 ? 499 : 300) : 0);
  const perStudent = Math.round(totalCost / teamSize);

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[#FAF9F6] text-[#111111]">
        <Navbar theme="light" />

        <main className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
          <div className="max-w-3xl">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
              Transparent Pay-As-You-Go • Razorpay UPI
            </p>
            <h1 className="mt-3 font-editorial text-5xl leading-tight sm:text-6xl">
              Research-grade publishing priced for Indian engineering teams.
            </h1>
            <p className="mt-4 text-base text-[#5A5A5E]">
              No recurring subscriptions. Pay per manuscript with instant GPay, PhonePe, UPI, or
              cards.
            </p>
          </div>

          {toast && (
            <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {toast}
            </div>
          )}

          {/* TEAM COST SPLITTER */}
          <div className="mt-12 rounded-2xl border border-[#111111] bg-[#111111] p-6 text-[#F4F4F0] sm:p-8">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="space-y-4">
                <div className="flex items-center gap-2 font-mono-tech text-xs text-[#C8A96A]">
                  <Users className="h-4 w-4" />
                  <span>INTERACTIVE TEAM SPLIT CALCULATOR</span>
                </div>
                <h2 className="font-editorial text-3xl">
                  Only <span className="text-[#C8A96A]">₹{perStudent}</span> per teammate
                </h2>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="text-xs text-[#F4F4F0]/70">Team size:</span>
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTeamSize(n)}
                      className={`rounded-md border px-3 py-1 font-mono-tech text-xs transition ${
                        teamSize === n
                          ? 'border-[#C8A96A] bg-[#C8A96A] text-[#0A0A0C] font-semibold'
                          : 'border-white/15 bg-white/5 text-[#F4F4F0]'
                      }`}
                    >
                      {n} {n === 1 ? 'Scholar' : 'Members'}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-4 pt-2 text-xs">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeShield}
                      onChange={(e) => setIncludeShield(e.target.checked)}
                      className="accent-[#C8A96A]"
                    />
                    <span>+ Antigravity Plagiarism Shield (₹99)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeViva}
                      onChange={(e) => setIncludeViva(e.target.checked)}
                      className="accent-[#C8A96A]"
                    />
                    <span>+ Viva Prep Studio ({teamSize > 1 ? '₹499 Team' : '₹300 Solo'})</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col items-start rounded-xl border border-white/10 bg-[#0A0A0C] p-6 lg:min-w-[280px] lg:items-end">
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#F4F4F0]/60">
                  Total Bundle Estimate
                </span>
                <span className="mt-1 font-editorial text-5xl text-[#C8A96A]">₹{totalCost}</span>
                <span className="mt-1 font-mono-tech text-xs text-[#F4F4F0]/70">
                  Base 6-page IEEE Paper included
                </span>
                <Link
                  href="/new"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-md bg-[#C8A96A] px-4 py-2.5 text-xs font-medium text-[#0A0A0C] transition hover:bg-[#d8bb7f]"
                >
                  Start Paper Free First →
                </Link>
              </div>
            </div>
          </div>

          {/* FULL MATRIX TABLE */}
          <div className="mt-12 overflow-hidden rounded-xl border border-[#E5E4DF] bg-white">
            <div className="grid grid-cols-12 border-b border-[#E5E4DF] bg-[#FAF9F6] px-6 py-3.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
              <div className="col-span-4">Tier / Feature</div>
              <div className="col-span-2">Price (INR)</div>
              <div className="col-span-4">What&apos;s Included</div>
              <div className="col-span-2 text-right">Action</div>
            </div>

            {PRICING_ROWS.map((row) => (
              <div
                key={row.tier}
                className="grid grid-cols-1 items-center gap-4 border-b border-[#E5E4DF] px-6 py-5 last:border-b-0 md:grid-cols-12"
              >
                <div className="md:col-span-4">
                  <p className="font-medium text-[#111111]">{row.tier}</p>
                  <p className="mt-0.5 font-mono-tech text-[11px] text-[#C8A96A]">{row.perMember}</p>
                </div>
                <div className="md:col-span-2">
                  <span className="font-editorial text-2xl text-[#111111]">{row.priceLabel}</span>
                </div>
                <div className="text-xs leading-relaxed text-[#5A5A5E] md:col-span-4">
                  {row.included}
                </div>
                <div className="flex md:col-span-2 md:justify-end">
                  {row.itemType ? (
                    <button
                      type="button"
                      onClick={() =>
                        setModalItem({
                          itemType: row.itemType!,
                          title: row.tier,
                          description: row.included,
                          amount: row.priceInr,
                        })
                      }
                      className="rounded-md border border-[#111111] px-3.5 py-1.5 text-xs font-medium text-[#111111] transition hover:bg-[#111111] hover:text-white"
                    >
                      Pay {row.priceLabel.split(' ')[0]}
                    </button>
                  ) : (
                    <Link
                      href="/new"
                      className="rounded-md bg-[#111111] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#27272b]"
                    >
                      Try Free
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E4DF] bg-white p-6">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-[#C8A96A]" />
              <p className="text-sm text-[#111111]">
                Ordering for 50+ final-year B.Tech or PhD students? Get bulk institutional seats.
              </p>
            </div>
            <Link
              href="/institution"
              className="font-mono-tech text-xs font-medium text-[#111111] underline decoration-[#C8A96A] underline-offset-4"
            >
              Visit HOD / University Portal →
            </Link>
          </div>
        </main>

        {modalItem && (
          <RazorpayModal
            open={Boolean(modalItem)}
            onClose={() => setModalItem(null)}
            itemType={modalItem.itemType}
            title={modalItem.title}
            description={modalItem.description}
            amountInr={modalItem.amount}
            onSuccess={() => {
              setToast(`Payment verified for ${modalItem.title}! You can apply credits in your Studio.`);
            }}
          />
        )}
      </div>
    </SmoothScrollProvider>
  );
}

