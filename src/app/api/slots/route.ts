import { isValidDate } from "@/lib/booking";
import { availableTimes, getService } from "@/server/booking-store";

/** GET /api/slots?serviceId=…&date=YYYY-MM-DD: free times for a service on a date. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const serviceId = url.searchParams.get("serviceId") ?? "";
  const date = url.searchParams.get("date") ?? "";

  if (!isValidDate(date)) {
    return Response.json({ error: "Invalid or missing date (expected YYYY-MM-DD)." }, { status: 400 });
  }
  if (!(await getService(serviceId))) {
    return Response.json({ error: "Unknown service." }, { status: 404 });
  }
  return Response.json({ times: await availableTimes(serviceId, date) });
}
