# [BRAND] — Free Public PDF Sign & Approve Website

Standalone, Thai-first (+ English), ad-supported public web application for:
1. **Self-sign PDF (100% client-side, no account):** Unlimited free signing directly in the browser. Zero PDF/signature bytes leave the device, zero database rows are created, and zero ad scripts run on `/editor`.
2. **Multi-recipient signature & approval requests:** Email invitations (up to 10 recipients: `signer`, `approver`, `cc`), parallel or sequential order, optional email OTP, guided signing on `/s/[token]` (no account, no ads), server-side PDF flattening with Thai-safe `"ประวัติการลงนาม"` audit page, owner dashboard, and automatic retention cleanup.

Brand and domain are controlled via config constants in [`src/config/site.ts`](src/config/site.ts) (`[BRAND]` and `[DOMAIN]`).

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
npm run lint              # ESLint
npm run typecheck         # TypeScript strict (tsc --noEmit)
npm run test:unit         # Vitest unit tests (rotations+CropBox pixel check, Thai dates, tokens, quota, rate limit, CSP, brand isolation)
npm run test:integration  # Vitest Postgres integration tests (full lifecycle, decline, expiry, DB budget & 100-doc benchmark)
npm run test:e2e          # Playwright desktop (1280px) + phone (390px touch) end-to-end suite
npm run build             # Production Next.js build
```

---

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_BRAND_NAME` | Yes | Brand display name (default `[BRAND]`) |
| `NEXT_PUBLIC_SITE_DOMAIN` | Yes | Root domain without scheme (default `[DOMAIN]`) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical public URL (e.g. `https://example.com`) |
| `MAIL_SUBDOMAIN` | Yes | Dedicated Resend sending subdomain (default `mail.[DOMAIN]`) |
| `DATABASE_URL` | Yes | Neon Postgres (or standard Postgres) connection string |
| `DB_DRIVER` | Optional | Set `pg` to force `node-postgres` pool instead of Neon HTTP |
| `BETTER_AUTH_SECRET` | Yes | 32+ byte random secret for Better Auth session signing |
| `BETTER_AUTH_URL` | Yes | Public app URL matching `NEXT_PUBLIC_SITE_URL` |
| `GOOGLE_CLIENT_ID` | Recommended | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Recommended | Google OAuth client secret |
| `R2_ACCOUNT_ID` | Yes (prod) | Cloudflare account ID for R2 |
| `R2_ACCESS_KEY_ID` | Yes (prod) | Cloudflare R2 S3 API access key |
| `R2_SECRET_ACCESS_KEY` | Yes (prod) | Cloudflare R2 S3 API secret key |
| `R2_BUCKET_NAME` | Yes (prod) | Private Cloudflare R2 bucket name |
| `R2_ENDPOINT` | Optional | Custom S3 endpoint (defaults to `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`) |
| `RESEND_API_KEY` | Yes (prod) | Resend API key for transactional emails |
| `MAIL_FROM` | Yes (prod) | Verified sender header, e.g. `[BRAND] <noreply@mail.[DOMAIN]>` |
| `CONTACT_TO_EMAIL` | Optional | Destination inbox for `/contact` form submissions |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Yes (prod) | Cloudflare Turnstile public site key |
| `TURNSTILE_SECRET_KEY` | Yes (prod) | Cloudflare Turnstile secret key |
| `CRON_SECRET` | Yes (prod) | Bearer secret protecting `/api/cron/maintenance` |
| `ADMIN_EMAILS` | Yes (prod) | Comma-separated verified admin emails allowed into `/admin` and `/admin/stats` |
| `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID` | Optional | Google AdSense publisher ID (e.g. `ca-pub-XXXXXXXXXXXXXXXX`); powers `/ads.txt` and `<AdSlot>` |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME` | Optional | AdSense slot ID for home page |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Optional | AdSense slot ID for tool landing pages |
| `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` | Optional | AdSense slot ID for guides & FAQ |
| `DAILY_DOC_LIMIT` | Optional | Free-tier daily send quota per verified user (default `5`) |
| `MONTHLY_DOC_LIMIT` | Optional | Free-tier monthly send quota per verified user (default `30`) |
| `AUTO_SUSPEND_ABUSE_REPORTS` | Optional | Auto-suspend sender after N abuse reports (default `3`) |
| `DB_SIZE_LIMIT_MB` | Optional | Postgres budget limit in MB for 70% warning in cron & `/admin/stats` (default `500`) |

---

## Cloudflare R2 Bucket CORS (Direct Browser Upload)

Configure CORS on your private R2 bucket so browsers upload PDFs directly to R2 via presigned PUT URLs (never through serverless function bodies):

```json
[
  {
    "AllowedOrigins": ["https://[DOMAIN]"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## DNS Records for Resend Mail Subdomain (`mail.[DOMAIN]`)

Sending transactional email from a dedicated subdomain protects your root domain's deliverability and reputation. Add the records Resend provides for `mail.[DOMAIN]`:

| Type | Name | Value |
| --- | --- | --- |
| `MX` | `send.mail` | `feedback-smtp.<region>.amazonses.com` (Priority `10`, exact value from Resend dashboard) |
| `TXT` (SPF) | `send.mail` | `v=spf1 include:amazonses.com ~all` |
| `TXT` (DKIM) | `resend._domainkey.mail` | `p=<public-key-from-resend>` |
| `TXT` (DMARC) | `_dmarc.mail` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@[DOMAIN]` |

---

## Database Storage Budget (Measured)

Postgres stores **metadata only** (enforced by automated test `tests/integration/db-budget.test.ts` — zero `bytea` columns, max payload < 10 KB, `inet` IPs, 200-char user agents, 1 KB audit meta cap, R2-only binaries).

Measured by `tests/integration/db-budget.test.ts` creating **100 full documents** (each with 1 document row, 2 recipients, 3 fields, and 5 audit events):
- **Raw row footprint:** **2,436 bytes / document** (~2.4 KB)
- **Total Postgres relation + indexes (`pg_total_relation_size` delta):** **4,833 bytes / document** (~4.8 KB; 100 docs = 483,328 bytes)
- **Post-retention archive (`audit_summaries`, 1 year):** ~300 bytes / document after the daily cron deletes R2 files and cascades `documents`/`recipients`/`fields`/`audit_events`.
- **Capacity estimate on 500 MB free/starter Neon tier:** ~100,000 active documents simultaneously (or >1,000,000 archived 1-year summaries). Monitor live table sizes at `/admin/stats` (logs warning at 70% of `DB_SIZE_LIMIT_MB`).

---

## Google AdSense Setup Steps

1. **Site Verification:** Add your domain in Google AdSense and verify ownership (via `/ads.txt` or AdSense meta tag). Confirm `https://[DOMAIN]/ads.txt` returns `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` after setting `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID`.
2. **Privacy & Messaging CMP:** In AdSense → **Privacy & messaging**, create and publish a **European regulations (GDPR)** message covering EEA, UK, and Switzerland. Consent Mode v2 defaults (`denied` + `wait_for_update: 500`) are already injected before the AdSense script on published content pages.
3. **Ad Units:** Create responsive display ad units for Home, Tool Landing, and Guides, then set `NEXT_PUBLIC_ADSENSE_SLOT_HOME`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, and `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE`.
4. **Policy Guardrails Already Built In:**
   - AdSense script and `<AdSlot>` **never** load on `/editor`, `/s/*`, `/dashboard/*`, `/admin/*`, `/th|en/login`, error/404 pages, emails, or `draft: true` pages.
   - Picking a PDF on `/th/sign-pdf` uses IndexedDB + full-page navigation (`window.location.assign('/editor')`) so marketing ad scripts never survive into the editor.
   - `/robots.txt` allows `Mediapartners-Google` on content pages and disallows private routes.

---

## Hosting & Commercial Use

- **Vercel:** An ad-supported website is **commercial use** under Vercel's terms and requires a **Vercel Pro** plan. `vercel.json` schedules `/api/cron/maintenance` once daily (`0 20 * * *` UTC = 03:00 Asia/Bangkok).
- **Portable Alternatives (zero Vercel-only APIs used):**
  - **Railway / Fly.io / Render / Self-hosted Docker:** Run `npm run build && npm run start` and trigger `POST https://[DOMAIN]/api/cron/maintenance` daily with header `Authorization: Bearer $CRON_SECRET` via host cron or GitHub Actions.
  - **Cloudflare Workers:** Deploy via `@opennextjs/cloudflare` + Cloudflare Cron Trigger calling `/api/cron/maintenance`.

---

## Pre-Launch Manual Review Checklist

> **Do NOT flip `draft: false` or submit to Google AdSense until you have manually reviewed every item below.**

### 1. Config & Infrastructure
- [ ] Replace `[BRAND]` and `[DOMAIN]` via env vars (`NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_SITE_DOMAIN`, `NEXT_PUBLIC_SITE_URL`, `MAIL_SUBDOMAIN`).
- [ ] Provision Neon Postgres, run `npx drizzle-kit migrate`, set `DATABASE_URL`.
- [ ] Provision private Cloudflare R2 bucket, apply CORS JSON, set `R2_*` env vars.
- [ ] Verify Resend `mail.[DOMAIN]` DNS records (MX, SPF, DKIM, DMARC) and test magic link + signing email delivery.
- [ ] Configure Google OAuth credentials, Cloudflare Turnstile keys, `CRON_SECRET`, and `ADMIN_EMAILS`.
- [ ] Verify `/admin/stats` is accessible only to allowlisted `ADMIN_EMAILS`.

### 2. Review Every `draft: true` Page & Flip to `draft: false` Only After Editing
**Static pages (`src/lib/content/mdx.ts` → `PAGE_DRAFT_FLAGS`):**
- [ ] `signPdf` (`/th/sign-pdf`, `/en/sign-pdf`)
- [ ] `requestSignatures` (`/th/request-signatures`, `/en/request-signatures`)
- [ ] `approveDocuments` (`/th/approve-documents`, `/en/approve-documents`)
- [ ] `addDateNamePdf` (`/th/add-date-name-pdf`, `/en/add-date-name-pdf`)
- [ ] `about` (`/th/about`, `/en/about`)
- [ ] `contact` (`/th/contact`, `/en/contact`)
- [ ] `privacy` (`/th/privacy`, `/en/privacy`)
- [ ] `terms` (`/th/terms`, `/en/terms`)
- [ ] `cookies` (`/th/cookies`, `/en/cookies`)
- [ ] `security` (`/th/security`, `/en/security`)
- [ ] `faq` (`/th/faq`, `/en/faq`)

**MDX starter guides (`content/guides/{th,en}/*.mdx` frontmatter `draft: true`):**
- [ ] `sign-pdf-on-phone.mdx` (TH + EN)
- [ ] `transparent-signature-image.mdx` (TH + EN)
- [ ] `send-document-for-approval.mdx` (TH + EN)
- [ ] `thai-date-formats-official-letters.mdx` (TH + EN)
- [ ] `e-signature-vs-digital-signature.mdx` (TH + EN)
- [ ] `tips-for-clubs-and-smes.mdx` (TH + EN)

### 3. Resolve Every `[[LEGAL REVIEW]]` and `[[REVIEW]]` Placeholder
Run `grep -rn "\[\[.*REVIEW" src/ content/` and replace every marker before launch:
- [ ] Footer & signing page simple e-signature disclaimer (`src/lib/i18n/th.ts`, `src/lib/i18n/en.ts`, `src/app/(app)/s/[token]/SignTokenClient.tsx`, `src/lib/pdf/audit-page.ts`).
- [ ] Operator / Data Controller identity & contact details (`about/page.tsx`, `contact/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`, `cookies/page.tsx`).
- [ ] Legal review notes in `src/lib/content/tool-pages.ts`, `faq/page.tsx`, and all 12 `content/guides/{th,en}/*.mdx` articles.
