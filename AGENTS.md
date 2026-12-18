# Portfolio Website (`yashv.space`) — Agent Guidelines

- **Live Content Updates (Projects, Experience, Blog, Skills, Softwares, About, Education, Extracurricular)**:
  - Read [`docs/LLM_PORTFOLIO_UPDATE_GUIDE.md`](./docs/LLM_PORTFOLIO_UPDATE_GUIDE.md) and use `node scripts/portfolio_cli.mjs` (documented in `.agents/skills/portfolio-updater/SKILL.md`) to push validated JSON updates directly to the live VPS API (`https://api.yashv.space`).
  - Always provide **both** `professional` and `creative` mode copy, keep all `id` values as strings, and use one of the 4 resume categories (`Mechanical`, `Web Dev`, `Data Analysis`, `Data Science`) for projects.
- **UI Safety Rule**: Never use browser `window.alert()`, `window.confirm()`, or `window.prompt()` anywhere in React components; always use inline React UI confirmations/banners.
