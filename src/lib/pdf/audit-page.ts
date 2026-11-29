import PdfKitDocument from "pdfkit";
import { sarabunBold, sarabunRegular } from "@/lib/fonts/sarabun";
import { formatBangkokDateTime } from "@/lib/pdf/dates";
import {
  needsComplexScriptPng,
  renderComplexScriptTextToPng,
} from "@/lib/pdf/server-text-png";
import { SITE_CONFIG } from "@/config/site";

export interface AuditPageRecipient {
  name: string;
  email: string;
  role: string;
  status: string;
  actedAt: Date | null;
  ip: string | null;
  userAgent: string | null;
  declineReason?: string | null;
}

export interface AuditPageInput {
  documentId: string;
  title: string;
  ownerEmail: string;
  originalSha256: string;
  finalSha256: string;
  completedAt: Date;
  recipients: AuditPageRecipient[];
}

const ROLE_LABELS: Record<string, string> = {
  signer: "ผู้ลงนาม (Signer)",
  approver: "ผู้อนุมัติ (Approver)",
  cc: "ผู้รับสำเนา (CC)",
};

const ACTION_LABELS: Record<string, string> = {
  signed: "ลงนามแล้ว (Signed)",
  approved: "อนุมัติแล้ว (Approved)",
  declined: "ปฏิเสธ (Declined)",
  sent: "ส่งแล้ว (Sent)",
  viewed: "เปิดอ่านแล้ว (Viewed)",
  pending: "รอดำเนินการ (Pending)",
};

/**
 * Generates the Thai-safe "ประวัติการลงนาม" (Audit Trail) PDF page using
 * pdfkit + subsetted TH Sarabun New (GSUB/GPOS intact).
 */
export function renderAuditTrailPdf(input: AuditPageInput): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const doc = new PdfKitDocument({
      size: "A4",
      margins: { top: 44, bottom: 44, left: 44, right: 44 },
      autoFirstPage: true,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on("error", reject);

    doc.registerFont("th", sarabunRegular());
    doc.registerFont("th-bold", sarabunBold());

    // Header
    doc
      .font("th-bold")
      .fontSize(20)
      .fillColor("#1d3f8f")
      .text("ประวัติการลงนาม (Audit Trail)");
    doc
      .font("th")
      .fontSize(11)
      .fillColor("#475569")
      .text(
        `ออกโดย ${SITE_CONFIG.brandName} • เวลาออกรายงาน: ${formatBangkokDateTime(input.completedAt)}`
      );

    doc.moveDown(0.7);
    doc
      .moveTo(44, doc.y)
      .lineTo(551, doc.y)
      .strokeColor("#cbd5e1")
      .lineWidth(1)
      .stroke();
    doc.moveDown(0.7);

    // Document Metadata
    const metaRows: Array<[string, string]> = [
      ["ชื่อเอกสาร / Title", input.title],
      ["รหัสเอกสาร / Document ID", input.documentId],
      ["ผู้ส่งที่ยืนยันอีเมลแล้ว / Verified Sender", input.ownerEmail],
      ["SHA-256 ต้นฉบับ (Original)", input.originalSha256],
      ["SHA-256 ฉบับลงนาม (Signed Content)", input.finalSha256],
    ];

    for (const [label, value] of metaRows) {
      if (needsComplexScriptPng(value)) {
        doc
          .font("th-bold")
          .fontSize(11)
          .fillColor("#14213d")
          .text(`${label}: `);
        const png = renderComplexScriptTextToPng({
          lines: [value],
          widthPt: 480,
          heightPt: 22,
          color: "#3a4a68",
          fontSizePt: 11,
        });
        doc.image(Buffer.from(png.pngBytes), 44, doc.y, {
          width: 480,
          height: 22,
        });
        doc.y += 24;
      } else {
        doc
          .font("th-bold")
          .fontSize(11)
          .fillColor("#14213d")
          .text(`${label}: `, { continued: true });
        doc.font("th").fontSize(11).fillColor("#3a4a68").text(value);
      }
    }

    doc.moveDown(0.8);
    doc
      .font("th-bold")
      .fontSize(14)
      .fillColor("#0f172a")
      .text("รายละเอียดผู้เกี่ยวข้อง (Participants)");
    doc.moveDown(0.4);

    for (const rec of input.recipients) {
      if (doc.y > 720) {
        doc.addPage();
      }
      const boxTop = doc.y;
      doc
        .roundedRect(44, boxTop, 507, rec.declineReason ? 88 : 74, 4)
        .fillAndStroke("#f8fafc", "#e2e8f0");

      const participantTitle = `${rec.name} <${rec.email}>`;
      if (needsComplexScriptPng(participantTitle)) {
        const png = renderComplexScriptTextToPng({
          lines: [participantTitle],
          widthPt: 480,
          heightPt: 18,
          color: "#14213d",
          fontSizePt: 11.5,
        });
        doc.image(Buffer.from(png.pngBytes), 54, boxTop + 5, {
          width: 480,
          height: 18,
        });
      } else {
        doc
          .font("th-bold")
          .fontSize(12)
          .fillColor("#14213d")
          .text(participantTitle, 54, boxTop + 7, { width: 487 });
      }

      doc
        .font("th")
        .fontSize(10.5)
        .fillColor("#334155")
        .text(
          `บทบาท: ${ROLE_LABELS[rec.role] || rec.role}  |  สถานะ: ${ACTION_LABELS[rec.status] || rec.status}`,
          54,
          boxTop + 24,
          { width: 487 }
        );

      doc.text(
        `เวลา (Asia/Bangkok): ${rec.actedAt ? formatBangkokDateTime(rec.actedAt) : "-"}  |  IP: ${rec.ip || "-"}`,
        54,
        boxTop + 39,
        { width: 487 }
      );

      doc
        .fontSize(9.5)
        .fillColor("#64748b")
        .text(
          `User-Agent: ${(rec.userAgent || "-").slice(0, 140)}`,
          54,
          boxTop + 54,
          { width: 487 }
        );

      if (rec.declineReason) {
        doc
          .fillColor("#b91c1c")
          .text(`เหตุผลการปฏิเสธ: ${rec.declineReason}`, 54, boxTop + 68, {
            width: 487,
          });
      }

      doc.y = boxTop + (rec.declineReason ? 96 : 82);
    }

    doc.moveDown(0.8);
    doc
      .font("th")
      .fontSize(9.5)
      .fillColor("#64748b")
      .text(
        "หมายเหตุ: เอกสารนี้ลงนามด้วยลายมือชื่ออิเล็กทรอนิกส์อย่างง่าย (Simple Electronic Signature) ไม่ใช่ลายมือชื่อดิจิทัลแบบใบรับรอง ผู้ใช้งานมีหน้าที่ตรวจสอบความเหมาะสมตามข้อกำหนดทางกฎหมาย",
        44,
        Math.min(765, doc.y),
        { width: 507 }
      );

    doc.end();
  });
}

