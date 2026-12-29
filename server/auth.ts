import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';

export const SESSION_COOKIE_NAME = 'journey_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 10;
const MIN_SETUP_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

export type MediaBucket = 'photos' | 'characters';

interface SessionPayload {
  sub: 'aswathy';
  iat: number;
  exp: number;
  nonce: string;
}

interface ClaimedPasswordRecord {
  saltHex: string;
  hashHex: string;
}

interface RateLimitEntry {
  attempts: number[];
}

// Keep runtime-only fallback secret, one-time preview claim hash, and rate-limit
// buckets on globalThis so Vite/tsx module reloads do not silently invalidate sessions.
const globalStore = globalThis as typeof globalThis & {
  __journeySessionSecret?: Buffer;
  __journeyClaimedPasscode?: ClaimedPasswordRecord;
  __journeyRateLimit?: Map<string, RateLimitEntry>;
};

function getSessionSecret(): Buffer {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured, 'utf8').digest();
  }
  if (!globalStore.__journeySessionSecret) {
    globalStore.__journeySessionSecret = crypto.randomBytes(32);
  }
  return globalStore.__journeySessionSecret;
}

function getConfiguredPassword(): string | null {
  const raw = process.env.PRIVATE_ACCESS_PASSWORD;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getRateLimitMap(): Map<string, RateLimitEntry> {
  if (!globalStore.__journeyRateLimit) {
    globalStore.__journeyRateLimit = new Map();
  }
  return globalStore.__journeyRateLimit;
}

function hashPasswordScrypt(password: string, saltHex?: string): ClaimedPasswordRecord {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {
    saltHex: salt.toString('hex'),
    hashHex: derived.toString('hex'),
  };
}

function safeEqualStringDigest(provided: string, expected: string): boolean {
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function safeEqualScrypt(provided: string, record: ClaimedPasswordRecord): boolean {
  const derived = crypto.scryptSync(provided, Buffer.from(record.saltHex, 'hex'), 64);
  const expected = Buffer.from(record.hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getAuthConfigurationState(): {
  configuredByEnv: boolean;
  configured: boolean;
  setupRequired: boolean;
} {
  const envPass = getConfiguredPassword();
  const configuredByEnv = envPass !== null;
  const claimed = Boolean(globalStore.__journeyClaimedPasscode);
  const configured = configuredByEnv || claimed;
  return {
    configuredByEnv,
    configured,
    setupRequired: !configured,
  };
}

export function verifyAccessPassword(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > MAX_PASSWORD_LENGTH) {
    return false;
  }

  // Configured environment variable always takes precedence over any preview claim hash.
  const envPass = getConfiguredPassword();
  if (envPass !== null) {
    return safeEqualStringDigest(candidate, envPass);
  }

  const claimed = globalStore.__journeyClaimedPasscode;
  if (claimed) {
    return safeEqualScrypt(candidate, claimed);
  }

  return false;
}

export function claimFirstRunPassword(candidate: string): {
  ok: boolean;
  status: number;
  error?: string;
} {
  const { configured } = getAuthConfigurationState();
  if (configured) {
    return {
      ok: false,
      status: 403,
      error: 'Private access passcode is already configured.',
    };
  }
  if (typeof candidate !== 'string') {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a passcode.',
    };
  }
  const trimmed = candidate.trim();
  if (trimmed.length < MIN_SETUP_PASSWORD_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: `Please choose a passcode with at least ${MIN_SETUP_PASSWORD_LENGTH} characters.`,
    };
  }
  if (trimmed.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: 'Passcode is too long.',
    };
  }

  // Atomic check-and-set in single-threaded JS runtime.
  if (globalStore.__journeyClaimedPasscode || getConfiguredPassword() !== null) {
    return {
      ok: false,
      status: 403,
      error: 'Private access passcode is already configured.',
    };
  }

  globalStore.__journeyClaimedPasscode = hashPasswordScrypt(trimmed);
  return { ok: true, status: 200 };
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

function signPayload(encodedPayload: string): string {
  const mac = crypto.createHmac('sha256', getSessionSecret()).update(encodedPayload, 'utf8').digest();
  return base64UrlEncode(mac);
}

export function createSessionToken(): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: 'aswathy',
    iat: nowSec,
    exp: nowSec + SESSION_MAX_AGE_SECONDS,
    nonce: base64UrlEncode(crypto.randomBytes(12)),
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  const decodedBuf = base64UrlDecode(encoded);
  if (!decodedBuf) return null;

  try {
    const parsed = JSON.parse(decodedBuf.toString('utf8')) as Partial<SessionPayload>;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      parsed.sub !== 'aswathy' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= nowSec ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function getAuthenticatedSession(req: IncomingMessage): SessionPayload | null {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function buildSessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${SESSION_MAX_AGE_SECONDS}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
}

export function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  // Do NOT emit X-Frame-Options so the preview iframe renders normally.
}

export function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>): void {
  applySecurityHeaders(res);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

function getHeaderValue(header: string | string[] | undefined): string {
  if (typeof header === 'string') return header;
  if (Array.isArray(header) && header.length > 0) return header[0];
  return '';
}

export function verifyCsrfRequest(req: IncomingMessage): boolean {
  const xRequestedWith = getHeaderValue(req.headers['x-requested-with']).toLowerCase();
  if (xRequestedWith === 'fetch' || xRequestedWith === 'xmlhttprequest') {
    return true;
  }

  const origin = getHeaderValue(req.headers.origin);
  if (!origin) return false;

  const forwardedHost = getHeaderValue(req.headers['x-forwarded-host']).split(',')[0].trim();
  const host = (forwardedHost || getHeaderValue(req.headers.host)).trim();
  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function getClientIp(req: IncomingMessage): string {
  const forwarded = getHeaderValue(req.headers['x-forwarded-for']).split(',')[0].trim();
  if (forwarded) return forwarded;
  return req.socket?.remoteAddress || 'unknown';
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const map = getRateLimitMap();
  const now = Date.now();
  const entry = map.get(ip);
  if (!entry) return { allowed: true, retryAfterSec: 0 };

  entry.attempts = entry.attempts.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (entry.attempts.length >= RATE_LIMIT_MAX_ATTEMPTS) {
    const oldest = entry.attempts[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip: string): void {
  const map = getRateLimitMap();
  const now = Date.now();
  const entry = map.get(ip) ?? { attempts: [] };
  entry.attempts = entry.attempts.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  entry.attempts.push(now);
  map.set(ip, entry);
}

export function clearFailedLogins(ip: string): void {
  getRateLimitMap().delete(ip);
}

export async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BODY_BYTES = 16 * 1024;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BODY_BYTES) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (totalBytes === 0 || totalBytes > MAX_BODY_BYTES) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

const PHOTO_FILE_PATTERN = /^aswathy-(0[1-9]|1[0-8])\.jpg$/;
const CHARACTER_FILE_PATTERN = /^(sreejith|aswathy)\.png$/;

export function resolvePrivateAsset(
  bucket: string | undefined,
  filename: string | undefined,
): { filePath: string; contentType: string } | null {
  if (bucket !== 'photos' && bucket !== 'characters') return null;
  if (typeof filename !== 'string') return null;

  const isValid =
    bucket === 'photos'
      ? PHOTO_FILE_PATTERN.test(filename)
      : CHARACTER_FILE_PATTERN.test(filename);

  if (!isValid) return null;

  const baseDir = path.resolve(process.cwd(), 'private-assets', bucket);
  const resolvedPath = path.resolve(baseDir, filename);

  // Strict trailing-separator confinement check against path traversal.
  if (!resolvedPath.startsWith(baseDir + path.sep)) {
    return null;
  }

  if (!fs.existsSync(resolvedPath)) {
    return null;
  }

  return {
    filePath: resolvedPath,
    contentType: bucket === 'photos' ? 'image/jpeg' : 'image/png',
  };
}

export function serveProtectedMedia(
  req: IncomingMessage,
  res: ServerResponse,
  bucket: string | undefined,
  filename: string | undefined,
): void {
  applySecurityHeaders(res);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  const session = getAuthenticatedSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required.' });
    return;
  }

  const asset = resolvePrivateAsset(bucket, filename);
  if (!asset) {
    sendJson(res, 404, { error: 'Asset not found.' });
    return;
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(asset.filePath);
  } catch {
    sendJson(res, 404, { error: 'Asset not found.' });
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', asset.contentType);
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'private, max-age=3600, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(asset.filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Unable to load asset.' });
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
}

export function handleSessionGet(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  const state = getAuthConfigurationState();
  const session = getAuthenticatedSession(req);
  sendJson(res, 200, {
    authenticated: Boolean(session),
    configured: state.configured,
    setupRequired: state.setupRequired,
  });
}

export async function handleSetupPost(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!verifyCsrfRequest(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }

  const body = await readJsonBody(req);
  const password = typeof body.password === 'string' ? body.password : '';
  const result = claimFirstRunPassword(password);
  if (!result.ok) {
    sendJson(res, result.status, { error: result.error || 'Setup failed.' });
    return;
  }

  const token = createSessionToken();
  res.setHeader('Set-Cookie', buildSessionCookieHeader(token));
  sendJson(res, 200, {
    authenticated: true,
    configured: true,
    setupRequired: false,
    message: 'Welcome, Aswathy! Your private journey is unlocked.',
  });
}

export async function handleLoginPost(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!verifyCsrfRequest(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }

  const state = getAuthConfigurationState();
  if (state.setupRequired) {
    sendJson(res, 409, {
      error: 'Please set your private passcode first.',
      setupRequired: true,
    });
    return;
  }

  const ip = getClientIp(req);
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    sendJson(res, 429, {
      error: 'Too many attempts. Please pause for a moment and try again.',
    });
    return;
  }

  const body = await readJsonBody(req);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!verifyAccessPassword(password)) {
    recordFailedLogin(ip);
    sendJson(res, 401, {
      error: 'That passcode did not quite match. Please try again.',
    });
    return;
  }

  clearFailedLogins(ip);
  const token = createSessionToken();
  res.setHeader('Set-Cookie', buildSessionCookieHeader(token));
  sendJson(res, 200, {
    authenticated: true,
    configured: true,
    setupRequired: false,
    message: 'Welcome, Aswathy! Opening your surprise...',
  });
}

export function handleLogoutPost(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!verifyCsrfRequest(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }

  res.setHeader('Set-Cookie', buildClearSessionCookieHeader());
  sendJson(res, 200, { authenticated: false });
}
