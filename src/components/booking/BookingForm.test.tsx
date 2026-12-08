import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Service } from "@/lib/booking";
import { BookingForm } from "./BookingForm";

const services: Service[] = [
  { id: "svc-web", name: "Website consultation", category: "Consulting", durationMin: 60, pricePence: 6000, description: "Review your site." },
  { id: "svc-laptop", name: "Laptop health check", category: "IT support", durationMin: 45, pricePence: 3500, description: "Check-up." },
];
const today = "2026-12-08";

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;
function mockFetch(handler: Handler) {
  const fn = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init)));
  vi.stubGlobal("fetch", fn);
  return fn;
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const slotsOk: Handler = (url) => (url.startsWith("/api/slots") ? json(200, { times: ["09:00", "15:00"] }) : json(500, {}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Jordan Test");
  await user.type(screen.getByLabelText("Email"), "jordan@example.com");
  await user.selectOptions(screen.getByLabelText("Service"), "svc-web");
  await user.type(screen.getByLabelText("Date"), "2026-12-09");
  await waitFor(() => expect((screen.getByLabelText("Time") as HTMLSelectElement).disabled).toBe(false));
  await user.selectOptions(screen.getByLabelText("Time"), "15:00");
}

describe("BookingForm", () => {
  it("pre-selects the service from the link", () => {
    mockFetch(slotsOk);
    render(<BookingForm services={services} today={today} initialServiceId="svc-laptop" />);
    expect((screen.getByLabelText("Service") as HTMLSelectElement).value).toBe("svc-laptop");
  });

  it("shows all errors and focuses the first invalid field on empty submit", async () => {
    mockFetch(slotsOk);
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    const name = screen.getByLabelText("Full name");
    expect(document.activeElement).toBe(name);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter the customer’s full name.")).toBeTruthy();
    expect(screen.getByText("Choose a service.")).toBeTruthy();
    expect(screen.getByText("Choose a time.")).toBeTruthy();
  });

  it("loads free times only after a service and date are chosen", async () => {
    const fetch = mockFetch(slotsOk);
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    expect((screen.getByLabelText("Time") as HTMLSelectElement).disabled).toBe(true);
    expect(fetch).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText("Service"), "svc-web");
    await user.type(screen.getByLabelText("Date"), "2026-12-09");
    expect(await screen.findByText("2 times available.")).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith("/api/slots?serviceId=svc-web&date=2026-12-09", expect.anything());
  });

  it("explains Sundays without calling the server", async () => {
    const fetch = mockFetch(slotsOk);
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await user.selectOptions(screen.getByLabelText("Service"), "svc-web");
    await user.type(screen.getByLabelText("Date"), "2026-12-13");
    expect(screen.getByText("We’re closed on Sundays. Choose another day.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows a retry when times fail to load", async () => {
    let fail = true;
    mockFetch((url) => (fail ? json(500, {}) : slotsOk(url)));
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await user.selectOptions(screen.getByLabelText("Service"), "svc-web");
    await user.type(screen.getByLabelText("Date"), "2026-12-09");

    expect(await screen.findByText("Times couldn’t be loaded.")).toBeTruthy();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("2 times available.")).toBeTruthy();
  });

  it("submits once, then shows and focuses the confirmation", async () => {
    const fetch = mockFetch((url, init) =>
      url === "/api/bookings"
        ? json(201, { booking: { id: "bk-1", ...JSON.parse(String(init?.body)), status: "pending", createdAt: "" } })
        : slotsOk(url),
    );
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    const heading = await screen.findByRole("heading", { name: "Booking received" });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText("Wed, 9 Dec 2026 at 15:00")).toBeTruthy();
    expect(fetch.mock.calls.filter(([u]) => u === "/api/bookings")).toHaveLength(1);
  });

  it("asks for another time when the slot was just taken (409)", async () => {
    mockFetch((url) => (url === "/api/bookings" ? json(409, { code: "slot_taken" }) : slotsOk(url)));
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    // Codex review (8 Dec) #2: announced in an alert, and focus lands on an enabled Time select.
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/just booked by someone else/);
    const time = screen.getByLabelText("Time") as HTMLSelectElement;
    expect(time.value).toBe("");
    expect(time.getAttribute("aria-invalid")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(time));
    expect(time.disabled).toBe(false);

    await user.selectOptions(time, "09:00");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("moves focus to the date when no times are left after a conflict", async () => {
    let slotCalls = 0;
    mockFetch((url) => {
      if (url === "/api/bookings") return json(409, { code: "slot_taken" });
      slotCalls += 1;
      return json(200, { times: slotCalls === 1 ? ["15:00"] : [] });
    });
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Date")));
    expect(screen.getByText("No times left on this date. Try another day.")).toBeTruthy();
  });

  // Codex review (8 Dec) #3: a new ?service= must replace the old selection and its time.
  it("follows a changed service link while keeping the customer details", async () => {
    mockFetch(slotsOk);
    const user = userEvent.setup();
    const { rerender } = render(<BookingForm services={services} today={today} initialServiceId="svc-web" />);
    await user.type(screen.getByLabelText("Full name"), "Jordan Test");
    await user.type(screen.getByLabelText("Date"), "2026-12-09");
    await waitFor(() => expect((screen.getByLabelText("Time") as HTMLSelectElement).disabled).toBe(false));
    await user.selectOptions(screen.getByLabelText("Time"), "15:00");

    rerender(<BookingForm services={services} today={today} initialServiceId="svc-laptop" />);
    expect((screen.getByLabelText("Service") as HTMLSelectElement).value).toBe("svc-laptop");
    expect((screen.getByLabelText("Time") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe("Jordan Test");
  });

  it("shows server field errors (400) on the right field", async () => {
    mockFetch((url) =>
      url === "/api/bookings" ? json(400, { errors: { customerEmail: "Server says no." } }) : slotsOk(url),
    );
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    expect(await screen.findByText("Server says no.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  });

  it("keeps the input and shows an alert when the network fails", async () => {
    mockFetch((url) => (url === "/api/bookings" ? Promise.reject(new TypeError("offline")) : slotsOk(url)));
    const user = userEvent.setup();
    render(<BookingForm services={services} today={today} />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Book appointment" }));

    expect((await screen.findByRole("alert")).textContent).toContain("couldn’t reach the server");
    expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe("Jordan Test");
    expect(screen.getByRole("button", { name: "Book appointment" })).toBeTruthy();
  });
});
