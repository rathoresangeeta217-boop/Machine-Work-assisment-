import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAssessmentDocumentData,
  normalizeMobileNumber,
  summarizeMatrixSkills,
  validateSkillsAssessment,
  type SkillsAssessmentInput,
} from './applicationValidation';
import { ALL_MACHINES } from '../formConfig/skillsFormData';

function createEmptyInput(): SkillsAssessmentInput {
  return {
    candidateName: 'Suresh Verma',
    mobileNumber: '+91 9876543210',
    currentCompany: 'ModuCraft Interiors',
    totalExperience: '6',
    matrix: {},
    cncSystems: ['Homag', 'WoodWOP'],
    otherCncSoftware: '',
    canReadDrawings: 'Yes',
    hasSupervisedTeam: 'No',
    teamSizeAndRole: '',
    managedMaintenance: ['Preventive maintenance schedules'],
    otherMachines: '',
    strongestThreeMachines: 'Edge Bander - Felder',
    declarationConfirmed: true,
  };
}

test('normalizeMobileNumber strips +91 and separators cleanly', () => {
  assert.equal(normalizeMobileNumber('+91 98765 43210'), '9876543210');
  assert.equal(normalizeMobileNumber('09876543210'), '9876543210');
});

test('summarizeMatrixSkills partitions ticked machines by section and puts blank rows in notKnownMachines', () => {
  const summary = summarizeMatrixSkills({
    'Panel Saw - Felder': ['Operate', 'Maintain'],
    'MIG Welding Machine': ['Operate'],
    'Spray Painting Equipment': ['Operate', 'Repair'],
  });

  assert.equal(summary.woodworkingSkills.length, 1);
  assert.equal(summary.woodworkingSkills[0], 'Panel Saw - Felder: Operate, Maintain');
  assert.equal(summary.metalworkingSkills[0], 'MIG Welding Machine: Operate');
  assert.equal(summary.finishingSkills[0], 'Spray Painting Equipment: Operate, Repair');
  assert.equal(summary.totalSelectedMachines, 3);
  assert.equal(summary.totalCheckedBoxes, 5);
  assert.equal(summary.notKnownMachines.length, ALL_MACHINES.length - 3);
});

test('validateSkillsAssessment enforces required Candidate Name, Mobile Number, and Declaration', () => {
  const errors = validateSkillsAssessment({
    ...createEmptyInput(),
    candidateName: 'A',
    mobileNumber: '123',
    declarationConfirmed: false,
  });

  assert.ok(errors.candidateName);
  assert.ok(errors.mobileNumber);
  assert.ok(errors.declarationConfirmed);
});

test('buildAssessmentDocumentData produces schema-compliant Firestore payload', () => {
  const input = createEmptyInput();
  input.matrix = {
    'Edge Bander - Felder': ['Operate', 'Maintain', 'Repair'],
  };

  const docData = buildAssessmentDocumentData(input, 'public_applicant');
  assert.equal(docData.candidateName, 'Suresh Verma');
  assert.equal(docData.mobileNumber, '9876543210');
  assert.equal(docData.woodworkingSkills[0], 'Edge Bander - Felder: Operate, Maintain, Repair');
  assert.equal(docData.notKnownMachines.length, ALL_MACHINES.length - 1);
  assert.equal(docData.declarationConfirmed, true);
  assert.equal(docData.status, 'new');
});
