# LLM Portfolio Update Guide (`yash-portfolio`)

> **Purpose of this document**: This is the authoritative operating manual and schema reference for any Large Language Model (Antigravity, Claude, ChatGPT, Gemini, or automated agent) tasked with adding, editing, reordering, or deleting content on **Yash Vardhan's Portfolio Website**.
>
> Read and follow every rule in this guide before generating JSON payloads, running API calls, or writing update scripts.

---

## 1. How the Portfolio Works (Mental Model for LLMs)

1. **Data-Driven Single Page Application**:
   - The React frontend renders **9 content sections** hydrated dynamically at runtime from a single backend portfolio state object (currently stored in Supabase `portfolio_data` row `id = 1`, migrating to the self-hosted VPS REST API `/api/portfolio`).
   - Content updates happen **live via the backend API** — you do **not** need to edit React `.jsx` component files or rebuild the frontend just to add/edit projects, blog posts, skills, or experiences.
   - You only need to touch React code if the user explicitly asks for **layout, styling, animation, or new UI component** changes.

2. **The "Dual-Personality" Mode System (`professional` vs. `creative`)**:
   - The entire website renders two parallel horizontal worlds side-by-side:
     - **`professional` mode** (Left world, light theme): Clean, concise, technical, metric-driven, and recruiter/resume-ready.
     - **`creative` mode** (Right world, monochrome dark theme): Witty, slightly sarcastic, self-aware "builder humor" that is punchy and fun while still communicating what the thing actually does.
   - **Golden Rule**: Whenever you create or update any dual-mode field, you **MUST always populate BOTH `professional` and `creative`**. Never leave `creative` blank or copy-paste the `professional` text into `creative`.

### Tone Reference Examples (Match Yash's Voice)

| Context | `professional` Voice | `creative` Voice |
| :--- | :--- | :--- |
| **Project Title** | `"Hybrid Wing Drone-Hovercraft"` | `"The Amphibious Sky-Boat"` |
| **Project Description** | `"Designed and manufactured a hybrid of fixed wing drone and hovercraft for emergency response and surveillance, capable of operating on any terrain or water."` | `"If a drone and a boat had a baby. It flies, it hovers, it swims. Built from scratch because choosing between land and sky was too boring."` |
| **Experience Title** | `"Structures & Chassis Head"` | `"Chief Pipe Bender"` |
| **Blog Title** | `"Designing an ATV Chassis: From Sketch to Competition"` | `"How I Bent Tubes for a Year and Called It Engineering"` |
| **Skill Items** | `["Data Analytics", "Finance & Business Analytics", "Statistics"]` | `["Staring at Spreadsheets", "Guessing Numbers", "Making Charts Look Smart"]` |

---

## 2. Strict UI & PDF Invariants (Violating These Breaks the Site)

Before constructing any JSON object, enforce these **6 invariants**:

1. **`id` MUST always be a non-empty `string` (never a number)**:
   - Detail pages resolve `/detail/:type/:id` using strict equality (`item.id === id` where `id` from the URL router is always a `string`).
   - Good: `"id": "proj-autonomous-rover"` or `"id": "1715001234567"`.
   - Bad (breaks detail page with "Page Not Found"): `"id": 15`.

2. **Never replace a `{ professional, creative }` object with a plain string**:
   - Components index `field[mode]` and call `.split('\n')` on descriptions. Passing `"description": "Some string"` instead of `{ "professional": "...", "creative": "..." }` causes `undefined.split` runtime crashes.
   - Exception: `educationData[i].degree`, `company`, `organization`, `period`, `category`, `softwaresData`, and `detailBlocks[i].content` ARE plain strings (check Section 3 schemas below).

3. **Bullet-Point Formatting Uses Newlines (`\n`)**:
   - In `experienceData`, `academicProjectsData`, `personalProjectsData`, and `extracurricularData`, `description.professional` and `description.creative` are rendered as `<ul><li>` lists by splitting on `\n` (leading `•`, `-`, or `*` characters are stripped automatically).
   - Separate distinct bullet points with `\n` (2–4 concise bullets per card look best inside the full-screen `min-h-[90svh]` snap cards; put long write-ups inside `detailBlocks` instead so cards do not overflow vertically).

