'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Copy,
  Download,
  FileText,
  Mic,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { RequireAuth, useAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { PdfThumbnail } from '@/components/PdfThumbnail';
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Select,
  Skeleton,
  Tabs,
  buttonClasses,
  useToast,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getTemplateMeta } from '@/lib/templates';
import { Project, TransactionRecord } from '@/lib/types';

const STATUS_BADGE: Record<
  string,
  { label: string; tone: 'neutral' | 'accent' | 'success' | 'warning' }
> = {
  draft: { label: 'Draft', tone: 'neutral' },
  outlined: { label: 'Outline ready', tone: 'warning' },
  drafting: { label: 'Drafting', tone: 'accent' },
  refining: { label: 'Edited', tone: 'accent' },
  plagiarism_cleared: { label: 'Originality checked', tone: 'success' },
  published: { label: 'Ready', tone: 'success' },
};

function downloadInvoiceFile(
  tx: TransactionRecord,
  paperTitle: string,
  customerName: string,
  customerEmail: string
) {
  const baseAmt = Number((tx.amount_inr / 1.18).toFixed(2));
  const gstAmt = Number((tx.amount_inr - baseAmt).toFixed(2));
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Invoice ${tx.razorpay_order_id}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111; max-width: 680px; margin: 40px auto; padding: 24px; }
  .header { display: flex; justify-content: space-between; border-bottom: 1px solid #e4e4e7; padding-bottom: 16px; }
  h1 { margin: 0; font-size: 20px; }
  .meta { font-size: 13px; color: #52525b; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px; }
  th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e4e4e7; }
  th { color: #52525b; font-weight: 600; font-size: 12px; }
  .right { text-align: right; }
  .total { font-weight: 700; font-size: 16px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>IEEEfy Tax Invoice</h1>
      <p class="meta">Order: ${tx.razorpay_order_id}<br/>Payment: ${tx.razorpay_payment_id || 'Pending'}</p>
    </div>
    <div class="meta right">
      Date: ${new Date(tx.created_at).toLocaleDateString('en-IN')}<br/>
      Status: ${tx.status.toUpperCase()}
    </div>
  </div>
  <p class="meta" style="margin-top:16px">
    <strong>Billed to:</strong> ${customerName || 'Scholar'} (${customerEmail})<br/>
    <strong>Paper:</strong> ${paperTitle}
  </p>
  <table>
    <thead>
      <tr><th>Item</th><th class="right">Amount (INR)</th></tr>
    </thead>
    <tbody>
      <tr><td>${tx.item_type.replace(/_/g, ' ')} — ${paperTitle}</td><td class="right">₹${baseAmt.toFixed(2)}</td></tr>
      <tr><td>GST (18% included)</td><td class="right">₹${gstAmt.toFixed(2)}</td></tr>
      <tr class="total"><td>Total Paid</td><td class="right">₹${tx.amount_inr}.00</td></tr>
    </tbody>
  </table>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `IEEEfy_Invoice_${tx.razorpay_order_id}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function DashboardContent() {
  const { profile } = useAuth();
  const { pushToast } = useToast();

  const [tab, setTab] = useState('papers');
  const [projects, setProjects] = useState<Project[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'pages'>('updated');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [projRes, txRes] = await Promise.all([
        api.listProjects(profile.id),
        api.listTransactions(profile.id),
      ]);
      setProjects(projRes.projects);
      setTransactions(txRes.transactions);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not load dashboard',
        description: err instanceof Error ? err.message : 'Check that the backend is running.',
      });
    } finally {
      setLoading(false);
    }
  }, [profile, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const projectTitleById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of projects) {
      map[p.id] = p.title;
    }
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? projects.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            getTemplateMeta(p.template_id).name.toLowerCase().includes(q)
        )
      : [...projects];

    if (sortBy === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'pages') list.sort((a, b) => (b.page_count || 0) - (a.page_count || 0));
    else list.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    return list;
  }, [projects, search, sortBy]);

  const handleDuplicate = async (p: Project) => {
    try {
      const res = await api.duplicateProject(p.id, profile?.id);
      setProjects((prev) => [res.project, ...prev]);
      pushToast({
        tone: 'success',
        title: 'Paper duplicated',
        description: res.project.title,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Duplicate failed',
        description: err instanceof Error ? err.message : 'Unable to duplicate paper.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      pushToast({ tone: 'success', title: 'Paper deleted' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete paper.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-medium sm:text-4xl">
              {profile?.full_name ? `${profile.full_name.split(' ')[0]}'s papers` : 'Your papers'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {profile?.institution_name || 'Personal workspace'}
            </p>
          </div>
          <Link href="/new" className={buttonClasses({ variant: 'primary' })}>
            <Plus className="h-4 w-4" />
            <span>Create new paper</span>
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'papers', label: `Papers (${projects.length})` },
              { id: 'receipts', label: `Usage & receipts (${transactions.length})` },
            ]}
          />

          {tab === 'papers' && (
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search papers..."
                  aria-label="Search papers"
                  className="min-h-[40px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-9 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="w-40">
                <Select
                  aria-label="Sort papers"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'updated' | 'title' | 'pages')}
                >
                  <option value="updated">Last edited</option>
                  <option value="title">Title (A–Z)</option>
                  <option value="pages">Page count</option>
                </Select>
              </div>
            </div>
          )}
        </div>

        {tab === 'papers' ? (
          <div className="mt-8">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="space-y-3 p-4">
                    <Skeleton className="aspect-[8.5/11] w-full" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </Card>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title={search ? 'No matching papers' : 'Create your first paper'}
                description={
                  search
                    ? 'Try clearing your search filter.'
                    : 'Upload your project ZIP or GitHub link to draft a formatted IEEE, Springer, or Elsevier paper.'
                }
                action={
                  <Link href="/new" className={buttonClasses({ variant: 'primary' })}>
                    Create your first paper
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((proj) => {
                  const tpl = getTemplateMeta(proj.template_id);
                  const badge = STATUS_BADGE[proj.status] || STATUS_BADGE.draft;
                  const isSample = proj.id === 'demo-ieee-transformer';
                  const isCopy = proj.title.endsWith('(Copy)');

                  return (
                    <Card key={proj.id} className="flex flex-col justify-between overflow-hidden p-4">
                      <div>
                        <Link href={`/workspace/${proj.id}`} className="block">
                          <PdfThumbnail
                            pdfUrl={api.pdfUrl(proj.id)}
                            alt={`First page of ${proj.title}`}
                            className="max-h-56"
                          />
                        </Link>

                        <div className="mt-4 flex flex-wrap items-center gap-1.5">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          <Badge tone={proj.is_paid ? 'success' : 'neutral'}>
                            {proj.is_paid ? 'Unlocked' : 'Free preview'}
                          </Badge>
                          {isSample && <Badge tone="accent">Sample</Badge>}
                          {isCopy && <Badge tone="warning">Copy</Badge>}
                        </div>

                        <Link href={`/workspace/${proj.id}`} className="mt-2.5 block">
                          <h2 className="text-base font-semibold leading-snug text-[var(--text)] hover:text-[var(--accent)]">
                            {proj.title}
                          </h2>
                        </Link>

                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {tpl.short_name} •{' '}
                          <span className="tabular-nums">{proj.page_count || proj.target_pages}</span>{' '}
                          pages • Edited {new Date(proj.updated_at).toLocaleDateString('en-IN')}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                        <Link
                          href={`/workspace/${proj.id}`}
                          className={buttonClasses({ variant: 'primary', size: 'sm' })}
                        >
                          Open studio
                        </Link>

                        <div className="flex items-center gap-1">
                          <a
                            href={api.exportUrl(proj.id, 'pdf')}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Download PDF"
                            title="Download PDF"
                            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                          <Link
                            href={`/viva/${proj.id}`}
                            aria-label="Viva prep"
                            title="Viva prep"
                            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            <Mic className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(proj)}
                            aria-label="Duplicate paper"
                            title="Duplicate"
                            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          {!isSample && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(proj)}
                              aria-label="Delete paper"
                              title="Delete"
                              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8">
            {transactions.length === 0 ? (
              <EmptyState
                icon={<Receipt className="h-5 w-5" />}
                title="No payments yet"
                description="All your UPI and card receipts will appear here after you unlock a paper, originality pass, or Viva room."
              />
            ) : (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Paper</th>
                        <th className="px-4 py-3 font-medium">Item</th>
                        <th className="px-4 py-3 font-medium">Order ID</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Amount</th>
                        <th className="px-4 py-3 text-right font-medium">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {transactions.map((tx) => {
                        const paperName =
                          (tx.project_id && projectTitleById[tx.project_id]) || 'General credit';
                        return (
                          <tr key={tx.id}>
                            <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                              {new Date(tx.created_at).toLocaleDateString('en-IN')}
                            </td>
                            <td className="max-w-[200px] truncate px-4 py-3 text-xs font-medium text-[var(--text)]">
                              {paperName}
                            </td>
                            <td className="px-4 py-3 font-medium capitalize">
                              {tx.item_type.replace(/_/g, ' ')}
                            </td>
                            <td className="font-code px-4 py-3 text-xs text-[var(--text-muted)]">
                              {tx.razorpay_order_id}
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={tx.status === 'paid' ? 'success' : 'neutral'}>
                                {tx.status}
                              </Badge>
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right font-semibold">
                              ₹{tx.amount_inr}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  downloadInvoiceFile(
                                    tx,
                                    paperName,
                                    profile?.full_name || '',
                                    profile?.email || ''
                                  )
                                }
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>Invoice</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}
      </main>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete paper?"
        description="This permanently removes the manuscript and its edit history."
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Are you sure you want to delete{' '}
            <strong className="text-[var(--text)]">{deleteTarget?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
              Delete paper
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContent />
    </RequireAuth>
  );
}
