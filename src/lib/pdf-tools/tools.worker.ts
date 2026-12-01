/// <reference lib="webworker" />
import { compressPdf, type CompressLevel } from "./compress";
import { browserCodec } from "./browser-codec";
import {
  mergePdfs,
  organizePdf,
  rotatePages,
  splitPdf,
  type OrganizeItem,
} from "./page-ops";
import { imagesToPdf, type ImagesToPdfOptions } from "./images-to-pdf";
import { applyImageWatermark, type WatermarkOptions, type WatermarkStamp } from "./watermark";
import {
  applyPageNumberStamps,
  type PageNumberOptions,
  type PageNumberStamp,
} from "./page-numbers";
import { protectPdf, unlockPdf, type ProtectPdfOptions } from "./security";

/**
 * Runs heavy PDF work off the main thread. Receives file bytes by transfer
 * and posts results back by transfer; makes no network requests.
 */
export type ToolJob =
  | { op: "compress"; input: Uint8Array; level: CompressLevel }
  | { op: "merge"; inputs: Uint8Array[] }
  | { op: "split"; input: Uint8Array; groups: number[][] }
  | { op: "rotate"; input: Uint8Array; delta: number; pages?: number[] }
  | { op: "organize"; input: Uint8Array; items: OrganizeItem[] }
  | { op: "imagesToPdf"; inputs: Uint8Array[]; options: ImagesToPdfOptions }
  | { op: "watermark"; input: Uint8Array; stamp: WatermarkStamp; options: WatermarkOptions }
  | {
      op: "pageNumbers";
      input: Uint8Array;
      stamps: PageNumberStamp[];
      options: Pick<PageNumberOptions, "position" | "marginPt">;
    }
  | { op: "protect"; input: Uint8Array; options: ProtectPdfOptions }
  | { op: "unlock"; input: Uint8Array; password: string };

export type WorkerOut =
  | { type: "progress"; id: number; done: number; total: number }
  | { type: "done"; id: number; outputs: Uint8Array[]; stats?: unknown }
  | { type: "error"; id: number; code: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

function errorCode(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg === "RANGE_INVALID" ||
    msg === "NO_PAGES" ||
    msg === "NO_INPUT" ||
    msg === "PASSWORD_REQUIRED" ||
    msg === "WRONG_PASSWORD"
  ) {
    return msg;
  }
  if (/encrypt/i.test(msg)) return "PDF_ENCRYPTED";
  return "PROCESS_FAILED";
}

ctx.onmessage = async (ev: MessageEvent<{ id: number; job: ToolJob }>) => {
  const { id, job } = ev.data;
  try {
    let outputs: Uint8Array[];
    let stats: unknown;
    switch (job.op) {
      case "compress": {
        const r = await compressPdf(job.input, job.level, browserCodec, (done, total) =>
          ctx.postMessage({ type: "progress", id, done, total } satisfies WorkerOut)
        );
        outputs = [r.bytes];
        stats = r.stats;
        break;
      }
      case "merge":
        outputs = [await mergePdfs(job.inputs)];
        break;
      case "split":
        outputs = await splitPdf(job.input, job.groups);
        break;
      case "rotate":
        outputs = [await rotatePages(job.input, job.delta, job.pages)];
        break;
      case "organize":
        outputs = [await organizePdf(job.input, job.items)];
        break;
      case "imagesToPdf":
        outputs = [
          await imagesToPdf(
            job.inputs.map((bytes) => ({ bytes })),
            job.options
          ),
        ];
        break;
      case "watermark":
        outputs = [await applyImageWatermark(job.input, job.stamp, job.options)];
        break;
      case "pageNumbers":
        outputs = [await applyPageNumberStamps(job.input, job.stamps, job.options)];
        break;
      case "protect":
        outputs = [
          await protectPdf(job.input, {
            ...job.options,
            wasmUrl: "/qpdf/qpdf.wasm",
          }),
        ];
        break;
      case "unlock":
        outputs = [
          await unlockPdf(job.input, {
            password: job.password,
            wasmUrl: "/qpdf/qpdf.wasm",
          }),
        ];
        break;
    }
    // Copy so we can transfer even when an output aliases the input buffer.
    const owned = outputs.map((o) => o.slice());
    ctx.postMessage(
      { type: "done", id, outputs: owned, stats } satisfies WorkerOut,
      owned.map((o) => o.buffer as ArrayBuffer)
    );
  } catch (err) {
    ctx.postMessage({ type: "error", id, code: errorCode(err) } satisfies WorkerOut);
  }
};