4. **Project `category` Must Match Resume Exporter Buckets**:
   - The built-in LaTeX-style PDF Resume Builder (`ResumeGeneratorModal.jsx`) filters projects case-insensitively into **4 exact categories**:
     - `"Mechanical"`
     - `"Web Dev"`
     - `"Data Analysis"`
     - `"Data Science"`
   - Always assign one of these 4 strings to `category` on `academicProjectsData` and `personalProjectsData` unless the user explicitly asks for a new category and updates `ResumeGeneratorModal.jsx`.

5. **Insertion Order (LIFO vs. Chronological)**:
   - New `experienceData`, `academicProjectsData`, `personalProjectsData`, `extracurricularData`, and `blogData` items go at **index `0` (top of array)** so the newest work appears first.
   - `educationData` is ordered highest/most-recent degree first (`index 0`).

6. **Always Include `detailBlocks: []`**:
   - Every item in `educationData`, `experienceData`, `academicProjectsData`, `personalProjectsData`, `extracurricularData`, and `blogData` is clickable and opens `/detail/:type/:id`.
   - Always initialize `"detailBlocks": []` (or populate rich detail blocks when you have extra project write-ups, architecture breakdowns, images, PDFs, or embeds).

---

## 3. Complete JSON Schemas for All 9 Sections

The root portfolio state JSON has exactly these 9 top-level keys:

```json
{
  "aboutData": { ... },
  "educationData": [ ... ],
  "experienceData": [ ... ],
  "academicProjectsData": [ ... ],
  "personalProjectsData": [ ... ],
  "extracurricularData": [ ... ],
  "skillsData": [ ... ],
  "softwaresData": [ ... ],
  "blogData": [ ... ]
}
```

### 3.1 `aboutData` (Object)
```json
{
  "professional": "I'm Yash Vardhan, a Mechanical Engineer from TIET with a Computer Science minor...",
  "creative": "Professional overfitter of neural networks. Occasional destroyer of datasets..."
}
```

### 3.2 `educationData` (Array of Objects — Detail route: `/detail/education/:id`)
```json
{
  "id": "edu-1",
  "degree": "B.E. Mechanical Engineering, CSE Minor",
  "institution": "Thapar Institute of Engineering & Technology, Patiala",
  "score": "8.24 CGPA",
  "year": "2021-2025",
  "description": {
    "professional": "Focusing on mechanical systems and computer science fundamentals.",
    "creative": "Survived four years of thermodynamics and coding."
  },
  "detailBlocks": []
}
```

### 3.3 `experienceData` (Array of Objects — Detail route: `/detail/experience/:id`)
```json
{
  "id": "exp-drdo-2024",
  "period": "Jun 2024 - Jul 2024",
  "title": {
    "professional": "Research Intern",
    "creative": "Explosive Metals Enthusiast"
  },
  "company": "DRDO Terminal Ballistics Research Laboratory",
  "description": {
    "professional": "Conducted research on explosive welding process and additive manufacturing.\nDeveloped prototypes using 3D printing, SolidWorks, and CNC machining.",
    "creative": "Studied how to perfectly fuse metals with strategic explosions.\nPlayed sandbox with industrial 3D printers and CNC machines for science."
  },
  "tags": ["3D Printing", "SolidWorks", "CNC", "Prototyping"],
  "detailBlocks": []
}
```

### 3.4 `academicProjectsData` & `personalProjectsData` (Arrays of Objects)
- Detail routes: `/detail/academic-project/:id` and `/detail/personal-project/:id`
```json
{
  "id": "proj-vps-cms",
  "title": {
    "professional": "LLM-Driven Headless Portfolio CMS",
    "creative": "Website That Updates Itself When I Text an AI"
  },
  "description": {
    "professional": "Architected a self-hosted REST API with atomic JSON patching, Zod schema validation, and automatic snapshot rollbacks.\nIntegrated dual-mode content pipelines enabling zero-rebuild updates from terminal agents and LLM chats.",
    "creative": "Got tired of opening admin forms, so I built an API where I just tell an AI what I built and the website magically updates itself.\nIncludes an undo button in case the AI gets too creative."
  },
  "category": "Web Dev",
  "tags": ["Node.js", "SQLite", "React", "REST API", "LLM Automation"],
  "imageUrl": "https://api.yashv.space/uploads/images/portfolio_cms.png",
  "link": "https://yash-vardhan-portfolio-website.netlify.app/",
  "github": "https://github.com/Yashv77/Portfolio_Website",
  "detailBlocks": []
}
```
> **Note on `imageUrl`**: Can be either a static repo asset path (`"/assets/my_image.png"` placed inside `public/assets/`) OR a full HTTPS URL returned by the VPS asset upload endpoint (`POST /api/assets/upload`). Prefer VPS-uploaded URLs for live updates because they work immediately without rebuilding the frontend.

