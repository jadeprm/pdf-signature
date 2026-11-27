import { describe, expect, it } from "vitest";
import {
  isSearchCrawler,
  matchAcceptLanguage,
  matchNavigatorLanguages,
  LOCALE_METADATA,
} from "@/lib/i18n/locales";
import { SITE_CONFIG } from "@/config/site";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";

describe("International locale detection & SEO defaults", () => {
  it("uses English as default locale and x-default", () => {
    expect(SITE_CONFIG.defaultLocale).toBe("en");
    const meta = buildLocalizedMetadata({
      locale: "en",
      subpath: "/sign-pdf",
      title: "Sign PDF",
      description: "Desc",
    });
    const langs = meta.alternates?.languages as Record<string, string>;
    expect(langs["x-default"]).toContain("/en/sign-pdf");
    expect(langs.en).toContain("/en/sign-pdf");
    expect(langs.th).toContain("/th/sign-pdf");
  });

  it("identifies search and ad crawlers so they are never auto-redirected", () => {
    expect(
      isSearchCrawler(
        "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
      )
    ).toBe(true);
    expect(isSearchCrawler("Mediapartners-Google")).toBe(true);
    expect(isSearchCrawler("Mozilla/5.0 (compatible; bingbot/2.0)")).toBe(true);
    expect(
      isSearchCrawler(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15"
      )
    ).toBe(false);
  });

  it("parses weighted Accept-Language headers accurately", () => {
    expect(matchAcceptLanguage("th-TH,th;q=0.9,en-US;q=0.8,en;q=0.7")).toBe("th");
    expect(matchAcceptLanguage("en-GB;q=0.9,th;q=0.5")).toBe("en");
    expect(matchAcceptLanguage("ja-JP,ja;q=0.9,th;q=0.4")).toBe("th");
    expect(matchAcceptLanguage("fr-FR,de;q=0.8")).toBeNull();
    expect(matchNavigatorLanguages(["th-TH", "en-US"])).toBe("th");
  });

  it("marks RTL scripts properly in locale registry for Wave-2 expansion", () => {
    expect(LOCALE_METADATA.ar.dir).toBe("rtl");
    expect(LOCALE_METADATA.he.dir).toBe("rtl");
    expect(LOCALE_METADATA.en.dir).toBe("ltr");
    expect(LOCALE_METADATA.th.dir).toBe("ltr");
  });
});
