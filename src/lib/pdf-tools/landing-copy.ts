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
  "pdf-to-images": {
    steps: [
      "Choose a PDF. Every page renders inside your browser tab.",
      "Pick JPG or PNG and a resolution (72, 150 or 300 DPI).",
      "Download individual page images or every page together as a ZIP archive.",
    ],
    sections: [
      { heading: "Sharp exports at the DPI you need", body: "72 DPI is compact for messaging apps, 150 DPI suits screens and documents, and 300 DPI keeps fine print crisp for printing." },
      { heading: "Private by design", body: "Rendering and ZIP packaging happen strictly on your device. Nothing is uploaded." },
    ],
    faqs: [
      { q: "JPG or PNG — which should I choose?", a: "Choose JPG for smaller photos and scans, or PNG for sharp diagrams and text without compression artifacts." },
    ],
  },
  "images-to-pdf": {
    steps: [
      "Choose one or more JPG or PNG photos and put them in order.",
      "Pick A4, US Letter or fit-to-image, along with margins and orientation.",
      "Convert and download a single PDF, or go straight to sign it.",
    ],
    sections: [
      { heading: "Phone photos stay upright", body: "EXIF orientation tags from phone cameras are respected automatically so portrait and landscape shots land the right way up." },
      { heading: "Private by design", body: "Your photos are combined into a PDF locally in your browser and never uploaded." },
    ],
    faqs: [
      { q: "Which image formats work?", a: "JPG/JPEG and PNG files are supported directly on-device." },
    ],
  },
  watermark: {
    steps: [
      "Choose a PDF in your browser.",
      "Type watermark text (any script) or pick a PNG/JPG stamp image, then set opacity, angle, position and page range.",
      "Apply and download the watermarked PDF.",
    ],
    sections: [
      { heading: "Works with every script", body: "Text watermarks are rendered using your browser's own font shaping before embedding, so Thai, Hindi, Bengali, Urdu, Chinese, Japanese, Korean and English stamps look crisp without garbled characters." },
      { heading: "Private by design", body: "Watermarking runs inside your browser tab. Your document and stamp image are never uploaded." },
    ],
    faqs: [
      { q: "Can I watermark only specific pages?", a: "Yes. Leave the page range empty for all pages, or type ranges such as 1-3, 5." },
    ],
  },
  "page-numbers": {
    steps: [
      "Choose a PDF.",
      "Pick corner or center placement, numbering format, starting number and numeral script.",
      "Apply and download your numbered PDF.",
    ],
    sections: [
      { heading: "Local numerals built in", body: "Number pages with Latin digits (1, 2, 3), Thai (๑, ๒, ๓), Devanagari (१, २, ३), Bengali (১, ২, ৩) or Urdu/Eastern Arabic-Indic (۱, ۲, ۳)." },
      { heading: "Private by design", body: "Page numbers are stamped locally in your browser. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Can I start numbering from a page other than 1?", a: "Yes. Set the starting number or specify a page range to skip a cover page." },
    ],
  },
  protect: {
    steps: [
      "Choose a PDF in your browser.",
      "Enter a password to lock the PDF with AES-256 encryption, and choose printing/copying permissions.",
      "Download the password-protected PDF.",
    ],
    sections: [
      { heading: "Strong AES-256 encryption on your device", body: "Encryption runs locally via qpdf WebAssembly inside your browser tab. Neither your PDF nor your password is ever sent to a server." },
      { heading: "Keep your password safe", body: "Because nothing is uploaded, we cannot recover a forgotten password." },
    ],
    faqs: [
      { q: "Does playdf see my password?", a: "No. Both the PDF and the password stay in your browser's memory and are cleared when you close the tab." },
    ],
  },
  unlock: {
    steps: [
      "Choose a password-protected PDF that you are authorized to open.",
      "Type the document's current password.",
      "Download a decrypted copy without password prompts.",
    ],
    sections: [
      { heading: "Password always required", body: "This tool removes password protection only when you provide the valid password. It never attempts to crack or bypass unknown PDF passwords." },
      { heading: "Private by design", body: "Decryption runs locally in your browser via qpdf WebAssembly. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Can I unlock a PDF if I forgot the password?", a: "No. You must enter the document's password to decrypt it." },
    ],
  },
  ocr: {
    steps: [
      "Choose a scanned PDF in your browser.",
      "Pick English, Thai, or English + Thai recognition.",
      "Download a searchable PDF with an invisible text layer, plus the extracted plain text.",
    ],
    sections: [
      { heading: "Self-hosted OCR, zero uploads", body: "Tesseract WebAssembly and the English and Thai language models are hosted on this site and run inside your browser tab. Scanned pages are never uploaded." },
      { heading: "Speed note", body: "OCR runs on your device's CPU, so long multi-page scans may take a few seconds per page." },
    ],
    faqs: [
      { q: "Which OCR languages are supported right now?", a: "English (eng), Thai (tha), and combined English + Thai (eng+tha)." },
    ],
  },
  "pdf-to-word": {
    steps: [
      "Choose a text-based PDF in your browser.",
      "Convert on-device into an editable .docx Word file.",
      "Download the .docx file without uploading your document.",
    ],
    sections: [
      { heading: "Honest layout note", body: "On-device extraction preserves paragraphs, reading order and page breaks for text-based PDFs. Complex multi-column layouts, embedded drawings, and scanned-only pages have limited layout fidelity. For scanned PDFs, run OCR PDF first." },
      { heading: "Private by design", body: "Text extraction and .docx packaging happen inside your browser tab. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Can I convert Word back to PDF here?", a: "No. Accurate Word-to-PDF rendering requires a full office layout engine; use your word processor's Print to PDF or Export PDF feature." },
    ],
  },
  "pdf-to-excel": {
    steps: [
      "Choose a PDF containing tables or lists.",
      "Convert on-device into an .xlsx Excel workbook (one worksheet per PDF page).",
      "Download the spreadsheet without uploading your document.",
    ],
    sections: [
      { heading: "Honest layout note", body: "Columns are inferred from horizontal text spacing and numbers are stored as numeric cells. Complex merged cells, rotated tables, or scanned-only PDFs may need manual cleanup after export." },
      { heading: "Private by design", body: "Extraction and .xlsx packaging run locally in your browser. Nothing is uploaded." },
    ],
    faqs: [
      { q: "Does it work with Google Sheets and LibreOffice?", a: "Yes. The output is a standard OpenXML .xlsx workbook." },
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
  "pdf-to-images": {
    steps: [
      "เลือกไฟล์ PDF ทุกหน้าจะถูกเรนเดอร์บนเบราว์เซอร์ของคุณเท่านั้น",
      "เลือกไฟล์ JPG หรือ PNG และความละเอียด (72, 150 หรือ 300 DPI)",
      "ดาวน์โหลดทีละหน้า หรือดาวน์โหลดทั้งหมดเป็นไฟล์ ZIP ในคลิกเดียว",
    ],
    sections: [
      { heading: "เลือกความละเอียดให้เหมาะกับงาน", body: "72 DPI เหมาะส่งแชต, 150 DPI เหมาะดูบนหน้าจอ, และ 300 DPI คมชัดสำหรับงานพิมพ์" },
      { heading: "ความเป็นส่วนตัว", body: "การแปลงรูปและสร้างไฟล์ ZIP ทำงานบนอุปกรณ์ของคุณทั้งหมด ไม่มีการอัปโหลด" },
    ],
    faqs: [
      { q: "ควรเลือก JPG หรือ PNG", a: "JPG ไฟล์เล็กเหมาะกับภาพสแกนและภาพถ่าย ส่วน PNG คมชัดเหมาะกับข้อความและแผนภาพ" },
    ],
  },
  "images-to-pdf": {
    steps: [
      "เลือกรูปภาพ JPG หรือ PNG ตั้งแต่ 1 รูปขึ้นไป แล้วเรียงลำดับ",
      "เลือกขนาดหน้า A4, US Letter หรือพอดีรูป พร้อมขอบหน้าและแนวกระดาษ",
      "กดแปลงเพื่อดาวน์โหลด PDF ไฟล์เดียว หรือส่งไปเซ็นต่อทันที",
    ],
    sections: [
      { heading: "ภาพจากมือถือไม่ตะแคง", body: "ระบบอ่านค่า EXIF orientation ของภาพถ่ายให้อัตโนมัติ เพื่อให้รูปตั้งตรงตามจริง" },
      { heading: "ความเป็นส่วนตัว", body: "รูปภาพทั้งหมดถูกรวมเป็น PDF ในเบราว์เซอร์ของคุณ ไม่ถูกอัปโหลดไปยังเซิร์ฟเวอร์" },
    ],
    faqs: [
      { q: "รองรับไฟล์ภาพแบบใดบ้าง", a: "รองรับ JPG/JPEG และ PNG บนอุปกรณ์โดยตรง" },
    ],
  },
  watermark: {
    steps: [
      "เลือกไฟล์ PDF บนเบราว์เซอร์ของคุณ",
      "พิมพ์ข้อความลายน้ำ (รองรับภาษาไทยและทุกภาษา) หรือเลือกรูป PNG/JPG ปรับความโปร่งใส มุมเอียง ตำแหน่ง และช่วงหน้า",
      "กดบันทึกและดาวน์โหลดไฟล์ที่ใส่ลายน้ำแล้ว",
    ],
    sections: [
      { heading: "ภาษาไทยไม่เพี้ยน", body: "ข้อความลายน้ำถูกเรนเดอร์ด้วยฟอนต์ของเบราว์เซอร์ก่อนฝังลง PDF ทำให้สระและวรรณยุกต์ภาษาไทย รวมถึงภาษาเอเชียอื่น ๆ แสดงผลถูกต้องคมชัด" },
      { heading: "ความเป็นส่วนตัว", body: "การใส่ลายน้ำทำงานบนเบราว์เซอร์ของคุณเท่านั้น ไฟล์เอกสารและรูปภาพไม่ถูกอัปโหลด" },
    ],
    faqs: [
      { q: "ใส่ลายน้ำเฉพาะบางหน้าได้ไหม", a: "ได้ เว้นช่องช่วงหน้าไว้เพื่อใส่ทุกหน้า หรือระบุช่วง เช่น 1-3, 5" },
    ],
  },
  "page-numbers": {
    steps: [
      "เลือกไฟล์ PDF",
      "เลือกตำแหน่งเลขหน้า รูปแบบ เลขเริ่มต้น และระบบตัวเลข (อารบิก หรือเลขไทย ฯลฯ)",
      "กดบันทึกและดาวน์โหลดไฟล์ที่มีเลขหน้า",
    ],
    sections: [
      { heading: "รองรับเลขไทยและตัวเลขหลายภาษา", body: "เลือกใส่เลขหน้าได้ทั้งตัวเลขอารบิก (1, 2, 3), เลขไทย (๑, ๒, ๓), เทวนาครี, เบงกาลี และอูรดู" },
      { heading: "ความเป็นส่วนตัว", body: "การใส่เลขหน้าทำบนเบราว์เซอร์ของคุณ ไม่มีการอัปโหลดไฟล์" },
    ],
    faqs: [
      { q: "เริ่มนับเลขหน้าจากเลขอื่นได้ไหม", a: "ได้ กำหนดเลขเริ่มต้นหรือระบุช่วงหน้าเพื่อเว้นหน้าปกได้" },
    ],
  },
  protect: {
    steps: [
      "เลือกไฟล์ PDF บนเบราว์เซอร์ของคุณ",
      "ตั้งรหัสผ่านเพื่อเข้ารหัสแบบ AES-256 และเลือกสิทธิ์การพิมพ์หรือคัดลอกข้อความ",
      "ดาวน์โหลดไฟล์ PDF ที่ล็อกรหัสผ่านแล้ว",
    ],
    sections: [
      { heading: "เข้ารหัส AES-256 บนอุปกรณ์ของคุณ", body: "การเข้ารหัสทำงานด้วย qpdf WebAssembly ในเบราว์เซอร์ของคุณ ไฟล์และรหัสผ่านไม่ถูกส่งไปยังเซิร์ฟเวอร์" },
      { heading: "เก็บรหัสผ่านไว้ให้ปลอดภัย", body: "เนื่องจากไม่มีการอัปโหลด เราไม่สามารถกู้คืนรหัสผ่านที่ลืมได้" },
    ],
    faqs: [
      { q: "เว็บเห็นรหัสผ่านของฉันไหม", a: "ไม่เห็น ทั้งไฟล์ PDF และรหัสผ่านอยู่ในหน่วยความจำเบราว์เซอร์ของคุณเท่านั้น" },
    ],
  },
  unlock: {
    steps: [
      "เลือกไฟล์ PDF ที่ล็อกรหัสผ่านและคุณมีสิทธิ์เปิดดู",
      "กรอกรหัสผ่านปัจจุบันของเอกสาร",
      "ดาวน์โหลดสำเนา PDF ที่ปลดล็อกแล้ว",
    ],
    sections: [
      { heading: "ต้องใช้รหัสผ่านที่ถูกต้องเสมอ", body: "เครื่องมือนี้ใช้ลบรหัสผ่านของไฟล์ที่คุณทราบรหัสผ่านอยู่แล้วเท่านั้น ไม่มีการแฮ็กหรือเลี่ยงการเข้ารหัส" },
      { heading: "ความเป็นส่วนตัว", body: "การปลดล็อกทำงานบนเบราว์เซอร์ของคุณด้วย qpdf WebAssembly ไม่มีการอัปโหลดไฟล์" },
    ],
    faqs: [
      { q: "ปลดล็อกไฟล์ที่ลืมรหัสผ่านได้ไหม", a: "ไม่ได้ คุณต้องกรอกรหัสผ่านที่ถูกต้องของเอกสาร" },
    ],
  },
  ocr: {
    steps: [
      "เลือกไฟล์ PDF ที่สแกนมาบนเบราว์เซอร์ของคุณ",
      "เลือกภาษาที่ต้องการอ่าน: อังกฤษ, ไทย หรือ อังกฤษ + ไทย",
      "ดาวน์โหลด PDF ที่ค้นหาและคัดลอกข้อความได้ พร้อมไฟล์ข้อความ .txt",
    ],
    sections: [
      { heading: "OCR ทำงานบนเครื่องของคุณทั้งหมด", body: "เอนจิน Tesseract WebAssembly และโมเดลภาษาอังกฤษ/ไทยโฮสต์อยู่บนเว็บนี้และทำงานในแท็บเบราว์เซอร์ของคุณ เอกสารที่สแกนไม่ถูกอัปโหลด" },
      { heading: "ความเร็วในการประมวลผล", body: "การรู้จำตัวอักษรใช้ CPU ของอุปกรณ์ ไฟล์หลายหน้าอาจใช้เวลาสองสามวินาทีต่อหน้า" },
    ],
    faqs: [
      { q: "รองรับภาษาอะไรบ้าง", a: "รองรับภาษาอังกฤษ (eng), ภาษาไทย (tha) และผสมไทย+อังกฤษ (eng+tha)" },
    ],
  },
  "pdf-to-word": {
    steps: [
      "เลือกไฟล์ PDF ที่มีข้อความบนเบราว์เซอร์ของคุณ",
      "กดแปลงเป็นไฟล์ Word (.docx) บนอุปกรณ์",
      "ดาวน์โหลดไฟล์ .docx โดยไม่ต้องอัปโหลดเอกสาร",
    ],
    sections: [
      { heading: "ข้อจำกัดด้านการจัดหน้า", body: "เครื่องมือดึงข้อความ ย่อหน้า และการขึ้นหน้าใหม่จาก PDF ที่มีข้อความได้ดี แต่หน้าหลายคอลัมน์ซับซ้อน รูปภาพ หรือเอกสารสแกนจะไม่คงเลย์เอาต์เดิมทั้งหมด (สำหรับเอกสารสแกนแนะนำให้ใช้เครื่องมือ OCR PDF ก่อน)" },
      { heading: "ความเป็นส่วนตัว", body: "การดึงข้อความและสร้างไฟล์ .docx ทำบนเบราว์เซอร์ของคุณทั้งหมด ไม่มีการอัปโหลด" },
    ],
    faqs: [
      { q: "แปลง Word เป็น PDF ที่นี่ได้ไหม", a: "ไม่ได้ การเรนเดอร์ไฟล์ Word ให้ตรงต้นฉบับต้องใช้เอนจินออฟฟิศเต็มรูปแบบ แนะนำให้ใช้คำสั่งส่งออก PDF จากโปรแกรม Word/Docs โดยตรง" },
    ],
  },
  "pdf-to-excel": {
    steps: [
      "เลือกไฟล์ PDF ที่มีตารางหรือรายการข้อมูล",
      "กดแปลงเป็นไฟล์ Excel (.xlsx) โดยแยก 1 ชีตต่อ 1 หน้า PDF",
      "ดาวน์โหลดสเปรดชีตโดยไม่ต้องอัปโหลดไฟล์",
    ],
    sections: [
      { heading: "ข้อจำกัดด้านการจัดหน้า", body: "ระบบแยกคอลัมน์จากระยะห่างแนวนอนและแปลงตัวเลขเป็นเซลล์ตัวเลข ตารางที่ผสานเซลล์ซับซ้อนหรือภาพสแกนอาจต้องจัดระเบียบเพิ่มเติมหลังส่งออก" },
      { heading: "ความเป็นส่วนตัว", body: "การดึงตารางและสร้างไฟล์ .xlsx ทำงานบนเบราว์เซอร์ของคุณทั้งหมด ไม่มีการอัปโหลด" },
    ],
    faqs: [
      { q: "เปิดใน Google Sheets หรือ Excel ได้ไหม", a: "ได้ ไฟล์ที่ได้เป็นมาตรฐาน OpenXML .xlsx" },
    ],
  },
};

export function getToolLandingCopy(id: ToolId, locale: Locale): ToolLandingCopy | null {
  if (locale === "en") return EN[id];
  if (locale === "th") return TH[id];
  return null;
}
