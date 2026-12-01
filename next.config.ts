import type { NextConfig } from "next";
import path from "node:path";

const GLOBAL_SECURITY_HEADERS = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pdfkit", "@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/api/sign/**": ["./node_modules/pdfkit/js/standard-fonts/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: GLOBAL_SECURITY_HEADERS,
      },
      {
        source: "/ocr/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob:; worker-src 'self' blob:",
          },
        ],
      },
      {
        source: "/qpdf/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob:",
          },
        ],
      },
    ];
  },
  turbopack: {
    root: path.resolve(__dirname),
    resolveAlias: {
      fs: { browser: "./src/lib/pdf-tools/empty-browser-stub.ts" },
      path: { browser: "./src/lib/pdf-tools/empty-browser-stub.ts" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
