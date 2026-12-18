#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSH_KEY = process.env.VPS_SSH_KEY || path.join(os.homedir(), '.ssh', 'koviad_vps_ed25519');
const VPS_HOST = process.env.VPS_HOST || 'ubuntu@51.79.240.87';

if (!fs.existsSync(DIST_DIR)) {
  console.error('dist/ folder not found. Run `npm run build` first.');
  process.exit(1);
}

const tarPath = path.join(os.tmpdir(), `yash_portfolio_dist_${Date.now()}.tar.gz`);
execFileSync('tar', ['-czf', tarPath, '-C', DIST_DIR, '.'], { stdio: 'inherit' });
execFileSync('scp', ['-i', SSH_KEY, tarPath, `${VPS_HOST}:/tmp/portfolio_dist.tar.gz`], { stdio: 'inherit' });
execFileSync(
  'ssh',
  [
    '-i',
    SSH_KEY,
    VPS_HOST,
    'sudo mkdir -p /var/data/smart-portfolio/site && sudo chown -R ubuntu:ubuntu /var/data/smart-portfolio/site && rm -rf /var/data/smart-portfolio/site/* && tar -xzf /tmp/portfolio_dist.tar.gz -C /var/data/smart-portfolio/site && rm -f /tmp/portfolio_dist.tar.gz',
  ],
  { stdio: 'inherit' }
);
fs.unlinkSync(tarPath);
console.log('Successfully deployed built React frontend to https://yashv.space!');
