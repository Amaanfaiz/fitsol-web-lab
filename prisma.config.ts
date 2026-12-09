import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 doesn't read env files itself. Next.js uses .env.local, so load the same file here
// (Node's built-in loader, no dotenv needed). In CI the variables come from the workflow instead.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Optional here so `prisma generate` (run on npm install) works without a database.
    url: process.env.DATABASE_URL,
  },
});
