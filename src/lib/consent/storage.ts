/**
 * Consent storage & one-time key migration (`sealdee_consent_v2` / `pdpa_ad_consent`
 * -> `playdf_consent_v2`).
 */

export const CONSENT_STORAGE_KEY = "playdf_consent_v2";
export const LEGACY_CONSENT_KEYS = [
  "sealdee_consent_v2",
  "pdpa_ad_consent",
] as const;
export const OPEN_COOKIE_SETTINGS_EVENT = "playdf:open-cookie-settings";
export const CONSENT_UPDATED_EVENT = "playdf:consent-updated";

export interface StoredConsent {
  mode: "all" | "necessary" | "custom";
  personalizedAds: boolean;
  updatedAt: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function parseStoredConsent(raw: string | null | undefined): StoredConsent | null {
  if (!raw || raw === "ssr" || raw === "restricted") return null;
  if (raw === "accepted") {
    return { mode: "all", personalizedAds: true, updatedAt: "" };
  }
  if (raw === "refused" || raw === "necessary") {
    return { mode: "necessary", personalizedAds: false, updatedAt: "" };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (
      parsed &&
      (parsed.mode === "all" ||
        parsed.mode === "necessary" ||
        parsed.mode === "custom")
    ) {
      return {
        mode: parsed.mode,
        personalizedAds: Boolean(parsed.personalizedAds),
        updatedAt: String(parsed.updatedAt || ""),
      };
    }
  } catch {
    // ignore malformed value
  }
  return null;
}

/**
 * Reads the current consent string from storage. If only a legacy key exists
 * (`sealdee_consent_v2` or `pdpa_ad_consent`), migrates it once to
 * `playdf_consent_v2` and deletes the legacy key(s).
 */
export function readAndMigrateConsentRaw(storage?: StorageLike): string {
  const store =
    storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!store) return "ssr";

  try {
    const current = store.getItem(CONSENT_STORAGE_KEY);
    if (current) {
      // Clean up any leftover legacy keys if both exist
      for (const oldKey of LEGACY_CONSENT_KEYS) {
        try {
          if (store.getItem(oldKey) !== null) store.removeItem(oldKey);
        } catch {
          // ignore
        }
      }
      return current;
    }

    for (const oldKey of LEGACY_CONSENT_KEYS) {
      const legacy = store.getItem(oldKey);
      if (legacy) {
        const parsed = parseStoredConsent(legacy);
        const migrated = parsed
          ? JSON.stringify({
              mode: parsed.mode,
              personalizedAds: parsed.personalizedAds,
              updatedAt: parsed.updatedAt || new Date().toISOString(),
            })
          : legacy;
        store.setItem(CONSENT_STORAGE_KEY, migrated);
        for (const k of LEGACY_CONSENT_KEYS) {
          try {
            store.removeItem(k);
          } catch {
            // ignore
          }
        }
        return migrated;
      }
    }
    return "";
  } catch {
    return "restricted";
  }
}

export function writeStoredConsent(
  consent: StoredConsent,
  storage?: StorageLike
): void {
  const store =
    storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    for (const oldKey of LEGACY_CONSENT_KEYS) {
      try {
        store.removeItem(oldKey);
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore storage quota errors
  }
}
