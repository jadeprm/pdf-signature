import type { Locale } from "@/config/site";
import { PAGE_DRAFT_FLAGS } from "./mdx";
import type { ToolLandingContent } from "@/components/content/ToolLandingShell";

export type ToolKey =
  | "signPdf"
  | "requestSignatures"
  | "approveDocuments"
  | "addDateNamePdf";

export function getToolLandingContent(
  key: ToolKey,
  locale: Locale
): ToolLandingContent {
  const isTh = locale === "th";

  if (key === "signPdf") {
    return isTh
      ? {
          subpath: "/sign-pdf",
          isDraft: PAGE_DRAFT_FLAGS.signPdf,
          mode: "dropzone",
          badge: "ใช้งานฟรี 100% • ไม่ต้องสมัครสมาชิก",
          h1: "เซ็น PDF ออนไลน์ฟรี ไฟล์ไม่ออกจากเครื่อง",
          subtitle:
            "วางลายเซ็น ชื่อย่อ ชื่อ-นามสกุล วันที่ พ.ศ. ข้อความ และเช็กบ็อกซ์ลงในเอกสาร PDF ได้ทันทีบนเบราว์เซอร์ ทั้งบนมือถือและคอมพิวเตอร์",
          privacyNote:
            "ไฟล์ PDF และลายเซ็นของคุณประมวลผลบนอุปกรณ์นี้ 100% ไม่มีคำขอเครือข่ายใดส่งไฟล์ของคุณขึ้นเซิร์ฟเวอร์ และไม่มีสคริปต์โฆษณาทำงานในหน้าเครื่องมือเซ็นเอกสาร",
          sections: [
            {
              heading: "วิธีเซ็นเอกสาร PDF ด้วยตัวเองใน 3 ขั้นตอนง่าย ๆ",
              paragraphs: [
                "การเซ็นเอกสาร PDF ไม่จำเป็นต้องพิมพ์กระดาษออกมาเซ็นแล้วสแกนกลับให้เสียเวลาและหมึกพิมพ์อีกต่อไป เครื่องมือเซ็น PDF บนเว็บนี้ถูกออกแบบให้ทำงานเร็วและเรียบง่ายทั้งบนโทรศัพท์มือถือหน้าจอเล็กและคอมพิวเตอร์เดสก์ท็อป โดยไม่จำกัดจำนวนไฟล์และไม่มีลายน้ำแอบแฝง",
                "เริ่มต้นด้วยการลากไฟล์ PDF มาวางในกรอบด้านบน หรือแตะปุ่มเลือกไฟล์จากเครื่องของคุณ ระบบจะตรวจสอบลายเซ็นไฟล์ (%PDF-) ความถูกต้องของโครงสร้าง จำนวนหน้า (สูงสุด 200 หน้า) และขนาดไฟล์ (สูงสุด 25 MB) ภายในเบราว์เซอร์ของคุณเอง จากนั้นจึงเปิดเข้าสู่หน้าเครื่องมือแก้ไขที่ปราศจากโฆษณาอย่างสมบูรณ์",
              ],
              bullets: [
                "ขั้นที่ 1: เลือกไฟล์ PDF จากคอมพิวเตอร์หรือโทรศัพท์ ระบบจะเปิดภาพย่อทุกหน้าให้เลื่อนเลือกได้ทันที พร้อมตรวจจับคำว่า 'ลงชื่อ', 'ลงนาม', 'Signature' หรือเส้นประในวงเล็บเพื่อแสดงกรอบแนะนำตำแหน่ง",
                "ขั้นที่ 2: สร้างลายเซ็นหรือชื่อย่อได้ 3 แบบ ได้แก่ วาดด้วยนิ้วหรือเมาส์ (หมึกดำ/น้ำเงิน), พิมพ์ด้วยฟอนต์ลายมือภาษาไทยอย่าง Charm หรือ Mali, หรืออัปโหลดภาพถ่ายลายเซ็นบนกระดาษขาวที่ระบบลบพื้นหลังและตัดขอบให้โปร่งใสอัตโนมัติที่ความละเอียด 3 เท่า",
                "ขั้นที่ 3: แตะวางลายเซ็น วันที่ พ.ศ. หรือชื่อบนหน้าเอกสาร ลากปรับตำแหน่งด้วยเส้นไกด์ช่วยจัดแนว ปรับขนาดที่มุมกรอบโดยคงสัดส่วนลายเซ็นไม่ให้ยืดเบี้ยว แล้วกดดาวน์โหลดไฟล์ PDF ฉบับใหม่ทันทีโดยไม่แก้ไขไฟล์ต้นฉบับ",
              ],
            },
            {
              heading: "ทำไมการวางภาษาไทยและเอกสารที่สแกนมาเอียงจึงแม่นยำ",
              paragraphs: [
                "ปัญหาคลาสสิกของเครื่องมือเซ็น PDF ทั่วไปเมื่อใช้งานกับเอกสารไทยมี 2 เรื่องใหญ่ ได้แก่ สระและวรรณยุกต์ภาษาไทยลอยหรือซ้อนทับกันเมื่อบันทึกไฟล์ และตำแหน่งลายเซ็นกระโดดไปอยู่มุมอื่นของหน้ากระดาษเมื่อเปิดไฟล์ที่สแกนมาในแนวนอนหรือมีการตัดขอบ (CropBox)",
                "เครื่องมือของเราแก้ปัญหาทั้งสองอย่างในระดับโครงสร้าง: ข้อความภาษาไทยทั้งหมดถูกเรนเดอร์ด้วยฟอนต์ไทยความละเอียดสูง 3 เท่าก่อนฝังลงใน PDF ทำให้ผลลัพธ์ตรงกับที่เห็นบนหน้าจอทุกพิกเซล และระบบคำนวณพิกัดรองรับทั้งการหมุนหน้า 0°, 90°, 180°, 270° รวมถึงระยะออฟเซ็ตของ CropBox อย่างครบถ้วน",
              ],
            },
            {
              heading: "เหมาะกับใครและข้อจำกัดที่ควรรู้ก่อนใช้งาน",
              paragraphs: [
                "โหมดเซ็น PDF ด้วยตัวเองเหมาะสำหรับบุคคลทั่วไป นักศึกษา ฟรีแลนซ์ และพนักงานบริษัทที่ต้องการลงนามใบสมัคร หนังสือยินยอม แบบฟอร์มขอรับบริการ หรือเอกสารธุรการทั่วไปอย่างรวดเร็ว ลายเซ็นที่คุณสร้างจะถูกเก็บไว้ในเบราว์เซอร์ของเครื่องคุณเอง (IndexedDB) เพื่อนำมาใช้ซ้ำได้โดยไม่ต้องวาดใหม่ทุกครั้ง",
                "หมายเหตุสำคัญ: เครื่องมือนี้สร้างลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย (Simple Electronic Signature) ไม่ใช่ลายมือชื่อดิจิทัลแบบมีใบรับรองอิเล็กทรอนิกส์ [[LEGAL REVIEW: ตรวจสอบคำอธิบายเรื่องความเหมาะสมทางกฎหมายสำหรับเอกสารประเภทต่าง ๆ ในประเทศไทย]]",
              ],
            },
          ],
          faqs: [
            {
              q: "ไฟล์ PDF ที่ฉันเลือกถูกอัปโหลดขึ้นเซิร์ฟเวอร์หรือไม่?",
              a: "ไม่ถูกอัปโหลดเลยในโหมดเซ็นเอง การอ่านหน้าเอกสาร การวาดลายเซ็น และการรวมไฟล์ PDF ใหม่ทั้งหมดทำงานในเบราว์เซอร์บนอุปกรณ์ของคุณเท่านั้น",
            },
            {
              q: "รองรับไฟล์ PDF ที่ล็อกรหัสผ่านไหม?",
              a: "หากไฟล์ถูกป้องกันด้วยรหัสผ่าน ระบบจะแจ้งเตือนให้คุณปลดล็อกไฟล์ก่อนนำมาเซ็น เพื่อความปลอดภัยและความถูกต้องในการบันทึกไฟล์ใหม่",
            },
            {
              q: "วางลายเซ็นหรือชื่อย่อพร้อมกันทุกหน้าในเอกสารหลายหน้าได้หรือไม่?",
              a: "ได้ เพียงคลิกเลือกกล่องลายเซ็นหรือชื่อย่อที่วางไว้แล้ว จากนั้นกดปุ่ม 'วางทุกหน้า' ในแถบเครื่องมือ ระบบจะคัดลอกไปวางในตำแหน่งเดียวกันทุกหน้าทันที",
            },
          ],
        }
      : {
          subpath: "/sign-pdf",
          isDraft: PAGE_DRAFT_FLAGS.signPdf,
          mode: "dropzone",
          badge: "100% Free • No Account Required",
          h1: "Sign PDF Online Free — Files Never Leave Your Device",
          subtitle:
            "Place your signature, initials, seal or stamp, full name, local calendar date (Gregorian, Buddhist, Japanese, ROC, ISO), text, and checkboxes onto any PDF right in your browser on phone or desktop.",
          privacyNote:
            "Your PDF and signature stay 100% on your device. Zero bytes of your document are uploaded in self-sign mode, and no ad scripts run inside the editor.",
          sections: [
            {
              heading: "How to Sign a PDF Locally in 3 Fast Steps",
              paragraphs: [
                "Signing a PDF should never require printing, scanning, or uploading confidential paperwork to an unknown server. Our client-side PDF signer runs completely inside your browser so contracts, forms, and applications stay private while working effortlessly on both desktop screens and 390px smartphones.",
                "Drop any PDF up to 25 MB and 200 pages into the box above. We verify the file's %PDF- header and page structure locally, save a temporary handoff copy in your browser's IndexedDB, and open a clean, ad-free editor route.",
              ],
              bullets: [
                "Step 1 — Inspect & auto-detect: Browse lazy-loaded page thumbnails, pinch-to-zoom on touch screens, and tap dashed ghost suggestions automatically detected near 'Signature', 'Sign here', local cues, or dotted lines.",
                "Step 2 — Create your signature or stamp 3 ways: Draw smoothly with mouse, finger, or stylus (black or blue ink), type in handwriting fonts, or upload a signature or red/blue seal photo with automatic white-background removal and auto-trim at 3x resolution.",
                "Step 3 — Place, adjust & download: Drag with snap guides, resize from the corner while locking aspect ratio, apply initials or seals to every page with one tap, undo/redo freely, and download a brand-new flattened PDF without altering your original.",
              ],
            },
            {
              heading: "Exact Coordinates for Rotated Scans & Complex Scripts (Thai, CJK, Arabic)",
              paragraphs: [
                "Many browser PDF signers misplace signatures on landscape scans (90°/180°/270° rotated pages) or cropped documents with non-zero CropBox origins, and break diacritics or glyphs across non-Latin scripts like Thai, CJK, and Arabic.",
                "Our flattening engine computes displayed CropBox geometry and counter-rotates each stamp accurately into PDF user space (unit-tested within ±2% across all four rotations), while rendering non-Latin and mixed-script text fields at 3x resolution so the downloaded PDF matches your screen preview cleanly.",
              ],
            },
            {
              heading: "Simple Electronic Signatures & Scope",
              paragraphs: [
                "Self-signing is completely unlimited and requires zero registration. Saved signatures remain strictly inside your own browser's local IndexedDB and can be deleted whenever you like.",
                "Note: This tool produces simple electronic signatures, not certificate-based PKI digital signatures. [[LEGAL REVIEW: Confirm standard legal suitability disclaimer wording for international users.]]",
              ],
            },
          ],
          faqs: [
            {
              q: "Does my PDF ever leave my computer or phone?",
              a: "No. In self-sign mode, all PDF parsing, rendering, signature creation, and flattening execute locally in your browser with zero file uploads.",
            },
            {
              q: "Can I use both Thai Buddhist Era dates and ISO dates?",
              a: "Yes. Every Date field lets you switch individually between Thai Buddhist Era format (e.g. 27 พ.ย. 2569) and ISO format (2026-11-27).",
            },
            {
              q: "Are there watermarks or file count limits for self-signing?",
              a: "No watermarks and no daily limits on self-signing, because everything runs locally on your own device.",
            },
          ],
        };
  }

  if (key === "requestSignatures") {
    return isTh
      ? {
          subpath: "/request-signatures",
          isDraft: PAGE_DRAFT_FLAGS.requestSignatures,
          mode: "requestCta",
          badge: "ฟรีสูงสุด 5 เอกสาร/วัน • 30 เอกสาร/เดือน",
          h1: "ส่งขอลายเซ็น PDF ทางอีเมลพร้อมประวัติการลงนาม",
          subtitle:
            "อัปโหลด PDF กำหนดผู้ลงนามได้สูงสุด 10 คน เลือกลำดับพร้อมกันหรือตามคิว ผู้รับไม่ต้องสมัครสมาชิก และรับไฟล์ฉบับสมบูรณ์พร้อม Audit Trail",
          privacyNote:
            "ผู้รับเอกสารเปิดลิงก์ลงนามได้ทันทีโดยไม่ต้องสมัครบัญชี และหน้าลงนามไม่มีโฆษณาแสดงตลอดขั้นตอน",
          ctaLabel: "เริ่มส่งขอลายเซ็นทางอีเมล",
          ctaHref: "/dashboard/new",
          sections: [
            {
              heading: "ส่งเอกสารให้หลายคนเซ็นอย่างเป็นระบบโดยไม่ต้องเสียค่าซอฟต์แวร์",
              paragraphs: [
                "เมื่อเอกสารหนึ่งฉบับต้องส่งให้ลูกค้า คู่ค้า หรือสมาชิกในทีมหลายคนเซ็น การส่งไฟล์ไปมาผ่านแชทหรืออีเมลมักจบลงที่ไฟล์แตกหลายเวอร์ชันและตามงานยาก เครื่องมือส่งขอลายเซ็นทางอีเมลของเราช่วยให้คุณรวมทุกอย่างไว้ในลิงก์เดียวที่ปลอดภัยและตรวจสอบย้อนหลังได้",
                "ผู้ส่งเพียงยืนยันอีเมลผ่าน Google หรือ Magic Link เพื่อแสดงตัวตนที่ตรวจสอบได้บนหัวอีเมลและหน้าลงนาม (ช่วยป้องกันอีเมลหลอกลวง) ส่วนผู้รับไม่จำเป็นต้องสมัครสมาชิกใด ๆ เพียงเปิดลิงก์เฉพาะบุคคลที่ได้รับทางอีเมล กดปุ่ม 'ถัดไป' เพื่อกรอกช่องที่ได้รับมอบหมาย ติ๊กยินยอม และกดยืนยันได้ทันทีแม้เปิดบนมือถือ",
              ],
              bullets: [
                "เพิ่มผู้รับได้สูงสุด 10 คนต่อเอกสาร พร้อมเลือกบทบาท ผู้ลงนาม (Signer), ผู้อนุมัติ (Approver) และผู้รับสำเนา (CC)",
                "เลือกส่งพร้อมกัน (Parallel) หรือส่งตามลำดับคิว (Sequential) และตั้งแจ้งเตือนอัตโนมัติทุก 3 วันได้",
                "เปิดใช้รหัสยืนยัน OTP ทางอีเมลสำหรับเอกสารที่ต้องการตรวจสอบผู้รับเพิ่มอีกขั้น",
                "ทุกคำขอใช้ลิงก์สุ่ม 32 ไบต์แบบใช้ครั้งเดียว หมดอายุได้สูงสุด 30 วัน และเก็บเฉพาะค่าแฮช SHA-256 ในฐานข้อมูล",
              ],
            },
            {
              heading: "ไฟล์ฉบับสมบูรณ์ หน้าประวัติการลงนาม และการลบไฟล์อัตโนมัติ",
              paragraphs: [
                "เมื่อทุกคนดำเนินการครบ เซิร์ฟเวอร์จะรวมลายเซ็นและข้อความทั้งหมดลงบนไฟล์ต้นฉบับเดิมอย่างแม่นยำ แล้วต่อท้ายด้วยหน้า 'ประวัติการลงนาม' (Audit Trail) ที่แสดงชื่อเอกสาร รหัสเอกสาร ค่าแฮช SHA-256 ของไฟล์ต้นฉบับและไฟล์ฉบับสมบูรณ์ พร้อมรายละเอียดชื่อ อีเมล บทบาท เวลาประเทศไทย (Asia/Bangkok) IP และ User-Agent ของทุกคน",
                "เพื่อรักษาความเป็นส่วนตัวและให้บริการได้ฟรี ไฟล์เอกสารที่เสร็จสมบูรณ์หรือถูกปฏิเสธจะถูกลบออกจากพื้นที่จัดเก็บอัตโนมัติหลัง 30 วัน (ฉบับร่างและเอกสารหมดอายุ 7 วัน) โดยระบบจะส่งอีเมลเตือนล่วงหน้า 3 วันก่อนลบ และคุณสามารถลบบัญชีพร้อมไฟล์ทั้งหมดได้เองทุกเมื่อในหน้าตั้งค่า [[LEGAL REVIEW: ตรวจสอบข้อความเรื่องระยะเวลาการจัดเก็บและการแสดงผล Audit Trail]]",
              ],
            },
          ],
          faqs: [
            {
              q: "ผู้รับเอกสารต้องสมัครสมาชิกหรือดาวน์โหลดแอปไหม?",
              a: "ไม่ต้องเลย ผู้รับคลิกลิงก์เฉพาะบุคคลจากอีเมลเพื่อเปิดดูและลงนามบนเบราว์เซอร์มือถือหรือคอมพิวเตอร์ได้ทันที",
            },
            {
              q: "หากพิมพ์อีเมลผู้รับผิดหลังจากกดส่งไปแล้วทำอย่างไร?",
              a: "คุณสามารถเข้าหน้าแดชบอร์ดแล้วแก้ไขอีเมลผู้รับได้ทันทีตราบใดที่ผู้รับคนนั้นยังไม่ได้ดำเนินการ ระบบจะออกลิงก์ใหม่และยกเลิกลิงก์เดิมให้อัตโนมัติ",
            },
            {
              q: "โควต้าส่งฟรีจำกัดกี่ฉบับ?",
              a: "ผู้ส่งที่ยืนยันอีเมลแล้วส่งได้ฟรีสูงสุด 5 เอกสารต่อวัน และ 30 เอกสารต่อเดือน (ส่วนการเซ็น PDF ด้วยตัวเองบนเครื่องไม่จำกัดจำนวนครั้ง)",
            },
          ],
        }
      : {
          subpath: "/request-signatures",
          isDraft: PAGE_DRAFT_FLAGS.requestSignatures,
          mode: "requestCta",
          badge: "Free up to 5 docs/day • 30 docs/month",
          h1: "Request PDF Signatures by Email With Full Audit Trail",
          subtitle:
            "Upload a PDF, assign up to 10 signers, approvers, or CC recipients in parallel or sequential order, and receive a flattened PDF with an audit page.",
          privacyNote:
            "Recipients never need an account, and every signing page and transactional email is completely ad-free.",
          ctaLabel: "Create Signature Request",
          ctaHref: "/dashboard/new",
          sections: [
            {
              heading: "Streamlined Multi-Party Signing Without Monthly Fees",
              paragraphs: [
                "Collecting signatures across clients, teammates, or partners over email attachments quickly creates version chaos. Our free signature request workflow keeps one authoritative original PDF, notifies each participant with a single-use cryptographic link, and tracks every view and signature in your dashboard.",
                "Senders sign in once with Google or an email magic link so recipients always see a verified sender address prominently at the top of every email and signing screen. Recipients never need to create an account — they simply tap Next through their assigned fields, draw or type their signature, confirm consent, and finish in seconds on desktop or phone.",
              ],
              bullets: [
                "Up to 10 recipients per document with Signer, Approver, and CC roles.",
                "Choose Parallel or Sequential signing order with drag/arrow reordering.",
                "Optional 6-digit email OTP verification, customizable expiry (1–30 days), and 3-day automatic reminders.",
                "Anti-phishing safeguards: verified sender display, plain-text link-restricted messages, and one-click abuse reporting.",
              ],
            },
            {
              heading: "Server-Side Flattening, Audit Trail & Automatic Retention",
              paragraphs: [
                "Once all required participants finish, our server rebuilds the final PDF from the untouched original and appends a Thai/English Audit Trail page showing the document title, ID, original and final SHA-256 hashes, timestamps (Asia/Bangkok), IPs, and user agents. Every participant and CC receives a download link (plus PDF attachment when under 10 MB).",
                "Completed and declined files are automatically deleted from private storage after 30 days (7 days for drafts and expired requests) with a 3-day advance email warning, while compact audit metadata is retained for 1 year. [[LEGAL REVIEW: Verify retention and simple e-signature notice wording.]]",
              ],
            },
          ],
          faqs: [
            {
              q: "Do recipients need to create an account?",
              a: "Never. Each recipient receives a unique single-use link scoped strictly to that document.",
            },
            {
              q: "What happens if someone declines a document?",
              a: "They must provide a reason, the document moves to Declined, remaining links are invalidated immediately, and the sender receives the reason by email.",
            },
          ],
        };
  }

  if (key === "approveDocuments") {
    return isTh
      ? {
          subpath: "/approve-documents",
          isDraft: PAGE_DRAFT_FLAGS.approveDocuments,
          mode: "requestCta",
          badge: "ฟรี • รองรับลำดับการอนุมัติหลายขั้น",
          h1: "อนุมัติเอกสารออนไลน์ พร้อมบันทึกเหตุผลเมื่อไม่อนุมัติ",
          subtitle:
            "ส่งบันทึกข้อความ ใบเสนอราคา หรือคำขอเบิกงบให้ผู้อนุมัติพิจารณาตามลำดับขั้น กดอนุมัติหรือไม่อนุมัติพร้อมระบุเหตุผลได้ทันทีจากมือถือ",
          privacyNote:
            "ผู้อนุมัติสามารถกดอนุมัติได้แม้ไม่ต้องวางลายเซ็น หรือเลือกวางลายเซ็นกำกับได้ตามต้องการ โดยหน้าพิจารณาเอกสารไม่มีโฆษณารบกวน",
          ctaLabel: "เริ่มส่งเอกสารขออนุมัติ",
          ctaHref: "/dashboard/new",
          sections: [
            {
              heading: "ออกแบบมาเพื่องานอนุมัติเอกสารจริงในทีมและองค์กรขนาดเล็ก",
              paragraphs: [
                "ไม่ใช่ทุกเอกสารที่ต้องเซ็นลายมือชื่อหลายจุด บางครั้งผู้อนุมัติเพียงต้องตรวจสอบรายละเอียดใบเสนอราคา คำขอจัดซื้อ หรือบันทึกข้อความ แล้วกด 'อนุมัติ' หรือ 'ไม่อนุมัติ' พร้อมเหตุผลที่ชัดเจน บทบาท 'ผู้อนุมัติ (Approver)' ในระบบของเราจึงเปิดให้วางลายเซ็นเป็นตัวเลือกเสริม ไม่บังคับวางกล่องลายเซ็นเหมือนผู้ลงนาม",
                "เมื่อใช้ร่วมกับโหมดส่งตามลำดับ (Sequential) คุณสามารถจัดสายอนุมัติได้ เช่น ผู้ขออนุมัติ → หัวหน้าฝ่าย → ฝ่ายการเงิน → สำเนาถึงฝ่ายบัญชี (CC) หากมีขั้นตอนใดไม่อนุมัติ ระบบจะหยุดสายงานทันทีและส่งเหตุผลกลับไปยังเจ้าของเอกสาร เพื่อแก้ไขแล้วส่งใหม่โดยไม่รบกวนผู้อนุมัติลำดับถัดไป",
              ],
              bullets: [
                "ปุ่ม 'อนุมัติ' และ 'ไม่อนุมัติ / ปฏิเสธ' ที่บังคับกรอกเหตุผลชัดเจนเมื่อปฏิเสธ",
                "แสดงอีเมลผู้ส่งที่ยืนยันแล้วและข้อความอธิบายสรุปด้านบนของหน้าพิจารณาเอกสาร",
                "ติดตามความคืบหน้าในแดชบอร์ดแบบเรียลไทม์ พร้อมไทม์ไลน์เวลาเปิดอ่านและเวลาอนุมัติ",
                "ส่งไฟล์ฉบับสมบูรณ์พร้อมหน้าประวัติการลงนามและค่าแฮช SHA-256 ให้ทุกฝ่ายอัตโนมัติเมื่ออนุมัติครบ",
              ],
            },
            {
              heading: "ความปลอดภัยและการควบคุมสิทธิ์การเข้าถึงเอกสาร",
              paragraphs: [
                "ไฟล์เอกสารทั้งหมดถูกเก็บในพื้นที่จัดเก็บส่วนตัวแบบเข้ารหัส และสร้างลิงก์เข้าถึงชั่วคราวเฉพาะผู้มีสิทธิ์เท่านั้น ลิงก์ของผู้อนุมัติแต่ละคนใช้ได้ครั้งเดียว ผูกเฉพาะเอกสารฉบับนั้น และถูกยกเลิกทันทีเมื่อกดอนุมัติ ปฏิเสธ หรือเมื่อผู้ส่งสั่งยกเลิกเอกสาร [[LEGAL REVIEW: ตรวจสอบข้อสงวนสิทธิ์สำหรับเอกสารอนุมัติภายในองค์กร]]",
              ],
            },
          ],
          faqs: [
            {
              q: "ผู้อนุมัติ (Approver) ต่างจากผู้ลงนาม (Signer) อย่างไร?",
              a: "ผู้ลงนามจำเป็นต้องมีช่องลงนามบังคับอย่างน้อย 1 ช่อง ส่วนผู้อนุมัติสามารถกดอนุมัติหรือไม่อนุมัติได้ทันทีโดยไม่จำเป็นต้องวางลายเซ็น",
            },
            {
              q: "สามารถยกเลิกคำขออนุมัติระหว่างทางได้หรือไม่?",
              a: "ได้ เจ้าของเอกสารสามารถกดปุ่ม 'ยกเลิกเอกสาร' ในหน้ารายละเอียดเอกสาร ลิงก์ที่ส่งไปแล้วทั้งหมดจะใช้งานไม่ได้ทันทีและผู้รับจะได้รับอีเมลแจ้งยกเลิก",
            },
          ],
        }
      : {
          subpath: "/approve-documents",
          isDraft: PAGE_DRAFT_FLAGS.approveDocuments,
          mode: "requestCta",
          badge: "Free • Multi-step sequential approvals",
          h1: "Approve PDF Documents Online With Clear Decision Trails",
          subtitle:
            "Route proposals, quotes, and memos through sequential or parallel approvers with one-click Approve or Decline (with required reason).",
          privacyNote:
            "Approvers review documents in a distraction-free, zero-ad screen with no account required.",
          ctaLabel: "Send Document for Approval",
          ctaHref: "/dashboard/new",
          sections: [
            {
              heading: "Built for Real-World Approvals Without Overhead",
              paragraphs: [
                "Many internal approvals — purchase quotes, event budgets, HR memos, and project sign-offs — do not require a handwritten signature box on every page. Our Approver role lets reviewers inspect the PDF and click Approve or Decline (with a mandatory reason), keeping signatures completely optional.",
                "Pair Approver steps with Sequential routing so each manager only receives the request after earlier reviewers approve. If anyone declines, the chain halts automatically and the requester receives the exact reason immediately.",
              ],
              bullets: [
                "Dedicated Approve and Decline buttons with mandatory decline rationale.",
                "Prominent verified sender email to guard against impersonation.",
                "Complete audit timeline with Asia/Bangkok timestamps, IP addresses, and SHA-256 hashes.",
                "Automatic file cleanup after 30 days with 3-day advance owner warnings.",
              ],
            },
            {
              heading: "Transparent Privacy & Governance",
              paragraphs: [
                "Uploaded PDFs are stored privately in Cloudflare R2 and served strictly through short-TTL authorized presigned URLs. We never use your documents for training or any purpose beyond delivering the approval workflow. [[LEGAL REVIEW: Confirm organizational approval disclaimer.]]",
              ],
            },
          ],
          faqs: [
            {
              q: "Can an approver still add a signature or date if needed?",
              a: "Yes. You may optionally place signature, initials, date, or text fields for an approver, or leave fields empty for pure click-to-approve sign-off.",
            },
            {
              q: "Can I add accounting or archive teams as CC?",
              a: "Yes. Add any recipient with role CC and they will receive the final completed PDF and audit trail once all approvers finish.",
            },
          ],
        };
  }

  // addDateNamePdf
  return isTh
    ? {
        subpath: "/add-date-name-pdf",
        isDraft: PAGE_DRAFT_FLAGS.addDateNamePdf,
        mode: "dropzone",
        badge: "ฟรี • รองรับวันที่ พ.ศ. และสระไทยไม่ลอย",
        h1: "เพิ่มวันที่ ชื่อ และข้อความลงใน PDF ฟรี",
        subtitle:
          "กรอกชื่อ-นามสกุล วันที่แบบ พ.ศ. หรือ ค.ศ. ข้อความอิสระ และเช็กบ็อกซ์ลงในแบบฟอร์ม PDF บนเครื่องของคุณเองทันทีโดยไม่อัปโหลดไฟล์",
        privacyNote:
          "ไฟล์แบบฟอร์มและข้อมูลส่วนตัวที่คุณกรอกทำงานบนเบราว์เซอร์ของคุณเท่านั้น 100% ไม่อัปโหลดขึ้นเซิร์ฟเวอร์",
        sections: [
          {
            heading: "กรอกแบบฟอร์ม PDF ภาษาไทยได้คมชัด สระและวรรณยุกต์ไม่เพี้ยน",
            paragraphs: [
              "ปัญหาที่คนไทยเจอบ่อยที่สุดเวลาเติมชื่อหรือวันที่ลงในไฟล์ PDF ออนไลน์ คือตัวอักษรภาษาไทยกลายเป็นสี่เหลี่ยม หรือไม้เอก ไม้โท และสระบนลอยสูงผิดตำแหน่ง จนส่งเอกสารราชการหรือแบบฟอร์มสมัครงานไม่ได้",
              "เครื่องมือเพิ่มวันที่และชื่อลงใน PDF ของเราออกแบบมาเพื่อภาษาไทยโดยเฉพาะ ทุกช่องข้อความ ชื่อ-นามสกุล และวันที่จะถูกเรนเดอร์ด้วยฟอนต์ Sarabun ที่ความละเอียด 3 เท่าก่อนรวมลงในไฟล์ PDF ใหม่ ทำให้ตัวอักษรคมชัดเหมือนพิมพ์จากโปรแกรมเอกสารและตรงกับภาพตัวอย่างบนหน้าจอทุกจุด",
            ],
            bullets: [
              "ช่อง 'วันที่' ตั้งค่าวันปัจจุบันตามเวลาประเทศไทย (Asia/Bangkok) อัตโนมัติ และสลับระหว่าง พ.ศ. (เช่น 27 พ.ย. 2569) กับ ISO (2026-11-27) ได้รายช่อง",
              "ช่อง 'ชื่อ' และ 'ข้อความ' ปรับขนาดกล่องได้อิสระ พร้อมเส้นไกด์ช่วยจัดแนวให้ตรงบรรทัดแบบฟอร์ม",
              "ช่อง 'เช็กบ็อกซ์' วางเครื่องหมายถูก (✓) ในแบบฟอร์มหลายตัวเลือกได้ในแตะเดียว พร้อมปุ่มทำซ้ำและย้อนกลับ (Undo/Redo)",
              "ทำงานบนอุปกรณ์ของคุณเอง 100% เหมาะกับการกรอกแบบฟอร์มที่มีข้อมูลส่วนบุคคลโดยไม่เสี่ยงไฟล์หลุด",
            ],
          },
          {
            heading: "ขั้นตอนการเพิ่มชื่อและวันที่ลงใน PDF",
            paragraphs: [
              "เลือกไฟล์ PDF จากเครื่องของคุณด้านบน จากนั้นในหน้าเครื่องมือแก้ไขให้แตะเลือกชนิดช่อง 'ชื่อ', 'วันที่', 'ข้อความ' หรือ 'เช็กบ็อกซ์' ในแผงตัวเลือกด้านขวา (หรือแถบด้านล่างบนมือถือ) แล้วแตะตำแหน่งบนแบบฟอร์มเพื่อวาง พิมพ์ข้อความที่ต้องการ ปรับขนาดให้พอดีช่อง และกดดาวน์โหลดไฟล์ PDF ฉบับใหม่ได้ทันที [[LEGAL REVIEW: ตรวจสอบหมายเหตุการใช้งานทั่วไปสำหรับแบบฟอร์ม]]",
            ],
          },
        ],
        faqs: [
          {
            q: "ทำไมสระและวรรณยุกต์ภาษาไทยไม่ลอยเมื่อใช้เครื่องมือนี้?",
            a: "ระบบเรนเดอร์ข้อความภาษาไทยผ่านเอนจินแสดงผลฟอนต์ไทยของเบราว์เซอร์ที่ความละเอียด 3 เท่าก่อนฝังลงใน PDF แทนการใช้คำสั่ง drawText พื้นฐานของไลบรารี PDF ที่ไม่รองรับการจัดรูปสระไทย",
          },
          {
            q: "สามารถแก้ไขข้อความหลังวางบนหน้า PDF แล้วได้หรือไม่?",
            a: "ได้ตลอดเวลาก่อนกดดาวน์โหลด เพียงคลิกที่กล่องข้อความเพื่อแก้ไขคำ ปรับตำแหน่ง ปรับขนาด หรือกด Undo/Redo ได้ทุกขั้นตอน",
          },
        ],
      }
    : {
        subpath: "/add-date-name-pdf",
        isDraft: PAGE_DRAFT_FLAGS.addDateNamePdf,
        mode: "dropzone",
        badge: "Free • Local Calendars, Complex Scripts & Checkboxes",
        h1: "Add Date, Name, Text & Checkboxes to PDF Free",
        subtitle:
          "Fill out PDF forms with your name, local calendar dates (Gregorian, Buddhist Era, Japanese Era, ROC, ISO), any script including Thai, CJK, and Arabic, and checkmarks completely locally in your browser.",
        privacyNote:
          "Your form PDF and personal details stay 100% on your device — zero files are uploaded.",
        sections: [
          {
            heading: "Fill Multilingual PDF Forms Cleanly Without Broken Fonts",
            paragraphs: [
              "Standard web PDF tools frequently break diacritics in Thai, CJK, or Arabic scripts or refuse to type onto flat scanned forms that lack interactive AcroForm fields. Our browser-based form filler lets you tap anywhere on any PDF page to drop Name, Date, Text, Checkbox, Signature, Seal, or Initials boxes.",
              "Every non-Latin or mixed-script text box is rasterized at crisp 3x resolution before flattening into your downloaded PDF, guaranteeing that what you preview on screen matches the printed page.",
            ],
            bullets: [
              "Local date formats: Gregorian, Buddhist Era, Japanese Era (Reiwa), ROC (Minguo), and ISO (YYYY-MM-DD).",
              "Accurate rendering for Latin, Thai, CJK (Japanese, Chinese, Korean), and Arabic scripts.",
              "Snap guides align multiple form fields cleanly across columns and rows.",
              "Zero uploads, zero account required, and original PDF remains untouched.",
            ],
          },
          {
            heading: "Private by Default",
            paragraphs: [
              "Because form-filling often involves IDs, addresses, and financial figures, all processing runs strictly inside your browser with zero ad scripts in the editor. [[LEGAL REVIEW: Standard form-filling disclaimer.]]",
            ],
          },
        ],
        faqs: [
          {
            q: "Does this work on scanned PDF forms that are not fillable?",
            a: "Yes. You can tap anywhere on scanned or flat PDF pages to place text, dates, checkmarks, and signatures cleanly.",
          },
          {
            q: "Will my original PDF be overwritten?",
            a: "No. Clicking Download always generates a brand-new PDF file while keeping your original file untouched.",
          },
        ],
      };
}
