import { describe, it, expect } from "vitest";
import { removeNearWhiteAndTrimPixels } from "@/lib/signature/image-clean";

describe("Signature near-white background removal and auto-trim", () => {
  it("strips near-white paper pixels and trims down to dark ink bounding box", () => {
    const w = 100;
    const h = 60;
    const pixels = new Uint8ClampedArray(w * h * 4);

    // Fill entire canvas with near-white scanned paper (246, 245, 243, 255)
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 246;
      pixels[i + 1] = 245;
      pixels[i + 2] = 243;
      pixels[i + 3] = 255;
    }

    // Draw dark blue signature ink rectangle at x:[30..50], y:[20..30]
    for (let y = 20; y <= 30; y++) {
      for (let x = 30; x <= 50; x++) {
        const idx = (y * w + x) * 4;
        pixels[idx] = 25;
        pixels[idx + 1] = 55;
        pixels[idx + 2] = 165;
        pixels[idx + 3] = 255;
      }
    }

    const cleaned = removeNearWhiteAndTrimPixels(pixels, w, h, { padding: 4 });
    expect(cleaned.empty).toBe(false);
    // Ink is 21x11 + 8px padding = 29x19
    expect(cleaned.width).toBe(29);
    expect(cleaned.height).toBe(19);

    // Corner pixel inside padding must be transparent
    expect(cleaned.data[3]).toBe(0);

    // Center pixel must remain opaque dark blue ink
    const cx = Math.floor(cleaned.width / 2);
    const cy = Math.floor(cleaned.height / 2);
    const centerAlpha = cleaned.data[(cy * cleaned.width + cx) * 4 + 3];
    expect(centerAlpha).toBe(255);
  });

  it("reports empty when image is pure white", () => {
    const pixels = new Uint8ClampedArray(20 * 20 * 4).fill(255);
    const cleaned = removeNearWhiteAndTrimPixels(pixels, 20, 20);
    expect(cleaned.empty).toBe(true);
  });
});
