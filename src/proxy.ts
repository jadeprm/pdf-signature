import { NextResponse, type NextRequest } from "next/server";
import { buildSecurityHeaders } from "@/lib/security/headers";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const headers = buildSecurityHeaders(request.nextUrl.pathname);
  for (const [k, v] of Object.entries(headers)) {
    response.headers.set(k, v);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|pdf\\.worker\\.min\\.mjs).*)",
  ],
};
