# [BRAND] — Free Public PDF Sign & Approve Website

Standalone, Thai-first (+ English), ad-supported public web application for:
1. **Self-sign PDF (100% client-side, no account):** PDFs and signatures never leave the user's device.
2. **Multi-recipient signature & approval requests (Phase 2–3):** Email invitations, guided signing, server-side flattening with Thai-safe audit trail, and automatic file retention cleanup.

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/th/sign-pdf` or `http://localhost:3000/en/sign-pdf`.

## Scripts

- `npm run dev` — start local dev server
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm run test:unit` — Vitest unit tests (including rotated + CropBox PDF pixel assertions)
- `npm run test:e2e` — Playwright end-to-end tests (desktop 1280px + phone 390px)

## Hosting & Commercial Use Note

An ad-supported website counts as commercial use under Vercel's Hobby terms and requires a **Vercel Pro** plan if hosted on Vercel. Because the app avoids Vercel-only APIs (only the scheduled cron route `/api/cron/maintenance` is declared in `vercel.json`), it is portable to alternatives such as Railway, Fly.io, Cloudflare Workers (via OpenNext), or self-hosted Docker/Node + external cron.
