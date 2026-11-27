import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ReviewMarker } from "@/components/content/ReviewMarker";
import { effectiveIsDraft } from "@/lib/content/review-markers";

const IS_COOKIES_DRAFT = effectiveIsDraft(PAGE_DRAFT_FLAGS.cookies, true);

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
    subpath: "/cookies",
    title: locale === "th" ? "นโยบายคุกกี้" : "Cookie Policy",
    description: "Essential session cookies and Google AdSense consent controls.",
    isDraft: IS_COOKIES_DRAFT,
  });
}

export default async function CookiesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  return (
    <>
      <DraftBanner isDraft={IS_COOKIES_DRAFT} />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-slate-700">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? "นโยบายคุกกี้" : "Cookie Policy"}
        </h1>
        <p>
          {isTh
            ? "1) คุกกี้ที่จำเป็น: ใช้เฉพาะเพื่อรักษาสถานะการเข้าสู่ระบบสำหรับผู้ที่ส่งขอลายเซ็นทางอีเมล และบันทึกการตั้งค่าความยินยอมคุกกี้ (โหมดเซ็น PDF ด้วยตัวเองไม่จำเป็นต้องใช้คุกกี้บัญชี)"
            : "1) Strictly necessary cookies: used only for authenticated sender sessions and remembering your consent preference."}
        </p>
        <p>
          {isTh
            ? "2) คุกกี้โฆษณา (Google AdSense): โหลดเฉพาะบนหน้าเนื้อหาสาธารณะที่ผ่านการตรวจสอบแล้วเท่านั้น หากคุณปฏิเสธความยินยอม ระบบจะร้องขอโฆษณาแบบไม่เจาะจงตัวบุคคล (Non-personalized / limited ads) แทน และไม่มีคุกกี้โฆษณาใดทำงานในหน้า /editor, /s/* หรือ /dashboard"
            : "2) Advertising cookies (Google AdSense): loaded only on published content pages. Refusing consent switches requests to non-personalized / limited ads. Zero ad scripts run on /editor, /s/*, or /dashboard."}
        </p>
        <ReviewMarker text="[[LEGAL REVIEW: ตรวจสอบความสอดคล้องกับ Google CMP (EEA/UK/CH) และ PDPA]] [[REVIEW]]" />
      </main>
    </>
  );
}
