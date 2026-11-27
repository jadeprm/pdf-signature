"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getLocaleMeta } from "@/lib/i18n/locales";
import { writeLocaleCookie } from "./LocaleSuggestionBanner";

/**
 * Persists user language choice in a cookie and navigates to the equivalent
 * route in the target locale. Scales cleanly to Wave-2 locales (uses a clean
 * toggle for 2 locales and a compact <select> automatically when > 2 locales
 * are enabled).
 */
export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();
  const locales = SITE_CONFIG.locales;

  const switchTo = (target: Locale) => {
    writeLocaleCookie(target);
    const subpath = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "");
    router.push(`/${target}${subpath}`);
  };

  if (locales.length === 2) {
    const other: Locale = locales[0] === locale ? locales[1] : locales[0];
    const otherMeta = getLocaleMeta(other);
    return (
      <button
        type="button"
        onClick={() => switchTo(other)}
        data-testid="locale-switcher"
        aria-label={`Switch language to ${otherMeta.englishName}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer sm:min-h-9"
      >
        <Globe className="h-3.5 w-3.5" />
        <span>{otherMeta.nativeName}</span>
      </button>
    );
  }

  return (
    <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700">
      <Globe className="h-3.5 w-3.5 shrink-0" />
      <select
        aria-label="Select language"
        value={locale}
        onChange={(e) => switchTo(e.target.value as Locale)}
        className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
      >
        {locales.map((loc) => (
          <option key={loc} value={loc}>
            {getLocaleMeta(loc).nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
