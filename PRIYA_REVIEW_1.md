# IEEEfy — Review of Priya's frontend rebuild (round 1)

Tested 15 Dec 2026 on commit `b7207b4`, every page at 1280px and 375px (phone), light + dark mode, with the real OpenAI backend.
Build, type-check and lint all pass. **Big step up** — light theme, plain language, real nav, auth flow, dropzones, generation progress, before/after review, version history, ⌘K, receipts, viva flashcards + mock viva, footer and policy pages all work.

Backend changes made in the same round are listed at the end — please pull before starting.

---

## 🔴 Must fix (broken for users)

1. **Mobile menu is unusable.** Tapping ☰ shows only "Menu ×"; the links render *behind* the page (panel has no background / wrong z-index). Phone users can't reach Dashboard, Pricing, etc.
2. **Contact form sends nothing.** `app/contact/page.tsx` just sets `sent = true`. Wire it to the new `POST /api/contact` `{ name, email, message, user_id? }` and show the API's `detail` on error.
3. **Studio on phones:** at 100% the PDF is cropped on the right, the top toolbar (Select & edit / LaTeX / Refresh / Commands) overflows off-screen, and page 2 stays blank. Default to fit-to-width on load *and* on resize; collapse toolbar actions into "More".
4. **Studio on laptop, first load:** PDF is cropped at the right edge until something triggers a re-render. Same fit-to-width fix.
5. **pdf.js race:** console repeatedly throws `Cannot use the same canvas during multiple render() operations` (this is the red "1 Issue" badge). Keep the `RenderTask` and call `.cancel()` before starting a new render on the same canvas (`PdfSnippingCanvas.tsx`, `PdfThumbnail.tsx`). This is also why thumbnails sometimes stay blank.
6. **Wizard section numbers don't follow reorder.** Moving "VI. Experimental Evaluation" up still shows "VI." in 4th place. Show numbers by position (the backend now strips and renumbers, but the UI must match). "Add section" creates "Section 8" — focus its name field so the user names it.
7. **Viva team tier after solo purchase** shows "Generate team Viva pack". The backend now returns **402** for team unless `viva_team` is paid — show "Upgrade to team" and open the payment flow on 402.

## 🟠 Should fix (UX quality)

8. **⌘K menu:** typing filters, but ↑/↓/Enter don't select or run anything. Add keyboard navigation (highlighted row, Enter runs, Esc closes).
9. **Before/after review:** changes aren't highlighted, so users must hunt for "utilize → employ". Add word-level diff highlighting. Also the edit is already saved before "Accept" — rename to **Keep** / **Revert** so it's honest.
10. **Edit popover is clipped horizontally** — the 4th quick-action chip is cut off at the PDF panel edge. Add horizontal collision handling (flip/shift).
11. **Wizard validation:** "Enter both a paper title and a description" appears at the top, out of view of the Next button. Scroll to the first invalid field, highlight it, show the message under the field.
12. **Slow, blurry thumbnails:** dashboard/sample/landing PDF previews take ~6–8 s with an empty box and render blurry (landing template cards look garbled). Show a skeleton, render at `devicePixelRatio`, cache rendered thumbnails.
13. **Duplicate:** the copy's card shows the same title as the original (no "(Copy)"), so they're indistinguishable. Show `project.title`, or use the confirm dialog's title text.
14. **Viva generation** (~60 s) only greys out the buttons. Reuse the staged progress UI from the wizard.
15. **Studio right panel tabs** (Edit · Originality · Pages · Export · Viva) wrap onto two rows at 1024–1280px. Use icons + labels that fit, or a scrollable tab bar.
16. **Accessibility:** buttons nested inside links (`<a><button>`) on dashboard cards and the "Create paper" CTA — invalid HTML, breaks keyboard/screen readers. Use one element (a `Link` styled as a button).
17. **Same `<title>` on every page** — add per-page metadata (Dashboard · IEEEfy, Pricing · IEEEfy, paper title in Studio, …).
18. **Stale sign-in flash:** with Supabase on, a profile left in localStorage shows as signed in ("QA" in the navbar) until Supabase's listener clears it; opening `/dashboard` in that moment ended on `/` instead of `/auth?next=/dashboard`. When Supabase is configured, trust only `getSession()` — don't seed `profile` from localStorage first.
19. **Placeholders in papers:** papers can now contain marked placeholders such as `[measured latency, ms]` (the AI no longer invents results). Highlight them in the Studio and warn before export: "3 values still need your input".

## 🟡 Polish & content

20. Onboarding name placeholder is "e.g. Priya Chandana" — use a generic name.
21. Template step in the wizard has no PDF previews (the landing page has them) — reuse `PdfThumbnail`.
22. Receipts: add the paper name per row and a downloadable invoice (a GST invoice if we charge GST).
23. "Secured by Razorpay" shows even in sandbox mode — hide it or show "Test mode".
24. In local (no-Supabase) mode a returning user is sent through onboarding again on every sign-in.
25. Copy to verify with Yash before launch:
    - "Unlimited re-runs" on the originality pass (each run costs OpenAI credit).
    - `support@ieeefy.in` — do we own the domain/mailbox?
    - "incl. 18% GST" — only if GST-registered.
    - Privacy policy should name OpenAI as a processor of uploaded code/text.
    - Free tier says "Page 1 preview", but the whole watermarked paper is viewable and downloadable (decision pending).
    - Institution page promises a reply "within 24 hours", but nobody is notified yet.

## Not tested this round
Voice answers in mock viva (needs mic permission), file upload through the dropzones in the browser (the upload API itself works), real magic-link email, Google sign-in (provider not enabled yet), real Razorpay checkout, and data stored in Supabase (secret key not set yet).

---

## Backend changes made this round (pull before continuing)

- Merged Priya's backend additions (delete, duplicate, content edit, transactions, template samples) and added Supabase versions of them.
- Paper generation follows the wizard's section order and renumbers headings; placeholder section names get real titles.
- AI no longer invents hardware, versions or results — uses `[placeholders]` instead (generation, section expansion and snip-edits).
- `POST /api/contact` added (+ `contact_messages` table in SQLite and Supabase).
- Team viva requires the team payment (402 otherwise).
- Deleting a paper also deletes its stored files.
- See `HANDOVER.md` for the full API and open items.
