# FITSOL Web Lab

Week 1 training lab for the FITSOL Engineering Academy: a responsive service-booking prototype
built with Next.js, TypeScript and Tailwind CSS. Synthetic data only.

## Run locally
Needs Node 24 and Docker Desktop (running).
```
npm install                  # also generates the Prisma client
cp .env.example .env.local   # then set a long random POSTGRES_PASSWORD and use it in both URLs
npm run db:up                # Postgres 18 in Docker, on 127.0.0.1:5432
npx prisma migrate dev       # create the tables
npm run db:seed              # synthetic demo data
npm run dev                  # http://localhost:3000
```
Other database commands: `npm run db:down` (stop), `npm run db:studio` (browse the data),
`npm run db:reset` (drop, re-migrate and re-seed the dev database).
Seed, reset and the tests only ever run against a local database (see `docs/architecture.md`).

## Checks
```
npm run lint
npm run typecheck
npm run build
npm test          # needs the database container running (uses the separate _test database)
```

## Docs
- `docs/roadmap.md`: the full 90-day plan (phases, repos, gates, approvals needed)
- `docs/daily-log/`: detailed log, one file per day (template in `_template.md`)
- `setup.md`: tool versions and verification evidence
- `docs/brief.md`, `docs/architecture.md`, `docs/design.md`, `docs/test-plan.md`,
  `docs/release.md`, `docs/learning-log.md`
- `AGENTS.md` (shared agent rules) and `CLAUDE.md` (imports AGENTS.md)

## Status
- Task-list lab at `/tasks` (add, complete, delete, filter, search; saved in localStorage).
- Booking dashboard: `/` (overview), `/services`, `/bookings`, `/bookings/new`, plus
  `GET /api/services`, `GET /api/slots`, `GET|POST /api/bookings`. Data is synthetic and held in
  PostgreSQL via Prisma; the database itself blocks double bookings.
- 121 tests (34 of them against a real Postgres test database).
