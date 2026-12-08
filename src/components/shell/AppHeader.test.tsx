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

  // Codex review (8 Dec) #5: choosing the page you're already on must still close the menu.
  it("closes the mobile menu when the current page's link is chosen", async () => {
    pathname = "/services";
    const user = userEvent.setup();
    render(<AppHeader />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const nav = document.getElementById("mobile-nav")!;
    const link = [...nav.querySelectorAll("a")].find((a) => a.textContent === "Services")!;
    link.addEventListener("click", (e) => e.preventDefault()); // no router in tests
    await user.click(link);
    expect(nav.hidden).toBe(true);
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
  });
});
