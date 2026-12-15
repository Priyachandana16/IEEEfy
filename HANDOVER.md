# IEEEfy — Backend API & Architecture Handover

## Running Locally
- **Backend (FastAPI):** `cd backend && python -u -m uvicorn main:app --host 127.0.0.1 --port 8000`
- **Frontend (Next.js 15):** `cd frontend && npm run dev` (or `npm run start -- -p 3000`)

## Backend API Endpoints (`http://localhost:8000`)
- `GET /health` — Server status (`openai_configured`, `razorpay_configured`, `database`: `supabase` | `sqlite`)
- `GET /api/templates` — Returns all 10 publication templates
- `GET /api/templates/{template_id}/sample.pdf` — Returns a compiled 1-page sample PDF for any template
- `POST /api/auth/sync` — Upserts user profile (`id`, `email`, `full_name`, `role`, `institution_name`)
- `GET /api/projects?user_id=...` — Lists user's projects + the public sample (`demo-ieee-transformer`)
- `GET /api/projects/{project_id}` — Returns full project details + `visual_edits` history
- `DELETE /api/projects/{project_id}` — Deletes a user project and its stored files
- `POST /api/projects/{project_id}/duplicate` — Duplicates a project into the user's account
- `PATCH /api/projects/{project_id}/content` — Direct block editing + PDF recompile + history snapshot
- `POST /api/wizard/ingest` — Multipart form ingestion (`title`, `authors`, `template_id`, `target_pages`, `github_url`, `description`, `key_points_json`, `user_id`, `base_pdf`, `repo_zip`)
- `POST /api/projects/{project_id}/slots/{slot_id}/upload` — Upload user figure image
- `POST /api/projects/{project_id}/slots/generate-ai` — Generate 300-DPI Matplotlib technical diagram via `gpt-4o-mini`
- `GET /api/projects/{project_id}/media/{filename}` — Serve uploaded/generated figure image
- `POST /api/projects/{project_id}/synthesize` — Synthesize sections & compile PDF/DOCX/LaTeX
- `POST /api/projects/{project_id}/recompile` — Recompile outputs
- `POST /api/projects/{project_id}/visual-patch` — Surgical AI rewrite for selected bounding box (`page_number`, `bounding_box`, `user_prompt`, `block_id`)
- `POST /api/projects/{project_id}/plagiarism-shield` — Multi-pass originality & human-cadence rewrite (402 until `plagiarism_shield` is paid)
- `GET /api/projects/{project_id}/export/{fmt}` — Download `pdf`, `docx`, or `tex` (402 if unpaid for docx/tex)
- `POST /api/projects/{project_id}/viva/generate` — Generate 30 panel questions + cheat-sheet (`tier`: `solo` | `team`; 402 until viva is paid, and `team` needs the `viva_team` payment)
- `POST /api/projects/{project_id}/viva/grade` — Real-time Viva answer grading (1–10)
- `POST /api/payments/create-order` & `POST /api/payments/verify` — Razorpay INR order & verification (`ITEM_PRICES_INR`: `base_paper: 199`, `extra_page: 100`, `ai_diagram: 49`, `plagiarism_shield: 99`, `viva_solo: 300`, `viva_team: 499`)
- `GET /api/transactions?user_id=...` — Payment receipts & order history
- `POST /api/institution/inquire` — Institutional inquiry logging
- `POST /api/contact` — Contact-form message (`name`, `email`, `message`, optional `user_id`) → `{received, id}`

Errors: every failure returns JSON `{"detail": "..."}` (including unexpected 500s) — show `detail` to the user. `402` means "feature locked — open the unlock/payment flow".

## Configuration
- `backend/.env` — `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Razorpay keys optional; without them payments run in sandbox with `order_sim_` ids).
- `frontend/.env.local` — `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Both files are git-ignored — never commit keys.

## Database (Supabase project `ieeefy`, Mumbai)
- Schema: `supabase/schema.sql` (applied). Tables: profiles, projects, visual_edits, transactions, institution_inquiries, contact_messages.
- The backend uses Supabase when `SUPABASE_SERVICE_ROLE_KEY` is set, otherwise local SQLite (`backend/ieeefy.db`). Implementation: `backend/supabase_db.py`, selected in `backend/db.py`.
- Generated PDFs/DOCX/figures live on local disk (`backend/storage/`) — move to Supabase Storage before deploying.

## Backend behaviour worth knowing
- Paper generation follows the user's section order from the wizard exactly and renumbers headings by position (I., II., … for IEEE; 1., 2., … otherwise). Placeholder names like "Section 8" are given a real title by the AI.
- The AI is told never to invent numbers, hardware, versions or results. Where a value is needed it writes a marked placeholder such as `[measured latency, ms]` for the student to fill in.
- Each section is expanded to its share of the page target (~3,800 words for 6 pages, ~30–40 s).

## Open items (not frontend)
- Paste the Supabase secret key into `backend/.env` (data is still in SQLite until then).
- Enable Google in Supabase → Authentication → Providers (Google sign-in currently returns "provider is not enabled").
- Backend has no login check: anyone who can reach the API can read/edit any project by id. Needs Supabase JWT verification before going public.
- Plagiarism/AI scores are capped in code (9.2% / 11.4%) after the originality pass, and similarity is a fixed 4.2% without a base paper — decide how to present them honestly.
- The free preview exposes the full paper (watermarked) while marketing says "Page 1 preview" — decide what the free tier includes.
- Contact messages and institution inquiries are only stored; nobody is emailed. Add a notification.
- The AI-figure payment (₹49) is not enforced on the server.
