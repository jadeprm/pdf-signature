# Surface brief — home (`src/app/(marketing)/[lang]/page.tsx`)

Mode: Persuade. Audience: English-first, worldwide; people who need a PDF signed today, and recipients deciding whether to trust a link.
Job: understand what playdf does within seconds, then either drop a PDF to sign it on-device or start a signature request.
Proof on hand: on-device signing (zero uploads), request loop with up to 10 people and an audit page, rotation-correct stamping, local date formats. No users, testimonials, or ratings exist; none may be invented.
Constraints: AdSense only on this content page (never on the editor); the page stays draft-flagged until the owner reviews the copy; Thai locale must render with a Thai-capable face.

## Direction contract
THESIS: playdf is registered mail done plainly: formal, calm, usable by anyone on first try. The airmail world is an accent (thin Par Avion edge, stamp logo), not the page's costume. Refuses both the generic SaaS hero and the earlier full-envelope costume (user feedback 2026-11-29: "more approachable, more formal").
OWN-WORLD: white page, pale air-blue hero band (#DDE7F3 at 60%), one white letter sheet with a 6px Par Avion edge, ink #14213D text and primary button, avion blue #1D3F8F links/icons/step markers, stamp red #C8102E only for logo, last step and errors. Bricolage Grotesque 700 headings, Anuphan body.
STORY: visitor reads a plain headline, sees the drop zone with "your file is not uploaded", optionally requests signatures; then learns the four-step request route, compares the two ways, checks supported date formats, reads FAQ.
FIRST VIEWPORT: white letter sheet on the air band. Left: H1 (3rem), subtitle, three check facts (desktop). Right: drop zone with icon, title, ink "Choose PDF file" button, limits; lock line; outline "Request signatures" button. Drop zone visible on 390px.
FORM: letter sheet with airmail edge, code-led, refinement of the airmail world. seed: none (unavailable)
Signature interaction: drag-over turns the drop zone's dashed edge into Par Avion stripes. No decorative entrance motion.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
