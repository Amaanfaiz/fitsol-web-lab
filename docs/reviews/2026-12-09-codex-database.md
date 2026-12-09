# Codex review: database (feat/database)

Date: 9 Dec 2026. Reviewer: Codex CLI 0.174.0, `codex exec -s read-only` on
`git diff master...feat/database` (package-lock and logs excluded). Codex could read the repo,
including the generated Prisma client, but not edit it.

## Findings (verbatim)

1. **High — Destructive commands accept remote database targets.** The test setup checks only the `_test` suffix, and 
the seed and reset commands use the configured `DATABASE_URL` without checking the target. If a developer inherits a 
shared database URL, `npm test` can wipe and reseed that database when its name ends in `_test`. `npm run db:seed` can 
wipe a shared database immediately, and `npm run db:reset` can reset it after confirmation. Validate the effective 
connection target before migrations or deletes. Allow only the expected local or CI host and the exact database name 
for each command, and run the destructive commands with a dedicated database role. Locations 
[`test/db-global-setup.ts:14`](test/db-global-setup.ts:14), 
[`prisma/seed.ts:8`](prisma/seed.ts:8), 
[`package.json:18`](package.json:18).

2. **Medium — Validated input can fail at the database and return HTTP 500.** The name and notes schemas accept an 
embedded NUL, which PostgreSQL rejects in character columns. A booking with otherwise valid fields and an embedded NUL 
in its notes passes Zod, aborts the transaction, and returns 500. Reject NUL in database-bound text fields during 
validation and add a route test that expects a field-level 400. Locations 
[`src/lib/booking.ts:105`](src/lib/booking.ts:105), 
[`src/lib/booking.ts:124`](src/lib/booking.ts:124), [PostgreSQL 
18 character types](https://www.postgresql.org/docs/18/datatype-character.html).

3. **Medium — The documented reset leaves the service catalog empty.** `db:reset` runs only `prisma migrate reset`. 
Prisma 7 requires an explicit seed command, so following the README’s reset instructions leaves users unable to book 
until they seed again. Have the guarded reset run `prisma db seed` after a successful migration, or document the two 
commands separately. Locations 
[`package.json:18`](package.json:18), 
[`README.md:17`](README.md:17), [Prisma 7 seeding 
documentation](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding).

4. **Low — A service deleted during booking creation produces HTTP 500.** The service lookup happens before the 
transaction. If an unbooked service is deleted in Prisma Studio between the lookup and the insert, the foreign key 
rejects the insert and the handler returns 500. Map the booking-to-service foreign-key violation to `unknown_service` 
so this race returns the documented 404. Location [`src/server/booking-store.ts:125`](C:/Users/amanf/OneDrive/Desktop/f
itso/fitsol-web-lab/src/server/booking-store.ts:125).

5. **Low — An unrelated uniqueness failure is reported as a taken slot.** `isSlotClash` treats every Prisma `P2002` as 
a collision on the active-slot index. If a generated booking ID collides with an existing primary key while the 
requested slot is free, the API returns a misleading 409. Match the active-slot constraint specifically and handle a 
booking-ID collision separately. Location [`src/server/booking-store.ts:109`](C:/Users/amanf/OneDrive/Desktop/fitso/fit
sol-web-lab/src/server/booking-store.ts:109).

6. **Low — Seeding on Sunday creates a confirmed booking on a closed day.** `openDaysFrom(today, 0)` returns `today` 
directly, so the same-day backup fixture lands on Sunday when seeded that day. The database tests pin a Tuesday and 
miss the case. Move the same-day fixture to the next opening day when today is closed, and add a Sunday fixture test. 
Locations [`prisma/seed-data.ts:25`](prisma/seed-data.ts:25), 
[`prisma/seed-data.ts:35`](prisma/seed-data.ts:35).

**Verdict — Request changes before merge.**

## Triage

| # | Severity | Decision | Fix | Tests |
|---|----------|----------|-----|-------|
| 1 | High | Accepted | `prisma/db-guard.ts`: tests, seed and reset run only on a **local** host and the **exact** database name (`fitsol_web_lab_test` / `fitsol_web_lab`); checked in test setup, before every test reset, in `seed.ts` and in the new `reset.ts`. Errors never print the URL (it has the password). A dedicated DB role is deferred: the database is local-only. | DB-10, guard unit tests; live check: remote host and wrong database refused |
| 2 | Medium | Accepted | name, email and notes reject NUL (`\u0000`) with a field error | DB-11 (store + route) |
| 3 | Medium | Accepted | `npm run db:reset` is now `prisma/reset.ts`: guard → `migrate reset --force` → `db seed` | live run blocked by Prisma's AI-agent safeguard (needs the user's own consent); trainee to run once |
| 4 | Low | Accepted | FK violation on `bookings_service_id_fkey` → `unknown_service` (404) | DB-12 |
| 5 | Low | Accepted | errors are matched by constraint name: only `bookings_active_slot_key` → 409; an ID collision on `bookings_pkey` retries with a new ID (3 tries) | DB-13 |
| 6 | Low | Accepted | `openDaysFrom(today, 0)` moves to Monday when today is Sunday | DB-14 |

All new database tests were run against the pre-fix code and failed there (5 of 5).
