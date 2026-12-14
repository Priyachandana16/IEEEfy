import React from 'react';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--accent)] text-white">
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              </div>
              <span className="text-base font-semibold">IEEEfy</span>
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Turn engineering projects and code repositories into formatted research papers in
              minutes. Built for Indian students, scholars, and departments.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--text)]">Product</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--text)]">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/sample" className="hover:text-[var(--text)]">
                  Sample papers
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[var(--text)]">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/institution" className="hover:text-[var(--text)]">
                  For colleges &amp; HODs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--text)]">Policies</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/privacy" className="hover:text-[var(--text)]">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--text)]">
                  Terms of use
                </Link>
              </li>
              <li>
                <Link href="/refunds" className="hover:text-[var(--text)]">
                  Refund policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--text)]">Support</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/contact" className="hover:text-[var(--text)]">
                  Contact us
                </Link>
              </li>
              <li>
                <a href="mailto:support@ieeefy.in" className="hover:text-[var(--text)]">
                  support@ieeefy.in
                </a>
              </li>
              <li className="text-xs text-[var(--text-muted)]">
                UPI &amp; card payments processed in INR incl. GST
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} IEEEfy. You retain full ownership of your papers and code.</p>
          <p>Not affiliated with IEEE, Springer, Elsevier, or ACM.</p>
        </div>
      </div>
    </footer>
  );
}
