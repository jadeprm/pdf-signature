# Changelog

## [0.2.0] — Phase 2: Database, Auth, R2 Storage & Request Composer
- Added Drizzle ORM schema (`src/db/schema.ts`) and checked-in SQL migration (`drizzle/0000_nifty_xorn.sql`) enforcing Section 10 DB budget (metadata-only Postgres, zero `bytea`, R2-only binaries, `inet` IPs, 200-char user agents, 1 KB audit meta cap, CHECK-constrained text enums, minimal targeted indexes).
- Integrated Better Auth (`Google` OAuth + `Email Magic Link`) with Resend + React Email transactional templates (Thai + English, zero ads, prominent verified sender email, verification tip, abuse report & reminder unsubscribe links).
- Built Cloudflare R2 S3-compatible presigned upload/download layer (`src/lib/storage/r2.ts`) so PDFs upload browser → R2 directly with server-side validation (`%PDF-`, size, page count, SHA-256).
- Added Cloudflare Turnstile verification, Postgres-backed rate limiter, daily (5) & monthly (30) quotas, and anti-phishing plain-text message filter.
- Built `/th/login`, `/en/login`, and multi-recipient request composer `/dashboard/new` reusing `PlacementEditor`.

## [0.1.0] — Phase 1: Client-Side Self-Sign PDF Editor
- Scaffolded standalone Next.js App Router (TypeScript strict, Tailwind CSS, shadcn/ui, Vitest, Playwright).
- Added Thai-first + English i18n dictionaries, self-hosted fonts (`Sarabun`, `Charm`, `Mali`, `Dancing Script`), and configurable `[BRAND]` / `[DOMAIN]` constants.
- Built `/th/sign-pdf` and `/en/sign-pdf` dropzone with `%PDF-` magic-byte check, 25 MB / 200-page / encrypted PDF validation, IndexedDB handoff, and full-page navigation to ad-free `/editor`.
- Built client-side PDF editor: lazy page thumbnails (horizontal strip on phone), zoom & pinch-zoom, right options panel (bottom sheet on phone), 6 field types, pointer drag/resize with signature aspect lock, selection toolbar (delete/duplicate/apply-all), snap guides, undo/redo stack, and `pdfjs` text-layer ghost box auto-suggest.
- Built 3-tab signature/initials modal (draw via `signature_pad`, type with Thai handwriting fonts, upload with near-white background removal & auto-trim) saving 3x transparent PNGs to IndexedDB.
- Implemented rotation- & CropBox-aware PDF flattening (`pdf-lib` + 3x canvas PNG for Thai text) verified by pixel-level unit tests and desktop/phone Playwright e2e tests.
