import { describe, it, expect } from "vitest";
import { evaluateQuota } from "@/lib/security/quota";

describe("Free-tier daily & monthly document quota", () => {
  it("allows sending below 5/day and 30/month", () => {
    const q = evaluateQuota(2, 10, { dailyLimit: 5, monthlyLimit: 30 });
    expect(q.allowed).toBe(true);
    expect(q.dailyRemaining).toBe(3);
    expect(q.monthlyRemaining).toBe(20);
  });

  it("blocks once daily limit (5) is reached", () => {
    const q = evaluateQuota(5, 10, { dailyLimit: 5, monthlyLimit: 30 });
    expect(q.allowed).toBe(false);
    expect(q.dailyRemaining).toBe(0);
  });

  it("blocks once monthly limit (30) is reached", () => {
    const q = evaluateQuota(1, 30, { dailyLimit: 5, monthlyLimit: 30 });
    expect(q.allowed).toBe(false);
    expect(q.monthlyRemaining).toBe(0);
  });
});
