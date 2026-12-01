"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  Loader2,
  PenLine,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import type { Locale } from "@/config/site";
import { formatIcu, getDictionary, getLocaleMeta, type Dictionary } from "@/lib/i18n";
import { LocaleFontLoader } from "@/components/layout/LocaleFontLoader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPdfDocument } from "@/lib/pdf/pdfjs";
import { savePendingPdf } from "@/lib/storage/idb";
import { takePendingToolFiles, type ToolFile } from "@/lib/pdf-tools/handoff";
import { TOOLS_HUB_SUBPATH, type ToolDef } from "@/lib/pdf-tools/registry";
import { runToolJob, ToolJobError } from "@/lib/pdf-tools/run-job";
import type { ToolJob } from "@/lib/pdf-tools/tools.worker";
import type { CompressLevel, CompressStats } from "@/lib/pdf-tools/compress";
import { everyN, parseRanges, type OrganizeItem } from "@/lib/pdf-tools/page-ops";
import { buildStoreZip } from "@/lib/pdf-tools/zip";
import {
  renderPdfToImagesClient,
  type PdfExportDpi,
  type PdfExportImageFormat,
} from "@/lib/pdf-tools/pdf-to-images";
import {
  detectImageMime,
  type ImageOrientation,
  type ImagePageSize,
} from "@/lib/pdf-tools/images-to-pdf";
import type { WatermarkPosition } from "@/lib/pdf-tools/watermark";
import {
  alignForPosition,
  formatPageNumberLabel,
  type PageNumberPosition,
  type PageNumberStamp,
} from "@/lib/pdf-tools/page-numbers";
import { renderTextToPngBytes } from "@/lib/pdf/text-canvas";
import type { NumeralSystem } from "@/lib/pdf/types";
import { ocrPdfClient, type OcrLang } from "@/lib/pdf-tools/ocr";
import { DOCX_MIME, XLSX_MIME } from "@/lib/pdf-tools/ooxml";
import { pdfToDocxClient, pdfToXlsxClient } from "@/lib/pdf-tools/pdf-extract";
import {
  PageThumb,
  PrivacyLine,
  ToolFilePicker,
  baseName,
  downloadBytes,
  formatBytes,
} from "./parts";

type T = Dictionary["tools"];

interface Result {
  files: Array<{ name: string; bytes: Uint8Array; mime?: string }>;
  compress?: CompressStats;
  zipName?: string;
}

function errorText(t: T, code: string): string {
  if (code === "PDF_ENCRYPTED") return t.errorEncrypted;
  if (code === "RANGE_INVALID") return t.errorRange;
  if (code === "NO_INPUT") return t.mergeNeedTwo;
  if (code === "PASSWORD_REQUIRED") return t.passwordRequired;
  if (code === "WRONG_PASSWORD") return t.wrongPassword;
  return t.errorGeneric;
}

function usePageCount(bytes: Uint8Array | undefined) {
  const [count, setCount] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!bytes) return;
    let alive = true;
    getPdfDocument(bytes)
      .then((d) => alive && setCount(d.numPages))
      .catch((e: unknown) =>
        alive &&
        setError(/password/i.test(String((e as Error)?.name ?? e)) ? "PDF_ENCRYPTED" : "PROCESS_FAILED")
      );
    return () => {
      alive = false;
    };
  }, [bytes]);
  return { count, error };
}

