"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  Upload,
  Download,
  PenTool,
  Stamp,
  Square,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { Locale } from "@/config/site";
import { getLocaleMeta } from "@/lib/i18n";
import {
  ATTESTATION_PRESETS,
  buildAttestationLines,
  flattenAttestedPdfClient,
  type AttestationPreset,
  type MaskRect,
} from "@/lib/pdf/attestation";
import { renderPdfPageToCanvas } from "@/lib/pdf/pdfjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SignatureModal = dynamic(
  () => import("./SignatureModal").then((m) => m.SignatureModal),
  { ssr: false }
);

interface AttestationComposerProps {
  locale: Locale;
  initialPreset?: AttestationPreset;
}

export function AttestationComposer({
  locale,
  initialPreset = "india",
}: AttestationComposerProps) {
  const locMeta = getLocaleMeta(locale);
  const [preset, setPreset] = React.useState<AttestationPreset>(initialPreset);
  const meta = ATTESTATION_PRESETS[preset];

  const [fileName, setFileName] = React.useState<string>("");
  const [sourceBytes, setSourceBytes] = React.useState<Uint8Array | null>(null);
  const [sourceMime, setSourceMime] = React.useState<
    "application/pdf" | "image/png" | "image/jpeg" | null
  >(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [designation, setDesignation] = React.useState("");
  const [place, setPlace] = React.useState("");
  const [purpose, setPurpose] = React.useState("");
  const [includeSecondary, setIncludeSecondary] = React.useState(false);

  const [signatureDataUrl, setSignatureDataUrl] = React.useState<string>("");
  const [sealDataUrl, setSealDataUrl] = React.useState<string>("");
  const [modalKind, setModalKind] = React.useState<"signature" | "seal">("signature");
  const [modalOpen, setModalOpen] = React.useState(false);

  // Aadhaar masking tool state (India preset)
  const [maskMode, setMaskMode] = React.useState(false);
  const [maskRects, setMaskRects] = React.useState<MaskRect[]>([]);
  const [dragStart, setDragStart] = React.useState<{ x: number; y: number } | null>(
    null
  );
  const [dragCurrent, setDragCurrent] = React.useState<{ x: number; y: number } | null>(
    null
  );

  const [busy, setBusy] = React.useState(false);
  const [doneMsg, setDoneMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const pdfCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  React.useEffect(() => {
    if (sourceMime === "application/pdf" && sourceBytes && pdfCanvasRef.current) {
      void renderPdfPageToCanvas(sourceBytes, 1, pdfCanvasRef.current, 640);
    }
  }, [sourceBytes, sourceMime]);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setDoneMsg(null);
    setMaskRects([]);
    if (
      file.type !== "application/pdf" &&
      file.type !== "image/png" &&
      file.type !== "image/jpeg"
    ) {
      setError("Please select a PDF, PNG, or JPEG file.");
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    setFileName(file.name);
    setSourceBytes(bytes);
    setSourceMime(file.type as "application/pdf" | "image/png" | "image/jpeg");
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (file.type !== "application/pdf") {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const toRelativePoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    };
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!maskMode || !meta.supportsAadhaarMask) return;
    const pt = toRelativePoint(e);
    if (!pt) return;
    setDragStart(pt);
    setDragCurrent(pt);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const pt = toRelativePoint(e);
    if (pt) setDragCurrent(pt);
  };

  const onStagePointerUp = () => {
    if (!dragStart || !dragCurrent) return;
    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const w = Math.abs(dragCurrent.x - dragStart.x);
    const h = Math.abs(dragCurrent.y - dragStart.y);
    if (w > 0.015 && h > 0.01) {
      setMaskRects((prev) => [
        ...prev,
        { id: `mask_${Date.now()}_${prev.length}`, x, y, w, h },
      ]);
    }
    setDragStart(null);
    setDragCurrent(null);
  };

  const previewLines = React.useMemo(
    () =>
      buildAttestationLines({
        preset,
        name,
        designation,
        place,
        includeSecondaryCalendar: includeSecondary,
      }),
    [preset, name, designation, place, includeSecondary]
  );

  const handleExport = async () => {
    if (!sourceBytes || !sourceMime) return;
    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const outBytes = await flattenAttestedPdfClient({
        preset,
        sourceBytes,
        sourceMime,
        maskRects: meta.supportsAadhaarMask ? maskRects : [],
        signatureDataUrl: signatureDataUrl || undefined,
        sealDataUrl: sealDataUrl || undefined,
        name,
        designation,
        place,
        purpose,
        includeSecondaryCalendar: includeSecondary,
      });
      const copy = new Uint8Array(outBytes.byteLength);
      copy.set(outBytes);
      const blob = new Blob([copy.buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const base = (fileName || "copy").replace(/\.(pdf|png|jpe?g)$/i, "");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}-${preset}-attested.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setDoneMsg("Attested PDF downloaded locally. Zero files were uploaded.");
    } catch {
      setError("Could not generate the attested PDF. Please check your file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      lang={locale}
      dir={locMeta.dir}
      className="min-h-screen bg-envelope text-ink"
    >
      <header className="border-b border-air-deep bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg font-bold text-ink">
              {meta.heading}
            </h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-avion">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>
                100% on-device — your ID or certificate never leaves this browser. No OCR, no upload.
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "india", label: "India Self-Attest" },
                { id: "pakistan", label: "Pakistan CNIC (EN/اردو)" },
                { id: "bangladesh", label: "Bangladesh সত্যায়িত" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`attest-preset-${tab.id}`}
                onClick={() => {
                  setPreset(tab.id);
                  setMaskMode(false);
                }}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                  preset === tab.id
                    ? "border-avion bg-ink text-envelope"
                    : "border-air-deep bg-white text-ink-soft hover:border-avion"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_360px]">
        {/* Document preview stage (strictly LTR so coordinates never mirror) */}
        <section className="rounded-xl border border-air-deep bg-white p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className="sr-only"
            data-testid="attest-file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void handleFile(f);
            }}
          />

          {!sourceBytes ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-air-deep bg-envelope p-8 text-center">
              <Upload className="h-9 w-9 text-avion" />
              <p className="mt-3 text-base font-bold text-ink">
                Choose an ID photo (JPG / PNG) or PDF to attest on-device
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                Files are processed only in your browser memory and never uploaded.
              </p>
              <Button
                type="button"
                size="lg"
                className="mt-4"
                data-testid="attest-choose-file-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                <span>Select image or PDF</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-ink-soft">
                  {fileName}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {meta.supportsAadhaarMask && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant={maskMode ? "default" : "outline"}
                        data-testid="aadhaar-mask-toggle"
                        onClick={() => setMaskMode((m) => !m)}
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>
                          {maskMode ? "Drawing mask box…" : "Mask Aadhaar digits"}
                        </span>
                      </Button>
                      {maskRects.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          data-testid="aadhaar-mask-clear"
                          onClick={() => setMaskRects([])}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Clear masks ({maskRects.length})</span>
                        </Button>
                      )}
                    </>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace file
                  </Button>
                </div>
              </div>

              {meta.supportsAadhaarMask && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Aadhaar masking helper:</strong> Click &ldquo;Mask Aadhaar digits&rdquo; and drag over the first 8 digits so only the last 4 digits remain visible. Masking is your responsibility — we never run OCR or transmit ID numbers.
                  </span>
                </div>
              )}

              <div
                ref={stageRef}
                dir="ltr"
                data-testid="attest-preview-stage"
                onPointerDown={onStagePointerDown}
                onPointerMove={onStagePointerMove}
                onPointerUp={onStagePointerUp}
                className={cn(
                  "relative mx-auto max-w-[640px] select-none overflow-hidden rounded-md border border-air-deep bg-white shadow-xs",
                  maskMode && "cursor-crosshair ring-2 ring-ink"
                )}
              >
                {sourceMime === "application/pdf" ? (
                  <canvas
                    ref={pdfCanvasRef}
                    className="block h-auto w-full"
                  />
                ) : (
                  previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Document preview"
                      draggable={false}
                      className="block h-auto w-full"
                    />
                  )
                )}

                {/* User-drawn blackout mask boxes */}
                {maskRects.map((m) => (
                  <div
                    key={m.id}
                    data-testid="aadhaar-mask-rect"
                    style={{
                      left: `${m.x * 100}%`,
                      top: `${m.y * 100}%`,
                      width: `${m.w * 100}%`,
                      height: `${m.h * 100}%`,
                    }}
                    className="pointer-events-none absolute bg-black"
                  />
                ))}

                {dragStart && dragCurrent && (
                  <div
                    style={{
                      left: `${Math.min(dragStart.x, dragCurrent.x) * 100}%`,
                      top: `${Math.min(dragStart.y, dragCurrent.y) * 100}%`,
                      width: `${Math.abs(dragCurrent.x - dragStart.x) * 100}%`,
                      height: `${Math.abs(dragCurrent.y - dragStart.y) * 100}%`,
                    }}
                    className="pointer-events-none absolute border border-white bg-black/80"
                  />
                )}
              </div>

              {/* Live attestation block summary */}
              <div className="rounded-lg border border-air-deep bg-envelope p-3 text-xs">
                <p className="font-bold text-ink">
                  Attestation block preview (stamped onto bottom of page 1):
                </p>
                <div className="mt-1.5 space-y-0.5 text-ink-soft">
                  {previewLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  {meta.supportsPurposeWatermark && purpose.trim() && (
                    <p className="font-semibold text-avion">
                      Watermark: &ldquo;For {purpose.trim()} only&rdquo;
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Controls panel */}
        <aside className="space-y-4 rounded-xl border border-air-deep bg-white p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">Signature</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="attest-add-sig-btn"
                onClick={() => {
                  setModalKind("signature");
                  setModalOpen(true);
                }}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>{signatureDataUrl ? "Change signature" : "Add signature"}</span>
              </Button>
            </div>
            {signatureDataUrl && (
              <div className="flex h-12 items-center justify-center rounded border border-air-deep bg-envelope p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={signatureDataUrl}
                  alt="Signature"
                  className="max-h-full object-contain"
                />
              </div>
            )}

            {meta.supportsDesignationAndSeal && (
              <div className="flex items-center justify-between gap-2 border-t border-air-deep pt-3">
                <span className="text-xs font-bold text-ink">Seal / Stamp</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setModalKind("seal");
                    setModalOpen(true);
                  }}
                >
                  <Stamp className="h-3.5 w-3.5" />
                  <span>{sealDataUrl ? "Change seal" : "Add seal"}</span>
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-air-deep pt-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-soft">
                Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                data-testid="attest-name-input"
              />
            </div>

            {meta.supportsDesignationAndSeal && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-soft">
                  Designation / Office
                </label>
                <Input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g. Gazetted Officer / Manager"
                  data-testid="attest-designation-input"
                />
              </div>
            )}

            {preset === "india" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-soft">
                    Place / स्थान
                  </label>
                  <Input
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="e.g. Bengaluru / नई दिल्ली"
                    data-testid="attest-place-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-soft">
                    Optional purpose watermark (&ldquo;For [purpose] only&rdquo;)
                  </label>
                  <Input
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g. Bank KYC verification"
                    data-testid="attest-purpose-input"
                  />
                </div>
              </>
            )}

            {meta.secondaryLabel && (
              <label className="flex items-start gap-2 text-xs text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSecondary}
                  onChange={(e) => setIncludeSecondary(e.target.checked)}
                  data-testid="attest-secondary-cal-toggle"
                  className="mt-0.5 h-4 w-4 accent-avion"
                />
                <span>{meta.secondaryLabel}</span>
              </label>
            )}
          </div>

          <div className="border-t border-air-deep pt-3">
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={!sourceBytes || busy}
              data-testid="attest-download-btn"
              onClick={() => void handleExport()}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download Attested PDF</span>
            </Button>

            {doneMsg && (
              <p
                role="status"
                data-testid="attest-done-msg"
                className="mt-2 flex items-start gap-1.5 text-xs font-medium text-avion-deep"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{doneMsg}</span>
              </p>
            )}
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-stamp-deep">
                {error}
              </p>
            )}
          </div>
        </aside>
      </main>

      <SignatureModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        kind={modalKind}
        locale={locale}
        onSelect={(asset) => {
          if (modalKind === "seal") setSealDataUrl(asset.dataUrl);
          else setSignatureDataUrl(asset.dataUrl);
        }}
      />
    </div>
  );
}
