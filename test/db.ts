import { TEST_DATABASES, assertLocalDatabase } from "../prisma/db-guard";
import { seedDatabase } from "../prisma/seed-data";
import { db } from "@/server/db";

/** The date tests pretend is today (a Tuesday). Seed bookings are placed relative to it. */
export const TEST_TODAY = "2026-12-08";

/** Wipe the test database and load the demo data for TEST_TODAY. */
export async function resetDatabase(): Promise<void> {
  // Checked again here (not only in global setup) because this is the call that wipes data.
  assertLocalDatabase(process.env.DATABASE_URL, { action: "reset the test database", allowedNames: TEST_DATABASES });
  await seedDatabase(db(), TEST_TODAY);
}
