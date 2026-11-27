import { describe, expect, it, afterEach } from "vitest";
import { resolveSiteUrl } from "@/config/site";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("P0-2: production site URL resolution & zero-localhost SEO output", () => {
  const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (prevSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
  });

  it("prefers NEXT_PUBLIC_SITE_URL", () => {
    expect(
      resolveSiteUrl({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://sealdee.com/",
        VERCEL_PROJECT_PRODUCTION_URL: "pdf-signature-three.vercel.app",
      } as unknown as NodeJS.ProcessEnv)
    ).toBe("https://sealdee.com");
  });

  it("falls back to https://VERCEL_PROJECT_PRODUCTION_URL on Vercel", () => {
    expect(
      resolveSiteUrl({
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "pdf-signature-three.vercel.app",
      } as unknown as NodeJS.ProcessEnv)
    ).toBe("https://pdf-signature-three.vercel.app");
  });

  it("throws in production builds if NEXT_PUBLIC_SITE_URL points to localhost", () => {
    expect(() =>
      resolveSiteUrl({
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      } as unknown as NodeJS.ProcessEnv)
    ).toThrow(/localhost/i);
  });

  it("produces zero localhost URLs in /th, /en metadata, sitemap.xml, and robots.txt", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sealdee.com";

    const enMeta = buildLocalizedMetadata({
      locale: "en",
      subpath: "",
      title: "Home",
      description: "Desc",
    });
    const thMeta = buildLocalizedMetadata({
      locale: "th",
      subpath: "",
      title: "หน้าแรก",
      description: "รายละเอียด",
    });
    const robotsOut = robots();
    const sitemapOut = sitemap();

    const serialized = JSON.stringify({ enMeta, thMeta, robotsOut, sitemapOut });
    expect(serialized).not.toContain("localhost");
    expect(serialized).not.toContain("127.0.0.1");
    expect(enMeta.alternates?.canonical).toBe("https://sealdee.com/en");
    expect(thMeta.alternates?.canonical).toBe("https://sealdee.com/th");
    expect(robotsOut.sitemap).toBe("https://sealdee.com/sitemap.xml");
  });
});
