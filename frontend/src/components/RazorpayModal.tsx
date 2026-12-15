'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Lock, Receipt, ShieldCheck, Smartphone } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Button, Dialog, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { Project, TransactionRecord } from '@/lib/types';

export type PaymentItemType =
  | 'base_paper'
  | 'extra_page'
  | 'ai_diagram'
  | 'plagiarism_shield'
  | 'viva_solo'
  | 'viva_team';

interface RazorpayModalProps {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  itemType: PaymentItemType;
  quantity?: number;
  title: string;
  description: string;
  unlocks: string[];
  amountInr: number;
  onSuccess: (updatedProject?: Project, tx?: TransactionRecord) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function RazorpayModal({
  open,
  onClose,
  projectId,
  itemType,
  quantity = 1,
  title,
  description,
  unlocks,
  amountInr,
  onSuccess,
}: RazorpayModalProps) {
  const { profile } = useAuth();
  const [method, setMethod] = useState<'upi' | 'card'>('upi');
  const [upiId, setUpiId] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<TransactionRecord | null>(null);
  const [razorpayLive, setRazorpayLive] = useState(false);

  useEffect(() => {
    if (!open) return;
    api
      .health()
      .then((h) => setRazorpayLive(Boolean(h.razorpay_configured)))
      .catch(() => setRazorpayLive(false));
  }, [open]);

  const handlePay = async () => {
    setError('');
    if (method === 'upi' && upiId.trim() && !upiId.includes('@')) {
      setError('Enter a valid UPI ID (for example, name@okaxis) or leave it blank to use UPI app selection.');
      return;
    }
    setProcessing(true);
    try {
      const order = await api.createOrder({
        project_id: projectId,
        user_id: profile?.id || 'guest',
        item_type: itemType,
        quantity,
      });

      if (order.mode === 'razorpay_live' && order.key_id && typeof window !== 'undefined') {
        await new Promise<void>((resolve, reject) => {
          if (window.Razorpay) return resolve();
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Could not load Razorpay Checkout. Check your connection.'));
          document.body.appendChild(s);
        });

        const rz = new window.Razorpay!({
          key: order.key_id,
          amount: order.amount_paise,
          currency: 'INR',
          name: 'IEEEfy',
          description: title,
          order_id: order.order_id,
          prefill: profile ? { name: profile.full_name, email: profile.email } : undefined,
          handler: async (resp: { razorpay_payment_id: string; razorpay_signature: string }) => {
            const verified = await api.verifyPayment({
              project_id: projectId,
              order_id: order.order_id,
              payment_id: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
              item_type: itemType,
              quantity,
            });
            setReceipt(
              verified.transaction || {
                id: order.order_id,
                user_id: profile?.id || 'guest',
                project_id: projectId,
                razorpay_order_id: order.order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                amount_inr: amountInr,
                item_type: itemType,
                status: 'paid',
                created_at: new Date().toISOString(),
              }
            );
            onSuccess(verified.project, verified.transaction);
          },
          theme: { color: '#2563EB' },
        });
        rz.open();
        setProcessing(false);
        return;
      }

      // Test/sandbox checkout when Razorpay live keys are not set in env
      const paymentId = `pay_test_${Date.now()}`;
      const verified = await api.verifyPayment({
        project_id: projectId,
        order_id: order.order_id,
        payment_id: paymentId,
        signature: 'sandbox_verified',
        item_type: itemType,
        quantity,
      });
      const tx = verified.transaction || {
        id: order.order_id,
        user_id: profile?.id || 'guest',
        project_id: projectId,
        razorpay_order_id: order.order_id,
        razorpay_payment_id: paymentId,
        amount_inr: amountInr,
        item_type: itemType,
        status: 'paid',
        created_at: new Date().toISOString(),
      };
      setReceipt(tx);
      onSuccess(verified.project, tx);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment could not be started. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    setError('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={receipt ? 'Payment receipt' : title}
      description={receipt ? 'Your feature has been unlocked.' : description}
    >
      {receipt ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-[12px] border border-emerald-600/25 bg-emerald-600/10 p-4 text-sm text-[var(--success)]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Payment confirmed — ₹{receipt.amount_inr}</p>
              <p className="text-xs opacity-90">View all receipts anytime in Dashboard → Receipts.</p>
            </div>
          </div>

          <div className="space-y-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Order ID</span>
              <span className="font-code text-[var(--text)]">{receipt.razorpay_order_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Payment ID</span>
              <span className="font-code text-[var(--text)]">{receipt.razorpay_payment_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Amount paid</span>
              <span className="tabular-nums font-medium text-[var(--text)]">
                ₹{receipt.amount_inr} (incl. GST)
              </span>
            </div>
          </div>

          <Button onClick={handleClose} className="w-full">
            <Receipt className="h-4 w-4" />
            <span>Continue</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Order summary */}
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">{title}</p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">One-time charge • Incl. 18% GST</p>
              </div>
              <p className="tabular-nums text-2xl font-semibold text-[var(--text)]">₹{amountInr}</p>
            </div>
            {unlocks.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                {unlocks.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Method selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMethod('upi')}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-3 text-sm font-medium transition ${
                method === 'upi'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>UPI / GPay / PhonePe</span>
            </button>
            <button
              type="button"
              onClick={() => setMethod('card')}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-3 text-sm font-medium transition ${
                method === 'card'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <CreditCard className="h-4 w-4" />
              <span>Card / Netbanking</span>
            </button>
          </div>

          {method === 'upi' ? (
            <Input
              label="UPI ID (optional)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis"
              hint="Or leave blank to pick GPay, PhonePe, or Paytm in checkout."
            />
          ) : (
            <p className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text-muted)]">
              Supports Visa, Mastercard, RuPay debit/credit cards, and Indian netbanking.
            </p>
          )}

          {error && (
            <p className="rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </p>
          )}

          <Button onClick={handlePay} loading={processing} className="w-full" size="lg">
            <Lock className="h-4 w-4" />
            <span>{processing ? 'Processing payment...' : `Pay ₹${amountInr}`}</span>
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            {razorpayLive ? (
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
                Secured by Razorpay
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--warning)]" />
                Test mode — no real money charged
              </span>
            )}
            <Link href="/refunds" className="underline underline-offset-4 hover:text-[var(--text)]">
              Refund policy
            </Link>
          </div>
        </div>
      )}
    </Dialog>
  );
}
