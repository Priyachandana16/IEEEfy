# IEEEfy — Editorial AI Research Publishing SaaS

**"From Raw Code to Published Paper."**

IEEEfy is a multi-page research publishing platform for engineering students, PhD scholars, professors, and university departments (HODs / Principals). It combines a Next.js 15 App Router frontend (*Editorial Obsidian & Academic Ivory*) with a Python FastAPI document & AI microservice powered by OpenAI `gpt-4o-mini`, Tectonic / ReportLab PDF compilation, Pandoc / `python-docx` export, Supabase Auth/PostgreSQL, and Razorpay UPI monetization.

## Project Structure

- `frontend/` — Next.js 15 + TypeScript + Tailwind CSS + Framer Motion + Lenis + PDF.js canvas Snipping-Tool studio
  - `/` — Cinematic landing page & interactive Repo-to-IEEE PDF showcase
  - `/auth` — Split-screen academic onboarding (Google OAuth / Magic Link + role selector)
  - `/dashboard` — Scholar command center
  - `/new` — 4-Step Paper Creation Wizard (Ingestion, 10 Templates, Script & Media Slotter, Live Synthesis)
  - `/workspace/[projectId]` — 3-pane Visual Snipping-Tool Studio + Antigravity Plagiarism Shield
  - `/viva/[projectId]` — AI Viva & Review Prep Studio (30 questions, cheat-sheet, graded Mock Viva)
  - `/pricing` — Transparent INR pay-as-you-go & team-of-4 cost splitter
  - `/institution` — HOD / University compliance & bulk seat portal
- `backend/` — FastAPI microservice (`main.py`, `ai_engine.py`, `compiler.py`, `repo_parser.py`, `templates_catalog.py`, `db.py`)
- `supabase/schema.sql` — PostgreSQL + RLS schema

## Running Locally

### 1. Backend (FastAPI on port 8000)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend (Next.js on port 3000)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

