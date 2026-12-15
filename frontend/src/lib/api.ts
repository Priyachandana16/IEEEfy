export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export class PaymentRequiredError extends Error {
  status = 402;
  constructor(message: string) {
    super(message);
    this.name = 'PaymentRequiredError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: 'no-store',
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      detail = err.detail || err.message || detail;
    } catch {
      // ignore json parse failure
    }
    if (res.status === 402) {
      throw new PaymentRequiredError(detail);
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  health: () =>
    request<{ status: string; openai_configured: boolean; razorpay_configured: boolean }>('/health'),

  syncProfile: (payload: {
    id?: string;
    email: string;
    full_name?: string;
    role?: string;
    institution_name?: string;
  }) =>
    request<{ profile: import('./types').UserProfile }>('/api/auth/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  listProjects: (userId?: string) =>
    request<{ projects: import('./types').Project[] }>(
      `/api/projects${userId ? `?user_id=${encodeURIComponent(userId)}` : ''}`
    ),

  getProject: (projectId: string) =>
    request<{ project: import('./types').Project; visual_edits: import('./types').VisualEdit[] }>(
      `/api/projects/${projectId}`
    ),

  deleteProject: (projectId: string) =>
    request<{ deleted: boolean; project_id: string }>(`/api/projects/${projectId}`, {
      method: 'DELETE',
    }),

  duplicateProject: (projectId: string, userId?: string) =>
    request<{ project: import('./types').Project }>(`/api/projects/${projectId}/duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    }),

  updateBlockContent: (
    projectId: string,
    payload: { block_id: string; heading?: string; content: string; change_summary?: string }
  ) =>
    request<{ project: import('./types').Project; visual_edits: import('./types').VisualEdit[] }>(
      `/api/projects/${projectId}/content`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  wizardIngest: (formData: FormData) =>
    request<{ project: import('./types').Project }>('/api/wizard/ingest', {
      method: 'POST',
      body: formData,
    }),

  uploadSlotImage: (projectId: string, slotId: string, file: File, caption?: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (caption) fd.append('caption', caption);
    return request<{ project: import('./types').Project; slot_id: string }>(
      `/api/projects/${projectId}/slots/${slotId}/upload`,
      { method: 'POST', body: fd }
    );
  },

  generateSlotAiDiagram: (projectId: string, slotId: string, customSpec?: string) =>
    request<{ project: import('./types').Project }>(`/api/projects/${projectId}/slots/generate-ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot_id: slotId, custom_spec: customSpec }),
    }),

  synthesizeProject: (
    projectId: string,
    payload: { outline_override?: unknown; template_id?: string; target_pages?: number }
  ) =>
    request<{ project: import('./types').Project; scores: { similarity_score: number; ai_score: number } }>(
      `/api/projects/${projectId}/synthesize`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  recompileProject: (projectId: string) =>
    request<{ project: import('./types').Project }>(`/api/projects/${projectId}/recompile`, {
      method: 'POST',
    }),

  visualPatch: (
    projectId: string,
    payload: {
      page_number: number;
      bounding_box: { x: number; y: number; width: number; height: number };
      user_prompt: string;
      block_id?: string;
    }
  ) =>
    request<{
      project: import('./types').Project;
      edit: {
        block_id: string;
        change_summary: string;
        previous_block?: string;
        updated_block?: string;
      };
      visual_edits: import('./types').VisualEdit[];
    }>(`/api/projects/${projectId}/visual-patch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  runPlagiarismShield: (projectId: string) =>
    request<{
      project: import('./types').Project;
      metrics: { similarity_score: number; ai_score: number; burstiness: number; cliches_found: string[] };
      notes: string;
    }>(`/api/projects/${projectId}/plagiarism-shield`, {
      method: 'POST',
    }),

  generateViva: (projectId: string, tier: 'solo' | 'team') =>
    request<{ project: import('./types').Project; viva_data: import('./types').VivaData }>(
      `/api/projects/${projectId}/viva/generate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      }
    ),

  gradeVivaAnswer: (
    projectId: string,
    payload: { question: string; ideal_answer: string; student_answer: string }
  ) =>
    request<{
      grade: {
        score: number;
        verdict: string;
        strengths: string;
        missing_points: string;
        polished_response: string;
        next_follow_up?: string;
      };
    }>(`/api/projects/${projectId}/viva/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: {
    project_id?: string;
    user_id?: string;
    item_type: 'base_paper' | 'extra_page' | 'ai_diagram' | 'plagiarism_shield' | 'viva_solo' | 'viva_team';
    quantity?: number;
  }) =>
    request<{
      order_id: string;
      amount_inr: number;
      amount_paise: number;
      currency: string;
      key_id: string;
      mode: 'sandbox' | 'razorpay_live';
    }>('/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  verifyPayment: (payload: {
    project_id?: string;
    order_id: string;
    payment_id: string;
    signature: string;
    item_type: string;
    quantity?: number;
  }) =>
    request<{ verified: boolean; project?: import('./types').Project; transaction?: import('./types').TransactionRecord }>(
      '/api/payments/verify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  listTransactions: (userId?: string) =>
    request<{ transactions: import('./types').TransactionRecord[] }>(
      `/api/transactions${userId ? `?user_id=${encodeURIComponent(userId)}` : ''}`
    ),

  submitInstitutionInquiry: (payload: {
    institution_name: string;
    contact_name: string;
    role: string;
    email: string;
    department?: string;
    seat_count: number;
    notes?: string;
  }) =>
    request<{ inquiry: unknown }>('/api/institution/inquire', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  sendContact: (payload: {
    name: string;
    email: string;
    message: string;
    user_id?: string;
  }) =>
    request<{ received: boolean; id: string }>('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  pdfUrl: (projectId: string, cacheBust?: string | number) =>
    `${API_BASE}/api/projects/${projectId}/export/pdf${cacheBust ? `?v=${cacheBust}` : ''}`,

  templateSamplePdfUrl: (templateId: string) =>
    `${API_BASE}/api/templates/${encodeURIComponent(templateId)}/sample.pdf`,

  exportUrl: (projectId: string, fmt: 'pdf' | 'docx' | 'tex') =>
    `${API_BASE}/api/projects/${projectId}/export/${fmt}`,

  mediaUrl: (projectId: string, filename: string) =>
    `${API_BASE}/api/projects/${projectId}/media/${encodeURIComponent(filename)}`,
};
