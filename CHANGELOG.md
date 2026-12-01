# Changelog

## [2.1.0] — On-Device PDF Tools Suite (14 Browser-Only Tools)
- **Tools Platform & Privacy Architecture:** Added unified registry (`src/lib/pdf-tools/registry.ts`), IndexedDB handoff (`playdf-tools-v1`) with full-page navigation into ad-free `/editor/[tool]`, dedicated Web Worker runner (`tools.worker.ts`), localized tools hub (`/[lang]/pdf-tools`), and 14 draft landing pages across all 9 locales (360 verified i18n keys).
- **Core Page & Compression Tools (Zero Deps):** Added Compress PDF (DPI/JPEG image XObject recompression preserving text/vectors/`/Rotate`/`CropBox`), Merge PDF, Split PDF (ranges incl. CJK/Arabic separators + every N), Rotate PDF, and Organize Pages (reorder, delete, duplicate, rotate, blank page).
- **Image, Watermark & Localized Numbering Tools (Zero Deps):** Added PDF to Images (72/150/300 DPI JPG/PNG + pure TS STORE ZIP builder), Images to PDF (EXIF orientation + A4/Letter/Fit + margins), Watermark PDF (browser-canvas PNG embed for complex scripts or image stamp, opacity, angle, tile/corners, page ranges), and Page Numbers (5 numeral systems: `latin`, `thai`, `deva`, `beng`, `arabext`).
- **Security, OCR & Office Extraction Tools:** Added Protect PDF (AES-256) and Unlock PDF (valid password required) via self-hosted `@neslinesli93/qpdf-wasm`, OCR to searchable PDF (`eng`, `tha`, `eng+tha`) via self-hosted `tesseract.js` + `public/ocr/lang/*.traineddata.gz`, and zero-dep OOXML PDF to Word (`.docx`) and PDF to Excel (`.xlsx`).
- **Security Hardening:** Fixed `isNoAdRoute()` to cover all localized `/<locale>/login` and `/attest` routes; scoped `'wasm-unsafe-eval'` strictly to `/editor/*` and static `/qpdf/*` + `/ocr/*` assets while keeping `connect-src 'self' blob:` and zero ad hosts.

## [2.0.0] — `playdf` Brand Rollout, 7 Asian Locales, Country Features & Local SEO
- **Part A — Brand Rollout (`playdf`):**
  - Rolled out `DESIGN.md` tokens (`ink`, `avion`, `air`, `air-deep`, `envelope`, `stamp`, `white`) across all app, dashboard, signing, login, admin, error, 404, and marketing tool surfaces in Operate-mode quiet (with a 6px `.par-avion` trust bar at the top of `/s/[token]`).
  - Rebranded React Email templates with hosted `public/brand/playdf-mark.png`, 6px Par Avion top bar, ink/avion palette, and prominent verified sender email.
  - Migrated consent keys (`sealdee_consent_v2` → `playdf_consent_v2` one-time migration deleting old keys), custom events (`playdf:*`), proxy headers (`x-playdf-*`), and locale cookie (`playdf_locale` with `sealdee_locale` fallback).
  - Removed all leftover legacy brand strings outside historical `CHANGELOG.md` entries and enforced CI leak checks.
- **Part B — 7 Asian Draft Locales (`hi`, `bn`, `ur` RTL, `zh-Hans`, `zh-Hant`, `ja`, `ko`):**
  - Added per-locale feature flag (`NEXT_PUBLIC_LOCALES_ENABLED`, default `en,th`), per-locale sitemaps (`/sitemaps/[locale]`), hreflang alternates, and crawler-safe `Accept-Language` banner (including Naver `Yeti` & Baidu).
  - Added conditional self-hosted fonts for Devanagari, Bengali, and Urdu (Nastaliq headings + Naskh body) and pure system font stacks for CJK, with full RTL logical CSS (`dir="rtl"` on `ur`, strictly `dir="ltr"` on PDF canvases).
  - Added native numerals (`deva`, `beng`, `arabext`), regional calendars (`indian`, approximate `hijri_umalqura`/`hijri_civil`, `cn_lunar`, `kr_dangi`, `jp_reiwa`, `roc`, `th`), and Bangladesh's revised Bangla calendar (Bangabda), plus server-side complex-script text-to-PNG shaping (`@napi-rs/canvas`) for PDF flattening and audit trails.
