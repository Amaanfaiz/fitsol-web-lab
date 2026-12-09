import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// connection() needs a real Next.js request; in unit tests it does nothing.
vi.mock("next/server", () => ({ connection: async () => {} }));

// Lets a test force a booking-ID collision; otherwise the real randomUUID.
vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>();
  return { ...actual, randomUUID: vi.fn(actual.randomUUID) };
});

import { randomUUID } from "node:crypto";
import { openDaysFrom, seedDatabase } from "../../prisma/seed-data";
import { TEST_TODAY, resetDatabase } from "../../test/db";
import { availableTimes, createBooking, getToday, listBookings } from "./booking-store";
import { db } from "./db";

const valid = {
  customerName: "Jordan Test",
  customerEmail: "jordan@example.com",
  serviceId: "svc-web",
  date: "2026-12-09",
  time: "15:00",
  notes: "",
};

// Real Postgres (the _test database), re-seeded before every test. Now = 12:00 London on TEST_TODAY.
beforeEach(async () => {
  vi.useFakeTimers({ now: new Date(`${TEST_TODAY}T12:00:00Z`), toFake: ["Date"] });
  await resetDatabase();
});
afterEach(() => vi.useRealTimers());
afterAll(() => db().$disconnect());

describe("booking store", () => {
  it("knows today in the business time zone", async () => {
    expect(await getToday()).toBe("2026-12-08");
  });

  it("lists bookings sorted by date and time", async () => {
    const list = await listBookings();
    const keys = list.map((b) => `${b.date} ${b.time}`);
    expect(keys).toEqual([...keys].sort());
  });

  it("hides taken times and offers none on Sundays", async () => {
    const times = await availableTimes("svc-web", "2026-12-09");
    expect(times).not.toContain("14:00"); // seeded booking
    expect(times).toContain("15:00");
    expect(await availableTimes("svc-web", "2026-12-13")).toEqual([]);
  });

  it("frees the time of a cancelled booking", async () => {
    expect(await availableTimes("svc-app", "2026-12-14")).toContain("15:00"); // seeded cancelled booking
  });

  // Codex review (8 Dec) #1: slots and bookings must follow the same date/time rules.
  it("offers only today's times that haven't started (now 12:00 London)", async () => {
    expect(await availableTimes("svc-laptop", "2026-12-08")).toEqual(["13:00", "14:00", "15:00", "16:00"]);
  });

  it("offers no times on past dates or beyond the 60-day window", async () => {
    expect(await availableTimes("svc-laptop", "2026-12-07")).toEqual([]);
    expect(await availableTimes("svc-laptop", "2027-02-06")).not.toEqual([]); // day 60, a Saturday
    expect(await availableTimes("svc-laptop", "2027-02-08")).toEqual([]);
  });

  it("rejects a booking for a time earlier today, accepts a later one", async () => {
    const past = await createBooking({ ...valid, serviceId: "svc-laptop", date: "2026-12-08", time: "11:00" });
    expect(past).toMatchObject({ ok: false, code: "invalid", errors: { time: expect.stringContaining("passed") } });
    const now = await createBooking({ ...valid, serviceId: "svc-laptop", date: "2026-12-08", time: "12:00" });
    expect(now.ok).toBe(false);
    expect((await createBooking({ ...valid, serviceId: "svc-laptop", date: "2026-12-08", time: "13:00" })).ok).toBe(true);
  });

  it("rejects an over-long email", async () => {
    const r = await createBooking({ ...valid, customerEmail: `${"a".repeat(250)}@example.com` });
    expect(r).toMatchObject({ ok: false, code: "invalid", errors: { customerEmail: expect.any(String) } });
  });

  it("creates a pending booking and takes the slot", async () => {
    const r = await createBooking(valid);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.booking.status).toBe("pending");
    expect(await availableTimes("svc-web", "2026-12-09")).not.toContain("15:00");
  });

  it("rejects a double booking of the same slot", async () => {
    await createBooking(valid);
    expect(await createBooking({ ...valid, customerEmail: "other@example.com" })).toEqual({ ok: false, code: "slot_taken" });
  });

  it("lets the same time be booked for a different service", async () => {
    await createBooking(valid);
    expect((await createBooking({ ...valid, serviceId: "svc-laptop" })).ok).toBe(true);
  });

  it("returns field errors for invalid input, validated on the server", async () => {
    const r = await createBooking({ ...valid, customerEmail: "bad", date: "2026-12-01" });
    expect(r).toMatchObject({ ok: false, code: "invalid" });
    if (!r.ok && r.code === "invalid") expect(Object.keys(r.errors).sort()).toEqual(["customerEmail", "date"]);
  });

  it("rejects an unknown service", async () => {
    expect(await createBooking({ ...valid, serviceId: "svc-nope" })).toEqual({ ok: false, code: "unknown_service" });
  });

  it("ignores extra fields such as a forced status", async () => {
    const r = await createBooking({ ...valid, status: "confirmed", id: "hacked" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.booking.status).toBe("pending");
      expect(r.booking.id).not.toBe("hacked");
    }
  });

  // Database guards (Postgres + Prisma, 9 Dec)
  it("lets only one of two simultaneous requests take a slot", async () => {
    const results = await Promise.all([
      createBooking({ ...valid, customerEmail: "first@example.com" }),
      createBooking({ ...valid, customerEmail: "second@example.com" }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toEqual([{ ok: false, code: "slot_taken" }]);
    const active = await db().booking.count({
      where: { serviceId: valid.serviceId, time: valid.time, status: { not: "cancelled" } },
    });
    expect(active).toBe(1);
  });

  it("blocks a duplicate active slot in the database itself, but not over a cancelled one", async () => {
    const existing = await db().booking.findUniqueOrThrow({ where: { id: "bk-1002" } }); // active
    await expect(
      db().booking.create({
        data: { id: "bk-dup", customerId: existing.customerId, serviceId: existing.serviceId, date: existing.date, time: existing.time },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    const cancelled = await db().booking.findUniqueOrThrow({ where: { id: "bk-1006" } });
    await db().booking.create({
      data: { id: "bk-rebook", customerId: cancelled.customerId, serviceId: cancelled.serviceId, date: cancelled.date, time: cancelled.time },
    });
  });

  it("reuses the customer for the same email and keeps the latest name", async () => {
    await createBooking({ ...valid, customerName: "Jordan T", customerEmail: "Jordan@Example.com" });
    await createBooking({ ...valid, time: "16:00", customerName: "Jordan Test" });
    const customers = await db().customer.findMany({ where: { email: "jordan@example.com" } });
    expect(customers).toHaveLength(1);
    expect(customers[0].name).toBe("Jordan Test");
  });

  it("returns bookings with customer details and plain date strings", async () => {
    const r = await createBooking({ ...valid, notes: "  Bring charger  " });
    expect(r.ok).toBe(true);
    const found = (await listBookings()).find((b) => r.ok && b.id === r.booking.id);
    expect(found).toMatchObject({ customerName: "Jordan Test", customerEmail: "jordan@example.com", date: "2026-12-09", time: "15:00", notes: "Bring charger" });
  });

  // Codex review (9 Dec, database) #5: only the slot index means "slot taken".
  it("retries with a new ID when a generated booking ID collides", async () => {
    const fixed = "00000000-aaaa-bbbb-cccc-000000000000" as `${string}-${string}-${string}-${string}-${string}`;
    vi.mocked(randomUUID).mockReturnValueOnce(fixed).mockReturnValueOnce(fixed);
    const first = await createBooking(valid);
    const second = await createBooking({ ...valid, time: "16:00" }); // same ID first, then a fresh one
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) expect(second.booking.id).not.toBe(first.booking.id);
  });

  // Codex review (9 Dec, database) #4: a service deleted mid-request is a 404, not a 500.
  it("reports unknown_service if the service disappears before the insert", async () => {
    await db().service.create({
      data: { id: "svc-temp", name: "Temp", description: "Temp", category: "IT support", durationMin: 30, pricePence: 100 },
    });
    const client = db();
    const original = client.$transaction.bind(client);
    const spy = vi.spyOn(client, "$transaction").mockImplementationOnce((async (...args: Parameters<typeof original>) => {
      await client.service.delete({ where: { id: "svc-temp" } });
      return original(...args);
    }) as typeof client.$transaction);
    expect(await createBooking({ ...valid, serviceId: "svc-temp" })).toEqual({ ok: false, code: "unknown_service" });
    spy.mockRestore();
  });

  // Codex review (9 Dec, database) #2: Postgres can't store NUL, so it's a field error, not a crash.
  it("rejects a NUL character as a field error", async () => {
    const r = await createBooking({ ...valid, notes: "a\u0000b" });
    expect(r).toMatchObject({ ok: false, code: "invalid", errors: { notes: expect.any(String) } });
  });
});

// Codex review (9 Dec, database) #6
describe("seed data", () => {
  it("never puts a booking on a Sunday, even when seeded on a Sunday", async () => {
    expect(openDaysFrom("2026-12-13", 0)).toBe("2026-12-14");
    await seedDatabase(db(), "2026-12-13"); // a Sunday
    const dates = (await db().booking.findMany({ select: { date: true } })).map((b) => b.date.getUTCDay());
    expect(dates).not.toContain(0);
  });
});
