# playdf — Free On-Device PDF Toolkit & Signing Website

Standalone, international-first (`en` default + `th`, plus 7 draft Asian locales), ad-supported public web application for:
1. **On-device PDF tools suite (14 tools + self-sign, 100% in-browser, no account):** Compress, merge, split, rotate, organize pages, PDF to images (ZIP), images to PDF, watermark (complex-script safe), localized page numbers (5 numeral systems), AES-256 protect, password unlock, OCR to searchable PDF (`eng` + `tha`), PDF to Word (`.docx`), PDF to Excel (`.xlsx`), and self-sign. Zero file bytes leave the device, zero database rows are created, and zero ad scripts run on `/editor*`.
2. **Multi-recipient signature & approval requests:** Email invitations (up to 10 recipients: `signer`, `approver`, `cc`), parallel or sequential order, optional email OTP, guided signing on `/s/[token]` (no account, no ads), server-side PDF flattening with complex-script audit trail page, owner dashboard, and automatic retention cleanup.

Brand and domain are controlled via config constants in [`src/config/site.ts`](src/config/site.ts) (`BRAND_NAME` default `"playdf"` and `BRAND_DOMAIN` default `"playdf.app"`).

---

## On-Device PDF Tools Suite

All tools are registered in [`src/lib/pdf-tools/registry.ts`](src/lib/pdf-tools/registry.ts), listed on `/[lang]/pdf-tools`, have localized landing pages (`draft: true` via `TOOL_LANDING_DRAFT` in [`src/lib/pdf-tools/landing-copy.ts`](src/lib/pdf-tools/landing-copy.ts) until reviewed), and run inside ad-free `/editor/<tool>` workspaces (limit: 150 MB / 2,000 pages):

| Tool | Landing Route | Workspace Route | Engine & Notes |
| --- | --- | --- | --- |
| Compress PDF | `/[lang]/compress-pdf` | `/editor/compress` | Pure TS + `pdf-lib` + `OffscreenCanvas` (Light 200 DPI / Balanced 150 DPI / Strong 96 DPI; preserves text/vectors/`/Rotate`/`CropBox`) |
| Merge PDF | `/[lang]/merge-pdf` | `/editor/merge` | Pure `pdf-lib` page copy (no re-rendering) |
| Split PDF | `/[lang]/split-pdf` | `/editor/split` | Page ranges (`1-3, 5, 8-` incl. CJK/Arabic separators) or every N pages |
| Rotate PDF | `/[lang]/rotate-pdf` | `/editor/rotate` | Per-page or bulk ±90° `/Rotate` update |
| Organize pages | `/[lang]/organize-pdf` | `/editor/organize` | Reorder, delete, duplicate, rotate, insert blank pages |
| PDF to images | `/[lang]/pdf-to-images` | `/editor/pdf-to-images` | `pdf.js` 72/150/300 DPI JPG/PNG + zero-dep STORE ZIP (`zip.ts`) |
| Images to PDF | `/[lang]/images-to-pdf` | `/editor/images-to-pdf` | JPG/PNG → PDF with EXIF orientation parser, A4/Letter/Fit, margins |
| Watermark PDF | `/[lang]/watermark-pdf` | `/editor/watermark` | Text (browser canvas PNG embed for complex scripts) or image stamp, opacity, angle, 6 positions incl. tile, page ranges |
| Page numbers | `/[lang]/page-numbers-pdf` | `/editor/page-numbers` | 6 positions, format presets, start number, 5 numeral scripts (`latin`, `thai`, `deva`, `beng`, `arabext`) |
| Protect PDF | `/[lang]/protect-pdf` | `/editor/protect` | `@neslinesli93/qpdf-wasm` (ISC / qpdf Apache-2.0), AES-256 encryption, print/copy toggles |
| Unlock PDF | `/[lang]/unlock-pdf` | `/editor/unlock` | `@neslinesli93/qpdf-wasm`, always requires valid password (never bypasses encryption) |
| OCR PDF | `/[lang]/ocr-pdf` | `/editor/ocr` | `tesseract.js` (Apache-2.0) with self-hosted `eng` & `tha` traineddata under `public/ocr/lang/`; outputs searchable PDF + `.txt` |
| PDF to Word | `/[lang]/pdf-to-word` | `/editor/pdf-to-word` | Zero-dep OOXML `.docx` builder (`ooxml.ts` + `zip.ts`) via `pdf.js` text extraction (limited fidelity on complex/scanned layouts) |
| PDF to Excel | `/[lang]/pdf-to-excel` | `/editor/pdf-to-excel` | Zero-dep OOXML `.xlsx` builder (`ooxml.ts` + `zip.ts`), 1 sheet per page, numeric cell typing (limited fidelity on complex/scanned tables) |

