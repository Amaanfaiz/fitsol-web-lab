import { execSync } from "node:child_process";
import { TEST_DATABASES, assertLocalDatabase } from "../prisma/db-guard";

/**
 * Runs once before the database tests: checks the target and applies migrations.
 * The tests wipe the database, so only the local test database is allowed.
 */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  assertLocalDatabase(url, { action: "run database tests (they wipe data)", allowedNames: TEST_DATABASES });
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
