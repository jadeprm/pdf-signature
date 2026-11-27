import { SITE_CONFIG } from "@/config/site";

const URL_CANDIDATE_RE =
  /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|net|org|co|io|th|go\.th|ac\.th|co\.th|in\.th|app|dev|me|xyz|ly|gl|link|site|online|info|biz)(?:\/[^\s<>()]*)?/gi;

const FREE_MAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "yahoo.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
]);

export function extractEmailDomain(email: string): string | null {
  const idx = email.lastIndexOf("@");
  if (idx === -1) return null;
  const domain = email.slice(idx + 1).trim().toLowerCase();
  return domain || null;
}

export interface MessageValidationResult {
  ok: boolean;
  sanitized: string;
  blockedLinks: string[];
  error?: "MESSAGE_TOO_LONG" | "DISALLOWED_LINKS";
}

/**
 * Enforces plain-text-only messages (<= 1000 chars) and blocks all links
 * except links to the verified sender's own custom domain (anti-phishing).
 */
export function validateRequestMessage(
  raw: string | null | undefined,
  senderEmail?: string | null
): MessageValidationResult {
  // Strip control chars (except newlines/tabs) and HTML tags
  const plain = String(raw ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

  if (plain.length > SITE_CONFIG.maxMessageLength) {
    return {
      ok: false,
      sanitized: plain.slice(0, SITE_CONFIG.maxMessageLength),
      blockedLinks: [],
      error: "MESSAGE_TOO_LONG",
    };
  }

  const ownerDomain = senderEmail ? extractEmailDomain(senderEmail) : null;
  const allowOwnerDomain =
    ownerDomain && !FREE_MAIL_DOMAINS.has(ownerDomain) ? ownerDomain : null;

  const matches = plain.match(URL_CANDIDATE_RE) ?? [];
  const blockedLinks: string[] = [];

  for (const match of matches) {
    // Ignore if part of an email address (preceded by @)
    const idx = plain.indexOf(match);
    if (idx > 0 && plain[idx - 1] === "@") continue;

    let hostname = "";
    try {
      const normalized = /^https?:\/\//i.test(match)
        ? match
        : `https://${match}`;
      hostname = new URL(normalized).hostname.toLowerCase();
    } catch {
      blockedLinks.push(match);
      continue;
    }

    const allowed =
      allowOwnerDomain &&
      (hostname === allowOwnerDomain ||
        hostname.endsWith(`.${allowOwnerDomain}`));

    if (!allowed) {
      blockedLinks.push(match);
    }
  }

  if (blockedLinks.length > 0) {
    return {
      ok: false,
      sanitized: plain,
      blockedLinks,
      error: "DISALLOWED_LINKS",
    };
  }

  return { ok: true, sanitized: plain, blockedLinks: [] };
}