### 3.5 `extracurricularData` (Array of Objects — Detail route: `/detail/extracurricular/:id`)
```json
{
  "id": "ec-ultron",
  "title": {
    "professional": "Structures & Chassis Head — Team Ultron Motorsports",
    "creative": "The Guy Who Makes Sure the ATV Doesn't Fold in Half"
  },
  "organization": "Team Ultron Motorsports, TIET",
  "period": "Dec 2022 - Present",
  "description": {
    "professional": "Led the chassis team in designing space-frame chassis for a 4WD ATV.\nReduced development cycle by 50% via parametric CAD modeling.",
    "creative": "I bend tubes so our ATV doesn't become a pancake mid-jump.\nCut design time in half because sleeping is overrated."
  },
  "tags": ["BAJA SAE", "CAD Design", "FEA Analysis", "Team Leadership"],
  "detailBlocks": []
}
```

### 3.6 `skillsData` (Array of Category Groups — NO `id`, NO `detailBlocks`)
```json
{
  "category": "Analytical",
  "items": {
    "professional": ["Data Analytics", "Finance & Business Analytics", "Statistics"],
    "creative": ["Staring at Spreadsheets", "Guessing Numbers", "Making Charts Look Smart"]
  }
}
```
> **Important**: Keep `items.professional` and `items.creative` roughly balanced in count and wit.

### 3.7 `softwaresData` (Flat Array of Strings)
```json
[
  "Python", "C", "JavaScript", "SQL", "Docker", "Linux",
  "Tableau", "Power BI", "SolidWorks", "Ansys", "Matlab"
]
```

### 3.8 `blogData` (Array of Objects — Detail route: `/detail/blog/:id`)
```json
{
  "id": "blog-vps-migration",
  "title": {
    "professional": "Migrating My Portfolio Backend from Supabase to a Linux VPS",
    "creative": "Evicting My Website From the Cloud Into My Own Linux Box"
  },
  "date": "2026-12-19",
  "excerpt": {
    "professional": "How I replaced a hosted BaaS with a 40MB RAM self-hosted API supporting atomic LLM updates and instant snapshot rollbacks.",
    "creative": "Why click buttons in a dashboard when a 200-line server on your own VPS lets an AI run your portfolio?"
  },
  "tags": ["DevOps", "VPS", "Backend", "LLM Engineering"],
  "coverImage": "",
  "detailBlocks": [
    { "id": "b1", "type": "heading", "content": "Why Move Off Hosted BaaS?" },
    { "id": "b2", "type": "text", "content": "Full paragraph text here.\n\nUse double newlines for paragraph breaks inside a single text block." }
  ]
}
```

### 3.9 Rich `detailBlocks` Schema (6 Supported Block Types)
Any item with `detailBlocks` supports an ordered array of the following 6 objects (`id` must be a unique string within the array):

1. **Heading (`type: "heading"`)**
   ```json
   { "id": "blk-1", "type": "heading", "content": "System Architecture" }
   ```
2. **Paragraph / Text (`type: "text"`)** — Preserves `\n\n` paragraph breaks:
   ```json
   { "id": "blk-2", "type": "text", "content": "First paragraph...\n\nSecond paragraph..." }
   ```
3. **Image (`type: "image"`)**
   ```json
   { "id": "blk-3", "type": "image", "url": "https://api.yashv.space/uploads/images/diagram.png", "caption": "End-to-end data pipeline" }
   ```