### Privacy, CSP & Out-of-Scope Notes
- **Zero uploads & strict CSP:** `/editor/*` enforces `connect-src 'self' blob:`, `worker-src 'self' blob:`, `'wasm-unsafe-eval'` in production `script-src`, and zero ad origins. Picking a file on a landing page hands bytes over through IndexedDB (`playdf-tools-v1`) and performs a full navigation (`window.location.assign`) so no marketing script survives into `/editor/*`.
- **Self-hosted WASM/OCR assets:** `npm run postinstall` (`scripts/copy-tool-assets.mjs`) copies `pdf.worker.min.mjs`, `qpdf.wasm`, `tesseract.js` worker, and LSTM WASM cores into `public/`. `public/ocr/lang/{eng,tha}.traineddata.gz` are committed so OCR never contacts external CDNs.
- **Why Word/Excel → PDF is out of scope:** Faithful Office-to-PDF layout rendering requires a full office layout engine (e.g. headless LibreOffice or multi-hundred-MB WASM) and cannot run reliably in a fast, private browser tab; users should use their word processor/spreadsheet app's built-in **Export / Print to PDF**.

---

## Local Development Setup

### Prerequisites
- Node.js 22+
- PostgreSQL 15+ (local Postgres or Neon Postgres)

### Commands
```bash
npm install
cp .env.example .env.local
# Create local DBs (for Homebrew Postgres):
createdb pdf_sign_dev
createdb pdf_sign_test

# Apply checked-in Drizzle SQL migrations:
DATABASE_URL=postgres://localhost:5432/pdf_sign_dev npx drizzle-kit migrate
DATABASE_URL=postgres://localhost:5432/pdf_sign_test npx drizzle-kit migrate

# Run dev server:
npm run dev
```

### Verification Commands
```bash
npm run check:i18n         # CI check: zero missing/extra keys & valid ICU across locales
npm run check:placeholders # CI check: zero [BRAND]/[[REVIEW]] leaks in public HTML + warning report
npm run content:status     # Prints every page/guide with draft flag, word count & remaining markers
npm run lint               # ESLint
npm run typecheck          # TypeScript strict (tsc --noEmit)
npm run test:unit          # Vitest unit tests (rotations+CropBox, auto-suggest 0/90/180/270, trim, CSP, GPC, env, Turnstile)
npm run test:integration   # Vitest Postgres integration tests (lifecycle, decline, expiry, DB budget & 100-doc benchmark)
npm run test:e2e           # Playwright desktop (1280px), iPhone 13 (390px), and Pixel 7 (412px) suite
npm run build              # Production Next.js build
```

---

## Deploy to Vercel Checklist (Environment Variables)

Set every variable below in **Vercel Project → Settings → Environment Variables** before enabling accounts/requests in production. Verify live health at `GET /api/health` (`{ ok, db, storage, email }`).

