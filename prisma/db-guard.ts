/**
 * Safety check for commands that wipe data (tests, seed, reset).
 * They may only touch a database on this machine (or CI's own service container, which is also
 * localhost), never a shared or hosted one, whatever DATABASE_URL happens to say.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export type GuardOptions = {
  /** What the command is about to do, for the error message. */
  action: string;
  /** Exact database names allowed. */
  allowedNames: readonly string[];
};

export function assertLocalDatabase(url: string | undefined, { action, allowedNames }: GuardOptions): void {
  if (!url) throw new Error(`Refusing to ${action}: no database URL is set (see .env.example).`);

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Refusing to ${action}: the database URL is not valid.`);
  }
  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error(`Refusing to ${action}: not a PostgreSQL URL.`);
  }
  // Never echo the URL itself: it contains the password.
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    throw new Error(`Refusing to ${action} on host "${parsed.hostname}": only a local database is allowed.`);
  }
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!allowedNames.includes(name)) {
    throw new Error(
      `Refusing to ${action} on database "${name}": expected ${allowedNames.map((n) => `"${n}"`).join(" or ")}.`,
    );
  }
}

/** Databases each kind of command may wipe. */
export const DEV_DATABASES = ["fitsol_web_lab"] as const;
export const TEST_DATABASES = ["fitsol_web_lab_test"] as const;
