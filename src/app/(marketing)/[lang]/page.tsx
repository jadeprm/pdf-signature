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
  Stamp,
  HelpCircle,
  BookOpen,
  Lock,
} from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import {
  buildLocalizedMetadata,
  faqPageJsonLd,
  organizationJsonLd,
  webSiteJsonLd,
} from "@/lib/seo/metadata";
import { listGuides, PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { Badge } from "@/components/ui/badge";
import { DraftBanner } from "@/components/content/DraftBanner";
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
  const isTh = locale === "th";
  const dict = getDictionary(locale);
  const guides = listGuides(locale);

  const tools = [
    {
      href: `/${locale}/sign-pdf`,
      icon: <FileSignature className="h-5 w-5" />,
      title: dict.home.toolSelfSignTitle,
      desc: dict.home.toolSelfSignDesc,
    },
    {
      href: `/${locale}/sign-pdf`,
      icon: <Stamp className="h-5 w-5" />,
      title: dict.home.toolSealTitle,
      desc: dict.home.toolSealDesc,
    },
    {
      href: `/${locale}/request-signatures`,
      icon: <Mail className="h-5 w-5" />,
      title: dict.home.toolRequestTitle,
      desc: dict.home.toolRequestDesc,
    },
    {
      href: `/${locale}/approve-documents`,
      icon: <CheckCircle2 className="h-5 w-5" />,
      title: dict.home.toolApproveTitle,
      desc: dict.home.toolApproveDesc,
    },
    {
      href: `/${locale}/add-date-name-pdf`,
      icon: <Calendar className="h-5 w-5" />,
      title: dict.home.toolDateTitle,
      desc: dict.home.toolDateDesc,
    },
  ];

  const steps = isTh
    ? [
        {
          num: "1",
          title: "เลือกไฟล์ PDF จากเครื่อง",
          desc: "ลากไฟล์ PDF ขนาดไม่เกิน 25 MB (สูงสุด 200 หน้า) มาวาง หรือเปิดบนมือถือ ระบบตรวจหัวไฟล์ %PDF- และรองรับหน้าเอกสารที่หมุน 90°/180°/270° พร้อม CropBox อย่างแม่นยำ",
        },
        {
          num: "2",
          title: "วาด พิมพ์ อัปโหลดลายเซ็น หรือใส่ช่องผู้รับ",
          desc: "สร้างลายเซ็นได้ 3 แบบ (วาดหมึกดำ/น้ำเงิน, พิมพ์ฟอนต์ลายมือไทย Charm/Mali, อัปโหลดรูปลบพื้นหลังอัตโนมัติ) พร้อมวันที่ พ.ศ./ค.ศ. และช่องข้อความ หรือส่งให้ผู้ลงนาม/ผู้อนุมัติสูงสุด 10 คนทางอีเมล",
        },
        {
          num: "3",
          title: "ดาวน์โหลดไฟล์ที่ลงนามแล้วทันที",
          desc: "รวมลายเซ็นและข้อความลงในไฟล์ PDF ใหม่ที่คมชัดโดยไม่แก้ไฟล์ต้นฉบับ สำหรับคำขอทางอีเมล ระบบแนบหน้าประวัติการลงนาม (Audit Trail) พร้อมค่า SHA-256 ให้ครบถ้วน",
        },
      ]
    : [
        {
          num: "1",
          title: "Open your PDF locally or upload for a request",
          desc: "Drop any PDF up to 25 MB and 200 pages on desktop or phone. Pages rotated 90°, 180°, or 270° with custom CropBox offsets are handled accurately so stamps land exactly where shown.",
        },
        {
          num: "2",
          title: "Place signatures, seals, dates & text",
          desc: "Draw with finger or mouse, type in handwriting fonts, upload a signature or red/blue stamp with automatic background cleanup, and insert local calendar dates (Gregorian, Buddhist Era, Japanese Era, ROC, ISO) in any script including Thai, CJK, and Arabic.",
        },
        {
          num: "3",
          title: "Download signed PDF or collect approvals",
          desc: "Flatten your fields into a clean new PDF without touching the original. For multi-party workflows, invite up to 10 signers, approvers, or CC recipients and receive the final PDF with a tamper-evident SHA-256 audit trail.",
        },
      ];

  const comparisonRows = isTh
    ? [
        {
          aspect: "ต้องสมัครสมาชิกไหม?",
          selfSign: "ไม่ต้อง — เปิดหน้าเว็บแล้วเซ็นได้ทันที",
          request: "ผู้ส่งเข้าสู่ระบบด้วย Google หรือ Magic Link (ผู้รับไม่ต้องสมัคร)",
        },
        {
          aspect: "ไฟล์ถูกอัปโหลดขึ้นเซิร์ฟเวอร์ไหม?",
          selfSign: "ไม่อัปโหลดเลย — ประมวลผลบนเบราว์เซอร์ 100% (0 network requests)",
          request: "อัปโหลดตรงสู่พื้นที่จัดเก็บส่วนตัวเข้ารหัสผ่าน Presigned URL และลบอัตโนมัติตามกำหนด",
        },
        {
          aspect: "จำนวนการใช้งานฟรี",
          selfSign: "ไม่จำกัดจำนวนไฟล์",
          request: "ฟรี 5 เอกสาร/วัน และ 30 เอกสาร/เดือน",
        },
        {
          aspect: "ผู้ลงนามและลำดับอนุมัติ",
          selfSign: "เซ็นเอง 1 คน (วางทุกหน้าได้)",
          request: "สูงสุด 10 คน (ผู้ลงนาม, ผู้อนุมัติ, CC) แบบขนานหรือเรียงลำดับ",
        },
        {
          aspect: "หน้าประวัติการลงนาม (Audit Trail)",
          selfSign: "ไฟล์ PDF ลงนามอย่างเดียว (เก็บต้นฉบับเดิมไว้)",
          request: "แนบหน้าประวัติการลงนามพร้อม SHA-256, เวลา, IP และ User-Agent",
        },
        {
          aspect: "โฆษณาในหน้าทำงาน",
          selfSign: "ไม่มีโฆษณาเลยในหน้าเครื่องมือ /editor",
          request: "ไม่มีโฆษณาเลยในหน้าแดชบอร์ด หน้าลงนาม /s/* และอีเมล",
        },
      ]
    : [
        {
          aspect: "Account required?",
          selfSign: "No — open and sign immediately",
          request: "Sender signs in with Google or Magic Link; recipients never need an account",
        },
        {
          aspect: "Does the PDF leave your device?",
          selfSign: "Never — 100% local in-browser processing (zero file network calls)",
          request: "Uploaded directly via short-TTL presigned URL to private storage, auto-deleted on schedule",
        },
        {
          aspect: "Free usage allowance",
          selfSign: "Unlimited documents",
          request: "Free up to 5 documents/day and 30/month",
        },
        {
          aspect: "Recipients & approval order",
          selfSign: "Single signer (apply signature to every page)",
          request: "Up to 10 signers, approvers, or CC recipients in parallel or sequential order",
        },
        {
          aspect: "Audit trail certificate",
          selfSign: "Clean flattened signed PDF (original untouched)",
          request: "Appended Audit Trail page with original & final SHA-256 hashes, timestamps, IP & user agent",
        },
        {
          aspect: "Ads in workspace",
          selfSign: "Zero ads and zero ad scripts on /editor",
          request: "Zero ads on /dashboard, /s/* signing pages, auth screens, and emails",
        },
      ];

  const faqs = isTh
    ? [
        {
          question: `${SITE_CONFIG.brandName} ใช้งานฟรีจริงหรือไม่?`,
          answer:
            "ฟรี 100% ไม่มีแพ็กเกจเสียเงินในช่วงเปิดตัว โหมดเซ็นเองใช้งานได้ไม่จำกัด และโหมดส่งขอลายเซ็นทางอีเมลส่งได้ฟรีวันละ 5 เอกสาร (30 เอกสาร/เดือน) โดยสนับสนุนต้นทุนผ่านโฆษณา Google AdSense เฉพาะบนหน้าเนื้อหาและคู่มือเท่านั้น",
        },
        {
          question: "ในโหมดเซ็น PDF ด้วยตัวเอง ไฟล์ของฉันถูกส่งไปที่เซิร์ฟเวอร์ไหม?",
          answer:
            "ไม่ถูกส่งเลย การเปิดหน้าเอกสาร การวาดหรืออัปโหลดลายเซ็น และการรวมเป็นไฟล์ PDF ใหม่ทำงานในเบราว์เซอร์บนอุปกรณ์ของคุณ 100% หน้า /editor ไม่โหลดสคริปต์โฆษณาและไม่ส่งคำขอเครือข่ายที่มีไฟล์เอกสาร",
        },
        {
          question: "รองรับภาษาไทย สระ/วรรณยุกต์ และวันที่ พ.ศ. ไหม?",
          answer:
            "รองรับเต็มรูปแบบ ข้อความภาษาไทยทั้งหมดถูกเรนเดอร์เป็นภาพความละเอียด 3 เท่าก่อนฝังลง PDF ทำให้สระและวรรณยุกต์ไม่ลอยหรือซ้อนทับ พร้อมรองรับวันที่ พ.ศ. (เช่น 27 พ.ย. 2569) และรูปแบบสากล",
        },
        {
          question: "เอกสารที่สแกนมาเป็นแนวนอนหรือหมุนหน้าไว้จะวางลายเซ็นเพี้ยนไหม?",
          answer:
            "ไม่เพี้ยน ระบบคำนวณพิกัดโดยอ่านค่า /Rotate (0°, 90°, 180°, 270°) และ CropBox ของแต่ละหน้า ทำให้ลายเซ็นที่บันทึกออกมาตรงกับตำแหน่งบนหน้าจอทุกมุมหมุน",
        },
        {
          question: "ผู้รับที่ได้รับอีเมลขอลายเซ็นต้องสมัครสมาชิกก่อนไหม?",
          answer:
            "ไม่ต้องสมัคร ผู้รับเปิดลิงก์เฉพาะ (/s/...) จากอีเมล ตรวจสอบอีเมลผู้ส่งที่ยืนยันแล้ว กดถัดไปตามช่องที่กำหนด เซ็นหรือกดอนุมัติ/ปฏิเสธได้ทันทีบนมือถือหรือคอมพิวเตอร์",
        },
        {
          question: "ไฟล์ที่อัปโหลดเพื่อส่งขอลายเซ็นจะถูกเก็บไว้นานแค่ไหน?",
          answer:
            "เอกสารที่เสร็จสมบูรณ์หรือถูกปฏิเสธจะถูกลบไฟล์ออกจากระบบจัดเก็บอัตโนมัติหลัง 30 วัน ส่วนฉบับร่างและเอกสารหมดอายุจะถูกลบหลัง 7 วัน โดยมีอีเมลแจ้งเตือนผู้ส่งล่วงหน้า 3 วัน และคุณสามารถกดลบบัญชีพร้อมข้อมูลทั้งหมดในหน้าตั้งค่าได้ทุกเมื่อ",
        },
        {
          question: "ลายเซ็นจากเว็บนี้เป็นลายมือชื่อดิจิทัลแบบใบรับรอง (CA) หรือไม่?",
          answer:
            "ไม่ใช่ บริการนี้สร้างลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย (Simple Electronic Signature) พร้อมประวัติการลงนาม (Audit Trail) ผู้ใช้งานมีหน้าที่ตรวจสอบความเหมาะสมตามข้อกำหนดทางกฎหมายของเอกสารแต่ละประเภท",
        },
      ]
    : [
        {
          question: `Is ${SITE_CONFIG.brandName} really free?`,
          answer:
            "Yes — 100% free with no paid tier at launch. Client-side self-signing is unlimited, and email signature requests are free up to 5 documents per day and 30 per month. Costs are supported by policy-safe Google AdSense strictly on published guides and content pages.",
        },
        {
          question: "Does my PDF leave my device when I self-sign?",
          answer:
            "Never. In self-sign mode, reading pages, drawing signatures, placing seals, and flattening the new PDF run 100% inside your browser. The /editor route loads zero ad scripts and sends zero network requests containing your document or signature.",
        },
        {
          question: "Does it support international calendars, seals, and non-Latin scripts?",
          answer:
            "Yes. Non-Latin scripts including Thai, CJK, and Arabic are rendered to high-DPI transparent graphics rather than buggy raw PDF text calls so diacritics and glyphs stay crisp, alongside local calendar formats (Gregorian, Buddhist Era, Japanese Era, ROC, ISO) and stamp/seal workflows.",
        },
        {
          question: "Will signatures shift on rotated or scanned landscape PDFs?",
          answer:
            "No. Our coordinate engine reads each page's /Rotate (0°, 90°, 180°, 270°) and CropBox offset before flattening, ensuring the output matches the on-screen preview within ~1%.",
        },
        {
          question: "Do recipients need an account to sign or approve?",
          answer:
            "Never. Each recipient receives a unique single-use signing link showing the sender's verified email prominently, with guided field navigation and optional email OTP verification — all on an ad-free page.",
        },
        {
          question: "How long are uploaded signature-request files kept?",
          answer:
            "Completed and declined files are automatically deleted from private storage after 30 days, and drafts or expired requests after 7 days (with a 3-day advance warning email). You can also permanently delete your account and all files at any time in Settings.",
        },
        {
          question: "Are these certificate-based PKI digital signatures?",
          answer:
            "No. This service produces simple electronic signatures with SHA-256 audit trails, not certificate-based digital signatures. Users are responsible for confirming suitability for their specific legal requirements.",
        },
      ];

  const orgLd = organizationJsonLd(locale);
  const webSiteLd = webSiteJsonLd(locale);
  const faqLd = faqPageJsonLd(faqs, locale);

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!PAGE_DRAFT_FLAGS.home} />
      <DraftBanner isDraft={PAGE_DRAFT_FLAGS.home} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        {/* Hero */}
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
              data-testid="hero-self-sign-cta"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-base font-semibold text-white shadow-sm hover:bg-teal-800 sm:w-auto"
            >
              <FileSignature className="h-5 w-5" />
              <span>{dict.home.ctaSelfSign}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
            <Link
              href={`/${locale}/request-signatures`}
              data-testid="hero-request-cta"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-base font-semibold text-slate-800 hover:bg-slate-50 sm:w-auto"
            >
              <Mail className="h-5 w-5 text-teal-700" />
              <span>{dict.home.ctaRequest}</span>
            </Link>
          </div>
        </section>

        {/* Tool directory */}
        <section aria-labelledby="tools-heading" className="mt-14">
          <h2 id="tools-heading" className="sr-only">
            {isTh ? "เครื่องมือทั้งหมด" : "All PDF signing tools"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {tools.map((t, idx) => (
              <Link
                key={`${t.href}-${idx}`}
                href={t.href}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-colors hover:border-teal-500"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  {t.icon}
                </div>
                <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{t.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 3-step How It Works */}
        <section
          aria-labelledby="how-it-works-heading"
          className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold text-slate-900"
          >
            {isTh
              ? "วิธีเซ็นเอกสาร PDF ออนไลน์ใน 3 ขั้นตอน"
              : "How online PDF signing works in 3 steps"}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.num}
                className="rounded-xl border border-slate-100 bg-slate-50 p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                  {s.num}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Self-sign vs Request Signatures comparison */}
        <section
          aria-labelledby="comparison-heading"
          className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <h2
            id="comparison-heading"
            className="text-2xl font-bold text-slate-900"
          >
            {isTh
              ? "เปรียบเทียบ: เซ็น PDF เอง vs ส่งขอลายเซ็นทางอีเมล"
              : "Self-Sign vs. Request Signatures — which should you use?"}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {isTh
              ? "เลือกวิธีที่เหมาะกับงานเอกสารของคุณ ทั้งสองโหมดใช้งานฟรีและไม่มีโฆษณาในหน้าทำงาน"
              : "Choose the workflow that fits your document. Both are free and keep signing workspaces completely ad-free."}
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                  <th className="px-4 py-3">
                    {isTh ? "คุณสมบัติ" : "Feature"}
                  </th>
                  <th className="px-4 py-3 text-teal-800">
                    {isTh ? "เซ็น PDF เอง (Self-Sign)" : "Self-Sign (Client-Side)"}
                  </th>
                  <th className="px-4 py-3 text-slate-900">
                    {isTh
                      ? "ส่งขอลายเซ็น / อนุมัติทางอีเมล"
                      : "Request Signatures & Approvals"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {comparisonRows.map((row) => (
                  <tr key={row.aspect}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {row.aspect}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.selfSign}</td>
                    <td className="px-4 py-3 text-slate-700">{row.request}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Core trust features & Privacy explanation */}
        <section
          aria-labelledby="privacy-heading"
          className="mt-12 grid gap-6 md:grid-cols-3"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2
              id="privacy-heading"
              className="text-lg font-bold text-slate-900"
            >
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
              {dict.home.featureAsianTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {dict.home.featureAsianDesc}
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

        {/* Detailed Privacy Architecture callout */}
        <section className="mt-8 rounded-2xl border border-teal-200 bg-teal-50/60 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <Lock className="mt-1 h-6 w-6 shrink-0 text-teal-700" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {isTh
                  ? "ความเป็นส่วนตัวที่ออกแบบตั้งแต่ระดับโครงสร้าง"
                  : "Privacy by architecture, not just promises"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {isTh
                  ? "เมื่อคุณเลือกไฟล์ในหน้าเซ็น PDF ระบบจะนำทางแบบเต็มหน้าไปยัง /editor ซึ่งเป็นเส้นทางที่ไม่มีสคริปต์โฆษณาใด ๆ และกำหนด Content-Security-Policy ที่บล็อกการส่งข้อมูลออกภายนอก สำหรับคำขอลายเซ็นทางอีเมล ไฟล์ต้นฉบับและไฟล์ฉบับสมบูรณ์ถูกเก็บในบักเก็ตส่วนตัวแบบเข้ารหัส เข้าถึงได้เฉพาะผ่านลิงก์ชั่วคราวที่ได้รับอนุญาตเท่านั้น และถูกลบอัตโนมัติตามกำหนดเวลา"
                  : "Picking a PDF on a landing page opens /editor via a full-page navigation so marketing or ad scripts can never persist into the signing workspace, reinforced by a strict route-level Content-Security-Policy. For multi-party email requests, files stay in a private encrypted bucket behind short-TTL signed URLs, are never used to train AI, and are deleted automatically on schedule."}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-teal-800">
                <Link href={`/${locale}/security`} className="underline">
                  {dict.footer.security}
                </Link>
                <Link href={`/${locale}/privacy`} className="underline">
                  {dict.footer.privacy}
                </Link>
                <Link href={`/${locale}/cookies`} className="underline">
                  {dict.footer.cookies}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Guides directory */}
        {guides.length > 0 && (
          <section
            aria-labelledby="guides-heading"
            className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="guides-heading"
                className="flex items-center gap-2 text-xl font-bold text-slate-900"
              >
                <BookOpen className="h-5 w-5 text-teal-700" />
                <span>
                  {isTh ? "คู่มือและบทความแนะนำ" : "Guides & Tutorials"}
                </span>
              </h2>
              <Link
                href={`/${locale}/guides`}
                className="text-sm font-semibold text-teal-700 hover:underline"
              >
                {isTh ? "ดูทั้งหมด" : "View all guides"}
              </Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map((g) => (
                <Link
                  key={g.slug}
                  href={`/${locale}/guides/${g.slug}`}
                  className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-teal-500"
                >
                  <h3 className="text-sm font-bold text-slate-900">{g.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {g.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQ */}
        <section
          aria-labelledby="home-faq-heading"
          className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <h2
            id="home-faq-heading"
            className="flex items-center gap-2 text-2xl font-bold text-slate-900"
          >
            <HelpCircle className="h-6 w-6 text-teal-700" />
            <span>
              {isTh ? "คำถามที่พบบ่อย" : "Frequently Asked Questions"}
            </span>
          </h2>
          <div className="mt-5 divide-y divide-slate-200">
            {faqs.map((item) => (
              <div key={item.question} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-base font-bold text-slate-900">
                  {item.question}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Policy-safe below-the-fold ad slot (suppressed while draft === true) */}
        <AdSlot
          slotEnvKey="home"
          format="horizontal"
          isDraft={PAGE_DRAFT_FLAGS.home}
        />
      </main>
    </>
  );
}
