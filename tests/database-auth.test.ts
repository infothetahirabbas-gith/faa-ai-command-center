import { describe, expect, it } from "vitest";
import { hashServerPassword, serverAuthConfigured, strongPassword,
  verifyServerPassword } from "@/lib/server/database";

describe("central database server auth", () => {
  it("hashes passwords with salted scrypt and verifies only the correct password", () => {
    const stored = hashServerPassword("Correct-Horse-2026!");
    expect(stored).toMatch(/^scrypt\$/);
    expect(stored).not.toContain("Correct-Horse");
    expect(verifyServerPassword("Correct-Horse-2026!", stored)).toBe(true);
    expect(verifyServerPassword("wrong-password", stored)).toBe(false);
  });
  it("requires database, secret and auth URL together", () => {
    expect(serverAuthConfigured({ DATABASE_URL: "postgres://x" })).toBe(false);
    expect(serverAuthConfigured({ DATABASE_URL: "postgres://x", AUTH_SECRET: "s",
      AUTH_URL: "https://avadaone.vercel.app" })).toBe(true);
  });
  it("enforces strong first-login passwords", () => {
    expect(strongPassword("weak")).toBe(false);
    expect(strongPassword("Strong-Pass-2026!")).toBe(true);
  });
});
