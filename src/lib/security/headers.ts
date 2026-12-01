const NO_AD_PREFIXES = [
  "/editor",
  "/s/",
  "/dashboard",
  "/admin",
  "/api/",
  "/attest",
];

/** `/<any-locale>/login` (en, th, hi, bn, ur, zh-Hans, zh-Hant, ja, ko, …). */
const LOCALIZED_LOGIN = /^\/[A-Za-z]{2,3}(?:-[A-Za-z]{2,4})?\/login(?:\/|$)/;

export function isNoAdRoute(pathname: string): boolean {
  return (
    LOCALIZED_LOGIN.test(pathname) ||
    NO_AD_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(prefix)
    )
  );
}

export function isEditorRoute(pathname: string): boolean {
  return pathname === "/editor" || pathname.startsWith("/editor/");
}

export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Builds route-aware security headers with nonce-based CSP (`'strict-dynamic'`):
 * - No `'unsafe-inline'` in `script-src` in production.
 * - `/editor`: zero ad domains and `connect-src 'self' blob:` only (backing the
 *   zero-network self-sign privacy guarantee).
 * - `/s/*`, `/dashboard`, `/admin`, `/login`: zero ad domains; `connect-src`
 *   allows only `'self' blob:`, R2 presigned uploads, and Cloudflare Turnstile.
 * - Marketing content pages: allow only required AdSense/Google CMP hosts.
 * - Global HSTS, frame-ancestors 'none', nosniff, strict Referrer-Policy.
 */
export function buildSecurityHeaders(
  pathname: string,
  options: { nonce?: string; isDev?: boolean } = {}
): Record<string, string> {
  const noAd = isNoAdRoute(pathname);
  const editorOnly = isEditorRoute(pathname);
  const isDev = options.isDev ?? process.env.NODE_ENV !== "production";
  const nonce = options.nonce || generateCspNonce();

  // In production, use strict nonce + 'strict-dynamic' (zero 'unsafe-inline' in script-src).
  // In local dev, Next.js Fast Refresh / dev overlay requires 'unsafe-eval' and 'unsafe-inline'.
  const scriptSrc = isDev
    ? [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        ...(noAd
          ? ["https://challenges.cloudflare.com"]
          : [
              "https://challenges.cloudflare.com",
              "https://pagead2.googlesyndication.com",
              "https://fundingchoicesmessages.google.com",
              "https://ep1.adtrafficquality.google",
              "https://ep2.adtrafficquality.google",
            ]),
      ]
    : [
        "'self'",
        `'nonce-${nonce}'`,
        "'strict-dynamic'",
        ...(editorOnly
          ? ["'wasm-unsafe-eval'"]
          : noAd
            ? ["https://challenges.cloudflare.com"]
            : [
                "https://challenges.cloudflare.com",
                "https://pagead2.googlesyndication.com",
                "https://fundingchoicesmessages.google.com",
                "https://ep1.adtrafficquality.google",
                "https://ep2.adtrafficquality.google",
              ]),
      ];

  const frameSrc = editorOnly
    ? ["'self'"]
    : noAd
      ? ["'self'", "https://challenges.cloudflare.com"]
      : [
          "'self'",
          "https://challenges.cloudflare.com",
          "https://googleads.g.doubleclick.net",
          "https://tpc.googlesyndication.com",
          "https://fundingchoicesmessages.google.com",
        ];

  const connectSrc = editorOnly
    ? ["'self'", "blob:"]
    : noAd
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
