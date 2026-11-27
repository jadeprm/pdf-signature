import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";
import { listGuides, PAGE_DRAFT_FLAGS } from "@/lib/content/mdx";

/**
 * Generates bilingual sitemap.xml with hreflang alternates.
 * STRICTLY EXCLUDES every `draft: true` page so unreviewed drafts are never
 * indexed or monetized before manual owner review.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [];

  const staticRoutes: Array<{ subpath: string; isDraft: boolean; priority: number }> = [
    { subpath: "", isDraft: PAGE_DRAFT_FLAGS.home, priority: 1.0 },
    { subpath: "/sign-pdf", isDraft: PAGE_DRAFT_FLAGS.signPdf, priority: 0.9 },
    { subpath: "/request-signatures", isDraft: PAGE_DRAFT_FLAGS.requestSignatures, priority: 0.85 },
    { subpath: "/approve-documents", isDraft: PAGE_DRAFT_FLAGS.approveDocuments, priority: 0.85 },
    { subpath: "/add-date-name-pdf", isDraft: PAGE_DRAFT_FLAGS.addDateNamePdf, priority: 0.8 },
    { subpath: "/about", isDraft: PAGE_DRAFT_FLAGS.about, priority: 0.5 },
    { subpath: "/contact", isDraft: PAGE_DRAFT_FLAGS.contact, priority: 0.5 },
    { subpath: "/privacy", isDraft: PAGE_DRAFT_FLAGS.privacy, priority: 0.4 },
    { subpath: "/terms", isDraft: PAGE_DRAFT_FLAGS.terms, priority: 0.4 },
    { subpath: "/cookies", isDraft: PAGE_DRAFT_FLAGS.cookies, priority: 0.4 },
    { subpath: "/security", isDraft: PAGE_DRAFT_FLAGS.security, priority: 0.7 },
    { subpath: "/faq", isDraft: PAGE_DRAFT_FLAGS.faq, priority: 0.7 },
  ];

  for (const r of staticRoutes) {
    if (r.isDraft) continue;
    for (const lang of SITE_CONFIG.locales) {
      entries.push({
        url: `${base}/${lang}${r.subpath}`,
        lastModified: new Date(),
        priority: r.priority,
        alternates: {
          languages: {
            th: `${base}/th${r.subpath}`,
            en: `${base}/en${r.subpath}`,
          },
        },
      });
    }
  }

  // Only include published (draft: false) MDX guides
  for (const lang of SITE_CONFIG.locales) {
    const publishedGuides = listGuides(lang).filter((g) => !g.draft);
    for (const g of publishedGuides) {
      entries.push({
        url: `${base}/${lang}/guides/${g.slug}`,
        lastModified: new Date(g.updatedAt),
        priority: 0.7,
        alternates: {
          languages: {
            th: `${base}/th/guides/${g.slug}`,
            en: `${base}/en/guides/${g.slug}`,
          },
        },
      });
    }
  }

  return entries;
}
