import type { PrismaClient } from "../src/generated/prisma/client";
import type { BookingStatus } from "../src/generated/prisma/enums";
import { addDays, weekday, type Service } from "../src/lib/booking";

/**
 * Synthetic demo data. Never put real customer data here.
 * Booking dates are relative to `today`, so the demo always has upcoming bookings
 * (and tests can pin `today` to get fixed dates).
 */

export const SEED_SERVICES: Service[] = [
  { id: "svc-laptop", name: "Laptop health check", category: "IT support", durationMin: 45, pricePence: 3500, description: "Speed, storage, updates and security settings checked and fixed." },
  { id: "svc-m365", name: "Microsoft 365 setup", category: "IT support", durationMin: 60, pricePence: 5500, description: "Email, Teams and OneDrive set up for a new starter or small team." },
  { id: "svc-backup", name: "Cloud backup setup", category: "IT support", durationMin: 90, pricePence: 8500, description: "Automatic, tested backups for your files and key business data." },
  { id: "svc-web", name: "Website consultation", category: "Consulting", durationMin: 60, pricePence: 6000, description: "Review your current site and plan improvements with a consultant." },
  { id: "svc-app", name: "Mobile app discovery session", category: "Consulting", durationMin: 90, pricePence: 9500, description: "Shape an app idea into users, features and a first-release plan." },
  { id: "svc-security", name: "Cyber security review", category: "Security", durationMin: 120, pricePence: 15000, description: "Passwords, devices, phishing risks and access checked against good practice." },
];

type SeedBooking = { id: string; serviceId: string; name: string; openDays: number; time: string; status: BookingStatus };

// openDays: opening days from today (Sundays skipped); negative = in the past.
const SEED_BOOKINGS: SeedBooking[] = [
  { id: "bk-1007", serviceId: "svc-laptop", name: "Grace Lee", openDays: -1, time: "09:00", status: "completed" },
  { id: "bk-1008", serviceId: "svc-backup", name: "Noah Wilson", openDays: 0, time: "16:00", status: "confirmed" },
  { id: "bk-1001", serviceId: "svc-laptop", name: "Priya Shah", openDays: 1, time: "10:00", status: "confirmed" },
  { id: "bk-1002", serviceId: "svc-web", name: "Tom Okafor", openDays: 1, time: "14:00", status: "pending" },
  { id: "bk-1003", serviceId: "svc-security", name: "Elena Rossi", openDays: 2, time: "09:00", status: "confirmed" },
  { id: "bk-1004", serviceId: "svc-m365", name: "Sam Carter", openDays: 3, time: "11:00", status: "pending" },
  { id: "bk-1005", serviceId: "svc-backup", name: "Aisha Khan", openDays: 4, time: "13:00", status: "confirmed" },
  { id: "bk-1006", serviceId: "svc-app", name: "Daniel Price", openDays: 5, time: "15:00", status: "cancelled" },
];

/**
 * The date `n` opening days away from `today`, skipping Sundays.
 * `n = 0` is today, or the next opening day if today is a Sunday (we're closed).
 */
export function openDaysFrom(today: string, n: number): string {
  if (n === 0) return weekday(today) === 0 ? addDays(today, 1) : today;
  let date = today;
  const step = n < 0 ? -1 : 1;
  for (let left = Math.abs(n); left > 0; ) {
    date = addDays(date, step);
    if (weekday(date) !== 0) left -= 1;
  }
  return date;
}

export const toDbDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** Wipe all booking data and load the demo set. Used by `npm run db:seed` and the tests. */
export async function seedDatabase(prisma: PrismaClient, today: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.booking.deleteMany();
    await tx.customer.deleteMany();
    await tx.service.deleteMany();
    await tx.service.createMany({ data: SEED_SERVICES });

    for (const b of SEED_BOOKINGS) {
      const email = `${b.name.split(" ")[0].toLowerCase()}@example.com`;
      const customer = await tx.customer.upsert({
        where: { email },
        update: {},
        create: { name: b.name, email },
      });
      await tx.booking.create({
        data: {
          id: b.id,
          customerId: customer.id,
          serviceId: b.serviceId,
          date: toDbDate(openDaysFrom(today, b.openDays)),
          time: b.time,
          status: b.status,
          createdAt: new Date(`${openDaysFrom(today, -2)}T09:00:00.000Z`),
        },
      });
    }
  });
}
