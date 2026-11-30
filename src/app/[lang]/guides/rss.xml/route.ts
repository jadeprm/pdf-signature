import { NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { isLocale, getLocaleMeta } from "@/lib/i18n";
import { isDraftLocale } from "@/lib/i18n/locales";
import { listGuides } from "@/lib/content/mdx";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Valid RSS 2.0 feed per locale for Naver Search Advisor and feed readers.
 * Draft locales and draft guides are excluded from public syndication until published.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ lang: string }> }
) {
  const { lang } = await context.params;
  if (!isLocale(lang)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const meta = getLocaleMeta(lang);
  const guides = isDraftLocale(lang)
    ? []
    : listGuides(lang).filter((g) => !g.draft);

  const itemsXml = guides
    .map((g) => {
      const link = `${base}/${lang}/guides/${g.slug}`;
      return `    <item>
      <title>${escapeXml(g.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(g.description)}</description>
      <pubDate>${new Date(g.updatedAt).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(`${SITE_CONFIG.brandName} — Guides (${meta.nativeName})`)}</title>
    <link>${escapeXml(`${base}/${lang}/guides`)}</link>
    <description>${escapeXml("Practical guides for PDF signing, stamps, seals, and local paperwork.")}</description>
    <language>${escapeXml(meta.bcp47)}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
