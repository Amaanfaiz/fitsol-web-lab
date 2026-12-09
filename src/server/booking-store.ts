import { connection } from "next/server";
import { randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import {
  SERVICE_CATEGORIES,
  SLOT_TIMES,
  bookingInputSchema,
  businessNow,
  fieldErrors,
  isBookableDate,
  isFutureSlot,
  type Booking,
  type BookingField,
  type Service,
  type ServiceCategory,
} from "@/lib/booking";
import { db } from "./db";

/**
 * Booking data in PostgreSQL via Prisma. Pages and API routes only use the functions exported
 * here, so they didn't change when this replaced the in-memory store.
 * Every function waits for a request (`connection()`), so pages are never prerendered with
 * stale data. Synthetic data only.
 */

// ----- mapping between database rows and the app's types -----

const toDateString = (d: Date) => d.toISOString().slice(0, 10);
const toDbDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

function toCategory(value: string): ServiceCategory {
  if ((SERVICE_CATEGORIES as readonly string[]).includes(value)) return value as ServiceCategory;
  throw new Error(`Unknown service category in database: ${value}`);
}

type ServiceRow = Prisma.ServiceGetPayload<object>;
function toService(row: ServiceRow): Service {
  return { ...row, category: toCategory(row.category) };
}

const bookingInclude = { customer: { select: { name: true, email: true } } } satisfies Prisma.BookingInclude;
type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    serviceId: row.serviceId,
    customerName: row.customer.name,
    customerEmail: row.customer.email,
    date: toDateString(row.date),
    time: row.time,
    status: row.status,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

// ----- reads -----

/** Today's date for this request. Waits for a request so pages are never prerendered with stale data. */
export async function getToday(): Promise<string> {
  await connection();
  return businessNow(new Date()).date;
}

export async function listServices(): Promise<Service[]> {
  await connection();
  const rows = await db().service.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  return rows.map(toService);
}

export async function getService(id: string): Promise<Service | undefined> {
  await connection();
  const row = await db().service.findUnique({ where: { id } });
  return row ? toService(row) : undefined;
}

export async function listBookings(): Promise<Booking[]> {
  await connection();
  const rows = await db().booking.findMany({
    include: bookingInclude,
    orderBy: [{ date: "asc" }, { time: "asc" }, { id: "asc" }],
  });
  return rows.map(toBooking);
}

/** Times still free for a service on a date: empty on closed, past or out-of-window days, and
 * today's times that have already started are left out. Same rules as createBooking. */
export async function availableTimes(serviceId: string, date: string): Promise<string[]> {
  await connection();
  const now = businessNow(new Date());
  if (!isBookableDate(date, now.date)) return [];
  const taken = await db().booking.findMany({
    where: { serviceId, date: toDbDate(date), status: { not: "cancelled" } },
    select: { time: true },
  });
  const takenTimes = new Set(taken.map((b) => b.time));
  return SLOT_TIMES.filter((t) => !takenTimes.has(t) && isFutureSlot(date, t, now));
}

// ----- writes -----

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; code: "invalid"; errors: Partial<Record<BookingField, string>> }
  | { ok: false; code: "slot_taken" }
  | { ok: false; code: "unknown_service" };

/**
 * The name of the constraint Postgres refused, from Prisma's driver-adapter error, e.g.
 * "bookings_active_slot_key", "bookings_pkey" or "bookings_service_id_fkey".
 */
function violatedConstraint(error: unknown): string | undefined {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;
  const meta = error.meta as { driverAdapterError?: { cause?: { constraint?: { index?: string } } } } | undefined;
  return meta?.driverAdapterError?.cause?.constraint?.index;
}

const SLOT_INDEX = "bookings_active_slot_key";
const BOOKING_PK = "bookings_pkey";
const SERVICE_FK = "bookings_service_id_fkey";
const MAX_ID_ATTEMPTS = 3;

const newBookingId = () => `bk-${randomUUID().replaceAll("-", "").slice(0, 12)}`;

/**
 * Validate and create a booking. All rules are enforced here, on the server, whatever the UI did.
 * The database's partial unique index (`bookings_active_slot_key`) is the final guard against
 * double booking: if two requests race for the same slot, Postgres accepts only one.
 */
export async function createBooking(input: unknown): Promise<CreateBookingResult> {
  await connection();
  const now = businessNow(new Date());
  const parsed = bookingInputSchema(now.date, now.time).safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid", errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  const service = await db().service.findUnique({ where: { id: data.serviceId }, select: { id: true } });
  if (!service) return { ok: false, code: "unknown_service" };

  for (let attempt = 1; ; attempt++) {
    try {
      const row = await db().$transaction(async (tx) => {
        // One customer per email; the latest name given is kept.
        const customer = await tx.customer.upsert({
          where: { email: data.customerEmail },
          update: { name: data.customerName },
          create: { name: data.customerName, email: data.customerEmail },
        });
        return tx.booking.create({
          data: {
            id: newBookingId(),
            customerId: customer.id,
            serviceId: data.serviceId,
            date: toDbDate(data.date),
            time: data.time,
            notes: data.notes,
            status: "pending",
          },
          include: bookingInclude,
        });
      });
      return { ok: true, booking: toBooking(row) };
    } catch (error) {
      const constraint = violatedConstraint(error);
      if (constraint === SLOT_INDEX) return { ok: false, code: "slot_taken" };
      // The service was deleted between the check above and the insert.
      if (constraint === SERVICE_FK) return { ok: false, code: "unknown_service" };
      // A random ID collided (very unlikely): try again with a new one.
      if (constraint === BOOKING_PK && attempt < MAX_ID_ATTEMPTS) continue;
      throw error;
    }
  }
}
