# FITSOL 90-Day Programme: Full Project Plan

- **Dates:** Mon 7 Dec 2026 to about Fri 5 Mar 2027.
- **Sources:** `FITSOL_Training_Pack.pdf` (v2.0) and `TESSMA FOOD OS - V1.0.pdf`.
- **Where it leads:** the training projects build the skills and code patterns needed for
  **Tessma Food OS**, the real product.
- **Status:** draft, written 8 Dec 2026, to confirm with the manager at the first weekly review.

---

## 1. How it all fits together

```
Week 1      Labs (web + mobile)          → learn the tools, pass the Friday gate
Weeks 2–4   Project 1 + 2: Booking app   → full-stack web + Android/iOS on one backend
Weeks 5–8   Project 3: Tessma One ERP    → multi-tenant SaaS, permissions, finance logic
            Project 4: AI assistant      → RAG, tool calling, evaluations
Weeks 9–10  Infrastructure               → Docker, queues, Redis, monitoring, Python
Weeks 11–13 Capstone                     → one approved business workflow, end to end
```

These weeks are mapped from the pack's 90-day roadmap table, which is garbled in the PDF. The
mapping matches the targets in each project's own section, for example "ERP: weeks 5–8".
**Confirm the dates with the manager.**

---

## 2. Workspace and repositories

Each project gets its own **private repo**. Move them to the company GitHub organisation once
access is granted.

```
fitso/
├── docs/                       ← keep the two PDFs here
├── fitsol-web-lab/             ✅ exists: week-1 web lab (task list → booking dashboard)
├── fitsol-mobile-lab/          Thu 10 Dec: Expo prototype
├── fitsol-booking/             Projects 1 + 2: one monorepo
│   ├── apps/web/               Next.js: customer, staff and admin UI, plus the API
│   ├── apps/mobile/            Expo Router app (Android + iOS)
│   ├── packages/shared/        Zod schemas, API types, shared validation
│   ├── prisma/                 schema, migrations, seed (synthetic data)
│   └── e2e/                    Playwright (web), Maestro (mobile)
├── tessma-one-sandbox/         Project 3: ERP/SaaS training sandbox
├── fitsol-service-assistant/   Project 4: AI assistant + evaluation suite
└── capstone/                   weeks 11–13
```

**Why a monorepo for booking:** the pack says mobile should "reuse API contracts and validation,
not web-specific components". A shared `packages/shared` folder makes that literal: web and
mobile import the same Zod schemas, so they can't drift apart.

