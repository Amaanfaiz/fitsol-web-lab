// `npm run db:seed` (and the last step of `npm run db:reset`): load the synthetic demo data.
// Wipes all booking data first, so it only runs against the local dev database.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { todayInBusinessZone } from "../src/lib/booking";
import { DEV_DATABASES, assertLocalDatabase } from "./db-guard";
import { seedDatabase } from "./seed-data";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  assertLocalDatabase(connectionString, { action: "seed (it wipes booking data)", allowedNames: DEV_DATABASES });
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: connectionString! }) });
  try {
    const today = todayInBusinessZone(new Date());
    await seedDatabase(prisma, today);
    const [services, customers, bookings] = await Promise.all([
      prisma.service.count(),
      prisma.customer.count(),
      prisma.booking.count(),
    ]);
    console.log(`Seeded ${services} services, ${customers} customers, ${bookings} bookings (today = ${today}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
