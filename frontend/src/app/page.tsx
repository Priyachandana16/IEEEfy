'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Crop,
  Download,
  FileText,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { PdfThumbnail } from '@/components/PdfThumbnail';
import { Badge, Button, Card, Dialog, buttonClasses } from '@/components/ui';
import { api } from '@/lib/api';
import { PUBLICATION_TEMPLATES } from '@/lib/templates';
import { PublicationTemplate } from '@/lib/types';

const FAQS = [
  {
    q: 'Do I own the generated paper and my code?',
    a: 'Yes. You keep 100% ownership of your manuscript, diagrams, and uploaded code. We do not claim rights to your work or use your private repositories to train models.',
  },
  {
    q: 'How does the originality check work?',
    a: 'We measure n-gram overlap against any base paper you upload and check sentence cadence variety. These scores are helpful estimates before you submit to your college or journal portal—we never guarantee third-party detector results.',
  },
  {
    q: 'Which universities and conferences accept these formats?',
    a: 'Our templates follow standard IEEEtran, Springer LNCS, Elsevier, ACM SIGCONF, Nature Scientific Reports, MDPI, and university thesis layouts, and export to PDF, editable Word (.docx), and LaTeX (.tex) so you can adjust any college-specific cover page.',
  },
  {
    q: 'What if I am not satisfied or my payment fails?',
    a: 'If a technical error prevents compilation or an unlock fails, we issue a full refund within 5–7 business days. See our refund policy for complete details.',
  },
];

