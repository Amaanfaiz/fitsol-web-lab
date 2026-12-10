import { describe, expect, it } from "vitest";
import {
  addDays,
  bookingInputSchema,
  fieldErrors,
  formatDate,
  formatDuration,
  formatPrice,
  isOpenDay,
  isUpcoming,
  isValidDate,
  sortByDateTime,
  todayInBusinessZone,
  type Booking,
} from "./booking";

const today = "2026-12-08"; // a Tuesday
const valid = {
  customerName: "  Jordan Test ",
  customerEmail: " Jordan@Example.com ",
  serviceId: "svc-web",
  date: "2026-12-09",
  time: "15:00",
  notes: "",
};

describe("dates", () => {
  it("validates real calendar dates only", () => {
    expect(isValidDate("2026-12-09")).toBe(true);
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("9/12/2026")).toBe(false);
  });

  it("is closed on Sundays", () => {
    expect(isOpenDay("2026-12-13")).toBe(false); // Sunday
    expect(isOpenDay("2026-12-12")).toBe(true); // Saturday
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("uses the London date, not UTC, near midnight", () => {
    // 23:30 UTC on 30 Jun is 00:30 on 1 Jul in London (BST).
    expect(todayInBusinessZone(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
  });
});

describe("bookingInputSchema", () => {
  const schema = bookingInputSchema(today);

  it("accepts and normalises a valid booking", () => {
    const r = schema.parse(valid);
    expect(r.customerName).toBe("Jordan Test");
    expect(r.customerEmail).toBe("jordan@example.com");
  });

  it.each([
    ["customerName", { customerName: "J" }, "Enter the customer’s full name."],
    ["customerEmail", { customerEmail: "jordan@" }, "Enter a valid email address, like name@example.com."],
    ["serviceId", { serviceId: "" }, "Choose a service."],
    ["date", { date: "2026-12-07" }, "Choose today or a later date."],
    ["date", { date: "2026-12-13" }, "We’re closed on Sundays. Choose another day."],
    ["date", { date: addDays(today, 31) }, "Bookings open up to 30 days ahead."],
    ["time", { time: "14:30" }, "Choose a time."],
    ["notes", { notes: "x".repeat(501) }, "Keep notes under 500 characters."],
  ])("rejects bad %s with a clear message", (field, change, message) => {
    const r = schema.safeParse({ ...valid, ...change });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)[field as keyof typeof valid]).toBe(message);
  });

  it("accepts today and exactly 30 days ahead", () => {
    expect(schema.safeParse({ ...valid, date: today }).success).toBe(true);
    const sixty = addDays(today, 30);
    expect(schema.safeParse({ ...valid, date: isOpenDay(sixty) ? sixty : addDays(today, 29) }).success).toBe(true);
  });
});

describe("formatting", () => {
  it("formats pence as pounds", () => {
    expect(formatPrice(3500)).toBe("£35.00");
    expect(formatPrice(15000)).toBe("£150.00");
  });

  it("formats durations", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(90)).toBe("1 hr 30 min");
  });

  it("formats dates without shifting the day", () => {
    expect(formatDate("2026-12-09")).toBe("Wed, 9 Dec 2026");
  });
});

describe("booking helpers", () => {
  const b = (date: string, time: string, status: Booking["status"]): Booking => ({
    id: "x", serviceId: "s", customerName: "A", customerEmail: "a@example.com", date, time, status, notes: "", createdAt: "",
  });

  it("counts only active bookings from today onwards as upcoming", () => {
    expect(isUpcoming(b(today, "09:00", "pending"), today)).toBe(true);
    expect(isUpcoming(b(today, "09:00", "cancelled"), today)).toBe(false);
    expect(isUpcoming(b("2026-12-07", "09:00", "confirmed"), today)).toBe(false);
  });

  it("sorts by date then time", () => {
    const list = [b("2026-12-10", "09:00", "pending"), b("2026-12-09", "15:00", "pending"), b("2026-12-09", "10:00", "pending")];
    expect(list.sort(sortByDateTime).map((x) => `${x.date} ${x.time}`)).toEqual([
      "2026-12-09 10:00",
      "2026-12-09 15:00",
      "2026-12-10 09:00",
    ]);
  });
});
