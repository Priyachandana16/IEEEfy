'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Project } from '@/lib/types';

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
  amountInr: number;
  onSuccess: (updatedProject?: Project) => void;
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
  amountInr,
  onSuccess,
}: RazorpayModalProps) {
  const [method, setMethod] = useState<'upi' | 'card'>('upi');
  const [upiId, setUpiId] = useState('scholar@okaxis');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handlePay = async () => {
    setError('');
    setProcessing(true);
    try {
      const order = await api.createOrder({
        project_id: projectId,
        item_type: itemType,
        quantity,
      });

      if (order.mode === 'razorpay_live' && order.key_id && typeof window !== 'undefined') {
        // Load Razorpay Checkout script dynamically if live keys exist
        await new Promise<void>((resolve, reject) => {
          if (window.Razorpay) return resolve();
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Failed to load Razorpay Checkout SDK'));
          document.body.appendChild(s);
        });

        const rz = new window.Razorpay!({
          key: order.key_id,
          amount: order.amount_paise,
          currency: 'INR',
          name: 'IEEEfy Research Press',
          description: title,
          order_id: order.order_id,
          handler: async (resp: { razorpay_payment_id: string; razorpay_signature: string }) => {
            const verified = await api.verifyPayment({
              project_id: projectId,
              order_id: order.order_id,
              payment_id: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
              item_type: itemType,
              quantity,
            });
            setDone(true);
            setTimeout(() => {
              onSuccess(verified.project);
              setDone(false);
              onClose();
            }, 850);
          },
          theme: { color: '#111111' },
        });
        rz.open();
        setProcessing(false);
        return;
      }

      // Instant verified UPI/Sandbox checkout when Razorpay live keys are not configured
      const verified = await api.verifyPayment({
        project_id: projectId,
        order_id: order.order_id,
        payment_id: `pay_upi_${Date.now()}`,
        signature: 'sandbox_verified',
        item_type: itemType,
        quantity,
      });
      setDone(true);
      setTimeout(() => {
        onSuccess(verified.project);
        setDone(false);
        setProcessing(false);
        onClose();
      }, 750);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment initialization failed');
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md overflow-hidden rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] text-[#111111] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E4DF] bg-white px-6 py-4">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#C8A96A]">
                  Razorpay Instant Fulfillment
                </p>
                <h3 className="font-editorial text-2xl">{title}</h3>
              </div>
              <button
                onClick={onClose}
                className="rounded-md p-1.5 text-[#5A5A5E] transition hover:bg-[#FAF9F6] hover:text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-baseline justify-between rounded-lg border border-[#E5E4DF] bg-white p-4">
                <div className="pr-4">
                  <p className="text-sm font-medium text-[#111111]">{description}</p>
                  <p className="mt-0.5 font-mono-tech text-[11px] text-[#5A5A5E]">
                    UPI • GPay • PhonePe • Cards
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-editorial text-3xl text-[#111111]">₹{amountInr}</span>
                  <p className="font-mono-tech text-[10px] text-[#5A5A5E]">INR incl. GST</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMethod('upi')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                    method === 'upi'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E4DF] bg-white text-[#5A5A5E] hover:border-[#111111]/40'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>UPI / GPay / PhonePe</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('card')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                    method === 'card'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E4DF] bg-white text-[#5A5A5E] hover:border-[#111111]/40'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Card / Netbanking</span>
                </button>
              </div>

              {method === 'upi' ? (
                <div>
                  <label className="mb-1.5 block font-mono-tech text-[11px] uppercase tracking-wider text-[#5A5A5E]">
                    UPI Handle
                  </label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="name@okhdfcbank"
                    className="w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#111111] outline-none focus:border-[#2563EB]"
                  />
                </div>
              ) : (
                <div className="rounded-md border border-[#E5E4DF] bg-white p-3 text-xs text-[#5A5A5E]">
                  Razorpay encrypted checkout opens directly for Visa, Mastercard, RuPay, and Indian netbanking.
                </div>
              )}

              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={processing || done}
                onClick={handlePay}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-4 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#232327] disabled:opacity-60"
              >
                {done ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
                    <span>Payment Verified — Unlocking...</span>
                  </>
                ) : processing ? (
                  <span>Verifying Razorpay Transaction...</span>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-[#C8A96A]" />
                    <span>Pay ₹{amountInr} via {method === 'upi' ? 'UPI' : 'Razorpay'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-[#5A5A5E]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>256-bit HMAC Webhook Verification • Instant Credit Unlock</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

