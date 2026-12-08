"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { EmptyState } from "@/components/ui/states";
import { BOOKING_STATUSES, STATUS_LABEL, formatDate, type Booking, type BookingStatus } from "@/lib/booking";

type StatusFilter = BookingStatus | "all";

export function filterBookings(
  bookings: Booking[],
  serviceNames: Record<string, string>,
  query: string,
  status: StatusFilter,
): Booking[] {
  const q = query.trim().toLowerCase();
  return bookings.filter(
    (b) =>
      (status === "all" || b.status === status) &&
      (q === "" ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerEmail.toLowerCase().includes(q) ||
        (serviceNames[b.serviceId] ?? "").toLowerCase().includes(q)),
  );
}

export function BookingBrowser({
  bookings,
  serviceNames,
}: {
  bookings: Booking[];
  serviceNames: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const searchId = useId();
  const statusId = useId();

  if (bookings.length === 0) {
    return (
      <EmptyState title="No bookings yet">
        <Link href="/bookings/new" className="font-medium text-brand-600 hover:underline">
          Create the first booking
        </Link>
      </EmptyState>
    );
  }

  const shown = filterBookings(bookings, serviceNames, query, status);
  const name = (b: Booking) => serviceNames[b.serviceId] ?? "Unknown service";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={searchId} className="block text-sm font-medium">
            Search bookings
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Customer, email or service"
            className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base placeholder:text-ink-muted"
          />
        </div>
        <div>
          <label htmlFor={statusId} className="block text-sm font-medium">
            Status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base sm:w-44"
          >
            <option value="all">All statuses</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-ink-muted">
        {shown.length} of {bookings.length} bookings
      </p>

      {shown.length === 0 ? (
        <EmptyState title="No bookings match your search">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
            className="font-medium text-brand-600 hover:underline"
          >
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <>
          {/* Mobile: stacked cards */}
          <ul className="space-y-3 md:hidden">
            {shown.map((b) => (
              <li key={b.id} className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{name(b)}</p>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-sm">
                  {formatDate(b.date)} at <span className="tabular-nums">{b.time}</span>
                </p>
                <p className="mt-1 break-words text-sm text-ink-muted">
                  {b.customerName} · {b.customerEmail}
                </p>
              </li>
            ))}
          </ul>

          {/* Tablet and desktop: table */}
          <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Bookings</caption>
              <thead className="border-b border-border bg-canvas text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Date and time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Service</th>
                  <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatDate(b.date)} <span className="text-ink-muted tabular-nums">{b.time}</span>
                    </td>
                    <td className="px-4 py-3 font-medium">{name(b)}</td>
                    <td className="px-4 py-3">
                      {b.customerName}
                      <span className="block text-ink-muted">{b.customerEmail}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
