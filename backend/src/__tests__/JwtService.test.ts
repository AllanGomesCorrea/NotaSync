import { describe, it, expect } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";

import { JwtService } from "../infrastructure/security/JwtService";

describe("JwtService", () => {
  const jwt = new JwtService();
  const payload = { userId: "user-123", role: "USER" };

  it("should generate an access token", () => {
    const token = jwt.generateAccessToken(payload);
    expect(token).toBeDefined();
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("should generate a refresh token", () => {
    const token = jwt.generateRefreshToken(payload);
    expect(token).toBeDefined();
    expect(token.split(".")).toHaveLength(3);
  });

  it("should verify a valid access token", () => {
    const token = jwt.generateAccessToken(payload);
    const decoded = jwt.verifyAccessToken(token);
    expect(decoded.userId).toBe("user-123");
    expect(decoded.role).toBe("USER");
  });

  it("should verify a valid refresh token", () => {
    const token = jwt.generateRefreshToken(payload);
    const decoded = jwt.verifyRefreshToken(token);
    expect(decoded.userId).toBe("user-123");
    expect(decoded.role).toBe("USER");
  });

  it("should throw on invalid access token", () => {
    expect(() => jwt.verifyAccessToken("invalid.token.here")).toThrow();
  });

  it("should not verify access token with refresh secret", () => {
    const refreshToken = jwt.generateRefreshToken(payload);
    expect(() => jwt.verifyAccessToken(refreshToken)).toThrow();
  });
});
