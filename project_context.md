# Portfolio Website Redesign Context

## Purpose
Convert an existing plain HTML/CSS portfolio into a modern React application utilizing Vite, TailwindCSS, Framer Motion, and React Router. The website will feature a "Dual Personality Mode," enabling users to switch between a Professional and Creative tone/theme.

## Tech Stack
- Frontend Framework: React (via Vite)
- Routing: React Router
- Styling: TailwindCSS (with `dark` class toggling for themes)
- Animations: Framer Motion
- Icons: Lucide React
- State Management: Zustand (with `localStorage` persistence)

## Architecture & Features
- `components/Navbar.jsx`: Fixed navigation bar containing the theme switch button.
- `pages/Home.jsx`: Landing section introducing the user with mode-specific messaging.
- `pages/About.jsx`: Detail section toggling between professional history and a more playful "lore" description.
- `pages/Experience.jsx`: Timeline layout of the user's past work and internship experiences.
- `pages/Projects.jsx`: Scrolling snapped full-screen page sections detailing each project. Features gradients and blurred background images.
- `pages/AdminLogin.jsx` & `pages/AdminDashboard.jsx`: A secure section (frontend path `/signin`) allowing the user to log in and edit portfolio data directly which syncs to `localStorage`.
- `data/initialData.js`: Centralized content to initialize the application state.

## Recent Changes
- Initialized a brand-new Vite React application.
- Migrated legacy `index.html`, `styles.css`, and static `assets/` to an obsolete directory `_old_site`.
- Created all necessary React components (`Navbar`, `Home`, `About`, `Experience`, `Projects`, `AdminLogin`, `AdminDashboard`).
- Implemented global state via `Zustand` to orchestrate mode changes and persist editable data to `localStorage`.
- Added TailwindCSS dark mode support and custom scroll snap CSS utilities.

## Current Developer Prompt
Use the all content that is already there on the website and implement the change following the given instructions... (Objective: Build a modern, high-performance portfolio website with Professional Mode and Creative Mode... Admin Editing Panel...)

## Latest Change Summary
- **Issue**: User requested that the left panel stays precisely centered vertically, the right panel items should individually snap vertically (ratcheting/jackpot effect) filling full screen height, and the creative theme should strip `cyan` colors in favor of `black` and `grey` tones (`stone` tailwind palette).
- **Resolution**: Let's review the precise alterations!
- **Left Panel**: Applied `h-full lg:justify-center` flex alignments so the static details automatically hover in the exact vertical middle of the available space instead of stretching to boundaries.
- **Display Scale Clipping Fix**: Removed `lg:justify-center` from the left sticky header in `Portfolio.jsx` and added `overflow-y-auto`. Previously, high display scaling shrank the logical screen height significantly, and `justify-center` forcefully centered the ~670px tall static content within a ~500px viewport, permanently pushing the top "Yash Vardhan" heading off-screen. To safely restore the vertical centering without breaking small screens, the static content was wrapped inside a new `my-auto` container, which effectively serves as a restoration point for vertical centering. This allows the content to dynamically center itself perfectly on large screens but collapse and align safely to the top on extreme viewports where scrolling is required.
- **Color Palettes**: Replaced all `cyan` references across all files mapping the Creative theme directly to `stone` variants (`stone-950`, `stone-300`, `stone-800`, etc.) ensuring a distinctly monochrome, sleek aesthetic.
- **UI Improvements**: Replaced plain background with an overlaid grid pattern alongside glowing localized radial gradients that dynamically fade depending on Pro vs Creative Mode.
- **Custom Logo**: Replaced the generic Monitor icon with the exact Upwork SVG logo dynamically rendered.
- **Interactive Shift**: Re-situated the Mode Toggle switch out of the fixed top-right corner to neatly anchor itself in the bottom-left corner of the primary static left panel text, expanding naturally for desktop and keeping a minimized floating version specifically for mobile viewing footprint.
- **Visual Polish**: Increased grid pattern size to `48px` and made the vignette wider with a smoother `ellipse_at_center` radial gradient.
- **Active Navigation Tracking**: Updated `IntersectionObserver` config in `Portfolio.jsx` applying `rootMargin: "-40% 0px -50% 0px"` logic so right-side snapshot items spanning more than a full viewport accurately trigger their respective `About`/`Experience`/`Projects` nav indicators upon intersecting the screen's vertical axis.
- **Image Formatting**: Enforced `aspect-video w-full` across project thumbnail imagery providing rigid 16:9 compliance regardless of responsive scaling.
- **Performance Tweak**: Swapped lagging CSS utility transition delays (`duration-500` and `duration-700`) mapping to mode switches for far snappier `duration-300 ease-in-out` curves resulting in completely smooth yet highly responsive immediate visual logic.
- **Admin Dashboard Farm**: Completely rewrote `AdminDashboard.jsx` to function as a fully-featured CMS (Content Management System) or "Farm". It now maps out the entirety of both the `Projects` and `Experience` arrays, providing interactive adding hooks, raw UI form inputs editing Professional & Creative variations concurrently, array-tag modifications, state-bound delete keys, and bulk-save persistence to `localStorage` via Zustand hooks.
- **Missing Project Population**: Retrieved the 5 missing static html projects from early `index.html` cache (`Text-Encryption Chrome Extension`, `Website-Locker Chrome Extension`, `Shell Eco-Marathon EV Urban Concept`, `Portable Digital Storage Oscilloscope`, `Waste Wrapper as Fuel for Water Desalination`) and inserted them directly into `initialData.js` arrays padding out the full 10-count stack alongside newly conceptualized "Creative Mode" copy text variations for all 5. Also provided a "Reset Data To Default" failsafe button inside the Admin Dashboard to flush manual local storage states and force-load the 10 projects instantly.
- **Deployment Fix**: Added `netlify.toml` and `public/_redirects` to explicitly configure the Vite `dist` directory as the deployment artifact and force 200 HTTP routing for client-side navigation. This eliminates Netlify's "legacy prerendering" and "application/octet-stream" module load freezing issues since Netlify was incorrectly attempting to natively serve un-compiled `.jsx` maps.
  - *Addendum*: Followed up with an update modifying the `netlify.toml` build command to exactly `npm ci --include=dev && npm run build`. By default, Netlify prunes explicit DEV dependencies like `vite` if it detects certain production environments leading to `sh: 1: vite: Permission denied`. This explicit command forces Netlify to bootstrap the Dev package mapping first before spawning the binary execution context.
- **Asset Migration**: Moved all static images and files from the legacy `_old_site/assets` folder exclusively into the Vite-standard `public/assets` directory and deleted the `_old_site` footprint. Refactored `initialData.js` to correctly point all project `imageUrl` strings safely to the `/assets/` root filepath, fixing the broken image loading on Netlify!

