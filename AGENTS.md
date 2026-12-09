<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# FITSOL Web Lab: agent instructions

Shared by Claude Code (via CLAUDE.md) and Codex. Change rules here only.

## Scope
Training lab for the FITSOL Engineering Academy (week 1, 7–11 Dec 2026): a responsive booking
prototype that grows into Project 1, FITSOL Service Booking. Specs live in `docs/`.

## Stack
TypeScript, Next.js (App Router, `src/` dir), React, Tailwind CSS, Zod, Vitest 4 + React Testing
Library (jsdom), PostgreSQL 18 (Docker) + Prisma 7. Planned: shadcn/ui, Playwright.

## Commands
- `npm run dev`: dev server on http://localhost:3000
- `npm run lint`: ESLint
- `npm run typecheck`: `next typegen && tsc --noEmit` (generates route types like `LayoutProps` first)
- `npm run build`: production build
- `npm test`: Vitest. `unit` project (jsdom) plus `db` project (`*.db.test.ts`, real Postgres,
  `TEST_DATABASE_URL`, run one file at a time). Needs `npm run db:up` first. Playwright still to be added
- `npm run db:up` / `db:down`: start/stop local Postgres (`compose.yaml`, reads `.env.local`)
- `npx prisma migrate dev --name <change>`: change the schema; commit the migration folder
- `npm run db:seed`: load synthetic demo data (wipes booking data in the dev database)

Database rules: all access goes through `src/server/booking-store.ts`. Never edit an applied
migration; add a new one. Never point tests or `db:reset` at anything but a local database.

Run lint, typecheck and build before saying a change is done, and report their real output.
CI (`.github/workflows/ci.yml`) runs `npm ci`, lint, typecheck, test (with a Postgres service
container) and build on every PR and on pushes to master; any failure fails the check.

## Coding style
- Strict TypeScript; no `any` without a comment explaining why.
- Small components in `src/components`, routes in `src/app`.
- Every screen handles loading, empty, error and success states.
- Accessible markup: labels on inputs, visible focus, semantic elements. Target WCAG 2.2 AA.

## Security boundaries
- Synthetic data only. No real customer data, credentials or contracts in code, prompts or commits.
- Secrets go in `.env.local` (git-ignored); document variable names in `.env.example`.
- Validate input on the server; enforce permissions on the server, never only in the UI.
- Never disable safeguards, bypass permissions or run destructive commands to fix a dev problem.

## Workflow and approvals
- One issue per feature branch; small diffs; one writing agent per branch at a time.
- The other agent reviews the diff without editing it.
- Manager approval needed for: new paid services or accounts, new dependencies with licences or
  costs, deployment beyond approved staging, any use of real data.
- Handover notes: issue ID, branch, changed files, commands run and results, known failures,
  security risks, next step.
