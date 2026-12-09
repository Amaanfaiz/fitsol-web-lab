import { describe, expect, it } from "vitest";
import { DEV_DATABASES, TEST_DATABASES, assertLocalDatabase } from "../../prisma/db-guard";

// Codex review (9 Dec, database) #1: destructive commands only touch a local database.
describe("assertLocalDatabase", () => {
  const test = (url?: string) => () => assertLocalDatabase(url, { action: "wipe", allowedNames: TEST_DATABASES });

  it("allows the local test database", () => {
    expect(test("postgresql://u:p@localhost:5432/fitsol_web_lab_test")).not.toThrow();
    expect(test("postgresql://u:p@127.0.0.1:5432/fitsol_web_lab_test")).not.toThrow();
  });

  it("refuses a remote host even if the name looks right", () => {
    expect(test("postgresql://u:p@db.example.com:5432/fitsol_web_lab_test")).toThrow(/host "db.example.com"/);
  });

  it("refuses the dev database, other names and missing or bad URLs", () => {
    expect(test("postgresql://u:p@localhost:5432/fitsol_web_lab")).toThrow(/expected "fitsol_web_lab_test"/);
    expect(test("postgresql://u:p@localhost:5432/shared_test")).toThrow();
    expect(test(undefined)).toThrow(/no database URL/);
    expect(test("not a url")).toThrow(/not valid/);
    expect(test("mysql://u:p@localhost/fitsol_web_lab_test")).toThrow(/not a PostgreSQL URL/);
  });

  it("never puts the password in the error message", () => {
    let message = "";
    try {
      test("postgresql://u:s3cret@db.example.com/fitsol_web_lab_test")();
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/Refusing/);
    expect(message).not.toContain("s3cret");
  });

  it("allows only the dev database for seed and reset", () => {
    expect(() => assertLocalDatabase("postgresql://u:p@localhost/fitsol_web_lab", { action: "seed", allowedNames: DEV_DATABASES })).not.toThrow();
    expect(() => assertLocalDatabase("postgresql://u:p@localhost/fitsol_web_lab_test", { action: "seed", allowedNames: DEV_DATABASES })).toThrow();
  });
});
