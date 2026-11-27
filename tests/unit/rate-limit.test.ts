import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { like } from "drizzle-orm";
import { closeDb, getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Postgres-backed rate limiter", () => {
  const scope = `unit_rl_${Date.now()}`;

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL || "postgres://localhost:5432/pdf_sign_test";
    process.env.DB_DRIVER = "pg";
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(rateLimits).where(like(rateLimits.key, `${scope}:%`));
    await closeDb();
  });

  it("enforces limit within a window and resets in next window", async () => {
    const t0 = new Date("2026-11-27T12:00:05Z");
    const r1 = await checkRateLimit({
      scope,
      identifier: "user-1",
      limit: 2,
      windowSeconds: 60,
      now: t0,
    });
    const r2 = await checkRateLimit({
      scope,
      identifier: "user-1",
      limit: 2,
      windowSeconds: 60,
      now: t0,
    });
    const r3 = await checkRateLimit({
      scope,
      identifier: "user-1",
      limit: 2,
      windowSeconds: 60,
      now: t0,
    });

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);

    // Next minute window opens fresh bucket
    const tNext = new Date("2026-11-27T12:01:05Z");
    const r4 = await checkRateLimit({
      scope,
      identifier: "user-1",
      limit: 2,
      windowSeconds: 60,
      now: tNext,
    });
    expect(r4.allowed).toBe(true);
  });
});
