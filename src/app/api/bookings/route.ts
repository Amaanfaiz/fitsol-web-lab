import { createBooking, listBookings } from "@/server/booking-store";

/** GET /api/bookings: all bookings (lab only; Project 1 restricts this by role). */
export async function GET() {
  return Response.json({ bookings: await listBookings() });
}

/** A valid booking is well under 2 KB; anything over this is refused before it is parsed. */
export const MAX_BODY_BYTES = 8 * 1024;

class BodyTooLarge extends Error {}

/** Read the body as text, stopping as soon as it passes `limit` bytes. */
async function readLimitedText(request: Request, limit: number): Promise<string> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new BodyTooLarge();
  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new BodyTooLarge();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * POST /api/bookings: create a booking.
 * 201 created · 400 invalid input (field errors) · 404 unknown service · 409 slot already taken
 * · 413 body over MAX_BODY_BYTES.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = JSON.parse(await readLimitedText(request, MAX_BODY_BYTES));
  } catch (e) {
    if (e instanceof BodyTooLarge) {
      return Response.json({ error: "Request body is too large." }, { status: 413 });
    }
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
