import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Clock } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { listGuides } from "@/lib/content/mdx";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { Badge } from "@/components/ui/badge";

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
    subpath: "/guides",
    title:
      locale === "th"
        ? "คู่มือและบทความการเซ็นเอกสาร PDF"
        : "PDF Signing Guides & Tutorials",
    description:
      locale === "th"
        ? "รวมบทความสอนวิธีเซ็น PDF บนมือถือ ทำรูปลายเซ็นโปร่งใส ส่งขออนุมัติเอกสาร และเคล็ดลับสำหรับ SMEs"
        : "Practical guides on signing PDFs on mobile, transparent signature images, email approvals, and Thai dates.",
  });
}

export default async function GuidesIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const guides = listGuides(locale);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="max-w-2xl">
        <Badge variant="teal" className="mb-3">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{locale === "th" ? "คู่มือการใช้งาน" : "Guides"}</span>
        </Badge>
        <h1 className="text-3xl font-bold text-slate-900">
          {locale === "th"
            ? "คู่มือและบทความการจัดการเอกสาร PDF"
            : "PDF Signing & Approval Guides"}
        </h1>
        <p className="mt-2 text-slate-600">
          {locale === "th"
            ? "รวมวิธีใช้งานจริงแบบเข้าใจง่ายสำหรับการเซ็นเอกสารด้วยตัวเองและส่งขออนุมัติออนไลน์"
            : "Step-by-step tutorials for self-signing PDFs and running smooth approval workflows."}
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {guides.map((g) => (
          <Link
            key={g.slug}
            href={`/${locale}/guides/${g.slug}`}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition-colors hover:border-teal-500"
          >
            <div>
              {g.draft && (
                <Badge variant="amber" className="mb-2">
                  รอตรวจโดยเจ้าของเว็บ
                </Badge>
              )}
              <h2 className="text-lg font-bold text-slate-900">{g.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {g.description}
              </p>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {g.readingMinutes} {locale === "th" ? "นาที" : "min read"}
              </span>
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
