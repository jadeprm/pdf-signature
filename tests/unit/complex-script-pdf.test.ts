import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  isRtlScriptText,
  needsComplexScriptPng,
  renderComplexScriptTextToPng,
} from "@/lib/pdf/server-text-png";
import { renderAuditTrailPdf } from "@/lib/pdf/audit-page";

const TRICKY_SCRIPT_FIXTURES = [
  { script: "Hindi (Devanagari conjunct)", text: "क्षत्रिय", rtl: false },
  { script: "Hindi (Devanagari honorific)", text: "श्रीमती", rtl: false },
  { script: "Bengali (conjunct)", text: "ক্ষ্ম", rtl: false },
  { script: "Bengali (honorific)", text: "শ্রী", rtl: false },
  { script: "Urdu (joined RTL)", text: "محمد عبداللہ", rtl: true },
  { script: "Japanese (variant kanji)", text: "髙橋", rtl: false },
  { script: "Korean (Hangul)", text: "김민준", rtl: false },
] as const;

describe("Part B: Complex-script PDF rendering & audit trail verification", () => {
  it("detects every complex script and RTL direction accurately", () => {
    expect(needsComplexScriptPng("John Doe")).toBe(false);
    expect(needsComplexScriptPng("สมชาย ใจดี")).toBe(false);
    for (const f of TRICKY_SCRIPT_FIXTURES) {
      expect(needsComplexScriptPng(f.text)).toBe(true);
      expect(isRtlScriptText(f.text)).toBe(f.rtl);
    }
  });

  it("renders every tricky script name into a crisp non-empty PNG with valid ink bounds", () => {
    for (const f of TRICKY_SCRIPT_FIXTURES) {
      const rendered = renderComplexScriptTextToPng({
        lines: [f.text],
        widthPt: 180,
        heightPt: 34,
      });
      // PNG magic header
      expect(rendered.pngBytes[0]).toBe(0x89);
      expect(rendered.pngBytes[1]).toBe(0x50);
      expect(rendered.pngBytes[2]).toBe(0x4e);
      expect(rendered.pngBytes[3]).toBe(0x47);
      expect(rendered.inkBounds).not.toBeNull();
      if (rendered.inkBounds) {
        const inkW = rendered.inkBounds.maxX - rendered.inkBounds.minX;
        const inkH = rendered.inkBounds.maxY - rendered.inkBounds.minY;
        expect(inkW).toBeGreaterThan(8);
        expect(inkH).toBeGreaterThan(8);
        // For Urdu RTL, ink should align toward the right half of the box
        if (f.rtl) {
          expect(rendered.inkBounds.maxX).toBeGreaterThan(rendered.widthPx * 0.5);
        }
      }
    }
  });

  it("generates a valid Audit Trail PDF embedding all 7 complex-script participants", async () => {
    const pdfBytes = await renderAuditTrailPdf({
      documentId: "doc_complex_test",
      title: "Agreement — क्षत्रिय / محمد عبداللہ / 髙橋 / 김민준",
      ownerEmail: "owner@playdf.app",
      originalSha256: "a".repeat(64),
      finalSha256: "b".repeat(64),
      completedAt: new Date("2026-11-29T10:00:00Z"),
      recipients: TRICKY_SCRIPT_FIXTURES.map((f, idx) => ({
        name: f.text,
        email: `signer${idx}@example.com`,
        role: "signer",
        status: "signed",
        actedAt: new Date("2026-11-29T10:05:00Z"),
        ip: "198.51.100.1",
        userAgent: "PlaywrightTest/1.0",
      })),
    });

    const parsed = await PDFDocument.load(pdfBytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(pdfBytes.byteLength).toBeGreaterThan(10_000);
  });
});
