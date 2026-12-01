import type { DateFormat, NumeralSystem } from "./types";

const TH_SHORT_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

const DIGIT_MAPS: Record<Exclude<NumeralSystem, "latin">, readonly string[]> = {
  thai: ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"],
  deva: ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"],
  beng: ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"],
  arabext: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
};

/**
 * Converts ASCII digits `0-9` into the requested script's native digits.
 */
export function toNativeDigits(
  input: string,
  system: NumeralSystem = "latin"
): string {
  if (system === "latin") return input;
  const map = DIGIT_MAPS[system];
  if (!map) return input;
  return input.replace(/[0-9]/g, (d) => map[Number(d)] ?? d);
}

function toSafeDate(value: Date | string | number = new Date()): Date {
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? new Date() : dt;
}

function tzDateParts(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Bangkok"
): { year: number; month: number; day: number } {
  const safe = toSafeDate(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(safe);

  const pick = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
  };
}

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Bangla calendar (Bangabda) — Bangladesh's revised calendar (effective 2019 / 1426 BS).
 * [[VERIFY: conversion table source]]
 *
 * Revised Bangladesh calendar specification:
 * - Pohela Boishakh (1 Boishakh) is fixed on 14 April every year.
 * - First 6 months (Boishakh through Ashwin): 31 days each (total 186 days).
 * - Kartik, Agrahayan, Poush, Magh, Chaitra: 30 days each.
 * - Falgun: 30 days in a Gregorian leap year (the Gregorian year containing Feb/Mar
 *   of that Bangabda year), 29 days in common years.
 */
export const BANGLA_MONTHS_BN = [
  "বৈশাখ",
  "জ্যৈষ্ঠ",
  "আষাঢ়",
  "শ্রাবণ",
  "ভাদ্র",
  "আশ্বিন",
  "কার্তিক",
  "অগ্রহায়ণ",
  "পৌষ",
  "মাঘ",
  "ফাল্গুন",
  "চৈত্র",
] as const;

export const BANGLA_MONTHS_EN = [
  "Boishakh",
  "Joishtho",
  "Asharh",
  "Shraban",
  "Bhadro",
  "Ashwin",
  "Kartik",
  "Agrahayan",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

export interface BanglaDate {
  year: number;
  /** 1..12 */
  month: number;
  /** 1..31 */
  day: number;
  monthNameBn: string;
  monthNameEn: string;
}

export function gregorianToBanglaRevised(
  year: number,
  month: number,
  day: number
): BanglaDate {
  const inputUtc = Date.UTC(year, month - 1, day);
  const april14SameYear = Date.UTC(year, 3, 14);
  const startGregYear = inputUtc >= april14SameYear ? year : year - 1;
  const startUtc = Date.UTC(startGregYear, 3, 14);
  const banglaYear = startGregYear - 593;

  // Falgun falls in Feb–Mar of (startGregYear + 1)
  const falgunDays = isGregorianLeapYear(startGregYear + 1) ? 30 : 29;
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let offset = Math.round((inputUtc - startUtc) / 86_400_000);
  let mIdx = 0;
  while (mIdx < 11 && offset >= monthLengths[mIdx]) {
    offset -= monthLengths[mIdx];
    mIdx++;
  }

  return {
    year: banglaYear,
    month: mIdx + 1,
    day: offset + 1,
    monthNameBn: BANGLA_MONTHS_BN[mIdx],
    monthNameEn: BANGLA_MONTHS_EN[mIdx],
  };
}

export function formatBanglaDate(
  value: Date | string | number = new Date(),
  numerals: NumeralSystem = "beng",
  timeZone = "Asia/Dhaka"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  const bd = gregorianToBanglaRevised(year, month, day);
  const raw = `${bd.day} ${bd.monthNameBn} ${bd.year}`;
  return toNativeDigits(raw, numerals);
}

/**
 * Formats a date in Thai Buddhist short format in Asia/Bangkok timezone
 * e.g. "27 พ.ย. 2569".
 */
export function formatThaiDate(
  value: Date | string | number = new Date()
): string {
  const { year, month, day } = tzDateParts(value, "Asia/Bangkok");
  if (!year || !month || !day) return "";
  return `${day} ${TH_SHORT_MONTHS[month - 1]} ${year + 543}`;
}

/**
 * Formats a date in ISO YYYY-MM-DD format in Asia/Bangkok timezone.
 */
export function formatIsoDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Bangkok"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function formatDmySlashDate(
  value: Date | string | number = new Date(),
  numerals: NumeralSystem = "latin",
  timeZone = "Asia/Kolkata"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  const raw = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
  return toNativeDigits(raw, numerals);
}

