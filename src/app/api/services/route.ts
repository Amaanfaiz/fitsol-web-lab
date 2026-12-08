import { listServices } from "@/server/booking-store";

/** GET /api/services: all bookable services. */
export async function GET() {
  return Response.json({ services: await listServices() });
}