4. **Link Card (`type: "link"`)**
   ```json
   { "id": "blk-4", "type": "link", "url": "https://github.com/Yashv77/repo", "text": "GitHub Repository", "description": "Source code, benchmarks, and deployment scripts" }
   ```
5. **Document / PDF (`type: "document"`)** — Supports direct `.pdf` URLs and Google Drive `/view` links:
   ```json
   { "id": "blk-5", "type": "document", "url": "https://api.yashv.space/uploads/documents/report.pdf", "title": "Technical Report (PDF)", "height": "600px" }
   ```
6. **Iframe Embed (`type: "embed"`)** — YouTube (`/embed/...`), Figma, Streamlit, CodePen:
   ```json
   { "id": "blk-6", "type": "embed", "url": "https://www.youtube.com/embed/VIDEO_ID", "title": "Live Demo Walkthrough", "height": "420px" }
   ```

---

## 4. How LLMs Execute Updates (3 Operating Modes)

Depending on which environment you (the LLM) are running in, choose the highest-capability mode available:

### Mode A: Direct Execution via VPS REST API (Preferred — Antigravity, CLI Agents, Custom GPT Actions, MCP)

Base URL: `$PORTFOLIO_API_URL` (e.g., `https://api.yashv.space`)  
Auth Header (required for all write endpoints): `Authorization: Bearer $PORTFOLIO_LLM_API_KEY`

| Operation | Method & Endpoint | Body / Behavior |
| :--- | :--- | :--- |
| **Read full state** | `GET /api/portfolio` | Public. Returns all 9 sections. |
| **Read one section** | `GET /api/portfolio/:section` | Public. `:section` is one of the 9 root keys (e.g. `personalProjectsData`). |
| **Add one item** | `POST /api/portfolio/:section/items` | Body: `{ "item": { ... }, "position": "start" \| "end" }` (defaults to `"start"`). Auto-validates schema & snapshots previous state. |
| **Patch one item** | `PATCH /api/portfolio/:section/items/:id` | Body: partial fields to merge (deep-merges `{ professional, creative }` sub-keys safely!). |
| **Delete one item** | `DELETE /api/portfolio/:section/items/:id` | Removes item with matching `id` after taking snapshot. |
| **Replace section** | `PUT /api/portfolio/:section` | Body: `{ "data": ... }`. Used for `aboutData`, `skillsData`, `softwaresData`, or full array reordering. |
| **Atomic Multi-Edit** | `POST /api/portfolio/batch` | Body: `{ "summary": "Add rover project + FastAPI skill", "operations": [ ... ] }`. Runs multiple edits in one transaction! |
| **Upload image/PDF** | `POST /api/assets/upload` | `multipart/form-data` (`file`, `folder=images\|documents`) OR JSON `{ "sourceUrl": "https://...", "filename": "rover.png" }`. Returns `{ "url": "https://..." }`. |
| **Undo / Rollback** | `POST /api/portfolio/rollback` | Body: `{ "versionId": 42 }` (or empty `{}` to revert the most recent change). |

#### Example: Atomic Batch Payload (`POST /api/portfolio/batch`)
Use `/api/portfolio/batch` whenever a user prompt touches multiple sections at once (e.g., *"Add my new FastAPI project and also add FastAPI to my softwares list"*):

```json
{
  "summary": "Added Autonomous Rover personal project and FastAPI to softwaresData",
  "operations": [
    {
      "op": "add_item",
      "section": "personalProjectsData",
      "position": "start",
      "item": {
        "id": "proj-auto-rover-2026",
        "title": {
          "professional": "Autonomous LiDAR SLAM Rover",
          "creative": "Roomba With a God Complex"
        },
        "description": {
          "professional": "Built a ROS2 autonomous rover performing real-time 2D LiDAR SLAM and A* path planning on Raspberry Pi 5.\nAchieved sub-5cm localization accuracy across dynamic indoor obstacle courses.",
          "creative": "Strapped a spinning laser onto a 4WD chassis so it can map my room without bumping into chair legs.\nKnows where it is at all times by knowing where it isn't."
        },
        "category": "Mechanical",
        "tags": ["ROS2", "Python", "LiDAR", "SLAM", "Raspberry Pi"],
        "imageUrl": "https://api.yashv.space/uploads/images/lidar_rover.png",
        "link": "",
        "github": "https://github.com/Yashv77/lidar-slam-rover",
        "detailBlocks": [
          { "id": "rb-1", "type": "heading", "content": "Hardware & Sensor Stack" },
          { "id": "rb-2", "type": "text", "content": "Powered by a Raspberry Pi 5 paired with an RPLiDAR A1M8 and wheel encoders..." }
        ]
      }
    },
    {
      "op": "append_unique",
      "section": "softwaresData",
      "values": ["ROS2", "FastAPI"]
    }
  ]
}
```

