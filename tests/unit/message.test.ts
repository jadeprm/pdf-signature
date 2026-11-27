import { describe, it, expect } from "vitest";
import { validateRequestMessage } from "@/lib/security/message";

describe("Anti-phishing request message validation", () => {
  it("accepts plain Thai/English messages without links", () => {
    const res = validateRequestMessage(
      "กรุณาลงนามสัญญาจ้างภายในวันศุกร์นี้ครับ",
      "alice@gmail.com"
    );
    expect(res.ok).toBe(true);
    expect(res.blockedLinks).toEqual([]);
  });

  it("blocks external URLs from free-mail or unrelated domains", () => {
    const res = validateRequestMessage(
      "Please verify at https://evil-phish.com/login now",
      "alice@acme.co.th"
    );
    expect(res.ok).toBe(false);
    expect(res.error).toBe("DISALLOWED_LINKS");
    expect(res.blockedLinks.length).toBeGreaterThan(0);
  });

  it("allows links matching the verified sender's own custom domain", () => {
    const res = validateRequestMessage(
      "See details at https://docs.acme.co.th/policy",
      "alice@acme.co.th"
    );
    expect(res.ok).toBe(true);
  });

  it("rejects messages over 1000 characters", () => {
    const res = validateRequestMessage("ก".repeat(1001), "alice@acme.co.th");
    expect(res.ok).toBe(false);
    expect(res.error).toBe("MESSAGE_TOO_LONG");
  });
});
