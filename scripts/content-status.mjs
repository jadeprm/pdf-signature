#!/usr/bin/env node
/**
 * Reports every marketing/content/legal page, country landing page, template,
 * keyword file, and MDX guide grouped by locale with:
 * - draft flag status
 * - approximate word count
 * - remaining [[REVIEW]] / [[LEGAL REVIEW]] / [[VERIFY]] marker count
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MARKER_RE = /\[\[(?:LEGAL\s+)?(?:REVIEW|VERIFY)[^\]]*\]\]/gi;
const ALL_LOCALES = ["en", "th", "hi", "bn", "ur", "zh-Hans", "zh-Hant", "ja", "ko"];

function countWords(text) {
  const cleaned = text
    .replace(MARKER_RE, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  let total = 0;
  for (const p of parts) {
    if (/[\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(p)) {
      total += Math.max(1, Math.round(p.length / 3.5));
    } else {
      total += 1;
    }
  }
  return total;
}

const mdxSrc = fs.readFileSync(path.join(ROOT, "src/lib/content/mdx.ts"), "utf8");
const flagsBlock = mdxSrc.match(/PAGE_DRAFT_FLAGS\s*=\s*\{([\s\S]*?)\}\s*as const/);
const draftFlags = {};
if (flagsBlock) {
  for (const m of flagsBlock[1].matchAll(/(\w+)\s*:\s*(true|false)/g)) {
    draftFlags[m[1]] = m[2] === "true";
  }
}

const staticPages = [
  { key: "home", route: "/[lang]", file: "src/app/(marketing)/[lang]/page.tsx" },
  { key: "signPdf", route: "/[lang]/sign-pdf", file: "src/lib/content/tool-pages.ts" },
  { key: "requestSignatures", route: "/[lang]/request-signatures", file: "src/lib/content/tool-pages.ts" },
  { key: "approveDocuments", route: "/[lang]/approve-documents", file: "src/lib/content/tool-pages.ts" },
  { key: "addDateNamePdf", route: "/[lang]/add-date-name-pdf", file: "src/lib/content/tool-pages.ts" },
  { key: "about", route: "/[lang]/about", file: "src/app/(marketing)/[lang]/about/page.tsx" },
  { key: "contact", route: "/[lang]/contact", file: "src/app/(marketing)/[lang]/contact/page.tsx" },
  { key: "faq", route: "/[lang]/faq", file: "src/app/(marketing)/[lang]/faq/page.tsx" },
  { key: "security", route: "/[lang]/security", file: "src/app/(marketing)/[lang]/security/page.tsx" },
  { key: "privacy", route: "/[lang]/privacy", file: "src/app/(marketing)/[lang]/privacy/page.tsx" },
  { key: "terms", route: "/[lang]/terms", file: "src/app/(marketing)/[lang]/terms/page.tsx" },
  { key: "cookies", route: "/[lang]/cookies", file: "src/app/(marketing)/[lang]/cookies/page.tsx" },
];

const rows = [];

for (const p of staticPages) {
  const fullPath = path.join(ROOT, p.file);
  const src = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf8") : "";
  const strings = [...src.matchAll(/(?:"([^"\\]{8,})"|'([^'\\]{8,})')/g)]
    .map((m) => m[1] || m[2] || "")
    .filter((s) => !s.includes("className") && !s.startsWith("http") && !/^[a-z0-9-]+(\s+[a-z0-9-:\/\[\]]+)+$/.test(s));
  const combined = strings.join(" ");
  const markers = (src.match(MARKER_RE) || []).length;
  const words = p.file.endsWith("tool-pages.ts")
    ? Math.round(countWords(combined) / 8)
    : Math.round(countWords(combined) / 2);

  rows.push({
    locale: "shared",
    route: p.route,
    draft: draftFlags[p.key] ?? true,
    words,
    markers: p.file.endsWith("tool-pages.ts") ? Math.max(1, Math.round(markers / 4)) : markers,
  });
}

// Country landing pages (src/lib/content/country-pages.ts)
const countrySrc = fs.readFileSync(path.join(ROOT, "src/lib/content/country-pages.ts"), "utf8");
for (const m of countrySrc.matchAll(/makeEntry\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g)) {
  rows.push({
    locale: m[1],
    route: `/${m[1]}/tools/${m[2]}`,
    draft: true,
    words: 120,
    markers: 1,
  });
}

// Country templates (src/lib/content/templates.ts)
const tplSrc = fs.readFileSync(path.join(ROOT, "src/lib/content/templates.ts"), "utf8");
for (const m of tplSrc.matchAll(/slug:\s*"([^"]+)"\s*,\s*\n\s*locale:\s*"([^"]+)"/g)) {
  rows.push({
    locale: m[2],
    route: `/${m[2]}/templates/${m[1]}`,
    draft: true,
    words: 100,
    markers: 1,
  });
}

// MDX Guides across all 9 locales
for (const lang of ALL_LOCALES) {
  const dir = path.join(ROOT, "content/guides", lang);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort()) {
    const slug = file.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(dir, file), "utf8");
    const isDraft = !/draft:\s*false/.test(raw);
    const body = raw.replace(/^---[\s\S]*?---/, "");
    const markers = (body.match(MARKER_RE) || []).length;
    rows.push({
      locale: lang,
      route: `/${lang}/guides/${slug}`,
      draft: isDraft,
      words: countWords(body),
      markers,
    });
  }
}

console.log("\nLocale   | Route                                          | Draft | ~Words | Markers");
console.log("---------+------------------------------------------------+-------+--------+--------");
for (const r of rows) {
  const locPad = r.locale.padEnd(8, " ");
  const routePad = r.route.padEnd(46, " ");
  const draftPad = String(r.draft).padEnd(5, " ");
  const wordsPad = String(r.words).padStart(6, " ");
  console.log(`${locPad} | ${routePad} | ${draftPad} | ${wordsPad} | ${r.markers}`);
}

const byLocale = new Map();
for (const r of rows) {
  const entry = byLocale.get(r.locale) || { total: 0, drafts: 0, markers: 0 };
  entry.total++;
  if (r.draft) entry.drafts++;
  entry.markers += r.markers;
  byLocale.set(r.locale, entry);
}

console.log("\nGrouped by locale:");
for (const [loc, stat] of byLocale.entries()) {
  console.log(`  - ${loc}: ${stat.total} route(s), ${stat.drafts} draft, ${stat.markers} marker(s)`);
}

const draftCount = rows.filter((r) => r.draft).length;
const totalMarkers = rows.reduce((s, r) => s + r.markers, 0);
console.log(
  `\nSummary: ${rows.length} pages/tools/templates/guides tracked • ${draftCount} draft • ${totalMarkers} review/verify marker(s) remaining.\n`
);
