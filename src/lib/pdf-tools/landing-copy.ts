import type { Locale } from "@/config/site";
import { isDraftLocale } from "@/lib/i18n/locales";
import type { ToolId } from "./registry";

/**
 * Long-form landing copy per tool. English and Thai are authored; other
 * locales show the localized hero only (they are draft locales). Every tool
 * landing stays `draft: true` until owner review, so no ads run on it yet.
 */
export interface ToolLandingCopy {
  steps: string[];
  sections: Array<{ heading: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
}

export const TOOL_LANDING_DRAFT = true;

export function toolLandingIsDraft(locale: Locale, draftOverride = TOOL_LANDING_DRAFT): boolean {
  return draftOverride || isDraftLocale(locale);
}

const EN: Record<ToolId, ToolLandingCopy> = {
  compress: {
    steps: [
      "Choose a PDF. It opens in a tool page that runs only in your browser.",
      "Pick Light, Balanced or Strong. Balanced suits most email and upload limits.",
      "Download the smaller PDF, or go straight on to sign it.",
    ],
    sections: [
      {
        heading: "What gets smaller",
        body: "Most of a large PDF's size is images: scanned pages and photos. The tool re-encodes those images at a resolution that still reads well on screen and on paper. Text, vector drawings, fonts, links and form layout are left exactly as they were, so text stays sharp and searchable.",
      },
      {
        heading: "When the file does not shrink",
        body: "A PDF made only of text is already compact. If compression would not make the file smaller, you get your original file back unchanged rather than a bigger one.",
      },
      {
        heading: "Private by design",
        body: "The file is read and rewritten inside your browser tab. It is not uploaded, and the tool page runs no ad or analytics scripts.",
      },
    ],
    faqs: [
      { q: "Is my PDF uploaded?", a: "No. Compression runs on your device. The tool page only allows network requests to this site's own files, and none of them carry your document." },
      { q: "Will scanned signatures and stamps stay readable?", a: "Yes at Light and Balanced. Strong lowers image quality the most, so check stamps and small print before you send." },
      { q: "Is there a size limit?", a: "Files up to 150 MB work on most computers. Very large files need more memory, so a phone may be slower." },
    ],
  },
  merge: {
    steps: [
      "Choose two or more PDFs.",
      "Put them in order with the arrows.",
      "Merge and download one PDF.",
    ],
    sections: [
      { heading: "Pages are copied, not re-printed", body: "Each page keeps its original text, fonts, size and rotation. Merging does not rasterize pages or reduce quality." },
      { heading: "Private by design", body: "Your files are combined in your browser and are never uploaded." },
    ],
    faqs: [
      { q: "How many files can I merge?", a: "Up to 50 at once. The total is limited by your device's memory." },
      { q: "Are bookmarks and form fields kept?", a: "Pages, text and images are kept. Bookmarks and fillable form fields from the source files may not carry over." },
    ],
  },
  split: {
    steps: [
      "Choose a PDF.",
      "Type page ranges such as 1-3, 5, 8-, or split every N pages.",
      "Download each part as its own PDF.",
    ],
    sections: [
      { heading: "Range examples", body: "1-3 takes pages 1 to 3. 5 takes page 5 alone. 8- takes page 8 to the end. Each range you type becomes a separate file." },
      { heading: "Private by design", body: "Splitting happens in your browser. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Can I extract just one page?", a: "Yes. Type its page number on its own, for example 4." },
      { q: "Does splitting lower quality?", a: "No. Pages are copied as they are." },
    ],
  },
  rotate: {
    steps: [
      "Choose a PDF.",
      "Click a page to turn it, or rotate every page at once.",
      "Apply and download.",
    ],
    sections: [
      { heading: "Fix scans the right way up", body: "Phone scans and copier output often come out sideways. Rotation is saved in the PDF itself, so it shows the right way in every viewer and when printed." },
      { heading: "Private by design", body: "Rotation runs in your browser. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Does rotating re-compress the page?", a: "No. Only the page's rotation setting changes." },
    ],
  },
  organize: {
    steps: [
      "Choose a PDF to see every page.",
      "Move, rotate, duplicate or delete pages, or add a blank page.",
      "Apply and download the new PDF.",
    ],
    sections: [
      { heading: "One place for page changes", body: "Reorder an application pack, remove a blank scan, add a blank page for notes, or duplicate a form page before filling it in." },
      { heading: "Private by design", body: "Changes are made in your browser. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Is the original file changed?", a: "No. You download a new PDF. The original on your device stays as it was." },
    ],
  },
};

const TH: Record<ToolId, ToolLandingCopy> = {
  compress: {
    steps: [
      "เลือกไฟล์ PDF ระบบจะเปิดหน้าเครื่องมือที่ทำงานบนเบราว์เซอร์ของคุณเท่านั้น",
      "เลือกระดับ เบา สมดุล หรือสูงสุด ระดับสมดุลเหมาะกับการแนบอีเมลและอัปโหลดแบบฟอร์มส่วนใหญ่",
      "ดาวน์โหลดไฟล์ที่เล็กลง หรือไปเซ็นต่อได้ทันที",
    ],
    sections: [
      { heading: "อะไรถูกบีบอัด", body: "ขนาดส่วนใหญ่ของ PDF ไฟล์ใหญ่มาจากรูปภาพ เช่น หน้าที่สแกนและรูปถ่าย เครื่องมือจะเข้ารหัสรูปเหล่านั้นใหม่ที่ความละเอียดที่ยังอ่านชัดทั้งบนจอและเมื่อพิมพ์ ส่วนข้อความ เส้นกราฟิก ฟอนต์ และลิงก์จะไม่ถูกแตะต้อง ข้อความจึงยังคมชัดและค้นหาได้" },
      { heading: "ถ้าไฟล์ไม่เล็กลง", body: "PDF ที่มีแต่ข้อความมักเล็กอยู่แล้ว ถ้าบีบอัดแล้วไม่เล็กลง ระบบจะคืนไฟล์ต้นฉบับให้โดยไม่เปลี่ยนแปลง" },
      { heading: "ความเป็นส่วนตัว", body: "ไฟล์ถูกอ่านและเขียนใหม่ในแท็บเบราว์เซอร์ของคุณ ไม่ถูกอัปโหลด และหน้าเครื่องมือไม่มีสคริปต์โฆษณาหรือสคริปต์วิเคราะห์" },
    ],
    faqs: [
      { q: "ไฟล์ PDF ถูกอัปโหลดหรือไม่", a: "ไม่ การบีบอัดทำงานบนอุปกรณ์ของคุณ หน้าเครื่องมืออนุญาตให้เชื่อมต่อได้เฉพาะไฟล์ของเว็บนี้เอง และไม่มีคำขอใดส่งเอกสารของคุณ" },
      { q: "ลายเซ็นและตรายางที่สแกนไว้ยังอ่านชัดไหม", a: "ชัดในระดับเบาและสมดุล ระดับสูงสุดลดคุณภาพรูปมากที่สุด ควรตรวจตรายางและตัวหนังสือเล็กก่อนส่ง" },
      { q: "จำกัดขนาดไฟล์ไหม", a: "ไฟล์ไม่เกิน 150 MB ใช้ได้บนคอมพิวเตอร์ส่วนใหญ่ ไฟล์ใหญ่มากต้องใช้หน่วยความจำมาก บนมือถืออาจช้ากว่า" },
    ],
  },
  merge: {
    steps: ["เลือก PDF ตั้งแต่ 2 ไฟล์ขึ้นไป", "เรียงลำดับด้วยปุ่มลูกศร", "กดรวมแล้วดาวน์โหลดเป็นไฟล์เดียว"],
    sections: [
      { heading: "หน้าถูกคัดลอก ไม่ได้พิมพ์ใหม่", body: "ทุกหน้าคงข้อความ ฟอนต์ ขนาด และการหมุนเดิมไว้ การรวมไฟล์ไม่ทำให้คุณภาพลดลง" },
      { heading: "ความเป็นส่วนตัว", body: "ไฟล์ถูกรวมในเบราว์เซอร์ของคุณ ไม่ถูกอัปโหลด" },
    ],
    faqs: [
      { q: "รวมได้กี่ไฟล์", a: "ครั้งละไม่เกิน 50 ไฟล์ ขนาดรวมขึ้นกับหน่วยความจำของอุปกรณ์" },
      { q: "บุ๊กมาร์กและช่องกรอกฟอร์มยังอยู่ไหม", a: "หน้า ข้อความ และรูปภาพยังอยู่ครบ แต่บุ๊กมาร์กและช่องกรอกฟอร์มจากไฟล์ต้นทางอาจไม่ติดมาด้วย" },
    ],
  },
  split: {
    steps: ["เลือกไฟล์ PDF", "พิมพ์ช่วงหน้า เช่น 1-3, 5, 8- หรือแยกทุก N หน้า", "ดาวน์โหลดแต่ละส่วนเป็น PDF แยกกัน"],
    sections: [
      { heading: "ตัวอย่างช่วงหน้า", body: "1-3 คือหน้า 1 ถึง 3, 5 คือหน้า 5 หน้าเดียว, 8- คือหน้า 8 จนถึงหน้าสุดท้าย แต่ละช่วงจะได้ไฟล์แยกกัน" },
      { heading: "ความเป็นส่วนตัว", body: "การแยกไฟล์ทำในเบราว์เซอร์ ไม่มีการอัปโหลด" },
    ],
    faqs: [
      { q: "ดึงหน้าเดียวได้ไหม", a: "ได้ พิมพ์เลขหน้านั้นอย่างเดียว เช่น 4" },
      { q: "แยกไฟล์แล้วคุณภาพลดไหม", a: "ไม่ลด หน้าถูกคัดลอกตามเดิม" },
    ],
  },
  rotate: {
    steps: ["เลือกไฟล์ PDF", "คลิกที่หน้าเพื่อหมุน หรือหมุนทุกหน้าพร้อมกัน", "บันทึกและดาวน์โหลด"],
    sections: [
      { heading: "แก้หน้าสแกนให้ตรง", body: "ไฟล์สแกนจากมือถือหรือเครื่องถ่ายเอกสารมักออกมาตะแคง การหมุนถูกบันทึกใน PDF จึงแสดงถูกทิศในทุกโปรแกรมและเมื่อพิมพ์" },
      { heading: "ความเป็นส่วนตัว", body: "การหมุนทำในเบราว์เซอร์ ไม่มีการอัปโหลด" },
    ],
    faqs: [{ q: "หมุนแล้วหน้าถูกบีบอัดใหม่ไหม", a: "ไม่ เปลี่ยนเฉพาะค่าการหมุนของหน้า" }],
  },
  organize: {
    steps: ["เลือกไฟล์ PDF เพื่อดูทุกหน้า", "ย้าย หมุน ทำสำเนา ลบหน้า หรือเพิ่มหน้าว่าง", "บันทึกและดาวน์โหลด PDF ใหม่"],
    sections: [
      { heading: "จัดการหน้าในที่เดียว", body: "เรียงเอกสารประกอบการสมัครใหม่ ลบหน้าสแกนว่าง เพิ่มหน้าว่างไว้จดบันทึก หรือทำสำเนาหน้าแบบฟอร์มก่อนกรอก" },
      { heading: "ความเป็นส่วนตัว", body: "การแก้ไขทำในเบราว์เซอร์ ไม่มีการอัปโหลด" },
    ],
    faqs: [{ q: "ไฟล์ต้นฉบับถูกเปลี่ยนไหม", a: "ไม่ คุณจะได้ PDF ไฟล์ใหม่ ไฟล์เดิมในเครื่องยังเหมือนเดิม" }],
  },
};

export function getToolLandingCopy(id: ToolId, locale: Locale): ToolLandingCopy | null {
  if (locale === "en") return EN[id];
  if (locale === "th") return TH[id];
  return null;
}
