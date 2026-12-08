import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking/BookingForm";
import { PageHeader, SkeletonRows } from "@/components/ui/states";
import { getToday, listServices } from "@/server/booking-store";

export const metadata: Metadata = { title: "New booking" };

export default function NewBookingPage({ searchParams }: PageProps<"/bookings/new">) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New booking" description="All fields are required unless marked optional." />
      <Suspense fallback={<SkeletonRows rows={4} label="Loading booking form" />}>
        <FormLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FormLoader({ searchParams }: Pick<PageProps<"/bookings/new">, "searchParams">) {
  const [{ service }, services, today] = await Promise.all([searchParams, listServices(), getToday()]);
  const initialServiceId = typeof service === "string" ? service : "";
  return <BookingForm services={services} today={today} initialServiceId={initialServiceId} />;
}
