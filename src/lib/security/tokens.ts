import crypto from "node:crypto";

/**
 * Generates a cryptographically random 32-byte base64url token and its
 * SHA-256 hex digest. Only the hash is ever persisted in Postgres.
 */
export function generateRecipientToken(): {
  token: string;
  tokenHash: string;
} {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  return { token, tokenHash };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export function verifyTokenHash(token: string, storedHash: string): boolean {
  const actual = hashToken(token);
  const a = Buffer.from(actual, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateOtpCode(): { code: string; hash: string } {
  const num = crypto.randomInt(0, 1_000_000);
  const code = String(num).padStart(6, "0");
  return { code, hash: hashToken(code) };
}

export function sha256Hex(bytes: Uint8Array | Buffer): string {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

export function isExpired(
  expiresAt: Date | string | null | undefined,
  now = new Date()
): boolean {
  if (!expiresAt) return true;
  const dt = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isNaN(dt.getTime()) || dt.getTime() <= now.getTime();
}
