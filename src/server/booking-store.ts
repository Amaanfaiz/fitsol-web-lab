import { connection } from "next/server";
import { randomUUID } from "node:crypto";
import {
  SLOT_TIMES,
  bookingInputSchema,
  businessNow,
  fieldErrors,
  isBookableDate,
  isFutureSlot,
  sortByDateTime,
  todayInBusinessZone,
  type Booking,
  type BookingField,
  type Service,
} from "@/lib/booking";

/**
 * In-memory booking store with synthetic demo data.
 *
 * Temporary: replaced by PostgreSQL + Prisma on Thu 10 Dec. Pages and API routes only use the
 * functions exported here, so swapping the storage won't change them.
 * Data resets when the server restarts. Never put real customer data here.
 */

type Store = { services: Service[]; bookings: Booking[] };

const SEED_SERVICES: Service[] = [
  { id: "svc-laptop", name: "Laptop health check", category: "IT support", durationMin: 45, pricePence: 3500, description: "Speed, storage, updates and security settings checked and fixed." },
  { id: "svc-m365", name: "Microsoft 365 setup", category: "IT support", durationMin: 60, pricePence: 5500, description: "Email, Teams and OneDrive set up for a new starter or small team." },
  { id: "svc-backup", name: "Cloud backup setup", category: "IT support", durationMin: 90, pricePence: 8500, description: "Automatic, tested backups for your files and key business data." },
  { id: "svc-web", name: "Website consultation", category: "Consulting", durationMin: 60, pricePence: 6000, description: "Review your current site and plan improvements with a consultant." },
  { id: "svc-app", name: "Mobile app discovery session", category: "Consulting", durationMin: 90, pricePence: 9500, description: "Shape an app idea into users, features and a first-release plan." },
  { id: "svc-security", name: "Cyber security review", category: "Security", durationMin: 120, pricePence: 15000, description: "Passwords, devices, phishing risks and access checked against good practice." },
];

function seedBookings(): Booking[] {
  const at = "2026-12-01T09:00:00.000Z";
  const b = (id: string, serviceId: string, customerName: string, date: string, time: string, status: Booking["status"]): Booking => ({
    id,
    serviceId,
    customerName,
    customerEmail: `${customerName.split(" ")[0].toLowerCase()}@example.com`,
    date,
    time,
    status,
    notes: "",
    createdAt: at,
  });
  return [
    b("bk-1001", "svc-laptop", "Priya Shah", "2026-12-09", "10:00", "confirmed"),
    b("bk-1002", "svc-web", "Tom Okafor", "2026-12-09", "14:00", "pending"),
    b("bk-1003", "svc-security", "Elena Rossi", "2026-12-10", "09:00", "confirmed"),
    b("bk-1004", "svc-m365", "Sam Carter", "2026-12-11", "11:00", "pending"),
    b("bk-1005", "svc-backup", "Aisha Khan", "2026-12-12", "13:00", "confirmed"),
    b("bk-1006", "svc-app", "Daniel Price", "2026-12-14", "15:00", "cancelled"),
    b("bk-1007", "svc-laptop", "Grace Lee", "2026-12-07", "09:00", "completed"),
  ];
}

// Kept on globalThis so pages, API routes and dev hot-reloads all share one store.
const g = globalThis as typeof globalThis & { __fitsolBookingStore?: Store };
function store(): Store {
  g.__fitsolBookingStore ??= { services: SEED_SERVICES, bookings: seedBookings() };
  return g.__fitsolBookingStore;
}

/** Test helper: restore the seed data. */
export function resetStore(): void {
  g.__fitsolBookingStore = { services: SEED_SERVICES, bookings: seedBookings() };
}

/** Today's date for this request. Waits for a request so pages are never prerendered with stale data. */
export async function getToday(): Promise<string> {
  await connection();
  return todayInBusinessZone(new Date());
}

export async function listServices(): Promise<Service[]> {
  await connection();
  return [...store().services];
}

export async function getService(id: string): Promise<Service | undefined> {
  await connection();
  return store().services.find((s) => s.id === id);
}

export async function listBookings(): Promise<Booking[]> {
  await connection();
  return [...store().bookings].sort(sortByDateTime);
}

/** Times still free for a service on a date: empty on closed, past or out-of-window days, and
 * today's times that have already started are left out. Same rules as createBooking. */
export async function availableTimes(serviceId: string, date: string): Promise<string[]> {
  await connection();
  const now = businessNow(new Date());
  if (!isBookableDate(date, now.date)) return [];
  const taken = new Set(
    store()
      .bookings.filter((b) => b.serviceId === serviceId && b.date === date && b.status !== "cancelled")
      .map((b) => b.time),
  );
  return SLOT_TIMES.filter((t) => !taken.has(t) && isFutureSlot(date, t, now));
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; code: "invalid"; errors: Partial<Record<BookingField, string>> }
  | { ok: false; code: "slot_taken" }
  | { ok: false; code: "unknown_service" };

/**
 * Validate and create a booking. All rules are enforced here, on the server, whatever the UI did.
 * The check-and-insert runs synchronously, so two requests can't both take the same slot.
 */
export async function createBooking(input: unknown): Promise<CreateBookingResult> {
  await connection();
  const now = businessNow(new Date());
  const parsed = bookingInputSchema(now.date, now.time).safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid", errors: fieldErrors(parsed.error) };

  const data = parsed.data;
  const s = store();
  if (!s.services.some((svc) => svc.id === data.serviceId)) return { ok: false, code: "unknown_service" };

  const clash = s.bookings.some(
    (b) => b.serviceId === data.serviceId && b.date === data.date && b.time === data.time && b.status !== "cancelled",
  );
  if (clash) return { ok: false, code: "slot_taken" };

  const booking: Booking = {
    id: `bk-${randomUUID().slice(0, 8)}`,
    ...data,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  s.bookings.push(booking);
  return { ok: true, booking };
}
