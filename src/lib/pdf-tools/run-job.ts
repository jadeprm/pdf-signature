"use client";

import type { ToolJob, WorkerOut } from "./tools.worker";

export class ToolJobError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

let seq = 0;

/** Runs one job in a fresh module worker (terminated after) so memory is released. */
export function runToolJob(
  job: ToolJob,
  onProgress?: (done: number, total: number) => void
): { promise: Promise<{ outputs: Uint8Array[]; stats?: unknown }>; cancel: () => void } {
  const worker = new Worker(new URL("./tools.worker.ts", import.meta.url), {
    type: "module",
    name: "playdf-tools",
  });
  const id = ++seq;
  let settle: ((err?: ToolJobError) => void) | null = null;

  const promise = new Promise<{ outputs: Uint8Array[]; stats?: unknown }>((resolve, reject) => {
    settle = (err) => {
      worker.terminate();
      if (err) reject(err);
    };
    worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
      const m = ev.data;
      if (m.id !== id) return;
      if (m.type === "progress") onProgress?.(m.done, m.total);
      else if (m.type === "error") settle?.(new ToolJobError(m.code));
      else {
        resolve({ outputs: m.outputs, stats: m.stats });
        settle?.();
      }
    };
    worker.onerror = () => settle?.(new ToolJobError("WORKER_FAILED"));
    // Inputs are copied (not transferred) so the UI keeps its originals for retry.
    worker.postMessage({ id, job });
  });

  return { promise, cancel: () => settle?.(new ToolJobError("CANCELLED")) };
}
