"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import type { Locale } from "@/config/site";
import { Button } from "@/components/ui/button";

export const CONSENT_STORAGE_KEY = "sealdee_consent_v2";
export const LEGACY_CONSENT_KEY = "pdpa_ad_consent";
export const OPEN_COOKIE_SETTINGS_EVENT = "sealdee:open-cookie-settings";

export interface StoredConsent {
  mode: "all" | "necessary" | "custom";
  personalizedAds: boolean;
  updatedAt: string;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

export function isGpcEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  return navigator.globalPrivacyControl === true;
}

export function buildConsentUpdatePayload(
  consent: Pick<StoredConsent, "mode" | "personalizedAds">,
  gpcActive: boolean
): {
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  requestNonPersonalizedAds: 0 | 1;
} {
  const allowPersonalized = consent.personalizedAds && !gpcActive;
  const allowStorage =
    consent.mode === "all" || allowPersonalized ? "granted" : "denied";
  return {
    ad_storage: allowStorage,
    ad_user_data: allowPersonalized ? "granted" : "denied",
    ad_personalization: allowPersonalized ? "granted" : "denied",
    requestNonPersonalizedAds: allowPersonalized ? 0 : 1,
  };
}

function readStoredConsentRaw(): string {
  try {
    return (
      localStorage.getItem(CONSENT_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_CONSENT_KEY) ||
      ""
    );
  } catch {
    return "restricted";
  }
}

