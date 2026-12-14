'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { Button, Card, Input, Textarea } from '@/components/ui';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl font-medium">Contact support</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Questions about formatting, UPI receipts, or refunds? Write to us or email{' '}
          <a href="mailto:support@ieeefy.in" className="text-[var(--accent)] underline">
            support@ieeefy.in
          </a>
          .
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {sent ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--success)]" />
              <h2 className="mt-3 text-lg font-semibold">Message noted</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Thanks, {name || 'there'}. For urgent billing help, include your Order ID when
                emailing support@ieeefy.in.
              </p>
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
              <Button type="submit" size="lg" className="w-full">
                <Mail className="h-4 w-4" />
                <span>Send message</span>
              </Button>
            </form>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}
