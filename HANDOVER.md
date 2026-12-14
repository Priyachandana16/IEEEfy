# IEEEfy — Backend API & Architecture Handover

## Running Locally
- **Backend (FastAPI):** `cd backend && python -u -m uvicorn main:app --host 127.0.0.1 --port 8000`
- **Frontend (Next.js 15):** `cd frontend && npm run dev` (or `npm run start -- -p 3000`)

## Backend API Endpoints (`http://localhost:8000`)
- `GET /health` — Server status (`openai_configured`, `razorpay_configured`)
- `GET /api/templates` — Returns all 10 publication templates
- `GET /api/templates/{template_id}/sample.pdf` — Returns a compiled 1-page sample PDF for any template
- `POST /api/auth/sync` — Upserts user profile (`id`, `email`, `full_name`, `role`, `institution_name`)
- `GET /api/projects?user_id=...` — Lists user's projects + the public sample (`demo-ieee-transformer`)
- `GET /api/projects/{project_id}` — Returns full project details + `visual_edits` history
- `DELETE /api/projects/{project_id}` — Deletes a user project
- `POST /api/projects/{project_id}/duplicate` — Duplicates a project into the user's account
- `PATCH /api/projects/{project_id}/content` — Direct block editing + PDF recompile + history snapshot
- `POST /api/wizard/ingest` — Multipart form ingestion (`title`, `authors`, `template_id`, `target_pages`, `github_url`, `description`, `key_points_json`, `user_id`, `base_pdf`, `repo_zip`)
- `POST /api/projects/{project_id}/slots/{slot_id}/upload` — Upload user figure image
- `POST /api/projects/{project_id}/slots/generate-ai` — Generate 300-DPI Matplotlib technical diagram via `gpt-4o-mini`
- `GET /api/projects/{project_id}/media/{filename}` — Serve uploaded/generated figure image
- `POST /api/projects/{project_id}/synthesize` — Synthesize sections & compile PDF/DOCX/LaTeX
- `POST /api/projects/{project_id}/recompile` — Recompile outputs
- `POST /api/projects/{project_id}/visual-patch` — Surgical AI rewrite for selected bounding box (`page_number`, `bounding_box`, `user_prompt`, `block_id`)
- `POST /api/projects/{project_id}/plagiarism-shield` — Multi-pass originality & human-cadence rewrite
- `GET /api/projects/{project_id}/export/{fmt}` — Download `pdf`, `docx`, or `tex` (402 if unpaid for docx/tex)
- `POST /api/projects/{project_id}/viva/generate` — Generate 30 panel questions + cheat-sheet (`tier`: `solo` | `team`)
- `POST /api/projects/{project_id}/viva/grade` — Real-time Viva answer grading (1–10)
- `POST /api/payments/create-order` & `POST /api/payments/verify` — Razorpay INR order & verification (`ITEM_PRICES_INR`: `base_paper: 199`, `extra_page: 100`, `ai_diagram: 49`, `plagiarism_shield: 99`, `viva_solo: 300`, `viva_team: 499`)
- `GET /api/transactions?user_id=...` — Payment receipts & order history
- `POST /api/institution/inquire` — Institutional inquiry logging
