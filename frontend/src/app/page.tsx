'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Code2,
  Crop,
  FileText,
  GraduationCap,
  Mic,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import { PUBLICATION_TEMPLATES } from '@/lib/templates';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LandingPage() {
  const [morphMode, setMorphMode] = useState<'code' | 'paper'>('paper');
  const [activePublisher, setActivePublisher] = useState<string>('ALL');
  const [snipPrompt, setSnipPrompt] = useState('Shorten by 3 lines & tighten math');
  const [snipApplied, setSnipApplied] = useState(false);

  const publishers = ['ALL', 'IEEE', 'Elsevier', 'Springer', 'ACM', 'Nature Portfolio'];
  const filteredTemplates =
    activePublisher === 'ALL'
      ? PUBLICATION_TEMPLATES
      : PUBLICATION_TEMPLATES.filter((t) => t.publisher === activePublisher);

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F0]">
        <Navbar theme="dark" />

        {/* HERO: EDITORIAL OBSIDIAN CINEMATIC INTRO */}
        <section className="relative overflow-hidden border-b border-white/10 pt-16 pb-24 sm:pt-24 sm:pb-32">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 0%, rgba(200,169,106,0.16), transparent 55%)',
            }}
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="mx-auto max-w-4xl text-center"
            >
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#C8A96A]/35 bg-[#121216] px-4 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8A96A]" />
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                  Editorial Research Publishing Engine
                </span>
              </div>

              <h1 className="font-editorial text-5xl leading-[1.02] tracking-tight text-[#F4F4F0] sm:text-7xl">
                From Raw Code to{' '}
                <span className="italic text-[#C8A96A]">Published Paper.</span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#F4F4F0]/70 sm:text-lg">
                Ingest your GitHub repository and base reference PDF. Compile into 10 authentic
                journal formats, refine any visual block with our Snipping-Tool editor, clear
                plagiarism checks, and rehearse your Viva defense.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/new"
                  className="inline-flex items-center gap-2 rounded-md bg-[#C8A96A] px-6 py-3 text-sm font-medium text-[#0A0A0C] transition hover:bg-[#d8bb7f]"
                >
                  <span>Start Manuscript (Free Preview)</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/workspace/demo-ieee-transformer"
                  className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#121216] px-6 py-3 text-sm font-medium text-[#F4F4F0] transition hover:border-[#C8A96A]/60"
                >
                  <Crop className="h-4 w-4 text-[#C8A96A]" />
                  <span>Open Live Snipping Studio</span>
                </Link>
              </div>
            </motion.div>

            {/* INTERACTIVE REPO -> IEEE PDF MORPH SHOWCASE */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.15, ease: EASE }}
              className="mx-auto mt-16 max-w-5xl rounded-xl border border-white/10 bg-[#121216] p-3 shadow-2xl sm:p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C8A96A]" />
                  <span className="ml-2 font-mono-tech text-xs text-[#F4F4F0]/60">
                    tensormesh-lite / IEEEtran (2-Column)
                  </span>
                </div>

                <div className="inline-flex rounded-md border border-white/10 bg-[#0A0A0C] p-1">
                  <button
                    type="button"
                    onClick={() => setMorphMode('code')}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 font-mono-tech text-xs transition ${
                      morphMode === 'code'
                        ? 'bg-white/10 text-[#F4F4F0]'
                        : 'text-[#F4F4F0]/50 hover:text-[#F4F4F0]'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Raw Repo + Base PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMorphMode('paper')}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 font-mono-tech text-xs transition ${
                      morphMode === 'paper'
                        ? 'bg-[#C8A96A] text-[#0A0A0C] font-medium'
                        : 'text-[#F4F4F0]/50 hover:text-[#F4F4F0]'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Compiled IEEE PDF</span>
                  </button>
                </div>
              </div>

              {morphMode === 'code' ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-[#0A0A0C] p-5 font-mono-tech text-xs leading-relaxed text-[#F4F4F0]/80">
                    <div className="mb-3 flex items-center gap-2 text-[#C8A96A]">
                      <Terminal className="h-4 w-4" />
                      <span>github.com/scholar/tensormesh-lite</span>
                    </div>
                    <pre className="overflow-x-auto text-[11px] text-[#F4F4F0]/75">{`├── core/partition_solver.py
├── runtime/fp8_serializer.py
├── benchmarks/jetson_orin_eval.py
└── base_reference_2024.pdf (11 pages)

def solve_optimal_cut(latencies, bw_mbps):
    # Minimize edge + serialization + gateway delay
    costs = [sum(latencies[:k]) + act_bytes(k)/bw_mbps
             for k in range(1, len(latencies))]
    return int(np.argmin(costs)) + 1`}</pre>
                  </div>
                  <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0A0A0C] p-5">
                    <div>
                      <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#C8A96A]">
                        Ingestion Telemetry
                      </p>
                      <h3 className="mt-2 font-editorial text-2xl text-[#F4F4F0]">
                        Architecture & Baselines Extracted
                      </h3>
                      <ul className="mt-4 space-y-2.5 text-xs text-[#F4F4F0]/75">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#C8A96A]" />
                          <span>14 core source files parsed (node_modules & binaries excluded)</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#C8A96A]" />
                          <span>Base paper equations & comparative metrics indexed</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#C8A96A]" />
                          <span>2 figure slots assigned (System Diagram + Latency Plot)</span>
                        </li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMorphMode('paper')}
                      className="mt-6 inline-flex items-center justify-center gap-2 rounded-md border border-[#C8A96A]/40 bg-[#C8A96A]/10 px-4 py-2 text-xs font-medium text-[#C8A96A] transition hover:bg-[#C8A96A]/20"
                    >
                      <span>Preview Compiled IEEEtran Output</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-[#E5E4DF] bg-[#FFFFFF] p-6 text-[#111111] shadow-inner sm:p-8">
                  <div className="mx-auto max-w-3xl">
                    <div className="border-b border-[#E5E4DF] pb-4 text-center">
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#5A5A5E]">
                        IEEE CONFERENCE PROCEEDINGS • IEEETRAN TWO-COLUMN
                      </p>
                      <h3 className="mt-2 font-serif text-xl font-bold leading-snug sm:text-2xl">
                        TensorMesh-Lite: Telemetry-Driven Transformer Partitioning for
                        Deterministic Edge Inference
                      </h3>
                      <p className="mt-1.5 text-xs italic text-[#5A5A5E]">
                        Aarav Sharma, Priya Nair, Dr. R. Venkatesh — Dept. of Computer Science &
                        Engineering
                      </p>
                    </div>

                    <div className="mt-5 grid gap-6 text-[11.5px] leading-[1.55] sm:grid-cols-2">
                      <div className="space-y-3 text-justify font-serif">
                        <p>
                          <strong className="italic">Abstract—</strong>Edge transformer deployment
                          faces strict memory ceilings under fluctuating wireless links. We present
                          TensorMesh-Lite, an online integer linear partition solver with FP8
                          activation serialization that cuts p99 tail latency by 38.4%.
                        </p>
                        <p className="text-center text-[11px] font-bold tracking-wide">
                          I. INTRODUCTION
                        </p>
                        <p>
                          Distributed inference pipelines require deterministic latency guarantees
                          across heterogeneous micro-NPUs and gateway nodes. Unlike static graph
                          compilers [1], our runtime profiles activation entropy every 500 frames.
                        </p>
                      </div>
                      <div className="space-y-3 text-justify font-serif">
                        <p className="text-center text-[11px] font-bold tracking-wide">
                          III. PARTITION FORMULATION
                        </p>
                        <div className="rounded border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-center font-mono-tech text-[10.5px] text-[#1E3A8A]">
                          L(k) = Σ T_edge(i) + B_act(k)/R_link + Σ T_gw(j)
                        </div>
                        <p>
                          Evaluated across four Jetson Orin Nano nodes over Wi-Fi 6, dynamic cuts
                          preserved 29.8 FPS throughput under 4% packet loss while keeping top-1
                          accuracy within 0.27% of FP16 baselines [2].
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* ACADEMIC IVORY SECTION: 10 FAMOUS PUBLICATION TEMPLATES */}
        <section id="templates" className="bg-[#FAF9F6] py-20 text-[#111111] sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-6 border-b border-[#E5E4DF] pb-8 md:flex-row md:items-end">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                  Authentic Typesetting Catalog
                </p>
                <h2 className="mt-2 font-editorial text-4xl sm:text-5xl">
                  10 Famous Publication Templates
                </h2>
                <p className="mt-3 max-w-xl text-sm text-[#5A5A5E]">
                  Every manuscript compiles to genuine LaTeX (<code className="font-mono-tech">.tex</code>),
                  high-DPI PDF, and editable Word (<code className="font-mono-tech">.docx</code>) with
                  publisher-verified column geometry.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {publishers.map((pub) => (
                  <button
                    key={pub}
                    type="button"
                    onClick={() => setActivePublisher(pub)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                      activePublisher === pub
                        ? 'border-[#111111] bg-[#111111] text-[#FAF9F6]'
                        : 'border-[#E5E4DF] bg-white text-[#5A5A5E] hover:border-[#111111]/40'
                    }`}
                  >
                    {pub}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((tpl) => (
                <div key={tpl.id} className="editorial-card flex flex-col justify-between rounded-xl p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#5A5A5E]">
                        {tpl.publisher} • {tpl.columns === 2 ? '2-Column' : '1-Column'}
                      </span>
                      <span className="rounded-full border border-[#C8A96A]/40 bg-[#C8A96A]/10 px-2.5 py-0.5 font-mono-tech text-[10px] text-[#854D0E]">
                        {tpl.badge}
                      </span>
                    </div>
                    <h3 className="mt-3 font-editorial text-2xl text-[#111111]">{tpl.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#5A5A5E]">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E5E4DF] pt-4">
                    <code className="truncate font-mono-tech text-[10px] text-[#5A5A5E]">
                      {tpl.document_class}
                    </code>
                    <Link
                      href={`/new?template=${tpl.id}`}
                      className="ml-3 shrink-0 font-mono-tech text-[11px] font-medium text-[#111111] underline decoration-[#C8A96A] underline-offset-4 hover:text-[#2563EB]"
                    >
                      Use →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SNIPPING-TOOL VISUAL EDITOR & PLAGIARISM SHIELD */}
        <section className="border-t border-[#E5E4DF] bg-[#FFFFFF] py-20 text-[#111111] sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-xl border border-[#E5E4DF] bg-[#0A0A0C] p-6 text-[#F4F4F0] shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Crop className="h-4 w-4 text-[#2563EB]" />
                  <span className="font-mono-tech text-xs">Visual Snipping-Tool Overlay</span>
                </div>
                <span className="rounded bg-[#2563EB]/20 px-2 py-0.5 font-mono-tech text-[10px] text-[#93C5FD]">
                  Block: blk_sec_3
                </span>
              </div>

              <div className="relative rounded-lg border border-white/10 bg-white p-5 text-[#111111]">
                <p className="font-serif text-xs font-bold">
                  III. SYSTEM ARCHITECTURE & METHODOLOGY
                </p>
                <div className="relative mt-2 rounded border-2 border-[#2563EB] bg-[#2563EB]/5 p-3">
                  <span className="absolute -top-2.5 left-2 rounded bg-[#2563EB] px-1.5 py-0.5 font-mono-tech text-[9px] text-white">
                    SELECTED REGION (x:0.12 y:0.41)
                  </span>
                  <p className="font-serif text-[11.5px] leading-relaxed text-[#111111]">
                    {snipApplied
                      ? 'The TensorMesh-Lite scheduler decouples NPU telemetry profiling, integer-linear cut selection (k*), and zero-copy FP8 gRPC activation streaming to bound tail delay.'
                      : 'The TensorMesh-Lite runtime comprises three decoupled planes: (a) a Telemetry Profiler monitoring NPU queue depth and Wi-Fi RTT, (b) an Integer Linear Partition Solver that selects the optimal cut index k*, and (c) an FP8 Activation Serializer over zero-copy gRPC streams across heterogeneous compute links.'}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] p-2.5">
                  <input
                    value={snipPrompt}
                    onChange={(e) => setSnipPrompt(e.target.value)}
                    className="flex-1 bg-transparent px-2 text-xs text-[#111111] outline-none"
                    placeholder="What should we fix here?"
                  />
                  <button
                    type="button"
                    onClick={() => setSnipApplied((v) => !v)}
                    className="rounded bg-[#2563EB] px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#1d4ed8]"
                  >
                    {snipApplied ? 'Reset Diff' : 'Apply Surgical Patch'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                Precision Coordinate-to-Source Mapping
              </p>
              <h2 className="font-editorial text-4xl leading-tight sm:text-5xl">
                Draw a box over any flaw. Patch only that block.
              </h2>
              <p className="text-sm leading-relaxed text-[#5A5A5E] sm:text-base">
                Never regenerate an entire 6-page manuscript just to tighten one paragraph or fix
                an equation. IEEEfy maps every visual bounding box on the compiled PDF straight to
                its LaTeX block ID and surgically patches only what you highlighted.
              </p>

              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <div className="rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] p-4">
                  <ShieldCheck className="h-5 w-5 text-[#C8A96A]" />
                  <h4 className="mt-2 font-medium text-[#111111]">Antigravity Shield</h4>
                  <p className="mt-1 text-xs text-[#5A5A5E]">
                    Multi-pass syntactic humanization + TF-IDF similarity check drops overlap and AI
                    risk below 10%.
                  </p>
                </div>
                <div className="rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] p-4">
                  <Mic className="h-5 w-5 text-[#C8A96A]" />
                  <h4 className="mt-2 font-medium text-[#111111]">Viva Prep Studio</h4>
                  <p className="mt-1 text-xs text-[#5A5A5E]">
                    30 tricky external-panel questions, defense cheat-sheet, and interactive Mock
                    Viva grading.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRANSPARENT STUDENT-FIRST PRICING STRIP */}
        <section className="border-t border-[#E5E4DF] bg-[#FAF9F6] py-20 text-[#111111] sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                  Student-First Pay-As-You-Go (INR)
                </p>
                <h2 className="mt-2 font-editorial text-4xl sm:text-5xl">
                  Built for a B.Tech team of 4 at ~₹50/student.
                </h2>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-md border border-[#111111] px-4 py-2.5 text-xs font-medium text-[#111111] transition hover:bg-[#111111] hover:text-white"
              >
                <span>View Full Pricing & UPI Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-4">
              {[
                {
                  name: 'Free Hook',
                  price: '₹0',
                  sub: 'Preview & Outline',
                  items: ['Repo + Base PDF ingestion', 'Structured script & slots', 'Page 1 watermarked preview'],
                },
                {
                  name: 'Base Paper',
                  price: '₹199',
                  sub: 'Up to 6 Pages',
                  highlight: true,
                  items: ['Any of the 10 templates', 'Snipping-Tool visual editor', 'Clean PDF + DOCX + LaTeX ZIP'],
                },
                {
                  name: 'Antigravity Shield',
                  price: '₹99',
                  sub: 'Per Paper',
                  items: ['Multi-pass humanization', 'Base-paper similarity check', '<10% AI-score target'],
                },
                {
                  name: 'Viva Studio',
                  price: '₹300 / ₹499',
                  sub: 'Solo / Team of 4',
                  items: ['30 tricky panel questions', 'Architecture cheat-sheet', 'Live graded mock Viva'],
                },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className={`flex flex-col justify-between rounded-xl border p-6 ${
                    tier.highlight
                      ? 'border-[#111111] bg-[#111111] text-[#F4F4F0]'
                      : 'border-[#E5E4DF] bg-white text-[#111111]'
                  }`}
                >
                  <div>
                    <p
                      className={`font-mono-tech text-[10px] uppercase tracking-widest ${
                        tier.highlight ? 'text-[#C8A96A]' : 'text-[#5A5A5E]'
                      }`}
                    >
                      {tier.sub}
                    </p>
                    <h3 className="mt-2 font-editorial text-2xl">{tier.name}</h3>
                    <p className="mt-3 font-editorial text-4xl">{tier.price}</p>
                    <ul className="mt-5 space-y-2 text-xs opacity-85">
                      {tier.items.map((it) => (
                        <li key={it} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8A96A]" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/new"
                    className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2 text-xs font-medium transition ${
                      tier.highlight
                        ? 'bg-[#C8A96A] text-[#0A0A0C] hover:bg-[#d8bb7f]'
                        : 'border border-[#E5E4DF] bg-[#FAF9F6] text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    Launch Wizard
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* INSTITUTIONAL HOD BANNER */}
        <section className="border-t border-white/10 bg-[#0A0A0C] py-16 text-[#F4F4F0]">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-8 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                <GraduationCap className="h-4 w-4" />
                <span>For HODs, Principals & Research Deans</span>
              </div>
              <h3 className="mt-2 font-editorial text-3xl sm:text-4xl">
                Equip your entire engineering department with standardized IEEE & Scopus compliance.
              </h3>
            </div>
            <Link
              href="/institution"
              className="inline-flex shrink-0 items-center gap-2 rounded-md border border-[#C8A96A]/50 bg-[#121216] px-5 py-3 text-sm font-medium text-[#C8A96A] transition hover:bg-[#C8A96A] hover:text-[#0A0A0C]"
            >
              <span>Open Institutional Portal</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </SmoothScrollProvider>
  );
}
