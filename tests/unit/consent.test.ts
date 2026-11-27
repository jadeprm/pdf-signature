import { describe, expect, it } from "vitest";
import { buildConsentUpdatePayload } from "@/components/ads/PdpaCookieBanner";

describe("P1-2: Consent Mode v2 & Global Privacy Control (GPC)", () => {
  it("denies personalized ads and ad storage when Necessary only is chosen", () => {
    const res = buildConsentUpdatePayload(
      { mode: "necessary", personalizedAds: false },
      false
    );
    expect(res).toEqual({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      requestNonPersonalizedAds: 1,
    });
  });

  it("overrides ad personalization to denied whenever GPC is enabled", () => {
    const res = buildConsentUpdatePayload(
      { mode: "all", personalizedAds: true },
      true
    );
    expect(res.ad_personalization).toBe("denied");
    expect(res.ad_user_data).toBe("denied");
    expect(res.requestNonPersonalizedAds).toBe(1);
  });

  it("grants personalized ads only when explicitly accepted and GPC is false", () => {
    const res = buildConsentUpdatePayload(
      { mode: "all", personalizedAds: true },
      false
    );
    expect(res).toEqual({
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      requestNonPersonalizedAds: 0,
    });
  });
});
