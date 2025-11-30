# Playbook Canvas & Agents

Capture project context, craft prompts, and compare multiple LLMs to build better playbooks.

## Charter & Goals
- Provide a structured “Playbook Canvas” to keep problem context, constraints, and decisions clear.
- Let teams run a single prompt across primary + secondary LLMs, compare outputs, and capture extras.
- Make enhanced answers repeatable and auditable via saved favorites and templates.
- Stay privacy-safe: server-side LLM calls only, single OpenRouter key.

## License
Apache License 2.0. See `LICENSE`.

## Contributors
- Core dev: You (repo owner).  
- Want to help? See **Contributing** below.

## Stack
- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Prisma ORM (SQLite by default; Postgres-ready)
- OpenRouter via official OpenAI client (server-side only)

## Quickstart
1) Install deps  
   ```bash
   npm install
   ```
2) Env  
   - Copy `.env.example` → `.env`  
   - Set `OPENROUTER_API_KEY` (required)  
   - `DATABASE_URL` defaults to `file:./dev.db`
3) DB setup  
   ```bash
   npx prisma migrate dev --name init
   node prisma/seed.js
   ```
   (If migrations are blocked, apply `prisma/migrations/0001_init` + `0002_favorite_answers` SQL manually, then seed.)
4) Dev server  
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Features
- Projects landing page + progress snapshot
- Canvas whiteboard: Problem/Context, Constraints, Examples, Solution Sketches, Questions/Risks, Decisions
- Notes with statuses (includes OUT_OF_SCOPE)
- Prompt generator with categories (Plan, Architecture, Tests, Critique, General) and templates
- Multi-model runs (primary + secondaries), per-call status/duration, extra suggestions, enhancement pass
- Favorites: save enhanced answers per project
- Templates manager (`/templates`) and Model settings (`/settings/models`) with inline model test dialog

## OpenRouter usage
- Single `OPENROUTER_API_KEY` for all calls, server-side only (`lib/openrouter.ts`, baseURL `https://openrouter.ai/api/v1`).
- Seeded model defaults: `openai/gpt-5.1` (primary), `google/gemini-3-pro-preview`, `moonshotai/kimi-k2`.

## To‑Do (✓ = done, ☐ = todo)
- ✓ Canvas sections/notes CRUD
- ✓ Prompt templates (Plan, Architecture, Tests, Critique, General)
- ✓ Multi-model run with per-call status + extras + enhancement
- ✓ Favorites for enhanced outputs
- ✓ Model tester modal
- ☐ Pagination/search for projects/templates
- ☐ Export/import templates and favorites
- ☐ Role-based access / auth plug-in

## Contributing
- Fork, create a feature branch, add tests where reasonable, open a PR.
- Please include context in PR descriptions and keep UI changes consistent with existing patterns.
- Issues/ideas welcome via repo issues (bugs, feature requests, UX polish).

## Community Standards
- Be respectful and concise in issues/PRs.
- Prefer privacy-friendly defaults; do not log API keys.
