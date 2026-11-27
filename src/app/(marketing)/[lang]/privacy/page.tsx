import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ReviewMarker } from "@/components/content/ReviewMarker";
import { effectiveIsDraft } from "@/lib/content/review-markers";

const PRIVACY_HAS_MARKERS = true;
const IS_PRIVACY_DRAFT = effectiveIsDraft(PAGE_DRAFT_FLAGS.privacy, PRIVACY_HAS_MARKERS);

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
    subpath: "/privacy",
    title: locale === "th" ? "นโยบายความเป็นส่วนตัว" : "Privacy Policy",
    description: "PDPA and GDPR privacy policy including Google AdSense cookie disclosures.",
    isDraft: IS_PRIVACY_DRAFT,
  });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  return (
    <>
      <DraftBanner isDraft={IS_PRIVACY_DRAFT} />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-slate-700">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? "นโยบายความเป็นส่วนตัว (PDPA & GDPR)" : "Privacy Policy (PDPA & GDPR)"}
        </h1>
        <ReviewMarker
          text={`[[REVIEW: ระบุชื่อผู้ควบคุมข้อมูลส่วนบุคคล (Data Controller), ที่อยู่, และอีเมล DPO สำหรับ ${SITE_CONFIG.brandName} (${SITE_CONFIG.domain})]]`}
        />

        <h2 className="text-lg font-bold text-slate-900">
          1. {isTh ? "การใช้ไฟล์เอกสารของคุณ" : "How We Handle Uploaded Files"}
        </h2>
        <p>
          {isTh
            ? "ในโหมดเซ็น PDF ด้วยตัวเอง ไฟล์ PDF และลายเซ็นของคุณไม่ถูกส่งออกจากอุปกรณ์ของคุณเลย สำหรับโหมดส่งขอลายเซ็นทางอีเมล เราใช้ไฟล์ที่คุณอัปโหลดเพื่อส่งมอบบริการลงนามและจัดส่งเอกสารฉบับสมบูรณ์เท่านั้น เราไม่นำไฟล์เอกสารของคุณไปใช้เพื่อวัตถุประสงค์อื่นใด ไม่นำไปฝึก AI และไม่เปิดเผยต่อบุคคลที่สาม"
            : "In self-sign mode, your PDF and signature never leave your device. In email signature-request mode, we never use uploaded files for anything except delivering the signing and approval service."}
        </p>

        <h2 className="text-lg font-bold text-slate-900">
          2. {isTh ? "ระยะเวลาการจัดเก็บและการลบอัตโนมัติ" : "Retention & Automatic Deletion"}
        </h2>
        <p>
          {isTh
            ? "ไฟล์เอกสารที่เสร็จสมบูรณ์หรือถูกปฏิเสธจะถูกลบออกจากพื้นที่จัดเก็บส่วนตัวอัตโนมัติหลัง 30 วัน ฉบับร่างและเอกสารที่หมดอายุจะถูกลบหลัง 7 วัน (พร้อมอีเมลแจ้งเตือนล่วงหน้า 3 วัน) ส่วนข้อมูลสรุปประวัติการลงนาม (ไม่มีไฟล์แนบ) จะถูกเก็บไว้ 1 ปีแล้วลบอัตโนมัติ คุณสามารถกด 'ลบบัญชีและข้อมูลทั้งหมด' ในหน้าตั้งค่าได้ทุกเมื่อ"
            : "Completed and declined PDFs are automatically deleted after 30 days; drafts and expired documents after 7 days (with a 3-day advance email notice). Compact audit metadata (no files) is retained for 1 year. You can permanently delete your account and all files at any time from Settings."}
        </p>

        <h2 className="text-lg font-bold text-slate-900">
          3. {isTh ? "โฆษณา Google AdSense และคุกกี้" : "Google AdSense & Cookies"}
        </h2>
        <p>
          {isTh
            ? "เราแสดงโฆษณา Google AdSense เฉพาะบนหน้าเนื้อหาสาธารณะที่ผ่านการตรวจสอบแล้วเท่านั้น (ไม่โหลดสคริปต์โฆษณาในหน้าเครื่องมือเซ็น PDF, หน้าลงนาม /s/*, แดชบอร์ด หรือหน้าเข้าสู่ระบบ) Google และพาร์ทเนอร์อาจใช้คุกกี้เพื่อแสดงโฆษณาตามความยินยอมของคุณ อ่านรายละเอียดเพิ่มเติมเกี่ยวกับวิธีที่ Google ใช้ข้อมูลเมื่อคุณใช้งานเว็บไซต์พาร์ทเนอร์ได้ที่ "
            : "We display Google AdSense ads strictly on published content pages (never on /editor, /s/*, /dashboard, or auth screens). Google and partners may use cookies subject to your consent choice (Google Consent Mode v2 / CMP). Learn how Google uses data from partner sites at "}
          <a
            href="https://policies.google.com/technologies/partner-sites"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-teal-700 underline"
          >
            https://policies.google.com/technologies/partner-sites
          </a>
          .
        </p>

        <h2 className="text-lg font-bold text-slate-900">
          4. {isTh ? "สิทธิของเจ้าของข้อมูลส่วนบุคคล" : "Your Data Rights"}
        </h2>
        <p>
          {isTh
            ? "คุณสามารถขอเข้าถึง แก้ไข หรือลบบัญชีและข้อมูลส่วนบุคคลทั้งหมดของคุณได้ทุกเมื่อผ่านหน้าการตั้งค่าบัญชี หรือติดต่อเราผ่านหน้าติดต่อเรา"
            : "You may request access, correction, or permanent deletion of your account and associated data at any time via Account Settings or our Contact page."}
        </p>
        <ReviewMarker text="[[LEGAL REVIEW: ตรวจสอบรายละเอียดสิทธิ PDPA (พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล) และ GDPR (ฐานกฎหมาย, การโอนข้อมูลข้ามพรมแดนไปยัง Neon/Cloudflare R2/Resend, สิทธิขอเข้าถึง/ลบ/คัดค้าน)]]" />
      </main>
    </>
  );
}
