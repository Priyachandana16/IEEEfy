-- IEEEfy Supabase PostgreSQL Schema
-- Mirrors the columns used by backend/db.py. Safe to re-run.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Profiles ────────────────────────────────────────────────────────────────
-- id equals auth.users.id for Supabase-authenticated users. Not a hard FK so the
-- backend's local/demo fallback profiles can still be stored.
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE,
  role TEXT CHECK (role IN ('student', 'phd', 'professor', 'hod')) DEFAULT 'student',
  institution_name TEXT,
  credits_balance INT DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Research projects ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT,
  title TEXT NOT NULL,
  authors TEXT,
  template_id TEXT NOT NULL,
  target_pages INT DEFAULT 6,
  github_url TEXT,
  base_paper_text TEXT,
  repo_summary JSONB DEFAULT '{}'::jsonb,
  description TEXT,
  key_points JSONB DEFAULT '[]'::jsonb,
  outline_script JSONB DEFAULT '{}'::jsonb,
  paper_content JSONB DEFAULT '{}'::jsonb,
  media_slots JSONB DEFAULT '[]'::jsonb,
  latex_source TEXT,
  source_map JSONB DEFAULT '[]'::jsonb,
  compiled_pdf_path TEXT,
  compiled_docx_path TEXT,
  compiled_zip_path TEXT,
  page_count INT DEFAULT 1,
  similarity_score FLOAT DEFAULT 14.2,
  ai_score FLOAT DEFAULT 18.6,
  is_paid BOOLEAN DEFAULT FALSE,
  plagiarism_shield_unlocked BOOLEAN DEFAULT FALSE,
  viva_unlocked BOOLEAN DEFAULT FALSE,
  viva_tier TEXT,
  viva_data JSONB,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS projects_user_id_idx ON public.projects (user_id, updated_at DESC);

-- ─── Visual Snipping-Tool edit history ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.visual_edits (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
  page_number INT,
  bounding_box JSONB DEFAULT '{}'::jsonb,
  block_id TEXT,
  user_prompt TEXT,
  previous_block TEXT,
  updated_block TEXT,
  change_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS visual_edits_project_idx ON public.visual_edits (project_id, created_at DESC);

-- ─── Transactions (Razorpay, unused for now) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT,
  project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  amount_inr INT,
  item_type TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS transactions_order_idx ON public.transactions (razorpay_order_id);
CREATE INDEX IF NOT EXISTS transactions_project_idx ON public.transactions (project_id);

-- ─── Institution inquiries ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.institution_inquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  institution_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  role TEXT NOT NULL,
  email TEXT NOT NULL,
  department TEXT,
  seat_count INT DEFAULT 50,
  notes TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Auto-create a profile when someone signs up via Supabase Auth ───────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- If the backend already created a profile for this email (the current
  -- frontend syncs before the magic link is opened), keep that profile and its id.
  INSERT INTO public.profiles (id, email, full_name, role, institution_name)
  VALUES (
    NEW.id::text,
    lower(NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', ''), 'student'),
    NEW.raw_user_meta_data->>'institution_name'
  )
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Row Level Security ──────────────────────────────────────────────────────
-- The backend uses the service-role key (bypasses RLS). These policies only
-- govern direct access from the browser with the anon key.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visual_edits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can manage own projects" ON public.projects;
DROP POLICY IF EXISTS "Users can manage own visual edits" ON public.visual_edits;
DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING ((select auth.uid())::text = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING ((select auth.uid())::text = id);
CREATE POLICY "Users can manage own projects" ON public.projects
  FOR ALL USING ((select auth.uid())::text = user_id);
CREATE POLICY "Users can manage own visual edits" ON public.visual_edits
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = visual_edits.project_id AND p.user_id = (select auth.uid())::text
  ));
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT USING ((select auth.uid())::text = user_id);
-- institution_inquiries: no browser policies; written only by the backend.

-- ─── Contact messages (from /contact) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
-- No browser policies: written only by the backend with the service key.
