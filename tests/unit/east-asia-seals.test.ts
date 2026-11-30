import { describe, expect, it } from "vitest";
import { computeSealGlyphPositions } from "@/lib/signature/seal-generator";
import { computeCrossPageSealSlices } from "@/lib/pdf/cross-page-seal";
import { buildApprovalBoxGroupFields } from "@/components/pdf/ApprovalBoxGroupTool";

describe("Phase 7: East Asian seals, cross-page slicing & Japan approval boxes", () => {
  it("computes glyph placements for Japan round 認印, China 2x2 square seal, and Korea 도장", () => {
    const jp = computeSealGlyphPositions("山田", "jp_round");
    expect(jp).toHaveLength(2);
    expect(jp[0].cx).toBe(0.5);
    expect(jp[0].cy).toBeLessThan(jp[1].cy); // vertical top-to-bottom

    // 3-char Chinese name auto-pads 印 in bottom-left of traditional 2x2 grid
    const cn = computeSealGlyphPositions("王小明", "cn_square");
    expect(cn).toHaveLength(4);
    expect(cn[3].char).toBe("印");
    expect(cn[0].cx).toBeGreaterThan(cn[2].cx); // right column first

    const kr = computeSealGlyphPositions("김민준", "kr_round");
    expect(kr).toHaveLength(3);
    expect(kr.map((g) => g.char).join("")).toBe("김민준");
  });

  it("slices a cross-page seal across 2, 3, 5, and 12 pages with zero pixel gaps or overlaps", () => {
    for (const pageCount of [2, 3, 5, 12]) {
      const imgW = 360;
      const imgH = 360;
      const slices = computeCrossPageSealSlices({ imgW, imgH, pageCount });
      expect(slices).toHaveLength(pageCount);

      // Verify exact pixel continuity across every slice
      let expectedX = 0;
      let totalW = 0;
      for (let i = 0; i < slices.length; i++) {
        const s = slices[i];
        expect(s.page).toBe(i + 1);
        expect(s.srcX).toBe(expectedX);
        expect(s.srcW).toBeGreaterThan(0);
        expectedX += s.srcW;
        totalW += s.srcW;
        // Identical Y and H across every page, flush on right margin
        expect(s.y).toBeCloseTo(slices[0].y, 6);
        expect(s.h).toBeCloseTo(slices[0].h, 6);
        expect(s.x + s.w).toBeCloseTo(1, 5);
      }
      expect(totalW).toBe(imgW);
    }
  });

  it("builds linked Japan 決裁欄 approval stamp boxes bound sequentially to recipients", () => {
    const boxes = buildApprovalBoxGroupFields({
      page: 1,
      labels: ["担当", "課長", "部長"],
      recipients: [
        { id: "rec_1", label: "Sato", color: "#1d3f8f" },
        { id: "rec_2", label: "Suzuki", color: "#2563eb" },
        { id: "rec_3", label: "Tanaka", color: "#9333ea" },
      ],
    });
    expect(boxes).toHaveLength(3);
    expect(boxes.every((b) => b.kind === "seal")).toBe(true);
    expect(boxes.every((b) => b.groupId === boxes[0].groupId)).toBe(true);
    expect(boxes.map((b) => b.label)).toEqual(["担当", "課長", "部長"]);
    expect(boxes.map((b) => b.recipientId)).toEqual(["rec_1", "rec_2", "rec_3"]);
    // Contiguous horizontal alignment
    expect(boxes[1].x).toBeCloseTo(boxes[0].x + boxes[0].w, 5);
    expect(boxes[2].x).toBeCloseTo(boxes[1].x + boxes[1].w, 5);
  });
});