export function ToolWorkspace({ tool, initialLang }: { tool: ToolDef; initialLang: Locale }) {
  const locale = initialLang;
  const meta = getLocaleMeta(locale);
  const dict = getDictionary(locale);
  const t = dict.tools;

  const [loading, setLoading] = React.useState(true);
  const [files, setFiles] = React.useState<ToolFile[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Result | null>(null);

  React.useEffect(() => {
    let alive = true;
    void takePendingToolFiles(tool.id).then((f) => {
      if (!alive) return;
      if (f?.length) setFiles(f);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tool.id]);

  const run = async (job: ToolJob, names: string[]) => {
    setBusy(true);
    setError(null);
    setProgress(null);
    try {
      const { promise } = runToolJob(job, (done, total) =>
        setProgress(total ? Math.round((done / total) * 100) : null)
      );
      const out = await promise;
      setResult({
        files: out.outputs.map((bytes, i) => ({ name: names[i] ?? names[0], bytes })),
        compress: tool.id === "compress" ? (out.stats as CompressStats) : undefined,
      });
    } catch (e) {
      setError(errorText(t, e instanceof ToolJobError ? e.code : "PROCESS_FAILED"));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setError(null);
  };

  const signResult = async (bytes: Uint8Array, name: string) => {
    if (await savePendingPdf(name, bytes)) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/editor?lang=${locale}`);
    }
  };

  const name = t[tool.nameKey];

  return (
    <main lang={locale} dir={meta.dir} className="mx-auto min-h-screen max-w-5xl bg-white px-4 py-8">
      <LocaleFontLoader locale={locale} />
      <Link
        href={`/${locale}${TOOLS_HUB_SUBPATH}`}
        className="mb-5 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-avion"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        <span>{dict.nav.pdfTools}</span>
      </Link>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl" data-testid="tool-title">
        {name}
      </h1>
      <p className="mt-1.5 text-sm text-ink-soft">{t[tool.descKey]}</p>
      <div className="mt-3">
        <PrivacyLine text={t.privacyLine} />
      </div>

      <section className="mt-6">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {dict.common.loading}
          </div>
        ) : result ? (
          <ResultCard
            t={t}
            locale={locale}
            result={result}
            originalBytes={files.reduce((s, f) => s + f.bytes.byteLength, 0)}
            onReset={reset}
            onSign={signResult}
          />
        ) : files.length === 0 ? (
          <ToolFilePicker multi={tool.multi} accept={tool.accept} dict={t} onFiles={setFiles} />
        ) : (
          <div className={cn(busy && "pointer-events-none opacity-60")}>
            {tool.id === "compress" && <CompressPanel t={t} locale={locale} file={files[0]} run={run} />}
            {tool.id === "merge" && <MergePanel t={t} locale={locale} files={files} setFiles={setFiles} run={run} />}
            {tool.id === "split" && <SplitPanel t={t} file={files[0]} run={run} />}
            {tool.id === "rotate" && <RotatePanel t={t} file={files[0]} run={run} />}
            {tool.id === "organize" && <OrganizePanel t={t} file={files[0]} run={run} />}
            {tool.id === "pdf-to-images" && (
              <PdfToImagesPanel
                t={t}
                locale={locale}
                file={files[0]}
                onStart={() => {
                  setBusy(true);
                  setError(null);
                  setProgress(0);
                }}
                onProgress={(d, tot) => setProgress(tot ? Math.round((d / tot) * 100) : null)}
                onDone={(res) => {
                  setResult(res);
                  setBusy(false);
                }}
                onError={(code) => {
                  setError(errorText(t, code));
                  setBusy(false);
                }}
              />
            )}
            {tool.id === "images-to-pdf" && (
              <ImagesToPdfPanel
                t={t}
                locale={locale}
                files={files}
                setFiles={setFiles}
                run={run}
              />
            )}
            {tool.id === "watermark" && (
              <WatermarkPanel t={t} locale={locale} file={files[0]} run={run} />
            )}
            {tool.id === "page-numbers" && (
              <PageNumbersPanel t={t} locale={locale} file={files[0]} run={run} />
            )}
            {tool.id === "protect" && (
              <ProtectPanel t={t} locale={locale} file={files[0]} run={run} />
            )}
            {tool.id === "unlock" && (
              <UnlockPanel t={t} locale={locale} file={files[0]} run={run} />
            )}
            {tool.id === "ocr" && (
              <OcrPanel
                t={t}
                locale={locale}
                file={files[0]}
                onStart={() => {
                  setBusy(true);
                  setError(null);
                  setProgress(0);
                }}
                onProgress={(d, tot) => setProgress(tot ? Math.round((d / tot) * 100) : null)}
                onDone={(res) => {
                  setResult(res);
                  setBusy(false);
                }}
                onError={(code) => {
                  setError(errorText(t, code));
                  setBusy(false);
                }}
              />
            )}
            {(tool.id === "pdf-to-word" || tool.id === "pdf-to-excel") && (
              <ExtractOfficePanel
                kind={tool.id === "pdf-to-word" ? "word" : "excel"}
                t={t}
                locale={locale}
                file={files[0]}
                onStart={() => {
                  setBusy(true);
                  setError(null);
                  setProgress(0);
                }}
                onProgress={(d, tot) => setProgress(tot ? Math.round((d / tot) * 100) : null)}
                onDone={(res) => {
                  setResult(res);
                  setBusy(false);
                }}
                onError={(code) => {
                  setError(errorText(t, code));
                  setBusy(false);
                }}
              />
            )}
            <button
              type="button"
              onClick={reset}
              className="mt-4 text-sm font-semibold text-ink-soft underline-offset-2 hover:text-avion hover:underline"
            >
              {t.startOver}
            </button>
          </div>
        )}

        {busy && (
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink" role="status" data-testid="tool-busy">
            <Loader2 className="h-4 w-4 animate-spin text-avion" aria-hidden />
            {t.processing}
            {progress !== null && <span className="tabular-nums">{progress}%</span>}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-stamp-deep" data-testid="tool-error">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}

function ResultCard({
  t,
  locale,
  result,
  originalBytes,
  onReset,
  onSign,
}: {
  t: T;
  locale: Locale;
  result: Result;
  originalBytes: number;
  onReset: () => void;
  onSign: (bytes: Uint8Array, name: string) => void;
}) {
  const s = result.compress;
  const pct = s && !s.keptOriginal ? Math.max(0, Math.round((1 - s.outputBytes / s.originalBytes) * 100)) : 0;
  const downloadAll = () =>
    result.files.forEach((f, i) =>
      setTimeout(() => downloadBytes(f.bytes, f.name, f.mime ?? "application/pdf"), i * 250)
    );
  const downloadZip = () => {
    const zipBytes = buildStoreZip(
      result.files.map((f) => ({ name: f.name, bytes: f.bytes }))
    );
    downloadBytes(zipBytes, result.zipName ?? "playdf-pages.zip", "application/zip");
  };

  return (
    <div className="rounded-[8px] border border-air-deep bg-envelope p-5" data-testid="tool-result">
      <div className="flex items-center gap-2 text-base font-bold text-ink">
        <CheckCircle2 className="h-5 w-5 text-avion" aria-hidden />
        {s ? (s.keptOriginal ? t.noSaving : formatIcu(t.savedPercent, { percent: pct }, locale)) : t.download}
      </div>
      {s && (
        <dl className="mt-3 grid max-w-xs grid-cols-2 gap-y-1 text-sm">
          <dt className="text-ink-soft">{t.sizeBefore}</dt>
          <dd className="font-semibold tabular-nums text-ink" data-testid="size-before">{formatBytes(s.originalBytes || originalBytes, locale)}</dd>
          <dt className="text-ink-soft">{t.sizeAfter}</dt>
          <dd className="font-semibold tabular-nums text-ink" data-testid="size-after">{formatBytes(s.outputBytes, locale)}</dd>
        </dl>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {result.files.map((f, i) => {
          const isPdf = (f.mime ?? "application/pdf") === "application/pdf";
          return (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <Button onClick={() => downloadBytes(f.bytes, f.name, f.mime ?? "application/pdf")} data-testid="tool-download">
                <Download className="h-4 w-4" aria-hidden />
                {result.files.length > 1 ? f.name : t.download}
              </Button>
              {result.files.length === 1 && isPdf && (
                <Button variant="outline" onClick={() => onSign(f.bytes, f.name)}>
                  <PenLine className="h-4 w-4" aria-hidden />
                  {t.signResult}
                </Button>
              )}
              <span className="text-xs tabular-nums text-ink-soft">{formatBytes(f.bytes.byteLength, locale)}</span>
            </li>
          );
        })}
      </ul>
      {result.files.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {result.zipName && (
            <Button variant="default" onClick={downloadZip} data-testid="tool-download-zip">
              <Download className="h-4 w-4" aria-hidden />
              {t.downloadZip}
            </Button>
          )}
          <Button variant="secondary" onClick={downloadAll}>
            <Download className="h-4 w-4" aria-hidden />
            {formatIcu(t.downloadAll, { count: result.files.length }, locale)}
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={onReset}
        className="mt-4 block text-sm font-semibold text-ink-soft hover:text-avion hover:underline"
      >
        {t.startOver}
      </button>
    </div>
  );
}

type RunFn = (job: ToolJob, names: string[]) => Promise<void>;

function CompressPanel({ t, locale, file, run }: { t: T; locale: Locale; file: ToolFile; run: RunFn }) {
  const [level, setLevel] = React.useState<CompressLevel>("balanced");
  const options: Array<{ id: CompressLevel; label: string; hint: string }> = [
    { id: "light", label: t.levelLight, hint: t.levelLightHint },
    { id: "balanced", label: t.levelBalanced, hint: t.levelBalancedHint },
    { id: "strong", label: t.levelStrong, hint: t.levelStrongHint },
  ];
  return (
    <div>
      <p className="text-sm font-semibold text-ink">
        {file.name} <span className="font-normal text-ink-soft">· {formatBytes(file.bytes.byteLength, locale)}</span>
      </p>
      <fieldset className="mt-4 grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "cursor-pointer rounded-[6px] border bg-white p-3 text-sm",
              level === o.id ? "border-avion ring-2 ring-avion/30" : "border-air-deep"
            )}
          >
            <input
              type="radio"
              name="level"
              value={o.id}
              checked={level === o.id}
              onChange={() => setLevel(o.id)}
              className="sr-only"
              data-testid={`level-${o.id}`}
            />
            <span className="block font-bold text-ink">{o.label}</span>
            <span className="block text-xs text-ink-soft">{o.hint}</span>
          </label>
        ))}
      </fieldset>
      <Button
        size="lg"
        className="mt-5"
        data-testid="tool-run"
        onClick={() =>
          void run({ op: "compress", input: file.bytes, level }, [`${baseName(file.name)}-compressed.pdf`])
        }
      >
        {t.compressAction}
      </Button>
    </div>
  );
}

function MergePanel({
  t,
  locale,
  files,
  setFiles,
  run,
}: {
  t: T;
  locale: Locale;
  files: ToolFile[];
  setFiles: React.Dispatch<React.SetStateAction<ToolFile[]>>;
  run: RunFn;
}) {
  const move = (i: number, d: number) =>
    setFiles((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  return (
    <div>
      <ol className="flex flex-col gap-2" data-testid="merge-list">
        {files.map((f, i) => (
          <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-[6px] border border-air-deep bg-white p-2">
            <PageThumb bytes={f.bytes} pageNumber={1} width={48} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
              {i + 1}. {f.name}
              <span className="ms-2 font-normal text-ink-soft">{formatBytes(f.bytes.byteLength, locale)}</span>
            </span>
            <Button size="icon" variant="ghost" aria-label={t.moveUp} onClick={() => move(i, -1)} disabled={i === 0}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label={t.moveDown} onClick={() => move(i, 1)} disabled={i === files.length - 1}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label={t.remove} onClick={() => setFiles((p) => p.filter((_, k) => k !== i))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <ToolFilePicker multi compact dict={t} onFiles={(more) => setFiles((p) => [...p, ...more])} />
      </div>
      {files.length < 2 && <p className="mt-2 text-sm text-ink-soft">{t.mergeNeedTwo}</p>}
      <Button
        size="lg"
        className="mt-5"
        data-testid="tool-run"
        disabled={files.length < 2}
        onClick={() => void run({ op: "merge", inputs: files.map((f) => f.bytes) }, [`${baseName(files[0].name)}-merged.pdf`])}
      >
        {t.mergeAction}
      </Button>
    </div>
  );
}

function SplitPanel({ t, file, run }: { t: T; file: ToolFile; run: RunFn }) {
  const { count, error } = usePageCount(file.bytes);
  const [mode, setMode] = React.useState<"ranges" | "every">("ranges");
  const [ranges, setRanges] = React.useState("1-");
  const [n, setN] = React.useState(1);
  const [localErr, setLocalErr] = React.useState<string | null>(null);
  if (error) return <p role="alert" className="text-sm font-semibold text-stamp-deep">{errorText(t, error)}</p>;
  if (!count) return <Loader2 className="h-5 w-5 animate-spin text-avion" />;

  const go = () => {
    setLocalErr(null);
    try {
      const groups = mode === "ranges" ? parseRanges(ranges, count) : everyN(count, n);
      const stem = baseName(file.name);
      const names = groups.map((g) => `${stem}-p${g[0] + 1}${g.length > 1 ? `-${g[g.length - 1] + 1}` : ""}.pdf`);
      void run({ op: "split", input: file.bytes, groups }, names);
    } catch {
      setLocalErr(t.errorRange);
    }
  };

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{file.name} <span className="font-normal text-ink-soft">· {count}</span></p>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup">
        {(["ranges", "every"] as const).map((m) => (
          <Button key={m} variant={mode === m ? "default" : "outline"} size="sm" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
            {m === "ranges" ? t.splitModeRanges : t.splitModeEvery}
          </Button>
        ))}
      </div>
      {mode === "ranges" ? (
        <label className="mt-4 block max-w-md text-sm font-semibold text-ink">
          {t.splitRangesLabel}
          <input
            dir="ltr"
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            data-testid="split-ranges"
            className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
          />
          <span className="mt-1 block text-xs font-normal text-ink-soft">{t.splitRangesHint}</span>
        </label>
      ) : (
        <label className="mt-4 block max-w-[12rem] text-sm font-semibold text-ink">
          {t.splitEveryLabel}
          <input
            type="number"
            min={1}
            max={count}
            value={n}
            onChange={(e) => setN(Math.max(1, Number(e.target.value) || 1))}
            data-testid="split-every"
            className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
          />
        </label>
      )}
      {localErr && <p role="alert" className="mt-2 text-sm font-semibold text-stamp-deep">{localErr}</p>}
      <Button size="lg" className="mt-5" data-testid="tool-run" onClick={go}>
        {t.splitAction}
      </Button>
    </div>
  );
}

function RotatePanel({ t, file, run }: { t: T; file: ToolFile; run: RunFn }) {
  const { count, error } = usePageCount(file.bytes);
  if (error) return <p role="alert" className="text-sm font-semibold text-stamp-deep">{errorText(t, error)}</p>;
  if (!count) return <Loader2 className="h-5 w-5 animate-spin text-avion" />;
  return <RotatePanelReady key={count} t={t} file={file} count={count} run={run} />;
}

function RotatePanelReady({
  t,
  file,
  count,
  run,
}: {
  t: T;
  file: ToolFile;
  count: number;
  run: RunFn;
}) {
  const [angles, setAngles] = React.useState<number[]>(() => new Array<number>(count).fill(0));

  const all = (d: number) => setAngles((a) => a.map((x) => (x + d + 360) % 360));
  const apply = () => {
    // One organize pass applies per-page rotations without changing order.
    const items: OrganizeItem[] = angles.map((r, i) => ({ kind: "page", index: i, rotate: r }));
    void run({ op: "organize", input: file.bytes, items }, [`${baseName(file.name)}-rotated.pdf`]);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => all(270)} data-testid="rotate-all-left">
          <RotateCcw className="h-4 w-4" aria-hidden /> {t.rotateLeft}
        </Button>
        <Button variant="outline" onClick={() => all(90)} data-testid="rotate-all-right">
          <RotateCw className="h-4 w-4" aria-hidden /> {t.rotateRight}
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-soft">{t.rotateAllHint}</p>
      <ul className="mt-4 flex flex-wrap gap-3">
        {angles.map((r, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => setAngles((a) => a.map((x, k) => (k === i ? (x + 90) % 360 : x)))}
              className="flex flex-col items-center gap-1 rounded-[6px] p-1 hover:bg-air/50 focus-visible:ring-2 focus-visible:ring-avion"
              aria-label={`${t.rotatePage} ${i + 1}`}
            >
              <PageThumb bytes={file.bytes} pageNumber={i + 1} rotate={r} width={110} />
              <span className="text-xs tabular-nums text-ink-soft">{i + 1}{r ? ` · ${r}°` : ""}</span>
            </button>
          </li>
        ))}
      </ul>
      <Button size="lg" className="mt-5" data-testid="tool-run" onClick={apply}>
        {t.applyAction}
      </Button>
    </div>
  );
}

type OrgItem = (OrganizeItem & { key: string });

function OrganizePanel({ t, file, run }: { t: T; file: ToolFile; run: RunFn }) {
  const { count, error } = usePageCount(file.bytes);
  if (error) return <p role="alert" className="text-sm font-semibold text-stamp-deep">{errorText(t, error)}</p>;
  if (!count) return <Loader2 className="h-5 w-5 animate-spin text-avion" />;
  return <OrganizePanelReady key={count} t={t} file={file} count={count} run={run} />;
}

function OrganizePanelReady({
  t,
  file,
  count,
  run,
}: {
  t: T;
  file: ToolFile;
  count: number;
  run: RunFn;
}) {
  const [items, setItems] = React.useState<OrgItem[]>(() =>
    Array.from({ length: count }, (_, i) => ({ kind: "page", index: i, rotate: 0, key: `p${i}` }))
  );
  const keySeq = React.useRef(0);

  const nk = () => `k${++keySeq.current}`;
  const update = (i: number, fn: (list: OrgItem[]) => OrgItem[]) => setItems((l) => fn([...l]));
  const move = (i: number, d: number) =>
    update(i, (l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      [l[i], l[j]] = [l[j], l[i]];
      return l;
    });

  return (
    <div>
      <ul className="flex flex-wrap gap-3" data-testid="organize-grid">
        {items.map((it, i) => (
          <li key={it.key} className="flex flex-col items-center gap-1 rounded-[6px] border border-air-deep bg-envelope p-1.5">
            {it.kind === "page" ? (
              <PageThumb bytes={file.bytes} pageNumber={it.index + 1} rotate={it.rotate ?? 0} width={100} />
            ) : (
              <div className="flex items-center justify-center rounded-[3px] border border-dashed border-air-deep bg-white" style={{ width: 100, height: 141 }} />
            )}
            <span className="text-xs tabular-nums text-ink-soft">{i + 1}</span>
            <div className="flex gap-0.5">
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t.moveLeft} onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              </Button>
              {it.kind === "page" && (
                <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t.rotatePage}
                  onClick={() => update(i, (l) => { l[i] = { ...it, rotate: ((it.rotate ?? 0) + 90) % 360 }; return l; })}>
                  <RotateCw className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t.duplicatePage}
                onClick={() => update(i, (l) => { l.splice(i + 1, 0, { ...it, key: nk() }); return l; })}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t.deletePage} data-testid="organize-delete"
                onClick={() => update(i, (l) => { l.splice(i, 1); return l; })} disabled={items.length === 1}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t.moveRight} onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180 rtl:rotate-0" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setItems((l) => [...l, { kind: "blank", key: nk() }])}>
          <FilePlus2 className="h-4 w-4" aria-hidden /> {t.addBlank}
        </Button>
        <Button
          size="lg"
          data-testid="tool-run"
          onClick={() =>
            void run(
              {
                op: "organize",
                input: file.bytes,
                items: items.map(
                  (it): OrganizeItem =>
                    it.kind === "blank"
                      ? { kind: "blank" }
                      : { kind: "page", index: it.index, rotate: it.rotate }
                ),
              },
              [`${baseName(file.name)}-organized.pdf`]
            )
          }
        >
          {t.applyAction}
        </Button>
      </div>
    </div>
  );
}

function PdfToImagesPanel({
  t,
  locale,
  file,
  onStart,
  onProgress,
  onDone,
  onError,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  onStart: () => void;
  onProgress: (done: number, total: number) => void;
  onDone: (res: Result) => void;
  onError: (code: string) => void;
}) {
  const [format, setFormat] = React.useState<PdfExportImageFormat>("jpeg");
  const [dpi, setDpi] = React.useState<PdfExportDpi>(150);

  const go = async () => {
    onStart();
    try {
      const stem = baseName(file.name);
      const imgs = await renderPdfToImagesClient(file.bytes, stem, {
        format,
        dpi,
        onProgress,
      });
      onDone({
        files: imgs.map((im) => ({ name: im.name, bytes: im.bytes, mime: im.mime })),
        zipName: imgs.length > 1 ? `${stem}-${format}-${dpi}dpi.zip` : undefined,
      });
    } catch (e) {
      onError(/password/i.test(String(e)) ? "PDF_ENCRYPTED" : "PROCESS_FAILED");
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name}{" "}
        <span className="font-normal text-ink-soft">
          · {formatBytes(file.bytes.byteLength, locale)}
        </span>
      </p>
      <div className="flex flex-wrap gap-6">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.formatLabel}</p>
          <div className="flex gap-2">
            {(["jpeg", "png"] as const).map((fmt) => (
              <Button
                key={fmt}
                size="sm"
                variant={format === fmt ? "default" : "outline"}
                data-testid={`img-fmt-${fmt}`}
                onClick={() => setFormat(fmt)}
              >
                {fmt === "jpeg" ? "JPG" : "PNG"}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.dpiLabel}</p>
          <div className="flex gap-2">
            {([72, 150, 300] as const).map((d) => (
              <Button
                key={d}
                size="sm"
                variant={dpi === d ? "default" : "outline"}
                data-testid={`img-dpi-${d}`}
                onClick={() => setDpi(d)}
              >
                {d} DPI
              </Button>
            ))}
          </div>
        </div>
      </div>
      <Button size="lg" data-testid="tool-run" onClick={() => void go()}>
        {t.convertAction}
      </Button>
    </div>
  );
}

function ImagesToPdfPanel({
  t,
  locale,
  files,
  setFiles,
  run,
}: {
  t: T;
  locale: Locale;
  files: ToolFile[];
  setFiles: React.Dispatch<React.SetStateAction<ToolFile[]>>;
  run: RunFn;
}) {
  const [pageSize, setPageSize] = React.useState<ImagePageSize>("a4");
  const [marginPt, setMarginPt] = React.useState<number>(24);
  const [orientation, setOrientation] = React.useState<ImageOrientation>("auto");

  const move = (i: number, d: number) =>
    setFiles((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="space-y-4">
      <ol className="flex flex-col gap-2" data-testid="images-list">
        {files.map((f, i) => (
          <li
            key={`${f.name}-${i}`}
            className="flex items-center gap-3 rounded-[6px] border border-air-deep bg-white p-2"
          >
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
              {i + 1}. {f.name}
              <span className="ms-2 font-normal text-ink-soft">
                {formatBytes(f.bytes.byteLength, locale)}
              </span>
            </span>
            <Button size="icon" variant="ghost" aria-label={t.moveUp} onClick={() => move(i, -1)} disabled={i === 0}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label={t.moveDown} onClick={() => move(i, 1)} disabled={i === files.length - 1}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label={t.remove} onClick={() => setFiles((p) => p.filter((_, k) => k !== i))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ol>

      <ToolFilePicker
        multi
        compact
        accept="images"
        dict={t}
        onFiles={(more) => setFiles((p) => [...p, ...more])}
      />

      <div className="flex flex-wrap gap-6 pt-1">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.pageSizeLabel}</p>
          <div className="flex gap-1.5">
            {(
              [
                { id: "a4", label: "A4" },
                { id: "letter", label: "Letter" },
                { id: "fit", label: "Fit" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                size="sm"
                variant={pageSize === opt.id ? "default" : "outline"}
                data-testid={`img-size-${opt.id}`}
                onClick={() => setPageSize(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.marginLabel}</p>
          <div className="flex gap-1.5">
            {[0, 24, 48].map((m) => (
              <Button
                key={m}
                size="sm"
                variant={marginPt === m ? "default" : "outline"}
                onClick={() => setMarginPt(m)}
              >
                {m === 0 ? "0" : `${m} pt`}
              </Button>
            ))}
          </div>
        </div>
        {pageSize !== "fit" && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.orientationLabel}</p>
            <div className="flex gap-1.5">
              {(["auto", "portrait", "landscape"] as const).map((o) => (
                <Button
                  key={o}
                  size="sm"
                  variant={orientation === o ? "default" : "outline"}
                  onClick={() => setOrientation(o)}
                >
                  {o}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Button
        size="lg"
        data-testid="tool-run"
        onClick={() =>
          void run(
            {
              op: "imagesToPdf",
              inputs: files.map((f) => f.bytes),
              options: { pageSize, marginPt, orientation },
            },
            [`${baseName(files[0].name)}.pdf`]
          )
        }
      >
        {t.convertAction}
      </Button>
    </div>
  );
}

const WATERMARK_POSITIONS: readonly WatermarkPosition[] = [
  "center",
  "tile",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
];

function parseOptionalPages(spec: string, count: number): number[] | undefined {
  const trimmed = spec.trim();
  if (!trimmed) return undefined;
  const groups = parseRanges(trimmed, count);
  return Array.from(new Set(groups.flat()));
}

function WatermarkPanel({
  t,
  locale,
  file,
  run,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  run: RunFn;
}) {
  const { count, error } = usePageCount(file.bytes);
  const [mode, setMode] = React.useState<"text" | "image">("text");
  const [text, setText] = React.useState("CONFIDENTIAL");
  const [imageStamp, setImageStamp] = React.useState<{
    name: string;
    bytes: Uint8Array;
    mime: "image/png" | "image/jpeg";
  } | null>(null);
  const [opacity, setOpacity] = React.useState(0.25);
  const [angle, setAngle] = React.useState(45);
  const [position, setPosition] = React.useState<WatermarkPosition>("center");
  const [pageRange, setPageRange] = React.useState("");
  const [localErr, setLocalErr] = React.useState<string | null>(null);

  if (error) return <p role="alert" className="text-sm font-semibold text-stamp-deep">{errorText(t, error)}</p>;
  if (!count) return <Loader2 className="h-5 w-5 animate-spin text-avion" />;

  const onImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalErr(null);
    const f = e.target.files?.[0];
    if (!f) return;
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = detectImageMime(bytes);
    if (!mime) {
      setLocalErr(t.errorNotImage);
      return;
    }
    setImageStamp({ name: f.name, bytes, mime });
  };

  const apply = async () => {
    setLocalErr(null);
    let pages: number[] | undefined;
    try {
      pages = parseOptionalPages(pageRange, count);
    } catch {
      setLocalErr(t.errorRange);
      return;
    }

    if (mode === "text") {
      const cleaned = text.trim();
      if (!cleaned) {
        setLocalErr(t.errorGeneric);
        return;
      }
      const pngBytes = await renderTextToPngBytes({
        text: cleaned,
        widthPt: 360,
        heightPt: 90,
        locale,
        align: "center",
        color: "#14213d",
        scale: 3,
      });
      await run(
        {
          op: "watermark",
          input: file.bytes,
          stamp: { bytes: pngBytes, mime: "image/png" },
          options: { opacity, angle, position, pages },
        },
        [`${baseName(file.name)}-watermarked.pdf`]
      );
    } else {
      if (!imageStamp) {
        setLocalErr(t.errorNotImage);
        return;
      }
      await run(
        {
          op: "watermark",
          input: file.bytes,
          stamp: { bytes: imageStamp.bytes, mime: imageStamp.mime },
          options: { opacity, angle, position, pages },
        },
        [`${baseName(file.name)}-watermarked.pdf`]
      );
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name} <span className="font-normal text-ink-soft">· {count}</span>
      </p>

      <div className="flex flex-wrap gap-2" role="radiogroup">
        {(["text", "image"] as const).map((m) => (
          <Button
            key={m}
            size="sm"
            variant={mode === m ? "default" : "outline"}
            role="radio"
            aria-checked={mode === m}
            data-testid={`watermark-mode-${m}`}
            onClick={() => setMode(m)}
          >
            {m === "text" ? t.watermarkModeText : t.watermarkModeImage}
          </Button>
        ))}
      </div>

      {mode === "text" ? (
        <label className="block max-w-md text-sm font-semibold text-ink">
          {t.watermarkTextLabel}
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="watermark-text"
            className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
          />
        </label>
      ) : (
        <label className="block max-w-md text-sm font-semibold text-ink">
          {t.watermarkImageLabel}
          <input
            type="file"
            accept="image/png,image/jpeg,.png,.jpg,.jpeg"
            onChange={(e) => void onImageChange(e)}
            data-testid="watermark-image-input"
            className="mt-1 block w-full text-sm font-normal text-ink-soft"
          />
          {imageStamp && (
            <span className="mt-1 block text-xs font-normal text-ink-soft">{imageStamp.name}</span>
          )}
        </label>
      )}

      <div className="flex flex-wrap gap-6">
        <label className="block text-xs font-semibold text-ink-soft">
          {t.opacityLabel}: <span className="tabular-nums text-ink">{Math.round(opacity * 100)}%</span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            data-testid="watermark-opacity"
            className="mt-1.5 block w-44 accent-avion"
          />
        </label>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.angleLabel}</p>
          <div className="flex flex-wrap gap-1.5">
            {([-45, 0, 45] as const).map((deg) => (
              <Button
                key={deg}
                size="sm"
                variant={angle === deg ? "default" : "outline"}
                data-testid={`watermark-angle-${deg}`}
                onClick={() => setAngle(deg)}
              >
                {deg}°
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.positionLabel}</p>
        <div className="flex flex-wrap gap-1.5">
          {WATERMARK_POSITIONS.map((pos) => (
            <Button
              key={pos}
              size="sm"
              variant={position === pos ? "default" : "outline"}
              data-testid={`watermark-pos-${pos}`}
              onClick={() => setPosition(pos)}
            >
              {pos}
            </Button>
          ))}
        </div>
      </div>

      <label className="block max-w-md text-sm font-semibold text-ink">
        {t.pageRangeOptionalLabel}
        <input
          dir="ltr"
          value={pageRange}
          onChange={(e) => setPageRange(e.target.value)}
          data-testid="watermark-pages"
          className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
        />
        <span className="mt-1 block text-xs font-normal text-ink-soft">{t.pageRangeOptionalHint}</span>
      </label>

      {localErr && <p role="alert" className="text-sm font-semibold text-stamp-deep">{localErr}</p>}

      <Button size="lg" data-testid="tool-run" onClick={() => void apply()}>
        {t.applyAction}
      </Button>
    </div>
  );
}

const PAGE_NUMBER_POSITIONS: readonly PageNumberPosition[] = [
  "bottom-center",
  "bottom-left",
  "bottom-right",
  "top-center",
  "top-left",
  "top-right",
];

const PAGE_NUMBER_FORMATS = ["{n}", "{n} / {total}", "Page {n} of {total}"] as const;

const NUMERAL_OPTIONS: ReadonlyArray<{ id: NumeralSystem; sample: string }> = [
  { id: "latin", sample: "1 2 3" },
  { id: "thai", sample: "๑ ๒ ๓" },
  { id: "deva", sample: "१ २ ३" },
  { id: "beng", sample: "১ ২ ৩" },
  { id: "arabext", sample: "۱ ۲ ۳" },
];

function PageNumbersPanel({
  t,
  locale,
  file,
  run,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  run: RunFn;
}) {
  const { count, error } = usePageCount(file.bytes);
  const [position, setPosition] = React.useState<PageNumberPosition>("bottom-center");
  const [format, setFormat] = React.useState<string>("{n} / {total}");
  const [startNumber, setStartNumber] = React.useState(1);
  const [numeralSystem, setNumeralSystem] = React.useState<NumeralSystem>("latin");
  const [pageRange, setPageRange] = React.useState("");
  const [localErr, setLocalErr] = React.useState<string | null>(null);

  if (error) return <p role="alert" className="text-sm font-semibold text-stamp-deep">{errorText(t, error)}</p>;
  if (!count) return <Loader2 className="h-5 w-5 animate-spin text-avion" />;

  const preview = formatPageNumberLabel(0, count, { format, startNumber, numeralSystem });

  const apply = async () => {
    setLocalErr(null);
    let targetIndices: number[];
    try {
      const parsed = parseOptionalPages(pageRange, count);
      targetIndices = parsed ?? Array.from({ length: count }, (_, i) => i);
    } catch {
      setLocalErr(t.errorRange);
      return;
    }

    const align = alignForPosition(position);
    const fontSize = 11;
    const stamps: PageNumberStamp[] = [];
    for (let ordinal = 0; ordinal < targetIndices.length; ordinal++) {
      const label = formatPageNumberLabel(ordinal, count, {
        format,
        startNumber,
        numeralSystem,
      });
      const widthPt = Math.max(90, label.length * fontSize * 0.9 + 24);
      const heightPt = 22;
      const pngBytes = await renderTextToPngBytes({
        text: label,
        widthPt,
        heightPt,
        locale,
        align,
        color: "#14213d",
        scale: 3,
      });
      stamps.push({ pageIndex: targetIndices[ordinal], pngBytes, widthPt, heightPt });
    }

    await run(
      {
        op: "pageNumbers",
        input: file.bytes,
        stamps,
        options: { position, marginPt: 24 },
      },
      [`${baseName(file.name)}-numbered.pdf`]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          {file.name} <span className="font-normal text-ink-soft">· {count}</span>
        </p>
        <span
          className="rounded-[6px] border border-air-deep bg-envelope px-3 py-1 text-sm font-semibold text-ink"
          data-testid="pn-preview"
        >
          {preview}
        </span>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.positionLabel}</p>
        <div className="flex flex-wrap gap-1.5">
          {PAGE_NUMBER_POSITIONS.map((pos) => (
            <Button
              key={pos}
              size="sm"
              variant={position === pos ? "default" : "outline"}
              data-testid={`pn-pos-${pos}`}
              onClick={() => setPosition(pos)}
            >
              {pos}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.numberFormatLabel}</p>
        <div className="flex flex-wrap gap-1.5">
          {PAGE_NUMBER_FORMATS.map((fmt, idx) => (
            <Button
              key={fmt}
              size="sm"
              variant={format === fmt ? "default" : "outline"}
              data-testid={`pn-fmt-${idx}`}
              onClick={() => setFormat(fmt)}
            >
              {fmt}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.numeralSystemLabel}</p>
        <div className="flex flex-wrap gap-1.5">
          {NUMERAL_OPTIONS.map((opt) => (
            <Button
              key={opt.id}
              size="sm"
              variant={numeralSystem === opt.id ? "default" : "outline"}
              data-testid={`pn-num-${opt.id}`}
              onClick={() => setNumeralSystem(opt.id)}
            >
              {opt.sample}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="block w-40 text-sm font-semibold text-ink">
          {t.startNumberLabel}
          <input
            type="number"
            min={1}
            value={startNumber}
            onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
            data-testid="pn-start"
            className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
          />
        </label>

        <label className="block min-w-[14rem] flex-1 text-sm font-semibold text-ink">
          {t.pageRangeOptionalLabel}
          <input
            dir="ltr"
            value={pageRange}
            onChange={(e) => setPageRange(e.target.value)}
            data-testid="pn-pages"
            className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
          />
          <span className="mt-1 block text-xs font-normal text-ink-soft">{t.pageRangeOptionalHint}</span>
        </label>
      </div>

      {localErr && <p role="alert" className="text-sm font-semibold text-stamp-deep">{localErr}</p>}

      <Button size="lg" data-testid="tool-run" onClick={() => void apply()}>
        {t.applyAction}
      </Button>
    </div>
  );
}

function ProtectPanel({
  t,
  locale,
  file,
  run,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  run: RunFn;
}) {
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [allowPrint, setAllowPrint] = React.useState(true);
  const [allowCopy, setAllowCopy] = React.useState(true);
  const [localErr, setLocalErr] = React.useState<string | null>(null);

  const go = () => {
    setLocalErr(null);
    if (!password) {
      setLocalErr(t.passwordRequired);
      return;
    }
    if (password !== confirm) {
      setLocalErr(t.passwordMismatch);
      return;
    }
    void run(
      {
        op: "protect",
        input: file.bytes,
        options: {
          userPassword: password,
          ownerPassword: password,
          allowPrint,
          allowCopy,
          allowModify: false,
        },
      },
      [`${baseName(file.name)}-protected.pdf`]
    );
  };

  return (
    <div className="max-w-md space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name}{" "}
        <span className="font-normal text-ink-soft">
          · {formatBytes(file.bytes.byteLength, locale)}
        </span>
      </p>

      <label className="block text-sm font-semibold text-ink">
        {t.passwordLabel}
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          data-testid="protect-password"
          className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
        />
      </label>

      <label className="block text-sm font-semibold text-ink">
        {t.confirmPasswordLabel}
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          data-testid="protect-confirm"
          className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
        />
      </label>

      <div className="space-y-2 text-sm text-ink">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allowPrint}
            onChange={(e) => setAllowPrint(e.target.checked)}
            className="h-4 w-4 accent-avion"
          />
          <span>{t.allowPrintLabel}</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allowCopy}
            onChange={(e) => setAllowCopy(e.target.checked)}
            className="h-4 w-4 accent-avion"
          />
          <span>{t.allowCopyLabel}</span>
        </label>
      </div>

      {localErr && <p role="alert" className="text-sm font-semibold text-stamp-deep">{localErr}</p>}

      <Button size="lg" data-testid="tool-run" onClick={go}>
        {t.protectAction}
      </Button>
    </div>
  );
}

function UnlockPanel({
  t,
  locale,
  file,
  run,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  run: RunFn;
}) {
  const [password, setPassword] = React.useState("");
  const [localErr, setLocalErr] = React.useState<string | null>(null);

  const go = () => {
    setLocalErr(null);
    if (!password) {
      setLocalErr(t.passwordRequired);
      return;
    }
    void run(
      {
        op: "unlock",
        input: file.bytes,
        password,
      },
      [`${baseName(file.name)}-unlocked.pdf`]
    );
  };

  return (
    <div className="max-w-md space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name}{" "}
        <span className="font-normal text-ink-soft">
          · {formatBytes(file.bytes.byteLength, locale)}
        </span>
      </p>

      <label className="block text-sm font-semibold text-ink">
        {t.passwordLabel}
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          data-testid="unlock-password"
          className="mt-1 block h-11 w-full rounded-[6px] border border-air-deep px-3 font-normal"
        />
      </label>

      {localErr && <p role="alert" className="text-sm font-semibold text-stamp-deep">{localErr}</p>}

      <Button size="lg" data-testid="tool-run" onClick={go}>
        {t.unlockAction}
      </Button>
    </div>
  );
}

const OCR_LANG_OPTIONS: ReadonlyArray<{ id: OcrLang; label: string }> = [
  { id: "eng", label: "English (eng)" },
  { id: "tha", label: "ไทย (tha)" },
  { id: "eng+tha", label: "English + ไทย" },
];

function OcrPanel({
  t,
  locale,
  file,
  onStart,
  onProgress,
  onDone,
  onError,
}: {
  t: T;
  locale: Locale;
  file: ToolFile;
  onStart: () => void;
  onProgress: (done: number, total: number) => void;
  onDone: (res: Result) => void;
  onError: (code: string) => void;
}) {
  const [lang, setLang] = React.useState<OcrLang>(locale === "th" ? "tha" : "eng");

  const go = async () => {
    onStart();
    try {
      const stem = baseName(file.name);
      const out = await ocrPdfClient(file.bytes, stem, { lang, dpi: 150, onProgress });
      const textBytes = new TextEncoder().encode(out.text);
      const files: Result["files"] = [
        { name: `${stem}-ocr.pdf`, bytes: out.pdfBytes, mime: "application/pdf" },
      ];
      if (textBytes.byteLength > 0) {
        files.push({
          name: `${stem}-ocr.txt`,
          bytes: textBytes,
          mime: "text/plain;charset=utf-8",
        });
      }
      onDone({ files });
    } catch (e) {
      onError(/password/i.test(String(e)) ? "PDF_ENCRYPTED" : "PROCESS_FAILED");
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name}{" "}
        <span className="font-normal text-ink-soft">
          · {formatBytes(file.bytes.byteLength, locale)}
        </span>
      </p>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t.ocrLangLabel}</p>
        <div className="flex flex-wrap gap-2">
          {OCR_LANG_OPTIONS.map((opt) => (
            <Button
              key={opt.id}
              size="sm"
              variant={lang === opt.id ? "default" : "outline"}
              data-testid={`ocr-lang-${opt.id}`}
              onClick={() => setLang(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>
      <Button size="lg" data-testid="tool-run" onClick={() => void go()}>
        {t.ocrAction}
      </Button>
    </div>
  );
}

function ExtractOfficePanel({
  kind,
  t,
  locale,
  file,
  onStart,
  onProgress,
  onDone,
  onError,
}: {
  kind: "word" | "excel";
  t: T;
  locale: Locale;
  file: ToolFile;
  onStart: () => void;
  onProgress: (done: number, total: number) => void;
  onDone: (res: Result) => void;
  onError: (code: string) => void;
}) {
  const go = async () => {
    onStart();
    try {
      const stem = baseName(file.name);
      if (kind === "word") {
        const out = await pdfToDocxClient(file.bytes, onProgress);
        onDone({
          files: [{ name: `${stem}.docx`, bytes: out.bytes, mime: DOCX_MIME }],
        });
      } else {
        const out = await pdfToXlsxClient(file.bytes, onProgress);
        onDone({
          files: [{ name: `${stem}.xlsx`, bytes: out.bytes, mime: XLSX_MIME }],
        });
      }
    } catch (e) {
      onError(/password/i.test(String(e)) ? "PDF_ENCRYPTED" : "PROCESS_FAILED");
    }
  };

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm font-semibold text-ink">
        {file.name}{" "}
        <span className="font-normal text-ink-soft">
          · {formatBytes(file.bytes.byteLength, locale)}
        </span>
      </p>
      <p className="rounded-[6px] border border-air-deep bg-air/40 p-3 text-xs text-ink-soft">
        {t.extractFidelityNote}
      </p>
      <Button size="lg" data-testid="tool-run" onClick={() => void go()}>
        {t.convertAction}
      </Button>
    </div>
  );
}
