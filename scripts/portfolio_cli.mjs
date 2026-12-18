#!/usr/bin/env node
/**
 * Zero-dependency CLI for reading & updating Yash Vardhan's live portfolio
 * via the VPS REST API (https://api.yashv.space).
 *
 * Usage:
 *   node scripts/portfolio_cli.mjs health
 *   node scripts/portfolio_cli.mjs get [section]
 *   node scripts/portfolio_cli.mjs apply <batch-or-op.json>
 *   node scripts/portfolio_cli.mjs add <section> <item.json> [--position start|end]
 *   node scripts/portfolio_cli.mjs patch <section> <id> <patch.json>
 *   node scripts/portfolio_cli.mjs delete <section> <id>
 *   node scripts/portfolio_cli.mjs upload <local-file-or-https-url> [--folder images|documents]
 *   node scripts/portfolio_cli.mjs versions
 *   node scripts/portfolio_cli.mjs rollback [version]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// Minimal .env loader (no external package needed)
function loadLocalEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

const API_URL = (process.env.PORTFOLIO_API_URL || process.env.VITE_API_BASE_URL || 'https://api.yashv.space').replace(/\/+$/, '');
const API_KEY = process.env.PORTFOLIO_LLM_API_KEY || '';

function requireApiKey() {
  if (!API_KEY) {
    console.error('Error: PORTFOLIO_LLM_API_KEY is not set in .env or environment variables.');
    process.exit(1);
  }
}

async function apiRequest(endpoint, { method = 'GET', body = undefined, headers = {}, isForm = false } = {}) {
  const finalHeaders = { ...headers };
  if (API_KEY) {
    finalHeaders.Authorization = `Bearer ${API_KEY}`;
  }
  let payload = body;
  if (body !== undefined && !isForm) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: finalHeaders,
    body: payload,
  });

  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }

  if (!res.ok) {
    console.error(`HTTP ${res.status} Error from ${method} ${API_URL}${endpoint}:`);
    console.error(typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2));
    process.exit(1);
  }
  return parsed;
}

function readJsonInput(fileArg) {
  if (!fileArg) {
    console.error('Error: Missing JSON file argument.');
    process.exit(1);
  }
  const raw = fileArg === '-'
    ? fs.readFileSync(0, 'utf8')
    : fs.readFileSync(path.resolve(process.cwd(), fileArg), 'utf8');
  return JSON.parse(raw);
}

function parseFlag(args, flagName, defaultVal = undefined) {
  const idx = args.indexOf(flagName);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return defaultVal;
}

const [, , cmd, ...args] = process.argv;

async function main() {
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(`Portfolio CLI (Target: ${API_URL})
Commands:
  health                                         Check live backend status & version
  get [section]                                  Fetch all 9 sections or a specific section
  apply <batch.json | ->                         Apply an atomic /api/portfolio/batch JSON file
  add <section> <item.json> [--position start]   Add/upsert an item to a section
  patch <section> <id> <patch.json>              Deep-merge patch fields onto an item
  delete <section> <id>                          Delete an item by ID
  upload <path-or-https-url> [--folder images]   Upload local image/PDF or remote URL to VPS
  versions                                       List recent automatic snapshots
  rollback [version]                             Undo last change or restore specific snapshot`);
    return;
  }

  if (cmd === 'health') {
    const out = await apiRequest('/api/health');
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'get') {
    const section = args[0];
    const out = await apiRequest(section ? `/api/portfolio/${encodeURIComponent(section)}` : '/api/portfolio');
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'apply') {
    requireApiKey();
    const payload = readJsonInput(args[0]);
    // Support either { operations: [...] } or a single operation object { op, section, ... }
    const batchBody = Array.isArray(payload.operations)
      ? payload
      : payload.op
        ? { summary: payload.summary || `${payload.op} on ${payload.section}`, operations: [payload] }
        : null;
    if (!batchBody) {
      console.error('Error: JSON file must contain { "operations": [ ... ] } or a single { "op": "...", "section": "..." } object.');
      process.exit(1);
    }
    const out = await apiRequest('/api/portfolio/batch', { method: 'POST', body: batchBody });
    console.log(JSON.stringify({ ok: out.ok, version: out.version, summary: out.summary, results: out.results }, null, 2));
    return;
  }

  if (cmd === 'add') {
    requireApiKey();
    const [section, fileArg] = args;
    const position = parseFlag(args, '--position', 'start');
    const item = readJsonInput(fileArg);
    const out = await apiRequest(`/api/portfolio/${encodeURIComponent(section)}/items`, {
      method: 'POST',
      body: { item, position, summary: `CLI: Added item to ${section}` },
    });
    console.log(JSON.stringify({ ok: out.ok, version: out.version, result: out.result }, null, 2));
    return;
  }

  if (cmd === 'patch') {
    requireApiKey();
    const [section, id, fileArg] = args;
    const patch = readJsonInput(fileArg);
    const out = await apiRequest(`/api/portfolio/${encodeURIComponent(section)}/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { patch, summary: `CLI: Patched '${id}' in ${section}` },
    });
    console.log(JSON.stringify({ ok: out.ok, version: out.version, result: out.result, item: out.item }, null, 2));
    return;
  }

  if (cmd === 'delete') {
    requireApiKey();
    const [section, id] = args;
    const out = await apiRequest(`/api/portfolio/${encodeURIComponent(section)}/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'upload') {
    requireApiKey();
    const target = args[0];
    const folder = parseFlag(args, '--folder', '');
    if (!target) {
      console.error('Error: Provide a local file path or https:// URL to upload.');
      process.exit(1);
    }

    if (target.startsWith('https://')) {
      const out = await apiRequest('/api/assets/upload', {
        method: 'POST',
        body: { sourceUrl: target, ...(folder ? { folder } : {}) },
      });
      console.log(JSON.stringify(out, null, 2));
      return;
    }

    const fullPath = path.resolve(process.cwd(), target);
    if (!fs.existsSync(fullPath)) {
      console.error(`Error: Local file not found: ${fullPath}`);
      process.exit(1);
    }
    const buf = fs.readFileSync(fullPath);
    const form = new FormData();
    form.append('file', new Blob([buf]), path.basename(fullPath));
    if (folder) form.append('folder', folder);

    const out = await apiRequest('/api/assets/upload', {
      method: 'POST',
      body: form,
      isForm: true,
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'versions') {
    requireApiKey();
    const out = await apiRequest('/api/portfolio/versions');
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'rollback') {
    requireApiKey();
    const version = args[0] !== undefined ? Number(args[0]) : undefined;
    const out = await apiRequest('/api/portfolio/rollback', {
      method: 'POST',
      body: version !== undefined ? { version } : {},
    });
    console.log(JSON.stringify({ ok: out.ok, restoredVersion: out.restoredVersion, newVersion: out.newVersion }, null, 2));
    return;
  }

  console.error(`Unknown command '${cmd}'. Run with --help for usage.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
