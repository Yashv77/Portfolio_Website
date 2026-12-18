import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.resolve(__dirname, '../seed/portfolio.seed.json');

export const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../data');
export const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');
export const VERSIONS_DIR = path.join(DATA_DIR, 'versions');
export const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const MAX_VERSIONS = Number(process.env.MAX_VERSIONS || 100);

// Simple async mutex to serialize writes cleanly
let writeChain = Promise.resolve();
function withWriteLock(fn) {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => {});
  return next;
}

export async function atomicWriteJson(filePath, obj) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
  await fs.writeFile(tmpPath, JSON.stringify(obj, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

export async function initDatastore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(VERSIONS_DIR, { recursive: true });
  await fs.mkdir(path.join(UPLOADS_DIR, 'images'), { recursive: true });
  await fs.mkdir(path.join(UPLOADS_DIR, 'documents'), { recursive: true });

  if (!fsSync.existsSync(PORTFOLIO_FILE)) {
    const seedRaw = await fs.readFile(SEED_PATH, 'utf8');
    const seedContent = JSON.parse(seedRaw);
    const initialDoc = {
      version: 1,
      updatedAt: new Date().toISOString(),
      lastSummary: 'Initial seed migration from Supabase',
      lastActor: 'system-seed',
      content: seedContent,
    };
    await atomicWriteJson(PORTFOLIO_FILE, initialDoc);
    console.log(`[datastore] Seeded ${PORTFOLIO_FILE} (version 1)`);
  }
}

export async function readPortfolioDoc() {
  const raw = await fs.readFile(PORTFOLIO_FILE, 'utf8');
  return JSON.parse(raw);
}

async function pruneOldVersions() {
  const files = (await fs.readdir(VERSIONS_DIR))
    .filter((f) => f.endsWith('.json'))
    .sort();
  if (files.length <= MAX_VERSIONS) return;
  const toDelete = files.slice(0, files.length - MAX_VERSIONS);
  await Promise.all(toDelete.map((f) => fs.unlink(path.join(VERSIONS_DIR, f)).catch(() => {})));
}

/**
 * Atomically mutates portfolio state under a mutex lock.
 * Automatically saves a pre-change snapshot into /versions before writing the new state.
 */
export function mutatePortfolio(mutatorFn, { actor = 'unknown', summary = 'Portfolio update' } = {}) {
  return withWriteLock(async () => {
    const currentDoc = await readPortfolioDoc();
    const clonedContent = JSON.parse(JSON.stringify(currentDoc.content));

    // Let mutator validate and produce nextContent (or throw an error with .statusCode)
    const result = await mutatorFn(clonedContent, currentDoc);
    const nextContent = result.content ?? result;
    const effectiveSummary = result.summary || summary;

    // Save pre-mutation snapshot so every accepted write can be rolled back
    const paddedVer = String(currentDoc.version).padStart(6, '0');
    const snapshotFilename = `v${paddedVer}_${Date.now()}.json`;
    await atomicWriteJson(path.join(VERSIONS_DIR, snapshotFilename), {
      version: currentDoc.version,
      snapshotCreatedAt: new Date().toISOString(),
      previousUpdatedAt: currentDoc.updatedAt,
      previousSummary: currentDoc.lastSummary || '',
      previousActor: currentDoc.lastActor || '',
      replacedBySummary: effectiveSummary,
      replacedByActor: actor,
      content: currentDoc.content,
    });
    await pruneOldVersions();

    const nextDoc = {
      version: currentDoc.version + 1,
      updatedAt: new Date().toISOString(),
      lastSummary: effectiveSummary,
      lastActor: actor,
      content: nextContent,
    };
    await atomicWriteJson(PORTFOLIO_FILE, nextDoc);
    return { doc: nextDoc, meta: result.meta || null, previousVersion: currentDoc.version };
  });
}

export async function listVersions(limit = 30) {
  const files = (await fs.readdir(VERSIONS_DIR))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse()
    .slice(0, limit);

  const items = [];
  for (const file of files) {
    try {
      const raw = await fs.readFile(path.join(VERSIONS_DIR, file), 'utf8');
      const parsed = JSON.parse(raw);
      items.push({
        version: parsed.version,
        snapshotCreatedAt: parsed.snapshotCreatedAt,
        previousUpdatedAt: parsed.previousUpdatedAt,
        previousSummary: parsed.previousSummary,
        previousActor: parsed.previousActor,
        replacedBySummary: parsed.replacedBySummary,
        replacedByActor: parsed.replacedByActor,
      });
    } catch {
      // ignore unreadable file
    }
  }
  return items;
}

export async function rollbackToVersion(targetVersion = null, actor = 'llm-api') {
  const files = (await fs.readdir(VERSIONS_DIR))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    const err = new Error('No version snapshots exist yet to roll back to.');
    err.statusCode = 404;
    throw err;
  }

  let chosenSnapshot = null;
  for (const file of files) {
    const raw = await fs.readFile(path.join(VERSIONS_DIR, file), 'utf8');
    const parsed = JSON.parse(raw);
    if (targetVersion === null || targetVersion === undefined || Number(parsed.version) === Number(targetVersion)) {
      chosenSnapshot = parsed;
      break;
    }
  }

  if (!chosenSnapshot) {
    const err = new Error(`Snapshot version ${targetVersion} not found.`);
    err.statusCode = 404;
    throw err;
  }

  return mutatePortfolio(
    () => ({
      content: chosenSnapshot.content,
      summary: `Rollback to snapshot version ${chosenSnapshot.version}`,
      meta: { restoredVersion: chosenSnapshot.version },
    }),
    { actor, summary: `Rollback to snapshot version ${chosenSnapshot.version}` }
  );
}
