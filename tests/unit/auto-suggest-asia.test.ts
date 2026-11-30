import { describe, expect, it } from "vitest";
import { detectGhostBoxesFromTextItems, type RawPdfTextItem } from "@/lib/pdf/auto-suggest";

const VP_A4 = {
  width: 595,
  height: 842,
  transform: [1, 0, 0, -1, 0, 842],
};

function item(str: string, x: number, y: number, w = 80): RawPdfTextItem {
  return { str, transform: [12, 0, 0, 12, x, y], width: w, height: 12 };
}

describe("Multi-script Asian auto-suggest patterns", () => {
  it("detects Korean (인) as seal and (서명) as signature", () => {
    const boxes = detectGhostBoxesFromTextItems(
      [item("대표자 홍길동", 80, 200), item("(인)", 220, 200, 24), item("(서명)", 320, 200, 36)],
      VP_A4,
      1
    );
    expect(boxes.some((b) => b.kind === "seal")).toBe(true);
    expect(boxes.some((b) => b.kind === "signature")).toBe(true);
  });

  it("detects Chinese 签字/签名 as signature and 盖章/(公章) as seal", () => {
    const boxes = detectGhostBoxesFromTextItems(
      [item("甲方签字：________", 60, 240, 150), item("乙方盖章", 60, 180, 60), item("(公章)", 300, 180, 36)],
      VP_A4,
      1
    );
    expect(boxes.filter((b) => b.kind === "signature").length).toBeGreaterThanOrEqual(1);
    expect(boxes.filter((b) => b.kind === "seal").length).toBeGreaterThanOrEqual(2);
  });

  it("detects Japanese 印/捺印 as seal and 署名 as signature", () => {
    const boxes = detectGhostBoxesFromTextItems(
      [item("署名：________", 60, 260, 120), item("捺印", 60, 200, 40), item("(印)", 260, 200, 24)],
      VP_A4,
      1
    );
    expect(boxes.some((b) => b.kind === "signature")).toBe(true);
    expect(boxes.filter((b) => b.kind === "seal").length).toBeGreaterThanOrEqual(2);
  });

  it("detects South Asian signature and place cues (EN, HI, BN, UR)", () => {
    const boxes = detectGhostBoxesFromTextItems(
      [
        item("Signature of Applicant: ________", 50, 320, 180),
        item("Place: ________", 50, 290, 100),
        item("हस्ताक्षर ________", 50, 250, 100),
        item("स्थान ________", 50, 220, 90),
        item("স্বাক্ষর ________", 50, 180, 100),
        item("স্থান ________", 50, 150, 90),
        item("دستخط ________", 50, 110, 100),
        item("مقام ________", 50, 80, 90),
      ],
      VP_A4,
      1
    );
    expect(boxes.filter((b) => b.kind === "signature").length).toBeGreaterThanOrEqual(4);
    expect(boxes.filter((b) => b.kind === "place").length).toBeGreaterThanOrEqual(4);
  });
});
