'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export default function ContactPage() {
  const { profile } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentId, setSentId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      if (!name && profile.full_name) setName(profile.full_name);
      if (!email && profile.email) setEmail(profile.email);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.sendContact({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        user_id: profile?.id,
      });
      setSentId(res.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl font-medium">Contact support</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Questions about formatting, UPI receipts, or refunds? Send us a message below.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {sentId ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--success)]" />
              <h2 className="mt-3 text-lg font-semibold">Message received</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Thanks, {name || 'there'}. Your reference ID is{' '}
                <span className="font-code text-xs text-[var(--text)]">{sentId}</span>.
              </p>
              <Button
                variant="secondary"
                className="mt-5"
                onClick={() => {
                  setSentId('');
                  setMessage('');
                }}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                required
                label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
              <Input
                required
                type="email"
                label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Textarea
                required
                label="How can we help?"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your paper title, Order ID (if payment-related), or question..."
              />

              {error && (
                <p className="rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-[var(--danger)]">
                  {error}
                </p>
              )}

              <Button type="submit" loading={submitting} size="lg" className="w-full">
                <Mail className="h-4 w-4" />
                <span>{submitting ? 'Sending...' : 'Send message'}</span>
              </Button>
            </form>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}