- **Part C — Country Features & DB Migration (`drizzle/0001_country_fields.sql`):**
  - Added `place`, `seal` (with red/blue/auto ink isolation & opacity), and `thumb` (print-only labelled box, zero biometric capture) field kinds and multi-script auto-suggest across EN/TH/HI/BN/UR/ZH/JA/KO.
  - Built 100% on-device South Asian attestation workflows (`/attest`): India Self-Attest + manual Aadhaar blackout helper (zero OCR, zero upload), Pakistan bilingual EN/UR CNIC layout, and Bangladesh `"সত্যায়িত"` NID layout.
  - Built East Asian seal workflows: personal name-seal generator (`認印`, Chinese square personal seal without 篆书, Korean `도장`), contiguous cross-page seal slicing (`骑缝章`/`割印`/`간인`) with right-edge preview, and Japan `決裁欄`/`稟議` approval stamp box groups bound sequentially in `/dashboard/new`.
  - Added zero-SDK per-market messaging share dialog (WhatsApp, LINE, WeChat on-device QR, KakaoTalk plain link, Telegram, imo).
- **Part D — Local SEO (All `draft: true` Pending Native & Legal Review):**
  - Added keyword research for all 9 locales (`content/keywords/*.md`), search engine verification meta tags (Google, Naver, Baidu), per-locale RSS 2.0 feeds (`/[lang]/guides/rss.xml`), 31 country tool landing pages (`/[lang]/tools/[slug]`), 11 client-side fill-and-sign templates (`/[lang]/templates/[slug]`), and 21 original local guides across the 7 new Asian locales.

## [1.1.0] — Launch-Readiness Fix Pass (P0, P1, P2)
- **P0 (Launch Blockers):**
  - Added Zod server env validation (`src/lib/env.ts`, `src/instrumentation.ts`), `GET /api/health` (`{ ok, db, storage, email }`), clean `401`/`503` error boundaries on `/api/auth/*` and `/api/documents`, exclusive Dashboard error vs empty state, and server-side `/dashboard*` & `/admin*` redirects to `/<locale>/login?next=...` (same-origin validated).
  - Resolved canonical site URL from `NEXT_PUBLIC_SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` (throwing in production builds if `localhost`), and added `metadataBase` in `src/app/layout.tsx`.
  - Removed Turnstile dev-mode UI badge, restricted dev bypass strictly to `NODE_ENV !== "production"`, and enforced fail-closed server-side Turnstile verification on magic-link auth, send, and contact endpoints.
  - Replaced `[BRAND]`/`[DOMAIN]` defaults with `BRAND_NAME="Sealdee"` / `BRAND_DOMAIN="sealdee.com"`, gated review markers behind `SHOW_REVIEW_MARKERS=true`, auto-drafted pages with remaining markers in production, cleaned footer/audit disclaimers, and added `npm run check:placeholders`.
- **P1 (International, Consent, SEO & Security Hardening):**
  - Switched default locale and `x-default` to `en`, updated `/` to honor cookie + `Accept-Language` for humans while serving `/en` to crawlers, localized all page titles (`/th/login`, `/en/login`), and globalized EN feature copy.
  - Upgraded consent system: Consent Mode v2 defaults denied before tags, Google Funding Choices CMP loader for EEA/UK/CH, Global Privacy Control (`Sec-GPC` / `navigator.globalPrivacyControl`) auto-opt-out, 3-button banner (`Accept all`, `Necessary only`, `Settings` modal), and footer `Cookie settings` button.
  - Expanded bilingual homepage (`draft: true` pending review) with 3-step guide, Self-Sign vs Request comparison table, privacy architecture, 7 FAQs, guide links, `Organization`/`WebSite`/`FAQPage` JSON-LD with `inLanguage`, dynamic sitemap, and `npm run content:status`.
  - Added global HSTS in `next.config.ts`, stripped wildcard HTML CORS, upgraded to per-request nonce + `'strict-dynamic'` CSP (zero `'unsafe-inline'` in production `script-src`; `/editor` `connect-src 'self' blob:` only), and added `public/.well-known/security.txt`.
- **P2 (Editor Quality, Performance & Mobile QA):**
  - Rewrote auto-suggest (`src/lib/pdf/auto-suggest.ts`) using full viewport affine transforms for `/Rotate 0/90/180/270` + `CropBox`, anchoring signature/date ghosts to trailing underlines (never covering labels), detecting `(........)` parenthesized name lines, and adding Thai cues (`ลงชื่อ`, `ลงนาม`, `ผู้อนุมัติ`, `ผู้ขออนุญาต`).
  - Tightened transparent margin trimming (`src/lib/signature/image-clean.ts`) across drawn, typed, and uploaded signatures while preserving aspect ratio.
  - Lazy-loaded `pdf-lib`, `PlacementEditor`, `SignatureModal`, `signature_pad`, and scoped handwriting fonts to `(app)` routes, removing Radix Dialog from the marketing consent banner (landing JS reduced from ~1,045 KB raw → ~560 KB raw / <150 KB Brotli; `/editor` empty-state JS reduced by ~69% with zero `pdf.worker` load until a file is chosen).
  - Added iPhone 13 & Pixel 7 Playwright profiles and `tests/e2e/mobile-qa.spec.ts` verifying zero horizontal overflow, ≥44px tap targets, touch signature drawing, pinch-zoom, and `/Rotate 90` regression.