| Variable | Required | One-line Explanation |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical public `https://` origin (falls back to `https://$VERCEL_PROJECT_PRODUCTION_URL`; production build throws on `localhost`) |
| `NEXT_PUBLIC_LOCALES_ENABLED` | Optional | Comma-separated active locales (default `en,th`; set `all` in staging to preview draft Asian locales `hi,bn,ur,zh-Hans,zh-Hant,ja,ko`) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | Google Search Console HTML verification meta token |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | Optional | Naver Search Advisor `naver-site-verification` meta token for Korea (`ko`) |
| `NEXT_PUBLIC_BAIDU_SITE_VERIFICATION` | Optional | Baidu Ziyuan `baidu-site-verification` meta token for Mainland China (`zh-Hans`) |
| `NEXT_PUBLIC_BRAND_NAME` | Optional | Public brand name shown in titles, headers, emails, and OG images (default `playdf`) |
| `NEXT_PUBLIC_SITE_DOMAIN` | Optional | Root domain without scheme used for contact/mail defaults (default `playdf.app`) |
| `MAIL_SUBDOMAIN` | Optional | Dedicated Resend sending subdomain protecting root domain reputation (default `mail.playdf.app`) |
| `DATABASE_URL` | Yes | Neon Postgres (or Postgres 15+) connection string after running `npx drizzle-kit migrate` |
| `DB_DRIVER` | Optional | Set `pg` to force standard `node-postgres` pool instead of Neon HTTP driver |
| `BETTER_AUTH_SECRET` | Yes | 32+ character random secret used by Better Auth to sign session cookies |
| `BETTER_AUTH_URL` | Yes | Public auth callback base URL matching `NEXT_PUBLIC_SITE_URL` |
| `GOOGLE_CLIENT_ID` | Recommended | Google OAuth 2.0 client ID for "Continue with Google" sign-in |
| `GOOGLE_CLIENT_SECRET` | Recommended | Google OAuth 2.0 client secret matching `GOOGLE_CLIENT_ID` |
| `R2_ACCOUNT_ID` | Yes | Cloudflare account ID hosting the private R2 bucket |
| `R2_ACCESS_KEY_ID` | Yes | Cloudflare R2 S3 API access key with object read/write/delete scope |
| `R2_SECRET_ACCESS_KEY` | Yes | Cloudflare R2 S3 API secret key |
| `R2_BUCKET_NAME` | Yes | Private Cloudflare R2 bucket name storing PDFs and signature PNGs |
| `R2_ENDPOINT` | Optional | Custom S3-compatible endpoint override (defaults to `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`) |
| `RESEND_API_KEY` | Yes | Resend API key for sending magic links, signature invites, reminders, and completed copies |
| `MAIL_FROM` | Yes | Verified Resend sender header on your mail subdomain, e.g. `playdf <noreply@mail.playdf.app>` |
| `CONTACT_TO_EMAIL` | Optional | Destination inbox receiving `/contact` submissions (default `support@<domain>`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Yes | Cloudflare Turnstile public site key rendered on login, send, and contact forms |
| `TURNSTILE_SECRET_KEY` | Yes | Cloudflare Turnstile secret key verified server-side (fails closed in production if missing) |
| `CRON_SECRET` | Yes | 16+ char bearer token authorizing daily `/api/cron/maintenance` calls |
| `ADMIN_EMAILS` | Yes | Comma-separated verified admin emails allowed to access `/admin` and `/admin/stats` |
| `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID` | Optional | Google AdSense publisher ID (`ca-pub-...`) enabling `/ads.txt`, Funding Choices CMP, and `<AdSlot>` on published pages |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME` | Optional | AdSense ad unit slot ID for the homepage |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Optional | AdSense ad unit slot ID for tool landing pages |
| `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` | Optional | AdSense ad unit slot ID for guides and FAQ |
| `DAILY_DOC_LIMIT` | Optional | Free-tier daily signature request limit per verified user (default `5`) |
| `MONTHLY_DOC_LIMIT` | Optional | Free-tier monthly signature request limit per verified user (default `30`) |
| `AUTO_SUSPEND_ABUSE_REPORTS` | Optional | Auto-suspend sender account after N abuse reports (default `3`) |
| `DB_SIZE_LIMIT_MB` | Optional | Postgres budget cap in MB triggering 70% warning in cron & `/admin/stats` (default `500`) |
| `SHOW_REVIEW_MARKERS` | Preview only | Set `true` in local/preview ONLY to display `[[REVIEW]]`/`[[LEGAL REVIEW]]` boxes; leave unset/`false` in production |

---

## Cloudflare R2 Bucket CORS (Direct Browser Upload)

Configure CORS on your private R2 bucket so browsers upload PDFs directly to R2 via presigned PUT URLs (never through serverless function bodies):

```json
[
  {
    "AllowedOrigins": ["https://playdf.app"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## DNS Records for Resend Mail Subdomain (`mail.playdf.app`)

Sending transactional email from a dedicated subdomain protects your root domain's deliverability and reputation. Add the records Resend provides for `mail.<domain>`:

| Type | Name | Value |
| --- | --- | --- |
| `MX` | `send.mail` | `feedback-smtp.<region>.amazonses.com` (Priority `10`, exact value from Resend dashboard) |
| `TXT` (SPF) | `send.mail` | `v=spf1 include:amazonses.com ~all` |
| `TXT` (DKIM) | `resend._domainkey.mail` | `p=<public-key-from-resend>` |
| `TXT` (DMARC) | `_dmarc.mail` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@playdf.app` |

---

## Database Storage Budget (Measured)

Postgres stores **metadata only** (enforced by automated test `tests/integration/db-budget.test.ts` — zero `bytea` columns, max payload < 10 KB, `inet` IPs, 200-char user agents, 1 KB audit meta cap, R2-only binaries).

Measured by `tests/integration/db-budget.test.ts` creating **100 full documents** (each with 1 document row, 2 recipients, 3 fields, and 5 audit events):
- **Raw row footprint:** **2,436 bytes / document** (~2.4 KB)
- **Total Postgres relation + indexes (`pg_total_relation_size` delta):** **3,359–4,833 bytes / document**
- **Post-retention archive (`audit_summaries`, 1 year):** ~300 bytes / document after the daily cron deletes R2 files and cascades `documents`/`recipients`/`fields`/`audit_events`.
- **Capacity estimate on 500 MB Neon tier:** ~100,000 active documents simultaneously (or >1,000,000 archived 1-year summaries). Monitor live table sizes at `/admin/stats` (logs warning at 70% of `DB_SIZE_LIMIT_MB`).

---

## Google AdSense & Consent Setup Steps

1. **Site Verification:** Add your domain in Google AdSense and verify ownership. Confirm `https://<domain>/ads.txt` returns `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` after setting `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID`.
2. **Google Certified CMP (EEA / UK / Switzerland):** In AdSense → **Privacy & messaging**, publish a European regulations (GDPR) message. `ConsentAndAdSenseScripts` sets Consent Mode v2 defaults (`denied`, `wait_for_update: 500`), loads Funding Choices (`fundingchoicesmessages.google.com/i/<pubId>?ers=1`), and automatically enforces Global Privacy Control (`Sec-GPC` / `navigator.globalPrivacyControl`).
3. **Non-EEA / Thai PDPA Consent Banner:** Offers **Accept all**, **Necessary only**, and **Settings** (granular ad personalization toggle), reopenable anytime from the footer **Cookie settings** button.
4. **Policy Guardrails Already Built In:**
   - AdSense script and `<AdSlot>` **never** load on `/editor`, `/s/*`, `/dashboard/*`, `/admin/*`, `/en|th/login`, error/404 pages, emails, or any `draft: true` / review-marker page.
   - Picking a PDF on `/en/sign-pdf` or `/th/sign-pdf` uses IndexedDB + full-page navigation (`window.location.assign('/editor')`) so marketing ad scripts never survive into `/editor`.
   - `/editor` enforces `connect-src 'self' blob:` only under strict nonce-based CSP (`'strict-dynamic'`, zero `'unsafe-inline'` in `script-src`).

---

## Hosting & Commercial Use

- **Vercel:** An ad-supported website is **commercial use** under Vercel's terms and requires a **Vercel Pro** plan. `vercel.json` schedules `/api/cron/maintenance` once daily (`0 20 * * *` UTC = 03:00 Asia/Bangkok).
- **Portable Alternatives (zero Vercel-only APIs used):**
  - **Railway / Fly.io / Render / Self-hosted Docker:** Run `npm run build && npm run start` and trigger `POST https://<domain>/api/cron/maintenance` daily with header `Authorization: Bearer $CRON_SECRET` via host cron or GitHub Actions.
  - **Cloudflare Workers:** Deploy via `@opennextjs/cloudflare` + Cloudflare Cron Trigger calling `/api/cron/maintenance`.

---

## Pre-Launch Manual Review Checklist

> **Run `npm run content:status` and `npm run check:placeholders` before flipping any `draft: false` flag.**

- [ ] Set all required Vercel env vars above and confirm `GET /api/health` returns `200 { ok: true, db: true, storage: true, email: true }`.
- [ ] Run `npx drizzle-kit migrate` against production Neon `DATABASE_URL`.
- [ ] Disable Vercel Deployment Protection (SSO) or attach your custom domain when ready for public access.
- [ ] Review all remaining `draft: true` pages (`src/lib/content/mdx.ts` → `PAGE_DRAFT_FLAGS`) and `[[REVIEW]]` / `[[LEGAL REVIEW]]` markers reported by `npm run check:placeholders`.
- [ ] Confirm `/.well-known/security.txt` contact email & expiry date match your production domain.

---

## Asian Locales, Search Engines & Monetization Notes

> `[[VERIFY: current search engine share per country]]`

### Enabling Asian Locales (`NEXT_PUBLIC_LOCALES_ENABLED`)
- All 7 new Asian locales (`hi`, `bn`, `ur`, `zh-Hans`, `zh-Hant`, `ja`, `ko`) ship in **`draft: true`** mode (excluded from sitemaps, `noindex`, zero ads) and disabled by default (`NEXT_PUBLIC_LOCALES_ENABLED=en,th`).
- To preview in staging or enable individual locales after native-speaker review, set `NEXT_PUBLIC_LOCALES_ENABLED=en,th,ja` (or `all`).
- Architecture is ready for `id`, `vi`, `ms`, `ta`, `te` next with zero routing/code changes.

### Korea — Naver Search Advisor (`ko`)
1. Set `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` in Vercel env vars so `<meta name="naver-site-verification">` renders on every page.
2. In Naver Search Advisor, submit both the per-locale sitemap (`https://<domain>/sitemaps/ko`) and the Korean RSS 2.0 feed (`https://<domain>/ko/guides/rss.xml`) once `ko` is published (`draft: false`).
3. Naver's `Yeti` crawler is explicitly whitelisted from locale redirect logic (`CRAWLER_PATTERNS`).

### Mainland China — Baidu & Hosting Reality (`zh-Hans`)
- Set `NEXT_PUBLIC_BAIDU_SITE_VERIFICATION` for Baidu Ziyuan verification.
- **Important operational reality:** Vercel edge PoPs sit outside Mainland China without an ICP filing (ICP备案), so mainland latency can be variable and Baidu indexing may be limited without a mainland-hosted ICP-filed mirror.
- **Monetization:** Google AdSense does not reliably serve inside Mainland China and is disabled on draft pages; plan alternative non-AdSense monetization or treat `zh-Hans` as organic utility traffic for global Chinese users unless hosted with ICP compliance.

### AdSense Locale Eligibility Summary (Verify Current Policy Before Enabling)
| Locale | Status in Code | Notes |
| --- | --- | --- |
| `en`, `th` | Ready once `draft: false` | Google AdSense supported languages |
| `hi`, `bn`, `ur`, `ja`, `ko`, `zh-Hant` | `draft: true` (ads off) | Verify current AdSense supported language list & native review before flipping `draft: false` |
| `zh-Hans` | `draft: true` (ads off) | Global Chinese traffic supported by AdSense; Mainland China blocked/limited |

### Database Migration Before Deploying Phase 5+
Run the checked-in Drizzle migration (`drizzle/0001_country_fields.sql`) against production Neon Postgres before routing traffic to the updated build:
```bash
DATABASE_URL=<production-neon-url> npx drizzle-kit migrate
```
