import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));

import { TEST_TODAY, resetDatabase } from "../../../../test/db";
import { db } from "@/server/db";
import { GET as getSlots } from "../slots/route";
import { GET, MAX_BODY_BYTES, POST } from "./route";

const valid = {
  customerName: "Jordan Test",
  customerEmail: "jordan@example.com",
  serviceId: "svc-web",
  date: "2026-12-09",
  time: "15:00",
};
const post = (body: unknown) =>
  POST(
    new Request("http://test/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date(`${TEST_TODAY}T12:00:00Z`), toFake: ["Date"] });
  await resetDatabase();
});
afterEach(() => vi.useRealTimers());
afterAll(() => db().$disconnect());

describe("POST /api/bookings", () => {
  it("returns 201 with the new booking", async () => {
    const res = await post(valid);
    expect(res.status).toBe(201);
    expect((await res.json()).booking).toMatchObject({ customerName: "Jordan Test", status: "pending" });
  });

  it("returns 409 when the slot is already taken", async () => {
    await post(valid);
    const res = await post(valid);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: "slot_taken" });
  });

  it("returns 400 with field errors for invalid input", async () => {
    const res = await post({ ...valid, customerName: "", time: "25:00" });
    expect(res.status).toBe(400);
    expect(Object.keys((await res.json()).errors).sort()).toEqual(["customerName", "time"]);
  });

  it("returns 400 for a body that isn't JSON", async () => {
    expect((await post("{oops")).status).toBe(400);
  });

  it("returns 404 for an unknown service", async () => {
    expect((await post({ ...valid, serviceId: "svc-nope" })).status).toBe(404);
  });

  // Codex review (8 Dec) #4: oversized bodies are refused before parsing.
  it("returns 413 for a body over the size limit, even without a content-length", async () => {
    expect((await post({ ...valid, notes: "x".repeat(MAX_BODY_BYTES) })).status).toBe(413);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < 4; i++) c.enqueue(new TextEncoder().encode("x".repeat(MAX_BODY_BYTES / 2)));
        c.close();
      },
    });
    const res = await POST(
      new Request("http://test/api/bookings", { method: "POST", body: stream, duplex: "half" } as RequestInit),
    );
    expect(res.status).toBe(413);
  });

  it("returns 400 with a field error (not 500) for a NUL character", async () => {
    const res = await post({ ...valid, customerName: "Jordan NULCHAR Test" .replace("NULCHAR", String.fromCharCode(0)) });
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toHaveProperty("customerName");
  });

  it("returns 400 for a booking earlier today", async () => {
    const res = await post({ ...valid, date: "2026-12-08", time: "09:00" });
    expect(res.status).toBe(400);
    expect((await res.json()).errors.time).toMatch(/passed/);
  });

  it("shows the new booking in GET /api/bookings", async () => {
    await post(valid);
    const { bookings } = await (await GET()).json();
    expect(bookings.some((b: { customerName: string }) => b.customerName === "Jordan Test")).toBe(true);
  });
});

describe("GET /api/slots", () => {
  const slots = (q: string) => getSlots(new Request(`http://test/api/slots?${q}`));

  it("returns free times", async () => {
    const res = await slots("serviceId=svc-web&date=2026-12-09");
    expect(res.status).toBe(200);
    expect((await res.json()).times).not.toContain("14:00");
  });

  it("offers no times for past or out-of-window dates, and only later times today", async () => {
    expect((await (await slots("serviceId=svc-web&date=2026-12-01")).json()).times).toEqual([]);
    expect((await (await slots("serviceId=svc-web&date=2027-03-01")).json()).times).toEqual([]);
    expect((await (await slots("serviceId=svc-web&date=2026-12-08")).json()).times).toEqual(["13:00", "14:00", "15:00", "16:00"]);
  });

  it("returns 400 for a bad date and 404 for an unknown service", async () => {
    expect((await slots("serviceId=svc-web&date=2026-13-40")).status).toBe(400);
    expect((await slots("serviceId=svc-nope&date=2026-12-09")).status).toBe(404);
  });
});
