import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let pathname = "/bookings/new";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { AppHeader, isActive } from "./AppHeader";

afterEach(cleanup);

describe("isActive", () => {
  it("matches sections but treats / as exact", () => {
    expect(isActive("/bookings/new", "/bookings")).toBe(true);
    expect(isActive("/bookings", "/")).toBe(false);
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/bookingsx", "/bookings")).toBe(false);
  });
});

describe("AppHeader", () => {
  it("marks the current section with aria-current", () => {
    render(<AppHeader />);
    const current = screen.getAllByRole("link", { name: "Bookings" }).map((l) => l.getAttribute("aria-current"));
    expect(current).toContain("page");
    expect(screen.getAllByRole("link", { name: "Dashboard" })[0].getAttribute("aria-current")).toBeNull();
  });

  it("opens and closes the mobile menu and closes it after navigation", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppHeader />);
    const button = screen.getByRole("button", { name: "Open menu" });
    expect(button.getAttribute("aria-expanded")).toBe("false");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("mobile-nav")?.hidden).toBe(false);

    pathname = "/services";
    rerender(<AppHeader />);
    expect(document.getElementById("mobile-nav")?.hidden).toBe(true);
  });
});
