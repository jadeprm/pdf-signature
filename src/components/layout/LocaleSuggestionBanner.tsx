"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe, X } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import {
  getDictionary,
  getLocaleMeta,
  matchNavigatorLanguages,
  tMessage,
} from "@/lib/i18n";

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
 * Never auto-redirects; lets the user switch or stay and persists their choice
 * in a cookie.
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

  const targetDict = getDictionary(suggested);
  const targetMeta = getLocaleMeta(suggested);
  const currentDict = getDictionary(locale);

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
      className="border-b border-teal-200 bg-teal-50 px-4 py-2 text-xs text-teal-950"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <Globe className="h-4 w-4 shrink-0 text-teal-700" />
          <span>
            {tMessage(
              targetDict.localeBanner.suggestText,
              { languageName: targetMeta.nativeName },
              suggested
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwitch}
            data-testid="locale-banner-switch"
            className="rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            {tMessage(
              targetDict.localeBanner.switchButton,
              { languageName: targetMeta.nativeName },
              suggested
            )}
          </button>
          <button
            type="button"
            onClick={handleStay}
            data-testid="locale-banner-stay"
            className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
          >
            <span>{currentDict.localeBanner.stayButton}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
