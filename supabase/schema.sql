-- IEEEfy Supabase PostgreSQL Schema
-- Execute this in the Supabase SQL Editor

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users & Roles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  role TEXT CHECK (role IN ('student', 'phd', 'professor', 'hod')) DEFAULT 'student',
  institution_name TEXT,
  credits_balance INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Research Projects
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  template_id TEXT NOT NULL,
  target_pages INT DEFAULT 6,
  github_url TEXT,
  base_paper_url TEXT,
  description TEXT,
  key_points JSONB DEFAULT '[]'::jsonb,
  outline_script JSONB,
  media_slots JSONB DEFAULT '[]'::jsonb,
  latex_source TEXT,
  source_map JSONB DEFAULT '[]'::jsonb,
  compiled_pdf_url TEXT,
  compiled_docx_url TEXT,
  similarity_score FLOAT,
  ai_score FLOAT,
  is_paid BOOLEAN DEFAULT FALSE,
  plagiarism_shield_unlocked BOOLEAN DEFAULT FALSE,
  viva_unlocked BOOLEAN DEFAULT FALSE,
  viva_tier TEXT,
  viva_data JSONB,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Visual Snipping-Tool Edits History
CREATE TABLE IF NOT EXISTS visual_edits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  page_number INT,
  bounding_box JSONB, -- {x, y, width, height}
  user_prompt TEXT,
  previous_block TEXT,
  updated_block TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions (Razorpay)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  amount_inr INT,
  item_type TEXT, -- 'base_paper', 'extra_page', 'plagiarism_shield', 'viva_solo', 'viva_team', 'ai_diagram'
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Institutional Seats / Department Inquiries
CREATE TABLE IF NOT EXISTS institution_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

-- Row Level Security Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE visual_edits ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can manage own projects" ON projects FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own visual edits" ON visual_edits FOR ALL USING (
  EXISTS (SELECT 1 FROM projects WHERE projects.id = visual_edits.project_id AND projects.user_id = auth.uid())
);
CREATE POLICY "Users can view own transactions" ON transactions FOR SELECT USING (auth.uid() = user_id);

