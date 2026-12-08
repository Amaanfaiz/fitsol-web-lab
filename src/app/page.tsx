import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { Card, EmptyState, PageHeader, SkeletonRows } from "@/components/ui/states";
import { formatDate, isUpcoming } from "@/lib/booking";
import { getToday, listBookings, listServices } from "@/server/booking-store";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Today’s bookings and what’s coming up. Demo data only."
        action={
          <Link
            href="/bookings/new"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700"
          >
            New booking
          </Link>
        }
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-border/60" />
        ))}
      </div>
      <SkeletonRows rows={4} label="Loading upcoming bookings" />
    </div>
  );
}

async function DashboardContent() {
  const [today, bookings, services] = await Promise.all([getToday(), listBookings(), listServices()]);
  const serviceName = new Map(services.map((s) => [s.id, s.name]));

  const todays = bookings.filter((b) => b.date === today && b.status !== "cancelled");
  const upcoming = bookings.filter((b) => isUpcoming(b, today));
  const pending = bookings.filter((b) => b.status === "pending" && b.date >= today);
  const cancelled = bookings.filter((b) => b.status === "cancelled");

  const stats = [
    { label: "Today", value: todays.length, hint: formatDate(today) },
    { label: "Upcoming", value: upcoming.length, hint: "pending or confirmed" },
    { label: "Awaiting confirmation", value: pending.length, hint: "pending" },
    { label: "Cancelled", value: cancelled.length, hint: "all time" },
  ];

  return (
    <div className="space-y-8">
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Summary
        </h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="p-4">
              <dt className="text-sm text-ink-muted">{s.label}</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums">{s.value}</dd>
              <dd className="text-xs text-ink-muted">{s.hint}</dd>
            </Card>
          ))}
        </dl>
      </section>

      <section aria-labelledby="upcoming-heading">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="upcoming-heading" className="text-lg font-semibold">
            Upcoming bookings
          </h2>
          <Link href="/bookings" className="rounded-sm text-sm font-medium text-brand-600 hover:underline">
            View all bookings
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming bookings">
            <Link href="/bookings/new" className="font-medium text-brand-600 hover:underline">
              Create the first one
            </Link>
          </EmptyState>
        ) : (
          <Card>
            <ul className="divide-y divide-border">
              {upcoming.slice(0, 5).map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                  <div className="w-full sm:w-40">
                    <p className="text-sm font-medium">{formatDate(b.date)}</p>
                    <p className="text-sm text-ink-muted tabular-nums">{b.time}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{serviceName.get(b.serviceId) ?? "Unknown service"}</p>
                    <p className="truncate text-sm text-ink-muted">{b.customerName}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