## Current Feature Additions
- **Prompt Summary**: The user requested a fluid background animation (greyish white on pro and greyish black on creative), blurred mask gradients on the top and bottom of scrolling cards, enlarging the name, adding Education, Skills & Softwares from resume, splitting projects into Academic and Personal, applying specified labels for sections per mode, updating section header font sizes, and adding major tags below the projects heading.
- **Updates**: Refactored initialData.js, split initialProjects into initialAcademicProjects and initialPersonalProjects. Created Education.jsx and Skills.jsx using resume data. Updated Portfolio.jsx adding custom maskImage for vertical fading carousel effect. Updated 	ailwind.config.js with blob CSS animation keyframes and mapped them dynamically in Portfolio.jsx background via nimate-blob and nimation-delay-2000. Changed nav sections logic mapped to specific labels for professional/creative mode. Updated heading font sizes inside About, Experience, and Projects components. Mapped the Projects component into two instances iterating over the Academic vs Personal segmented data arrays.
- **Bug Fix**: Added snap-center and min-h-[100svh] to Education.jsx and Skills.jsx wrapping containers so they reliably lock into the viewport tracking natively when scrolling the right-hand panel instead of being skipped over.
- **UI Tweaks**: Separated Skills.jsx into Skills.jsx and a robust Softwares.jsx component. Injected both at the very end of the vertical scrolling components sequence after Projects. Stripped the internal standalone <h2> heading blocks from Education, Skills and Softwares per user preference, favoring the nav tracking for navigation instead.
- **UI Tweaks**: Removed <h2> from About.jsx. Updated Portfolio.jsx navigation tracking labels entirely strictly to user specification (The Lore, Place where I supposedly learned things, etc). Adjusted creative backgrounds for ALL layout card containers to g-black mirroring the g-white Pro approach exactly.
- **Data Update**: Rebuilt initialEducation and initialSkills dynamically to contain internal {professional, creative} sub-objects and supplied unique sarcastic lines across all skill buckets and educational milestone texts as prompted.
- **UI Animations**: Engineered a CSS liquid swirling fluid background to accurately simulate a deep shifting silk cloth using mathematically calculated order-radius morphs rotating over an animated timeline. Applied a Framer Motion whileInView Intersection scale-blur algorithm to every card section across the site so they visually sink and blur out (scale: 0.9, blur: 8px) near the screen extents, but snap forward sharp and elevated (scale: 1, blur: 0px) when vertically centered.
- **UI Layout**: Removed the static array of major tags positioned above the entire Projects layout wrapper and individually mapped project.category to render directly under <h3 className=	ext-2xl font-bold...> {project.title[mode]} </h3> utilizing the specific card object variables (Data Analysis, Mechanical, etc).
- **Background Expansion**: Significantly widened the \liquidFlow\ background fluid blobs in \Portfolio.jsx\. Pushed their \	op/left\ and \ottom/right\ limits to 30%, increased their total span to \90vw\, and raised \lur\ limits to cleanly disperse color mesh out to the ultimate page corners.
- **Typography Scaling**: Scaled up side navigation text labels to \	ext-sm md:text-base\. Augmented the active \Experience\ and \Projects\ visible section headers from \	ext-2xl\ up to \	ext-3xl md:text-4xl\ to give stronger aesthetic balance against massive spacing block sizing.
- **Headless CMS Completion**: Fully implemented <EditableText> inline editing across all remaining sections (Education, Projects, Skills, Softwares). Added massive admin UI capability directly into the floating cards: specific array rearrangement methods (moveItem), object deletion (deleteItem), and object injection (ddNew...). Hovering any card now shows Up/Down/Delete manipulation toggles, and sections feature + Add Project/Skill/Tag features which inherently write backwards through Zustand state seamlessly to Supabase.
- **Supabase Authentic Security Implementation**: Nuked frontend-only admin hashing bypass. Interfaced AdminLogin entirely via @supabase/supabase-js native signInWithPassword. Bound App.js global state listener to supabase.auth.onAuthStateChange. Integrated physical Sign Out button on the primary HUD alongside cloud sync.
- **Project UI Restoration**: Remapped the Projects layout to ensure full min-h-[90svh] snapping viewport separation. Fixed the collapse of the vertical carousel layout and injected dynamic scroll buttons (animated V arrows) to skip smoothly up and down adjacent elements.
- **UI Aesthetics Tweaks**: Realigned the carousel chevron arrows to sit flush within the flex flow grid (mt-6, mb-6) rather than absolute screen edges. Masked the raw image URL EditableText input completely behind an isAdmin flag so it vanishes entirely for regular users. Implemented items-center on the ProjectCard grid so the physical image object automatically vertically anchors centrally alongside text bodies regardless of description height.
- **UI Aesthetics Tweaks**: Removed text labels from the Mode Toggle buttons on both Mobile and Desktop views, increasing icon scale to properly represent a purely minimalist graphical interface toggle.
- **Resume PDF Exporter Restructure**: Scrapped unstable LaTeX CORS external API POST generation pipelines. Installed html2pdf.js library natively to the frontend. Implemented a perfectly matched invisible HTML/Tailwind LaTeX layout clone mirroring rticle.cls constraints that successfully rips data straight to native PDF binary locally on user demand.
- **Fully Native Vector PDF Rendering Engine Implementation**: Deprecated html2pdf.js due to HTML layout engine snapping and overflow failures. Installed @react-pdf/renderer generating mathematical, exact, fully-selectable LaTeX structure duplicates directly into native PDF binaries via Document construction without breaking DOM tree calculations.
- **Point-Wise Explicit Separation Engine**: Converted description parsing engines in Experience.jsx, Projects.jsx, and EditableText.jsx allowing the user to naturally type explicit multiline structures spanning new lines (via text-area) which are programmatically rendered down as strict <ul list-disc><li> HTML items natively to explicitly separate project scopes into points on save.\n- **LIFO Card Addition**: Reconfigured ddNewExperience array destructuring priority to rigidly inject newly instanced empty cards at index[0] rather than popping appending to the absolute bottom.
- **Resume Builder Dual-Pane System**: Completely discarded the simple PDF Generator modal. Engineered a dual-pane builder matrix. The left pane functions as an isolated state builder decoupling PDF form texts from the global store, allowing absolute toggle/omit features and string overriding. The right pane binds a @react-pdf/renderer <PDFViewer> natively embedding a real-time live-update PDF mirror scaling dynamically.

- **Reverted Add Section Feature**: Removed the custom sections CMS (customSections array in useStore, dynamic Experience/Projects rendering in Portfolio.jsx, onUpdateWrapper prop drilling in Experience.jsx and Projects.jsx, and the Add Section admin button). All components reverted to their original direct-store patterns.

## Detail Page & New Sections Feature (April 8, 2026)
- **Extracurricular Section**: Added xtracurricularData to store and initial data. New Extracurricular.jsx section component with timeline-style cards, admin CRUD, and navigation to detail pages.
- **Blog Section**: Added logData to store and initial data. New Blog.jsx section component with card layout, cover images, excepts, and click-through to detail pages.
- **Rich Detail Pages**: Created DetailPage.jsx component accessible via /detail/:type/:id route. Supports block-based content editing:
  - Text/Paragraph blocks
  - Heading blocks
  - Image blocks (with URL + caption)
  - Link card blocks (with URL, title, description)
  - Admin can add, edit, reorder, and delete blocks
