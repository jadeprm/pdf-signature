import { SITE_CONFIG } from "@/config/site";
import net from "node:net";

/** Truncates User-Agent to <= 200 chars per Section 10 DB budget. */
export function truncateUserAgent(ua: string | null | undefined): string | null {
  if (!ua) return null;
  const cleaned = ua.replace(/[\r\n\t]+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, SITE_CONFIG.maxUserAgentLength);
}

/** Extracts a valid IPv4/IPv6 string suitable for Postgres `inet`, or null. */
export function extractClientIp(headers: Headers): string | null {
  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const raw of candidates) {
    const val = raw?.trim();
    if (val && net.isIP(val) !== 0) {
      return val;
    }
  }
  return null;
}

/** Ensures audit event metadata JSON stays <= 1 KB (1024 bytes). */
export function compactAuditMeta(
  meta: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!meta) return {};
  const serialized = JSON.stringify(meta);
  if (Buffer.byteLength(serialized, "utf8") <= SITE_CONFIG.maxAuditMetaBytes) {
    return meta;
  }
  // Truncate long string values until <= 1 KB
  const trimmed: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    trimmed[k] = typeof v === "string" ? v.slice(0, 120) : v;
  }
  if (
    Buffer.byteLength(JSON.stringify(trimmed), "utf8") <=
    SITE_CONFIG.maxAuditMetaBytes
  ) {
    return trimmed;
  }
  return { truncated: true };
}