/**
 * Renders a single Thai-safe text box PDF snippet via pdfkit + TH Sarabun New
 * for embedding onto rotated/cropped PDF pages via pdf-lib without drawText bugs.
 */
export function renderThaiTextSnippetPdf(
  lines: string[],
  widthPt: number,
  heightPt: number,
  align: "left" | "center" = "left"
): Promise<Uint8Array> {
  const w = Math.max(20, Number(widthPt) || 120);
  const h = Math.max(12, Number(heightPt) || 24);
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);

  return new Promise((resolve, reject) => {
    const doc = new PdfKitDocument({
      size: [w, h],
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      autoFirstPage: true,
    });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on("error", reject);

    doc.registerFont("th", sarabunRegular());
    const padX = 2;
    const availW = Math.max(8, w - padX * 2);
    const count = Math.max(1, cleanLines.length);
    let size = Math.min(18, Math.max(6, (h / count) * 0.7));

    for (const line of cleanLines) {
      doc.font("th").fontSize(size);
      const measured = doc.widthOfString(line);
      if (measured > availW && measured > 0) {
        size = Math.max(5.5, size * (availW / measured));
      }
    }

    const lineGap = size * 1.2;
    const totalH = lineGap * count;
    const startY = Math.max(0, (h - totalH) / 2);

    cleanLines.forEach((line, i) => {
      doc
        .font("th")
        .fontSize(size)
        .fillColor("#0f172a")
        .text(line, padX, startY + i * lineGap, {
          width: availW,
          align,
          lineBreak: false,
        });
    });

    doc.end();
  });
}

export function renderCheckmarkSnippetPdf(
  widthPt: number,
  heightPt: number
): Promise<Uint8Array> {
  const s = Math.max(12, Math.min(widthPt, heightPt));
  return new Promise((resolve, reject) => {
    const doc = new PdfKitDocument({
      size: [s, s],
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      autoFirstPage: true,
    });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on("error", reject);

    doc
      .strokeColor("#0f172a")
      .lineWidth(Math.max(1.5, s * 0.13))
      .lineCap("round")
      .lineJoin("round")
      .moveTo(s * 0.2, s * 0.54)
      .lineTo(s * 0.42, s * 0.76)
      .lineTo(s * 0.82, s * 0.24)
      .stroke();

    doc.end();
  });
}
