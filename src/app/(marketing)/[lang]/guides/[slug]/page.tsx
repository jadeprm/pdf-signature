import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArrowLeft } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { getGuide, listGuides } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { AdSlot } from "@/components/ads/AdSlot";
import { ConsentAndAdSenseScripts } from "@/components/ads/ConsentAndAdSenseScripts";

export function generateStaticParams() {
  const params: Array<{ lang: string; slug: string }> = [];
  for (const lang of SITE_CONFIG.locales) {
    for (const g of listGuides(lang)) {
      params.push({ lang, slug: g.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  const doc = getGuide(locale, slug);
  if (!doc) return {};
  return buildLocalizedMetadata({
    locale,
    subpath: `/guides/${doc.slug}`,
    title: doc.title,
    description: doc.description,
    isDraft: doc.draft,
  });
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const doc = getGuide(locale, slug);
  if (!doc) notFound();

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!doc.draft} />
      <DraftBanner isDraft={doc.draft} />

      <article className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href={`/${locale}/guides`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{locale === "th" ? "คู่มือทั้งหมด" : "All guides"}</span>
        </Link>

        <div className="mt-6 space-y-5 text-slate-800 leading-relaxed [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-5 [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-teal-700 [&_a]:underline [&_blockquote]:rounded-xl [&_blockquote]:border [&_blockquote]:border-amber-200 [&_blockquote]:bg-amber-50 [&_blockquote]:p-4 [&_blockquote]:text-xs [&_blockquote]:text-amber-950">
          <MDXRemote source={doc.content} />
        </div>

        {/* Policy-safe ad slot — completely suppressed while doc.draft === true */}
        <AdSlot slotEnvKey="guide" format="horizontal" isDraft={doc.draft} />
      </article>
    </>
  );
}
