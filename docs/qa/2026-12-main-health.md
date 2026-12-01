# main health check — 2026-12-01

Target: `main` @ `da8be17` (PR #1 `brand/playdf` merged). Run on branch `feat/pdf-tools` before any feature work.
Environment: macOS, Node 22.18, local Postgres 15 (`pdf_sign_dev`, `pdf_sign_test`), fresh `npm ci`.

## Scripts

| Command | Result |
| --- | --- |
| `npm run build` | pass |
| `npm run lint` | pass |
| `npm run typecheck` | pass |
| `npm run check:i18n` | pass (9 locales, 246 keys) |
| `npm run check:placeholders` | pass (0 public leaks) |
| `npm run content:status` | pass (91 pages tracked, all draft, 98 markers remain) |
| `npm run test:unit` | pass (24 files, 88 tests before this branch) |
| `npm run test:integration` | pass (8 tests) |
| `npm run test:e2e` (default locales `en,th`) | 69 pass, 24 fail (see below) |
| `NEXT_PUBLIC_LOCALES_ENABLED=all` locale specs | pass after test fix |

The 24 default-run failures were 8 specs × 3 projects that need the Asian locales enabled (`attestation`, `local-seo`, `locales-east-asia`, `locales-south-asia`). Their pages 404 under the default `en,th`. This is a test-environment gap, not an app bug. Run them with `NEXT_PUBLIC_LOCALES_ENABLED=all`.

With `all` enabled, `i18n-rtl.spec.ts` failed because the locale switcher is a `<select>` when more than 2 locales are on, and the test only clicked a toggle. Fixed in the test.

## Spot checks

| Area | Result | Evidence |
| --- | --- | --- |
| Self-sign privacy (no request carries PDF/signature) | **pass** | `self-sign.spec.ts` network assertion, 3 projects |
| No ad scripts on `/editor`, `/s/*`, `/dashboard`, auth, all locales | **pass after fix** | New `main-health.spec.ts`. Fixed `isNoAdRoute()`: CSP only covered `/en/login` and `/th/login`, so the 7 other locales' login pages and `/attest` got the ad-allowing CSP. The `(app)` layout never loads ads, so no ad actually rendered, but the CSP defence layer was missing. |
| Rotation-aware stamping 0/90/180/270 + CropBox | **pass** | `coords.test.ts` (8 cases) |
| Complex scripts th/hi/bn/ur/ja/ko | **partial pass** | `complex-script-pdf.test.ts` renders every script to PNG and into the audit PDF. There is no automated pixel comparison of editor preview vs final PDF; preview and final share the same canvas text renderer. |
| Urdu RTL: header, editor toolbar | **pass** | `locales-south-asia.spec.ts` (`/ur`, `/ur/login`, `/editor?lang=ur`) |
| Urdu RTL: signing page `/s/[token]` | **fail (not fixed)** | `SignTokenClient.tsx` has hardcoded Thai strings and no locale input (`SignatureModal locale="th"`). Signing pages render Thai for every recipient. Invite and completion email subjects in `signing-service.ts` are Thai too. Needs a localisation task; out of scope for a health fix. |
| Drafts excluded from sitemaps, noindex, no ads | **pass** | `adsense-policy.spec.ts`, `sitemap.ts` (`isDraftLocale`, `effectiveIsDraft`) |
| No `[[LEGAL REVIEW]]` / `[[VERIFY]]` in production build | **pass** | `check:placeholders` + grep of `.next/server/app` prerendered HTML: 0 hits |
| `sealdee` → `playdf` consent migration | **pass** | All remaining `sealdee` hits in `src/` are intentional legacy reads: `LEGACY_CONSENT_KEYS` in `src/lib/consent/storage.ts` (read, migrate, delete), `legacyLocaleCookieName` in `src/config/site.ts` (read only in `src/app/page.tsx` and `src/lib/auth/session-guard.ts`), and comments in `PdpaCookieBanner.tsx` and `ConsentAndAdSenseScripts.tsx`. None are written. |

## Fixed on this branch

- `fix(main): apply no-ad CSP to every localized login page and /attest` (`src/lib/security/headers.ts`, `tests/unit/security-headers.test.ts`)
- `test(e2e): locale switcher spec works with >2 locales` (`tests/e2e/i18n-rtl.spec.ts`)
- `test(e2e): main health spec` (`tests/e2e/main-health.spec.ts`)

## Not fixed

1. The signing page and recipient emails are Thai-only (see above). Recommend a separate localisation task.
2. There is no visual diff of editor preview vs final PDF for complex scripts.
3. The default `npm run test:e2e` cannot pass the Asian-locale specs. Add a second Playwright run with `NEXT_PUBLIC_LOCALES_ENABLED=all` to CI.
