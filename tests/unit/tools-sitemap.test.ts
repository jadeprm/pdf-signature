import { describe, expect, it } from "vitest";
import { buildSitemapForLocale } from "@/app/sitemap";
import { TOOLS, TOOLS_HUB_SUBPATH } from "@/lib/pdf-tools/registry";
import { TOOL_LANDING_DRAFT, toolLandingIsDraft } from "@/lib/pdf-tools/landing-copy";

describe("PDF tools sitemap inclusion & draft gating", () => {
  it("skips tools hub and landing pages while TOOL_LANDING_DRAFT is true", () => {
    expect(TOOL_LANDING_DRAFT).toBe(true);
    expect(toolLandingIsDraft("en")).toBe(true);
    expect(toolLandingIsDraft("th")).toBe(true);

    const enEntries = buildSitemapForLocale("en");
    expect(enEntries.some((e) => e.url.endsWith(TOOLS_HUB_SUBPATH))).toBe(false);
    for (const tool of TOOLS) {
      expect(enEntries.some((e) => e.url.endsWith(tool.landingSubpath))).toBe(false);
    }
  });

  it("includes hub and all tool landing pages when toolDraftOverride=false for non-draft locales", () => {
    const enEntries = buildSitemapForLocale("en", { toolDraftOverride: false });
    const urls = enEntries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith(`/en${TOOLS_HUB_SUBPATH}`))).toBe(true);
    for (const tool of TOOLS) {
      const match = enEntries.find((e) => e.url.endsWith(`/en${tool.landingSubpath}`));
      expect(match).toBeDefined();
      expect(match?.alternates?.languages?.["x-default"]).toContain(
        `/en${tool.landingSubpath}`
      );
    }

    // Draft locales stay excluded even when toolDraftOverride=false
    expect(buildSitemapForLocale("ur", { toolDraftOverride: false })).toEqual([]);
    expect(buildSitemapForLocale("ja", { toolDraftOverride: false })).toEqual([]);
  });
});
