import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { ApplicationStatus } from '../formConfig/skillsFormData';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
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
  backendAvailable: boolean;
}

function generateApplicationId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `app_${Date.now()}_${randomSuffix}`;
}

function formatCreatedAtLabel(ts: unknown = null): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function safeReadJson<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function submitMachineryAssessment(
  input: SkillsAssessmentInput
): Promise<SavedAssessmentRecord> {
  const applicationId = generateApplicationId();
  const payload = buildAssessmentDocumentData(input, 'public_applicant');
  const path = `applications/${applicationId}`;

  let firestoreSucceeded = false;
  let serverSucceeded = false;
  let serverRecord: SavedAssessmentRecord | null = null;

  try {
    await setDoc(doc(db, 'applications', applicationId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    firestoreSucceeded = true;
  } catch (err) {
    console.error('Firestore assessment write failed:', err);
  }

  try {
    const response = await fetch('/api/assessments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, id: applicationId }),
    });
    const data = await safeReadJson<{
      record?: SavedAssessmentRecord;
      error?: string;
    }>(response);
    if (response.ok && data?.record) {
      serverSucceeded = true;
      serverRecord = data.record;
    } else if (!firestoreSucceeded && data?.error) {
      throw new Error(data.error);
    }
  } catch (err) {
    if (!firestoreSucceeded) {
      throw err instanceof Error
        ? err
        : new Error('Could not save your assessment. Please try again.');
    }
  }

  if (!firestoreSucceeded && !serverSucceeded) {
    throw new Error(
      'Could not save your assessment right now. Please check your connection and try again.'
    );
  }

  if (serverRecord) {
    return serverRecord;
  }

  return {
    id: applicationId,
    ...payload,
    createdAtLabel: formatCreatedAtLabel(null),
  };
}

export async function fetchAdminStatus(
  token?: string | null
): Promise<AdminStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const response = await fetch('/api/admin/status', { headers });
    const data = await safeReadJson<Omit<AdminStatusResponse, 'backendAvailable'> & { error?: string }>(
      response
    );
    if (!response.ok || !data) {
      return {
        configured: false,
        envConfigured: false,
        authenticated: false,
        adminEmail: null,
        backendAvailable: false,
      };
    }
    return {
      ...data,
      backendAvailable: true,
    };
  } catch {
    return {
      configured: false,
      envConfigured: false,
      authenticated: false,
      adminEmail: null,
      backendAvailable: false,
    };
  }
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
  const data = await safeReadJson<{
    token?: string;
    email?: string;
    error?: string;
  }>(response);
  if (!response.ok || !data?.token || !data?.email) {
    throw new Error(data?.error ?? 'Admin setup is unavailable on this host.');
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
  const data = await safeReadJson<{
    token?: string;
    email?: string;
    error?: string;
  }>(response);
  if (!response.ok || !data?.token || !data?.email) {
    throw new Error(data?.error ?? 'Invalid admin email or password.');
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
  const data = await safeReadJson<{
    assessments?: SavedAssessmentRecord[];
    error?: string;
  }>(response);
  if (!response.ok || !data) {
    const err = new Error(data?.error ?? 'Failed to load assessments.');
    (err as Error & { status?: number }).status = response.status;
    throw err;
  }
  return data.assessments ?? [];
}

export async function updateAdminAssessmentStatus(
  token: string,
  recordId: string,
  status: ApplicationStatus
): Promise<SavedAssessmentRecord | null> {
  const response = await fetch(`/api/admin/assessments/${recordId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = await safeReadJson<{
    record?: SavedAssessmentRecord;
    error?: string;
  }>(response);
  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error(data?.error ?? 'Failed to update status.');
  }
  return data?.record ?? null;
}

export async function fetchFirestoreAssessmentsForAdmin(
  user: User | null
): Promise<SavedAssessmentRecord[]> {
  if (!user || !user.emailVerified) {
    return [];
  }
  if (user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    throw new Error(
      `Signed in as ${user.email}, which is not authorized for Firestore admin access.`
    );
  }

  const path = 'applications';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        candidateName: String(data.candidateName ?? ''),
        mobileNumber: String(data.mobileNumber ?? ''),
        currentCompany: String(data.currentCompany ?? ''),
        totalExperience: String(data.totalExperience ?? ''),
        woodworkingSkills: Array.isArray(data.woodworkingSkills)
          ? data.woodworkingSkills.map(String)
          : [],
        metalworkingSkills: Array.isArray(data.metalworkingSkills)
          ? data.metalworkingSkills.map(String)
          : [],
        finishingSkills: Array.isArray(data.finishingSkills)
          ? data.finishingSkills.map(String)
          : [],
        notKnownMachines: Array.isArray(data.notKnownMachines)
          ? data.notKnownMachines.map(String)
          : [],
        cncSystems: Array.isArray(data.cncSystems) ? data.cncSystems.map(String) : [],
        otherCncSoftware: String(data.otherCncSoftware ?? ''),
        canReadDrawings:
          data.canReadDrawings === 'Yes' || data.canReadDrawings === 'No'
            ? data.canReadDrawings
            : '',
        hasSupervisedTeam:
          data.hasSupervisedTeam === 'Yes' || data.hasSupervisedTeam === 'No'
            ? data.hasSupervisedTeam
            : '',
        teamSizeAndRole: String(data.teamSizeAndRole ?? ''),
        managedMaintenance: Array.isArray(data.managedMaintenance)
          ? data.managedMaintenance.map(String)
          : [],
        otherMachines: String(data.otherMachines ?? ''),
        strongestThreeMachines: String(data.strongestThreeMachines ?? ''),
        declarationConfirmed: Boolean(data.declarationConfirmed),
        status: (data.status as ApplicationStatus) ?? 'new',
        applicantUid: String(data.applicantUid ?? 'public_applicant'),
        createdAtLabel: formatCreatedAtLabel(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFirestoreAssessmentStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
