"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  PenTool,
  Type,
  Calendar,
  User,
  CheckSquare,
  FileSignature,
  Stamp,
  MapPin,
  Fingerprint,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  Layers,
  Download,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  Loader2,
  CheckCircle2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/config/site";
import { getDictionary, getLocaleMeta, tMessage } from "@/lib/i18n";
import type {
  DateFormat,
  FieldKind,
  GhostBox,
  NumeralSystem,
  PdfField,
} from "@/lib/pdf/types";
import {
  computeSnap,
  sigBoxSize,
  type SnapGuide,
} from "@/lib/pdf/coords";
import { formatFieldDate, isApproximateCalendar } from "@/lib/pdf/dates";
import { buildCrossPageSealFieldsClient } from "@/lib/pdf/cross-page-seal";
import {
  ApprovalBoxGroupTool,
  type ApprovalBoxRecipientBinding,
} from "@/components/pdf/ApprovalBoxGroupTool";
import {
  destroyPdfDocument,
  getPdfDocument,
  renderPdfPageToCanvas,
  scanPageGhostBoxes,
} from "@/lib/pdf/pdfjs";
import { listSavedSignatures } from "@/lib/storage/idb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SignatureModal = dynamic(
  () => import("./SignatureModal").then((m) => m.SignatureModal),
  { ssr: false }
);

interface PlacementEditorProps {
  locale: Locale;
  pdfName: string;
  pdfBytes: Uint8Array;
  onChangePdf?: () => void;
  /** Optional external field state for multi-recipient request builder (Phase 2) */
  externalFields?: PdfField[];
  onFieldsChange?: (fields: PdfField[]) => void;
  activeRecipient?: {
    id: string;
    label: string;
    color: string;
  };
  /** Optional full recipient list for Japan 決裁欄 sequential box binding */
  allRecipients?: ApprovalBoxRecipientBinding[];
  /** Hide self-sign download CTA when embedded inside multi-recipient composer */
  hideDownload?: boolean;
}

interface SigAsset {
  dataUrl: string;
  width: number;
  height: number;
}

const MAX_HISTORY = 50;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const PLACE_LABELS: Record<Locale, string> = {
  en: "Place",
  th: "สถานที่",
  hi: "स्थान (Place)",
  bn: "স্থান (Place)",
  ur: "مقام (Place)",
  "zh-Hans": "地点",
  "zh-Hant": "地點",
  ja: "場所",
  ko: "장소",
};

const THUMB_LABELS: Record<Locale, string> = {
  en: "Thumb Box",
  th: "ช่องพิมพ์นิ้วมือ",
  hi: "अंगूठे का निशान",
  bn: "বৃদ্ধাঙ্গুলির ছাপ",
  ur: "انگوٹھے کا نشان",
  "zh-Hans": "手印框（打印用）",
  "zh-Hant": "手印框（列印用）",
  ja: "拇印枠（印刷用）",
  ko: "지장 칸 (인쇄용)",
};

const DATE_FORMAT_OPTIONS: Array<{ id: DateFormat; label: string }> = [
  { id: "dmy_slash", label: "DD/MM/YYYY (India / Intl)" },
  { id: "dmy_dash", label: "DD-MM-YYYY (PK / BD)" },
  { id: "th", label: "พ.ศ. (Thai Buddhist)" },
  { id: "iso", label: "ISO YYYY-MM-DD" },
  { id: "ymd_cjk", label: "YYYY年M月D日 (CN / TW)" },
  { id: "jp_reiwa", label: "令和 (Japanese Reiwa)" },
  { id: "roc", label: "民國 (ROC Minguo)" },
  { id: "kr_dot", label: "YYYY. M. D. (Korea)" },
  { id: "indian_saka", label: "Indian National (Saka)" },
  { id: "hijri_umalqura", label: "Hijri Umm al-Qura (approx.)" },
  { id: "hijri_civil", label: "Hijri Civil (approx.)" },
  { id: "bangla", label: "Bangla / Bangabda (BD)" },
  { id: "cn_lunar", label: "Chinese Lunar" },
  { id: "kr_dangi", label: "Korean Dangi" },
];

function defaultBoxSize(
  kind: FieldKind,
  pageAspect: number,
  sig?: SigAsset | null
): { w: number; h: number } {
  if (kind === "signature") {
    return sigBoxSize(sig?.width, sig?.height, pageAspect, 0.24);
  }
  if (kind === "initials") {
    return sigBoxSize(sig?.width, sig?.height, pageAspect, 0.11);
  }
  if (kind === "seal") {
    return sigBoxSize(sig?.width ?? 1, sig?.height ?? 1, pageAspect, 0.12);
  }
  if (kind === "thumb") {
    const w = 0.13;
    return { w, h: Math.max(0.08, w * 1.15 * pageAspect) };
  }
  if (kind === "date") {
    return { w: 0.2, h: Math.max(0.032, 0.2 * 0.22 * pageAspect) };
  }
  if (kind === "place") {
    return { w: 0.2, h: Math.max(0.032, 0.2 * 0.22 * pageAspect) };
  }
  if (kind === "name") {
    return { w: 0.26, h: Math.max(0.036, 0.26 * 0.2 * pageAspect) };
  }
  if (kind === "checkbox") {
    const w = 0.04;
    return { w, h: Math.max(0.025, w * pageAspect) };
  }
  return { w: 0.28, h: Math.max(0.04, 0.28 * 0.2 * pageAspect) };
}

