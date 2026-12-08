# FITSOL Web Lab

Week 1 training lab for the FITSOL Engineering Academy: a responsive service-booking prototype
built with Next.js, TypeScript and Tailwind CSS. Synthetic data only.

## Run locally
```
npm install
cp .env.example .env.local   # fill in values when a database is added
npm run dev                  # http://localhost:3000
```

## Checks
```
npm run lint
npm run typecheck
npm run build
npm test
```

## Docs
- `docs/roadmap.md`: the full 90-day plan (phases, repos, gates, approvals needed)
- `setup.md`: tool versions and verification evidence
- `docs/brief.md`, `docs/architecture.md`, `docs/design.md`, `docs/test-plan.md`,
  `docs/release.md`, `docs/learning-log.md`
- `AGENTS.md` (shared agent rules) and `CLAUDE.md` (imports AGENTS.md)

## Status
Task-list lab built (add, complete, delete, filter, search; saved in localStorage) with 41 tests. Booking features are not built yet.
