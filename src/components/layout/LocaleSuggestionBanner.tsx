"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe, X } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getLocaleMeta, matchNavigatorLanguages } from "@/lib/i18n/locales";

const BANNER_COPY: Partial<
  Record<Locale, { suggest: string; switchBtn: string; stayBtn: string }>
> & { en: { suggest: string; switchBtn: string; stayBtn: string } } = {
  en: {
    suggest: "Prefer English? Switch to English for international dates and guides.",
    switchBtn: "Switch to English",
    stayBtn: "Stay in English",
  },
  th: {
    suggest: "ต้องการใช้งานภาษาไทยหรือไม่? สลับเป็นภาษาไทยเพื่อดูวันที่ พ.ศ. และคู่มือ",
    switchBtn: "เปลี่ยนเป็นภาษาไทย",
    stayBtn: "ใช้ภาษาไทยต่อ",
  },
  hi: {
    suggest: "हिन्दी में उपयोग करना चाहते हैं? स्थानीय दिनांक और गाइड के लिए हिन्दी चुनें।",
    switchBtn: "हिन्दी में बदलें",
    stayBtn: "हिन्दी में बने रहें",
  },
  bn: {
    suggest: "বাংলায় ব্যবহার করতে চান? বঙ্গাব্দ তারিখ ও গাইডের জন্য বাংলা বেছে নিন।",
    switchBtn: "বাংলায় পরিবর্তন করুন",
    stayBtn: "বাংলায় থাকুন",
  },
  ur: {
    suggest: "کیا آپ اردو میں استعمال کرنا چاہتے ہیں؟ مقامی تاریخ اور رہنمائی کے لیے اردو منتخب کریں۔",
    switchBtn: "اردو میں تبدیل کریں",
    stayBtn: "اردو میں رہیں",
  },
};

function readLocaleCookie(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${SITE_CONFIG.localeCookieName}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function writeLocaleCookie(locale: Locale) {
  if (typeof document === "undefined") return;
  document.cookie = `${SITE_CONFIG.localeCookieName}=${encodeURIComponent(locale)}; path=/; max-age=31536000; SameSite=Lax`;
}

const emptySubscribe = () => () => {};

function getClientSuggestedLocale(currentLocale: Locale): Locale | null {
  if (typeof document === "undefined") return null;
  if (readLocaleCookie()) return null;
  const langs =
    typeof navigator !== "undefined"
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : [];
  const matched = matchNavigatorLanguages(langs);
  return matched && matched !== currentLocale ? matched : null;
}

/**
 * First-visit Accept-Language / navigator.languages suggestion banner.
 * Keeps marketing client bundle lean by avoiding full dictionary imports.
 */
export function LocaleSuggestionBanner({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dismissed, setDismissed] = React.useState(false);

  const suggested = React.useSyncExternalStore(
    emptySubscribe,
    () => getClientSuggestedLocale(locale),
    () => null
  );

  if (!suggested || dismissed) return null;

  const targetCopy = BANNER_COPY[suggested] ?? {
    suggest: `Prefer ${getLocaleMeta(suggested).nativeName}?`,
    switchBtn: `Switch to ${getLocaleMeta(suggested).nativeName}`,
    stayBtn: "Stay",
  };
  const currentCopy = BANNER_COPY[locale] ?? { stayBtn: "Stay" };

  const handleSwitch = () => {
    writeLocaleCookie(suggested);
    const subpath = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "");
    router.push(`/${suggested}${subpath}`);
  };

  const handleStay = () => {
    writeLocaleCookie(locale);
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Language suggestion"
      data-testid="locale-suggestion-banner"
      className="border-b border-air-deep bg-envelope px-4 py-2 text-xs text-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <Globe className="h-4 w-4 shrink-0 text-avion" />
          <span>{targetCopy.suggest}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwitch}
            data-testid="locale-banner-switch"
            className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-envelope hover:bg-avion cursor-pointer"
          >
            {targetCopy.switchBtn}
          </button>
          <button
            type="button"
            onClick={handleStay}
            data-testid="locale-banner-stay"
            className="inline-flex items-center gap-1 rounded-md border border-air-deep bg-envelope px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-avion cursor-pointer"
          >
            <span>{currentCopy.stayBtn}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
