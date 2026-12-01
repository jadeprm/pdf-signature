import type { Dictionary } from "@/lib/i18n";

/**
 * Single source of truth for on-device PDF tools. Drives the hub grid,
 * header menu, landing pages, sitemap, and `/editor/[tool]` routing.
 */
export type ToolId =
  | "compress"
  | "merge"
  | "split"
  | "rotate"
  | "organize"
  | "pdf-to-images"
  | "images-to-pdf"
  | "watermark"
  | "page-numbers"
  | "protect"
  | "unlock"
  | "ocr"
  | "pdf-to-word"
  | "pdf-to-excel";

export interface ToolDef {
  id: ToolId;
  /** Marketing landing subpath under `/[lang]` (ads allowed, SEO) */
  landingSubpath: string;
  /** Workspace route (no ads, strict `connect-src 'self' blob:`) */
  workspacePath: string;
  /** Accepts more than one input file */
  multi: boolean;
  /** Input file type (default `"pdf"`) */
  accept?: "pdf" | "images";
  nameKey: keyof Dictionary["tools"];
  descKey: keyof Dictionary["tools"];
  sitemapPriority: number;
}

export const TOOLS: readonly ToolDef[] = [
  {
    id: "compress",
    landingSubpath: "/compress-pdf",
    workspacePath: "/editor/compress",
    multi: false,
    nameKey: "compressName",
    descKey: "compressDesc",
    sitemapPriority: 0.9,
  },
  {
    id: "merge",
    landingSubpath: "/merge-pdf",
    workspacePath: "/editor/merge",
    multi: true,
    nameKey: "mergeName",
    descKey: "mergeDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "split",
    landingSubpath: "/split-pdf",
    workspacePath: "/editor/split",
    multi: false,
    nameKey: "splitName",
    descKey: "splitDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "rotate",
    landingSubpath: "/rotate-pdf",
    workspacePath: "/editor/rotate",
    multi: false,
    nameKey: "rotateName",
    descKey: "rotateDesc",
    sitemapPriority: 0.8,
  },
  {
    id: "organize",
    landingSubpath: "/organize-pdf",
    workspacePath: "/editor/organize",
    multi: false,
    nameKey: "organizeName",
    descKey: "organizeDesc",
    sitemapPriority: 0.8,
  },
  {
    id: "pdf-to-images",
    landingSubpath: "/pdf-to-images",
    workspacePath: "/editor/pdf-to-images",
    multi: false,
    nameKey: "pdfToImagesName",
    descKey: "pdfToImagesDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "images-to-pdf",
    landingSubpath: "/images-to-pdf",
    workspacePath: "/editor/images-to-pdf",
    multi: true,
    accept: "images",
    nameKey: "imagesToPdfName",
    descKey: "imagesToPdfDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "watermark",
    landingSubpath: "/watermark-pdf",
    workspacePath: "/editor/watermark",
    multi: false,
    nameKey: "watermarkName",
    descKey: "watermarkDesc",
    sitemapPriority: 0.8,
  },
  {
    id: "page-numbers",
    landingSubpath: "/page-numbers-pdf",
    workspacePath: "/editor/page-numbers",
    multi: false,
    nameKey: "pageNumbersName",
    descKey: "pageNumbersDesc",
    sitemapPriority: 0.8,
  },
  {
    id: "protect",
    landingSubpath: "/protect-pdf",
    workspacePath: "/editor/protect",
    multi: false,
    nameKey: "protectName",
    descKey: "protectDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "unlock",
    landingSubpath: "/unlock-pdf",
    workspacePath: "/editor/unlock",
    multi: false,
    nameKey: "unlockName",
    descKey: "unlockDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "ocr",
    landingSubpath: "/ocr-pdf",
    workspacePath: "/editor/ocr",
    multi: false,
    nameKey: "ocrName",
    descKey: "ocrDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "pdf-to-word",
    landingSubpath: "/pdf-to-word",
    workspacePath: "/editor/pdf-to-word",
    multi: false,
    nameKey: "pdfToWordName",
    descKey: "pdfToWordDesc",
    sitemapPriority: 0.85,
  },
  {
    id: "pdf-to-excel",
    landingSubpath: "/pdf-to-excel",
    workspacePath: "/editor/pdf-to-excel",
    multi: false,
    nameKey: "pdfToExcelName",
    descKey: "pdfToExcelDesc",
    sitemapPriority: 0.85,
  },
] as const;

export const TOOLS_HUB_SUBPATH = "/pdf-tools";

/** On-device tools accept bigger files than server-side requests (25 MB). */
export const TOOL_MAX_BYTES = 150 * 1024 * 1024;
export const TOOL_MAX_PAGES = 2000;

export function getTool(id: string | undefined | null): ToolDef | undefined {
  return TOOLS.find((t) => t.id === id);
}