- **Clickable Cards**: Every project, experience, education, extracurricular, and blog card now navigates to its own detail page when clicked. Admin mode shows an ExternalLink shortcut button.
- **Data Architecture**: Each item now supports a detailBlocks array field for rich content storage.

### Data & Embed Updates (April 8, 2026 - Continued)
- **Extracurricular Data**: Replaced placeholder data with 4 real entries from resume: Team Ultron Motorsports chassis lead, Concept EV design head, Team Neki community outreach, and Upwork freelancing. All with detailed bullet-point descriptions.
- **Blog Data**: Replaced placeholder with a real blog post on ATV chassis design with 4 headed sections and full content blocks.
- **Document/PDF Block**: New block type document for embedding PDFs via iframe. Supports direct PDF URLs and auto-converts Google Drive view links to preview links. Has title, height config, and an Open button.
- **Embed Block**: New block type mbed for general iframe embeds (YouTube, Figma, CodePen, etc.). Supports title, height, and fullscreen.
- **Block Types Available**: text, heading, image, link, document, embed (6 total).

### Scroll & Visibility Fixes (April 8, 2026)
- **Root cause**: snap-mandatory on the scroll container prevented stopping at sections without internal snap-center items. Changed to snap-proximity.
- **Animation fix**: Extracurricular cards changed from opacity 0.3 + blur (needing 50% viewport) to simple fade-in with once: true and low margin.
- **Snap points**: Added snap-start, min-h-[100svh], and vertical centering to Extracurricular and Blog wrappers.
- **Section order**: Reordered content to match nav: about → education → experience → projects → extracurricular → blog → skills → softwares.

- **React Router**: Added v7 future flags (v7_startTransition, v7_relativeSplatPath) to BrowserRouter to suppress deprecation warnings.

### Section Consistency Fix (April 9, 2026)
- **All sections now have headings**: About, Education, Skills, Softwares now have section titles matching the nav labels (pro/creative modes).
- **All sections snap-center**: Every section uses snap-center w-full min-h-[100svh] flex flex-col justify-center py-12 px-6.
- **Unified pattern**: heading + add button at top, cards below. Consistent padding (px-6 on wrapper, no inner px-6).
- **Snap restored to mandatory**: Since all sections now have snap-center, snap-mandatory gives reliable center snapping.

### Scroll & Layout Revert (April 9, 2026)
- **Reverted**: Removed the forced snap-center wrapper and headings that broke continuous scrolling of large sections (Experience, Projects).
- **Restored**: Original clean layouts for About, Education, Skills, Softwares.
- **Scroll Container**: Reverted to snap-proximity to allow smooth scrolling through tall sections without aggressive snapping glitches.

### Strict Snapping and Card Behavior Fix (April 9, 2026)
- Set main portfolio scroll container to snap-mandatory to forcefully snap to the next component with any small scroll delta.
- Transformed Extracurricular and Blog to act exactly like Projects: each card item inside is its own full-screen snap-center min-h-[90svh] container, ensuring strict 1-by-1 snapping.
- Education naturally snaps the entire block of 3 cards at once because its parent wrapper is the snap-center min-h-[100svh] boundary.
- Removed textual <h2/> section headings completely above components (Experience, Projects, Blog, Extracurricular) to ensure full screen estate is cleanly used for the items themselves during snapping.

### Sidebar Nav & PDF Generator Update (April 9, 2026)
- Re-arranged the Portfolio.jsx mappings to position Blog strictly below Softwares at the very edge of the page.
- Updated the ResumeGeneratorModal: Rewrote the PDF document mapping to stop using hardcoded Extracurricular data. 
- Added ExtracurricularData pulling dynamically from the Zustand useStore to map real extracurricular items.
- Inserted an Extracurricular tab inside the PDF Builder form Modal to toggle them visibly in and out before downloading the PDF.

### Direct Database Injection (April 19, 2026)
- Created a Python script leveraging the local supabase.js Rest API credentials to extract live web data without discarding recent inline edits.
- Validated existing personalProjectsData schema and pushed 5 new Data Science and ML projects sequentially to the Supabase dataset.

### Data Science Summarization & AI Content Generation (April 19, 2026)
- Paraphrased and reduced the length of the 5 newly injected Data Science projects to prevent UI overflowing while retaining highly technical keywords.
- Generated 5 customized, ultra-modern tech-style dashboard and data mapping graphics via AI generation tools to match the glassmorphism website aesthetic.
- Hooked new imageUrl parameters pointing to the newly bundled assets inside the local data repository.

### Responsive Typography & Sizing Fix (May 1, 2026)
- **Issue**: User reported that the portfolio "looks way too big" and disorganized on some devices, sharing screenshots where the primary "Yash Vardhan" heading wrapped to a second line and UI elements appeared excessively large. Upon further investigation, this was due to browser-level font size preferences scaling up `rem` units dynamically on different PCs.
- **Resolution**: Implemented responsive font scaling across key components and locked the base root font size.
- **Font Scale Lock**: Added `html { font-size: 16px !important; }` to `index.css` to strictly force `1rem = 16px`, completely decoupling the Tailwind text utility sizing from unpredictable browser font preferences and guaranteeing the layout aspect ratio everywhere.
- **Portfolio.jsx**: Reduced the massive `lg:text-8xl` primary heading down to a fluid `text-4xl sm:text-5xl lg:text-6xl xl:text-7xl` progression. Also scaled down the subtitle slightly to maintain hierarchy.
- **About.jsx**: Adjusted the large body text from a static `text-lg` to a responsive `text-base md:text-lg` and added `max-w-xl` to the content card so it doesn't infinitely stretch on ultra-wide screens.
- **Softwares.jsx**: Adjusted the padding and text sizing of the skill badges to be slightly smaller and fluid (`text-xs md:text-sm`) and added `max-w-xl` to its container.
- **Global 25% Scale Reduction**: Reduced the locked root `html` font size in `index.css` from `16px` down to `12px`. Because TailwindCSS strictly utilizes `rem` units for nearly all typography, margins, padding, and max-widths, overriding this base size down by exactly 25% shrinks the entire UI layout and spacing uniformly without requiring individual component adjustments, providing the user with their explicitly requested 25% smaller aesthetic.
### Horizontal Scroll Mode Switching (May 1, 2026)
- **Feature**: Replaced the static mode toggle buttons with a "Dual-World" horizontal scroll interaction. 
- **Horizontal Snap Layout**: The root `Portfolio.jsx` now features a `snap-x snap-mandatory` horizontal container holding two full-screen slides: "Professional" on the left and "Creative" on the right. 
- **ModeContext Architecture**: Developed a new `ModeContext` provider and `useAppMode` hook. This allows rendering two instances of the same content tree side-by-side while forcing each to render with its own respective mode logic, bypassing the global store for rendering while still syncing state on scroll.
- **Minimalist Interaction**: Removed all visible mode indicators, toggle buttons, and hints. The interface is now completely clean, relying on intuitive gestures.
- **Mouse Drag Support**: Engineered a custom mouse-dragging scroll logic for PC users. Users can now click and drag the entire page horizontally to "peel" back one world and reveal the other.
- **Gesture-Driven Sync**: Native trackpad swipes and Shift + Mouse Wheel interactions remain supported, ensuring a seamless experience across all input devices without any persistent UI overlays.

