# Architecture

```
Browser ──► Next.js App Router (pages: server components + client islands)
                 │
                 ├── route handlers  /api/services · /api/slots · /api/bookings
                 │
                 ▼
          src/server/booking-store.ts   ◄── every read/write goes through here; validates with Zod
                 │
                 ▼
          Prisma Client 7 (+ @prisma/adapter-pg) ──► PostgreSQL 18 (Docker, localhost only)
```

- **Pages** read data on the server, inside `<Suspense>`, and call `connection()` so nothing is
  prerendered with stale data.
- **Client components** (forms, filters) call the API routes.
- **`booking-store.ts`** is the only code that touches the database. It validates every write
  on the server with the same Zod schema the form uses, then lets Postgres enforce the rules
  that must hold even under concurrent requests.
- **`src/server/db.ts`** creates one Prisma client per server process, lazily, so `next build`
  never needs a database.

## Data model

```mermaid
erDiagram
    customers ||--o{ bookings : makes
    services  ||--o{ bookings : "is booked as"

    customers {
        uuid        id PK
        varchar80   name
        varchar254  email UK "stored lower-case"
        timestamptz created_at
    }
    services {
        varchar40 id PK "e.g. svc-laptop"
        varchar80 name
        varchar300 description
        varchar40 category "IT support | Consulting | Security"
        int duration_min
        int price_pence "money in pence, never float"
    }
    bookings {
        varchar40 id PK "bk-…"
        uuid customer_id FK
        varchar40 service_id FK
        date date "Europe/London"
        char5 time "HH:MM slot start"
        booking_status status "pending | confirmed | completed | cancelled"
        varchar500 notes
        timestamptz created_at
    }
```

| Rule | Where it is enforced |
|------|----------------------|
| One active booking per service, date and time | **Postgres**: partial unique index `bookings_active_slot_key (service_id, date, time) WHERE status <> 'cancelled'`. If two requests race, one gets 409 |
| Cancelled bookings free their slot | the same index (it ignores cancelled rows) and `availableTimes` |
| One customer per email | `customers_email_key` unique index; the app lower-cases emails and keeps the latest name |
| Can't delete a service or customer that has bookings | foreign keys `ON DELETE RESTRICT` |
| Valid input (lengths, email, open day, 60-day window, future time) | Zod in `bookingInputSchema`, on the server (and in the form for quick feedback) |
| Field lengths | column types (`VARCHAR(n)`) as a backstop to Zod |

Schema: [`prisma/schema.prisma`](../prisma/schema.prisma). Migrations: `prisma/migrations/`.
The partial index uses Prisma's `partialIndexes` preview feature, so it lives in the schema
rather than in hand-written SQL that Prisma would later try to remove.

## API

| Method and path | Success | Errors |
|-----------------|---------|--------|
| `GET /api/services` | 200 `{ services }` | |
| `GET /api/slots?serviceId=&date=YYYY-MM-DD` | 200 `{ times }` (empty on closed/past/out-of-window days) | 400 bad date, 404 unknown service |
| `GET /api/bookings` | 200 `{ bookings }` (lab only; Project 1 restricts by role) | |
| `POST /api/bookings` | 201 `{ booking }` | 400 bad JSON or invalid fields, 404 unknown service, 409 slot taken, 413 body over 8 KB |

Example:

```http
POST /api/bookings
Content-Type: application/json

{ "customerName": "Jordan Test", "customerEmail": "jordan@example.com",
  "serviceId": "svc-laptop", "date": "2026-12-10", "time": "11:00", "notes": "" }
```

```http
HTTP/1.1 201 Created

{ "booking": { "id": "bk-805f12ddb8c5", "serviceId": "svc-laptop",
  "customerName": "Jordan Test", "customerEmail": "jordan@example.com",
  "date": "2026-12-10", "time": "11:00", "status": "pending", "notes": "",
  "createdAt": "2026-12-09T13:31:02.115Z" } }
```

The same request again returns `409 { "error": "That time is no longer available.", "code": "slot_taken" }`.
Invalid input returns `400 { "error": "Some fields need attention.", "errors": { "<field>": "<message>" } }`.

## Environments

| | Database | How |
|---|----------|-----|
| Local dev | `fitsol_web_lab` in Docker (`compose.yaml`), bound to 127.0.0.1 | `npm run db:up`, `npx prisma migrate dev`, `npm run db:seed` |
| Tests | `fitsol_web_lab_test` (same container); wiped and re-seeded per test | `npm test` (migrations applied automatically) |
| CI | throwaway Postgres service container per job | `.github/workflows/ci.yml` |
| Staging | not set up yet: needs manager approval (see `roadmap.md` §7) | |

Secrets live only in `.env.local` (git-ignored); `.env.example` documents the variable names.

**Destructive commands are guarded** (`prisma/db-guard.ts`): the test setup, every test reset,
`db:seed` and `db:reset` refuse to run unless the URL points at a local host (`localhost`,
`127.0.0.1`, `::1`) and the exact database meant for them (`fitsol_web_lab_test` for tests,
`fitsol_web_lab` for seed and reset). A shared or hosted database can never be wiped by them.

| Database error | Constraint | API result |
|----------------|------------|------------|
| slot already held | `bookings_active_slot_key` | 409 slot taken |
| service deleted mid-request | `bookings_service_id_fkey` | 404 unknown service |
| generated ID collided | `bookings_pkey` | retried with a new ID (up to 3 times) |