**Every repo has the same skeleton** (the pack's required structure):

```
README.md   CLAUDE.md → AGENTS.md   .env.example   .github/workflows/ci.yml
docs/  brief.md  architecture.md  design.md  test-plan.md  release.md  learning-log.md  reviews/
```

---

## 3. Phase-by-phase plan

### Phase 0: Week 1 (7–11 Dec): foundations and the Friday gate

| Day | Build | Evidence | Status (8 Dec) |
|---|---|---|---|
| Mon 7 | Tools, accounts, web lab scaffold | `setup.md`, tool versions | ✅ |
| Tue 8 | Task list, design tokens, Codex review, CI | PR #1 merged, 41 tests, CI green | ✅ code / ❌ Figma, explanations, screen reader |
| Wed 9 | **Booking dashboard** in the web lab: navigation, searchable service list, booking form, loading/empty/error states | screenshots at 375/768/1440 px, Codex review | next |
| Thu 10 | **Postgres** (Docker) with `customers`, `services`, `bookings`; Prisma, Zod, seed data; one validated create/read flow. **Expo** prototype: services → booking → confirmation | schema diagram, API example, mobile screenshots, tests | |
| Fri 11 | Connect the main journey, accessibility pass, staging deploy if approved, **3–5 minute demo**, README, defects, backlog | demo video, test results | |

**Friday exit test (pass or fail):**
- The design is consistent on mobile and desktop.
- One real database workflow works.
- The mobile app runs.
- Git history shows small, incremental commits.
- No secrets are exposed.
- **The trainee can explain UI → API → database and fix a small bug without AI.**

If it isn't passed, carry the missing items into Monday before adding scope.

### Phase 1: Weeks 2–4 (14 Dec – 1 Jan): Projects 1 and 2, FITSOL Service Booking

UK bank holidays fall on 25 Dec, 28 Dec (Boxing Day substitute) and 1 Jan. Plan for about 12
working days, not 15.

**Mon 14 Dec, sprint start:** a one-page brief, acceptance criteria, Figma screens, an
architecture sketch and an issue board. The manager approves the scope.

**Data model:**

```
users(id, email, name, role: customer|staff|admin)
services(id, name, description, duration_min, price_pence, active)
availability_slots(id, service_id, staff_id, starts_at, ends_at)
bookings(id, customer_id, slot_id UNIQUE, status: pending|confirmed|completed|cancelled, created_at)
audit_events(id, actor_id, action, entity, entity_id, at, data)
```

- The **`UNIQUE` on `slot_id`** makes double booking impossible. The database enforces it, not
  the UI.
- **Money is stored in pence (integers)**, never as decimals or floats.

**API (REST, documented with OpenAPI):**

| Method | Path | Who |
|---|---|---|
| GET | `/api/services` | anyone |
| POST | `/api/bookings` | customer (validated; returns 409 if the slot is taken) |
| GET | `/api/bookings/mine` | customer, own bookings only |
| PATCH | `/api/bookings/:id/status` | staff/admin; permission checked **on the server** |

**Screens:** landing, sign-in, service list, service detail, booking form, confirmation, my
bookings, staff dashboard, admin services and users.

**Week plan:**

| Week | Web (Project 1) | Mobile (Project 2) |
|---|---|---|
| 2 (14–18 Dec) | Auth, roles, services, booking with double-booking protection, own-bookings view, staff status updates, **staging MVP** | Set up `apps/mobile` in the monorepo; onboarding and sign-in screens |
| 3 (21–24 Dec) | Admin views, audit events, Playwright tests for the critical journeys | Services, booking and history against the staging API over HTTPS; secure token storage; session expiry |
| 4 (29–31 Dec) | Hardening, accessibility, polish | Timeouts, retry and offline messaging; Maestro flow; **EAS preview builds**; store listing preparation |

**Required tests:**
- a valid booking
- invalid input
- a duplicate slot (expect 409)
- a customer trying to read another customer's booking (expect 403)
- cancellation
- a network failure

**Gate:**
- A customer can complete a booking that survives a refresh, and other customers can't see it.
- Admin can change a booking's status, and duplicate slots are rejected.
- The mobile app books through the shared backend.
- Live demo, with the architecture explained.

**Store release (pack section 10)** depends on things outside the trainee's control:
company-owned Apple Developer and Google Play accounts. Request them early in week 2. Record each
stage separately: build → beta → submitted → approved → published. Never promise a store
approval date.

### Phase 2: Weeks 5–8 (4–29 Jan): Projects 3 and 4

**Project 3, Tessma One sandbox (ERP/SaaS)**, weeks 5–8. This is the most directly useful
project for Tessma Food OS. Never touch live finance or customer systems.

| Week | Module | Core entities |
|---|---|---|
| 5 | **Core**: tenants, users, invitations, roles and permissions (RBAC), audit, settings | `tenants`, `memberships(user, tenant, role)`; every table has a `tenant_id` |
| 6 | **CRM**: companies, contacts, leads, opportunities, pipeline, conversion to quotation | state machine for a lead → opportunity → quote |
| 7 | **Procurement**: supplier, requisition → approval → purchase order → goods receipt | approval authority by role |
| 8 | **Finance (sandbox)**: invoice, line items, tax codes, payment status, credit note; **reporting** with filters, pagination and exports | money in minor units; posted records can't be changed |

**Architecture:** one modular backend with PostgreSQL. Recommendation, which needs approval:
build this API in **NestJS**. That's the backend in the Tessma Food OS spec (§37.1), so this
project trains exactly the stack used later.

**Critical tests (mandatory):**
- Tenant A can't read or change Tenant B's data, tested **on every endpoint**.
- A viewer can't approve anything.
- Submitting the same thing twice has no extra effect.
- Invoice totals add up.
- The audit log records who did what.

Finance logic needs senior or domain review before production.

**Project 4, AI service assistant**, weeks 7–8, alongside the end of Project 3:
- It answers from a small synthetic knowledge base using RAG: chunk, embed, retrieve, and cite
  the source.
- It drafts bookings, which a human must confirm.
- The model is called only from the server, with rate limits, timeouts and cost caps.
- Its responses are structured and checked against a schema.
- **30 labelled test cases**, including unanswerable questions and prompt-injection attempts.
- **Targets:** at least 90% correct on ordinary questions, and **zero** unauthorised tool
  actions.

### Phase 3: Weeks 9–10 (1–12 Feb): infrastructure and architecture

- **Docker:** containerise the booking app.
- **Queues and Redis:** move slow work to background jobs, for example sending emails and
  generating exports.
- **Monitoring:** structured logs, error tracking, OpenTelemetry basics.
- **Python/FastAPI:** rebuild one small service, such as the AI evaluation runner.
- **Performance and architecture:** caching, database indexes, load-test one endpoint.
- Explain **when *not* to use** each of these.

### Phase 4: Weeks 11–13 (15 Feb – 5 Mar): capstone and final review

Choose one approved business workflow and deliver:
- requirements and design
- web/mobile front end and backend
- AI only if it's justified
- a staging release, automated tests, an operations handover and a cost estimate

A senior reviewer approves production readiness.

**Recommended capstone:** a **Tessma Food OS Phase-1 slice**. That's the spec's §49
first-two-weeks package:
1. multi-brand menu catalogue
2. storefront
3. basket with product options
4. checkout using test payments
5. order management
6. kitchen display

It reuses everything from Projects 1–3: bookings become orders, and tenants become brands and
locations. It's also the real product's first milestone. **Needs manager approval.**

---

## 4. How every feature gets built (the pack's 9-step cycle)

```
1 ChatGPT: who it's for, the problem, scope        6 Codex: read-only review of the diff
2 ChatGPT: user stories, Given/When/Then           7 Claude Code: fix confirmed findings; Codex rechecks
3 Claude: design flows and screen states           8 CI → staging → smoke tests → approved release
4 Both: data model, API, security                  9 ChatGPT: quizzes the trainee; update the backlog
5 Claude Code: one issue, feature branch, small diffs
```

Worked example: PR #1. Claude built the task list, Codex reviewed it read-only, the 7 findings
were fixed, Codex rechecked, then CI went green and the PR was merged. See
`docs/reviews/2026-12-08-codex-task-list.md`. Swap the writer and reviewer roles on alternate
tasks.

**Definition of done:**
- The requirements are accepted and the design is approved.
- The code is reviewed and the critical tests pass.
- There are no critical or high security issues.
- The main journey is accessible.
- It's documented, demoed and approved for release.

---

## 5. Daily and weekly rhythm

| Time | Activity |
|---|---|
| 09:00–09:15 | Plan, update the issue board |
| 09:15–10:15 | Study one concept with ChatGPT and answer its quiz |
| 10:15–12:30 | Build |
| 13:00–15:30 | Build and connect |
| 15:30–16:30 | Test and review |
| 16:30–17:00 | Commit, document, **send the daily report** |

- **Daily report:** date and issues, planned vs delivered, PR links, screenshots, tests actually
  run, concepts learned, blockers, tomorrow's top 3, approvals needed.
- **Weekly:** a 20-minute review with the manager. Send the demo and evidence beforehand.
- **Daily knowledge checkpoint:** explain one feature without AI, and make one small change by
  hand.

---

## 6. Assessment

| Category | Points |
|---|---|
| Design, usability, accessibility | 20 |
| Working functionality and architecture | 25 |
| Code quality and understanding | 20 |
| Testing, security, deployment evidence | 25 |
| Documentation and independent delivery | 10 |

At least **75/100** is needed, with no critical security failures and every mandatory critical
flow passing. If below target, fix the gaps and repeat that gate before adding scope.

---

## 7. What's needed from the manager

| Need | By when | Why |
|---|---|---|
| Company GitHub organisation, then transfer the repos | This week | The pack forbids personally owned assets |
| Company email, then switch the git email to it | This week | Commit authorship |
| Figma account | Wed 9 Dec | The six screens are overdue |
| **Staging hosting + Postgres** (e.g. Vercel + Neon, free tiers) | Thu 10 Dec | Friday deploy, week-2 staging MVP |
| Auth approach (library or managed provider) | Mon 14 Dec | Project 1 sign-in |
| Expo account | Thu 10 Dec | Mobile lab, EAS builds |
| **Apple Developer + Google Play** (company-owned) | Request in week 2 | Store testing in weeks 3–4; approval takes time |
| AI API key (server-side, with a spending cap) | Week 6 | Project 4 |
| Decisions: NestJS for Project 3? Tessma Food OS slice as capstone? | Week 2 review | Changes how Phases 2 and 4 are built |

**Trainee side:** upgrade Node to **24.15 or later**. That unblocks the current Vitest 5 and jsdom
versions. Note it in `setup.md`.

---

## 8. Risks

| Risk | Mitigation |
|---|---|
| Store, hosting and account approvals are slow | Request everything in one message this week; build with mock or labelled data while waiting |
| Holiday weeks 3–4 | Plan about 12 working days; mobile store work may slip into week 5 |
| AI writes code the trainee can't explain | Daily checkpoint; read every review record; hand-make one change per day |
| Scope creep | One issue per branch; the manager approves scope; carry unfinished work forward before adding new work |
| Tenant data leaks (Project 3 onward) | An isolation test on every endpoint, with permissions checked on the server |