#### Local Repo Helper Command (When Running Inside Antigravity / Terminal)
Once `scripts/portfolio_cli.mjs` is configured with `.env`:
```bash
# Inspect a section before editing
node scripts/portfolio_cli.mjs get personalProjectsData

# Upload a local image (or AI-generated thumbnail) to the VPS and get its live URL
node scripts/portfolio_cli.mjs upload ./thumbnail.png --folder images

# Apply a validated JSON batch operation file directly to the live site
node scripts/portfolio_cli.mjs apply ./patch.json

# Undo the last change if needed
node scripts/portfolio_cli.mjs rollback
```

---

### Mode B: Offline / Sandboxed Web Chat (When the LLM Cannot Make HTTP Calls)

If you are an LLM in a web chat window **without** API/terminal access:
1. **Do NOT ask the user to manually copy-paste fields one by one into the Admin UI.**
2. Output a **single validated `batch` JSON block** conforming strictly to Section 4's `/api/portfolio/batch` schema (or a ready-to-run `curl` / `node scripts/portfolio_cli.mjs apply` one-liner).
3. The user can either:
   - Paste that JSON directly into the `/admin` **"Apply LLM JSON Patch"** drawer on the website, OR
   - Run `node scripts/portfolio_cli.mjs apply patch.json` locally.

---

### Mode C: Legacy Pre-VPS Method (Current Supabase Cloud State)

> **Temporary Note (Until VPS Cutover Completes)**:  
> Currently, the live site reads row `id = 1` (`content` JSONB column) from the `portfolio_data` table in Supabase (`src/utils/supabase.js`), and `src/store/useStore.js` contains a temporary hardcoded merge for `ml-1`..`ml-5` inside `fetchSupabaseData()`. When updating before the VPS migration:
> 1. Always `SELECT content FROM portfolio_data WHERE id = 1` first so you never overwrite recent inline edits.
> 2. Mutate only the target section in memory, validate every invariant in Section 2, and `UPDATE portfolio_data SET content = ... WHERE id = 1` using authenticated/service-role credentials.
> 3. Keep `src/data/initialData.js` in sync only when establishing a new baseline fallback.

---

## 5. Pre-Flight Checklist for LLMs Before Sending Any Update

Verify all 8 items before executing an API call or handing a payload to the user:

- [ ] **Fetched latest state first?** (When modifying/reordering existing items, always read the current section first so you do not overwrite live edits or duplicate an item).
- [ ] **Both modes written?** Every `title`, `description`, `excerpt`, `aboutData`, and `skillsData.items` has both `professional` and `creative` keys with distinct, high-quality copy matching Yash's voice.
- [ ] **String IDs?** Every item `id` and `detailBlocks[i].id` is a non-empty `string`.
- [ ] **Valid Project Category?** Every project `category` is `"Mechanical"`, `"Web Dev"`, `"Data Analysis"`, or `"Data Science"`.
- [ ] **Clean Card Length?** Card `description` has 2–4 crisp `\n`-separated points; deep technical essays/embeds are placed inside `detailBlocks`.
- [ ] **Image Handled?** If adding a project with a thumbnail, either uploaded the image via `/api/assets/upload` first and used the returned HTTPS URL, or set `imageUrl: ""` (never invent a broken `/assets/nonexistent.png` path unless you actually created that file in `public/assets/` and pushed to Git).
- [ ] **Non-Destructive Operation?** Used `add_item` / `PATCH` / `batch` rather than replacing the entire 9-section database blob unless explicitly requested.
- [ ] **Clear Summary Logged?** Included a human-readable `summary` field in the API payload so the VPS version history / audit log clearly records what changed.