### Email Update in Resume Generator (May 6, 2026)
- **Issue**: User requested to update the email address from `yvardhan_be21@thapar.edu` to `yashvardhan7749@gmail.com` in the Resume Generator section.
- **Resolution**: Updated `src\components\ResumeGeneratorModal.jsx` to reflect the new email address in both the `mailto` link and the display text within the generated PDF document.
- **Deployment**: Pushed the changes to GitHub `origin main` for production synchronization.


### LLM Direct Portfolio Update Guide & VPS Backend Migration Plan (December 19, 2026)
- **Prompt**: "in this project I want to do a few things. I want some way so that I can directly update the website using the chat here or some kind of LLM chat: either they make me a script or they can automatically do it somehow. I want it to do that for me. Maybe you can create a detailed doc on how we can achieve the first one sort of like a guide for the LLMs on how they can do it. Will it need an MCP server or can we just do it using something else, like making an API and sending a JSON which automatically updates the website, something like that? I want you to first plan it and then tell me what all will be required from my side. Also I would like to move it to my own VPS server (the backend)."
- **Change Summary**:
  - **Codebase & Backend Audit**: Audited all React pages, Zustand state (`src/store/useStore.js`), inline block architecture (`src/pages/DetailPage.jsx`), PDF resume generator (`src/components/ResumeGeneratorModal.jsx`), and Supabase integrations (`portfolio_data` table, `supabase.auth`, and `portfolio-assets` Storage bucket). Identified two cleanup targets for cutover: removing the hardcoded `ml-1`..`ml-5` override IIFE in `src/store/useStore.js` so the database becomes the true single source of truth, and replacing public anon-key write access with scoped server-side authentication.
  - **Created LLM Operating Guide (`docs/LLM_PORTFOLIO_UPDATE_GUIDE.md`)**: Authored a comprehensive schema and execution guide tailored for LLMs (Antigravity, ChatGPT, Claude, Gemini). Documented the Dual-Personality (`professional` vs. `creative`) voice rules, 6 critical UI/PDF invariants (strict string `id` matching for `/detail/:type/:id`, dual-mode object structure, `\n` bullet list formatting, the 4 valid PDF resume project categories, insertion ordering, and `detailBlocks`), complete JSON schemas for all 9 sections and all 6 rich detail block types, atomic JSON batch API payloads, CLI usage, and an 8-point pre-flight checklist.
  - **Created VPS Migration & API Plan (`docs/ARCHITECTURE_AND_VPS_MIGRATION_PLAN.md`)**: Designed a unified self-hosted VPS backend architecture (lightweight Node.js Fastify/Express + SQLite in WAL mode + Zod schema validation + local disk asset uploads + automatic pre-write version snapshots and 1-command rollback). Evaluated REST JSON API vs. MCP Server vs. one-off scripts, recommending the validated JSON REST API + OpenAPI spec + Antigravity Workspace Skill/CLI as the core foundation (with optional ~60-line MCP wrapper if ever needed for desktop apps), and outlined a 5-phase migration roadmap plus the checklist of VPS/domain requirements needed from the user.

### OVH VPS Readiness Audit & Koviad-Aligned Stack Finalization (`yashv.space`) (December 19, 2026)
- **Prompt**: User shared the newly purchased domain `yashv.space` and full OVH VPS host & Koviad Studio infrastructure details (`51.79.240.87`, `ubuntu`, `C:\Users\yashv\.ssh\koviad_vps_ed25519`, `cinecraft-nginx`, `node:20-alpine` + Express 4 + `multer` + file-backed JSON persistence + native Node `crypto`), asking to follow a similar lean stack and confirm whether everything is ready for full implementation and migration.
- **Change Summary**:
  - **Live Infrastructure & Data Audit (Read-Only)**:
    - Verified passwordless SSH connectivity to `ubuntu@51.79.240.87` using `C:\Users\yashv\.ssh\koviad_vps_ed25519`.
    - Inspected `cinecraft-nginx` (`/etc/nginx/nginx.conf` includes `/etc/nginx/conf.d/*.conf` and already serves `/.well-known/acme-challenge/` from `/var/www/certbot`), active Docker network `cinecraft-simple-vps_default`, and Koviad's `docker-compose.simple.yml` mounts so `portfolio-backend` (`127.0.0.1:5050`) and `yashv.space` Nginx vhost can integrate with zero downtime or collisions.
    - Queried live Supabase `portfolio_data` (`id = 1`) and confirmed all 9 sections are accessible and `0` external `supabase.co` Storage asset URLs exist in live content.
    - Checked DNS for `yashv.space` and `api.yashv.space`: found `yashv.space` currently resolves to registrar parking IP `162.255.119.163` (and `api.yashv.space` has no record yet), identifying the DNS `A` record update to `51.79.240.87` as the single external registrar step needed for Certbot SSL issuance.
  - **Updated Architecture & LLM Guide Docs**:
    - Updated `docs/ARCHITECTURE_AND_VPS_MIGRATION_PLAN.md` to match Koviad Studio's exact ultra-lean stack (`node:20-alpine` + Express 4 + `cors` + `multer` + `dotenv`, atomic file-backed JSON datastore + version snapshot backups in `/var/data/smart-portfolio`, native Node `crypto.scrypt` + HMAC tokens, zero extra DB daemons or native C++ build dependencies) and `yashv.space` / `api.yashv.space` Nginx + Certbot integration.
    - Updated `docs/LLM_PORTFOLIO_UPDATE_GUIDE.md` endpoint examples to reference `https://api.yashv.space`.

### Namecheap DNS Setup Guidance for `yashv.space` (December 19, 2026)
- **Prompt**: "I get it from Namecheap. Can you tell me exactly what I need to do?"
- **Change Summary**: Provided exact step-by-step Namecheap **Advanced DNS** instructions for `yashv.space` (verifying `Namecheap BasicDNS`, removing the default `@` URL Redirect and `www` `parkingpage.namecheap.com` CNAME records, and adding the three `A Record` entries for `@`, `www`, and `api` pointing to `51.79.240.87`). No code files modified in this turn.

