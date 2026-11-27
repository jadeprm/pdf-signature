import type { Metadata } from "next";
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
  title: {
    default: `${SITE_CONFIG.brandName} — เซ็นเอกสาร PDF ออนไลน์ฟรี`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description:
    "เซ็นเอกสาร PDF ออนไลน์ฟรีบนเบราว์เซอร์ ไฟล์ไม่ออกจากเครื่อง หรือส่งขอลายเซ็นและอนุมัติเอกสารทางอีเมลพร้อมประวัติการลงนาม",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${sarabun.variable} ${charm.variable} ${mali.variable} ${dancingScript.variable}`}
    >
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
