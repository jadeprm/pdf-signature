import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const base = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const privatePaths = ["/s/", "/editor", "/dashboard", "/admin", "/api/"];

  return {
    rules: [
      {
        userAgent: "Mediapartners-Google",
        allow: ["/th/", "/en/"],
        disallow: privatePaths,
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: privatePaths,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