function parseStoredConsent(raw: string): StoredConsent | null {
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

const emptySubscribe = () => () => {};

/**
 * Policy-compliant Consent Banner for non-EEA / PDPA / global visitors
 * (EEA/UK/CH visitors are handled by Google's certified CMP via AdSense Privacy & Messaging).
 * Provides 3 explicit choices: Accept all, Necessary only, and Settings (granular toggle),
 * honors Global Privacy Control (GPC), and can be reopened anytime via the footer link.
 */
export function PdpaCookieBanner({ locale }: { locale: Locale }) {
  const [dismissed, setDismissed] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [personalizedToggle, setPersonalizedToggle] = React.useState(false);

  const storedRaw = React.useSyncExternalStore(
    emptySubscribe,
    readStoredConsentRaw,
    () => "ssr"
  );

  const gpcActive = React.useSyncExternalStore(
    emptySubscribe,
    isGpcEnabled,
    () => false
  );

  React.useEffect(() => {
    const onOpen = () => {
      const existing = parseStoredConsent(readStoredConsentRaw());
      setPersonalizedToggle(
        gpcActive ? false : Boolean(existing?.personalizedAds)
      );
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, [gpcActive]);

  const applyAndSave = React.useCallback(
    (mode: StoredConsent["mode"], personalizedAds: boolean) => {
      const effectivePersonalized = gpcActive ? false : personalizedAds;
      const record: StoredConsent = {
        mode,
        personalizedAds: effectivePersonalized,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
        localStorage.setItem(
          LEGACY_CONSENT_KEY,
          effectivePersonalized ? "accepted" : "refused"
        );
        document.cookie = `${CONSENT_STORAGE_KEY}=${encodeURIComponent(
          mode
        )}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {
        // ignore restricted storage
      }

      const payload = buildConsentUpdatePayload(record, gpcActive);
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.requestNonPersonalizedAds =
        payload.requestNonPersonalizedAds;
      window.gtag?.("consent", "update", {
        ad_storage: payload.ad_storage,
        ad_user_data: payload.ad_user_data,
        ad_personalization: payload.ad_personalization,
      });

      setDismissed(true);
      setSettingsOpen(false);
    },
    [gpcActive]
  );

  const isTh = locale === "th";
  const showBanner = !dismissed && storedRaw === "";

  return (
    <>
      {showBanner && (
        <div
          role="region"
          aria-label={isTh ? "การตั้งค่าคุกกี้และความเป็นส่วนตัว" : "Cookie & Privacy Notice"}
          data-testid="pdpa-cookie-banner"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl rounded-2xl border border-slate-300 bg-white p-3.5 shadow-xl sm:inset-x-4 sm:bottom-4 sm:p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs leading-relaxed text-slate-700">
                {isTh ? (
                  <>
                    เราใช้คุกกี้ที่จำเป็น และอาจแสดงโฆษณา Google AdSense
                    เฉพาะบนหน้าเนื้อหา (ไม่มีโฆษณาในหน้าเซ็น PDF) อ่าน{" "}
                    <Link
                      href="/th/cookies"
                      className="font-semibold text-teal-700 underline"
                    >
                      นโยบายคุกกี้
                    </Link>
                  </>
                ) : (
                  <>
                    We use essential cookies and may show Google AdSense ads on
                    content pages only (never inside signing screens). See our{" "}
                    <Link
                      href="/en/cookies"
                      className="font-semibold text-teal-700 underline"
                    >
                      Cookie Policy
                    </Link>
                    .
                  </>
                )}
              </p>
              {gpcActive && (
                <p
                  data-testid="gpc-active-notice"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isTh
                      ? "ตรวจพบสัญญาณ Global Privacy Control (GPC) — ปิดโฆษณาเฉพาะบุคคลอัตโนมัติ"
                      : "Global Privacy Control (GPC) detected — personalized ads opted out automatically"}
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
                data-testid="cookie-necessary-btn"
                onClick={() => applyAndSave("necessary", false)}
              >
                {isTh ? "เฉพาะที่จำเป็น" : "Necessary only"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
                data-testid="cookie-settings-btn"
                onClick={() => {
                  setPersonalizedToggle(false);
                  setSettingsOpen(true);
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{isTh ? "ตั้งค่า" : "Settings"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                className="min-h-11 sm:min-h-9"
                data-testid="cookie-accept-all-btn"
                onClick={() => applyAndSave("all", !gpcActive)}
              >
                {isTh ? "ยอมรับทั้งหมด" : "Accept all"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-settings-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={isTh ? "ปิด" : "Close"}
              onClick={() => setSettingsOpen(false)}
              className="absolute end-4 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex flex-col gap-1 pe-8">
              <h2
                id="cookie-settings-title"
                className="text-lg font-bold text-slate-900"
              >
                {isTh
                  ? "ตั้งค่าคุกกี้และความเป็นส่วนตัว"
                  : "Cookie & Privacy Settings"}
              </h2>
              <p className="text-sm text-slate-600">
                {isTh
                  ? "จัดการความยินยอมสำหรับโฆษณาบนหน้าเนื้อหา (หน้าเครื่องมือเซ็น PDF ไม่มีโฆษณาเสมอ)"
                  : "Manage advertising consent on content pages. Signing tools never load ads."}
              </p>
            </div>

            <div className="space-y-4 text-sm">
              {gpcActive && (
                <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-semibold text-teal-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <span>
                    {isTh
                      ? "เบราว์เซอร์ของคุณส่งสัญญาณ Global Privacy Control (GPC) ระบบจึงปิดการปรับแต่งโฆษณาให้อัตโนมัติ"
                      : "Your browser sent a Global Privacy Control (GPC) signal. Ad personalization is automatically disabled."}
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div>
                  <p className="font-bold text-slate-900">
                    {isTh
                      ? "คุกกี้ที่จำเป็น (Essential)"
                      : "Strictly necessary cookies"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {isTh
                      ? "ใช้สำหรับความปลอดภัย เซสชันผู้ใช้ และการจำค่าภาษา/คุกกี้ เปิดใช้งานเสมอ"
                      : "Required for security, sign-in sessions, language choice, and saving this preference."}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold text-teal-800">
                  {isTh ? "เปิดตลอด" : "Always on"}
                </span>
              </div>

              <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer">
                <div>
                  <p className="font-bold text-slate-900">
                    {isTh
                      ? "โฆษณาแบบปรับแต่งตามความสนใจ (Personalized Ads)"
                      : "Ad personalization"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {isTh
                      ? "หากปิด ระบบจะขอโฆษณาแบบไม่เจาะจงตัวบุคคล (Non-personalized) บนหน้าเนื้อหาเท่านั้น"
                      : "When off, only non-personalized ads are requested on published content pages."}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={gpcActive ? false : personalizedToggle}
                  disabled={gpcActive}
                  onChange={(e) => setPersonalizedToggle(e.target.checked)}
                  data-testid="cookie-personalized-toggle"
                  className="mt-1 h-5 w-5 shrink-0 accent-teal-700"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 sm:min-h-9"
                  onClick={() => applyAndSave("necessary", false)}
                >
                  {isTh ? "เฉพาะที่จำเป็น" : "Necessary only"}
                </Button>
                <Button
                  type="button"
                  className="min-h-11 sm:min-h-9"
                  data-testid="cookie-save-settings-btn"
                  onClick={() =>
                    applyAndSave("custom", gpcActive ? false : personalizedToggle)
                  }
                >
                  {isTh ? "บันทึกการตั้งค่า" : "Save settings"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
