import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";
import { buildLocalizedMetadata, faqPageJsonLd } from "@/lib/seo/metadata";
import { formatCopyRespectingMarkers } from "@/lib/content/review-markers";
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
  return buildLocalizedMetadata({
    locale,
    subpath: "/faq",
    title: locale === "th" ? "คำถามที่พบบ่อย (FAQ)" : "Frequently Asked Questions",
    description: "Answers about free PDF signing, privacy, quotas, and audit trails.",
    isDraft: PAGE_DRAFT_FLAGS.faq,
  });
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const isTh = lang === "th";

  const items = isTh
    ? [
        {
          question: "ใช้งานฟรีจริงหรือไม่ มีค่าใช้จ่ายแอบแฝงไหม?",
          answer:
            "ฟรี 100% ไม่มีแพ็กเกจเสียเงินในช่วงเปิดตัว เว็บไซต์มีรายได้จากโฆษณา Google AdSense เฉพาะบนหน้าเนื้อหาและคู่มือเท่านั้น",
        },
        {
          question: "โหมดเซ็น PDF ด้วยตัวเองปลอดภัยแค่ไหน?",
          answer:
            "ไฟล์ PDF และลายเซ็นทำงานบนเบราว์เซอร์ของคุณทั้งหมด 100% ไม่มีไฟล์ใดถูกอัปโหลดขึ้นเซิร์ฟเวอร์ และไม่มีโฆษณาในหน้าเครื่องมือ",
        },
        {
          question: "ส่งขอลายเซ็นทางอีเมลได้วันละกี่เอกสาร?",
          answer:
            "ผู้ส่งที่ยืนยันอีเมลแล้วส่งได้ฟรีสูงสุด 5 เอกสารต่อวัน และ 30 เอกสารต่อเดือน (ส่วนการเซ็นเองไม่จำกัด)",
        },
        {
          question: "ไฟล์เอกสารที่อัปโหลดเพื่อส่งขอลายเซ็นจะถูกเก็บไว้นานแค่ไหน?",
          answer:
            "เอกสารที่เสร็จสมบูรณ์หรือถูกปฏิเสธจะถูกลบอัตโนมัติหลัง 30 วัน ฉบับร่างหรือหมดอายุลบหลัง 7 วัน โดยแจ้งเตือนล่วงหน้า 3 วัน",
        },
        {
          question: "ลายเซ็นจากเว็บไซต์นี้เป็นลายมือชื่อดิจิทัลแบบใบรับรองหรือไม่?",
          answer:
            "ไม่ใช่ เว็บไซต์ให้บริการลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย (Simple Electronic Signature) พร้อมประวัติการลงนาม ผู้ใช้งานมีหน้าที่ตรวจสอบความเหมาะสมตามข้อกำหนดทางกฎหมาย [[LEGAL REVIEW]]",
        },
      ]
    : [
        {
          question: "Is it completely free?",
          answer:
            "Yes. Self-signing is unlimited and email signature requests are free up to 5/day and 30/month, supported by policy-safe Google AdSense on content pages.",
        },
        {
          question: "Do files stay on my device when I self-sign?",
          answer:
            "Yes. Self-signing happens 100% client-side in your browser with zero uploads and zero ad scripts on the editor route.",
        },
        {
          question: "How long are signature-request files stored?",
          answer:
            "Completed and declined PDFs are automatically deleted after 30 days (drafts and expired requests after 7 days), with a 3-day advance email reminder.",
        },
        {
          question: "Are these certificate-based digital signatures?",
          answer:
            "No. This service provides simple electronic signatures with SHA-256 audit trails. Users are responsible for confirming legal suitability. [[LEGAL REVIEW]]",
        },
      ];

  const safeItems = items.map((item) => ({
    question: formatCopyRespectingMarkers(item.question),
    answer: formatCopyRespectingMarkers(item.answer),
  }));

  const jsonLd = faqPageJsonLd(safeItems, lang);

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!PAGE_DRAFT_FLAGS.faq} />
      <DraftBanner isDraft={PAGE_DRAFT_FLAGS.faq} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">
          {isTh ? "คำถามที่พบบ่อย (FAQ)" : "Frequently Asked Questions"}
        </h1>

        <div className="mt-8 space-y-4">
          {safeItems.map((item) => (
            <section
              key={item.question}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <h2 className="text-base font-bold text-slate-900">
                {item.question}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </p>
            </section>
          ))}
        </div>

        <AdSlot
          slotEnvKey="guide"
          format="horizontal"
          isDraft={PAGE_DRAFT_FLAGS.faq}
        />
      </main>
    </>
  );
}
