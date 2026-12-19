import crypto from 'node:crypto';
import {
  ALL_MACHINES,
  CNC_SOFTWARE_OPTIONS,
  MAINTENANCE_MANAGEMENT_OPTIONS,
  type ApplicationStatus,
} from '../src/formConfig/skillsFormData.ts';
import type { SavedAssessmentRecord } from '../src/utils/applicationValidation.ts';

const VALID_STATUSES: ReadonlyArray<ApplicationStatus> = [
  'new',
  'shortlisted',
  'trial_scheduled',
  'hired',
  'archived',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_ID_REGEX = /^app_[0-9]+_[a-z0-9]+$/;

export interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

export interface SessionTokenPayload {
  email: string;
  exp: number;
}

export function hashPassword(password: string, existingSalt?: string): {
  salt: string;
  hash: string;
} {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHashHex: string
): boolean {
  try {
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (actual.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function signSessionToken(
  email: string,
  secret: Buffer,
  ttlMs = 8 * 60 * 60 * 1000
): string {
  const payload: SessionTokenPayload = {
    email: email.trim().toLowerCase(),
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(
  token: string,
  secret: Buffer
): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, signature] = parts;
  if (!encoded || !signature) {
    return null;
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SessionTokenPayload>;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { email: parsed.email, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function validateAdminSetupInput(
  emailRaw: unknown,
  passwordRaw: unknown
): { email: string; password: string } | { error: string } {
  const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';

  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    return { error: 'Please enter a valid admin email address.' };
  }
  if (password.length < 6 || password.length > 128) {
    return { error: 'Password must be between 6 and 128 characters.' };
  }
  return { email, password };
}

export function validateAdminLoginInput(
  emailRaw: unknown,
  passwordRaw: unknown
): { email: string; password: string } | { error: string } {
  const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';

  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!password || password.length > 128) {
    return { error: 'Please enter your password.' };
  }
  return { email, password };
}

export function isValidStatus(value: unknown): value is ApplicationStatus {
  return (
    typeof value === 'string' &&
    (VALID_STATUSES as ReadonlyArray<string>).includes(value)
  );
}

export function isValidRecordId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_ID_REGEX.test(value) && value.length <= 64;
}

function sanitizeStringList(
  value: unknown,
  maxItems: number,
  maxLen: number
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function validateAndNormalizeAssessmentBody(
  body: unknown,
  generatedId: string,
  createdAtLabel: string
): { record: SavedAssessmentRecord } | { error: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid request body.' };
  }
  const data = body as Record<string, unknown>;

  const candidateName =
    typeof data.candidateName === 'string' ? data.candidateName.trim().slice(0, 80) : '';
  if (candidateName.length < 2) {
    return { error: 'Candidate name must be between 2 and 80 characters.' };
  }

  const rawMobile =
    typeof data.mobileNumber === 'string' ? data.mobileNumber.replace(/\D/g, '') : '';
  const normalizedMobile =
    rawMobile.length === 12 && rawMobile.startsWith('91')
      ? rawMobile.slice(2)
      : rawMobile.length === 11 && rawMobile.startsWith('0')
        ? rawMobile.slice(1)
        : rawMobile;

  if (!/^[0-9]{10,15}$/.test(normalizedMobile)) {
    return { error: 'Please enter a valid 10-digit mobile number.' };
  }

  if (data.declarationConfirmed !== true) {
    return { error: 'Candidate declaration must be confirmed.' };
  }

  const canReadDrawings =
    data.canReadDrawings === 'Yes' || data.canReadDrawings === 'No'
      ? data.canReadDrawings
      : '';
  const hasSupervisedTeam =
    data.hasSupervisedTeam === 'Yes' || data.hasSupervisedTeam === 'No'
      ? data.hasSupervisedTeam
      : '';

  const cncSystems = sanitizeStringList(data.cncSystems, 5, 60).filter((item) =>
    CNC_SOFTWARE_OPTIONS.includes(item)
  );
  const managedMaintenance = sanitizeStringList(
    data.managedMaintenance,
    2,
    80
  ).filter((item) => MAINTENANCE_MANAGEMENT_OPTIONS.includes(item));

  const idToUse = isValidRecordId(data.id) ? data.id : generatedId;

  const record: SavedAssessmentRecord = {
    id: idToUse,
    candidateName,
    mobileNumber: normalizedMobile.slice(0, 15),
    currentCompany:
      typeof data.currentCompany === 'string'
        ? data.currentCompany.trim().slice(0, 100)
        : '',
    totalExperience:
      typeof data.totalExperience === 'string'
        ? data.totalExperience.trim().slice(0, 30)
        : '',
    woodworkingSkills: sanitizeStringList(data.woodworkingSkills, 20, 140),
    metalworkingSkills: sanitizeStringList(data.metalworkingSkills, 10, 140),
    finishingSkills: sanitizeStringList(data.finishingSkills, 4, 140),
    notKnownMachines: sanitizeStringList(
      data.notKnownMachines,
      ALL_MACHINES.length,
      100
    ),
    cncSystems,
    otherCncSoftware:
      typeof data.otherCncSoftware === 'string'
        ? data.otherCncSoftware.trim().slice(0, 100)
        : '',
    canReadDrawings,
    hasSupervisedTeam,
    teamSizeAndRole:
      typeof data.teamSizeAndRole === 'string'
        ? data.teamSizeAndRole.trim().slice(0, 120)
        : '',
    managedMaintenance,
    otherMachines:
      typeof data.otherMachines === 'string'
        ? data.otherMachines.trim().slice(0, 500)
        : '',
    strongestThreeMachines:
      typeof data.strongestThreeMachines === 'string'
        ? data.strongestThreeMachines.trim().slice(0, 800)
        : '',
    declarationConfirmed: true,
    status: 'new',
    applicantUid:
      typeof data.applicantUid === 'string' &&
      /^[a-zA-Z0-9_-]+$/.test(data.applicantUid)
        ? data.applicantUid.slice(0, 128)
        : 'public_applicant',
    createdAtLabel,
  };

  return { record };
}
