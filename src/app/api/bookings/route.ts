import { createBooking, listBookings } from "@/server/booking-store";

/** GET /api/bookings: all bookings (lab only; Project 1 restricts this by role). */
export async function GET() {
  return Response.json({ bookings: await listBookings() });
}

/**
 * POST /api/bookings: create a booking.
 * 201 created · 400 invalid input (field errors) · 404 unknown service · 409 slot already taken.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const result = await createBooking(body);
  if (result.ok) return Response.json({ booking: result.booking }, { status: 201 });

  switch (result.code) {
    case "invalid":
      return Response.json({ error: "Some fields need attention.", errors: result.errors }, { status: 400 });
    case "unknown_service":
      return Response.json({ error: "Unknown service.", errors: { serviceId: "Choose a service from the list." } }, { status: 404 });
    case "slot_taken":
      return Response.json({ error: "That time is no longer available.", code: "slot_taken" }, { status: 409 });
  }
}
