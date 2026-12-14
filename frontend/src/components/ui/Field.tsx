'use client';

import React, { useId } from 'react';

interface BaseFieldProps {
  label?: string;
  hint?: string;
  error?: string;
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {}

export function Input({ label, hint, error, id, className = '', ...props }: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`min-h-[44px] w-full rounded-[10px] border bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition duration-150 ${
          error
            ? 'border-[var(--danger)]'
            : 'border-[var(--border)] focus:border-[var(--accent)]'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export function Textarea({ label, hint, error, id, className = '', ...props }: TextareaProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-[10px] border bg-[var(--surface)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition duration-150 ${
          error
            ? 'border-[var(--danger)]'
            : 'border-[var(--border)] focus:border-[var(--accent)]'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export function Select({ label, hint, error, id, className = '', children, ...props }: SelectProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`min-h-[44px] w-full rounded-[10px] border bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--text)] transition duration-150 ${
          error
            ? 'border-[var(--danger)]'
            : 'border-[var(--border)] focus:border-[var(--accent)]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}
