'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, FileCheck2, GraduationCap, ShieldAlert, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import { api } from '@/lib/api';

const DEPT_STATS = [
  { dept: 'Computer Science & Engg.', manuscripts: 142, avgSim: '6.2%', cleared: '98%' },
  { dept: 'Electronics & Comm. (ECE)', manuscripts: 89, avgSim: '7.1%', cleared: '95%' },
  { dept: 'AI & Data Science', manuscripts: 116, avgSim: '5.8%', cleared: '99%' },
  { dept: 'Mechanical & Robotics', manuscripts: 54, avgSim: '7.9%', cleared: '94%' },
];

export default function InstitutionPage() {
  const [institutionName, setInstitutionName] = useState('');
  const [contactName, setContactName] = useState('');
  const [role, setRole] = useState('HOD');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [seatCount, setSeatCount] = useState(120);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.submitInstitutionInquiry({
        institution_name: institutionName,
        contact_name: contactName,
        role,
        email,
        department,
        seat_count: seatCount,
        notes,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[#FAF9F6] text-[#111111]">
        <Navbar theme="light" />

        <main className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* LEFT: HOD OVERVIEW & COMPLIANCE DASHBOARD PREVIEW */}
            <div className="space-y-8 lg:col-span-7">
              <div>
                <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A96A]">
                  <Building2 className="h-4 w-4" />
                  <span>HOD • Principal • University Research Cell</span>
                </div>
                <h1 className="mt-3 font-editorial text-5xl leading-tight">
                  Institutional Research Compliance & Bulk Publishing Portal.
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-[#5A5A5E] sm:text-base">
                  Standardize every B.Tech final-year capstone, M.Tech dissertation, and PhD
                  manuscript across IEEE, Springer, and Elsevier formats—with department-wide
                  plagiarism verification before submission.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="editorial-card rounded-xl p-5">
                  <Users className="h-5 w-5 text-[#C8A96A]" />
                  <p className="mt-3 font-editorial text-3xl">Bulk Seats</p>
                  <p className="mt-1 text-xs text-[#5A5A5E]">
                    Cohort allocation for 50 to 2,000+ final-year students.
                  </p>
                </div>
                <div className="editorial-card rounded-xl p-5">
                  <FileCheck2 className="h-5 w-5 text-[#C8A96A]" />
                  <p className="mt-3 font-editorial text-3xl">&lt;10% Sim</p>
                  <p className="mt-1 text-xs text-[#5A5A5E]">
                    Automated Turnitin-style & AI-risk pre-screening per batch.
                  </p>
                </div>
                <div className="editorial-card rounded-xl p-5">
                  <GraduationCap className="h-5 w-5 text-[#C8A96A]" />
                  <p className="mt-3 font-editorial text-3xl">Faculty Pool</p>
                  <p className="mt-1 text-xs text-[#5A5A5E]">
                    Dedicated priority queue for PhD scholars & Scopus publications.
                  </p>
                </div>
              </div>

              {/* Department Compliance Preview */}
              <div className="overflow-hidden rounded-xl border border-[#E5E4DF] bg-white">
                <div className="flex items-center justify-between border-b border-[#E5E4DF] bg-[#111111] px-5 py-3.5 text-[#F4F4F0]">
                  <span className="font-mono-tech text-xs">
                    DEPARTMENT PLAGIARISM & PUBLICATION COMPLIANCE
                  </span>
                  <span className="rounded bg-[#C8A96A]/20 px-2 py-0.5 font-mono-tech text-[10px] text-[#C8A96A]">
                    NAAC / NBA Audit Ready
                  </span>
                </div>
                <div className="divide-y divide-[#E5E4DF]">
                  {DEPT_STATS.map((row) => (
                    <div
                      key={row.dept}
                      className="grid grid-cols-12 items-center px-5 py-3.5 text-xs"
                    >
                      <span className="col-span-5 font-medium text-[#111111]">{row.dept}</span>
                      <span className="col-span-2 font-mono-tech text-[#5A5A5E]">
                        {row.manuscripts} papers
                      </span>
                      <span className="col-span-3 font-mono-tech text-emerald-700">
                        Avg Sim: {row.avgSim}
                      </span>
                      <span className="col-span-2 text-right font-mono-tech font-semibold text-[#111111]">
                        {row.cleared}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT: B2B INQUIRY FORM */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="font-editorial text-3xl">Request Departmental Licensing</h2>
                <p className="mt-1 text-xs text-[#5A5A5E]">
                  Receive custom institutional pricing within 24 hours for your college or
                  university.
                </p>

                {submitted ? (
                  <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
                    <h3 className="mt-3 font-editorial text-2xl text-emerald-950">
                      Institutional Inquiry Logged
                    </h3>
                    <p className="mt-2 text-xs text-emerald-800">
                      Thank you, {contactName}. Our academic partnerships team will send a seat
                      proposal for {seatCount} seats at {institutionName} to {email}.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                        University / College Name
                      </label>
                      <input
                        required
                        value={institutionName}
                        onChange={(e) => setInstitutionName(e.target.value)}
                        placeholder="e.g. RV College of Engineering, Bengaluru"
                        className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                          Your Name
                        </label>
                        <input
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Dr. S. Kulkarni"
                          className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                          Designation
                        </label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                        >
                          <option value="HOD">Head of Department (HOD)</option>
                          <option value="Principal">Principal / Director</option>
                          <option value="Dean">Dean of Research</option>
                          <option value="Professor">Faculty Coordinator</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                          Official Email
                        </label>
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="hod.cse@college.edu.in"
                          className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                          Estimated Seats
                        </label>
                        <input
                          type="number"
                          min={10}
                          value={seatCount}
                          onChange={(e) => setSeatCount(Number(e.target.value))}
                          className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                        Primary Department
                      </label>
                      <input
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="Computer Science & Engineering"
                        className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                        Additional Notes
                      </label>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Target IEEE/Scopus conference cycle, Viva prep rooms needed..."
                        className="w-full rounded-md border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                      />
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <ShieldAlert className="h-4 w-4" />
                        <span>{error}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-md bg-[#111111] px-4 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272b] disabled:opacity-60"
                    >
                      {submitting ? 'Submitting Proposal Request...' : 'Request Institutional Quote'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}

