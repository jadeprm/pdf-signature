import type { Metadata } from "next";
import { headers } from "next/headers";
import { Sarabun, Charm, Mali, Dancing_Script } from "next/font/google";
import { SITE_CONFIG } from "@/config/site";
import "./globals.css";

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

const charm = Charm({
  subsets: ["thai", "latin"],
  weight: ["400", "700"],
  variable: "--font-charm",
  display: "swap",
});

const mali = Mali({
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
  variable: "--font-mali",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-dancing",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: `${SITE_CONFIG.brandName} — Free PDF Sign, Seals & Approvals`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description:
    "Free e-signature and PDF seal tool built for real-world Asian paperwork — stamps, local calendars, complex scripts — that works for everyone.",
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
      className={`${sarabun.variable} ${charm.variable} ${mali.variable} ${dancingScript.variable}`}
    >
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
