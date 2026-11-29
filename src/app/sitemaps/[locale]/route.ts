import { NextResponse } from "next/server";
import { buildSitemapForLocale } from "@/app/sitemap";
import { isEnabledLocale } from "@/lib/i18n/locales";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Per-locale sitemap endpoint (`/sitemaps/[locale]`) for submitting individual
 * locale sitemaps to Google Search Console, Naver Search Advisor, and Baidu.
 * Draft locales cleanly return an empty `<urlset>` until published.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ locale: string }> }
) {
  const { locale } = await context.params;
  if (!isEnabledLocale(locale)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const items = buildSitemapForLocale(locale);
  const urlsXml = items
    .map((item) => {
      const lastmod = item.lastModified
        ? `<lastmod>${new Date(item.lastModified).toISOString()}</lastmod>`
        : "";
      const priority =
        typeof item.priority === "number"
          ? `<priority>${item.priority.toFixed(2)}</priority>`
          : "";
      const alts = item.alternates?.languages
        ? Object.entries(item.alternates.languages)
            .map(
              ([hreflang, href]) =>
                `<xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(String(href))}"/>`
            )
            .join("")
        : "";
      return `<url><loc>${escapeXml(item.url)}</loc>${lastmod}${priority}${alts}</url>`;
    })
    .join("");

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` +
    urlsXml +
    `</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
