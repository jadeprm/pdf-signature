import { describe, expect, it } from "vitest";
import { render } from "@react-email/render";
import * as React from "react";
import { BRAND_NAME, BRAND_DOMAIN, SITE_CONFIG } from "@/config/site";
import { DICTIONARIES } from "@/lib/i18n";
import {
  effectiveIsDraft,
  formatCopyRespectingMarkers,
  hasReviewMarkers,
  stripReviewMarkers,
} from "@/lib/content/review-markers";
import {
  MagicLinkEmail,
  OtpEmail,
} from "@/lib/email/templates/WorkflowEmails";

describe("P0-4: zero public [BRAND] or [[LEGAL REVIEW]] leaks", () => {
  it("resolves BRAND_NAME and BRAND_DOMAIN without bracket placeholders", () => {
    expect(BRAND_NAME).not.toContain("[BRAND]");
    expect(BRAND_DOMAIN).not.toContain("[DOMAIN]");
    expect(SITE_CONFIG.brandName).not.toContain("[BRAND]");
  });

  it("contains zero [BRAND] or [[LEGAL REVIEW]] markers in dictionaries", () => {
    const serialized = JSON.stringify(DICTIONARIES);
    expect(serialized).not.toContain("[BRAND]");
    expect(serialized).not.toContain("[DOMAIN]");
    expect(serialized).not.toMatch(/\[\[(?:LEGAL\s+)?REVIEW/i);
  });

  it("renders emails with playdf brand, Par Avion edge, zero [BRAND], zero Sealdee, and zero review markers", async () => {
    const html1 = await render(
      React.createElement(MagicLinkEmail, { url: "https://playdf.app/magic" })
    );
    const html2 = await render(
      React.createElement(OtpEmail, {
        code: "123456",
        documentTitle: "Agreement",
        senderEmail: "sender@example.com",
      })
    );
    for (const html of [html1, html2]) {
      expect(html).not.toContain("[BRAND]");
      expect(html).not.toContain("[DOMAIN]");
      expect(html).not.toMatch(/sealdee/i);
      expect(html).not.toMatch(/\[\[(?:LEGAL\s+)?REVIEW/i);
      expect(html).toContain("/brand/playdf-mark.png");
      expect(html).toContain("#c8102e");
      expect(html).toContain("#1d3f8f");
      expect(html).toContain("#14213d");
    }
    expect(html2).toContain("sender@example.com");
  });

  it("strips review markers unless SHOW_REVIEW_MARKERS=true and forces draft in production", () => {
    const raw = "Hello world. [[LEGAL REVIEW: check statute]]";
    expect(hasReviewMarkers(raw)).toBe(true);
    expect(stripReviewMarkers(raw)).toBe("Hello world.");
    expect(
      formatCopyRespectingMarkers(raw, { NODE_ENV: "production" } as NodeJS.ProcessEnv)
    ).toBe("Hello world.");
    expect(
      formatCopyRespectingMarkers(raw, {
        NODE_ENV: "development",
        SHOW_REVIEW_MARKERS: "true",
      } as unknown as NodeJS.ProcessEnv)
    ).toContain("[[LEGAL REVIEW");
    expect(
      effectiveIsDraft(false, true, { NODE_ENV: "production" } as NodeJS.ProcessEnv)
    ).toBe(true);
  });
});
