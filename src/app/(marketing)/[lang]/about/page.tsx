import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ReviewMarker } from "@/components/content/ReviewMarker";
import { effectiveIsDraft } from "@/lib/content/review-markers";

const IS_ABOUT_DRAFT = effectiveIsDraft(PAGE_DRAFT_FLAGS.about, true);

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
    subpath: "/about",
    title: locale === "th" ? "เกี่ยวกับเรา" : "About Us",
    description: `${SITE_CONFIG.brandName} — free public PDF signing and approval platform.`,
    isDraft: IS_ABOUT_DRAFT,
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  return (
    <>
      <DraftBanner isDraft={IS_ABOUT_DRAFT} />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-slate-700 leading-relaxed">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? `เกี่ยวกับ ${SITE_CONFIG.brandName}` : `About ${SITE_CONFIG.brandName}`}
        </h1>
        <p>
          {isTh
            ? `${SITE_CONFIG.brandName} พัฒนาขึ้นเพื่อให้ทุกคนสามารถเซ็นไฟล์ PDF ด้วยตัวเองและส่งขอลายเซ็นหรืออนุมัติเอกสารทางอีเมลได้ฟรี รวดเร็วบนมือถือ และรองรับภาษาไทยอย่างถูกต้อง`
            : `${SITE_CONFIG.brandName} makes signing PDFs and collecting email approvals free, fast on mobile, and accurate for both Thai and English documents.`}
        </p>
        <p>
          {isTh
            ? "บริการนี้ไม่มีแพ็กเกจเสียเงินในช่วงเปิดตัว โดยได้รับการสนับสนุนผ่านโฆษณา Google AdSense เฉพาะบนหน้าเนื้อหาและคู่มือเท่านั้น ไม่มีโฆษณาบนหน้าเครื่องมือเซ็นเอกสาร หน้าลงนาม หรือแดชบอร์ด"
            : "This service has no paid tier at launch and is supported by Google AdSense strictly on published content pages — never on editor, signing, or dashboard screens."}
        </p>
        <ReviewMarker
          text={`[[REVIEW: เพิ่มข้อมูลผู้ดูแลเว็บไซต์ ชื่อนิติบุคคล/ผู้พัฒนา และช่องทางติดต่อทางการที่ ${SITE_CONFIG.domain}]]`}
        />
      </main>
    </>
  );
}
