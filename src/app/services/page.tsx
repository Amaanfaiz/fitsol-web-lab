import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceBrowser } from "@/components/booking/ServiceBrowser";
import { PageHeader, SkeletonRows } from "@/components/ui/states";
import { listServices } from "@/server/booking-store";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <>
      <PageHeader title="Services" description="Find a service and book a time." />
      <Suspense fallback={<SkeletonRows rows={4} label="Loading services" />}>
        <ServiceList />
      </Suspense>
    </>
  );
}

async function ServiceList() {
  const services = await listServices();
  return <ServiceBrowser services={services} />;
}
