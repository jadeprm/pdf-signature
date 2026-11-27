# Changelog

## [0.1.0] — Phase 1: Client-Side Self-Sign PDF Editor
- Scaffolded standalone Next.js App Router (TypeScript strict, Tailwind CSS, shadcn/ui, Vitest, Playwright).
- Added Thai-first + English i18n dictionaries, self-hosted fonts (`Sarabun`, `Charm`, `Mali`, `Dancing Script`), and configurable `[BRAND]` / `[DOMAIN]` constants.
- Built `/th/sign-pdf` and `/en/sign-pdf` dropzone with `%PDF-` magic-byte check, 25 MB / 200-page / encrypted PDF validation, IndexedDB handoff, and full-page navigation to ad-free `/editor`.
- Built client-side PDF editor: lazy page thumbnails (horizontal strip on phone), zoom & pinch-zoom, right options panel (bottom sheet on phone), 6 field types, pointer drag/resize with signature aspect lock, selection toolbar (delete/duplicate/apply-all), snap guides, undo/redo stack, and `pdfjs` text-layer ghost box auto-suggest.
- Built 3-tab signature/initials modal (draw via `signature_pad`, type with Thai handwriting fonts, upload with near-white background removal & auto-trim) saving 3x transparent PNGs to IndexedDB.
- Implemented rotation- & CropBox-aware PDF flattening (`pdf-lib` + 3x canvas PNG for Thai text) verified by pixel-level unit tests and desktop/phone Playwright e2e tests.
