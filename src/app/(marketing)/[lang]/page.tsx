import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ShieldCheck,
  Sparkles,
  Smartphone,
  FileSignature,
  ArrowRight,
  Mail,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { Badge } from "@/components/ui/badge";
import { AdSlot } from "@/components/ads/AdSlot";
import { ConsentAndAdSenseScripts } from "@/components/ads/ConsentAndAdSenseScripts";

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
  const dict = getDictionary(locale);
  return buildLocalizedMetadata({
    locale,
    subpath: "",
    title: dict.home.heroTitle,
    description: dict.home.heroSubtitle,
    isDraft: PAGE_DRAFT_FLAGS.home,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dict = getDictionary(locale);
  const isTh = locale === "th";

  const tools = [
    {
      href: `/${locale}/sign-pdf`,
      icon: <FileSignature className="h-5 w-5" />,
      title: isTh ? "เซ็น PDF ด้วยตัวเอง" : "Self-Sign PDF",
      desc: isTh
        ? "ทำงานบนเครื่อง 100% ไฟล์ไม่อัปโหลด ไม่ต้องสมัคร"
        : "100% client-side, zero uploads, no account.",
    },
    {
      href: `/${locale}/request-signatures`,
      icon: <Mail className="h-5 w-5" />,
      title: isTh ? "ขอลายเซ็นทางอีเมล" : "Request Signatures",
      desc: isTh
        ? "ส่งให้ผู้ลงนามสูงสุด 10 คน พร้อมหน้าประวัติการลงนาม"
        : "Invite up to 10 recipients with full audit trail.",
    },
    {
      href: `/${locale}/approve-documents`,
      icon: <CheckCircle2 className="h-5 w-5" />,
      title: isTh ? "อนุมัติเอกสารออนไลน์" : "Approve Documents",
      desc: isTh
        ? "ส่งขออนุมัติตามลำดับขั้น กดอนุมัติหรือปฏิเสธพร้อมเหตุผล"
        : "Sequential or parallel approvals with decision reasons.",
    },
    {
      href: `/${locale}/add-date-name-pdf`,
      icon: <Calendar className="h-5 w-5" />,
      title: isTh ? "เพิ่มวันที่/ชื่อลงใน PDF" : "Add Date & Name",
      desc: isTh
        ? "รองรับวันที่ พ.ศ. / ISO และภาษาไทยสระไม่ลอย"
        : "Thai Buddhist Era or ISO dates & accurate Thai text.",
    },
  ];

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!PAGE_DRAFT_FLAGS.home} />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            <Badge variant="teal">{dict.common.freeBadge}</Badge>
            <Badge variant="slate">{dict.common.localOnlyBadge}</Badge>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
            {dict.home.heroTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            {dict.home.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={`/${locale}/sign-pdf`}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-base font-semibold text-white shadow-sm hover:bg-teal-800 sm:w-auto"
            >
              <FileSignature className="h-5 w-5" />
              <span>{dict.home.ctaSelfSign}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/${locale}/request-signatures`}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-base font-semibold text-slate-800 hover:bg-slate-50 sm:w-auto"
            >
              <Mail className="h-5 w-5 text-teal-700" />
              <span>{dict.home.ctaRequest}</span>
            </Link>
          </div>
        </section>

        {/* Tool directory */}
        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-colors hover:border-teal-500"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                {t.icon}
              </div>
              <h2 className="text-base font-bold text-slate-900">{t.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{t.desc}</p>
            </Link>
          ))}
        </section>

        {/* Core trust features */}
        <section className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {dict.home.featureLocalTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {dict.home.featureLocalDesc}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {dict.home.featureThaiTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {dict.home.featureThaiDesc}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Smartphone className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {dict.home.featureMobileTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {dict.home.featureMobileDesc}
            </p>
          </div>
        </section>

        {/* Policy-safe below-the-fold ad slot (>= 150px separation from interactive controls) */}
        <AdSlot
          slotEnvKey="home"
          format="horizontal"
          isDraft={PAGE_DRAFT_FLAGS.home}
        />
      </main>
    </>
  );
}
