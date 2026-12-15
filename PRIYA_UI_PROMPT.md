# Prompt for Priya — IEEEfy Frontend Rebuild (UI · UX · Features)

> Paste everything below the line into your AI coding tool (Claude Code / Cursor) from the `frontend/` folder.
> Read `HANDOVER.md` first — it lists the backend API and known issues.

---

You are a senior product designer + frontend engineer. Rebuild the UI and UX of **IEEEfy**, a Next.js 15 (App Router) + TypeScript + Tailwind v4 app in this folder, to the standard of the best premium products shipping today (think of the craft level of Linear, Stripe, Vercel, Notion, Arc, Raycast — calm, fast, precise, nothing decorative without a job). Do not copy any of their branding; match their *quality bar*.

## 1. The product

IEEEfy turns a student's raw engineering project (GitHub repo or ZIP + a description + an optional base reference PDF) into a publication-ready research paper in 10 templates (IEEE 2-column, Springer, Elsevier, ACM, thesis…), exported as PDF, LaTeX and Word. Key features:
- **4-step wizard**: Ingest → Template → Outline & figures → Generate.
- **Studio (workspace)**: PDF preview where you **draw a box over any part of the paper** and ask AI to rewrite just that block.
- **Originality pass**: rewrites the paper for originality and human tone.
- **Viva prep**: 30 likely examiner questions, a 60-second cheat-sheet, and a mock viva that grades typed answers.
- **Pay-per-use in INR** (₹199 paper, ₹100/page, ₹99 originality pass, ₹49 AI figure, ₹300/₹499 viva) via UPI; institution licensing for HODs.

## 2. Who uses it (design for all of them)

- B.Tech/M.Tech students in India — mostly on **mid-range Android phones**, often on slow 4G, often non-native English readers, first time writing a paper, anxious about deadlines and plagiarism.
- PhD scholars and professors — on laptops, want precision, keyboard speed and zero fluff.
- HODs/principals — want trust, compliance and a clear price.

So: **mobile-first, fast, plain-language, trustworthy, accessible.** Premium means *effortless and confident*, not *dark + gold + serif everywhere*.

## 3. What's wrong today (fix all of these)

**Brand & visual system**
- Three different themes: the landing, workspace and viva pages are dark; the wizard and dashboard are cream/light. It feels like several products stitched together. Pick **one system** with proper light **and** dark modes (follow the OS setting, plus a toggle).
- **Light is the default theme** (for first-time visitors and when the OS gives no preference). The product is a white paper, students use it on phones outdoors, and light reads as trustworthy for documents. Dark mode must still be complete: soft charcoal, not pure black, and no gold-on-black. In the Studio, a neutral frame around the white PDF is fine in either theme.
- Overuse of tiny UPPERCASE MONOSPACE labels with wide letter-spacing (11px, low contrast) on every section. Hard to read, especially on phones. Keep mono only for code and LaTeX.
- Serif display headings + gold on near-black reads as a "luxury template". Keep one distinctive display face for big headlines only; use a highly legible sans (e.g. Inter / Geist) for UI and body text.
- Gold-on-dark and grey-on-cream text fail WCAG contrast in many places.

**Language & trust**
- Internal jargon users don't understand: "Antigravity Shield", "Surgical Patch", "blk_sec_2", "Snip Mode", "Ingestion", "Synthesis & Compile", "Research Press". Use plain words: *Originality check*, *Edit this part*, *Section 2 — Related Work*, *Generate paper*.
- Claims we can't back up must go: "Turnitin-style", "publisher-verified geometry", "drops AI risk below 10%", "₹50/student" (landing) vs "₹75 per teammate" (pricing). Present originality/AI scores as **estimates**, with a short "how this is calculated" tooltip, and never promise a number.
- No footer, no FAQ, no sample papers to download, no testimonials, no privacy/terms/refund pages, no contact. For students paying with UPI these are trust-critical.
- A logged-out visitor sees "Aarav" in the navbar, and the sign-in form is pre-filled with a stranger's real-looking name and email — sending a magic link would email that address. Remove all demo identity defaults.

