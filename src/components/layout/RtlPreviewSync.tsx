"use client";

import * as React from "react";
import { getLocaleMeta } from "@/lib/i18n/locales";
import type { Locale } from "@/config/site";

/**
 * Keeps <html lang="..." dir="..."> synchronized with the active locale on
 * client navigation AND supports `?dir=rtl` RTL pseudo-locale verification
 * without breaking static site generation (SSG).
 */
export function RtlPreviewSync({ locale }: { locale: Locale }) {
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const meta = getLocaleMeta(locale);
    const params = new URLSearchParams(window.location.search);
    const forcedDir = params.get("dir");
    const dir =
      forcedDir === "rtl" || forcedDir === "ltr" ? forcedDir : meta.dir;
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale]);

  return null;
}
