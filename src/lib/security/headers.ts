const NO_AD_PREFIXES = [
  "/editor",
  "/s/",
  "/dashboard",
  "/admin",
  "/api/",
  "/th/login",
  "/en/login",
];

export function isNoAdRoute(pathname: string): boolean {
  return NO_AD_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

/**
 * Builds route-aware security headers:
 * - Tighter CSP on private/app/no-ad routes (zero AdSense/Google ad origins).
 * - Narrowly allowlisted AdSense/CMP CSP only on marketing content routes.
 * - HSTS, frame-ancestors 'none', nosniff, strict Referrer-Policy everywhere.
 */
export function buildSecurityHeaders(pathname: string): Record<string, string> {
  const noAd = isNoAdRoute(pathname);
  const isDev = process.env.NODE_ENV !== "production";

  const scriptSrc = noAd
    ? [
        "'self'",
        "'unsafe-inline'",
        ...(isDev ? ["'unsafe-eval'"] : []),
        "https://challenges.cloudflare.com",
      ]
    : [
        "'self'",
        "'unsafe-inline'",
        ...(isDev ? ["'unsafe-eval'"] : []),
        "https://challenges.cloudflare.com",
        "https://pagead2.googlesyndication.com",
        "https://fundingchoicesmessages.google.com",
        "https://ep1.adtrafficquality.google",
        "https://ep2.adtrafficquality.google",
      ];

  const frameSrc = noAd
    ? ["'self'", "https://challenges.cloudflare.com"]
    : [
        "'self'",
        "https://challenges.cloudflare.com",
        "https://googleads.g.doubleclick.net",
        "https://tpc.googlesyndication.com",
        "https://fundingchoicesmessages.google.com",
      ];

  const connectSrc = noAd
    ? [
        "'self'",
        "blob:",
        "https://*.r2.cloudflarestorage.com",
        "https://challenges.cloudflare.com",
      ]
    : [
        "'self'",
        "blob:",
        "https://challenges.cloudflare.com",
        "https://pagead2.googlesyndication.com",
        "https://googleads.g.doubleclick.net",
        "https://fundingchoicesmessages.google.com",
        "https://ep1.adtrafficquality.google",
        "https://ep2.adtrafficquality.google",
      ];

  const imgSrc = noAd
    ? ["'self'", "data:", "blob:"]
    : [
        "'self'",
        "data:",
        "blob:",
        "https://pagead2.googlesyndication.com",
        "https://googleads.g.doubleclick.net",
        "https://tpc.googlesyndication.com",
      ];

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    `frame-src ${frameSrc.join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}
