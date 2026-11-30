"use client";

import * as React from "react";
import type SignaturePad from "signature_pad";
import { PenTool, Type, ImageUp, Undo2, Trash2, Check, Stamp } from "lucide-react";
import type { Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import type { SavedSignature } from "@/lib/pdf/types";
import {
  trimCanvasToPngDataUrl,
} from "@/lib/signature/image-clean";
import {
  cleanSealCanvasToPngDataUrl,
  type SealInkMode,
} from "@/lib/signature/seal-clean";
import {
  generateNameSealPngDataUrl,
  type NameSealStyle,
} from "@/lib/signature/seal-generator";
import {
  deleteSignatureFromDevice,
  listSavedSignatures,
  saveSignatureToDevice,
} from "@/lib/storage/idb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type InkColor = "#111827" | "#1d4ed8";

interface SignatureFontOption {
  id: string;
  label: string;
  cssVar: string;
  fallback: string;
  className: string;
}

const SIGNATURE_FONTS: SignatureFontOption[] = [
  {
    id: "charm",
    label: "Charm (ลายมือไทย)",
    cssVar: "--font-charm",
    fallback: "Charm, cursive",
    className: "font-sig-charm",
  },
  {
    id: "mali",
    label: "Mali (ลายมืออ่านง่าย)",
    cssVar: "--font-mali",
    fallback: "Mali, cursive",
    className: "font-sig-mali",
  },
  {
    id: "dancing",
    label: "Dancing Script",
    cssVar: "--font-dancing",
    fallback: "'Dancing Script', cursive",
    className: "font-sig-dancing",
  },
];

interface SignatureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "signature" | "initials" | "seal";
  locale: Locale;
  onSelect: (sig: { dataUrl: string; width: number; height: number }) => void;
}

