import { describe, it, expect } from "vitest";
import { PasswordHasher } from "../infrastructure/security/PasswordHasher";

describe("PasswordHasher", () => {
  const hasher = new PasswordHasher();

  it("should hash a password", async () => {
    const hash = await hasher.hash("superadmin");
    expect(hash).toBeDefined();
    expect(hash).not.toBe("superadmin");
    expect(hash.startsWith("$2")).toBe(true);
  });

  it("should validate correct password", async () => {
    const hash = await hasher.hash("mypassword");
    const result = await hasher.compare("mypassword", hash);
    expect(result).toBe(true);
  });

  it("should reject wrong password", async () => {
    const hash = await hasher.hash("mypassword");
    const result = await hasher.compare("wrongpassword", hash);
    expect(result).toBe(false);
  });

  it("should generate different hashes for same password", async () => {
    const hash1 = await hasher.hash("same");
    const hash2 = await hasher.hash("same");
    expect(hash1).not.toBe(hash2);
  });
});