### Full Implementation & Live Deployment: OVH VPS Backend + LLM Auto-Updater (`yashv.space`) (December 19, 2026)
- **Prompt**: "Continue. I have updated the things." (Following Namecheap DNS `A` record updates pointing `@`, `www`, and `api` of `yashv.space` to `51.79.240.87`).
- **Change Summary**:
  - **Lossless Supabase Data Export (`server/seed/portfolio.seed.json` & `src/data/initialData.js`)**:
    - Exported all 9 live sections (`aboutData`, `educationData`, `experienceData`, `academicProjectsData`, `personalProjectsData`, `extracurricularData`, `skillsData`, `softwaresData`, `blogData`) directly from Supabase `portfolio_data` (`id = 1`), merged the 5 `ml-1`..`ml-5` items previously hardcoded in `src/store/useStore.js`, normalized all item IDs to strings, and synced `src/data/initialData.js` as a clean baseline fallback.
  - **Koviad-Aligned Ultra-Lean Backend (`server/`)**:
    - Built `server/src/index.js`, `server/src/datastore.js`, `server/src/validator.js`, `server/src/auth.js`, `server/src/openapi.js`, and `server/src/set-password.js` on `node:20-alpine` + Express 4.21 + `cors` + `multer` + `dotenv` (zero external DB daemons or C++ native modules; **16.16 MiB** live idle RAM on VPS).
    - Implemented atomic write-then-rename JSON persistence (`/var/data/smart-portfolio/portfolio.json`) serialized by an async mutex, automatic pre-write version snapshots (`/var/data/smart-portfolio/versions/`, up to 100 versions) with 1-call `POST /api/portfolio/rollback`, native Node `crypto.scrypt` password hashing + HMAC-SHA256 admin session tokens + timing-safe `Bearer PORTFOLIO_LLM_API_KEY` verification + sliding-window rate limiters.
    - Implemented granular & batch LLM endpoints (`GET/PUT /api/portfolio`, `GET/PUT /api/portfolio/:section`, `POST /api/portfolio/:section/items`, `PATCH /api/portfolio/:section/items/:id`, `DELETE /api/portfolio/:section/items/:id`, `POST /api/portfolio/batch`, `POST /api/assets/upload` for multipart files and SSRF-guarded remote HTTPS URLs, `GET /openapi.json`, and `GET /api/llm-guide`) protected by strict dual-mode and schema validation.
  - **LLM CLI & Antigravity Workspace Skill (`scripts/portfolio_cli.mjs`, `.agents/skills/portfolio-updater/SKILL.md`, `AGENTS.md`)**:
    - Created zero-dependency `scripts/portfolio_cli.mjs` (`health`, `get`, `apply`, `add`, `patch`, `delete`, `upload`, `versions`, `rollback`) wired to gitignored local `.env` (`PORTFOLIO_API_URL=https://api.yashv.space`, `PORTFOLIO_LLM_API_KEY`).
    - Added `.agents/skills/portfolio-updater/SKILL.md` and `AGENTS.md` so any chat inside this repository automatically knows how to update `https://yashv.space` live without rebuilding the frontend.
    - Added `scripts/deploy_site.mjs` (`npm run deploy:site`) for 1-command static frontend deploys to `/var/data/smart-portfolio/site`.
  - **Frontend Cutover Off Supabase (`src/`)**:
    - Replaced `src/utils/supabase.js` and `@supabase/supabase-js` with `src/utils/api.js` (same-origin `/api` on `yashv.space`, `https://api.yashv.space` fallback on Netlify/localhost).
    - Refactored `src/store/useStore.js` (removed hardcoded `ml-1`..`ml-5` override), `src/App.jsx`, `src/pages/AdminLogin.jsx`, `src/pages/Portfolio.jsx`, and `src/pages/DetailPage.jsx`.
    - Added `src/components/LlmJsonModal.jsx` ("LLM JSON" button in the Admin floating bar) for pasting external web-LLM JSON patches and browsing/restoring version snapshots with inline UI confirmations. Removed legacy `window.confirm` browser dialogs across page components and updated `src/components/ResumeGeneratorModal.jsx` header link to `yashv.space`.
  - **Live OVH VPS Deployment (`51.79.240.87`)**:
    - Issued Let's Encrypt TLS certificate via `certbot --webroot -w /var/www/certbot` for `yashv.space`, `www.yashv.space`, and `api.yashv.space` (auto-renewing).
    - Built and started Docker container `portfolio-backend` (`127.0.0.1:5050`, `mem_limit: 256m`, `cpus: "0.4"`) on `cinecraft-simple-vps_default`.
    - Deployed production Vite `dist/` to `/var/data/smart-portfolio/site` and mounted `deploy/nginx/yashv.space.conf` + `/var/data/smart-portfolio/{site,uploads}` read-only into `cinecraft-nginx` with zero impact on Koviad Studio.

### GPU Background Jitter Fix & Mobile/Tablet Scroll-Snap Optimization (December 19, 2026)
- **Prompt**: "The background is jittery. Something is wrong with the background animation. It is jittering. Something is happening, like flashes of different shapes in the background. Gets okay for some time. Starts to happen again. Something is wrong. The website feels very slow and not very good to use, especially on tablets and phones. Please optimize it for the phone. On the phone it doesn't even snap in the center of the available space like it should. Background animation is too heavy or something. Please fix it."
- **Root Causes Identified**:
  1. **Background Shape Flashes & GPU Memory Overflow**: `liquidFlow` animated non-composited `border-radius` + `rotate(360deg)` on three `70vw–90vw` layers combined with `filter: blur(120px–140px)`, `mix-blend-multiply` / `mix-blend-screen`, and per-pixel `backgroundColor` interpolation on horizontal scroll. At ~45°/135° rotation angles, the expanded bounding boxes exceeded mobile/desktop GPU tile budgets, causing the compositor to intermittently drop the blur/blend pass and flash raw polygon/tile shapes.
  2. **Scroll Frame Drops on Mobile & Tablets**: All ~60 cards across both horizontal slides animated `filter: blur(8px)` → `blur(0px)` repeatedly on vertical scroll inside `WebkitMaskImage`-masked scroll containers while `scroll-smooth` conflicted with native touch momentum snapping.
  3. **Off-Center Snapping on Phones**: On `< lg` screens, `<header>` took `30vh` (overflowing internally) and `<main>` took `70vh` with asymmetric `pb-12`, while child cards forced `min-h-[90svh]` / `min-h-[100svh]` — making every snap target taller than its `70vh` scrollport so CSS `snap-center` could never center cards in the available space.
