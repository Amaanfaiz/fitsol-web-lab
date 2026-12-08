"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { EmptyState } from "@/components/ui/states";
import { SERVICE_CATEGORIES, formatDuration, formatPrice, type Service, type ServiceCategory } from "@/lib/booking";

type Category = ServiceCategory | "all";

export function filterServices(services: Service[], query: string, category: Category): Service[] {
  const q = query.trim().toLowerCase();
  return services.filter(
    (s) =>
      (category === "all" || s.category === category) &&
      (q === "" || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)),
  );
}

export function ServiceBrowser({ services }: { services: Service[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const searchId = useId();
  const categoryId = useId();

  if (services.length === 0) {
    return <EmptyState title="No services available">Services will appear here once an admin adds them.</EmptyState>;
  }

  const shown = filterServices(services, query, category);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={searchId} className="block text-sm font-medium">
            Search services
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. backup, website"
            className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base placeholder:text-ink-muted"
          />
        </div>
        <div>
          <label htmlFor={categoryId} className="block text-sm font-medium">
            Category
          </label>
          <select
            id={categoryId}
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base sm:w-48"
          >
            <option value="all">All categories</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-ink-muted">
        {shown.length} of {services.length} services
      </p>

      {shown.length === 0 ? (
        <EmptyState title="No services match your search">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="font-medium text-brand-600 hover:underline"
          >
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id} className="flex flex-col rounded-lg border border-border bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-brand-600">{s.category}</p>
              <h2 className="mt-1 text-lg font-semibold">{s.name}</h2>
              <p className="mt-1 flex-1 text-sm text-ink-muted">{s.description}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm">
                  <span className="font-semibold">{formatPrice(s.pricePence)}</span>
                  <span className="text-ink-muted"> · {formatDuration(s.durationMin)}</span>
                </p>
                <Link
                  href={`/bookings/new?service=${encodeURIComponent(s.id)}`}
                  aria-label={`Book ${s.name}`}
                  className="inline-flex h-10 items-center rounded-sm border border-brand-600 px-4 text-sm font-medium text-brand-600 hover:bg-brand-50"
                >
                  Book
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
