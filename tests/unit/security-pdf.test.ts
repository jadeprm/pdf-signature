import path from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { protectPdf, unlockPdf } from "@/lib/pdf-tools/security";

const WASM_PATH = path.resolve(
  process.cwd(),
  "node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm"
);

async function makePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([400, 600]);
  return doc.save();
}

describe("protectPdf & unlockPdf (qpdf-wasm)", () => {
  it("encrypts with AES-256 and decrypts back with the correct password", async () => {
    const plain = await makePdf(2);
    const locked = await protectPdf(plain, {
      userPassword: "open-sesame-42",
      allowPrint: false,
      allowCopy: false,
      allowModify: false,
      wasmUrl: WASM_PATH,
    });

    // pdf-lib refuses to load an encrypted PDF without ignoreEncryption
    await expect(PDFDocument.load(locked)).rejects.toThrow(/encrypt/i);

    // Wrong password fails with WRONG_PASSWORD
    await expect(
      unlockPdf(locked, { password: "wrong-password", wasmUrl: WASM_PATH })
    ).rejects.toThrow("WRONG_PASSWORD");

    // Empty password fails with PASSWORD_REQUIRED (never bypasses encryption)
    await expect(
      unlockPdf(locked, { password: "", wasmUrl: WASM_PATH })
    ).rejects.toThrow("PASSWORD_REQUIRED");

    // Correct password unlocks cleanly
    const unlocked = await unlockPdf(locked, {
      password: "open-sesame-42",
      wasmUrl: WASM_PATH,
    });
    const doc = await PDFDocument.load(unlocked);
    expect(doc.getPageCount()).toBe(2);
  });

  it("rejects empty password when protecting", async () => {
    const plain = await makePdf(1);
    await expect(
      protectPdf(plain, { userPassword: "", wasmUrl: WASM_PATH })
    ).rejects.toThrow("PASSWORD_REQUIRED");
  });
});
