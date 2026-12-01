#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function copyIfExists(srcRel, destRel) {
  const src = path.join(root, srcRel);
  const dest = path.join(root, destRel);
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

copyIfExists(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs"
);

copyIfExists(
  "node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm",
  "public/qpdf/qpdf.wasm"
);

copyIfExists(
  "node_modules/tesseract.js/dist/worker.min.js",
  "public/ocr/worker.min.js"
);

for (const coreFile of [
  "tesseract-core-lstm.wasm.js",
  "tesseract-core-simd-lstm.wasm.js",
  "tesseract-core-relaxedsimd-lstm.wasm.js",
]) {
  copyIfExists(
    `node_modules/tesseract.js-core/${coreFile}`,
    `public/ocr/core/${coreFile}`
  );
}
