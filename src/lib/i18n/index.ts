import { SITE_CONFIG, type Locale } from "@/config/site";
import { en } from "./en";
import { th } from "./th";
import { hi } from "./hi";
import { bn } from "./bn";
import { ur } from "./ur";
import { zh_Hans } from "./zh-Hans";
import { zh_Hant } from "./zh-Hant";
import { ja } from "./ja";
import { ko } from "./ko";
import { formatIcu, type IcuValues } from "./icu";
import { isEnabledLocale, getLocaleMeta } from "./locales";
import type { Dictionary } from "./types";

const DICTIONARIES: Partial<Record<Locale, Dictionary>> & { en: Dictionary } = {
  en,
  th,
  hi,
  bn,
  ur,
  "zh-Hans": zh_Hans,
  "zh-Hant": zh_Hant,
  ja,
  ko,
};

export function isLocale(value: string | undefined | null): value is Locale {
  return isEnabledLocale(value);
}

export function resolveLocale(value: string | undefined | null): Locale {
  return isLocale(value) ? value : SITE_CONFIG.defaultLocale;
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[SITE_CONFIG.defaultLocale];
}

export function tMessage(
  template: string,
  values?: IcuValues,
  locale: Locale = SITE_CONFIG.defaultLocale
): string {
  return formatIcu(template, values, getLocaleMeta(locale).bcp47);
}

export { DICTIONARIES, formatIcu, getLocaleMeta };
export * from "./locales";
export type { Dictionary, Locale, IcuValues };
