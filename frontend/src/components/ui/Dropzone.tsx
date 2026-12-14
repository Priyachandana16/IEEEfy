'use client';

import React, { useId, useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';

interface DropzoneProps {
  label: string;
  hint?: string;
  accept: string;
  maxSizeMb: number;
  file: File | null;
  onFileChange: (file: File | null) => void;
}

export function Dropzone({
  label,
  hint,
  accept,
  maxSizeMb,
  file,
  onFileChange,
}: DropzoneProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleSelect = (candidate: File | null) => {
    setError('');
    if (!candidate) {
      onFileChange(null);
      return;
    }
    const allowedExts = accept
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const lowerName = candidate.name.toLowerCase();
    const extMatch = allowedExts.some((ext) => lowerName.endsWith(ext));
    if (allowedExts.length > 0 && !extMatch) {
      setError(`Please upload a ${allowedExts.join(' or ')} file.`);
      return;
    }
    const maxBytes = maxSizeMb * 1024 * 1024;
    if (candidate.size > maxBytes) {
      setError(`File is too large. Maximum allowed size is ${maxSizeMb} MB.`);
      return;
    }
    onFileChange(candidate);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[var(--text)]">
        {label}
      </label>

      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileText className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--text)]">{file.name}</p>
              <p className="tabular-nums text-xs text-[var(--text-muted)]">
                {formatSize(file.size)} • Ready
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSelect(null)}
            aria-label="Remove file"
            className="flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleSelect(e.dataTransfer.files?.[0] || null);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex min-h-[104px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed px-4 py-5 text-center transition duration-150 ${
            dragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent)]'
          }`}
        >
          <Upload className="h-5 w-5 text-[var(--text-muted)]" strokeWidth={1.75} />
          <p className="mt-2 text-sm font-medium text-[var(--text)]">
            Drop your file here, or <span className="text-[var(--accent)]">browse</span>
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {accept.toUpperCase()} up to {maxSizeMb} MB
          </p>
        </div>
      )}

      <input
        id={id}
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleSelect(e.target.files?.[0] || null)}
      />

      {error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}
