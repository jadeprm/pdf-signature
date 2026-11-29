#!/usr/bin/env node
/**
 * CI placeholder & review-marker check:
 * 1. FAILS if literal `[BRAND]` or `[DOMAIN]` appears in src/ or built HTML.
 * 2. FAILS if `[[LEGAL REVIEW` or `[[REVIEW` leaks into built static HTML under `.next/server/app`.
 * 3. Prints a structured WARNING report of every remaining review marker in source/content files.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MARKER_RE = /\[\[(?:LEGAL\s+)?REVIEW[^\]]*\]\]/gi;
const BRAND_PLACEHOLDER_RE = /\[BRAND\]|\[DOMAIN\]/g;
const LEGACY_BRAND_RE = /\bsealdee\b/gi;
const LEGACY_BRAND_ALLOWLIST = new Set([
  "src/lib/consent/storage.ts",
  "src/components/ads/ConsentAndAdSenseScripts.tsx",
  "src/config/site.ts",
]);

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

let hardFailures = 0;

// 1. Ensure literal [BRAND] / [DOMAIN] / leftover Sealdee never appear in src/
for (const file of walk(path.join(ROOT, "src"), [".ts", ".tsx"])) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, "utf8");
  const hits = content.match(BRAND_PLACEHOLDER_RE);
  if (hits) {
    console.error(`ERROR: Unresolved placeholder ${hits.join(", ")} in ${rel}`);
    hardFailures++;
  }
  if (!LEGACY_BRAND_ALLOWLIST.has(rel) && LEGACY_BRAND_RE.test(content)) {
    console.error(`ERROR: Leftover "Sealdee" brand string in ${rel}`);
    hardFailures++;
  }
}

// 2. Scan built static HTML (if .next/server/app exists) for leaked [BRAND], Sealdee, or [[REVIEW]]
const nextHtmlFiles = walk(path.join(ROOT, ".next/server/app"), [".html"]);
for (const file of nextHtmlFiles) {
  const rel = path.relative(ROOT, file);
  const html = fs.readFileSync(file, "utf8");
  const brandHits = html.match(BRAND_PLACEHOLDER_RE);
  if (brandHits) {
    console.error(`ERROR: Placeholder ${brandHits.join(", ")} leaked in built HTML: ${rel}`);
    hardFailures++;
  }
  // Ignore RSC payload comments; inspect rendered text outside script tags
  const visibleHtml = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  if (LEGACY_BRAND_RE.test(visibleHtml)) {
    console.error(`ERROR: Leftover "Sealdee" leaked in rendered public HTML: ${rel}`);
    hardFailures++;
  }
  const markerHits = visibleHtml.match(MARKER_RE);
  if (markerHits) {
    console.error(
      `ERROR: Review marker leaked in rendered public HTML (${rel}): ${markerHits.join(" | ")}`
    );
    hardFailures++;
  }
}

// 3. Print warning report of remaining editorial review markers in source/content
const warnings = [];
for (const dir of ["src/app", "src/lib/content", "content"]) {
  for (const file of walk(path.join(ROOT, dir), [".ts", ".tsx", ".mdx"])) {
    const rel = path.relative(ROOT, file);
    if (rel.endsWith("review-markers.ts") || rel.endsWith("mdx.ts")) continue;
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(MARKER_RE);
      if (m) {
        for (const marker of m) {
          warnings.push({ file: rel, line: idx + 1, marker });
        }
      }
    });
  }
}

console.log(
  `\n[placeholder-check] Built HTML scanned: ${nextHtmlFiles.length} file(s).`
);
if (warnings.length > 0) {
  console.warn(
    `[placeholder-check] WARNING: ${warnings.length} editorial review marker(s) still awaiting manual review (hidden publicly unless SHOW_REVIEW_MARKERS=true):`
  );
  for (const w of warnings) {
    console.warn(`  - ${w.file}:${w.line}  ${w.marker}`);
  }
} else {
  console.log("[placeholder-check] Zero remaining review markers.");
}

if (hardFailures > 0) {
  console.error(`\nPlaceholder check FAILED with ${hardFailures} error(s).`);
  process.exit(1);
}
console.log("[placeholder-check] Passed (0 public placeholder leaks).\n");
