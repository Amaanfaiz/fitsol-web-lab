import { execSync } from "node:child_process";

/**
 * Runs once before the database tests: checks the test database URL and applies migrations.
 * Refuses any database whose name doesn't end in `_test`, because the tests wipe it.
 */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL is not set. Copy .env.example to .env.local and run `npm run db:up` before `npm test`.",
    );
  }
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to run database tests against "${name}": the name must end in _test.`);
  }
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
