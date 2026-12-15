# IEEEfy — Master To-Do List

Last updated 15 Dec 2026. One list for everything left before launch: features, UI refinements, backend, setup and decisions.
Owners: **Yash** (decisions & accounts) · **Backend** (Claude / Yash) · **Priya** (frontend, UI/UX).
Details for Priya's items are in `PRIYA_REVIEW_1.md`; the design brief is `PRIYA_UI_PROMPT.md`; API + setup in `HANDOVER.md`.

---

## 1. Decisions only Yash can make (blocks other work)

- [ ] **Plagiarism / AI scores** — today they are capped in code (9.2% / 11.4%) and similarity is a fixed 4.2% without a base paper. Choose: show honest estimates · integrate a real checker (paid API) · or reword the "<10%" promise.
- [ ] **What the free tier includes** — marketing says "Page 1 preview", but the whole watermarked paper can be read and downloaded free. Choose: only page 1 · full paper with heavy watermark · outline only.
- [ ] **"Add 1 page (₹100)"** — paying only raises the page target; the paper isn't regenerated. Choose: auto-regenerate after payment, or make it part of a "regenerate" step.
- [ ] **Originality pass "unlimited re-runs"** — each run costs OpenAI credit. Keep unlimited, or limit (e.g. 3 per paper)?
- [ ] **Business/legal basics** — GST registration (pages say "incl. 18% GST"), owning `ieeefy.in` + `support@ieeefy.in`, refund policy terms, privacy policy naming OpenAI as a processor.
- [ ] **Institution (B2B) scope for launch** — today it's only an inquiry form. Decide if v1 needs real seat management / HOD dashboard or stays "contact us".

## 2. Setup & accounts (Yash)

- [ ] Paste the Supabase **secret key** into `backend/.env` (data is still in local SQLite until then).
- [ ] Turn on **Google sign-in** in Supabase → Authentication → Providers (needs a Google OAuth client), and set Site URL / redirect URLs for the live domain.
- [ ] **Razorpay** account + keys when ready to take real payments (test mode first).
- [ ] Custom **email sender** for magic links (Supabase's default sender is rate-limited and lands in spam).
- [ ] Merge the pushed branch `backend/supabase-and-review-fixes` into `main` (via pull request).

## 3. Backend (must do before going public)

- [ ] **Login check on every API call** — verify the Supabase session token; users can only read/edit their own projects. (Right now anyone with a project link can open/edit it.)
- [ ] **Move files to Supabase Storage** (PDFs, DOCX, LaTeX zips, figures, uploads) instead of local disk, so the backend can be deployed.
- [ ] **Enforce the ₹49 AI-figure payment** on the server.
- [ ] **"Add page" flow** per the decision above (regenerate after payment).
- [ ] **Free-tier limits** per the decision above (e.g. page-1-only preview PDF).
- [ ] **Honest scoring** per the decision above.
- [ ] **Email notifications** for contact messages, institution inquiries and payment receipts.
- [ ] **Rate limits / abuse protection** on AI endpoints (generation, originality, viva) so nobody burns the OpenAI budget.
- [ ] **Long jobs in the background** — generation and viva take 30–60 s in one request; run them as jobs the UI can poll, so leaving the page or a slow network doesn't lose the result.
- [ ] Error monitoring (e.g. Sentry) and basic usage analytics.
- [ ] **Deploy**: backend host (e.g. Render/Railway/Fly), frontend on Vercel, HTTPS, environment variables, CORS restricted to the real domain.

## 4. Frontend — must fix (Priya)

- [x] Mobile menu is unusable (links render behind the page).
- [x] Contact form sends nothing — connect to `POST /api/contact`.
- [x] Studio PDF cropped on phones and on first load on laptops → fit-to-width on load and resize; phone toolbar overflows.
- [x] pdf.js "same canvas" render error (red "1 Issue" badge, blank thumbnails) → cancel previous render task.
- [x] Wizard: section numbers must follow reorder; name new sections ("Section 8").
- [x] Viva: team tier after solo purchase → show "Upgrade to team" and handle 402.

## 5. Frontend — UX refinements (Priya)

- [x] ⌘K menu: arrow keys + Enter to run commands.
- [x] Before/after review: highlight changed words; rename Accept/Undo to Keep/Revert.
- [x] Edit popover clipped on the right edge.
- [x] Wizard validation: scroll to and highlight the empty field.
- [x] Thumbnails: skeleton while loading, sharp rendering, caching.
- [x] Duplicate: show "(Copy)" on the card.
- [x] Viva generation: staged progress instead of greyed-out buttons.
- [x] Studio right-panel tabs wrap onto two rows at laptop widths.
- [x] Accessibility: no buttons inside links; keyboard + screen-reader pass.
- [x] Per-page browser titles (and paper title in the Studio).
- [x] No "signed-in" flash from old local data when Supabase is on.
- [x] Highlight `[placeholders]` in the Studio and warn before export ("3 values still need your input").

## 6. Frontend — polish & content (Priya)

- [x] Generic onboarding placeholder (not "Priya Chandana").
- [x] PDF previews on the wizard's template step.
- [x] Receipts: paper name per row + downloadable (GST) invoice.
- [x] Hide "Secured by Razorpay" in test mode.
- [x] Don't re-run onboarding for returning users (local mode).
- [ ] Update copy to match Yash's decisions (scores, free tier, re-runs, GST, 24-hour reply promise).

## 7. Features from the product plan still to build or finish

- [ ] **Real originality / AI-detection check** (or honest estimate) — see decisions.
- [ ] **Team Viva shareable link** and per-member question assignment (advertised on the viva page; not verified).
- [ ] **Voice answers** in mock viva — built, not yet tested on real phones (mic permission).
- [ ] **Institution portal**: department seats, HOD view of student papers and originality, bulk invoice — if in v1 scope.
- [ ] **Regenerate a single section** from the Studio (today: AI rewrite of a selected box, or manual edit).
- [ ] **Figures in the Studio**: replace/re-generate a figure after the paper is generated.
- [ ] **Citations/references**: let users add real references (DOI/BibTeX) instead of only AI-written ones — important for academic honesty.
- [ ] **Sample papers & testimonials** on the landing page once real users exist.

## 8. Testing still to do

- [ ] Real magic-link email sign-in end to end.
- [ ] Google sign-in (after it's enabled).
- [ ] Real Razorpay test-mode checkout (UPI + card) and refunds.
- [ ] Data saved in Supabase (after the secret key is added).
- [ ] File uploads through the drag-and-drop boxes in the browser (ZIP + PDF).
- [ ] Real Android phone on 4G (speed, layout, voice answers).
- [ ] Lighthouse scores (target ≥ 90 performance, ≥ 95 accessibility on mobile).

## Done ✅ (for reference)

Supabase project + schema · backend switches to Supabase automatically · PDF compile crash fixed · full-length papers (~3,800 words) · originality pass fixed · snip tool picks the right section · clean LaTeX output · paid features locked on the server · fake-order bypass closed · readable error messages · section order respected · no invented results (placeholders) · contact endpoint · deleting a paper deletes its files · Priya's rebuild merged and tested · review list written.
