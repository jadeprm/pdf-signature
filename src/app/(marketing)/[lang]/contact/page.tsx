import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ReviewMarker } from "@/components/content/ReviewMarker";
import { effectiveIsDraft } from "@/lib/content/review-markers";
import { ContactFormClient } from "./ContactFormClient";

const IS_CONTACT_DRAFT = effectiveIsDraft(PAGE_DRAFT_FLAGS.contact, true);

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
    subpath: "/contact",
    title: locale === "th" ? "ติดต่อเรา" : "Contact Us",
    description: "Contact support or report abuse.",
    isDraft: IS_CONTACT_DRAFT,
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  return (
    <>
      <DraftBanner isDraft={IS_CONTACT_DRAFT} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-12">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {isTh ? "ติดต่อเรา" : "Contact Us"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isTh
              ? "สอบถามการใช้งาน แจ้งปัญหา หรือใช้สิทธิเจ้าของข้อมูลส่วนบุคคล (PDPA)"
              : "Questions, abuse reports, or privacy requests."}
          </p>
        </div>
        <ReviewMarker
          text={
            isTh
              ? "[[REVIEW: ระบุอีเมลและที่อยู่ติดต่อทางการ]]"
              : "[[REVIEW: Add official support email and operator address]]"
          }
        />
        <ContactFormClient locale={lang} />
      </main>
    </>
  );
}
