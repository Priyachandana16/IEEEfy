export type UserRole = 'student' | 'phd' | 'professor' | 'hod';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  institution_name?: string;
  credits_balance?: number;
  onboarding_completed?: boolean;
}

export interface PublicationTemplate {
  id: string;
  name: string;
  short_name: string;
  publisher: string;
  document_class: string;
  columns: number;
  font_style: string;
  accent: string;
  badge: string;
  description: string;
}

export interface MediaSlot {
  id: string;
  title: string;
  caption: string;
  slot_type?: string;
  after_section_index: number;
  diagram_spec?: string;
  filename: string;
  file_path?: string;
  source: 'pending' | 'user_upload' | 'ai_generated';
}

export interface PaperSection {
  block_id: string;
  heading: string;
  content: string;
  equation?: string;
}

export interface PaperContent {
  title: string;
  authors: string;
  abstract: string;
  keywords: string[];
  sections: PaperSection[];
  references: string[];
}

export interface SourceMapBox {
  block_id: string;
  label: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VisualEdit {
  id: string;
  project_id: string;
  page_number: number;
  bounding_box: { x: number; y: number; width: number; height: number };
  block_id: string;
  user_prompt: string;
  previous_block: string;
  updated_block: string;
  change_summary: string;
  created_at: string;
}

export interface VivaQuestion {
  id: number;
  category: string;
  difficulty: string;
  assigned_role: string;
  question: string;
  ideal_answer: string;
  follow_up_trap: string;
}

export interface VivaData {
  cheat_sheet: {
    elevator_pitch: string;
    core_novelty: string[];
    architecture_flow: string[];
    key_metrics_to_quote: string[];
    likely_weakness_rebuttals: string[];
  };
  questions: VivaQuestion[];
}

export interface TransactionRecord {
  id: string;
  user_id: string;
  project_id?: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  amount_inr: number;
  item_type: string;
  status: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  title: string;
  authors: string;
  template_id: string;
  target_pages: number;
  github_url?: string;
  description?: string;
  key_points: string[];
  outline_script?: {
    refined_title?: string;
    abstract_angle?: string;
    keywords?: string[];
    sections?: Array<{
      block_id: string;
      heading: string;
      purpose: string;
      target_words: number;
      key_bullets?: string[];
    }>;
    media_slots?: MediaSlot[];
  };
  paper_content?: PaperContent;
  media_slots: MediaSlot[];
  latex_source?: string;
  source_map: SourceMapBox[];
  page_count: number;
  similarity_score: number;
  ai_score: number;
  is_paid: boolean;
  plagiarism_shield_unlocked: boolean;
  viva_unlocked: boolean;
  viva_tier?: string;
  viva_data?: VivaData;
  status: string;
  created_at: string;
  updated_at: string;
}
