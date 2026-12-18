import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import { ADMIN_FILE, atomicWriteJson } from './datastore.js';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };
const KEYLEN = 64;
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const COOKIE_NAME = 'yp_admin_session';

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 24) {
    throw new Error('SESSION_SECRET must be set and at least 24 characters long.');
  }
  return secret;
}

export function hashPassword(password, saltHex = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), KEYLEN, SCRYPT_PARAMS);
  return { saltHex, hashHex: derived.toString('hex') };
}

export function verifyPassword(password, saltHex, expectedHashHex) {
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), KEYLEN, SCRYPT_PARAMS);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function ensureAdminInitialized() {
  if (fsSync.existsSync(ADMIN_FILE)) return;
  const email = (process.env.ADMIN_EMAIL || 'yashvardhan7749@gmail.com').trim().toLowerCase();
  const initialPassword = process.env.ADMIN_PASSWORD;
  if (!initialPassword) {
    console.warn('[auth] ADMIN_FILE missing and ADMIN_PASSWORD env not set; admin web login disabled until configured.');
    return;
  }
  const { saltHex, hashHex } = hashPassword(initialPassword);
  await atomicWriteJson(ADMIN_FILE, {
    email,
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString(),
  });
  console.log(`[auth] Initialized admin user record for ${email}`);
}

export async function readAdminRecord() {
  if (!fsSync.existsSync(ADMIN_FILE)) return null;
  const raw = await fs.readFile(ADMIN_FILE, 'utf8');
  return JSON.parse(raw);
}

export async function updateAdminCredentials(email, newPassword) {
  const { saltHex, hashHex } = hashPassword(newPassword);
  await atomicWriteJson(ADMIN_FILE, {
    email: email.trim().toLowerCase(),
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString(),
  });
}

export function signAdminToken(email) {
  const payload = {
    sub: email,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || payload.role !== 'admin' || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function verifyLlmApiKey(candidate) {
  const configured = process.env.PORTFOLIO_LLM_API_KEY;
  if (!configured || configured.length < 20 || !candidate) return false;
  const hashA = crypto.createHash('sha256').update(String(candidate)).digest();
  const hashB = crypto.createHash('sha256').update(String(configured)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function setSessionCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(TOKEN_TTL_MS / 1000)}`,
    isProd ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isProd ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function resolveRequestActor(req) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const apiKeyHeader = req.headers['x-api-key'] ? String(req.headers['x-api-key']).trim() : null;

  if (bearer && verifyLlmApiKey(bearer)) {
    return { authenticated: true, actor: 'llm-api-key', email: null };
  }
  if (apiKeyHeader && verifyLlmApiKey(apiKeyHeader)) {
    return { authenticated: true, actor: 'llm-api-key', email: null };
  }

  const token = bearer || parseCookie(req.headers.cookie, COOKIE_NAME);
  const adminPayload = verifyAdminToken(token);
  if (adminPayload) {
    return { authenticated: true, actor: `admin-ui (${adminPayload.sub})`, email: adminPayload.sub };
  }

  return { authenticated: false, actor: null, email: null };
}

export function requireWriteAuth(req, res, next) {
  const resolved = resolveRequestActor(req);
  if (!resolved.authenticated) {
    return res.status(401).json({
      error: 'Unauthorized. Provide Authorization: Bearer <PORTFOLIO_LLM_API_KEY> or sign in as admin.',
    });
  }
  req.actor = resolved.actor;
  req.adminEmail = resolved.email;
  next();
}

export function createSlidingRateLimiter({ windowMs, maxRequests, message }) {
  const hits = new Map();
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, arr] of hits.entries()) {
      const kept = arr.filter((t) => t > cutoff);
      if (kept.length === 0) hits.delete(ip);
      else hits.set(ip, kept);
    }
  }, Math.max(windowMs, 60_000)).unref();

  return (req, res, next) => {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.ip) || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = (hits.get(ip) || []).filter((t) => t > cutoff);
    if (prev.length >= maxRequests) {
      return res.status(429).json({ error: message || 'Too many requests, please try again later.' });
    }
    prev.push(now);
    hits.set(ip, prev);
    next();
  };
}
