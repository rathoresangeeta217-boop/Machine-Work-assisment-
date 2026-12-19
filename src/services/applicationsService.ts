import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { ApplicationStatus } from '../formConfig/skillsFormData';
import { db } from '../firebase';
import {
  buildAssessmentDocumentData,
  type SavedAssessmentRecord,
  type SkillsAssessmentInput,
} from '../utils/applicationValidation';

export interface AdminStatusResponse {
  configured: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  adminEmail: string | null;
}

export async function submitMachineryAssessment(
  input: SkillsAssessmentInput
): Promise<SavedAssessmentRecord> {
  const payload = buildAssessmentDocumentData(input, 'public_applicant');

  const response = await fetch('/api/assessments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as {
    record?: SavedAssessmentRecord;
    error?: string;
  };

  if (!response.ok || !data.record) {
    throw new Error(
      data.error ?? 'Could not save your assessment. Please try again.'
    );
  }

  const savedRecord = data.record;

  // Mirror to Firestore best-effort without blocking candidate confirmation
  void setDoc(doc(db, 'applications', savedRecord.id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }).catch(() => undefined);

  return savedRecord;
}

export async function fetchAdminStatus(
  token?: string | null
): Promise<AdminStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch('/api/admin/status', { headers });
  const data = (await response.json()) as AdminStatusResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error ?? 'Could not check admin status.');
  }
  return data;
}

export async function setupAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const response = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await response.json()) as {
    token?: string;
    email?: string;
    error?: string;
  };
  if (!response.ok || !data.token || !data.email) {
    throw new Error(data.error ?? 'Admin setup failed.');
  }
  return { token: data.token, email: data.email };
}

export async function loginAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await response.json()) as {
    token?: string;
    email?: string;
    error?: string;
  };
  if (!response.ok || !data.token || !data.email) {
    throw new Error(data.error ?? 'Invalid admin email or password.');
  }
  return { token: data.token, email: data.email };
}

export async function fetchAdminAssessments(
  token: string
): Promise<SavedAssessmentRecord[]> {
  const response = await fetch('/api/admin/assessments', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await response.json()) as {
    assessments?: SavedAssessmentRecord[];
    error?: string;
  };
  if (!response.ok) {
    const err = new Error(data.error ?? 'Failed to load assessments.');
    (err as Error & { status?: number }).status = response.status;
    throw err;
  }
  return data.assessments ?? [];
}

export async function updateAdminAssessmentStatus(
  token: string,
  recordId: string,
  status: ApplicationStatus
): Promise<SavedAssessmentRecord> {
  const response = await fetch(`/api/admin/assessments/${recordId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = (await response.json()) as {
    record?: SavedAssessmentRecord;
    error?: string;
  };
  if (!response.ok || !data.record) {
    throw new Error(data.error ?? 'Failed to update status.');
  }
  return data.record;
}
