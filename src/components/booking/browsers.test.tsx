import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Booking, Service } from "@/lib/booking";
import { BookingBrowser, filterBookings } from "./BookingBrowser";
import { ServiceBrowser, filterServices } from "./ServiceBrowser";

afterEach(cleanup);

const services: Service[] = [
  { id: "a", name: "Laptop health check", category: "IT support", durationMin: 45, pricePence: 3500, description: "Speed and updates." },
  { id: "b", name: "Cloud backup setup", category: "IT support", durationMin: 90, pricePence: 8500, description: "Tested backups." },
  { id: "c", name: "Cyber security review", category: "Security", durationMin: 120, pricePence: 15000, description: "Phishing risks." },
];
const booking = (id: string, serviceId: string, customerName: string, status: Booking["status"]): Booking => ({
  id, serviceId, customerName, customerEmail: `${customerName.split(" ")[0].toLowerCase()}@example.com`,
  date: "2026-12-09", time: "10:00", status, notes: "", createdAt: "",
});
const bookings = [booking("1", "a", "Priya Shah", "confirmed"), booking("2", "c", "Tom Okafor", "cancelled")];
const names = { a: "Laptop health check", c: "Cyber security review" };

describe("filterServices", () => {
  it("searches name and description, case-insensitively, within a category", () => {
    expect(filterServices(services, "BACKUP", "all").map((s) => s.id)).toEqual(["b"]);
    expect(filterServices(services, "phishing", "all").map((s) => s.id)).toEqual(["c"]);
    expect(filterServices(services, "", "Security").map((s) => s.id)).toEqual(["c"]);
    expect(filterServices(services, "laptop", "Security")).toEqual([]);
  });
});

describe("ServiceBrowser", () => {
  it("shows a no-match state with a working Clear filters button", async () => {
    const user = userEvent.setup();
    render(<ServiceBrowser services={services} />);
    await user.type(screen.getByLabelText("Search services"), "zzz");
    expect(screen.getByText("No services match your search")).toBeTruthy();
    expect(screen.getByText("0 of 3 services")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("3 of 3 services")).toBeTruthy();
  });

  it("links each service to a pre-filled booking form", () => {
    render(<ServiceBrowser services={services} />);
    expect(screen.getByRole("link", { name: "Book Cloud backup setup" }).getAttribute("href")).toBe("/bookings/new?service=b");
  });

  it("shows an empty state when there are no services", () => {
    render(<ServiceBrowser services={[]} />);
    expect(screen.getByText("No services available")).toBeTruthy();
  });
});

describe("filterBookings / BookingBrowser", () => {
  it("searches customer, email and service name, and filters by status", () => {
    expect(filterBookings(bookings, names, "priya", "all").map((b) => b.id)).toEqual(["1"]);
    expect(filterBookings(bookings, names, "tom@example", "all").map((b) => b.id)).toEqual(["2"]);
    expect(filterBookings(bookings, names, "cyber", "all").map((b) => b.id)).toEqual(["2"]);
    expect(filterBookings(bookings, names, "", "confirmed").map((b) => b.id)).toEqual(["1"]);
  });

  it("filters the list by status", async () => {
    const user = userEvent.setup();
    render(<BookingBrowser bookings={bookings} serviceNames={names} />);
    await user.selectOptions(screen.getByLabelText("Status"), "cancelled");
    expect(screen.getByText("1 of 2 bookings")).toBeTruthy();
  });

  it("shows an empty state with a link to create a booking", () => {
    render(<BookingBrowser bookings={[]} serviceNames={{}} />);
    expect(screen.getByRole("link", { name: "Create the first booking" }).getAttribute("href")).toBe("/bookings/new");
  });
});
