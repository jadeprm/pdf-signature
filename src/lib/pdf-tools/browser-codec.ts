import type { CodecSource, ImageCodec } from "./compress";

/**
 * Browser / Web Worker image codec: createImageBitmap + OffscreenCanvas +
 * DecompressionStream. No network, no WASM, no third-party code.
 */
async function streamToBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

function rawToImageData(src: Extract<CodecSource, { kind: "raw" }>): ImageData {
  const { width, height, channels, pixels } = src;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let p = 0, s = 0; p < width * height; p++, s += channels) {
    const o = p * 4;
    rgba[o] = pixels[s];
    rgba[o + 1] = pixels[channels === 3 ? s + 1 : s];
    rgba[o + 2] = pixels[channels === 3 ? s + 2 : s];
    rgba[o + 3] = 255;
  }
  return new ImageData(rgba, width, height);
}

export const browserCodec: ImageCodec = {
  async inflate(bytes) {
    const ds = new DecompressionStream("deflate");
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(ds);
    return streamToBytes(stream as ReadableStream<Uint8Array>);
  },

  async toJpeg(source, target) {
    let bitmap: ImageBitmap;
    if (source.kind === "jpeg") {
      bitmap = await createImageBitmap(
        new Blob([source.bytes as BlobPart], { type: "image/jpeg" }),
        { imageOrientation: "none" }
      );
    } else {
      bitmap = await createImageBitmap(rawToImageData(source));
    }
    try {
      const canvas = new OffscreenCanvas(target.width, target.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("NO_2D_CONTEXT");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.drawImage(bitmap, 0, 0, target.width, target.height);
      const blob = await canvas.convertToBlob({
        type: "image/jpeg",
        quality: target.quality,
      });
      return new Uint8Array(await blob.arrayBuffer());
    } finally {
      bitmap.close();
    }
  },
};
