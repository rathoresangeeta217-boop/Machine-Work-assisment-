import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { SavedAssessmentRecord } from './src/utils/applicationValidation.ts';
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
  type StoredAdminCredential,
} from './server/adminAuth.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.srk-runtime-data');
const ASSESSMENTS_FILE = path.resolve(DATA_DIR, 'assessments.json');
const ADMIN_CREDENTIAL_FILE = path.resolve(DATA_DIR, 'admin.json');

const SESSION_SECRET = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

function assertInsideDataDir(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep) && resolved !== DATA_DIR) {
    throw new Error('Invalid file path outside data directory.');
  }
  return resolved;
}

function ensureDataDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readAssessments(): SavedAssessmentRecord[] {
  ensureDataDir();
  const safePath = assertInsideDataDir(ASSESSMENTS_FILE);
  if (!fs.existsSync(safePath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(safePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedAssessmentRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAssessments(records: SavedAssessmentRecord[]): void {
  ensureDataDir();
  const safePath = assertInsideDataDir(ASSESSMENTS_FILE);
  fs.writeFileSync(safePath, JSON.stringify(records, null, 2), 'utf8');
}

function readStoredAdmin(): StoredAdminCredential | null {
  ensureDataDir();
  const safePath = assertInsideDataDir(ADMIN_CREDENTIAL_FILE);
  if (!fs.existsSync(safePath)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      fs.readFileSync(safePath, 'utf8')
    ) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        email: parsed.email,
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: String(parsed.createdAt ?? ''),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAdmin(cred: StoredAdminCredential): void {
  ensureDataDir();
  const safePath = assertInsideDataDir(ADMIN_CREDENTIAL_FILE);
  fs.writeFileSync(safePath, JSON.stringify(cred, null, 2), 'utf8');
}

function hasEnvAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()
  );
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') {
    return '';
  }
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : '';
}

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  const verified = verifySessionToken(token, SESSION_SECRET);
  if (!verified) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.adminEmail = verified.email;
  next();
}

function formatCreatedAtLabel(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/assessments', (req: Request, res: Response) => {
    const generatedId = `app_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const result = validateAndNormalizeAssessmentBody(
      req.body,
      generatedId,
      formatCreatedAtLabel()
    );

    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }

    const existing = readAssessments();
    const deduped = [
      result.record,
      ...existing.filter((item) => item.id !== result.record.id),
    ];
    writeAssessments(deduped);
    res.status(201).json({ record: result.record });
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envConfigured = hasEnvAdminConfigured();
    const stored = readStoredAdmin();
    const configured = envConfigured || Boolean(stored);
    const token = extractBearerToken(req);
    const verified = token ? verifySessionToken(token, SESSION_SECRET) : null;

    res.json({
      configured,
      envConfigured,
      authenticated: Boolean(verified),
      adminEmail: verified?.email ?? null,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (hasEnvAdminConfigured() || readStoredAdmin()) {
      res.status(409).json({
        error: 'Admin account is already configured. Please sign in.',
      });
      return;
    }

    const parsed = validateAdminSetupInput(req.body?.email, req.body?.password);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const { salt, hash } = hashPassword(parsed.password);
    writeStoredAdmin({
      email: parsed.email,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });

    const token = signSessionToken(parsed.email, SESSION_SECRET);
    res.status(201).json({ token, email: parsed.email });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const parsed = validateAdminLoginInput(req.body?.email, req.body?.password);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    if (hasEnvAdminConfigured()) {
      const envEmail = process.env.ADMIN_EMAIL!.trim().toLowerCase();
      const envPassword = process.env.ADMIN_PASSWORD!;
      const emailOk = timingSafeEqualString(parsed.email, envEmail);
      const passOk = timingSafeEqualString(parsed.password, envPassword);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }
      const token = signSessionToken(envEmail, SESSION_SECRET);
      res.json({ token, email: envEmail });
      return;
    }

    const stored = readStoredAdmin();
    if (!stored) {
      res.status(400).json({
        error: 'Admin account is not set up yet. Complete first-run setup.',
      });
      return;
    }

    const emailOk = timingSafeEqualString(parsed.email, stored.email.toLowerCase());
    const passOk = verifyPassword(parsed.password, stored.salt, stored.hash);
    if (!emailOk || !passOk) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = signSessionToken(stored.email, SESSION_SECRET);
    res.json({ token, email: stored.email });
  });

  app.get(
    '/api/admin/assessments',
    requireAdminAuth,
    (_req: AuthenticatedRequest, res: Response) => {
      const assessments = readAssessments();
      res.json({ assessments });
    }
  );

  app.patch(
    '/api/admin/assessments/:id',
    requireAdminAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const recordId = req.params.id;
      if (!isValidRecordId(recordId)) {
        res.status(400).json({ error: 'Invalid assessment ID.' });
        return;
      }

      const nextStatus = req.body?.status;
      if (!isValidStatus(nextStatus)) {
        res.status(400).json({ error: 'Invalid status value.' });
        return;
      }

      const records = readAssessments();
      const index = records.findIndex((item) => item.id === recordId);
      if (index === -1) {
        res.status(404).json({ error: 'Assessment record not found.' });
        return;
      }

      const updated: SavedAssessmentRecord = {
        ...records[index],
        status: nextStatus,
      };
      records[index] = updated;
      writeAssessments(records);
      res.json({ record: updated });
    }
  );

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void createApp();
