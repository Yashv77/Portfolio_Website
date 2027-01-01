import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import dnsSync from 'node:dns';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

// Force IPv4-first resolution so outbound calls to IP-whitelisted APIs (like Kie.ai) always use 51.79.240.87
dnsSync.setDefaultResultOrder('ipv4first');

import {
  UPLOADS_DIR,
  initDatastore,
  readPortfolioDoc,
  mutatePortfolio,
  listVersions,
  rollbackToVersion,
} from './datastore.js';
import {
  ALL_SECTIONS,
  ITEM_LIST_SECTIONS,
  validateFullPortfolio,
  validateSectionData,
  validateItemForSection,
  deepMergeItem,
} from './validator.js';
import {
  ensureAdminInitialized,
  readAdminRecord,
  verifyPassword,
  updateAdminCredentials,
  signAdminToken,
  setSessionCookie,
  clearSessionCookie,
  resolveRequestActor,
  requireWriteAuth,
  createSlidingRateLimiter,
} from './auth.js';
import { buildOpenApiSpec } from './openapi.js';
import { createMcqRouter } from './mcq.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5050);
const PUBLIC_API_URL = (process.env.PUBLIC_API_URL || 'https://api.yashv.space').replace(/\/+$/, '');
const PUBLIC_ASSET_BASE_URL = (process.env.PUBLIC_ASSET_BASE_URL || 'https://yashv.space').replace(/\/+$/, '');

const ALLOWED_ORIGINS = new Set(
  (
    process.env.ALLOWED_ORIGINS ||
    'https://yashv.space,https://www.yashv.space,https://api.yashv.space,https://yash-vardhan-portfolio-website.netlify.app,http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

const ALLOWED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
]);

function sanitizeExtension(filename = '') {
  const ext = path.extname(filename).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : null;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));

// Serve uploaded files as fallback (Nginx also serves /uploads/ zero-copy on yashv.space)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '365d',
    immutable: true,
  })
);

const loginLimiter = createSlidingRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 12,
  message: 'Too many login attempts. Please wait 15 minutes.',
});

const writeLimiter = createSlidingRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  message: 'Write rate limit exceeded. Please slow down.',
});

function badRequest(message, details = undefined) {
  const err = new Error(message);
  err.statusCode = 400;
  err.details = details;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

// ---------------------------------------------------------------------------
// 1. Health, OpenAPI & Self-Documenting LLM Guide
// ---------------------------------------------------------------------------
app.get('/api/health', async (_req, res) => {
  try {
    const doc = await readPortfolioDoc();
    res.json({
      ok: true,
      service: 'yash-portfolio-backend',
      version: doc.version,
      updatedAt: doc.updatedAt,
      uptimeSeconds: Math.round(process.uptime()),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get(['/openapi.json', '/api/openapi.json'], (_req, res) => {
  res.json(buildOpenApiSpec(PUBLIC_API_URL));
});

app.get('/api/llm-guide', async (_req, res) => {
  const candidates = [
    path.resolve(__dirname, '../LLM_PORTFOLIO_UPDATE_GUIDE.md'),
    path.resolve(__dirname, '../../docs/LLM_PORTFOLIO_UPDATE_GUIDE.md'),
  ];
  for (const p of candidates) {
    if (fsSync.existsSync(p)) {
      const md = await fs.readFile(p, 'utf8');
      res.type('text/markdown; charset=utf-8').send(md);
      return;
    }
  }
  res.status(404).json({ error: 'LLM guide document not found on server.' });
});

// ---------------------------------------------------------------------------
// 2. Admin Authentication Endpoints (/signin)
// ---------------------------------------------------------------------------
app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const admin = await readAdminRecord();
  if (!admin) {
    return res.status(503).json({ error: 'Admin account is not initialized on server.' });
  }
  const emailMatch = email.trim().toLowerCase() === admin.email.toLowerCase();
  const passMatch = verifyPassword(password, admin.saltHex, admin.hashHex);
  if (!emailMatch || !passMatch) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signAdminToken(admin.email);
  setSessionCookie(res, token);
  return res.json({ ok: true, email: admin.email, token });
});

app.get('/api/auth/me', (req, res) => {
  const resolved = resolveRequestActor(req);
  if (!resolved.authenticated) {
    return res.json({ authenticated: false });
  }
  return res.json({
    authenticated: true,
    actor: resolved.actor,
    email: resolved.email,
  });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/change-password', requireWriteAuth, async (req, res) => {
  const { currentPassword, newPassword, email } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'newPassword must be at least 8 characters.' });
  }
  const admin = await readAdminRecord();
  if (!admin) {
    return res.status(503).json({ error: 'Admin record missing.' });
  }
  if (req.actor !== 'llm-api-key') {
    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, admin.saltHex, admin.hashHex)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
  }
  const nextEmail = typeof email === 'string' && email.includes('@') ? email : admin.email;
  await updateAdminCredentials(nextEmail, newPassword);
  res.json({ ok: true, email: nextEmail.trim().toLowerCase() });
});

