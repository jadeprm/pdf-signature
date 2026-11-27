import { describe, it, expect } from "vitest";
import {
  generateOtpCode,
  generateRecipientToken,
  hashToken,
  isExpired,
  verifyTokenHash,
} from "@/lib/security/tokens";

describe("Token hashing, OTP, and expiry", () => {
  it("generates 32-byte base64url token and verifies its SHA-256 hash", () => {
    const { token, tokenHash } = generateRecipientToken();
    // 32 bytes in base64url is 43 chars
    expect(token.length).toBe(43);
    expect(tokenHash).toHaveLength(64);
    expect(tokenHash).toBe(hashToken(token));
    expect(verifyTokenHash(token, tokenHash)).toBe(true);
    expect(verifyTokenHash(`${token}x`, tokenHash)).toBe(false);
  });

  it("generates 6-digit numeric OTP and verifiable hash", () => {
    const { code, hash } = generateOtpCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTokenHash(code, hash)).toBe(true);
    expect(verifyTokenHash("000000", hash)).toBe(code === "000000");
  });

  it("checks token expiration accurately", () => {
    const now = new Date("2026-11-27T12:00:00Z");
    expect(isExpired(new Date("2026-11-27T11:59:59Z"), now)).toBe(true);
    expect(isExpired(new Date("2026-11-27T12:00:00Z"), now)).toBe(true);
    expect(isExpired(new Date("2026-11-27T12:00:01Z"), now)).toBe(false);
    expect(isExpired(null, now)).toBe(true);
  });
});
