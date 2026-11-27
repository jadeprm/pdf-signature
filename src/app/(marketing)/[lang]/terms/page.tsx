import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ReviewMarker } from "@/components/content/ReviewMarker";
import { effectiveIsDraft } from "@/lib/content/review-markers";

const IS_TERMS_DRAFT = effectiveIsDraft(PAGE_DRAFT_FLAGS.terms, true);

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
    subpath: "/terms",
    title: locale === "th" ? "เงื่อนไขการใช้งาน" : "Terms of Service",
    description: "Terms of service and acceptable use policy.",
    isDraft: IS_TERMS_DRAFT,
  });
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  return (
    <>
      <DraftBanner isDraft={IS_TERMS_DRAFT} />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-slate-700">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? "เงื่อนไขการใช้งาน" : "Terms of Service"}
        </h1>
        <p>
          {isTh
            ? `${SITE_CONFIG.brandName} ให้บริการลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย (Simple Electronic Signature) ฟรีโดยไม่มีใบรับรองดิจิทัล (CA) ผู้ใช้งานมีหน้าที่ประเมินความเหมาะสมทางกฎหมายของเอกสารแต่ละประเภทด้วยตนเอง`
            : `${SITE_CONFIG.brandName} provides free simple electronic signatures (not certificate-based digital signatures). Users are responsible for determining whether this fits their legal requirements.`}
        </p>
        <p>
          {isTh
            ? "ห้ามใช้บริการนี้เพื่อส่งอีเมลหลอกลวง (Phishing), สแปม, เอกสารผิดกฎหมาย หรือปลอมแปลงตัวตน บัญชีที่ได้รับรายงานการใช้งานที่น่าสงสัยเกินกำหนดจะถูกระงับอัตโนมัติ"
            : "Phishing, spam, impersonation, and unlawful content are strictly prohibited. Accounts receiving repeated abuse reports are automatically suspended."}
        </p>
        <ReviewMarker
          text={`[[LEGAL REVIEW: ข้อจำกัดความรับผิด เขตอำนาจศาล และข้อมูลผู้ให้บริการสำหรับ ${SITE_CONFIG.domain}]] [[REVIEW]]`}
        />
      </main>
    </>
  );
}
