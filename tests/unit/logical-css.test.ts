import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("CSS logical properties enforcement (RTL readiness)", () => {
  it("contains zero physical directional Tailwind margin/padding/border/text utilities", () => {
    const forbidden =
      /(?:^|["'`\s])(?:(?:sm|md|lg|xl|2xl|hover|focus):)?(?:ml|mr|pl|pr|text-left|text-right|border-l|border-r|rounded-l|rounded-r)(?=-|[\s"'`])/g;
    const files = walk(SRC_ROOT);
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      const matches = content.match(forbidden);
      if (matches) {
        violations.push(`${path.relative(SRC_ROOT, file)}: ${matches.join(", ")}`);
      }
    }

    expect(violations).toEqual([]);
  });
});