**Navigation & flow**
- Mobile has **no menu** — Dashboard, Pricing, Studio Demo, Institutions are unreachable below 768px. Add a proper mobile nav (bottom sheet or slide-over).
- The landing page's main CTA drops people straight into a wizard without signing in, and nothing saves their work to an account.
- After a magic-link or Google login the app never reads the Supabase session; the dashboard lists **every user's** projects (`listProjects('all')`). Fix auth end to end (see §6).
- The wizard steps on mobile are four cramped boxes with text wrapping on three lines.

**Wizard**
- Native "Choose File / No file chosen" inputs. Replace with drag-and-drop dropzones showing file name, size, progress, remove, and validation (.zip ≤ 50 MB, .pdf ≤ 20 MB).
- "Authors & Affiliation" is pre-filled with a demo person.
- Generation takes 30–60 s with only a spinner on a button. Show a real progress experience: named stages (Reading your repo → Planning sections → Writing section 3 of 7 → Typesetting PDF), estimated time, and allow leaving the page (the project keeps generating; notify when ready).
- Paying for an AI figure happens in a modal in the middle of the wizard with no summary of what's already chosen.

**Studio (workspace)**
- On laptop widths the PDF is cropped left and right at the default 122–132% zoom; on mobile it is unusable (cropped, tiny, header crowded, the outline and exports are hidden).
- Snip-to-edit: the "What should we fix?" popover runs off the bottom of the screen when the box is drawn low on the page, so the submit button can't be reached. Quick-fix chips only fill the text box; they should submit (with an undo).
- The selection label shows raw ids ("II. Related Work (blk_sec_2)"). Show only the human section name.
- No undo/redo, no before/after diff for an AI edit, no version history, no way to edit text directly.
- "Select Region" toggles snip mode on/off without clear state; first-time users don't know what to do.

**Payments**
- The fake Razorpay modal has a pre-filled UPI handle and no order summary/receipt. When Razorpay is configured, use real Razorpay Checkout. Always show: what you're buying, price incl. GST, what unlocks, refund policy link, and a receipt page/email after payment.
- Upsells (₹199, ₹99, ₹100/page, viva) are scattered across many cards with competing gold buttons. Design one clear "Unlock" moment with a bundle option.

## 4. Design direction

