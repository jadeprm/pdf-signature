import type { DateFormat } from "./types";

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

function bangkokDateParts(value: Date | string | number = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const dt = value instanceof Date ? value : new Date(value);
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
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

/**
 * Formats a date in Thai Buddhist short format in Asia/Bangkok timezone
 * e.g. "27 พ.ย. 2569".
 */
export function formatThaiDate(
  value: Date | string | number = new Date()
): string {
  const { year, month, day } = bangkokDateParts(value);
  if (!year || !month || !day) return "";
  return `${day} ${TH_SHORT_MONTHS[month - 1]} ${year + 543}`;
}

/**
 * Formats a date in ISO YYYY-MM-DD format in Asia/Bangkok timezone.
 */
export function formatIsoDate(
  value: Date | string | number = new Date()
): string {
  const { year, month, day } = bangkokDateParts(value);
  if (!year || !month || !day) return "";
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function formatFieldDate(
  format: DateFormat,
  value: Date | string | number = new Date()
): string {
  return format === "iso" ? formatIsoDate(value) : formatThaiDate(value);
}

/**
 * Formats a full Bangkok timestamp for audit logs: "27 พ.ย. 2569 18:47:33 ICT".
 */
export function formatBangkokDateTime(
  value: Date | string | number = new Date()
): string {
  const dt = value instanceof Date ? value : new Date(value);
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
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
