import { describe, expect, it } from "vitest";
import { buildConsentUpdatePayload } from "@/components/ads/PdpaCookieBanner";
import {
  CONSENT_STORAGE_KEY,
  LEGACY_CONSENT_KEYS,
  readAndMigrateConsentRaw,
  writeStoredConsent,
  type StorageLike,
} from "@/lib/consent/storage";

function makeMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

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

describe("Part A: Consent key migration (sealdee_consent_v2 -> playdf_consent_v2)", () => {
  it("reads old sealdee_consent_v2 once, writes playdf_consent_v2, and deletes old key", () => {
    const oldPayload = JSON.stringify({
      mode: "necessary",
      personalizedAds: false,
      updatedAt: "2026-11-28T00:00:00.000Z",
    });
    const store = makeMemoryStorage({ sealdee_consent_v2: oldPayload });

    const migrated = readAndMigrateConsentRaw(store);
    expect(migrated).toContain('"mode":"necessary"');
    expect(migrated).toContain('"personalizedAds":false');
    expect(store.getItem(CONSENT_STORAGE_KEY)).toBe(migrated);
    for (const oldKey of LEGACY_CONSENT_KEYS) {
      expect(store.getItem(oldKey)).toBeNull();
    }
  });

  it("migrates legacy pdpa_ad_consent string and cleans it up", () => {
    const store = makeMemoryStorage({ pdpa_ad_consent: "accepted" });
    const migrated = readAndMigrateConsentRaw(store);
    expect(migrated).toContain('"mode":"all"');
    expect(migrated).toContain('"personalizedAds":true');
    expect(store.getItem("pdpa_ad_consent")).toBeNull();
    expect(store.getItem(CONSENT_STORAGE_KEY)).toBeTruthy();
  });

  it("writeStoredConsent writes playdf_consent_v2 and removes any legacy keys", () => {
    const store = makeMemoryStorage({
      sealdee_consent_v2: '{"mode":"all","personalizedAds":true}',
      pdpa_ad_consent: "accepted",
    });
    writeStoredConsent(
      {
        mode: "custom",
        personalizedAds: false,
        updatedAt: "2026-11-29T00:00:00.000Z",
      },
      store
    );
    expect(store.getItem(CONSENT_STORAGE_KEY)).toContain('"mode":"custom"');
    expect(store.getItem("sealdee_consent_v2")).toBeNull();
    expect(store.getItem("pdpa_ad_consent")).toBeNull();
  });
});