- **Calm canvas, one accent.** Neutral greys, generous whitespace, a single brand accent used only for primary actions and focus. Use real elevation (subtle borders + soft shadows), not glow.
- **Type scale**: 12/14/16/20/24/32/48/64 with 1.5 body line-height. Body text ≥ 16px on mobile. Numbers in tabular figures.
- **8-pt spacing grid**, 12–16px radius on cards, 10px on inputs and buttons. Consistent 44×44px minimum touch targets.
- **Motion with purpose**: 150–250 ms ease-out for UI, spring for drawers/sheets, shared-element transitions between dashboard cards and the studio. Respect `prefers-reduced-motion`. Drop Lenis smooth-scroll on app pages (keep on marketing only if it doesn't hurt scrolling on low-end Android).
- **Skeletons, not spinners**, for every async view. Optimistic UI where safe.
- **Iconography**: one icon set (lucide is fine) at one stroke width.
- Build a small design-token layer (CSS variables for color, radius, shadow, spacing, motion) and a component kit (Button, IconButton, Input, Textarea, Dropzone, Select, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, Progress, Stepper, Badge, Card, EmptyState, Skeleton, Kbd). shadcn/ui + Radix primitives are a good base; restyle them to our tokens.

## 5. Page-by-page

**Landing (`/`)** — one job: show the transformation and get people to start.
- Hero: plain-language headline ("Turn your project into a publication-ready research paper"), one subline, primary CTA "Create your paper — free preview", secondary "See a sample paper".
- An interactive before → after: repo/files on the left, the actual compiled PDF on the right (real PDF thumbnail, not HTML imitating one).
- How it works in 4 steps, with short looping videos or animated screenshots of the real product.
- Template gallery with real PDF thumbnails and a filter; clicking opens a full-page preview.
- Feature sections for Studio edit, Originality check, Viva prep — each with a real UI clip.
- Pricing summary consistent with `/pricing`, FAQ (plagiarism, ownership of the paper, refunds, data privacy, which universities accept it), testimonials/sample papers when we have them, institution CTA, full footer (About, Pricing, Contact, Privacy, Terms, Refunds).

**Auth (`/auth`)** — Google + email magic link, nothing pre-filled. After the link is sent, show a "check your inbox" state with resend + change email. Collect name/role/institution on a short onboarding step *after* first login, not before.

**Dashboard (`/dashboard`)** — only the signed-in user's projects. Card per paper with PDF thumbnail, template, status, pages, last edited, quick actions (Open studio, Download, Viva, Duplicate, Delete with confirm). Search, sort, empty state with a strong "Create your first paper". Show what's paid/unlocked per project, and a usage/receipts tab.

**Wizard (`/new`)** — a focused full-screen flow with a progress stepper, autosave of every field to the project (resume later), smart defaults, inline validation, and a summary sidebar on desktop / summary sheet on mobile. Step 3 lets users reorder/rename/add/remove sections and figure slots before generating. Step 4 is the generation progress experience described above.

**Studio (`/workspace/[id]`)** — the heart of the product.
- Desktop: left outline (click to jump, shows which sections were AI-edited), centre PDF with fit-to-width default + zoom, right panel with tabs (Edit · Originality · Pages · Export · Viva).
- Edit flow: press `E` or the Edit tool → drag a box → anchored popover (always inside the viewport) showing the detected section name, quick actions (Make clearer, More technical, Shorter, Fix grammar, Add citation) that submit immediately, a free-text box, then a **before/after diff** with Accept / Try again / Undo. Keep a version history with restore.
- Also allow selecting a section from the outline and editing without drawing.
- Mobile: PDF full-width with pinch-zoom, bottom toolbar (Outline · Edit · Export · More), edit by tapping a section.
- Keyboard: `⌘K` command palette (jump to section, export, run originality check, recompile), `E` edit, `⌘Z/⇧⌘Z`, `+/-` zoom.

**Viva (`/viva/[id]`)** — study mode: cheat-sheet, question list with filters (category, difficulty, team member), flashcard mode, mock viva with a timer, typed or **voice answers** (browser speech-to-text), score + feedback + improved answer, progress over time. Team tier: per-member assignment and a shareable team link.

**Pricing (`/pricing`)** — one clear table, bundles, team split calculator, GST note, refund policy, FAQ. Prices must match the backend (`ITEM_PRICES_INR` in `backend/main.py`: base_paper 199, extra_page 100, ai_diagram 49, plagiarism_shield 99, viva_solo 300, viva_team 499).

**Institution (`/institution`)** — credibility first: what a department gets, admin view mock-up, data/privacy stance, inquiry form with success state and expected response time.

**Global** — 404/500 pages, offline state, toast system, error messages that say what to do next (the backend now returns readable `detail` messages — show them).

## 6. Must-do functional fixes

1. **Auth**: on app load read `supabase.auth.getSession()` and subscribe to `onAuthStateChange`; sync the profile with `api.syncProfile({ id: user.id, email, full_name, role, institution_name })`; protect `/dashboard`, `/new`, `/workspace/*`, `/viva/*`; add sign out. Remove every hard-coded demo identity.
2. **Dashboard** must call `api.listProjects(profile.id)` (backend returns the user's projects + the public demo).
3. Pass the real `user_id` in the wizard and payments.
4. Handle 402 responses (feature locked) by opening the unlock flow.
5. Don't break the API contract in `src/lib/api.ts`; if you need a new endpoint, list it in `HANDOVER.md` for the backend.

## 7. Quality bar (acceptance criteria)

- Lighthouse on mobile (Moto G profile): Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 for `/`, `/pricing`, `/auth`.
- LCP < 2.5 s on 4G, CLS < 0.05, INP < 200 ms. Lazy-load pdf.js and heavy motion; use `next/image` and `next/font`.
- WCAG 2.2 AA: contrast, focus rings, full keyboard support, labelled inputs, ARIA for dialogs/popovers, screen-reader text for the PDF editor.
- Works at 360px, 768px, 1024px, 1440px and 1920px widths; no horizontal scrolling anywhere except inside the PDF viewer.
- Light mode is the default; light and dark mode are both complete.
- Copy reviewed for plain English; every number and claim is true.
- Empty, loading, error and success states exist for every screen.

## 8. How to work

1. Start with the design tokens + component kit, and a `/styleguide` page showing every component in both themes.
2. Rebuild in this order: Studio → Wizard → Dashboard → Auth → Landing → Pricing → Viva → Institution.
3. After each page, take screenshots at 360px and 1440px in both themes, check them against this brief, and fix before moving on.
4. Keep commits small and named by page/feature.