## [1.0.0] — Phase 5: Security Hardening, Abuse Moderation, `/admin/stats` & Deployment Docs
- Added route-aware strict CSP & security headers (`src/proxy.ts`, `src/lib/security/headers.ts`): zero AdSense origins on no-ad routes, HSTS, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `nosniff`.
- Added abuse reporting (`/api/abuse`) with configurable auto-suspension after N reports, allowlisted `/admin` moderation console (review reports, suspend/unsuspend users, block/unblock email domains), and `/admin/stats` (`pg_total_relation_size`, row counts, 70% `DB_SIZE_LIMIT_MB` warning).
- Added ad-free `not-found.tsx` and `error.tsx` without stack trace leaks.
- Added security header tests, brand-isolation scan test, abuse/stats integration tests, and admin/header e2e tests.
- Finalized `README.md` with complete env var table, R2 CORS, Resend DNS (SPF/DKIM/DMARC), measured Postgres storage bytes/doc, AdSense CMP setup, Vercel Pro commercial note + alternatives, and full pre-launch review checklist.

## [0.4.0] — Phase 4: Policy-Safe AdSense, Bilingual SEO, Tool Landing Pages & MDX Guides
- Added policy-safe `<AdSlot>` (fixed min-height CLS < 0.1, `โฆษณา / Advertisement` label, ≥150px clearance, lazy load, dev placeholder, suppressed on `draft: true`), `<ConsentAndAdSenseScripts>` (Consent Mode v2 defaults + Google CMP), `<PdpaCookieBanner>`, `/ads.txt`, `/robots.txt`, and `/sitemap.xml` (strictly excluding `draft: true`).
- Built bilingual `hreflang`/canonical SEO metadata helpers, dynamic Open Graph image, `SoftwareApplication` & `FAQPage` JSON-LD.
- Authored 4 bilingual tool landing pages (600+ words each + FAQ): `/sign-pdf`, `/request-signatures`, `/approve-documents`, `/add-date-name-pdf`.
- Authored 6 bilingual MDX starter guides (`content/guides/{th,en}/*.mdx`) and all required info/legal pages (`about`, `contact` + Turnstile, `privacy`, `terms`, `cookies`, `security`, `faq`) marked `draft: true` with `"รอตรวจโดยเจ้าของเว็บ"` banner and `[[LEGAL REVIEW]]` / `[[REVIEW]]` placeholders.
- Added `tests/e2e/adsense-policy.spec.ts` verifying zero AdSense on private/404/draft pages and draft exclusion from sitemap.

## [0.3.0] — Phase 3: Recipient Signing, Server Audit Trail, Dashboard & Retention Cron
- Added subsetted `TH Sarabun New` font module (`src/lib/fonts/sarabun.ts`) and `pdfkit`-backed Thai-safe server flattening & `"ประวัติการลงนาม"` audit page (`src/lib/pdf/server-flatten.ts`, `src/lib/pdf/audit-page.ts`).
- Built public recipient signing & approval flow `/s/[token]` (zero ads, `noindex`, prominent verified sender email, guided "ถัดไป", 3-tab signature pad uploading PNGs strictly to R2, optional email OTP, required consent checkbox, decline with reason, single-use token invalidation).
- Built owner dashboard `/dashboard`, detail timeline & actions `/dashboard/[id]` (resend, edit email before act, void, original/final/audit downloads), and PDPA account deletion `/dashboard/settings`.
- Built daily maintenance cron `/api/cron/maintenance` + `vercel.json` (reminders, expiry, token hash clearing, rate_limits/sessions/verifications/OTPs cleanup, 3-day deletion warnings, R2-first purge + 1-year compact `audit_summaries`, DB size 70% warning).
- Added integration tests (`request-flow.test.ts`, `db-budget.test.ts` with zero `bytea` / >10 KB guard & 100-doc byte benchmark) and Phase 3 Playwright desktop/phone e2e tests.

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