- **Change Summary**:
  - **Created GPU-Composited `src/components/LiquidBackground.jsx` & Updated `src/index.css`**: Replaced all `blur(120px–140px)`, `mix-blend-mode`, and animated `border-radius` blobs with pre-feathered radial gradients (`alpha → 0` at 70% radius) animated solely via compositor-only `transform: translate3d(...) scale(...)` and crossfaded via `opacity` between Professional and Creative palettes (`contain: strict`). Applied to both `src/pages/Portfolio.jsx` and `src/pages/DetailPage.jsx`.
  - **Dynamic Scrollport Measurement & Exact Center Snapping (`src/pages/Portfolio.jsx`, `src/index.css`)**: Replaced fixed `h-[30vh]` / `h-[70vh] pb-12` split with a compact `shrink-0` mobile/tablet header (including a 1-tap Pro/Creative mode pill and auto-tracking horizontal section quick-jump strip) above a `flex-1 min-h-0` `<main>` pane. Added a `ResizeObserver` setting `--pane-h` to `<main>`'s exact pixel height and `.snap-card` (`min-height: var(--pane-h); scroll-snap-align: center; scroll-snap-stop: always`) so every card locks to the exact geometric center of the available space across all phones, tablets, and desktops.
  - **Touch Gesture & Mouse Drag Isolation (`src/pages/Portfolio.jsx`)**: Removed global `scroll-smooth` fighting touch inertia, added `overscroll-y-contain` / `overscroll-x-contain` to prevent diagonal thumb drift, scoped section IDs per slide so nav jumps never cross slides, and added a 10px directional deadzone so desktop mouse drag only activates on intentional horizontal drags.
  - **60fps Section Card Optimizations (`About.jsx`, `Education.jsx`, `Experience.jsx`, `Projects.jsx`, `Extracurricular.jsx`, `Skills.jsx`, `Softwares.jsx`, `Blog.jsx`)**: Removed per-scroll `filter: blur(8px)` animations in favor of pure GPU `opacity` + `scale`, removed scrollport `WebkitMaskImage`, added `loading="lazy" decoding="async"` on imagery, fixed broken `document.getElementById('content')` project chevron scrolling, and tuned mobile spacing (`2x2` compact grid in `Skills`, full-width mobile cards in `Experience`, capped mobile image height in `Projects`, tighter gaps in `Education`) so every card fits comfortably inside the mobile scrollport. Deployed built `dist/` live to `https://yashv.space`.

### Git Sync & Production Push to `origin main` (December 19, 2026)
- **Prompt**: "You push the changes."
- **Change Summary**: Synced `package-lock.json` with `package.json` (after removing `@supabase/supabase-js`) so Netlify's `npm ci` pipeline stays green, verified `.env` secrets remain gitignored, staged all VPS backend (`server/`, `deploy/`), LLM updater tooling (`docs/`, `scripts/`, `.agents/`, `AGENTS.md`), and GPU/mobile-optimized React frontend changes, committed, and pushed to GitHub `origin main`.

### Blog Editorial Layout, Mode-Button Removal & Mobile Hero/Scroll Cue Polish (December 19, 2026)
- **Prompt**: User reported that blog posts looked pushed to the center with titles stuck on the left, asked to remove Pro/Creative toggle buttons in blog posts and mobile mode (making Creative mode strictly accessible via horizontal scrolling), requested a larger `Yash Vardhan` heading on mobile, and asked for mobile navigation to display only the active section starting from `About` (progressing through `Education`, `Experience`, `Academic Projects`, etc.) with a subtle peek of the next topic and an animated up/down scroll arrow cue.
- **Change Summary**:
  - **Blog & Detail Page Redesign (`src/pages/DetailPage.jsx`)**: Replaced the cramped 50/50 vertically centered layout for blog posts (`type === 'blog'`) with a clean, top-aligned single-column editorial layout (`max-w-3xl` article header with badge, date, title, excerpt, tags, optional cover image, divider, and top-down content blocks). Also aligned non-blog detail pages cleanly from the top (`lg:items-start`, `lg:sticky lg:top-16`) instead of floating vertically via `my-auto`, and removed both mobile and desktop Pro/Creative mode toggle buttons completely.
  - **Mobile Hero, Active-Only Section Tracker & Scroll Cue (`src/pages/Portfolio.jsx`, `src/index.css`)**:
    - Removed the top-right mobile Creative/Pro mode button completely so Creative mode is exclusively triggered by horizontal scrolling/dragging.
    - Increased the mobile `Yash Vardhan` heading size from `text-2xl sm:text-3xl` to `text-4xl sm:text-5xl`.
    - Replaced the multi-pill mobile nav bar with a minimalist active-only section indicator (`━━ ABOUT` transitioning smoothly via `AnimatePresence` to `EDUCATION` → `EXPERIENCE` → `ACADEMIC PROJECTS` → etc. as the user scrolls) paired with a subtly faded peek of the next section title and a GPU-composited bouncing `animate-scroll-bob` arrow cue both on the section header and floating cleanly at the bottom of the mobile scroll pane (flipping to an up-arrow at the bottom).
  - **Deployment**: Rebuilt production `dist/` and deployed live to `https://yashv.space`, then committed and pushed to GitHub `origin main`.

### Detail Split-Layout Restore, Mobile Section Navigator & Static V Arrows (December 20, 2026)
- **Prompt**: User asked to restore the blog/detail page split (title column on the left, content on the right) with the title column centered in the vertical space (not horizontally); make the mobile `Yash Vardhan` heading bigger with more top spacing; show the previous and next sections (small, grayed, gradient-faded) above and below the active section on mobile, with a tap opening the full section list; add a gap between the subtitle and this navigator; replace the scroll cue with a simple static `V` arrow directly below every card (also on desktop for all cards); and replace "Minor in CSE" with "AI & ML".
- **Change Summary**:
  - **`src/pages/DetailPage.jsx`**: Removed the single-column editorial blog layout and the separate top-aligned detail layout. All detail pages (including blog posts) now share one split layout: the left title column (back button, badge, title, subtitle, date, description, tags) is vertically centered on desktop using `my-auto` inside an `overflow-y-auto` full-height column (safe on short screens), and the right content column scrolls independently with blocks centered via `my-auto` as before. Optional blog cover images render at the top of the right column. On mobile the columns stack (title on top, content below).
  - **`src/pages/Portfolio.jsx`**: Changed the subtitle to `Mechanical Engineer | AI & ML` (mobile and desktop). Enlarged the mobile heading to `text-5xl sm:text-6xl`, added top spacing (`pt-[max(3rem,env(safe-area-inset-top))] sm:pt-14`), and added a gap (`mt-3` subtitle, `mt-7 sm:mt-8` navigator). Added a `MobileSectionNav` component that shows the previous section above and the next section below the active one, in small grayed text with a slight blur and a gradient mask fade. Tapping it opens a dropdown listing all sections; picking one scrolls there and a backdrop tap closes it. Removed the floating bottom arrow and the bouncing chevrons. Section jumps now use the rect-based `scrollPaneToElement` helper, and the scroll pane is tagged `data-scroll-pane`.
  - **`src/components/NextCardArrow.jsx` (new)**: A static, non-animated `V` chevron that scrolls the pane to center the next `.snap-card`. Added directly below every card in `About.jsx`, `Education.jsx`, `Experience.jsx`, `Projects.jsx` (replacing the old desktop-only up/down chevrons), `Extracurricular.jsx`, `Skills.jsx`, `Softwares.jsx`, and `Blog.jsx` (hidden on the final post), on all screen sizes.
  - **`src/index.css`**: Removed the unused `scrollBob` animation.
  - Built and deployed `dist/` to `https://yashv.space`, then committed and pushed to GitHub `origin main`.

