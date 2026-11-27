"use client";

import * as React from "react";
import Link from "next/link";
import type { Locale } from "@/config/site";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "pdpa_ad_consent";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const emptySubscribe = () => () => {};

export function PdpaCookieBanner({ locale }: { locale: Locale }) {
  const [dismissed, setDismissed] = React.useState(false);
  const storedPref = React.useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return localStorage.getItem(STORAGE_KEY) || "";
      } catch {
        return "restricted";
      }
    },
    () => "ssr"
  );

  const choose = (choice: "accepted" | "refused") => {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // ignore
    }
    if (choice === "refused") {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.requestNonPersonalizedAds = 1;
      window.gtag?.("consent", "update", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    } else {
      window.gtag?.("consent", "update", {
        ad_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "granted",
      });
    }
    setDismissed(true);
  };

  if (dismissed || storedPref !== "") return null;

  const isTh = locale === "th";

  return (
    <div
      role="region"
      aria-label={isTh ? "การแจ้งเตือนคุกกี้ PDPA" : "Cookie Notice"}
      data-testid="pdpa-cookie-banner"
      className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border border-slate-300 bg-white p-4 shadow-xl"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-700">
          {isTh ? (
            <>
              เว็บไซต์นี้ใช้คุกกี้ที่จำเป็น และอาจแสดงโฆษณา Google AdSense
              บนหน้าเนื้อหาเพื่อให้บริการฟรี (ไม่มีโฆษณาในหน้าเซ็นเอกสาร)
              อ่านเพิ่มเติมใน{" "}
              <Link
                href="/th/cookies"
                className="font-semibold text-teal-700 underline"
              >
                นโยบายคุกกี้
              </Link>
            </>
          ) : (
            <>
              This site uses essential cookies and may show Google AdSense ads
              on content pages (never inside signing screens). See our{" "}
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
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => choose("refused")}
          >
            {isTh ? "ไม่ยินยอมโฆษณาเฉพาะบุคคล" : "Non-personalized only"}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => choose("accepted")}
          >
            {isTh ? "ยอมรับ" : "Accept"}
          </Button>
        </div>
      </div>
    </div>
  );
}
