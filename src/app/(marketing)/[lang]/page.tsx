import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronDown, Lock, Mail } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isDraftLocale, isLocale } from "@/lib/i18n";
import {
  buildLocalizedMetadata,
  faqPageJsonLd,
  organizationJsonLd,
  webSiteJsonLd,
} from "@/lib/seo/metadata";
import { listGuides, PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { EnvelopeDropzone } from "@/components/pdf/EnvelopeDropzone";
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
      title: dict.home.toolSelfSignTitle,
      desc: dict.home.toolSelfSignDesc,
    },
    {
      href: `/${locale}/sign-pdf`,
      title: dict.home.toolSealTitle,
      desc: dict.home.toolSealDesc,
    },
    {
      href: `/${locale}/request-signatures`,
      title: dict.home.toolRequestTitle,
      desc: dict.home.toolRequestDesc,
    },
    {
      href: `/${locale}/approve-documents`,
      title: dict.home.toolApproveTitle,
      desc: dict.home.toolApproveDesc,
    },
    {
      href: `/${locale}/add-date-name-pdf`,
      title: dict.home.toolDateTitle,
      desc: dict.home.toolDateDesc,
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


  const t = isTh
    ? {
        privacyNote: "ไฟล์ของคุณไม่ถูกอัปโหลด ประมวลผลบนเครื่องนี้เท่านั้น",
        sendCta: "ส่งให้ผู้อื่นลงนาม",
        sendNote: "ส่งได้สูงสุด 10 คน ผู้รับไม่ต้องสมัครสมาชิก",
        facts: ["ใช้งานฟรี", "ไม่ต้องสมัครเพื่อเซ็นเอง", "ไม่มีโฆษณาในหน้าเอกสาร"],
        routeTitle: "ส่งเอกสารให้ผู้อื่นลงนามได้อย่างไร",
        routeLead:
          "คำขอลายเซ็นเดินทางเหมือนจดหมายลงทะเบียน แต่ละขั้นตอนถูกบันทึกเวลาไว้ และรวมเป็นหน้าประวัติการลงนามท้ายเอกสาร",
        routeStops: [
          { mark: "ส่งออก", title: "อัปโหลดและกำหนดจุดลงนาม", body: "เลือกไฟล์ PDF ระบุผู้ลงนามหรือผู้อนุมัติ และวางช่องลายเซ็นให้แต่ละคน" },
          { mark: "ลงนาม", title: "ผู้ลงนามได้รับลิงก์ทางอีเมล", body: "เปิดลิงก์แล้วลงนามได้ทันทีบนมือถือหรือคอมพิวเตอร์ ไม่ต้องสมัครสมาชิก" },
          { mark: "อนุมัติ", title: "ผู้อนุมัติพิจารณาเอกสาร", body: "กดอนุมัติ หรือปฏิเสธพร้อมระบุเหตุผล ตามลำดับที่คุณกำหนดหรือพร้อมกัน" },
          { mark: "เสร็จสิ้น", title: "ทุกคนได้รับเอกสารฉบับสมบูรณ์", body: "PDF ที่ลงนามครบ พร้อมหน้าประวัติการลงนามและค่า SHA-256" },
        ],
        routeLink: "อ่านวิธีส่งขอลายเซ็นโดยละเอียด",
        ratesTitle: "เลือกวิธีที่เหมาะกับเอกสารของคุณ",
        ratesLead: "ทั้งสองวิธีใช้งานฟรี และไม่มีโฆษณาในหน้าที่แสดงเอกสารของคุณ",
        rateFeature: "หัวข้อ",
        rateLocal: "เซ็นด้วยตัวเอง",
        rateLocalSub: "ประมวลผลบนเครื่อง",
        rateAir: "ส่งขอลายเซ็น",
        rateAirSub: "ทางอีเมล สูงสุด 10 คน",
        anywhereTitle: "รองรับเอกสารจากทุกประเทศ",
        anywhereFacts: [
          { title: "ไฟล์ไม่ออกจากเครื่อง", body: "โหมดเซ็นเองทำงานในเบราว์เซอร์ทั้งหมด หน้าเซ็นไม่มีสคริปต์โฆษณา และไม่มีการส่งไฟล์ผ่านเครือข่าย" },
          { title: "ภาษาไทยและอักษรอื่นแสดงถูกต้อง", body: "สระและวรรณยุกต์ไม่ลอย ตัวอักษรจีน ญี่ปุ่น และอาหรับคมชัด" },
          { title: "เอกสารสแกนเอียงก็วางตรง", body: "หน้าที่หมุน 90°, 180°, 270° หรือมี CropBox ลายเซ็นในไฟล์ที่ได้อยู่ตรงกับที่เห็นบนจอ" },
        ],
        datesCaption: "รูปแบบวันที่ที่รองรับ",
        dateRows: [
          ["พุทธศักราช", "29 พ.ย. 2569"],
          ["คริสต์ศักราช", "29 Nov 2026"],
          ["ปีศักราชญี่ปุ่น", "令和8年11月29日"],
          ["ปีหมินกั๋ว (ไต้หวัน)", "民國115年11月29日"],
          ["ISO 8601", "2026-11-29"],
        ],
        faqTitle: "คำถามที่พบบ่อย",
        guidesTitle: "คู่มือ",
        guidesAll: "ดูคู่มือทั้งหมด",
        toolsTitle: "บริการทั้งหมด",
        closeTitle: "พร้อมลงนามเอกสารแล้วหรือยัง",
        closeBody: "เลือกไฟล์ PDF แล้วเริ่มได้ทันที ไม่ต้องสมัคร ไม่ต้องอัปโหลด",
        closeCta: "เซ็น PDF ตอนนี้",
      }
    : {
        privacyNote: "Your file is not uploaded. It is processed on this device only.",
        sendCta: "Request signatures",
        sendNote: "Up to 10 people. Recipients don't need an account.",
        facts: ["Free to use", "No account needed to sign", "No ads on document pages"],
        routeTitle: "How a signature request works",
        routeLead:
          "A request travels like registered mail. Every step is time-stamped and collected into an audit page attached to the final document.",
        routeStops: [
          { mark: "POSTED", title: "Upload and place fields", body: "Choose the PDF, add signers or approvers, and mark where each person signs." },
          { mark: "SIGNED", title: "Signers get an email link", body: "They open it and sign on any phone or computer. No account needed." },
          { mark: "APPROVED", title: "Approvers review", body: "They approve, or decline with a reason, in the order you set or all at once." },
          { mark: "RETURNED", title: "Everyone gets the final PDF", body: "Fully signed, with an audit page and SHA-256 hashes of both files." },
        ],
        routeLink: "Read the full guide to signature requests",
        ratesTitle: "Choose the right way to sign",
        ratesLead: "Both are free, and no page that shows your document ever carries an ad.",
        rateFeature: "Topic",
        rateLocal: "Sign it yourself",
        rateLocalSub: "Processed on your device",
        rateAir: "Request signatures",
        rateAirSub: "By email, up to 10 people",
        anywhereTitle: "Built for documents from any country",
        anywhereFacts: [
          { title: "Your file stays on your device", body: "Self-sign runs entirely in your browser. The editor loads no ad scripts and sends no file over the network." },
          { title: "Every script displays correctly", body: "Thai marks sit where they belong; Chinese, Japanese and Arabic stay crisp." },
          { title: "Scanned pages line up", body: "Pages rotated 90°, 180° or 270°, or cropped, still get the signature exactly where you placed it on screen." },
        ],
        datesCaption: "Supported date formats",
        dateRows: [
          ["Gregorian", "29 Nov 2026"],
          ["Thai Buddhist Era", "29 พ.ย. 2569"],
          ["Japanese era", "令和8年11月29日"],
          ["ROC (Minguo)", "民國115年11月29日"],
          ["ISO 8601", "2026-11-29"],
        ],
        faqTitle: "Frequently asked questions",
        guidesTitle: "Guides",
        guidesAll: "All guides",
        toolsTitle: "All services",
        closeTitle: "Ready to sign?",
        closeBody: "Choose a PDF and start now. No account, no upload.",
        closeCta: "Sign a PDF now",
      };

  const orgLd = organizationJsonLd(locale);
  const webSiteLd = webSiteJsonLd(locale);
  const faqLd = faqPageJsonLd(faqs, locale);

  const sectionTitle =
    "font-display text-[1.75rem] font-bold leading-tight tracking-[-0.01em] text-ink sm:text-[2.25rem]";
  const sheet =
    "rounded-lg border border-air-deep bg-white";

  const homeDraft = PAGE_DRAFT_FLAGS.home || isDraftLocale(locale);

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!homeDraft} />
      <DraftBanner isDraft={homeDraft} />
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

      <main>
        {/* Hero: a letter sheet with an airmail edge */}
        <section aria-labelledby="hero-title" className="bg-air/60">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
            <div className={`${sheet} overflow-hidden shadow-[0_1px_2px_rgb(20_33_61/0.06),0_12px_32px_-20px_rgb(20_33_61/0.35)]`}>
              <div aria-hidden="true" className="par-avion h-1.5" />
              <div className="grid gap-10 px-5 py-8 sm:px-10 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-14 lg:py-14">
                <div className="lg:col-span-6">
                  <h1
                    id="hero-title"
                    className="font-display text-[2.25rem] font-bold leading-[1.08] tracking-[-0.02em] text-ink text-balance sm:text-5xl lg:text-[3rem]"
                  >
                    {dict.home.heroTitle}
                  </h1>
                  <p className="mt-5 max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink-soft sm:text-lg">
                    {dict.home.heroSubtitle}
                  </p>
                  <ul className="mt-7 hidden space-y-2.5 lg:block">
                    {t.facts.map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-[0.95rem] text-ink">
                        <Check className="h-4 w-4 shrink-0 text-avion" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-5 lg:col-span-6">
                  <div id="drop" className="scroll-mt-24">
                    <EnvelopeDropzone locale={locale} />
                  </div>
                  <p className="flex items-start gap-2 text-sm text-ink-soft">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-avion" aria-hidden="true" />
                    {t.privacyNote}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-air-deep pt-5">
                    <Link
                      href={`/${locale}/request-signatures`}
                      data-testid="hero-request-cta"
                      className="inline-flex min-h-12 items-center gap-2 rounded-md border border-ink/25 bg-white px-5 text-base font-semibold text-ink transition-colors hover:border-avion hover:text-avion"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span>{t.sendCta}</span>
                    </Link>
                    <span className="text-sm text-ink-soft">{t.sendNote}</span>
                  </div>
                  <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:hidden">
                    {t.facts.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-ink">
                        <Check className="h-4 w-4 shrink-0 text-avion" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 pb-8">
          {/* How a request travels: four registered-mail steps */}
          <section aria-labelledby="route-title" className="mt-16 sm:mt-24">
            <div className="max-w-2xl">
              <h2 id="route-title" className={sectionTitle}>
                {t.routeTitle}
              </h2>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink-soft">
                {t.routeLead}
              </p>
            </div>

            <ol className="relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              <li
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[12%] top-[24px] hidden border-t border-dashed border-avion/40 lg:block"
              />
              {t.routeStops.map((stop, i) => (
                <li key={stop.mark} className="relative flex flex-col items-start lg:items-center lg:text-center">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 bg-white font-display text-lg font-bold ring-8 ring-white ${i === 3 ? "border-stamp text-stamp" : "border-avion text-avion"}`}
                  >
                    {i + 1}
                  </span>
                  <span className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{stop.mark}</span>
                  <h3 className="mt-1 text-base font-semibold text-ink">{stop.title}</h3>
                  <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-ink-soft">{stop.body}</p>
                </li>
              ))}
            </ol>

            <Link
              href={`/${locale}/request-signatures`}
              className="mt-10 inline-flex items-center gap-1.5 font-semibold text-avion underline decoration-avion/30 hover:decoration-avion"
            >
              {t.routeLink}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </section>

          {/* Comparison */}
          <section aria-labelledby="rates-title" className="mt-16 sm:mt-24">
            <h2 id="rates-title" className={sectionTitle}>
              {t.ratesTitle}
            </h2>
            <p className="mt-2 text-[1.0625rem] text-ink-soft">{t.ratesLead}</p>
            <div className={`${sheet} mt-6 overflow-x-auto`}>
              <table className="w-full min-w-[640px] border-collapse text-start text-[0.95rem]">
                <thead>
                  <tr className="border-b border-air-deep bg-air/50 text-ink">
                    <th scope="col" className="w-[24%] px-5 py-4 text-start text-sm font-semibold text-ink-soft">
                      {t.rateFeature}
                    </th>
                    <th scope="col" className="px-5 py-4 text-start">
                      <span className="block font-semibold">{t.rateLocal}</span>
                      <span className="block text-sm font-normal text-ink-soft">{t.rateLocalSub}</span>
                    </th>
                    <th scope="col" className="px-5 py-4 text-start">
                      <span className="block font-semibold">{t.rateAir}</span>
                      <span className="block text-sm font-normal text-ink-soft">{t.rateAirSub}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr key={row.aspect} className="border-b border-air-deep align-top last:border-b-0">
                      <th scope="row" className="px-5 py-4 text-start font-semibold text-ink">
                        {row.aspect}
                      </th>
                      <td className="px-5 py-4 leading-relaxed text-ink-soft">{row.selfSign}</td>
                      <td className="px-5 py-4 leading-relaxed text-ink-soft">{row.request}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <AdSlot
            slotEnvKey="home"
            format="horizontal"
            isDraft={PAGE_DRAFT_FLAGS.home}
            className="mt-16"
          />

          {/* Documents from any country */}
          <section aria-labelledby="anywhere-title" className="mt-16 grid gap-10 sm:mt-24 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="anywhere-title" className={sectionTitle}>
                {t.anywhereTitle}
              </h2>
              <dl className="mt-6 divide-y divide-air-deep border-y border-air-deep">
                {t.anywhereFacts.map((f) => (
                  <div key={f.title} className="py-4">
                    <dt className="font-semibold text-ink">{f.title}</dt>
                    <dd className="mt-1 max-w-[38rem] leading-relaxed text-ink-soft">{f.body}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="lg:col-span-5">
              <table className={`${sheet} w-full border-separate border-spacing-0 overflow-hidden text-[0.95rem]`}>
                <caption className="pb-3 text-start text-sm font-semibold text-ink-soft">
                  {t.datesCaption}
                </caption>
                <tbody>
                  {t.dateRows.map(([label, value], i) => (
                    <tr key={label}>
                      <th
                        scope="row"
                        className={`px-5 py-3.5 text-start font-normal text-ink-soft ${i > 0 ? "border-t border-air-deep" : ""}`}
                      >
                        {label}
                      </th>
                      <td
                        className={`px-5 py-3.5 text-end font-semibold tabular-nums text-ink ${i > 0 ? "border-t border-air-deep" : ""}`}
                      >
                        {value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* FAQ */}
          <section aria-labelledby="faq-title" className="mt-16 sm:mt-24">
            <h2 id="faq-title" className={sectionTitle}>
              {t.faqTitle}
            </h2>
            <div className={`${sheet} mt-6 divide-y divide-air-deep px-5 sm:px-8`}>
              {faqs.map((f) => (
                <details key={f.question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-ink marker:hidden">
                    <span>{f.question}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0 text-avion transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="max-w-[68ch] pb-5 leading-relaxed text-ink-soft">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Directory */}
          <section className="mt-16 grid gap-10 sm:mt-24 lg:grid-cols-2">
            <nav aria-labelledby="tools-title">
              <h2 id="tools-title" className="font-display text-xl font-bold text-ink">
                {t.toolsTitle}
              </h2>
              <ul className="mt-4 divide-y divide-air-deep border-y border-air-deep">
                {tools.map((tool, idx) => (
                  <li key={`${tool.href}-${idx}`}>
                    <Link href={tool.href} className="group flex items-center justify-between gap-4 py-3.5">
                      <span>
                        <span className="font-semibold text-ink group-hover:text-avion">{tool.title}</span>
                        <span className="mt-0.5 block text-sm text-ink-soft">{tool.desc}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-avion rtl:rotate-180" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {guides.length > 0 && (
              <nav aria-labelledby="guides-title">
                <div className="flex items-baseline justify-between">
                  <h2 id="guides-title" className="font-display text-xl font-bold text-ink">
                    {t.guidesTitle}
                  </h2>
                  <Link href={`/${locale}/guides`} className="text-sm font-semibold text-avion hover:underline">
                    {t.guidesAll}
                  </Link>
                </div>
                <ul className="mt-4 divide-y divide-air-deep border-y border-air-deep">
                  {guides.slice(0, 6).map((g) => (
                    <li key={g.slug}>
                      <Link href={`/${locale}/guides/${g.slug}`} className="group block py-3.5">
                        <span className="font-semibold text-ink group-hover:text-avion">{g.title}</span>
                        <span className="mt-0.5 line-clamp-1 block text-sm text-ink-soft">{g.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </section>

          {/* Close */}
          <section className="mt-16 overflow-hidden rounded-lg bg-ink sm:mt-24">
            <div aria-hidden="true" className="par-avion h-1.5" />
            <div className="flex flex-col items-start justify-between gap-6 px-6 py-8 sm:flex-row sm:items-center sm:px-10 sm:py-10">
              <div>
                <h2 className="font-display text-2xl font-bold text-envelope sm:text-3xl">{t.closeTitle}</h2>
                <p className="mt-1 text-air">{t.closeBody}</p>
              </div>
              <Link
                href={`/${locale}/sign-pdf`}
                data-testid="hero-self-sign-cta"
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-6 text-base font-semibold text-ink transition-colors hover:bg-air"
              >
                {t.closeCta}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
