import { NextResponse, type NextRequest } from "next/server";
import { buildSecurityHeaders, generateCspNonce } from "@/lib/security/headers";
import { isSearchCrawler, matchAcceptLanguage } from "@/lib/i18n/locales";

export function proxy(request: NextRequest) {
  const nonce = generateCspNonce();
  const pathname = request.nextUrl.pathname;
  const securityHeaders = buildSecurityHeaders(pathname, { nonce });

  // Forward nonce & CSP on request headers so Next.js automatically attaches
  // the per-request nonce to framework scripts and Server Components can read x-nonce.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(
    "Content-Security-Policy",
    securityHeaders["Content-Security-Policy"]
  );

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  for (const [k, v] of Object.entries(securityHeaders)) {
    response.headers.set(k, v);
  }

  // Never send wildcard CORS on HTML pages
  response.headers.delete("Access-Control-Allow-Origin");

  // Never auto-redirect search crawlers based on Accept-Language
  const ua = request.headers.get("user-agent");
  if (isSearchCrawler(ua)) {
    response.headers.set("x-playdf-crawler", "1");
  } else {
    const suggested = matchAcceptLanguage(request.headers.get("accept-language"));
    if (suggested) {
      response.headers.set("x-playdf-suggested-locale", suggested);
    }
  }

  // Forward Global Privacy Control signal
  if (request.headers.get("sec-gpc") === "1") {
    response.headers.set("x-playdf-gpc", "1");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|pdf\\.worker\\.min\\.mjs|qpdf/|ocr/|\\.well-known/).*)",
  ],
};
