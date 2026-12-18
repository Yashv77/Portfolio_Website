# Architecture Plan: LLM Auto-Updater & OVH VPS Migration (`yashv.space`)

This document defines the finalized implementation blueprint matching your existing **Koviad Studio OVH VPS (`51.79.240.87`)** stack so we introduce **zero bloat, zero extra DB daemons, and zero port conflicts**.

Companion LLM reference: [`docs/LLM_PORTFOLIO_UPDATE_GUIDE.md`](./LLM_PORTFOLIO_UPDATE_GUIDE.md).

---

## 1. Confirmed Infrastructure & Stack Alignment (Matching Koviad Studio)

All live readiness checks on `ubuntu@51.79.240.87` and Supabase have been verified:

| Layer | Koviad Studio Stack (Already on VPS) | Portfolio Backend (`smart-portfolio`) — Matched Stack |
| :--- | :--- | :--- |
| **Base Docker Image** | `node:20-alpine` (already cached on host) | **`node:20-alpine`** (reuses cached image layer, ~25–35 MB idle RAM) |
| **Web Framework** | Express 4.21 + `cors` + `multer` + `dotenv` | **Express 4.21 + `cors` + `multer` + `dotenv`** (minimal dependencies) |
| **Persistence** | File-backed JSON datastore on `/var/data/...` | **Atomic file-backed JSON datastore** on `/var/data/smart-portfolio/` (`portfolio.json` + `versions/*.json` auto-snapshots + `admin.json`) — zero SQLite C++ build tools or Postgres daemon needed |
| **Media Storage** | Local SSD `/var/data/cinecraft-storage` streamed by Nginx | **Local SSD `/var/data/smart-portfolio/uploads/{images,documents}`** served zero-copy by `cinecraft-nginx` |
| **Auth & Security** | Native Node `crypto` (`scrypt`, HMAC/sessions, rate limiter) | **Native Node `crypto`** (`crypto.scrypt` password hash, HMAC-SHA256 signed admin session tokens, timing-safe `Bearer PORTFOLIO_LLM_API_KEY`, sliding-window rate limiter) |
| **Container & Network** | `cinecraft-backend` (`127.0.0.1:5000`) on `cinecraft-simple-vps_default` | **`portfolio-backend`** (`127.0.0.1:5050:5050`, `mem_limit: 256m`, `cpus: "0.4"`) attached to `cinecraft-simple-vps_default` |
| **HTTPS & Edge Proxy** | `cinecraft-nginx` (`80`/`443`) + host `certbot` (`/var/www/certbot`) | Separate Nginx vhost config (`/etc/nginx/vhost.d/yashv.space.conf` mounted into `cinecraft-nginx` `/etc/nginx/conf.d/`) + Let's Encrypt cert for `yashv.space`, `www.yashv.space`, `api.yashv.space` |

---

## 2. Domain & Routing Architecture (`yashv.space`)

Once DNS `A` records (`@`, `www`, `api` → `51.79.240.87`) propagate, `cinecraft-nginx` will handle:

1. **`https://yashv.space` & `https://www.yashv.space`**:
   - Serves the built React SPA (`dist/`) directly from Nginx over HTTP/2 + TLS 1.3 (`www` redirects to `https://yashv.space`).
   - Proxies `/api/*` → `http://portfolio-backend:5050/api/*`.
   - Serves `/uploads/*` zero-copy directly from `/var/data/smart-portfolio/uploads/` with `Cache-Control: public, max-age=31536000, immutable`.
2. **`https://api.yashv.space`**:
   - Dedicated API virtual host proxying to `http://portfolio-backend:5050` (with CORS enabled for `https://yashv.space` and `https://yash-vardhan-portfolio-website.netlify.app` so old resume links to Netlify continue working seamlessly).
   - Exposes `/openapi.json` and `/api/llm-guide` for ChatGPT Custom GPT Actions and external LLM agents.

---

## 3. Atomic LLM Update API & Safeguards

Instead of replacing the entire portfolio database blob on every edit, `portfolio-backend` provides:

- `GET /api/portfolio` & `GET /api/portfolio/:section` — Public read endpoints.
- `POST /api/portfolio/:section/items` — Prepends/appends a validated item (`experienceData`, `personalProjectsData`, `blogData`, etc.).
- `PATCH /api/portfolio/:section/items/:id` — Deep-merges partial updates into a single item by string `id`.
- `DELETE /api/portfolio/:section/items/:id` — Deletes a single item safely.
- `PUT /api/portfolio/:section` — Updates `aboutData`, `skillsData`, `softwaresData`, or reorders a section.
- `POST /api/portfolio/batch` — Executes multiple operations atomically in one request.
- `POST /api/assets/upload` — Accepts either `multipart/form-data` (`multer`) or `{ "sourceUrl": "https://..." }` and saves to `/var/data/smart-portfolio/uploads/`.
- `GET /api/portfolio/versions` & `POST /api/portfolio/rollback` — Lists automatic pre-write snapshots (last 100 versions kept on disk) and restores any version in 1 command.
- `POST /api/auth/login` & `GET /api/auth/me` — Powers `/signin` inline editing on the website.

**Built-in Server Schema Validator** enforces all 6 invariants from [`docs/LLM_PORTFOLIO_UPDATE_GUIDE.md`](./LLM_PORTFOLIO_UPDATE_GUIDE.md) (string `id`s, required `{ professional, creative }` dual-mode objects, valid PDF resume project categories, and valid `detailBlocks` structures) using pure TypeScript/JS runtime validation—no malformed LLM payload can ever corrupt `portfolio.json`.

---

## 4. Implementation Steps Ready to Execute

1. **Export Live Supabase Data**: Dump current `portfolio_data` (`id = 1`) + merge the 5 `ml-1`..`ml-5` items currently hardcoded in `src/store/useStore.js` into the seed `portfolio.json` (verified: `0` external `supabase.co` storage URLs exist in live content).
2. **Build `server/` (Node 20 Alpine + Express)**: Implement datastore with atomic write-rename + version history, native `crypto` auth (`scrypt` + HMAC token + Bearer LLM API key), schema validator, `multer` uploads, `/openapi.json`, and `Dockerfile` + `docker-compose.yml`.
3. **Build Local LLM Tooling**:
   - `scripts/portfolio_cli.mjs` (`get`, `apply`, `upload`, `versions`, `rollback`).
   - `.agent/skills/portfolio-updater/SKILL.md` so any chat here in Antigravity updates `yashv.space` automatically on command.
4. **Update React Frontend**:
   - Replace `src/utils/supabase.js` with `src/utils/api.js` (`VITE_API_BASE_URL`).
   - Clean up `src/store/useStore.js`, `src/App.jsx`, `src/pages/AdminLogin.jsx`, `src/pages/Portfolio.jsx`, and `src/pages/DetailPage.jsx`.
   - Add an **"Apply LLM JSON"** drawer in the Admin floating HUD (with inline UI feedback; zero browser `alert()`/`confirm()` dialogs).
5. **Deploy to `51.79.240.87`**:
   - Provision `/home/ubuntu/smart-portfolio` and `/var/data/smart-portfolio`.
   - Issue Let's Encrypt certificate via `certbot --webroot -w /var/www/certbot -d yashv.space -d www.yashv.space -d api.yashv.space`.
   - Mount `/etc/nginx/vhost.d` + `/var/data/smart-portfolio/uploads` + `/var/data/smart-portfolio/dist` (read-only) into `cinecraft-nginx` and reload Nginx with zero downtime for Koviad Studio.