export function formatDmyDashDate(
  value: Date | string | number = new Date(),
  numerals: NumeralSystem = "latin",
  timeZone = "Asia/Karachi"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  const raw = `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
  return toNativeDigits(raw, numerals);
}

export function formatCjkYmdDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Shanghai"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  return `${year}年${month}月${day}日`;
}

export function formatKoreanDotDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Seoul"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  return `${year}. ${month}. ${day}.`;
}

export function formatJapaneseEraDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Tokyo"
): string {
  const safe = toSafeDate(value);
  return new Intl.DateTimeFormat("ja-JP-u-ca-japanese", {
    timeZone,
    era: "long",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(safe);
}

export function formatRocDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Taipei"
): string {
  const { year, month, day } = tzDateParts(value, timeZone);
  if (!year || !month || !day) return "";
  const rocYear = year - 1911;
  return rocYear > 0
    ? `民國${rocYear}年${month}月${day}日`
    : `${year}年${month}月${day}日`;
}

export function formatIndianSakaDate(
  value: Date | string | number = new Date(),
  numerals: NumeralSystem = "latin",
  localeTag: "hi-IN" | "en-IN" = "hi-IN",
  timeZone = "Asia/Kolkata"
): string {
  const safe = toSafeDate(value);
  const formatted = new Intl.DateTimeFormat(`${localeTag}-u-ca-indian`, {
    timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(safe);
  return toNativeDigits(formatted, numerals);
}

/**
 * Formats an approximate Islamic Hijri date via `islamic-umalqura` or `islamic-civil`.
 * Always surface the "approximate" disclaimer in UI because local moon-sighting
 * announcements can differ by ±1 day.
 */
export function formatHijriDate(
  value: Date | string | number = new Date(),
  calendar: "islamic-umalqura" | "islamic-civil" = "islamic-umalqura",
  numerals: NumeralSystem = "latin",
  localeTag: "ur-PK" | "en-GB" = "en-GB",
  timeZone = "Asia/Karachi"
): string {
  const safe = toSafeDate(value);
  const formatted = new Intl.DateTimeFormat(`${localeTag}-u-ca-${calendar}`, {
    timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(safe);
  return toNativeDigits(formatted, numerals);
}

export function formatChineseLunarDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Shanghai"
): string {
  const safe = toSafeDate(value);
  return new Intl.DateTimeFormat("zh-Hans-u-ca-chinese", {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(safe);
}

export function formatKoreanDangiDate(
  value: Date | string | number = new Date(),
  timeZone = "Asia/Seoul"
): string {
  const safe = toSafeDate(value);
  try {
    const parts = new Intl.DateTimeFormat("ko-KR-u-ca-dangi", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(safe);
    const rawYear = Number(
      parts.find((p) => (p.type as string) === "relatedYear" || p.type === "year")
        ?.value ?? 0
    );
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    if (rawYear > 0 && month && day) {
      const dangiYear = rawYear < 3000 ? rawYear + 2333 : rawYear;
      return `단기 ${dangiYear}. ${month}. ${day}.`;
    }
  } catch {
    // fallback if runtime ICU omits dangi
  }
  const { year, month, day } = tzDateParts(safe, timeZone);
  return `단기 ${year + 2333}. ${month}. ${day}.`;
}

export interface DateFormatOptionMeta {
  format: DateFormat;
  label: string;
  approximate?: boolean;
  approximateNote?: string;
}

export const DATE_FORMAT_META: Record<DateFormat, DateFormatOptionMeta> = {
  th: { format: "th", label: "Thai Buddhist Era (พ.ศ.)" },
  iso: { format: "iso", label: "ISO (YYYY-MM-DD)" },
  dmy_slash: { format: "dmy_slash", label: "DD/MM/YYYY" },
  dmy_dash: { format: "dmy_dash", label: "DD-MM-YYYY" },
  ymd_cjk: { format: "ymd_cjk", label: "YYYY年M月D日" },
  jp_reiwa: { format: "jp_reiwa", label: "Japanese Era (令和)" },
  roc: { format: "roc", label: "ROC (民國年)" },
  kr_dot: { format: "kr_dot", label: "YYYY. M. D." },
  indian_saka: { format: "indian_saka", label: "Indian National (Saka)" },
  hijri_umalqura: {
    format: "hijri_umalqura",
    label: "Islamic Hijri — Umm al-Qura (approximate)",
    approximate: true,
    approximateNote:
      "Approximate — local moon-sighting dates can differ by 1 day.",
  },
  hijri_civil: {
    format: "hijri_civil",
    label: "Islamic Hijri — Civil (approximate)",
    approximate: true,
    approximateNote:
      "Approximate — local moon-sighting dates can differ by 1 day.",
  },
  cn_lunar: { format: "cn_lunar", label: "Chinese Lunar (农历)" },
  kr_dangi: { format: "kr_dangi", label: "Korean Dangi (단기)" },
  bangla: { format: "bangla", label: "Bangla Calendar (বঙ্গাব্দ)" },
};

export function formatFieldDate(
  format: DateFormat,
  value: Date | string | number = new Date(),
  options?: { numerals?: NumeralSystem; localeTag?: string }
): string {
  const numerals = options?.numerals ?? "latin";
  switch (format) {
    case "iso":
      return toNativeDigits(formatIsoDate(value), numerals);
    case "th":
      return formatThaiDate(value);
    case "dmy_slash":
      return formatDmySlashDate(value, numerals);
    case "dmy_dash":
      return formatDmyDashDate(value, numerals);
    case "ymd_cjk":
      return formatCjkYmdDate(value);
    case "jp_reiwa":
      return formatJapaneseEraDate(value);
    case "roc":
      return formatRocDate(value);
    case "kr_dot":
      return formatKoreanDotDate(value);
    case "indian_saka":
      return formatIndianSakaDate(
        value,
        numerals,
        options?.localeTag === "en-IN" ? "en-IN" : "hi-IN"
      );
    case "hijri_umalqura":
      return formatHijriDate(
        value,
        "islamic-umalqura",
        numerals,
        options?.localeTag === "ur-PK" ? "ur-PK" : "en-GB"
      );
    case "hijri_civil":
      return formatHijriDate(
        value,
        "islamic-civil",
        numerals,
        options?.localeTag === "ur-PK" ? "ur-PK" : "en-GB"
      );
    case "cn_lunar":
      return formatChineseLunarDate(value);
    case "kr_dangi":
      return formatKoreanDangiDate(value);
    case "bangla":
      return formatBanglaDate(value, numerals);
    default:
      return formatIsoDate(value);
  }
}

export function isApproximateCalendar(format: DateFormat): boolean {
  return format === "hijri_umalqura" || format === "hijri_civil";
}

/**
 * Formats a full Bangkok timestamp for audit logs: "27 พ.ย. 2569 18:47:33 (Asia/Bangkok)".
 */
export function formatBangkokDateTime(
  value: Date | string | number = new Date()
): string {
  const safe = toSafeDate(value);
  const dateStr = formatThaiDate(safe);
  const timeStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(safe);
  return `${dateStr} ${timeStr} (Asia/Bangkok)`;
}
