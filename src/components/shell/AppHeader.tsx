"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export const NAV_LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/services", label: "Services" },
  { href: "/bookings", label: "Bookings" },
  { href: "/tasks", label: "Tasks" },
] as const;

/** "/bookings/new" is inside the Bookings section; "/" only matches exactly. */
export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

const LINK_CLASS =
  "block rounded-sm px-3 py-2 text-sm font-medium hover:bg-canvas aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700";

export function AppHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // Close the mobile menu after navigating (adjusting state during render, as the React docs advise).
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setOpen(false);
  }

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 rounded-sm font-semibold">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-md bg-brand-600 text-sm text-white">
            F
          </span>
          <span>
            FITSOL <span className="font-normal text-ink-muted">Bookings</span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-4 hidden md:block">
          <ul className="flex gap-1">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(pathname, l.href) ? "page" : undefined}
                  className={LINK_CLASS}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/bookings/new"
            className="hidden h-10 items-center rounded-sm bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 sm:inline-flex"
          >
            New booking
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-sm hover:bg-canvas md:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      <nav id="mobile-nav" aria-label="Main" hidden={!open} className="border-t border-border px-4 py-3 md:hidden">
        <ul className="space-y-1">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isActive(pathname, l.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={LINK_CLASS}
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="pt-2 sm:hidden">
            <Link
              href="/bookings/new"
              onClick={() => setOpen(false)}
              className="flex h-11 items-center justify-center rounded-sm bg-brand-600 text-sm font-medium text-white hover:bg-brand-700"
            >
              New booking
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
