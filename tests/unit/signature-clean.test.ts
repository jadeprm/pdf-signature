import { describe, expect, it } from "vitest";
import {
  removeNearWhiteAndTrimPixels,
  trimTransparentPixels,
} from "@/lib/signature/image-clean";

describe("P2-3: Signature background removal & tight transparent margin trimming", () => {
  it("removes near-white background and tightly trims uploaded signature preserving aspect ratio", () => {
    const W = 200;
    const H = 120;
    const rgba = new Uint8ClampedArray(W * H * 4);

    // Fill with off-white scanned paper (246, 245, 242)
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 246;
      rgba[i + 1] = 245;
      rgba[i + 2] = 242;
      rgba[i + 3] = 255;
    }

    // Draw dark blue signature ink rectangle: x=40..159 (120px wide), y=40..79 (40px tall) -> 3:1 aspect ratio
    for (let y = 40; y < 80; y++) {
      for (let x = 40; x < 160; x++) {
        const idx = (y * W + x) * 4;
        rgba[idx] = 25;
        rgba[idx + 1] = 55;
        rgba[idx + 2] = 180;
        rgba[idx + 3] = 255;
      }
    }

    const res = removeNearWhiteAndTrimPixels(rgba, W, H);
    expect(res.empty).toBe(false);
    // Visible ink (120x40) fills >= 90% of trimmed box on both axes
    expect(res.width).toBeGreaterThanOrEqual(120);
    expect(res.width).toBeLessThanOrEqual(128);
    expect(res.height).toBeGreaterThanOrEqual(40);
    expect(res.height).toBeLessThanOrEqual(48);
    // Aspect ratio preserved closely (~3.0)
    const ratio = res.width / res.height;
    expect(ratio).toBeGreaterThan(2.6);
    expect(ratio).toBeLessThan(3.2);
    // Corner pixel transparent
    expect(res.data[3]).toBe(0);
  });

  it("tightly trims drawn/typed transparent canvas margins so ink fills >= 90% of box", () => {
    const W = 600;
    const H = 300;
    const rgba = new Uint8ClampedArray(W * H * 4); // all alpha 0

    // Drawn ink stroke box: x=150..449 (300px), y=100..199 (100px) -> 3:1 aspect ratio
    for (let y = 100; y < 200; y++) {
      for (let x = 150; x < 450; x++) {
        const idx = (y * W + x) * 4;
        rgba[idx] = 17;
        rgba[idx + 1] = 24;
        rgba[idx + 2] = 39;
        rgba[idx + 3] = 255;
      }
    }
    // Faint stray alpha haze outside ink box (alpha=8) must be ignored
    rgba[(10 * W + 10) * 4 + 3] = 8;

    const res = trimTransparentPixels(rgba, W, H);
    expect(res.empty).toBe(false);
    expect(300 / res.width).toBeGreaterThanOrEqual(0.95);
    expect(100 / res.height).toBeGreaterThanOrEqual(0.92);
    expect(Math.abs(res.width / res.height - 3)).toBeLessThan(0.15);
  });

  it("returns empty=true for blank white image", () => {
    const rgba = new Uint8ClampedArray(20 * 20 * 4).fill(255);
    const res = removeNearWhiteAndTrimPixels(rgba, 20, 20);
    expect(res.empty).toBe(true);
  });
});
