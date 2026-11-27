import { NextResponse, type NextRequest } from "next/server";
import { buildSecurityHeaders } from "@/lib/security/headers";
import { isSearchCrawler, matchAcceptLanguage } from "@/lib/i18n/locales";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const headers = buildSecurityHeaders(request.nextUrl.pathname);
  for (const [k, v] of Object.entries(headers)) {
    response.headers.set(k, v);
  }

  // Never auto-redirect search crawlers based on Accept-Language
  const ua = request.headers.get("user-agent");
  const crawler = isSearchCrawler(ua);
  if (crawler) {
    response.headers.set("x-sealdee-crawler", "1");
  } else {
    const suggested = matchAcceptLanguage(request.headers.get("accept-language"));
    if (suggested) {
      response.headers.set("x-sealdee-suggested-locale", suggested);
    }
  }

  // Forward Global Privacy Control signal for SSR awareness
  if (request.headers.get("sec-gpc") === "1") {
    response.headers.set("x-sealdee-gpc", "1");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|pdf\\.worker\\.min\\.mjs).*)",
  ],
};