### Multi-Project VPS Hosting & `Realtime_MCQ_Solver_Webpage` Integration Feasibility Audit (December 28, 2026)
- **Prompt**: User asked whether separate projects (currently on Netlify/Supabase or local, starting with `C:\Users\yashv\Documents\Projects\Realtime_MCQ_Solver_Webpage`) can be integrated onto the same VPS (`51.79.240.87`) and domain (`yashv.space`), whether it is a good idea, and how to integrate `Realtime_MCQ_Solver_Webpage`.
- **Change Summary**:
  - Audited `C:\Users\yashv\Documents\Projects\Realtime_MCQ_Solver_Webpage` (`package.json`, `vite.config.ts`, `project_context.md`, `src/App.tsx`). No code files modified.
  - Identified that `Realtime_MCQ_Solver_Webpage` is a React 19 + Vite 7 + TypeScript static frontend using `getUserMedia` (requires HTTPS), OCR.space (currently hardcoded key in `src/App.tsx`), and a Vite dev-only proxy `/ollama` → `http://127.0.0.1:11434` (`glm-5:cloud`).
  - Recommended keeping each project in its own separate Git repo and integrating at the Nginx routing layer on `51.79.240.87` (using subpaths like `https://yashv.space/mcq/` for lightweight static demos with zero DNS/SSL changes, or subdomains like `https://<app>.yashv.space` for full-stack apps), and replacing the local-only `/ollama` Vite proxy with a rate-limited server-side LLM/OCR proxy (e.g. Groq API already on the VPS, Ollama Cloud API, or Gemini) so keys stay hidden and camera + solving work live from any phone.

### Integrated & Deployed `Realtime_MCQ_Solver_Webpage` at `https://yashv.space/mcq-solver/` (December 28, 2026)
- **Prompt**: User requested hosting `Realtime_MCQ_Solver_Webpage` on the same `yashv.space` domain under a `/MCQ Solver` path and provided their Groq API (`https://api.groq.com/openai/v1`) and Kie.ai API (`https://api.kie.ai`) keys.
- **Change Summary**:
  - **VPS Backend MCQ Proxy (`server/src/mcq.js`, `server/src/index.js`, `server/.env.example`)**: Added rate-limited (`20 req/min` per IP) `POST /api/mcq/ocr` (proxying to OCR.space using server-side `OCR_SPACE_API_KEY`) and `POST /api/mcq/solve` (using Groq `llama-3.3-70b-versatile` as primary with automatic fallback to Kie.ai `deepseek-v4-1-flash`). Stored `GROQ_API_KEY`, `KIE_API_KEY`, and `OCR_SPACE_API_KEY` exclusively in `/home/ubuntu/smart-portfolio/server/.env` (mode `600`, never committed to Git) and rebuilt `portfolio-backend`.
  - **Nginx Multi-App Subpath Hosting (`deploy/nginx/yashv.space.conf`, `scripts/deploy_mini_app.mjs`)**: Added `location /mcq-solver/` serving `/var/data/smart-portfolio/apps/mcq-solver/` plus case-insensitive redirects from `/mcq`, `/MCQ Solver`, and `/MCQ-Solver` → `/mcq-solver/`. Created reusable `scripts/deploy_mini_app.mjs` for 1-command static deploys of future mini-projects under `yashv.space/<slug>/`, uploaded the built MCQ Solver `dist/`, and reloaded `cinecraft-nginx`.
  - **MCQ Solver Frontend Updates (`C:\Users\yashv\Documents\Projects\Realtime_MCQ_Solver_Webpage`)**: Configured `base: '/mcq-solver/'` in `vite.config.ts`, removed the hardcoded OCR.space API key and local `/ollama` proxy from `src/App.tsx`, wired OCR and solving to `/api/mcq/ocr` and `/api/mcq/solve`, added a `← yashv.space` link, fixed an unused `StrictMode` import in `src/main.tsx`, and built `dist/`.

