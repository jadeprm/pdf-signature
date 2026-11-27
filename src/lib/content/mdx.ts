import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Locale } from "@/config/site";
import {
  effectiveIsDraft,
  formatCopyRespectingMarkers,
  hasReviewMarkers,
} from "./review-markers";

export interface GuideMeta {
  slug: string;
  locale: Locale;
  title: string;
  description: string;
  draft: boolean;
  hasMarkers: boolean;
  updatedAt: string;
  readingMinutes: number;
}

export interface GuideDoc extends GuideMeta {
  content: string;
  rawContent: string;
}

const GUIDES_ROOT = path.resolve(process.cwd(), "content/guides");

export function listGuides(locale: Locale): GuideMeta[] {
  const dir = path.join(GUIDES_ROOT, locale);
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mdx"));
  return files
    .map((file) => {
      const slug = file.replace(/\.mdx$/, "");
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const parsed = matter(raw);
      const markers = hasReviewMarkers(parsed.content);
      const declaredDraft = parsed.data.draft !== false;
      return {
        slug,
        locale,
        title: String(parsed.data.title || slug),
        description: String(parsed.data.description || ""),
        draft: effectiveIsDraft(declaredDraft, markers),
        hasMarkers: markers,
        updatedAt: String(parsed.data.updatedAt || "2026-11-27"),
        readingMinutes: Number(parsed.data.readingMinutes || 4),
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function getGuide(locale: Locale, slug: string): GuideDoc | null {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "");
  const filePath = path.join(GUIDES_ROOT, locale, `${safeSlug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = matter(raw);
  const markers = hasReviewMarkers(parsed.content);
  const declaredDraft = parsed.data.draft !== false;
  return {
    slug: safeSlug,
    locale,
    title: String(parsed.data.title || safeSlug),
    description: String(parsed.data.description || ""),
    draft: effectiveIsDraft(declaredDraft, markers),
    hasMarkers: markers,
    updatedAt: String(parsed.data.updatedAt || "2026-11-27"),
    readingMinutes: Number(parsed.data.readingMinutes || 4),
    content: formatCopyRespectingMarkers(parsed.content),
    rawContent: parsed.content,
  };
}

/**
 * Central publication status registry for static marketing/tool/legal pages.
 * Flip each entry from `true` to `false` AFTER manual owner review & review marker removal.
 */
export const PAGE_DRAFT_FLAGS = {
  home: true,
  signPdf: true,
  requestSignatures: true,
  approveDocuments: true,
  addDateNamePdf: true,
  about: true,
  contact: true,
  privacy: true,
  terms: true,
  cookies: true,
  security: true,
  faq: true,
} as const;

/**
 * Tracks whether each static page currently contains [[REVIEW]] / [[LEGAL REVIEW]]
 * markers in source. In production, any page with markers is forced to draft=true.
 */
export const PAGE_HAS_REVIEW_MARKERS: Record<keyof typeof PAGE_DRAFT_FLAGS, boolean> = {
  home: false,
  signPdf: true,
  requestSignatures: true,
  approveDocuments: true,
  addDateNamePdf: true,
  about: true,
  contact: true,
  privacy: true,
  terms: true,
  cookies: true,
  security: false,
  faq: true,
};
