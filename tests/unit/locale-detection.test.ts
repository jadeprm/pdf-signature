import { describe, expect, it } from "vitest";
import { ALL_SUPPORTED_LOCALES, getEnabledLocales } from "@/config/site";
import { isSearchCrawler, matchAcceptLanguage } from "@/lib/i18n/locales";

describe("Locale detection, feature flag, and crawler safety", () => {
  it("recognizes search engine crawlers including Google, Bing, Naver Yeti, and Baidu", () => {
    expect(isSearchCrawler("Googlebot/2.1")).toBe(true);
    expect(isSearchCrawler("Mediapartners-Google")).toBe(true);
    expect(isSearchCrawler("Mozilla/5.0 (compatible; Yeti/1.1; +http://naver.me/spd)")).toBe(true);
    expect(isSearchCrawler("Baiduspider/2.0")).toBe(true);
    expect(isSearchCrawler("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(false);
  });

  it("matches Accept-Language with q-values and distinguishes zh-Hans vs zh-Hant", () => {
    expect(matchAcceptLanguage("th-TH,th;q=0.9,en;q=0.5", ["en", "th"])).toBe("th");
    expect(matchAcceptLanguage("en-GB;q=0.8,th;q=0.9", ["en", "th"])).toBe("th");
    expect(matchAcceptLanguage("zh-CN,zh;q=0.9", ALL_SUPPORTED_LOCALES)).toBe("zh-Hans");
    expect(matchAcceptLanguage("zh-SG", ALL_SUPPORTED_LOCALES)).toBe("zh-Hans");
    expect(matchAcceptLanguage("zh-TW,zh;q=0.9", ALL_SUPPORTED_LOCALES)).toBe("zh-Hant");
    expect(matchAcceptLanguage("zh-HK", ALL_SUPPORTED_LOCALES)).toBe("zh-Hant");
    expect(matchAcceptLanguage("ur-PK,ur;q=0.9", ALL_SUPPORTED_LOCALES)).toBe("ur");
    expect(matchAcceptLanguage("hi-IN", ALL_SUPPORTED_LOCALES)).toBe("hi");
    expect(matchAcceptLanguage("bn-BD", ALL_SUPPORTED_LOCALES)).toBe("bn");
    expect(matchAcceptLanguage("ja-JP", ALL_SUPPORTED_LOCALES)).toBe("ja");
    expect(matchAcceptLanguage("ko-KR", ALL_SUPPORTED_LOCALES)).toBe("ko");
    expect(matchAcceptLanguage("fr-FR", ["en", "th"])).toBeNull();
  });

  it("gates enabled locales behind NEXT_PUBLIC_LOCALES_ENABLED and always keeps en", () => {
    expect(getEnabledLocales({} as NodeJS.ProcessEnv)).toEqual(["en", "th"]);
    expect(
      getEnabledLocales({ NEXT_PUBLIC_LOCALES_ENABLED: "th" } as unknown as NodeJS.ProcessEnv)
    ).toEqual(["en", "th"]);
    expect(
      getEnabledLocales({ NEXT_PUBLIC_LOCALES_ENABLED: "all" } as unknown as NodeJS.ProcessEnv)
    ).toContain("en");
  });
});
