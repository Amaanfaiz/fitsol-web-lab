// `npm run db:reset`: drop and recreate the local dev database, re-apply every migration, then
// seed it, so the app is usable straight away. Refuses anything but the local dev database.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { DEV_DATABASES, assertLocalDatabase } from "./db-guard";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

try {
  assertLocalDatabase(process.env.DATABASE_URL, {
    action: "reset (it drops all data)",
    allowedNames: DEV_DATABASES,
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

execSync("npx prisma migrate reset --force", { stdio: "inherit" });
execSync("npx prisma db seed", { stdio: "inherit" });
