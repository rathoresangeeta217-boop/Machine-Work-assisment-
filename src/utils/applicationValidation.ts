import {
  ALL_MACHINES,
  CAPABILITY_COLUMNS,
  CNC_SOFTWARE_OPTIONS,
  FINISHING_MACHINES,
  MAINTENANCE_MANAGEMENT_OPTIONS,
  METALWORKING_MACHINES,
  WOODWORKING_MACHINES,
  type ApplicationStatus,
  type CapabilityColumn,
} from '../formConfig/skillsFormData';

export type MachineMatrixState = Record<string, CapabilityColumn[]>;

export interface SkillsAssessmentInput {
  candidateName: string;
  mobileNumber: string;
  currentCompany: string;
  totalExperience: string;
  matrix: MachineMatrixState;
  cncSystems: string[];
  otherCncSoftware: string;
  canReadDrawings: '' | 'Yes' | 'No';
  hasSupervisedTeam: '' | 'Yes' | 'No';
  teamSizeAndRole: string;
  managedMaintenance: string[];
  otherMachines: string;
  strongestThreeMachines: string;
  declarationConfirmed: boolean;
}

export interface SkillsValidationErrors {
  candidateName?: string;
  mobileNumber?: string;
  declarationConfirmed?: string;
}

export interface SavedAssessmentRecord {
  id: string;
  candidateName: string;
  mobileNumber: string;
  currentCompany: string;
  totalExperience: string;
  woodworkingSkills: string[];
  metalworkingSkills: string[];
  finishingSkills: string[];
  notKnownMachines: string[];
  cncSystems: string[];
  otherCncSoftware: string;
  canReadDrawings: '' | 'Yes' | 'No';
  hasSupervisedTeam: '' | 'Yes' | 'No';
  teamSizeAndRole: string;
  managedMaintenance: string[];
  otherMachines: string;
  strongestThreeMachines: string;
  declarationConfirmed: boolean;
  status: ApplicationStatus;
  applicantUid: string;
  createdAtLabel: string;
}

export function normalizeMobileNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function summarizeMatrixSkills(matrix: MachineMatrixState): {
  woodworkingSkills: string[];
  metalworkingSkills: string[];
  finishingSkills: string[];
  notKnownMachines: string[];
  totalSelectedMachines: number;
  totalCheckedBoxes: number;
} {
  const woodworkingSkills: string[] = [];
  const metalworkingSkills: string[] = [];
  const finishingSkills: string[] = [];
  const notKnownMachines: string[] = [];
  let totalCheckedBoxes = 0;

  const formatEntry = (machineName: string, caps: CapabilityColumn[]) => {
    const ordered = CAPABILITY_COLUMNS.filter((c) => caps.includes(c));
    return `${machineName}: ${ordered.join(', ')}`.slice(0, 140);
  };

  for (const name of WOODWORKING_MACHINES) {
    const caps = matrix[name] ?? [];
    if (caps.length > 0) {
      woodworkingSkills.push(formatEntry(name, caps));
      totalCheckedBoxes += caps.length;
    } else {
      notKnownMachines.push(name.slice(0, 100));
    }
  }

  for (const name of METALWORKING_MACHINES) {
    const caps = matrix[name] ?? [];
    if (caps.length > 0) {
      metalworkingSkills.push(formatEntry(name, caps));
      totalCheckedBoxes += caps.length;
    } else {
      notKnownMachines.push(name.slice(0, 100));
    }
  }

  for (const name of FINISHING_MACHINES) {
    const caps = matrix[name] ?? [];
    if (caps.length > 0) {
      finishingSkills.push(formatEntry(name, caps));
      totalCheckedBoxes += caps.length;
    } else {
      notKnownMachines.push(name.slice(0, 100));
    }
  }

  return {
    woodworkingSkills,
    metalworkingSkills,
    finishingSkills,
    notKnownMachines,
    totalSelectedMachines:
      woodworkingSkills.length + metalworkingSkills.length + finishingSkills.length,
    totalCheckedBoxes,
  };
}

export function validateSkillsAssessment(
  input: SkillsAssessmentInput
): SkillsValidationErrors {
  const errors: SkillsValidationErrors = {};

  const trimmedName = input.candidateName.trim();
  if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.candidateName = 'Please enter candidate name (2 to 80 characters).';
  }

  const normalizedPhone = normalizeMobileNumber(input.mobileNumber);
  if (!/^[0-9]{10,15}$/.test(normalizedPhone)) {
    errors.mobileNumber = 'Please enter a valid 10-digit mobile number.';
  }

  if (!input.declarationConfirmed) {
    errors.declarationConfirmed =
      'Please tick the candidate declaration before submitting.';
  }

  return errors;
}

export function buildAssessmentDocumentData(
  input: SkillsAssessmentInput,
  applicantUid: string
): Omit<SavedAssessmentRecord, 'id' | 'createdAtLabel'> {
  const summary = summarizeMatrixSkills(input.matrix);

  const safeCnc = input.cncSystems
    .filter((item) => CNC_SOFTWARE_OPTIONS.includes(item))
    .slice(0, 5);

  const safeMaintenance = input.managedMaintenance
    .filter((item) => MAINTENANCE_MANAGEMENT_OPTIONS.includes(item))
    .slice(0, 2);

  return {
    candidateName: input.candidateName.trim().slice(0, 80),
    mobileNumber: normalizeMobileNumber(input.mobileNumber).slice(0, 15),
    currentCompany: input.currentCompany.trim().slice(0, 100),
    totalExperience: input.totalExperience.trim().slice(0, 30),
    woodworkingSkills: summary.woodworkingSkills.slice(0, 20),
    metalworkingSkills: summary.metalworkingSkills.slice(0, 10),
    finishingSkills: summary.finishingSkills.slice(0, 4),
    notKnownMachines: summary.notKnownMachines.slice(0, ALL_MACHINES.length),
    cncSystems: safeCnc,
    otherCncSoftware: input.otherCncSoftware.trim().slice(0, 100),
    canReadDrawings: input.canReadDrawings,
    hasSupervisedTeam: input.hasSupervisedTeam,
    teamSizeAndRole: input.teamSizeAndRole.trim().slice(0, 120),
    managedMaintenance: safeMaintenance,
    otherMachines: input.otherMachines.trim().slice(0, 500),
    strongestThreeMachines: input.strongestThreeMachines.trim().slice(0, 800),
    declarationConfirmed: true,
    status: 'new',
    applicantUid: /^[a-zA-Z0-9_\-]+$/.test(applicantUid)
      ? applicantUid.slice(0, 128)
      : 'public_applicant',
  };
}

const LOCAL_RECEIPTS_KEY = 'srk_machinery_assessments_v2';

export function saveLocalAssessment(record: SavedAssessmentRecord): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const existing = loadLocalAssessments();
    const updated = [
      record,
      ...existing.filter((item) => item.id !== record.id),
    ].slice(0, 20);
    window.localStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors cleanly
  }
}

export function loadLocalAssessments(): SavedAssessmentRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