### Overhauled `Realtime_MCQ_Solver_Webpage` (`/mcq-solver/`): Settle-OCR, AR Calibration, Non-MCQ + Comprehension Memory & Kie.ai Consent/Vision Tiers (December 28, 2026)
- **Prompt**: User reported poor OCR text collection, misaligned AR tracing, sluggish real-time answer display, and `Kie.ai error: Unexpected token 'e', "event: res"...` in logs; requested full support for non-MCQ questions, reading-comprehension passage context memory, smart workload sharing between free Groq and Kie.ai, an explicit Kie.ai consent toggle + model/tier selector showing live Kie.ai credits, a real-time credit counter in the corner, direct screenshot Vision vs cheap/free OCR modes, and a Quick Copy button in the Debug Log.
- **Root Causes Fixed**:
  1. `llama-3.3-70b-versatile` was deprecated on Groq (upgraded to live `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, and `openai/gpt-oss-20b`), and Kie.ai `/openai/v1/responses` defaulted to SSE streaming without `stream: false` and required IPv4 (`dns.setDefaultResultOrder('ipv4first')`) to match the VPS IP whitelist.
  2. Old camera loop ran `getUserMedia` at default blurry VGA without HD constraints and triggered OCR *during* motion (`MAD > 6%`), capturing motion-blurred headers instead of waiting for the frame to stabilize.
  3. AR `<canvas>` stretched across `100% × 100%` without accounting for `<video object-fit: contain>` letterboxing or OCR.space `scale=true` upscaled coordinates.
- **Change Summary**:
  - **VPS Backend (`server/src/index.js`, `server/src/mcq.js`)**: Enforced `ipv4first` DNS resolution and `10mb` JSON limit; added `GET /api/mcq/kie-status` returning live Kie.ai credits (`GET /api/v1/chat/credit`) and curated Free/Mid/High models; upgraded `POST /api/mcq/ocr` (Engine 2 + Engine 1 fallback + coordinate bounds); and upgraded `POST /api/mcq/solve` with strict `kieConsent` gating (0 Kie credits spent unless explicitly enabled by user), Free Groq mode, Smart Hybrid mode (Groq free triage & passage extraction -> Kie.ai only on real questions), and Direct Screenshot Vision mode (`gpt-5.6-luna`, `gpt-6.1-terra`, `gpt-6.2-sol`, `claude-sonnet-5-6`, `claude-opus-5-6`) via ephemeral auto-deleted `/uploads/tmp_mcq/` frames.
  - **MCQ Solver Frontend (`Realtime_MCQ_Solver_Webpage/src/App.tsx`, `ResultPanel.tsx`, `KieConfigModal.tsx`)**: Added 1080p continuous-autofocus camera capture, Focus Box ROI cropping with contrast enhancement, Motion-then-Settle stabilization + instant `Snap` button, sub-pixel letterbox-calibrated AR bounding boxes + floating non-MCQ AR HUD banner, automatic & manual Reading Comprehension Context Memory + 3-turn Q&A history, top-corner real-time Kie.ai credit pill + Kie toggle opening `KieConfigModal`, 1-tap Copy Answer, and 1-tap Copy Logs in the Debug Log bar. Deployed live to `https://yashv.space/mcq-solver/`.

### Fast Steady-Camera Question-Change Detection & Full-Text Multi-Line AR Bounding Boxes (`/mcq-solver/`) (December 28, 2026)
- **Prompt**: User noted that when the camera is held steady and the question changes on screen, detection was slow or sometimes missed that the question changed, and that the AR highlight box was drawing a fixed-size box instead of wrapping the entire question/answer text.
- **Change Summary**:
  - **1:1 Pixel-Exact OCR Coordinates (`server/src/mcq.js`, `Realtime_MCQ_Solver_Webpage/src/App.tsx`)**: Pre-sized ROI captures to `1100–1440px` on the client `<canvas>` and switched OCR.space to `scale: 'false'` (with `scale: 'true'` fallback flag), eliminating unknown server-side rescaling multipliers. Added `questionVerbatimLines` and full multi-line `optionMatch` extraction to the solver JSON schema.
  - **8×6 Tile-Grid + Text-Edge Change Detector & 0ms Steady Trigger (`App.tsx`)**: Replaced global-only `36×36` MAD (which diluted localized text changes across 85%+ uniform screen/paper background) with a `72×48` (`8×6` tile grid) luminance + Sobel stroke-edge detector running every `160ms`. When localized text tiles change while the camera is already stabilized, the pipeline now fires with `0ms` settle delay (`650ms` cooldown) and clears stale AR boxes immediately; added a `2.8s` subtle-edge heartbeat check and exam-chrome-stripped text comparator (including digit/number diffing).
  - **Multi-Line Union AR Bounding Boxes + Live Micro-Shift Tracking (`App.tsx`)**: Implemented `findFullOptionBox` and `findFullQuestionBox` to absorb same-row option markers (`B)`) and all wrapped continuation lines into full-text union bounding rectangles covering the entire answer option (emerald glow) and question stem (dashed cyan tracking frame), plus parallel 1:1 OCR during Kie Vision solves (`Promise.all`) so Vision mode also gets full word-level bounding boxes, and 2D sub-tile translation estimation so boxes glide smoothly with slight hand drift.

### Replaced Rate-Limited Cloud OCR with Unlimited Local VPS Tesseract 5 LSTM + Adaptive Dark-Mode Preprocessing (December 28, 2026)
- **Prompt**: User pasted Debug Report showing `❌ Solver pipeline error: OCR.space returned HTTP 429` during continuous Free Groq scanning.
- **Change Summary**:
  - **Native C++ Tesseract 5 LSTM inside `portfolio-backend` (`server/Dockerfile`, `server/src/mcq.js`)**: Installed `tesseract-ocr` and `tesseract-ocr-data-eng` in the `node:20-alpine` container (`OMP_THREAD_LIMIT=1`, `0 MB` idle RAM) and made `runLocalTesseractOcr` (`--oem 1 --psm 6 tsv`) the primary unlimited local OCR engine (~0.35s per cropped frame, exact 1:1 TSV word/line pixel coordinates, zero external rate limits). Demoted `OCR.space` to an optional low-confidence boost wrapped in a 4-minute `429` circuit-breaker that silently falls back to local Tesseract so `HTTP 429` can never surface or interrupt scanning again.
  - **Adaptive Contrast & Dark-Mode Auto-Inversion (`Realtime_MCQ_Solver_Webpage/src/App.tsx`)**: Added percentile histogram stretching (`[p5..p95] -> [0..255]`) and automatic dark-background inversion (`median < 118`) on the client OCR capture canvas so dark-mode monitors and unevenly lit pages convert cleanly to sharp dark-text-on-white for Tesseract 5 LSTM, plus a 3s transient error backoff guard.


### Fixed `/mcq-solver/` AR Tracking Boxes: Competitive Line Assignment, Safe RoundRect & Reticle Alignment (December 28, 2026)
- **Prompt**: "The question and answer tracking box thing is still not working properly. If you can fix it please fix it or just let it be like it was earlier."
- **Change Summary**:
  - Updated `C:\Users\yashv\Documents\Projects\Realtime_MCQ_Solver_Webpage\src\App.tsx` (no backend changes):
    - Replaced `ctx.roundRect(...)` with a compatible `rrect` (`moveTo`/`arcTo`) helper for Safari/WebView safety.
    - Removed `estimateNormalizedShift` and `shiftNormX`/`shiftNormY` drift tracking; now hides AR boxes during camera motion (`drawOverlay(null)`) and triggers text changes directly on `8×6` tile edge/gray MAD and global MAD deltas.
    - Split horizontally merged Tesseract lines in `enrichOcrLines` when word gap exceeds `2.2×` median word height so side-by-side options separate cleanly.
    - Replaced `findFullOptionBox` and `findFullQuestionBox` with competitive line assignment (`STOPWORDS`, `contentTokens`, `parseOptions`, `computeOverlayBoxes`) requiring `bestScore >= 0.45` and `>= 0.10` margin over the runner-up; stored `detectedQuestion` on `CachedOverlay` and removed stale `questionText` from `executePipeline`.
    - Aligned the Focus ROI reticle with the letterboxed `<video>` rect via `videoBox` state (`loadedmetadata` + `resize` listeners), and updated the `Snap` button to pass the current `FrameFingerprint` into `executePipeline(true, fp)`.
  - Rebuilt (`npm run build` clean) and deployed `dist/` live to `https://yashv.space/mcq-solver/`.


### Password Protection Added to `/mcq-solver/` & `/api/mcq/*` (January 2, 2027)
- **Prompt**: User asked how `Realtime_MCQ_Solver_Webpage` is integrated with `yashv.space`, whether we can publish a blog post linking to it, how the LLM/chatbot portfolio updater works (MCP vs API vs JSON paste), and requested adding email + password protection to the MCQ Solver so others cannot spend API credits.
- **Change Summary**:
  - **Server-side auth (`server/src/index.js`)**: Changed `app.use('/api/mcq', createMcqRouter())` to `app.use('/api/mcq', requireWriteAuth, createMcqRouter())`, gating `/api/mcq/kie-status`, `/api/mcq/ocr`, and `/api/mcq/solve` behind the existing `scrypt` + HMAC-SHA256 admin session cookie (`yp_admin_session`), `Authorization: Bearer <token>`, or `PORTFOLIO_LLM_API_KEY`. Reuses the existing `yashv.space/signin` credentials (`yashvardhan7749@gmail.com`) and existing Nginx (`5r/m`) + Express (`12 req/15m`) brute-force rate limiters.
  - **VPS deploy & live API check**: Uploaded `server/src/index.js`, rebuilt/restarted `portfolio-backend` via Docker Compose, and confirmed unauthenticated requests to `/api/mcq/kie-status`, `/api/mcq/ocr`, and `/api/mcq/solve` all return HTTP `401`.
  - **MCQ Solver frontend (`Realtime_MCQ_Solver_Webpage`)**: Added `src/utils/auth.ts`, `src/components/LoginGate.tsx`, updated `vite.config.ts` (`/api` dev proxy), and wrapped `src/App.tsx` with session verification, `401` expiry redirect, `Sign Out` button, and camera deferral until authenticated. Deployed `dist/` live to `https://yashv.space/mcq-solver/`.