// ---------------------------------------------------------------------------
// 3. Portfolio Read & Version History / Rollback Endpoints
// ---------------------------------------------------------------------------
app.get('/api/portfolio', async (_req, res, next) => {
  try {
    const doc = await readPortfolioDoc();
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

app.get('/api/portfolio/versions', requireWriteAuth, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 30), 100);
    const versions = await listVersions(limit);
    const current = await readPortfolioDoc();
    res.json({
      currentVersion: current.version,
      currentUpdatedAt: current.updatedAt,
      currentSummary: current.lastSummary,
      versions,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/portfolio/rollback', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const targetVersion = req.body?.version ?? req.body?.versionId ?? null;
    const { doc, meta } = await rollbackToVersion(targetVersion, req.actor);
    res.json({
      ok: true,
      restoredVersion: meta?.restoredVersion,
      newVersion: doc.version,
      updatedAt: doc.updatedAt,
      content: doc.content,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// 4. Shared Atomic Operation Executor (Used by Single Endpoints + /batch)
// ---------------------------------------------------------------------------
function applySingleOperation(content, opObj, strict = true) {
  const { op, section } = opObj || {};
  if (!ALL_SECTIONS.includes(section)) {
    throw badRequest(`Invalid section '${section}'. Valid sections: ${ALL_SECTIONS.join(', ')}`);
  }

  if (op === 'replace_section') {
    const check = validateSectionData(section, opObj.data, {
      strict,
      allowCustomCategory: Boolean(opObj.allowCustomCategory),
    });
    if (!check.valid) throw badRequest(`Validation failed for section '${section}'.`, check.errors);
    content[section] = check.data;
    return { op, section };
  }

  if (op === 'append_unique') {
    if (section !== 'softwaresData') {
      throw badRequest(`op 'append_unique' is only supported on 'softwaresData'.`);
    }
    if (!Array.isArray(opObj.values) || opObj.values.some((v) => typeof v !== 'string')) {
      throw badRequest(`'values' must be an array of strings.`);
    }
    const existingLower = new Set(content.softwaresData.map((s) => s.toLowerCase()));
    const added = [];
    for (const v of opObj.values) {
      const trimmed = v.trim();
      if (trimmed && !existingLower.has(trimmed.toLowerCase())) {
        content.softwaresData.push(trimmed);
        existingLower.add(trimmed.toLowerCase());
        added.push(trimmed);
      }
    }
    return { op, section, added };
  }

  if (op === 'remove_values') {
    if (section !== 'softwaresData') {
      throw badRequest(`op 'remove_values' is only supported on 'softwaresData'.`);
    }
    if (!Array.isArray(opObj.values)) {
      throw badRequest(`'values' must be an array of strings.`);
    }
    const removeSet = new Set(opObj.values.map((v) => String(v).trim().toLowerCase()));
    const beforeLen = content.softwaresData.length;
    content.softwaresData = content.softwaresData.filter((s) => !removeSet.has(s.toLowerCase()));
    return { op, section, removedCount: beforeLen - content.softwaresData.length };
  }

  if (!ITEM_LIST_SECTIONS.has(section)) {
    throw badRequest(`Section '${section}' does not support item operation '${op}'. Use 'replace_section' instead.`);
  }

  const list = Array.isArray(content[section]) ? [...content[section]] : [];

  if (op === 'add_item') {
    const check = validateItemForSection(section, opObj.item, {
      strict,
      allowCustomCategory: Boolean(opObj.allowCustomCategory),
    });
    if (!check.valid) throw badRequest(`Validation failed for new item in '${section}'.`, check.errors);
    const validItem = check.item;
    const existingIdx = list.findIndex((x) => String(x.id) === validItem.id);
    const upsert = opObj.upsert !== false;

    if (existingIdx !== -1) {
      if (!upsert) {
        throw badRequest(`Item with id '${validItem.id}' already exists in '${section}'.`);
      }
      list[existingIdx] = validItem;
      content[section] = list;
      return { op: 'upsert_item', section, id: validItem.id, action: 'updated_existing' };
    }

    if (opObj.position === 'end') {
      list.push(validItem);
    } else {
      list.unshift(validItem);
    }
    content[section] = list;
    return { op, section, id: validItem.id, position: opObj.position === 'end' ? 'end' : 'start' };
  }

  if (op === 'patch_item') {
    const targetId = String(opObj.id ?? '').trim();
    if (!targetId) throw badRequest(`'id' is required for patch_item.`);
    const idx = list.findIndex((x) => String(x.id) === targetId);
    if (idx === -1) throw notFound(`Item '${targetId}' not found in '${section}'.`);
    if (!opObj.patch || typeof opObj.patch !== 'object' || Array.isArray(opObj.patch)) {
      throw badRequest(`'patch' object is required for patch_item.`);
    }

    const merged = deepMergeItem(list[idx], opObj.patch);
    const check = validateItemForSection(section, merged, {
      strict,
      allowCustomCategory: Boolean(opObj.allowCustomCategory),
    });
    if (!check.valid) throw badRequest(`Patched item '${targetId}' failed validation in '${section}'.`, check.errors);
    list[idx] = check.item;
    content[section] = list;
    return { op, section, id: targetId };
  }

  if (op === 'delete_item') {
    const targetId = String(opObj.id ?? '').trim();
    if (!targetId) throw badRequest(`'id' is required for delete_item.`);
    const idx = list.findIndex((x) => String(x.id) === targetId);
    if (idx === -1) throw notFound(`Item '${targetId}' not found in '${section}'.`);
    list.splice(idx, 1);
    content[section] = list;
    return { op, section, id: targetId };
  }

  throw badRequest(
    `Unknown operation '${op}'. Valid ops: add_item, patch_item, delete_item, replace_section, append_unique, remove_values.`
  );
}

// ---------------------------------------------------------------------------
// 5. Full Save, Batch & Granular Section CRUD Endpoints
// ---------------------------------------------------------------------------

// Used by Admin inline editor "Save to Cloud"
app.put('/api/portfolio', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const incoming = req.body?.content ?? req.body;
    const summary = req.body?.summary || 'Full portfolio save via Admin UI';
    const strict = req.actor === 'llm-api-key';

    const { doc } = await mutatePortfolio(
      () => {
        const check = validateFullPortfolio(incoming, { strict, allowCustomCategory: !strict });
        if (!check.valid) {
          throw badRequest('Portfolio validation failed.', check.errors);
        }
        return { content: check.content, summary };
      },
      { actor: req.actor, summary }
    );

    res.json({ ok: true, version: doc.version, updatedAt: doc.updatedAt, content: doc.content });
  } catch (err) {
    next(err);
  }
});

// Atomic multi-edit transaction for LLMs & "/admin Apply LLM JSON" drawer
app.post('/api/portfolio/batch', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const { operations, summary } = req.body || {};
    if (!Array.isArray(operations) || operations.length === 0) {
      throw badRequest(`'operations' must be a non-empty array.`);
    }

    const batchSummary = summary || `Batch update (${operations.length} operation${operations.length > 1 ? 's' : ''})`;
    const { doc, meta } = await mutatePortfolio(
      (draft) => {
        const results = operations.map((opObj) => applySingleOperation(draft, opObj, true));
        return { content: draft, summary: batchSummary, meta: { results } };
      },
      { actor: req.actor, summary: batchSummary }
    );

    res.json({
      ok: true,
      version: doc.version,
      updatedAt: doc.updatedAt,
      summary: doc.lastSummary,
      results: meta.results,
      content: doc.content,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/portfolio/:section', async (req, res, next) => {
  try {
    const { section } = req.params;
    if (!ALL_SECTIONS.includes(section)) {
      throw notFound(`Unknown section '${section}'. Valid sections: ${ALL_SECTIONS.join(', ')}`);
    }
    const doc = await readPortfolioDoc();
    res.json({
      section,
      version: doc.version,
      updatedAt: doc.updatedAt,
      data: doc.content[section],
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/portfolio/:section', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const { section } = req.params;
    const payload = req.body && 'data' in req.body ? req.body.data : req.body;
    const summary = req.body?.summary || `Replaced section ${section}`;

    const { doc } = await mutatePortfolio(
      (draft) => {
        applySingleOperation(draft, {
          op: 'replace_section',
          section,
          data: payload,
          allowCustomCategory: Boolean(req.body?.allowCustomCategory),
        });
        return { content: draft, summary };
      },
      { actor: req.actor, summary }
    );

    res.json({ ok: true, section, version: doc.version, data: doc.content[section] });
  } catch (err) {
    next(err);
  }
});

app.post('/api/portfolio/:section/items', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const { section } = req.params;
    const item = req.body && 'item' in req.body ? req.body.item : req.body;
    const position = req.body?.position || 'start';
    const upsert = req.body?.upsert !== false;
    const summary = req.body?.summary || `Added item to ${section}`;

    const { doc, meta } = await mutatePortfolio(
      (draft) => {
        const opRes = applySingleOperation(draft, {
          op: 'add_item',
          section,
          item,
          position,
          upsert,
          allowCustomCategory: Boolean(req.body?.allowCustomCategory),
        });
        return { content: draft, summary, meta: opRes };
      },
      { actor: req.actor, summary }
    );

    res.json({ ok: true, version: doc.version, result: meta, data: doc.content[section] });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/portfolio/:section/items/:id', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const { section, id } = req.params;
    const patch = req.body && 'patch' in req.body && typeof req.body.patch === 'object' ? req.body.patch : req.body;
    const summary = req.body?.summary || `Patched item '${id}' in ${section}`;

    const { doc, meta } = await mutatePortfolio(
      (draft) => {
        const opRes = applySingleOperation(draft, {
          op: 'patch_item',
          section,
          id,
          patch,
          allowCustomCategory: Boolean(req.body?.allowCustomCategory),
        });
        return { content: draft, summary, meta: opRes };
      },
      { actor: req.actor, summary }
    );

    const updatedItem = doc.content[section].find((x) => String(x.id) === String(id));
    res.json({ ok: true, version: doc.version, result: meta, item: updatedItem });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/portfolio/:section/items/:id', writeLimiter, requireWriteAuth, async (req, res, next) => {
  try {
    const { section, id } = req.params;
    const summary = req.body?.summary || `Deleted item '${id}' from ${section}`;

    const { doc, meta } = await mutatePortfolio(
      (draft) => {
        const opRes = applySingleOperation(draft, { op: 'delete_item', section, id });
        return { content: draft, summary, meta: opRes };
      },
      { actor: req.actor, summary }
    );

    res.json({ ok: true, version: doc.version, result: meta });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// 6. Media & Document Upload Endpoint (Multipart File OR Remote HTTPS URL)
// ---------------------------------------------------------------------------
app.post('/api/assets/upload', writeLimiter, requireWriteAuth, upload.single('file'), async (req, res, next) => {
  try {
    const rawFolder = String(req.body?.folder || req.query?.folder || '').toLowerCase();
    let buffer;
    let ext;

    if (req.file) {
      ext = sanitizeExtension(req.file.originalname);
      if (!ext) {
        throw badRequest(
          `Unsupported file type. Allowed extensions: ${Array.from(ALLOWED_EXTENSIONS).join(', ')}`
        );
      }
      buffer = req.file.buffer;
    } else if (typeof req.body?.sourceUrl === 'string' && req.body.sourceUrl.trim()) {
      let parsedUrl;
      try {
        parsedUrl = new URL(req.body.sourceUrl.trim());
      } catch {
        throw badRequest('Invalid sourceUrl.');
      }
      if (parsedUrl.protocol !== 'https:') {
        throw badRequest('sourceUrl must use https://.');
      }
      const lookup = await dns.lookup(parsedUrl.hostname, { all: true });
      if (!lookup.length || lookup.some((entry) => isPrivateIp(entry.address))) {
        throw badRequest('sourceUrl resolves to a disallowed private/local address.');
      }

      ext = sanitizeExtension(req.body.filename || parsedUrl.pathname) || '.png';
      const resp = await fetch(parsedUrl.toString(), { redirect: 'follow' });
      if (!resp.ok) {
        throw badRequest(`Failed to download sourceUrl (HTTP ${resp.status}).`);
      }
      const arrBuf = await resp.arrayBuffer();
      if (arrBuf.byteLength > 25 * 1024 * 1024) {
        throw badRequest('Remote asset exceeds 25 MB limit.');
      }
      buffer = Buffer.from(arrBuf);
    } else {
      throw badRequest(`Provide a multipart 'file' field or JSON { sourceUrl: "https://..." }.`);
    }

    const isDoc = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx'].includes(ext);
    const folder = rawFolder === 'documents' || rawFolder === 'images' ? rawFolder : isDoc ? 'documents' : 'images';

    const safeStem = String(req.body?.filename || req.file?.originalname || 'asset')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40) || 'asset';
    const finalName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safeStem}${ext}`;
    const destPath = path.join(UPLOADS_DIR, folder, finalName);

    await fs.writeFile(destPath, buffer);
    const publicUrl = `${PUBLIC_ASSET_BASE_URL}/uploads/${folder}/${finalName}`;

    res.json({
      ok: true,
      folder,
      filename: finalName,
      sizeBytes: buffer.length,
      url: publicUrl,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// 7. Hosted Mini-App Proxy Routes (Realtime MCQ Solver at /mcq-solver/)
// ---------------------------------------------------------------------------
app.use('/api/mcq', requireWriteAuth, createMcqRouter());

// ---------------------------------------------------------------------------
// Global Error Handler
// ---------------------------------------------------------------------------
app.use((err, _req, res, _next) => {
  if (err?.name === 'MulterError') {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  const status = err?.statusCode || 500;
  if (status >= 500) {
    console.error('[server error]', err);
  }
  res.status(status).json({
    error: err?.message || 'Internal server error',
    ...(err?.details ? { details: err.details } : {}),
  });
});

await initDatastore();
await ensureAdminInitialized();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[yash-portfolio-backend] Listening on 0.0.0.0:${PORT}`);
});
