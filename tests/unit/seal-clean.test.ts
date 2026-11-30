import { describe, expect, it } from "vitest";
import { cleanSealRgba } from "@/lib/signature/seal-clean";

function makeRgba(width: number, height: number, fill: [number, number, number, number]) {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = fill[0];
    buf[i * 4 + 1] = fill[1];
    buf[i * 4 + 2] = fill[2];
    buf[i * 4 + 3] = fill[3];
  }
  return buf;
}

function setPixel(
  buf: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rgba: [number, number, number, number]
) {
  const idx = (y * width + x) * 4;
  buf[idx] = rgba[0];
  buf[idx + 1] = rgba[1];
  buf[idx + 2] = rgba[2];
  buf[idx + 3] = rgba[3];
}

describe("Seal ink isolation & background removal", () => {
  it("isolates red hanko ink while removing white paper and black printed lines", () => {
    const w = 20;
    const h = 20;
    const img = makeRgba(w, h, [250, 250, 248, 255]); // white paper
    // Black printed line at (2, 2)
    setPixel(img, w, 2, 2, [15, 15, 15, 255]);
    // Red seal stamp block at (8..11, 8..11)
    for (let y = 8; y <= 11; y++) {
      for (let x = 8; x <= 11; x++) {
        setPixel(img, w, x, y, [205, 24, 30, 255]);
      }
    }

    const res = cleanSealRgba(img, w, h, { inkMode: "red", opacity: 0.9, padding: 1 });
    expect(res.empty).toBe(false);
    // White paper pixel transparent
    expect(res.data[3]).toBe(0);
    // Black line pixel transparent under red-only isolation
    expect(res.data[(2 * w + 2) * 4 + 3]).toBe(0);
    // Red seal pixel opaque (scaled by 0.9)
    expect(res.data[(9 * w + 9) * 4 + 3]).toBeGreaterThan(200);
    expect(res.cropX).toBe(7);
    expect(res.cropY).toBe(7);
    expect(res.cropW).toBe(6);
    expect(res.cropH).toBe(6);
  });

  it("isolates blue rubber stamp ink and removes red/white noise", () => {
    const w = 16;
    const h = 16;
    const img = makeRgba(w, h, [255, 255, 255, 255]);
    setPixel(img, w, 1, 1, [200, 30, 30, 255]); // red noise
    setPixel(img, w, 6, 6, [25, 60, 195, 255]); // blue stamp

    const res = cleanSealRgba(img, w, h, { inkMode: "blue", opacity: 0.85, padding: 0 });
    expect(res.empty).toBe(false);
    expect(res.data[(1 * w + 1) * 4 + 3]).toBe(0);
    expect(res.data[(6 * w + 6) * 4 + 3]).toBeGreaterThan(180);
    expect(res.cropX).toBe(6);
    expect(res.cropW).toBe(1);
  });

  it("returns empty=true for blank white paper", () => {
    const img = makeRgba(10, 10, [252, 252, 252, 255]);
    const res = cleanSealRgba(img, 10, 10, { inkMode: "auto" });
    expect(res.empty).toBe(true);
  });
});