export default function LandingPage() {
  const { profile } = useAuth();
  const [publisherFilter, setPublisherFilter] = useState('ALL');
  const [previewTpl, setPreviewTpl] = useState<PublicationTemplate | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const startHref = profile ? '/new' : '/auth?next=/new';
  const publishers = ['ALL', 'IEEE', 'Elsevier', 'Springer', 'ACM', 'Nature Portfolio'];
  const visibleTemplates =
    publisherFilter === 'ALL'
      ? PUBLICATION_TEMPLATES
      : PUBLICATION_TEMPLATES.filter((t) => t.publisher === publisherFilter);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      {/* HERO */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-4xl leading-[1.08] font-medium tracking-tight text-[var(--text)] sm:text-6xl">
              Turn your project into a publication-ready research paper
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              Upload your GitHub repo or ZIP archive, pick from 10 journal templates, refine any
              paragraph right on the PDF, and practice your Viva defense.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href={startHref} className={buttonClasses({ size: 'lg' })}>
                <span>Create your paper — free preview</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/sample" className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
                <FileText className="h-4 w-4" />
                <span>See a sample paper</span>
              </Link>
            </div>
          </div>

          {/* BEFORE -> AFTER REAL COMPILED PDF */}
          <div className="mx-auto mt-14 grid max-w-5xl gap-6 rounded-[16px] border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <Code2 className="h-4 w-4 text-[var(--accent)]" />
                <span>Your project files + short description</span>
              </div>
              <pre className="font-code overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-[var(--text)]">{`tensormesh-lite/
├── core/partition_solver.py
├── runtime/fp8_serializer.py
├── benchmarks/jetson_eval.py
└── base_reference_2024.pdf

+ "Reduces edge transformer p99 latency
   by 38.4% on Jetson Orin Nano nodes."`}</pre>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[var(--success)]" />
                  <span>Reads source files automatically (skips node_modules)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[var(--success)]" />
                  <span>Formats equations, figures, and bibliography</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[var(--success)]" />
                  <span>Exports to PDF, LaTeX (.zip), and Word (.docx)</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Compiled PDF output (IEEE Conference)</span>
                <Link href="/sample" className="font-medium text-[var(--accent)] hover:underline">
                  Full sample →
                </Link>
              </div>
              <PdfThumbnail
                pdfUrl={api.pdfUrl('demo-ieee-transformer')}
                alt="Actual compiled IEEE conference PDF generated by IEEEfy"
                className="max-h-[420px] shadow-[var(--shadow-md)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS IN 4 STEPS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            From code to submission in 4 steps
          </h2>
          <p className="mt-2 text-base text-[var(--text-muted)]">
            A clear workflow built for final-year B.Tech teams, M.Tech theses, and PhD drafts.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '1',
              title: 'Add project details',
              desc: 'Paste a public GitHub URL or drop a ZIP archive, plus an optional base PDF.',
            },
            {
              step: '2',
              title: 'Pick a template',
              desc: 'Choose IEEE, Springer, Elsevier, ACM, Nature, MDPI, or University Thesis.',
            },
            {
              step: '3',
              title: 'Edit outline & figures',
              desc: 'Reorder sections, upload your screenshots for free, or generate clean diagrams.',
            },
            {
              step: '4',
              title: 'Refine & export',
              desc: 'Draw a box over any part of the PDF to rewrite it, run originality check, and export.',
            },
          ].map((item) => (
            <Card key={item.step} className="p-5">
              <span className="tabular-nums inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* TEMPLATE GALLERY WITH REAL PDF THUMBNAILS */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                10 academic templates
              </h2>
              <p className="mt-2 text-base text-[var(--text-muted)]">
                Click any template to inspect a real compiled PDF page.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {publishers.map((pub) => (
                <button
                  key={pub}
                  type="button"
                  onClick={() => setPublisherFilter(pub)}
                  className={`min-h-[36px] rounded-[8px] border px-3 text-xs font-medium transition ${
                    publisherFilter === pub
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {pub === 'ALL' ? 'All formats' : pub}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTemplates.map((tpl) => (
              <Card key={tpl.id} className="flex flex-col justify-between p-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="block w-full text-left"
                  >
                    <PdfThumbnail
                      pdfUrl={api.templateSamplePdfUrl(tpl.id)}
                      alt={`${tpl.name} PDF preview`}
                      className="max-h-48"
                    />
                  </button>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-muted)]">
                      {tpl.publisher} • {tpl.columns === 2 ? '2-column' : '1-column'}
                    </span>
                    <Badge>{tpl.badge}</Badge>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold">{tpl.name}</h3>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="font-medium text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    Preview PDF
                  </button>
                  <Link
                    href={profile ? `/new?template=${tpl.id}` : `/auth?next=${encodeURIComponent(`/new?template=${tpl.id}`)}`}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    Use template →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CORE FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <Crop className="h-5 w-5 text-[var(--accent)]" />
            <h3 className="mt-4 text-lg font-semibold">Edit this part</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Draw a box over any paragraph on the PDF preview and ask AI to rewrite just that
              section. Review the before-and-after diff and undo anytime.
            </p>
          </Card>

          <Card className="p-6">
            <ShieldCheck className="h-5 w-5 text-[var(--accent)]" />
            <h3 className="mt-4 text-lg font-semibold">Originality check</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Check estimated overlap against your reference PDF and run a rewriting pass for
              clearer, varied academic phrasing before your review.
            </p>
          </Card>

          <Card className="p-6">
            <Mic className="h-5 w-5 text-[var(--accent)]" />
            <h3 className="mt-4 text-lg font-semibold">Viva prep studio</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Get 30 likely examiner questions from your own code and paper, a 60-second
              cheat-sheet, flashcards, and a timed mock viva with voice answers.
            </p>
          </Card>
        </div>
      </section>

      {/* PRICING SUMMARY */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Pay per paper, in INR
              </h2>
              <p className="mt-2 text-base text-[var(--text-muted)]">
                No monthly subscription. Preview your outline and Page 1 free before paying.
              </p>
            </div>
            <Link href="/pricing" className={buttonClasses({ variant: 'secondary' })}>
              See full pricing &amp; bundles
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: 'Free preview',
                price: '₹0',
                note: 'Outline + watermarked preview',
                points: ['GitHub / ZIP / PDF reading', 'Editable section outline', 'Page 1 preview'],
              },
              {
                name: 'Full paper',
                price: '₹199',
                note: 'Up to 6 pages (~₹50 each for 4)',
                featured: true,
                points: ['All 10 templates', 'Box-select PDF editing', 'Clean PDF, Word & LaTeX ZIP'],
              },
              {
                name: 'Originality pass',
                price: '₹99',
                note: 'Per paper',
                points: ['Multi-pass phrasing rewrite', 'Overlap & cadence estimate', 'Unlimited re-runs'],
              },
              {
                name: 'Viva prep',
                price: '₹300 / ₹499',
                note: 'Solo / Team of 4',
                points: ['30 panel questions', '60-sec cheat-sheet', 'Timed mock viva + grading'],
              },
            ].map((tier) => (
              <Card
                key={tier.name}
                className={`flex flex-col justify-between p-6 ${
                  tier.featured ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">{tier.name}</p>
                  <p className="tabular-nums mt-2 text-3xl font-semibold">{tier.price}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{tier.note}</p>
                  <ul className="mt-5 space-y-2 text-sm text-[var(--text-muted)]">
                    {tier.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={startHref}
                  className={buttonClasses({
                    variant: tier.featured ? 'primary' : 'secondary',
                    className: 'mt-6 w-full',
                  })}
                >
                  Start free preview
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-center text-3xl font-semibold tracking-tight">
          Frequently asked questions
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-semibold"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="border-t border-[var(--border)] px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.a}
                  </p>
                )}
              </Card>
            );
          })}
        </div>

        {/* Institution CTA */}
        <Card className="mt-12 flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h3 className="text-xl font-semibold">Ordering for an engineering department?</h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Bulk student seats, department review visibility, and faculty support for HODs and
              principals.
            </p>
          </div>
          <Link
            href="/institution"
            className={buttonClasses({ variant: 'secondary', className: 'shrink-0' })}
          >
            For colleges &amp; HODs →
          </Link>
        </Card>
      </section>

      <Footer />

      <Dialog
        open={Boolean(previewTpl)}
        onClose={() => setPreviewTpl(null)}
        title={previewTpl?.name || 'Template preview'}
        description={previewTpl?.description}
        maxWidth="max-w-2xl"
      >
        {previewTpl && (
          <div className="space-y-4">
            <PdfThumbnail
              pdfUrl={api.templateSamplePdfUrl(previewTpl.id)}
              alt={`Sample page for ${previewTpl.name}`}
            />
            <div className="flex flex-wrap justify-between gap-3">
              <a
                href={api.templateSamplePdfUrl(previewTpl.id)}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses({ variant: 'secondary' })}
              >
                <Download className="h-4 w-4" />
                <span>Download sample PDF</span>
              </a>
              <Link
                href={
                  profile
                    ? `/new?template=${previewTpl.id}`
                    : `/auth?next=${encodeURIComponent(`/new?template=${previewTpl.id}`)}`
                }
                className={buttonClasses({ variant: 'primary' })}
              >
                Use this template
              </Link>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
