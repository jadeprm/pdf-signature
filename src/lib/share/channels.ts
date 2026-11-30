import type { Locale } from "@/config/site";

export type ShareChannelId =
  | "copy"
  | "whatsapp"
  | "line"
  | "wechat"
  | "kakaotalk"
  | "telegram"
  | "imo"
  | "email";

export interface ShareChannelItem {
  id: ShareChannelId;
  label: string;
  /** External share URL if supported without SDK, or null for QR / plain-link copy flows */
  href: string | null;
  mode: "link" | "qr" | "copy";
  helperNote?: string;
}

/**
 * Returns zero-SDK messaging share channels prioritized for the visitor's market:
 * - India / Pakistan: WhatsApp first
 * - Bangladesh: WhatsApp, Telegram, imo (plain link)
 * - Japan / Thailand / Taiwan: LINE first
 * - China: WeChat via on-device QR code (zero WeChat JS SDK)
 * - Korea: KakaoTalk via plain link copy (zero Kakao JS SDK)
 */
export function getRecommendedChannelOrder(locale: Locale): ShareChannelId[] {
  switch (locale) {
    case "hi":
    case "ur":
      return ["whatsapp", "copy", "telegram", "email"];
    case "bn":
      return ["whatsapp", "telegram", "imo", "copy", "email"];
    case "ja":
    case "th":
    case "zh-Hant":
      return ["line", "copy", "whatsapp", "email"];
    case "zh-Hans":
      return ["wechat", "copy", "email"];
    case "ko":
      return ["kakaotalk", "copy", "email"];
    default:
      return ["copy", "whatsapp", "line", "telegram", "wechat", "email"];
  }
}

export function buildShareChannels(options: {
  url: string;
  title: string;
  locale: Locale;
  message?: string;
}): ShareChannelItem[] {
  const text =
    options.message?.trim() ||
    `Please review and sign "${options.title}": ${options.url}`;
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(options.url);
  const encodedTitle = encodeURIComponent(options.title);

  const catalog: Record<ShareChannelId, ShareChannelItem> = {
    copy: {
      id: "copy",
      label: "Copy link",
      href: null,
      mode: "copy",
    },
    whatsapp: {
      id: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodedText}`,
      mode: "link",
    },
    line: {
      id: "line",
      label: "LINE",
      href: `https://line.me/R/msg/text/?${encodedText}`,
      mode: "link",
    },
    wechat: {
      id: "wechat",
      label: "WeChat QR",
      href: null,
      mode: "qr",
      helperNote: "Scan with WeChat to open or forward this link (generated on-device, zero SDK).",
    },
    kakaotalk: {
      id: "kakaotalk",
      label: "KakaoTalk (Copy link)",
      href: null,
      mode: "copy",
      helperNote: "Copy and paste directly into KakaoTalk — no tracking SDK loaded.",
    },
    telegram: {
      id: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      mode: "link",
    },
    imo: {
      id: "imo",
      label: "imo (Copy link)",
      href: null,
      mode: "copy",
      helperNote: "Copy plain link to paste in imo chat.",
    },
    email: {
      id: "email",
      label: "Email",
      href: `mailto:?subject=${encodedTitle}&body=${encodedText}`,
      mode: "link",
    },
  };

  return getRecommendedChannelOrder(options.locale).map((id) => catalog[id]);
}
