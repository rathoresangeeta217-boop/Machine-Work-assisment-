import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  hashPassword,
  isValidRecordId,
  isValidStatus,
  signSessionToken,
  timingSafeEqualString,
  validateAdminLoginInput,
  validateAdminSetupInput,
  validateAndNormalizeAssessmentBody,
  verifyPassword,
  verifySessionToken,
} from './adminAuth.ts';

test('hashPassword and verifyPassword validate matching and mismatching passwords', () => {
  const { salt, hash } = hashPassword('workshopPass#1');
  assert.equal(verifyPassword('workshopPass#1', salt, hash), true);
  assert.equal(verifyPassword('wrongPass', salt, hash), false);
});

test('signSessionToken and verifySessionToken round-trip valid tokens and reject tampered or expired ones', () => {
  const secret = crypto.randomBytes(32);
  const token = signSessionToken('Admin@Example.com', secret, 60_000);
  const decoded = verifySessionToken(token, secret);
  assert.ok(decoded);
  assert.equal(decoded.email, 'admin@example.com');

  assert.equal(verifySessionToken(`${token}x`, secret), null);

  const expired = signSessionToken('admin@example.com', secret, -1000);
  assert.equal(verifySessionToken(expired, secret), null);
});

test('timingSafeEqualString compares equal and unequal strings accurately', () => {
  assert.equal(timingSafeEqualString('secret123', 'secret123'), true);
  assert.equal(timingSafeEqualString('secret123', 'secret124'), false);
});

test('validateAdminSetupInput and validateAdminLoginInput enforce email and password constraints', () => {
  assert.ok('error' in validateAdminSetupInput('invalid-email', '123456'));
  assert.ok('error' in validateAdminSetupInput('owner@example.com', '123'));
  assert.deepEqual(validateAdminSetupInput('Owner@Example.com', 'strongPass1'), {
    email: 'owner@example.com',
    password: 'strongPass1',
  });
  assert.ok('error' in validateAdminLoginInput('owner@example.com', ''));
});

test('isValidStatus and isValidRecordId restrict inputs to allowed formats', () => {
  assert.equal(isValidStatus('shortlisted'), true);
  assert.equal(isValidStatus('admin_override'), false);
  assert.equal(isValidRecordId('app_1734567890_ab12cd'), true);
  assert.equal(isValidRecordId('../etc/passwd'), false);
});

test('validateAndNormalizeAssessmentBody sanitizes and validates assessment payloads', () => {
  const valid = validateAndNormalizeAssessmentBody(
    {
      candidateName: '  Ramesh Kumar ',
      mobileNumber: '+91 9876543210',
      currentCompany: 'Studio Craft',
      totalExperience: '7 years',
      woodworkingSkills: ['Panel Saw - Felder: Operate'],
      metalworkingSkills: [],
      finishingSkills: [],
      notKnownMachines: ['Paint Plant'],
      cncSystems: ['Homag', 'UnknownOption'],
      canReadDrawings: 'Yes',
      hasSupervisedTeam: 'No',
      managedMaintenance: ['Preventive maintenance schedules'],
      declarationConfirmed: true,
    },
    'app_1734567890_a1b2c3',
    '19 Dec 2026, 10:00 am'
  );

  assert.ok('record' in valid);
  assert.equal(valid.record.candidateName, 'Ramesh Kumar');
  assert.equal(valid.record.mobileNumber, '9876543210');
  assert.deepEqual(valid.record.cncSystems, ['Homag']);
  assert.equal(valid.record.status, 'new');

  const invalid = validateAndNormalizeAssessmentBody(
    {
      candidateName: 'A',
      mobileNumber: '123',
      declarationConfirmed: false,
    },
    'app_1734567890_a1b2c3',
    '19 Dec 2026'
  );
  assert.ok('error' in invalid);
});
