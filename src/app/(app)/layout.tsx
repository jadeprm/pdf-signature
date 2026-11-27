import type { Metadata } from "next";
import { Charm, Mali, Dancing_Script } from "next/font/google";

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
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Private application route group (/editor, /s/*, /dashboard/*, /admin/*, /login).
 * - NEVER loads Google AdSense scripts or renders ads.
 * - Scopes signature handwriting fonts (Charm, Mali, Dancing Script) exclusively
 *   to signing/editor routes so marketing landing pages stay lean.
 */
export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${charm.variable} ${mali.variable} ${dancingScript.variable}`}>
      {children}
    </div>
  );
}
