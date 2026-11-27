import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const FORBIDDEN_RE = /chulafair|chula\s*fair|chulalongkorn|\bcuftm\b/i;

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", ".git", ".local-r2"].includes(entry.name)) {
        continue;
      }
      walkFiles(full, out);
    } else if (/\.(ts|tsx|js|mjs|mdx|md|json|css)$/i.test(entry.name)) {
      if (entry.name === "pdf.worker.min.mjs" || entry.name === "package-lock.json") {
        continue;
      }
      out.push(full);
    }
  }
  return out;
}

describe("Brand isolation — zero Chula Fair / Chulalongkorn / CUFTM leaks", () => {
  it("contains zero forbidden reference strings across source, content, and docs", () => {
    const root = process.cwd();
    const files = [
      ...walkFiles(path.join(root, "src")),
      ...walkFiles(path.join(root, "content")),
      ...walkFiles(path.join(root, "public")),
      path.join(root, "README.md"),
      path.join(root, "CHANGELOG.md"),
    ].filter((f) => fs.existsSync(f));

    const violations: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      if (FORBIDDEN_RE.test(text)) {
        violations.push(path.relative(root, file));
      }
    }
    expect(violations).toEqual([]);
  });
});
