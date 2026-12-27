#!/usr/bin/env node
/**
 * Deploy any static Vite/React mini-app's dist/ folder to:
 *   /var/data/smart-portfolio/apps/<app-slug>/
 * served on https://yashv.space/<app-slug>/
 *
 * Usage:
 *   node scripts/deploy_mini_app.mjs <app-slug> <path-to-dist-dir>
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , slug, distArg] = process.argv;
if (!slug || !distArg || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: node scripts/deploy_mini_app.mjs <lowercase-slug> <path-to-dist-dir>');
  process.exit(1);
}

const distDir = path.resolve(process.cwd(), distArg);
if (!fs.existsSync(distDir)) {
  console.error(`dist directory not found: ${distDir}`);
  process.exit(1);
}

const sshKey = process.env.VPS_SSH_KEY || path.join(os.homedir(), '.ssh', 'koviad_vps_ed25519');
const host = process.env.VPS_HOST || 'ubuntu@51.79.240.87';

const tarPath = path.join(os.tmpdir(), `miniapp_${slug}_${Date.now()}.tar.gz`);
execFileSync('tar', ['-czf', tarPath, '-C', distDir, '.'], { stdio: 'inherit' });
execFileSync('scp', ['-i', sshKey, tarPath, `${host}:/tmp/miniapp_${slug}.tar.gz`], { stdio: 'inherit' });
fs.unlinkSync(tarPath);

const remoteCmd = [
  `sudo mkdir -p /var/data/smart-portfolio/apps/${slug}`,
  `sudo chown -R ubuntu:ubuntu /var/data/smart-portfolio/apps/${slug}`,
  `rm -rf /var/data/smart-portfolio/apps/${slug}/*`,
  `tar -xzf /tmp/miniapp_${slug}.tar.gz -C /var/data/smart-portfolio/apps/${slug}`,
  `rm -f /tmp/miniapp_${slug}.tar.gz`,
].join(' && ');

execFileSync('ssh', ['-i', sshKey, host, remoteCmd], { stdio: 'inherit' });
console.log(`Deployed ${distDir} -> https://yashv.space/${slug}/`);
