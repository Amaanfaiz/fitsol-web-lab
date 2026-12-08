import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// connection() needs a real Next.js request; in unit tests it does nothing.
vi.mock("next/server", () => ({ connection: async () => {} }));

import { availableTimes, createBooking, getToday, listBookings, resetStore } from "./booking-store";

const valid = {
  customerName: "Jordan Test",
  customerEmail: "jordan@example.com",
  serviceId: "svc-web",
  date: "2026-12-09",
  time: "15:00",
  notes: "",
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-08T12:00:00Z"), toFake: ["Date"] });
  resetStore();
});
afterEach(() => vi.useRealTimers());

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
});
