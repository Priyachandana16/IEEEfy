'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, FileCheck2, Lock, Users } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Badge, Button, Card, Input, Select, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

const SAMPLE_DEPARTMENTS = [
  { dept: 'Computer Science & Engg.', batches: '35 teams', status: 'Templates & review active' },
  { dept: 'Electronics & Comm. (ECE)', batches: '22 teams', status: 'Templates & review active' },
  { dept: 'AI & Data Science', batches: '28 teams', status: 'Templates & review active' },
];

export default function InstitutionPage() {
  const [institutionName, setInstitutionName] = useState('');
  const [contactName, setContactName] = useState('');
  const [role, setRole] = useState('HOD');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [seatCount, setSeatCount] = useState(100);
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
        institution_name: institutionName.trim(),
        contact_name: contactName.trim(),
        role,
        email: email.trim(),
        department: department.trim(),
        seat_count: seatCount,
        notes: notes.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <div>
              <Badge tone="accent">For colleges, HODs &amp; principals</Badge>
              <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
                Consistent formatting and pre-review checks across your department.
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[var(--text-muted)]">
                Give final-year B.Tech teams, M.Tech scholars, and PhD candidates standardized IEEE
                and Springer formatting before faculty review—without individual UPI reimbursements.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="p-5">
                <Users className="h-5 w-5 text-[var(--accent)]" />
                <h2 className="mt-3 text-base font-semibold">Department seats</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Bulk licenses for 50 to 2,000+ students per academic year.
                </p>
              </Card>
              <Card className="p-5">
                <FileCheck2 className="h-5 w-5 text-[var(--accent)]" />
                <h2 className="mt-3 text-base font-semibold">Pre-submission check</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Students self-check overlap estimates and citation completeness before guide
                  sign-off.
                </p>
              </Card>
              <Card className="p-5">
                <Lock className="h-5 w-5 text-[var(--accent)]" />
                <h2 className="mt-3 text-base font-semibold">Data privacy</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Student repositories and manuscripts remain private and are never used for model
                  training.
                </p>
              </Card>
            </div>

            {/* Admin overview preview */}
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
                <span className="inline-flex items-center gap-2 text-xs font-semibold">
                  <Building2 className="h-4 w-4 text-[var(--accent)]" />
                  Department console preview
                </span>
                <Badge>Sample view</Badge>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {SAMPLE_DEPARTMENTS.map((row) => (
                  <div
                    key={row.dept}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
                  >
                    <span className="font-medium">{row.dept}</span>
                    <span className="text-xs text-[var(--text-muted)]">{row.batches}</span>
                    <Badge tone="success">{row.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold">Request institutional pricing</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Share your cohort size and we will send a formal GST invoice quote within 24 hours.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-[12px] border border-emerald-600/25 bg-emerald-600/10 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--success)]" />
                  <h3 className="mt-3 text-lg font-semibold">Request received</h3>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">
                    Thank you, {contactName}. We have logged your request for {seatCount} seats at{' '}
                    <strong className="text-[var(--text)]">{institutionName}</strong> and will reply
                    to <strong className="text-[var(--text)]">{email}</strong> within 24 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <Input
                    required
                    label="College or university name *"
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g. RV College of Engineering"
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      required
                      label="Your name *"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Dr. S. Kulkarni"
                    />
                    <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="HOD">HOD</option>
                      <option value="Principal">Principal / Director</option>
                      <option value="Dean">Dean of Research</option>
                      <option value="Professor">Faculty coordinator</option>
                    </Select>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      required
                      type="email"
                      label="Official email *"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hod.cse@college.edu.in"
                    />
                    <Input
                      type="number"
                      min={10}
                      label="Estimated seats"
                      value={seatCount}
                      onChange={(e) => setSeatCount(Number(e.target.value))}
                    />
                  </div>

                  <Input
                    label="Department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science & Engineering"
                  />

                  <Textarea
                    label="Notes (optional)"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Submission timeline, Viva prep needs, or purchase order requirements..."
                  />

                  {error && (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-[var(--danger)]">
                      {error}
                    </p>
                  )}

                  <Button type="submit" loading={submitting} className="w-full" size="lg">
                    Request department quote
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
