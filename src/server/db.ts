import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * One Prisma client per server process. Kept on globalThis so dev hot reloads reuse the same
 * connection pool instead of opening a new one on every edit.
 * Created on first use, so importing this file never needs a database (e.g. during `next build`).
 */
const g = globalThis as typeof globalThis & { __fitsolPrisma?: PrismaClient };

export function db(): PrismaClient {
  if (!g.__fitsolPrisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local, then run `npm run db:up`.");
    }
    g.__fitsolPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  }
  return g.__fitsolPrisma;
}
