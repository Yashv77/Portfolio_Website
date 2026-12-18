---
name: portfolio-updater
description: Add, edit, reorder, delete, or roll back content and media on Yash Vardhan's live portfolio website (yashv.space) via the atomic VPS JSON API and scripts/portfolio_cli.mjs. Use whenever the user asks to add/update/remove a project, experience, blog post, skill, software, education entry, extracurricular activity, about bio, or detail page block on the website.
---

# Live Portfolio Content Updater (`yashv.space`)

Whenever the user asks to add, edit, reorder, or remove content on their portfolio website (**without** changing React component layouts/styles), update the live VPS datastore directly instead of editing hardcoded React files.

## Mandatory Procedure

1. **Read the Schema & Voice Guide First**:
   - Read [`docs/LLM_PORTFOLIO_UPDATE_GUIDE.md`](../../../docs/LLM_PORTFOLIO_UPDATE_GUIDE.md) for all 9 section schemas, all 6 `detailBlocks` types, and Yash's dual-personality (`professional` + `creative`) voice rules.

2. **Inspect Current Live Section Before Mutating**:
   ```bash
   node scripts/portfolio_cli.mjs get <sectionName>
   ```
   *(Valid sections: `aboutData`, `educationData`, `experienceData`, `academicProjectsData`, `personalProjectsData`, `extracurricularData`, `skillsData`, `softwaresData`, `blogData`.)*

3. **Upload Any Images or PDFs First (Zero Frontend Rebuild Required)**:
   - If the update includes a local screenshot, AI-generated project thumbnail, or PDF report, upload it to the VPS first:
     ```bash
     node scripts/portfolio_cli.mjs upload <path-to-file-or-https-url> --folder images
     ```
   - Use the returned `"url"` (`https://yashv.space/uploads/...`) inside `imageUrl`, `coverImage`, or `detailBlocks`.

4. **Enforce All 6 Invariants in Your JSON Payload**:
   - Every dual-mode field (`title`, `description`, `excerpt`, `aboutData`, `skillsData[i].items`) **must** include both `professional` and `creative` keys matching Yash's voice.
   - Every item `id` and `detailBlocks[i].id` **must** be a non-empty `string` (never a number).
   - Project `category` **must** be one of `"Mechanical"`, `"Web Dev"`, `"Data Analysis"`, or `"Data Science"`.
   - Separate bullet points in `description` with `\n` (2–4 crisp points on the card; put long essays/diagrams inside `detailBlocks`).

5. **Apply Atomically via `portfolio_cli.mjs`**:
   - Write a temporary batch JSON file (or pipe via stdin `-`) and execute:
     ```bash
     node scripts/portfolio_cli.mjs apply <patch.json>
     ```
   - Clean up any temporary scratch JSON file after the command succeeds.
   - If an edit ever needs to be undone:
     ```bash
     node scripts/portfolio_cli.mjs rollback
     ```

## When React UI / Layout Code Changes Are Requested
If the user modifies actual `.jsx` / `.css` source files (not just portfolio data), rebuild `dist/` and sync to `/var/data/smart-portfolio/site/` on `ubuntu@51.79.240.87` using `npm run deploy:site` (or `git push` if also syncing Netlify).
