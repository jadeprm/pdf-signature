"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/config/site";

const HiFonts = dynamic(
  () => import("./fonts/HiFonts").then((m) => m.HiFonts),
  { ssr: false }
);
const BnFonts = dynamic(
  () => import("./fonts/BnFonts").then((m) => m.BnFonts),
  { ssr: false }
);
const UrFonts = dynamic(
  () => import("./fonts/UrFonts").then((m) => m.UrFonts),
  { ssr: false }
);

/**
 * Loads script-specific self-hosted fonts strictly on matching locale routes
 * so English, Thai, and CJK pages download zero Devanagari/Bengali/Urdu font bytes.
 * CJK locales (`zh-Hans`, `zh-Hant`, `ja`, `ko`) intentionally use system font stacks.
 */
export function LocaleFontLoader({ locale }: { locale: Locale }) {
  if (locale === "hi") return <HiFonts />;
  if (locale === "bn") return <BnFonts />;
  if (locale === "ur") return <UrFonts />;
  return null;
}
