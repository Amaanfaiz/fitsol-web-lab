# Learning log

## Tue 8 Dec 2026
- Set up the web lab: Next.js + TypeScript + Tailwind + ESLint; lint, typecheck and build pass.
- Concepts to explain without AI: _fill in_
- What failed and how I diagnosed it: _fill in_
- Built the task-list lab: pure logic in `src/lib/tasks.ts`, UI in `TaskApp.tsx`, 18 tests.
- Problem hit: ESLint `react-hooks/set-state-in-effect` flagged saving in an effect. Fix: save
  inside the event handler (`update()`), which is what the React docs recommend.
- Problem hit: `@testing-library/jest-dom` latest needs Vitest 5, which needs Node 24.15+ (we have
  24.13). Fix: Vitest 4 + jsdom 27, without jest-dom.
- Five examples to explain without AI: (1) why `useEffect` is needed to read localStorage,
  (2) how `useReducer` models loading/error/ready, (3) why task functions return new arrays,
  (4) how Zod `safeParse` protects against corrupt saved data, (5) how `aria-describedby` links an
  error to its input.
- Codex review found 7 issues (0 critical). I had checked text contrast but missed the input
  borders: non-text UI needs 3:1 (WCAG 1.4.11). Fixed all 7, each with a regression test, and
  confirmed the new tests fail on the old code.
- Concepts learned: `storage` events between tabs, `flushSync` for focusing elements right after
  a state change, secure-context-only browser APIs (`crypto.randomUUID`).
- First CI run failed at typecheck: `LayoutProps` not found. It is generated into `.next/` by
  Next.js, so it existed locally but not on a clean CI checkout. Fix: `next typegen && tsc --noEmit`
  (from the Next.js CLI docs). Lesson: reproduce CI on a clean clone, not in a working folder.

## Tue 8 Dec 2026 (continued): booking dashboard, Wednesday's task
- Built the booking dashboard: dashboard, services, bookings and new-booking pages, three API
  routes, an in-memory store with synthetic data (to be replaced by Prisma on Thursday).
- Concepts learned: Cache Components (`cacheComponents: true`) means request-time data must sit
  inside `<Suspense>` and call `connection()`; `searchParams` is a Promise; `useSearchParams` in a
  client component blocks prerendering, so read params on the server and pass them as props.
- Validation runs twice: Zod in the form for fast feedback, and the same schema on the server,
  which is the one that counts. The slot-clash check lives only on the server.
- Problem hit: deriving "times loading" without calling setState inside an effect (lint rule).
  Fix: store the key of the last loaded request and compare it with the current key.
- Problem hit: a date test expected "Wed 9 Dec 2026" but `Intl` gives "Wed, 9 Dec 2026". Lesson:
  check real formatter output before writing the expectation.
- Codex review found 5 issues (0 critical, 4 medium, 1 low). Key lesson: the slots endpoint and
  the create endpoint must share one rule for "bookable" (date window and time already passed),
  otherwise the UI offers slots the server then rejects. Fixed all 5 with tests that fail on the
  old code. Also new: reading a request body with a byte limit (413), and moving focus only once
  a control is enabled again.

## Wed 9 Dec 2026
- Saved responsive screenshots; set up the detailed daily log (`docs/daily-log/`).
- Started Thursday's task early: Postgres 18 in Docker, Prisma 7 schema with customers,
  services and bookings, seed data, and the store moved from memory to the database.
- Concept: a **partial unique index** (`... WHERE status <> 'cancelled'`) makes the database
  refuse a second active booking for the same slot. An app-level "check then insert" can't stop
  two requests that arrive together; the database can. Proved it by dropping the index: the
  race test failed.
- Concept: **migrations** are the history of the schema. Change `schema.prisma`, run
  `prisma migrate dev`, commit the folder; never edit one that has been applied.
- Problem hit: `npm audit` flagged a ReDoS in `effect` (used by the Prisma CLI's config loader).
  Fix: `overrides` to the patched 3.22.6; Prisma still works.
- Problem hit: `prisma init` installs AI "skills" files into the folder it runs in. Ran it in a
  scratch folder only, to copy the templates.
- Concepts to explain without AI: _fill in_

