import type { MetadataRoute } from "next";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isDraftLocale } from "@/lib/i18n/locales";
import {
  listGuides,
  PAGE_DRAFT_FLAGS,
  PAGE_HAS_REVIEW_MARKERS,
} from "@/lib/content/mdx";
import { effectiveIsDraft } from "@/lib/content/review-markers";
import { TOOLS, TOOLS_HUB_SUBPATH } from "@/lib/pdf-tools/registry";
import { toolLandingIsDraft } from "@/lib/pdf-tools/landing-copy";

const STATIC_ROUTES: Array<{
  key: keyof typeof PAGE_DRAFT_FLAGS;
  subpath: string;
  priority: number;
}> = [
  { key: "home", subpath: "", priority: 1.0 },
  { key: "signPdf", subpath: "/sign-pdf", priority: 0.9 },
  { key: "requestSignatures", subpath: "/request-signatures", priority: 0.85 },
  { key: "approveDocuments", subpath: "/approve-documents", priority: 0.85 },
  { key: "addDateNamePdf", subpath: "/add-date-name-pdf", priority: 0.8 },
  { key: "about", subpath: "/about", priority: 0.5 },
  { key: "contact", subpath: "/contact", priority: 0.5 },
  { key: "faq", subpath: "/faq", priority: 0.7 },
  { key: "security", subpath: "/security", priority: 0.7 },
  { key: "privacy", subpath: "/privacy", priority: 0.4 },
  { key: "terms", subpath: "/terms", priority: 0.4 },
  { key: "cookies", subpath: "/cookies", priority: 0.4 },
];

export function buildSitemapForLocale(
  lang: Locale,
  options?: { toolDraftOverride?: boolean }
): MetadataRoute.Sitemap {
  if (isDraftLocale(lang)) return [];
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const indexableLocales = SITE_CONFIG.locales.filter((l) => !isDraftLocale(l));
  const entries: MetadataRoute.Sitemap = [];

  const buildAlternates = (subpath: string) => {
    const languages: Record<string, string> = {};
    for (const loc of indexableLocales) {
      languages[loc] = `${base}/${loc}${subpath}`;
    }
    languages["x-default"] = `${base}/${SITE_CONFIG.defaultLocale}${subpath}`;
    return { languages };
  };

  for (const r of STATIC_ROUTES) {
    const isDraft = effectiveIsDraft(
      PAGE_DRAFT_FLAGS[r.key],
      PAGE_HAS_REVIEW_MARKERS[r.key]
    );
    if (isDraft) continue;

    entries.push({
      url: `${base}/${lang}${r.subpath}`,
      lastModified: new Date(),
      priority: r.priority,
      alternates: buildAlternates(r.subpath),
    });
  }

  if (!toolLandingIsDraft(lang, options?.toolDraftOverride)) {
    entries.push({
      url: `${base}/${lang}${TOOLS_HUB_SUBPATH}`,
      lastModified: new Date(),
      priority: 0.9,
      alternates: buildAlternates(TOOLS_HUB_SUBPATH),
    });
    for (const tool of TOOLS) {
      entries.push({
        url: `${base}/${lang}${tool.landingSubpath}`,
        lastModified: new Date(),
        priority: tool.sitemapPriority,
        alternates: buildAlternates(tool.landingSubpath),
      });
    }
  }

  const publishedGuides = listGuides(lang).filter((g) => !g.draft);
  for (const g of publishedGuides) {
    const subpath = `/guides/${g.slug}`;
    entries.push({
      url: `${base}/${lang}${subpath}`,
      lastModified: new Date(g.updatedAt),
      priority: 0.7,
      alternates: buildAlternates(subpath),
    });
  }

  return entries;
}

/**
 * Generates multi-locale sitemap.xml with hreflang alternates (including x-default -> /en).
 * Excludes every draft locale and every draft/review-marked page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const lang of SITE_CONFIG.locales) {
    entries.push(...buildSitemapForLocale(lang));
  }
  return entries;
}