export function SignatureModal({
  open,
  onOpenChange,
  kind,
  locale,
  onSelect,
}: SignatureModalProps) {
  const dict = getDictionary(locale);
  const [tab, setTab] = React.useState<"draw" | "type" | "upload" | "generate">(
    kind === "seal" ? "generate" : "draw"
  );
  const [inkColor, setInkColor] = React.useState<InkColor>("#111827");
  const [sealInkMode, setSealInkMode] = React.useState<SealInkMode>("auto");
  const [sealThreshold, setSealThreshold] = React.useState<number>(220);
  const [sealOpacity, setSealOpacity] = React.useState<number>(0.92);
  const [sealName, setSealName] = React.useState<string>(
    locale === "ja" ? "山田" : locale === "ko" ? "김민준" : "张伟"
  );
  const [sealStyle, setSealStyle] = React.useState<NameSealStyle>(
    locale === "zh-Hans" || locale === "zh-Hant"
      ? "cn_square"
      : locale === "ko"
        ? "kr_round"
        : "jp_round"
  );
  const [sealWear, setSealWear] = React.useState(false);
  const [generatedSeal, setGeneratedSeal] = React.useState<{
    dataUrl: string;
    width: number;
    height: number;
  } | null>(null);
  const [typedText, setTypedText] = React.useState("");
  const [selectedFontId, setSelectedFontId] = React.useState("charm");
  const [uploadedSig, setUploadedSig] = React.useState<{
    dataUrl: string;
    width: number;
    height: number;
  } | null>(null);
  const [savedList, setSavedList] = React.useState<SavedSignature[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rawSealCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const padRef = React.useRef<SignaturePad | null>(null);
  const uploadInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    void listSavedSignatures(kind).then((list) => {
      setTab(kind === "seal" ? "generate" : "draw");
      setError(null);
      setSavedList(list);
    });
  }, [open, kind]);

  React.useEffect(() => {
    if (!open || kind !== "seal" || tab !== "generate") return;
    const raf = requestAnimationFrame(() => {
      const res = generateNameSealPngDataUrl({
        name: sealName,
        style: sealStyle,
        subtleWear: sealWear,
      });
      if (!res.empty) {
        setGeneratedSeal({
          dataUrl: res.dataUrl,
          width: res.width,
          height: res.height,
        });
      } else {
        setGeneratedSeal(null);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [open, kind, tab, sealName, sealStyle, sealWear]);

  const reprocessUploadedSeal = React.useCallback(
    (inkMode: SealInkMode, threshold: number, opacity: number) => {
      const c = rawSealCanvasRef.current;
      if (!c) return;
      const cleaned = cleanSealCanvasToPngDataUrl(c, {
        inkMode,
        threshold,
        opacity,
      });
      if (cleaned.empty) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      setError(null);
      setUploadedSig({
        dataUrl: cleaned.dataUrl,
        width: cleaned.width,
        height: cleaned.height,
      });
    },
    [dict.sigModal.emptyWarning]
  );

  // Dynamically load signature_pad only when modal opens on draw tab
  React.useEffect(() => {
    if (!open || tab !== "draw") return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      void import("signature_pad").then(({ default: SignaturePadCtor }) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ratio = 3; // 3x high-DPI backing store
        const cssW = Math.max(280, canvas.clientWidth || 480);
        const cssH = 180;
        canvas.width = Math.round(cssW * ratio);
        canvas.height = Math.round(cssH * ratio);
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        const pad = new SignaturePadCtor(canvas, {
          minWidth: 1.5,
          maxWidth: 3.5,
          penColor: inkColor,
          backgroundColor: "rgba(0,0,0,0)",
        });
        padRef.current = pad;
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (padRef.current) {
        padRef.current.off();
        padRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  React.useEffect(() => {
    if (padRef.current) {
      padRef.current.penColor = inkColor;
    }
  }, [inkColor]);

  const handleUndoDraw = () => {
    const pad = padRef.current;
    if (!pad) return;
    const data = pad.toData();
    if (data.length > 0) {
      data.pop();
      pad.fromData(data);
    }
  };

  const handleClearDraw = () => {
    padRef.current?.clear();
    setError(null);
  };

  const handleUploadImage = (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setError(dict.errors.imageInvalid);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1500;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      if (kind === "seal") {
        rawSealCanvasRef.current = c;
        const cleaned = cleanSealCanvasToPngDataUrl(c, {
          inkMode: sealInkMode,
          threshold: sealThreshold,
          opacity: sealOpacity,
        });
        if (cleaned.empty) {
          setError(dict.sigModal.emptyWarning);
          return;
        }
        setUploadedSig({
          dataUrl: cleaned.dataUrl,
          width: cleaned.width,
          height: cleaned.height,
        });
        return;
      }
      const cleaned = trimCanvasToPngDataUrl(c, {
        removeWhite: true,
        targetScale: c.width < 500 ? 3 : 1,
      });
      if (cleaned.empty) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      setUploadedSig({
        dataUrl: cleaned.dataUrl,
        width: cleaned.width,
        height: cleaned.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(dict.errors.imageInvalid);
    };
    img.src = url;
  };

  const renderTypedToPng = async (): Promise<{
    dataUrl: string;
    width: number;
    height: number;
  } | null> => {
    const text = typedText.trim();
    if (!text) return null;
    if (document.fonts) {
      try {
        await document.fonts.ready;
      } catch {
        // ignore
      }
    }
    const fontOpt =
      SIGNATURE_FONTS.find((f) => f.id === selectedFontId) ??
      SIGNATURE_FONTS[0];
    const resolvedFont =
      getComputedStyle(document.documentElement)
        .getPropertyValue(fontOpt.cssVar)
        .trim() || fontOpt.fallback;

    const scale = 3;
    const fontSize = 54 * scale;
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 420;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `400 ${fontSize}px ${resolvedFont}`;
    ctx.fillStyle = inkColor;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 80);

    const trimmed = trimCanvasToPngDataUrl(canvas, { removeWhite: false });
    if (trimmed.empty) return null;
    return {
      dataUrl: trimmed.dataUrl,
      width: trimmed.width,
      height: trimmed.height,
    };
  };

  const handleConfirm = async () => {
    setError(null);
    let result: { dataUrl: string; width: number; height: number } | null =
      null;

    if (tab === "draw") {
      const pad = padRef.current;
      const canvas = canvasRef.current;
      if (!pad || !canvas || pad.isEmpty()) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      const trimmed = trimCanvasToPngDataUrl(canvas, { removeWhite: false });
      if (trimmed.empty) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      result = {
        dataUrl: trimmed.dataUrl,
        width: trimmed.width,
        height: trimmed.height,
      };
    } else if (tab === "type") {
      result = await renderTypedToPng();
      if (!result) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
    } else if (tab === "generate") {
      const fresh = generateNameSealPngDataUrl({
        name: sealName,
        style: sealStyle,
        subtleWear: sealWear,
      });
      if (fresh.empty) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      result = {
        dataUrl: fresh.dataUrl,
        width: fresh.width,
        height: fresh.height,
      };
    } else {
      if (!uploadedSig) {
        setError(dict.sigModal.emptyWarning);
        return;
      }
      result = uploadedSig;
    }

    await saveSignatureToDevice({
      kind,
      dataUrl: result.dataUrl,
      width: result.width,
      height: result.height,
    });
    onSelect(result);
    onOpenChange(false);
  };

  const handleDeleteSaved = async (id: string) => {
    await deleteSignatureFromDevice(id);
    setSavedList((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={dict.common.close}>
        <DialogHeader>
          <DialogTitle>
            {kind === "seal"
              ? dict.sealModal.title
              : kind === "initials"
                ? dict.sigModal.titleInitials
                : dict.sigModal.titleSignature}
          </DialogTitle>
          <DialogDescription>{dict.common.localOnlyBadge}</DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => {
            setError(null);
            setTab(v as "draw" | "type" | "upload" | "generate");
          }}
        >
          <TabsList>
            {kind === "seal" && (
              <TabsTrigger value="generate" data-testid="seal-tab-generate">
                <Stamp className="h-4 w-4" />
                <span>{dict.sealModal.tabGenerate}</span>
              </TabsTrigger>
            )}
            {kind !== "seal" && (
              <>
                <TabsTrigger value="draw" data-testid="sig-tab-draw">
                  <PenTool className="h-4 w-4" />
                  <span>{dict.sigModal.tabDraw}</span>
                </TabsTrigger>
                <TabsTrigger value="type" data-testid="sig-tab-type">
                  <Type className="h-4 w-4" />
                  <span>{dict.sigModal.tabType}</span>
                </TabsTrigger>
              </>
            )}
            <TabsTrigger value="upload" data-testid="sig-tab-upload">
              <ImageUp className="h-4 w-4" />
              <span>
                {kind === "seal" ? dict.sealModal.tabUpload : dict.sigModal.tabUpload}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* Ink colour selector shared by Draw and Type */}
          {tab !== "upload" && tab !== "generate" && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInkColor("#111827")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                    inkColor === "#111827"
                      ? "border-ink bg-ink text-envelope"
                      : "border-air-deep bg-white text-ink-soft"
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-ink ring-1 ring-white/50" />
                  {dict.sigModal.penBlack}
                </button>
                <button
                  type="button"
                  onClick={() => setInkColor("#1d4ed8")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                    inkColor === "#1d4ed8"
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-air-deep bg-white text-ink-soft"
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-1 ring-white/50" />
                  {dict.sigModal.penBlue}
                </button>
              </div>
              {tab === "draw" && (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleUndoDraw}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    {dict.common.undo}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearDraw}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {dict.common.clear}
                  </Button>
                </div>
              )}
            </div>
          )}

          <TabsContent value="generate">
            <div className="space-y-3">
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                {dict.sealModal.decorativeDisclaimer}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "jp_round", label: "Japan 認印 (Round)" },
                    { id: "cn_square", label: "China 方章 (Square)" },
                    { id: "kr_round", label: "Korea 도장 (Round)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`seal-style-${opt.id}`}
                    onClick={() => setSealStyle(opt.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                      sealStyle === opt.id
                        ? "border-avion bg-ink text-envelope"
                        : "border-air-deep bg-white text-ink-soft"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-soft">
                  {dict.sealModal.nameInputLabel}
                </label>
                <Input
                  value={sealName}
                  onChange={(e) => setSealName(e.target.value)}
                  maxLength={4}
                  data-testid="seal-name-input"
                  placeholder="山田 / 张伟 / 김민준"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-ink-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={sealWear}
                  onChange={(e) => setSealWear(e.target.checked)}
                  className="h-4 w-4 accent-avion"
                />
                <span>Subtle ink stamp texture</span>
              </label>

              {generatedSeal && (
                <div className="flex flex-col items-center rounded-xl border border-air-deep bg-white p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={generatedSeal.dataUrl}
                    alt="Generated personal name seal"
                    data-testid="generated-seal-preview"
                    className="h-28 w-28 object-contain"
                  />
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="draw">
            <p className="mb-2 text-xs text-ink-soft">
              {dict.sigModal.drawHint}
            </p>
            <div className="overflow-hidden rounded-xl border-2 border-dashed border-air-deep bg-envelope/70">
              <canvas
                ref={canvasRef}
                data-testid="sig-draw-canvas"
                className="h-[180px] w-full touch-none cursor-crosshair"
              />
            </div>
          </TabsContent>

          <TabsContent value="type">
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
              {dict.sigModal.typeLabel}
            </label>
            <Input
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={
                kind === "initials"
                  ? dict.sigModal.typePlaceholderInitials
                  : dict.sigModal.typePlaceholderSignature
              }
              data-testid="sig-type-input"
              maxLength={60}
            />
            <p className="mt-3 mb-2 text-xs font-semibold text-ink-soft">
              {dict.sigModal.fontLabel}
            </p>
            <div className="grid gap-2">
              {SIGNATURE_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFontId(f.id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-3 text-start transition-colors cursor-pointer",
                    selectedFontId === f.id
                      ? "border-avion bg-air/40/60 ring-1 ring-avion"
                      : "border-air-deep bg-white hover:border-air-deep"
                  )}
                >
                  <span
                    className={cn("text-3xl leading-snug", f.className)}
                    style={{ color: inkColor }}
                  >
                    {typedText.trim() ||
                      (kind === "initials"
                        ? dict.sigModal.typePlaceholderInitials
                        : dict.sigModal.typePlaceholderSignature)}
                  </span>
                  <span className="text-xs text-ink-soft">{f.label}</span>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="upload">
            <p className="mb-3 text-xs text-ink-soft">
              {kind === "seal" ? dict.sealModal.uploadHint : dict.sigModal.uploadHint}
            </p>
            {kind === "seal" && (
              <div className="mb-3 space-y-2.5 rounded-xl border border-air-deep bg-envelope p-3">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-ink-soft">
                    {dict.sealModal.inkModeLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "auto", label: dict.sealModal.inkAuto },
                        { id: "red", label: dict.sealModal.inkRed },
                        { id: "blue", label: dict.sealModal.inkBlue },
                        { id: "black", label: dict.sealModal.inkBlack },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`seal-ink-${opt.id}`}
                        onClick={() => {
                          setSealInkMode(opt.id);
                          reprocessUploadedSeal(opt.id, sealThreshold, sealOpacity);
                        }}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer",
                          sealInkMode === opt.id
                            ? "border-avion bg-ink text-envelope"
                            : "border-air-deep bg-white text-ink-soft"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs text-ink-soft">
                    <span className="font-semibold">
                      {dict.sealModal.thresholdLabel}: {sealThreshold}
                    </span>
                    <input
                      type="range"
                      min={150}
                      max={245}
                      value={sealThreshold}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setSealThreshold(v);
                        reprocessUploadedSeal(sealInkMode, v, sealOpacity);
                      }}
                      className="mt-1 w-full accent-avion"
                    />
                  </label>
                  <label className="block text-xs text-ink-soft">
                    <span className="font-semibold">
                      {dict.sealModal.opacityLabel}: {Math.round(sealOpacity * 100)}%
                    </span>
                    <input
                      type="range"
                      min={30}
                      max={100}
                      value={Math.round(sealOpacity * 100)}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 100;
                        setSealOpacity(v);
                        reprocessUploadedSeal(sealInkMode, sealThreshold, v);
                      }}
                      className="mt-1 w-full accent-avion"
                    />
                  </label>
                </div>
              </div>
            )}
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              data-testid="sig-upload-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                handleUploadImage(file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => uploadInputRef.current?.click()}
            >
              <ImageUp className="h-4 w-4" />
              {dict.sigModal.uploadButton}
            </Button>

            {uploadedSig && (
              <div className="mt-3 rounded-xl border border-air-deep bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%,#f1f5f9),linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%,#f1f5f9)] bg-[length:16px_16px] bg-[position:0_0,8px_8px] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={uploadedSig.dataUrl}
                  alt="Signature preview"
                  className="mx-auto max-h-28 object-contain"
                />
                <p className="mt-2 text-center text-xs font-medium text-avion">
                  {dict.sigModal.autoCleanNote}
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {error && (
          <p role="alert" className="mt-3 text-xs font-semibold text-red-600">
            {error}
          </p>
        )}

        {savedList.length > 0 && (
          <div className="mt-4 border-t border-air-deep pt-3">
            <p className="mb-2 text-xs font-semibold text-ink-soft">
              {kind === "seal" ? dict.editor.savedSeals : dict.editor.savedSignatures}
            </p>
            <div className="flex flex-wrap gap-2">
              {savedList.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="group relative flex items-center rounded-lg border border-air-deep bg-envelope p-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect({
                        dataUrl: item.dataUrl,
                        width: item.width,
                        height: item.height,
                      });
                      onOpenChange(false);
                    }}
                    className="h-10 px-2 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.dataUrl}
                      alt="Saved signature"
                      className="h-full max-w-[110px] object-contain"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={dict.common.delete}
                    onClick={() => void handleDeleteSaved(item.id)}
                    className="ms-1 rounded p-1 text-ink-soft/70 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {dict.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirm()}
            data-testid="sig-confirm-btn"
          >
            <Check className="h-4 w-4" />
            {kind === "seal" ? dict.sealModal.useSeal : dict.sigModal.useThis}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