export function PlacementEditor({
  locale,
  pdfName,
  pdfBytes,
  onChangePdf,
  externalFields,
  onFieldsChange,
  activeRecipient,
  allRecipients,
  hideDownload = false,
}: PlacementEditorProps) {
  const dict = getDictionary(locale);

  const [internalFields, setInternalFields] = React.useState<PdfField[]>([]);
  const fields = externalFields ?? internalFields;
  const setFields = React.useCallback(
    (updater: PdfField[] | ((prev: PdfField[]) => PdfField[])) => {
      if (onFieldsChange) {
        const next =
          typeof updater === "function" ? updater(fields) : updater;
        onFieldsChange(next);
      } else {
        setInternalFields(updater);
      }
    },
    [fields, onFieldsChange]
  );

  // Undo / Redo stacks
  const [past, setPast] = React.useState<PdfField[][]>([]);
  const [future, setFuture] = React.useState<PdfField[][]>([]);

  const commitFields = React.useCallback(
    (next: PdfField[]) => {
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), fields]);
      setFuture([]);
      setFields(next);
    },
    [fields, setFields]
  );

  const handleUndo = React.useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [fields, ...f.slice(0, MAX_HISTORY - 1)]);
      setFields(previous);
      return p.slice(0, -1);
    });
  }, [fields, setFields]);

  const handleRedo = React.useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), fields]);
      setFields(next);
      return f.slice(1);
    });
  }, [fields, setFields]);

  // Keyboard shortcuts for Undo/Redo and Delete
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedId
      ) {
        e.preventDefault();
        commitFields(fields.filter((f) => f.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commitFields, fields, handleRedo, handleUndo, selectedId]);

  // PDF state
  const [pageCount, setPageCount] = React.useState(1);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageAspect, setPageAspect] = React.useState(0.707);
  const [zoom, setZoom] = React.useState(1);
  const [rendering, setRendering] = React.useState(true);
  const [renderError, setRenderError] = React.useState<string | null>(null);
  const [ghostsByPage, setGhostsByPage] = React.useState<
    Record<number, GhostBox[]>
  >({});

  // Active tool & saved signatures
  const [activeKind, setActiveKind] = React.useState<FieldKind>("signature");
  const [signatureAsset, setSignatureAsset] = React.useState<SigAsset | null>(
    null
  );
  const [initialsAsset, setInitialsAsset] = React.useState<SigAsset | null>(
    null
  );
  const [sealAsset, setSealAsset] = React.useState<SigAsset | null>(null);
  const [sigModalOpen, setSigModalOpen] = React.useState(false);
  const [sigModalKind, setSigModalKind] = React.useState<
    "signature" | "initials" | "seal"
  >("signature");
  const [pendingPlacement, setPendingPlacement] = React.useState<{
    x: number;
    y: number;
    page: number;
    kind: "signature" | "initials" | "seal";
    w?: number;
  } | null>(null);

  // Mobile bottom sheet & download state
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [downloadMsg, setDownloadMsg] = React.useState<string | null>(null);
  const [downloadErr, setDownloadErr] = React.useState<string | null>(null);
  const [snapGuides, setSnapGuides] = React.useState<SnapGuide[]>([]);
  const [crossSealPreview, setCrossSealPreview] = React.useState<PdfField[]>([]);

  const handleApplyCrossPageSeal = async (mode: "cross_page" | "split_two") => {
    if (!sealAsset) {
      setSigModalKind("seal");
      setSigModalOpen(true);
      return;
    }
    if (pageCount < 2) return;
    const slices = await buildCrossPageSealFieldsClient({
      sealDataUrl: sealAsset.dataUrl,
      pageCount,
      pageAspect,
      mode,
      startPage: mode === "split_two" ? Math.min(currentPage, pageCount - 1) : 1,
    });
    commitFields([...fields, ...slices]);
    setCrossSealPreview(slices);
  };

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const sheetRef = React.useRef<HTMLDivElement>(null);

  // Load previously saved signatures from IndexedDB
  React.useEffect(() => {
    void listSavedSignatures("signature").then((list) => {
      if (list[0]) {
        setSignatureAsset({
          dataUrl: list[0].dataUrl,
          width: list[0].width,
          height: list[0].height,
        });
      }
    });
    void listSavedSignatures("initials").then((list) => {
      if (list[0]) {
        setInitialsAsset({
          dataUrl: list[0].dataUrl,
          width: list[0].width,
          height: list[0].height,
        });
      }
    });
    void listSavedSignatures("seal").then((list) => {
      if (list[0]) {
        setSealAsset({
          dataUrl: list[0].dataUrl,
          width: list[0].width,
          height: list[0].height,
        });
      }
    });
  }, []);

  // Cleanup PDF document on unmount / bytes swap
  React.useEffect(() => {
    return () => {
      destroyPdfDocument(pdfBytes);
    };
  }, [pdfBytes]);

  // Render active page
  React.useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const targetWidth = Math.max(
      320,
      Math.min(1100, Math.round((stageRef.current?.clientWidth || 720) * zoom))
    );

    renderPdfPageToCanvas(pdfBytes, currentPage, canvas, targetWidth)
      .then((info) => {
        if (cancelled || info.cancelled) return;
        setPageCount(info.pageCount);
        setPageAspect(info.aspectRatio);
        setRenderError(null);
        setRendering(false);
      })
      .catch(() => {
        if (cancelled) return;
        setRenderError(dict.errors.renderFailed);
        setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfBytes, currentPage, zoom, dict.errors.renderFailed]);

  // Background scan for ghost signature boxes on current page (and adjacent)
  React.useEffect(() => {
    if (ghostsByPage[currentPage]) return;
    let alive = true;
    void scanPageGhostBoxes(pdfBytes, currentPage).then((boxes) => {
      if (!alive) return;
      setGhostsByPage((prev) => ({ ...prev, [currentPage]: boxes }));
    });
    return () => {
      alive = false;
    };
  }, [pdfBytes, currentPage, ghostsByPage]);

  // Two-finger pinch zoom on touch devices
  const pointersRef = React.useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchRef = React.useRef<{ startDist: number; startZoom: number }>({
    startDist: 0,
    startZoom: 1,
  });

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchRef.current = {
        startDist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        startZoom: zoom,
      };
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current.startDist > 12) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const next = Math.max(
        0.5,
        Math.min(2.5, pinchRef.current.startZoom * (dist / pinchRef.current.startDist))
      );
      setZoom(Math.round(next * 20) / 20);
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current.startDist = 0;
  };

  const createFieldAt = React.useCallback(
    (
      kind: FieldKind,
      centerX: number,
      centerY: number,
      page: number,
      overrideAsset?: SigAsset,
      preferredWidth?: number
    ) => {
      const asset =
        kind === "signature"
          ? overrideAsset ?? signatureAsset
          : kind === "initials"
            ? overrideAsset ?? initialsAsset
            : kind === "seal"
              ? overrideAsset ?? sealAsset
              : null;

      // In self-sign mode (no recipient), prompt to create signature/initials/seal first if missing
      if (
        !activeRecipient &&
        (kind === "signature" || kind === "initials" || kind === "seal") &&
        !asset
      ) {
        setPendingPlacement({
          x: centerX,
          y: centerY,
          page,
          kind,
          w: preferredWidth,
        });
        setSigModalKind(kind);
        setSigModalOpen(true);
        return;
      }

      const sz =
        (kind === "signature" || kind === "initials" || kind === "seal") &&
        preferredWidth
          ? sigBoxSize(asset?.width, asset?.height, pageAspect, preferredWidth)
          : defaultBoxSize(kind, pageAspect, asset);

      const x = Math.max(0, Math.min(1 - sz.w, centerX - sz.w / 2));
      const y = Math.max(0, Math.min(1 - sz.h, centerY - sz.h / 2));
      const locMeta = getLocaleMeta(locale);
      const defaultDateFmt: DateFormat =
        locale === "th" ? "th" : (locMeta.defaultDateFormat as DateFormat) || "iso";
      const defaultNumSys: NumeralSystem =
        (locMeta.defaultNumeralSystem as NumeralSystem) || "latin";

      const field: PdfField = {
        id: makeId("fld"),
        kind,
        page,
        x,
        y,
        w: sz.w,
        h: sz.h,
        required: kind === "thumb" ? false : true,
        recipientId: activeRecipient?.id,
        recipientLabel: activeRecipient?.label,
        recipientColor: activeRecipient?.color,
        dateFormat: kind === "date" ? defaultDateFmt : undefined,
        numeralSystem: kind === "date" ? defaultNumSys : undefined,
        opacity: kind === "seal" ? 0.9 : undefined,
        label: kind === "thumb" ? THUMB_LABELS[locale] ?? "Thumb Impression" : undefined,
        value:
          kind === "date"
            ? formatFieldDate(defaultDateFmt, new Date(), { numerals: defaultNumSys })
            : kind === "checkbox"
              ? "true"
              : kind === "name" || kind === "text" || kind === "place"
                ? ""
                : undefined,
        imageDataUrl: asset?.dataUrl,
        imageWidth: asset?.width,
        imageHeight: asset?.height,
      };

      commitFields([...fields, field]);
      setSelectedId(field.id);
    },
    [
      activeRecipient,
      commitFields,
      fields,
      initialsAsset,
      locale,
      pageAspect,
      sealAsset,
      signatureAsset,
    ]
  );

  const handleSheetClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.size > 1) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-field-box]") || target.closest("[data-ghost-box]")) {
      return;
    }
    const sheet = sheetRef.current;
    if (!sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
    createFieldAt(activeKind, fx, fy, currentPage);
  };

  const handleAcceptGhost = (ghost: GhostBox) => {
    const targetKind: FieldKind =
      ghost.kind === "name"
        ? "name"
        : ghost.kind === "date"
          ? "date"
          : ghost.kind === "seal"
            ? "seal"
            : ghost.kind === "place"
              ? "place"
              : "signature";
    createFieldAt(
      targetKind,
      ghost.x + ghost.w / 2,
      ghost.y + ghost.h / 2,
      ghost.page,
      undefined,
      ghost.w
    );
    setGhostsByPage((prev) => ({
      ...prev,
      [ghost.page]: (prev[ghost.page] || []).filter((g) => g.id !== ghost.id),
    }));
  };

  const handleSignatureCreated = (asset: SigAsset) => {
    setMobileSheetOpen(false);
    if (sigModalKind === "signature") {
      setSignatureAsset(asset);
    } else if (sigModalKind === "initials") {
      setInitialsAsset(asset);
    } else {
      setSealAsset(asset);
    }
    if (pendingPlacement) {
      const p = pendingPlacement;
      setPendingPlacement(null);
      createFieldAt(p.kind, p.x, p.y, p.page, asset, p.w);
    } else if (selectedId) {
      const target = fields.find((f) => f.id === selectedId);
      if (target && target.kind === sigModalKind) {
        const fitted = sigBoxSize(asset.width, asset.height, pageAspect, target.w);
        commitFields(
          fields.map((f) =>
            f.id === selectedId
              ? {
                  ...f,
                  imageDataUrl: asset.dataUrl,
                  imageWidth: asset.width,
                  imageHeight: asset.height,
                  w: fitted.w,
                  h: fitted.h,
                }
              : f
          )
        );
      }
    }
  };

  // Dragging & resizing boxes
  const startDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    field: PdfField
  ) => {
    if ((e.target as HTMLElement).closest("[data-resize-handle]")) return;
    if ((e.target as HTMLElement).closest("[data-box-toolbar]")) return;
    e.stopPropagation();
    setSelectedId(field.id);

    const sheet = sheetRef.current;
    if (!sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = field.x;
    const origY = field.y;
    const snapshotBefore = fields;
    let moved = false;
    let latestX = origX;
    let latestY = origY;

    const siblings = fields.filter(
      (f) => f.page === field.page && f.id !== field.id
    );

    const onMove = (ev: PointerEvent) => {
      if (
        Math.abs(ev.clientX - startClientX) > 3 ||
        Math.abs(ev.clientY - startClientY) > 3
      ) {
        moved = true;
      }
      if (!moved) return;
      const rawX = Math.max(
        0,
        Math.min(1 - field.w, origX + (ev.clientX - startClientX) / rect.width)
      );
      const rawY = Math.max(
        0,
        Math.min(
          1 - field.h,
          origY + (ev.clientY - startClientY) / rect.height
        )
      );
      const snapped = computeSnap(
        { x: rawX, y: rawY, w: field.w, h: field.h },
        siblings
      );
      latestX = snapped.x;
      latestY = snapped.y;
      setSnapGuides(snapped.guides);
      setFields((prev) =>
        prev.map((f) =>
          f.id === field.id ? { ...f, x: latestX, y: latestY } : f
        )
      );
    };

    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setSnapGuides([]);
      if (moved) {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snapshotBefore]);
        setFuture([]);
      }
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const startResize = (
    e: React.PointerEvent<HTMLButtonElement>,
    field: PdfField
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const sheet = sheetRef.current;
    if (!sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startW = field.w;
    const startH = field.h;
    const keepAspect =
      field.kind === "signature" ||
      field.kind === "initials" ||
      field.kind === "seal" ||
      field.kind === "checkbox";
    const snapshotBefore = fields;

    const onMove = (ev: PointerEvent) => {
      const dw = (ev.clientX - startClientX) / rect.width;
      const dh = (ev.clientY - startClientY) / rect.height;
      let nextW = Math.max(0.03, Math.min(1 - field.x, startW + dw));
      let nextH = Math.max(0.02, Math.min(1 - field.y, startH + dh));

      if (keepAspect) {
        if (field.kind === "checkbox") {
          nextW = Math.max(0.025, Math.min(0.15, nextW));
          nextH = Math.min(1 - field.y, nextW * pageAspect);
        } else {
          const sz = sigBoxSize(
            field.imageWidth,
            field.imageHeight,
            pageAspect,
            nextW
          );
          nextW = Math.min(1 - field.x, sz.w);
          nextH = Math.min(1 - field.y, sz.h);
        }
      }

      setFields((prev) =>
        prev.map((f) =>
          f.id === field.id ? { ...f, w: nextW, h: nextH } : f
        )
      );
    };

    const onUp = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snapshotBefore]);
      setFuture([]);
    };

    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
  };

  // Selected field actions
  const selectedField = fields.find((f) => f.id === selectedId) ?? null;

  const deleteSelected = (id: string) => {
    commitFields(fields.filter((f) => f.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const duplicateSelected = (field: PdfField) => {
    const copy: PdfField = {
      ...field,
      id: makeId("fld"),
      x: Math.min(1 - field.w, field.x + 0.03),
      y: Math.min(1 - field.h, field.y + 0.03),
    };
    commitFields([...fields, copy]);
    setSelectedId(copy.id);
  };

  const applyToAllPages = (field: PdfField) => {
    const additions: PdfField[] = [];
    for (let p = 1; p <= pageCount; p++) {
      if (p === field.page) continue;
      const exists = fields.some(
        (f) =>
          f.page === p &&
          f.kind === field.kind &&
          Math.abs(f.x - field.x) < 0.01 &&
          Math.abs(f.y - field.y) < 0.01
      );
      if (!exists) {
        additions.push({ ...field, id: makeId("fld"), page: p });
      }
    }
    if (additions.length > 0) {
      commitFields([...fields, ...additions]);
    }
  };

  const updateSelectedField = (patch: Partial<PdfField>) => {
    if (!selectedId) return;
    commitFields(
      fields.map((f) => (f.id === selectedId ? { ...f, ...patch } : f))
    );
  };

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadErr(null);
    setDownloadMsg(null);
    try {
      const { flattenPdfClient } = await import("@/lib/pdf/flatten");
      const signedBytes = await flattenPdfClient(pdfBytes, fields);
      const copy = new Uint8Array(signedBytes.byteLength);
      copy.set(signedBytes);
      const blob = new Blob([copy.buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const baseName = pdfName.replace(/\.pdf$/i, "") || "document";
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}-signed.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setDownloadMsg(dict.editor.downloadSuccess);
    } catch {
      setDownloadErr(dict.errors.flattenFailed);
    } finally {
      setDownloading(false);
    }
  };

  const paletteItems: Array<{
    kind: FieldKind;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      kind: "signature",
      label: dict.editor.fieldSignature,
      icon: <FileSignature className="h-4 w-4" />,
    },
    {
      kind: "initials",
      label: dict.editor.fieldInitials,
      icon: <PenTool className="h-4 w-4" />,
    },
    {
      kind: "seal",
      label: dict.editor.fieldSeal,
      icon: <Stamp className="h-4 w-4" />,
    },
    {
      kind: "name",
      label: dict.editor.fieldName,
      icon: <User className="h-4 w-4" />,
    },
    {
      kind: "date",
      label: dict.editor.fieldDate,
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      kind: "place",
      label: PLACE_LABELS[locale] ?? "Place",
      icon: <MapPin className="h-4 w-4" />,
    },
    {
      kind: "text",
      label: dict.editor.fieldText,
      icon: <Type className="h-4 w-4" />,
    },
    {
      kind: "checkbox",
      label: dict.editor.fieldCheckbox,
      icon: <CheckSquare className="h-4 w-4" />,
    },
    {
      kind: "thumb",
      label: THUMB_LABELS[locale] ?? "Thumb Box",
      icon: <Fingerprint className="h-4 w-4" />,
    },
  ];

  const pageFields = fields.filter((f) => f.page === currentPage);
  const pageGhosts = ghostsByPage[currentPage] || [];

  const renderPanelContent = () => (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">
          {dict.editor.fieldsHeading}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {paletteItems.map((item) => (
            <button
              key={item.kind}
              type="button"
              data-testid={`tool-${item.kind}`}
              onClick={() => {
                setActiveKind(item.kind);
                setMobileSheetOpen(false);
              }}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-start text-sm font-semibold transition-all cursor-pointer",
                activeKind === item.kind
                  ? "border-avion bg-air/40 text-ink ring-1 ring-avion"
                  : "border-air-deep bg-white text-ink-soft hover:border-air-deep hover:bg-envelope"
              )}
            >
              <span
                className={cn(
                  activeKind === item.kind ? "text-avion" : "text-ink-soft"
                )}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          {dict.editor.tapToPlaceHint}
        </p>
      </div>

      {/* Signature / Initials quick creator (self-sign mode) */}
      {!activeRecipient && (
        <div className="rounded-xl border border-air-deep bg-envelope p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink-soft">
              {dict.editor.fieldSignature}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="open-signature-modal-btn"
              onClick={() => {
                setSigModalKind("signature");
                setSigModalOpen(true);
              }}
            >
              {signatureAsset
                ? dict.editor.editSignature
                : dict.editor.createSignature}
            </Button>
          </div>
          {signatureAsset && (
            <div className="mt-2 flex h-14 items-center justify-center rounded-lg border border-air-deep bg-white p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={signatureAsset.dataUrl}
                alt={dict.editor.fieldSignature}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-air-deep pt-2.5">
            <span className="text-xs font-bold text-ink-soft">
              {dict.editor.fieldInitials}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSigModalKind("initials");
                setSigModalOpen(true);
              }}
            >
              {initialsAsset
                ? dict.editor.editSignature
                : dict.editor.createInitials}
            </Button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-air-deep pt-2.5">
            <span className="text-xs font-bold text-ink-soft">
              {dict.editor.fieldSeal}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="open-seal-modal-btn"
              onClick={() => {
                setSigModalKind("seal");
                setSigModalOpen(true);
              }}
            >
              {sealAsset ? dict.editor.editSeal : dict.editor.createSeal}
            </Button>
          </div>

          {pageCount > 1 && (
            <div className="mt-3 space-y-2 border-t border-air-deep pt-2.5">
              <p className="text-[11px] font-bold text-ink-soft">
                Cross-page seal (骑缝章 / 割印 / 간인)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="apply-cross-page-seal-btn"
                  onClick={() => void handleApplyCrossPageSeal("cross_page")}
                >
                  骑缝章 / 간인 ({pageCount}p)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="apply-wariin-seal-btn"
                  onClick={() => void handleApplyCrossPageSeal("split_two")}
                >
                  割印 (2p split)
                </Button>
              </div>
              {crossSealPreview.length > 0 && (
                <div
                  data-testid="cross-seal-edge-preview"
                  className="rounded-lg border border-air-deep bg-white p-2"
                >
                  <p className="mb-1 text-[10px] font-semibold text-ink-soft">
                    Right-edge alignment preview ({crossSealPreview.length} slices):
                  </p>
                  <div className="flex items-center justify-center gap-0.5 overflow-x-auto py-1">
                    {crossSealPreview.map((sl) => (
                      <div
                        key={sl.id}
                        className="flex flex-col items-center border-e border-air-deep pe-0.5 last:border-e-0"
                      >
                        {sl.imageDataUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={sl.imageDataUrl}
                            alt={`Page ${sl.page} slice`}
                            className="h-10 w-auto object-contain"
                          />
                        )}
                        <span className="text-[9px] text-ink-soft">p{sl.page}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Japan 決裁欄 / 稟議 approval stamp box group */}
      <ApprovalBoxGroupTool
        currentPage={currentPage}
        pageAspect={pageAspect}
        recipients={allRecipients}
        onInsertFields={(boxes) => {
          commitFields([...fields, ...boxes]);
          if (boxes[0]) setSelectedId(boxes[0].id);
        }}
      />

      {/* Selected field properties */}
      {selectedField && (
        <div className="rounded-xl border border-air-deep bg-air/40/40 p-3">
          <p className="mb-2 text-xs font-bold text-ink">
            {paletteItems.find((i) => i.kind === selectedField.kind)?.label}
          </p>

          {(selectedField.kind === "name" ||
            selectedField.kind === "text" ||
            selectedField.kind === "place") && (
            <Input
              value={selectedField.value ?? ""}
              onChange={(e) => updateSelectedField({ value: e.target.value })}
              placeholder={
                selectedField.kind === "name"
                  ? dict.editor.namePlaceholder
                  : selectedField.kind === "place"
                    ? PLACE_LABELS[locale] ?? "Place"
                    : dict.editor.textPlaceholder
              }
              data-testid="selected-field-text-input"
              maxLength={200}
            />
          )}

          {selectedField.kind === "seal" && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink-soft">
                {dict.editor.opacityLabel}:{" "}
                {Math.round((selectedField.opacity ?? 0.9) * 100)}%
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={Math.round((selectedField.opacity ?? 0.9) * 100)}
                  onChange={(e) =>
                    updateSelectedField({
                      opacity: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-1 w-full accent-avion"
                />
              </label>
            </div>
          )}

          {selectedField.kind === "thumb" && (
            <div className="space-y-1.5">
              <Input
                value={selectedField.label ?? THUMB_LABELS[locale] ?? "Thumb Impression"}
                onChange={(e) => updateSelectedField({ label: e.target.value })}
                data-testid="selected-thumb-label-input"
                maxLength={120}
              />
              <p className="text-[11px] text-ink-soft">
                Print-only empty box — no biometric data is captured or stored.
              </p>
            </div>
          )}

          {selectedField.kind === "date" && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink-soft">
                {dict.editor.dateFormatLabel}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(["th", "iso"] as DateFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    data-testid={`date-fmt-${fmt}`}
                    onClick={() =>
                      updateSelectedField({
                        dateFormat: fmt,
                        value: formatFieldDate(
                          fmt,
                          new Date(),
                          { numerals: selectedField.numeralSystem }
                        ),
                      })
                    }
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer",
                      (selectedField.dateFormat ?? "th") === fmt
                        ? "border-avion bg-ink text-white"
                        : "border-air-deep bg-white text-ink-soft"
                    )}
                  >
                    {fmt === "th" ? "พ.ศ." : "ISO"}
                  </button>
                ))}
              </div>
              <select
                aria-label={dict.editor.dateFormatLabel}
                data-testid="date-format-select"
                value={selectedField.dateFormat ?? "th"}
                onChange={(e) => {
                  const fmt = e.target.value as DateFormat;
                  updateSelectedField({
                    dateFormat: fmt,
                    value: formatFieldDate(
                      fmt,
                      new Date(),
                      { numerals: selectedField.numeralSystem }
                    ),
                  });
                }}
                className="w-full rounded-lg border border-air-deep bg-white px-2.5 py-1.5 text-xs font-medium text-ink"
              >
                {DATE_FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: "latin", label: "0-9" },
                    { id: "deva", label: "०-९" },
                    { id: "beng", label: "০-৯" },
                    { id: "arabext", label: "۰-۹" },
                  ] as const
                ).map((num) => (
                  <button
                    key={num.id}
                    type="button"
                    data-testid={`numeral-${num.id}`}
                    onClick={() =>
                      updateSelectedField({
                        numeralSystem: num.id,
                        value: formatFieldDate(
                          selectedField.dateFormat ?? "th",
                          new Date(),
                          { numerals: num.id }
                        ),
                      })
                    }
                    className={cn(
                      "rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer",
                      (selectedField.numeralSystem ?? "latin") === num.id
                        ? "border-avion bg-ink text-white"
                        : "border-air-deep bg-white text-ink-soft"
                    )}
                  >
                    {num.label}
                  </button>
                ))}
              </div>
              {isApproximateCalendar(selectedField.dateFormat ?? "th") && (
                <p className="text-[11px] text-ink-soft">
                  Approximate Hijri date — local moon-sighting may differ by ±1 day.
                </p>
              )}
              <Input
                value={selectedField.value ?? ""}
                onChange={(e) => updateSelectedField({ value: e.target.value })}
                maxLength={60}
              />
            </div>
          )}

          {selectedField.kind === "checkbox" && (
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={selectedField.value !== "false"}
                onChange={(e) =>
                  updateSelectedField({
                    value: e.target.checked ? "true" : "false",
                  })
                }
                className="h-4 w-4 accent-avion"
              />
              <span>{dict.editor.checkboxChecked}</span>
            </label>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => duplicateSelected(selectedField)}
            >
              <Copy className="h-3.5 w-3.5" />
              {dict.common.duplicate}
            </Button>
            {pageCount > 1 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyToAllPages(selectedField)}
              >
                <Layers className="h-3.5 w-3.5" />
                {dict.editor.applyAllPages}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => deleteSelected(selectedField.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {dict.common.delete}
            </Button>
          </div>
        </div>
      )}

      {!hideDownload && (
        <div className="mt-auto border-t border-air-deep pt-3">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={downloading}
            onClick={() => void handleDownload()}
            data-testid="download-signed-pdf-btn"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>
              {downloading
                ? dict.editor.downloading
                : dict.editor.downloadSigned}
            </span>
          </Button>
          {downloadMsg && (
            <p
              role="status"
              data-testid="download-success-msg"
              className="mt-2 flex items-start gap-1.5 text-xs font-medium text-avion-deep"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{downloadMsg}</span>
            </p>
          )}
          {downloadErr && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600">
              {downloadErr}
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-0px)] flex-col bg-air/45">
      {/* Top toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-air-deep bg-white px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-white">
            <FileSignature className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink max-w-[160px] sm:max-w-[260px]">
              {pdfName}
            </p>
            {!activeRecipient && (
              <p className="hidden items-center gap-1 text-[11px] font-medium text-avion sm:flex">
                <ShieldCheck className="h-3 w-3" />
                {dict.editor.localNotice}
              </p>
            )}
          </div>
        </div>

        {/* Center controls: Undo/Redo + Zoom */}
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.common.undo}
            disabled={past.length === 0}
            onClick={handleUndo}
            data-testid="editor-undo-btn"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.common.redo}
            disabled={future.length === 0}
            onClick={handleRedo}
            data-testid="editor-redo-btn"
          >
            <Redo2 className="h-4 w-4" />
          </Button>

          <span className="mx-1 hidden h-5 w-px bg-air sm:inline-block" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            disabled={zoom <= 0.55}
            onClick={() =>
              setZoom((z) => Math.max(0.5, Math.round((z - 0.2) * 10) / 10))
            }
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span
            className="min-w-[44px] text-center text-xs font-semibold text-ink-soft"
            data-testid="zoom-pct"
          >
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            disabled={zoom >= 2.45}
            onClick={() =>
              setZoom((z) => Math.min(2.5, Math.round((z + 0.2) * 10) / 10))
            }
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
            onClick={() => setZoom(1)}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            {dict.editor.zoomFit}
          </Button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {onChangePdf && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onChangePdf}
              className="hidden sm:inline-flex"
            >
              <Upload className="h-3.5 w-3.5" />
              {dict.editor.changePdf}
            </Button>
          )}
          {!hideDownload && (
            <Button
              type="button"
              size="sm"
              disabled={downloading}
              onClick={() => void handleDownload()}
              className="md:hidden"
              data-testid="mobile-download-btn"
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </header>

      {/* Main workspace: Left thumbnails | Center PDF stage | Right panel */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Thumbnails: horizontal strip on phone, left rail on desktop */}
        {pageCount > 1 && (
          <ThumbnailRail
            pdfBytes={pdfBytes}
            pageCount={pageCount}
            currentPage={currentPage}
            fields={fields}
            onSelectPage={setCurrentPage}
          />
        )}

        {/* Center PDF stage */}
        <main
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className="relative flex-1 overflow-auto p-3 sm:p-6"
        >
          {/* Ghost suggestion hint */}
          {pageGhosts.length > 0 && (
            <div className="mx-auto mb-3 flex max-w-2xl items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{dict.editor.suggestionsFound}</span>
            </div>
          )}

          {/* Page switcher pill */}
          {pageCount > 1 && (
            <div className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-air-deep bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft shadow-xs">
              <button
                type="button"
                aria-label={dict.editor.prevPage}
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-full p-1 hover:bg-air/45 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                {dict.common.page} {currentPage} {dict.common.of} {pageCount}
              </span>
              <button
                type="button"
                aria-label={dict.editor.nextPage}
                disabled={currentPage >= pageCount}
                onClick={() =>
                  setCurrentPage((p) => Math.min(pageCount, p + 1))
                }
                className="rounded-full p-1 hover:bg-air/45 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {renderError && (
            <div
              role="alert"
              className="mx-auto max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700"
            >
              {renderError}
            </div>
          )}

          {/* Rendered page sheet + overlay */}
          <div className="flex justify-center pb-20 md:pb-6">
            <div
              ref={sheetRef}
              dir="ltr"
              onPointerDown={handleSheetClick}
              data-testid="pdf-page-sheet"
              style={{
                width: `${Math.round(Math.min(760, 760) * zoom)}px`,
                maxWidth: zoom <= 1 ? "100%" : "none",
              }}
              className="relative select-none overflow-visible rounded-md bg-white shadow-lg ring-1 ring-air-deep cursor-crosshair"
            >
              <canvas
                ref={canvasRef}
                data-testid="pdf-page-canvas"
                className="block h-auto w-full rounded-md"
              />

              {rendering && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60">
                  <Loader2 className="h-6 w-6 animate-spin text-avion" />
                </div>
              )}

              {/* Snap guides */}
              {snapGuides.map((g, idx) =>
                g.axis === "x" ? (
                  <div
                    key={`gx-${idx}`}
                    className="pointer-events-none absolute top-0 bottom-0 z-20 w-px bg-avion"
                    style={{ left: `${g.position * 100}%` }}
                  />
                ) : (
                  <div
                    key={`gy-${idx}`}
                    className="pointer-events-none absolute inset-x-0 z-20 h-px bg-avion"
                    style={{ top: `${g.position * 100}%` }}
                  />
                )
              )}

              {/* Auto-suggested ghost boxes */}
              {pageGhosts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  data-ghost-box="true"
                  data-testid="ghost-box"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => handleAcceptGhost(g)}
                  style={{
                    left: `${g.x * 100}%`,
                    top: `${g.y * 100}%`,
                    width: `${g.w * 100}%`,
                    height: `${g.h * 100}%`,
                  }}
                  className="absolute z-10 flex items-center justify-center rounded-md border-2 border-dashed border-amber-500 bg-amber-100/45 text-[11px] font-bold text-amber-900 hover:bg-amber-200/70 cursor-pointer"
                >
                  + {dict.editor.acceptSuggestion}
                </button>
              ))}

              {/* Placed fields */}
              {pageFields.map((field) => {
                const isSelected = field.id === selectedId;
                const borderColor = field.recipientColor || "#1d3f8f";
                return (
                  <div
                    key={field.id}
                    data-field-box="true"
                    data-testid={`placed-field-${field.kind}`}
                    onPointerDown={(e) => startDrag(e, field)}
                    style={{
                      left: `${field.x * 100}%`,
                      top: `${field.y * 100}%`,
                      width: `${field.w * 100}%`,
                      height: `${field.h * 100}%`,
                      borderColor,
                    }}
                    className={cn(
                      "absolute z-20 flex items-center justify-center rounded border-2 bg-white/75 touch-none cursor-move transition-shadow",
                      isSelected
                        ? "ring-2 ring-avion/40 shadow-md"
                        : "hover:bg-air/40/40"
                    )}
                  >
                    {/* Contextual toolbar on selected box */}
                    {isSelected && (
                      <div
                        data-box-toolbar="true"
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute -top-9 start-0 z-30 flex items-center gap-1 rounded-lg border border-air-deep bg-ink px-1.5 py-1 text-white shadow-md"
                      >
                        <button
                          type="button"
                          title={dict.common.duplicate}
                          aria-label={dict.common.duplicate}
                          onClick={() => duplicateSelected(field)}
                          className="rounded p-1 hover:bg-avion cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {pageCount > 1 && (
                          <button
                            type="button"
                            title={dict.editor.applyAllPages}
                            aria-label={dict.editor.applyAllPages}
                            onClick={() => applyToAllPages(field)}
                            className="rounded p-1 hover:bg-avion cursor-pointer"
                          >
                            <Layers className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title={dict.common.delete}
                          aria-label={dict.common.delete}
                          onClick={() => deleteSelected(field.id)}
                          className="rounded p-1 text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Field visual content */}
                    {(field.kind === "signature" ||
                      field.kind === "initials" ||
                      field.kind === "seal") && (
                      <>
                        {field.imageDataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={field.imageDataUrl}
                            alt={field.kind}
                            draggable={false}
                            style={
                              field.kind === "seal"
                                ? { opacity: field.opacity ?? 0.9 }
                                : undefined
                            }
                            className="pointer-events-none h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <span className="truncate px-1 text-xs font-semibold text-avion-deep">
                            {field.label ||
                              field.recipientLabel ||
                              (field.kind === "seal"
                                ? dict.editor.fieldSeal
                                : field.kind === "initials"
                                  ? dict.editor.fieldInitials
                                  : dict.editor.fieldSignature)}
                          </span>
                        )}
                      </>
                    )}

                    {(field.kind === "name" ||
                      field.kind === "text" ||
                      field.kind === "place" ||
                      field.kind === "date") && (
                      <span className="pointer-events-none w-full truncate px-1.5 text-xs font-medium text-ink sm:text-sm">
                        {field.value ||
                          (field.kind === "name"
                            ? dict.editor.namePlaceholder
                            : field.kind === "place"
                              ? PLACE_LABELS[locale] ?? "Place"
                              : field.kind === "date"
                                ? formatFieldDate(
                                    field.dateFormat ?? "th",
                                    new Date(),
                                    { numerals: field.numeralSystem }
                                  )
                                : dict.editor.textPlaceholder)}
                      </span>
                    )}

                    {field.kind === "thumb" && (
                      <div className="pointer-events-none flex h-full w-full flex-col items-center justify-end border border-dashed border-ink/50 p-1 text-center">
                        <span className="truncate text-[10px] font-semibold text-ink-soft">
                          {field.label || THUMB_LABELS[locale] || "Thumb Impression"}
                        </span>
                      </div>
                    )}

                    {field.kind === "checkbox" && (
                      <span className="pointer-events-none text-base font-bold text-ink">
                        {field.value === "false" ? "" : "✓"}
                      </span>
                    )}

                    {/* Corner resize handle */}
                    {isSelected && (
                      <button
                        type="button"
                        data-resize-handle="true"
                        aria-label="Resize field"
                        onPointerDown={(e) => startResize(e, field)}
                        className="absolute -right-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-ink shadow-sm cursor-nwse-resize"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </main>

        {/* Desktop panel: signing options */}
        <aside
          aria-label={dict.editor.panelTitle}
          className="hidden w-80 shrink-0 flex-col border-s border-air-deep bg-white p-4 overflow-y-auto md:flex"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">
              {dict.editor.panelTitle}
            </h2>
            <span className="rounded-full bg-air/45 px-2 py-0.5 text-xs font-semibold text-ink-soft">
              {tMessage(dict.editor.fieldsCountIcu, { count: fields.length }, locale)}
            </span>
          </div>
          {renderPanelContent()}
        </aside>
      </div>

      {/* Phone bottom bar + bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-air-deep bg-white px-3 py-2.5 shadow-lg md:hidden">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => setMobileSheetOpen(true)}
          data-testid="mobile-open-sheet-btn"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>
            {dict.editor.openToolsSheet} ({fields.length})
          </span>
        </Button>
        {!hideDownload && (
          <Button
            type="button"
            className="min-h-11"
            disabled={downloading}
            onClick={() => void handleDownload()}
            data-testid="mobile-bar-download-btn"
          >
            <Download className="h-4 w-4" />
            <span>{dict.common.save}</span>
          </Button>
        )}
      </div>

      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-40 flex flex-col justify-end bg-ink/40 md:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            data-testid="mobile-tools-sheet"
            className="max-h-[82dvh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">
                {dict.editor.panelTitle}
              </h2>
              <button
                type="button"
                aria-label={dict.common.close}
                onClick={() => setMobileSheetOpen(false)}
                className="rounded-lg p-1.5 text-ink-soft hover:bg-air/45"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderPanelContent()}
          </div>
        </div>
      )}

      <SignatureModal
        open={sigModalOpen}
        onOpenChange={(open) => {
          setSigModalOpen(open);
          if (!open) setPendingPlacement(null);
        }}
        kind={sigModalKind}
        locale={locale}
        onSelect={handleSignatureCreated}
      />
    </div>
  );
}

/** Lazy-rendered thumbnail rail (vertical on desktop, horizontal strip on phone). */
function ThumbnailRail({
  pdfBytes,
  pageCount,
  currentPage,
  fields,
  onSelectPage,
}: {
  pdfBytes: Uint8Array;
  pageCount: number;
  currentPage: number;
  fields: PdfField[];
  onSelectPage: (page: number) => void;
}) {
  const railRef = React.useRef<HTMLDivElement>(null);
  const renderedRef = React.useRef<Set<number>>(new Set());

  React.useEffect(() => {
    renderedRef.current.clear();
  }, [pdfBytes]);

  React.useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const renderThumb = (pageNum: number, canvas: HTMLCanvasElement) => {
      if (renderedRef.current.has(pageNum)) return;
      renderedRef.current.add(pageNum);
      void getPdfDocument(pdfBytes)
        .then((pdf) => pdf.getPage(pageNum))
        .then((page) => {
          const nat = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: 120 / nat.width });
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          return page.render({ canvas, canvasContext: ctx, viewport: vp })
            .promise;
        })
        .catch(() => {});
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const p = Number(entry.target.getAttribute("data-thumb-page"));
          const cv = entry.target.querySelector("canvas");
          if (p && cv) renderThumb(p, cv);
        }
      },
      { root: rail, rootMargin: "120px" }
    );

    rail.querySelectorAll("[data-thumb-page]").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pdfBytes, pageCount]);

  return (
    <div
      ref={railRef}
      aria-label="Page thumbnails"
      className="flex shrink-0 gap-2 overflow-x-auto border-b border-air-deep bg-white px-3 py-2 md:w-32 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-e md:border-b-0 md:p-2.5"
    >
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
        const count = fields.filter((f) => f.page === p).length;
        const active = p === currentPage;
        return (
          <button
            key={p}
            type="button"
            data-thumb-page={p}
            onClick={() => onSelectPage(p)}
            className={cn(
              "group flex shrink-0 flex-col items-center rounded-lg border p-1 transition-all cursor-pointer",
              active
                ? "border-avion bg-air/40 ring-1 ring-avion"
                : "border-air-deep bg-envelope hover:border-air-deep"
            )}
          >
            <canvas className="h-16 w-12 rounded-xs bg-white object-contain md:h-auto md:w-full" />
            <div className="mt-1 flex w-full items-center justify-between px-1 text-[11px] font-semibold text-ink-soft">
              <span>{p}</span>
              {count > 0 && (
                <span className="rounded-full bg-ink px-1.5 text-[10px] text-white">
                  {count}
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
