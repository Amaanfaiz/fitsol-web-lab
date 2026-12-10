# Test plan

Automated: `npm test` (Vitest + React Testing Library, jsdom).

| ID | Requirement | Preconditions | Steps | Expected | Actual | Pass/Fail | Evidence | Defect |
|----|-------------|---------------|-------|----------|--------|-----------|----------|--------|
| TL-01 | Valid task is accepted and trimmed | none | `validateNewTask` with padded title | trimmed value | as expected | Pass | `src/lib/tasks.test.ts` | |
| TL-02 | Empty title rejected with message | none | submit blank | “Enter a task name.” + `aria-invalid` | as expected | Pass | unit + component test | |
| TL-03 | Title over 120 chars rejected | none | validate 121 chars | rejected | as expected | Pass | unit test | |
| TL-04 | Add, persist, complete | empty storage | type, Add, tick | saved to localStorage, checkbox checked | as expected | Pass | `TaskApp.test.tsx` | |
| TL-05 | Delete task | 3 sample tasks | click delete | 2 tasks remain | as expected | Pass | component test | |
| TL-06 | Filter and search | mixed list | filter/search | correct subset | as expected | Pass | unit test | |
| TL-07 | Corrupt storage handled | `{broken` stored | load page | error card, recovery works | as expected | Pass | component test | |
| TL-08 | Persist across refresh | browser | add samples, tick one, reload | state kept | as expected | Pass | manual, 8 Dec | |
| TL-09 | Responsive 375/768/1440 | browser | resize | no overflow or clipping | as expected | Pass | manual screenshots, 8 Dec | |
| TL-11 | Two tabs don't overwrite each other | 2 tabs open | add in A, add in B | both tasks saved, both tabs show both | as expected | Pass | component tests; manual two-tab check, 8 Dec | Codex #1 |
| TL-12 | Control borders ≥3:1, text ≥4.5:1 | none | token contrast test | all pairs pass | as expected | Pass | `src/app/tokens.test.ts` | Codex #2 |
| TL-13 | Empty submit focuses field with described error | none | click Add on empty form | focus on "New task", error announced via description | as expected | Pass | component test; browser check, 8 Dec | Codex #3 |
| TL-14 | Focus kept when a row disappears | sample tasks | toggle under Active, delete, clear completed | focus moves to the next row or the title field | as expected | Pass | 3 component tests | Codex #4 |
| TL-15 | Add works without `crypto.randomUUID` | `randomUUID` removed | add samples and a task | tasks created | as expected | Pass | unit and component test | Codex #5 |
| TL-16 | Duplicate stored IDs rejected | duplicate IDs stored | load | error state | as expected | Pass | unit test | Codex #6 |
| TL-17 | Failed reset warns user | `removeItem` throws | Start a fresh list | empty list and warning | as expected | Pass | component test | Codex #7 |
| TL-18 | Late storage event doesn't roll back the list | local save after another tab's | deliver old event | newer task still shown | as expected | Pass | component test | Codex recheck |
| TL-19 | Unsaved edits survive sync | save fails | another tab syncs | unsaved task and warning remain | as expected | Pass | component test | Codex recheck |
| TL-20 | Clear completed removes only counted tasks | other tab completes one more | click Clear completed (1) | one removed, correct announcement | as expected | Pass | component test | Codex recheck |
| TL-21 | Focus kept when sync removes the focused row | row focused | other tab deletes it | focus on next row | as expected | Pass | component test | Codex recheck |
| TL-10 | Screen reader pass | NVDA/Narrator | add, complete, delete | announced correctly | not run | Skipped | needs manual check by trainee | |

Never mark a test passed without running it. Record skipped tests and why.

**Known limitation:** two tabs saving at the same instant can still overwrite each other
(localStorage has no locking). Accepted for this lab; see `docs/reviews/2026-12-08-codex-task-list.md`.

## Booking dashboard (8 Dec, Wednesday task)

