import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingBrowser } from "@/components/booking/BookingBrowser";
import { PageHeader, SkeletonRows } from "@/components/ui/states";
import { listBookings, listServices } from "@/server/booking-store";

export const metadata: Metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <>
      <PageHeader
        title="Bookings"
        description="All bookings, earliest first. Demo data resets when the server restarts."
        action={
          <Link
            href="/bookings/new"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700"
          >
            New booking
          </Link>
        }
      />
      <Suspense fallback={<SkeletonRows rows={5} label="Loading bookings" />}>
        <BookingList />
      </Suspense>
    </>
  );
}

async function BookingList() {
  const [bookings, services] = await Promise.all([listBookings(), listServices()]);
  const serviceNames = Object.fromEntries(services.map((s) => [s.id, s.name]));
  return <BookingBrowser bookings={bookings} serviceNames={serviceNames} />;
}
