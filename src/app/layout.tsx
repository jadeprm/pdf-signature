import type { Metadata } from "next";
import { headers } from "next/headers";
import { Sarabun } from "next/font/google";
import { SITE_CONFIG } from "@/config/site";
import "./globals.css";

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

const verificationOther: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION?.trim()) {
  verificationOther["naver-site-verification"] =
    process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION.trim();
}
if (process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION?.trim()) {
  verificationOther["baidu-site-verification"] =
    process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION.trim();
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: `${SITE_CONFIG.brandName} — Free PDF Sign, Seals & Approvals`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description:
    "Free e-signature and PDF seal tool built for real-world Asian paperwork — stamps, local calendars, complex scripts — that works for everyone.",
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim()
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.trim() }
      : {}),
    ...(Object.keys(verificationOther).length > 0
      ? { other: verificationOther }
      : {}),
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading x-nonce lets Next.js stamp the per-request CSP nonce onto all
  // framework hydration scripts so production CSP requires zero 'unsafe-inline'.
  try {
    await headers();
  } catch {
    // static fallback during build-only contexts
  }

  return (
    <html
      lang={SITE_CONFIG.defaultLocale}
      dir="ltr"
      className={sarabun.variable}
    >
      <body className="min-h-screen bg-white text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