| ID | Requirement | Preconditions | Steps | Expected | Actual | Pass/Fail | Evidence | Defect |
|----|-------------|---------------|-------|----------|--------|-----------|----------|--------|
| BD-01 | Booking input validated (name, email, service, date, time, notes) | none | `bookingInputSchema` with good and bad values | errors per field | as expected | Pass | `src/lib/booking.test.ts` | |
| BD-02 | Past dates, Sundays and dates over 60 days ahead rejected | today = 8 Dec | validate those dates | rejected with message | as expected | Pass | unit test | |
| BD-03 | Double booking blocked on the server | 9 Dec 14:00 taken | POST same slot | 409, slot not offered | as expected | Pass | store + route tests; mutation check | |
| BD-04 | Cancelled booking frees its slot | cancelled booking seeded | list times | slot offered | as expected | Pass | store test | |
| BD-05 | API rejects bad JSON, invalid input, unknown service | none | POST each | 400 / 400 / 404 | as expected | Pass | route tests; manual curl, 8 Dec | |
| BD-06 | Search and filter services and bookings | seed data | type, pick filter | correct subset and live count | as expected | Pass | `browsers.test.tsx` | |
| BD-07 | Empty and no-match states | no matches | search nonsense | empty card with "Clear filters" | as expected | Pass | component test | |
| BD-08 | Form: empty submit focuses first invalid field | none | submit | 4 errors, focus on Full name | as expected | Pass | component test; browser, 8 Dec | |
| BD-09 | Form: successful booking | valid input | submit | confirmation, heading focused, booking listed | as expected | Pass | component test; browser, 8 Dec | |
| BD-10 | Form: slot taken / server / network errors | stubbed fetch | submit | time error and refresh / alert | as expected | Pass | component tests | |
| BD-11 | Navigation shows the current page | each route | load | `aria-current="page"` on one link | as expected | Pass | `AppHeader.test.tsx` | |
| BD-12 | Mobile menu opens and closes after navigating | 375px | open, pick Services | menu hidden, Services current | as expected | Pass | browser, 8 Dec | |
| BD-13 | Responsive 375/768/1440 | browser | resize, all 5 routes | no horizontal overflow | as expected | Pass | scrollWidth check, 8 Dec; 15 screenshots, 9 Dec (`docs/screenshots/`) | |
| BD-15 | Past times today and out-of-window dates neither offered nor bookable | now 12:00 London | list slots, POST 11:00 today | no past times; 400 "already passed" | as expected | Pass | store + route tests; live check, 8 Dec | Codex #1 |
| BD-16 | Slot conflict announced and focus recovers | 409 from server | submit | alert announced, focus on enabled Time (or Date if none left) | as expected | Pass | 2 component tests | Codex #2 |
| BD-17 | Changed `?service=` replaces selection | form open | rerender with new service | new service, time cleared, details kept | as expected | Pass | component test | Codex #3 |
| BD-18 | Oversized request refused | none | POST > 8 KB, with and without content-length | 413 | as expected | Pass | route test; live check | Codex #4 |
| BD-19 | Mobile menu closes on current-page link | menu open on /services | choose Services | menu hidden | as expected | Pass | component test | Codex #5 |
| BD-14 | Screen reader pass | NVDA/Narrator | browse, book | announced correctly | not run | Skipped | needs manual check by trainee | |

## Database: Postgres + Prisma (9 Dec, Thursday task started early)

Automated tests in `*.db.test.ts` run against the real `fitsol_web_lab_test` database (locally
and in CI), re-seeded before every test with `today` pinned to 8 Dec.

| ID | Requirement | Preconditions | Steps | Expected | Actual | Pass/Fail | Evidence | Defect |
|----|-------------|---------------|-------|----------|--------|-----------|----------|--------|
| DB-01 | Schema migrates cleanly on an empty database | empty `_test` DB | `prisma migrate deploy` | 3 tables, enum, indexes, FKs | as expected | Pass | test global setup; CI | |
| DB-02 | Only one of two simultaneous requests gets a slot | seed | 2 `createBooking` at once | one 201-equivalent, one slot_taken; 1 row | as expected | Pass | store test; fails with the index dropped | |
| DB-03 | Database blocks a duplicate active slot directly | seed | insert duplicate via Prisma | P2002 unique violation | as expected | Pass | store test; fails with the index dropped | |
| DB-04 | Cancelled booking doesn't hold the slot in the DB | cancelled seed booking | insert same slot | accepted | as expected | Pass | store test | |
| DB-05 | One customer per email, case-insensitive, latest name kept | none | book twice, mixed-case email | 1 customer, latest name | as expected | Pass | store test | |
| DB-06 | Reads map rows to app types (plain dates, trimmed notes, customer details) | none | create then list | matching values | as expected | Pass | store test | |
| DB-07 | All earlier store/API behaviour unchanged on Postgres | seed | BD-03…BD-05, BD-15, BD-18 tests | same results | as expected | Pass | 25 existing tests, now on Postgres | |
| DB-08 | End-to-end booking persists | dev DB seeded | book via the form | confirmation; row in `bookings` with new customer; repeat → 409 | as expected | Pass | browser + `psql`, 9 Dec | |
| DB-09 | Secrets kept out of git | none | `git check-ignore .env.local`; review diff | ignored; only placeholders committed | as expected | Pass | 9 Dec | |
| DB-10 | Destructive commands only touch the local database they're meant for | URL with remote host / wrong name | `npm test` setup, `db:seed`, `db:reset` | refused, password not printed | as expected | Pass | `db-guard.test.ts`; live check, 9 Dec | Codex DB #1 |
| DB-11 | NUL character gives a field error, not 500 | none | POST name with NUL; store notes with NUL | 400 / invalid with field | as expected | Pass | route + store tests | Codex DB #2 |
| DB-12 | Service deleted mid-request → unknown_service (404) | temp service | delete between check and insert | unknown_service | as expected | Pass | store test | Codex DB #4 |
| DB-13 | Booking-ID collision retries instead of 409 | forced same UUID | create twice | both succeed, different IDs | as expected | Pass | store test | Codex DB #5 |
| DB-14 | Seeding on a Sunday puts no booking on Sunday | today = Sun 13 Dec | seed | no Sunday dates | as expected | Pass | store test | Codex DB #6 |
| DB-15 | `db:reset` leaves a seeded, usable database | local dev DB | `npm run db:reset` | migrations re-applied, demo data loaded | migration `init` applied; seeded 6 services, 8 customers, 8 bookings | Pass | run by the trainee, 10 Dec (Prisma blocks AI agents from reset) | Codex DB #3 |

