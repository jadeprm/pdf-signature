import { notFound } from "next/navigation";
import { ShieldCheck, Lock, Trash2, KeyRound } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  return buildLocalizedMetadata({
    locale,
    subpath: "/security",
    title: locale === "th" ? "ความปลอดภัยของข้อมูล" : "Data Security",
    description:
      "How client-side PDF signing, R2 encryption at rest, short-TTL presigned URLs, and automatic deletion protect your files.",
    isDraft: PAGE_DRAFT_FLAGS.security,
  });
}

export default async function SecurityPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  const cards = [
    {
      icon: <ShieldCheck className="h-5 w-5 text-teal-700" />,
      title: isTh
        ? "เซ็นเองบนเครื่อง 100% (Client-Side)"
        : "100% Client-Side Self-Sign",
      body: isTh
        ? "ในหน้าเซ็น PDF ด้วยตัวเอง ไฟล์ PDF และลายเซ็นประมวลผลบนเบราว์เซอร์ของคุณทั้งหมด ไม่อัปโหลดขึ้นเซิร์ฟเวอร์ ไม่สร้างข้อมูลในฐานข้อมูล และไม่มีสคริปต์โฆษณาทำงานบนหน้าเครื่องมือ"
        : "In self-sign mode, files and signatures stay strictly in your browser, generate zero database rows, and run on an ad-free route.",
    },
    {
      icon: <Lock className="h-5 w-5 text-teal-700" />,
      title: isTh
        ? "จัดเก็บแบบส่วนตัวและเข้ารหัส (Encryption at Rest)"
        : "Private Encrypted Storage",
      body: isTh
        ? "เอกสารที่ส่งขอลายเซ็นทางอีเมลถูกอัปโหลดตรงสู่บัคเก็ตส่วนตัว Cloudflare R2 แบบเข้ารหัสในขณะพักข้อมูล และเข้าถึงได้ผ่านลิงก์ Presigned URL อายุสั้นเฉพาะผู้มีสิทธิ์เท่านั้น"
        : "Signature-request PDFs upload directly to a private Cloudflare R2 bucket encrypted at rest and are served exclusively via short-TTL authorized presigned URLs.",
    },
    {
      icon: <KeyRound className="h-5 w-5 text-teal-700" />,
      title: isTh
        ? "โทเคนแบบสุ่มใช้ครั้งเดียวและป้องกัน Phishing"
        : "Single-Use Hashed Tokens & Anti-Phishing",
      body: isTh
        ? "ลิงก์ลงนามสุ่มขนาด 32 ไบต์ เก็บเฉพาะค่าแฮช SHA-256 ล้างทิ้งทันทีหลังใช้งานหรือหมดอายุ แสดงอีเมลผู้ส่งที่ยืนยันแล้วชัดเจน และเปิดใช้ OTP ทางอีเมลเพิ่มได้"
        : "32-byte random recipient tokens are stored only as SHA-256 hashes, cleared immediately upon action or expiry, with verified sender display and optional email OTP.",
    },
    {
      icon: <Trash2 className="h-5 w-5 text-teal-700" />,
      title: isTh
        ? "ลบไฟล์อัตโนมัติและสิทธิการลบข้อมูล (PDPA)"
        : "Automatic Retention & One-Click Deletion",
      body: isTh
        ? "ลบไฟล์เสร็จสมบูรณ์/ปฏิเสธอัตโนมัติใน 30 วัน และฉบับร่าง/หมดอายุใน 7 วัน (แจ้งเตือนล่วงหน้า 3 วัน) เก็บเฉพาะสรุปประวัติการลงนาม (ไม่มีไฟล์) 1 ปี และลบบัญชีพร้อมไฟล์ทั้งหมดได้ทันทีในหน้าตั้งค่า"
        : "Files are purged automatically after 30 days (completed/declined) or 7 days (draft/expired) with 3-day advance warning. Compact audit summaries (no files) stay 1 year, and users can delete all data anytime.",
    },
  ];

  return (
    <>
      <DraftBanner isDraft={PAGE_DRAFT_FLAGS.security} />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? "ความปลอดภัยของข้อมูล" : "Data Security"}
        </h1>
        <p className="mt-2 text-slate-600">
          {isTh
            ? `แนวทางการออกแบบความปลอดภัยและความเป็นส่วนตัวของ ${SITE_CONFIG.brandName}`
            : `Security and privacy architecture of ${SITE_CONFIG.brandName}.`}
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {cards.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
                {c.icon}
              </div>
              <h2 className="text-base font-bold text-slate-900">{c.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
