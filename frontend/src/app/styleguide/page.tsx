'use client';

import React, { useState } from 'react';
import { FileText, HelpCircle, Moon, Sun } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useTheme } from '@/components/ThemeProvider';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Dropzone,
  EmptyState,
  IconButton,
  Input,
  Kbd,
  Progress,
  Select,
  Sheet,
  Skeleton,
  Stepper,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
} from '@/components/ui';

export default function StyleguidePage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const [tab, setTab] = useState('controls');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <h1 className="font-display text-4xl font-medium">IEEEfy Component Kit</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Design tokens, accessible controls, and states across light and dark modes.
            </p>
          </div>
          <Button variant="secondary" onClick={toggleTheme}>
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>Theme: {resolvedTheme}</span>
          </Button>
        </div>

        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'controls', label: 'Controls & Inputs' },
            { id: 'feedback', label: 'Feedback & Overlays' },
            { id: 'typography', label: 'Type & Tokens' },
          ]}
        />

        {tab === 'controls' && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="space-y-5 p-6">
              <h2 className="text-base font-semibold">Buttons</h2>
              <div className="flex flex-wrap gap-2.5">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Delete</Button>
                <IconButton label="Help">
                  <HelpCircle className="h-4 w-4" />
                </IconButton>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>Draft</Badge>
                <Badge tone="accent">In review</Badge>
                <Badge tone="success">Ready</Badge>
                <Badge tone="warning">Needs check</Badge>
                <Badge tone="danger">Failed</Badge>
              </div>
            </Card>

            <Card className="space-y-4 p-6">
              <h2 className="text-base font-semibold">Form fields</h2>
              <Input label="Paper title" placeholder="Enter your project title" />
              <Select label="Format">
                <option>IEEE Conference (2-Column)</option>
                <option>Springer LNCS</option>
              </Select>
              <Textarea label="Summary" rows={2} placeholder="What does your system do?" />
            </Card>

            <Card className="p-6 md:col-span-2">
              <Dropzone
                label="Upload code archive or PDF"
                accept=".pdf,.zip"
                maxSizeMb={20}
                file={file}
                onFileChange={setFile}
                hint="Drag and drop or click to browse."
              />
            </Card>
          </div>
        )}

        {tab === 'feedback' && (
          <div className="space-y-6">
            <Card className="space-y-5 p-6">
              <Stepper
                currentStep={2}
                steps={[
                  { number: 1, label: 'Project details' },
                  { number: 2, label: 'Template' },
                  { number: 3, label: 'Outline' },
                  { number: 4, label: 'Generate paper' },
                ]}
              />
              <Progress value={62} label="Generating sections" />
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={() => setDialogOpen(true)}>Open Dialog</Button>
                <Button variant="secondary" onClick={() => setSheetOpen(true)}>
                  Open Sheet
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    pushToast({
                      tone: 'success',
                      title: 'Section updated',
                      description: 'Your changes have been compiled into the PDF.',
                    })
                  }
                >
                  Show Toast
                </Button>
                <Tooltip text="Estimates overlap against your uploaded base PDF and common phrasing patterns.">
                  <span className="inline-flex cursor-help items-center gap-1 text-sm text-[var(--text-muted)] underline decoration-dotted">
                    <HelpCircle className="h-4 w-4" />
                    Hover tooltip
                  </span>
                </Tooltip>
                <span className="text-xs text-[var(--text-muted)]">
                  Shortcut: <Kbd>⌘</Kbd> <Kbd>K</Kbd>
                </span>
              </div>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="space-y-3 p-6">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-24 w-full" />
              </Card>
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No papers yet"
                description="Start your first manuscript from a GitHub repository or ZIP archive."
                action={<Button size="sm">Create paper</Button>}
              />
            </div>
          </div>
        )}

        {tab === 'typography' && (
          <Card className="space-y-4 p-6">
            <p className="font-display text-5xl">Display Headline (Newsreader)</p>
            <h2 className="text-2xl font-semibold">Section Heading (Inter 24px)</h2>
            <p className="max-w-2xl text-base text-[var(--text-muted)]">
              Body copy uses Inter at 16px on mobile and 14–16px on desktop with 1.5 line height.
              Numbers use <span className="tabular-nums font-medium text-[var(--text)]">₹199.00</span> tabular figures.
            </p>
            <pre className="font-code rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs">
              {`\\documentclass[conference]{IEEEtran}`}
            </pre>
          </Card>
        )}
      </main>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Dialog example">
        <p className="text-sm text-[var(--text-muted)]">
          Accessible dialog with Escape key support and focus outline.
        </p>
      </Dialog>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Sheet drawer">
        <p className="text-sm text-[var(--text-muted)]">
          Used for mobile menus and secondary inspection panels.
        </p>
      </Sheet>
    </div>
  );
}
