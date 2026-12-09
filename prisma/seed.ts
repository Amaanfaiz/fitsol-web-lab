// `npm run db:seed` (or after `prisma migrate reset`): load the synthetic demo data.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { todayInBusinessZone } from "../src/lib/booking";
import { seedDatabase } from "./seed-data";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set (see .env.example).");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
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
  console.error(error);
  process.exitCode = 1;
});
