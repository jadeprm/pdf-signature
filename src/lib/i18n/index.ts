import { SITE_CONFIG, type Locale } from "@/config/site";
import { th } from "./th";
import { en } from "./en";
import type { Dictionary } from "./types";

const DICTIONARIES: Record<Locale, Dictionary> = { th, en };

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "th" || value === "en";
}

export function resolveLocale(value: string | undefined | null): Locale {
  return isLocale(value) ? value : SITE_CONFIG.defaultLocale;
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[SITE_CONFIG.defaultLocale];
}

export type { Dictionary, Locale };
