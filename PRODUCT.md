# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary (launch market):** English-speaking people worldwide who need a PDF signed today: freelancers, students, club officers, and small-business staff. They usually sign on a phone or laptop between other tasks, often a lease, form, contract, permission letter, or club/organisation document.
- **Secondary:** recipients who get a signing link by email. They have no account and no context, and need to trust the page within seconds.
- **Later markets (planned locales):** Thai already ships; Indonesian, Vietnamese, Malay, Japanese, Chinese, Korean, Spanish, Portuguese (BR), Arabic, and Hebrew are planned.

## Product Purpose
A free, ad-supported website to:
1. sign your own PDF entirely in the browser, with no account and no upload;
2. request signatures or approvals from up to 10 people by email, in parallel or in sequence, and get back one flattened PDF with an audit-trail page.

Success: a first-time visitor signs a PDF within a minute. A recipient trusts the link and completes signing without help.

## Positioning
- **Self-sign is truly on-device:** zero PDF or signature bytes leave the device, there are zero network requests while signing, and no ad scripts run in the editor.
- **Free requests with approval chains:** signer, approver, and cc roles, sequential or parallel order, and an audit page. Most free tiers paywall this.
- **Correct non-Latin scripts and local formats:** Thai text renders without broken vowels; supports Buddhist-era, ISO, and other local date formats; rotation- and CropBox-aware stamping.

## Operating Context
- Documents arrive as PDFs, from email attachments, downloads, or scans. They are often rotated or scanned pages with "Signature: ____" lines.
- Recipients reach the product through an emailed link to `/s/[token]`.
- Revenue comes from Google AdSense, shown on content pages only. There are never ads on the editor, signing pages, dashboard, or emails.

## Capabilities and Constraints
- Next.js App Router, Tailwind v4, Neon Postgres + Drizzle, Cloudflare R2, Resend, Turnstile, deployed on Vercel.
- Locales: `en` (default, x-default) and `th`. The architecture is ready for the planned locales.
- **Field kinds:** signature, initials, name, date, text, checkbox. Auto-suggest finds signature lines.
- **Limits:** up to 10 recipients per request, files up to 25 MB / 200 pages, and auto-delete retention.
- **It does not offer certificate-based digital signatures.** It provides simple electronic signatures only.
- **Undecided:** the final brand name and domain. The working name was "Sealdee" / sealdee.com, and a new name is being chosen.

## Brand Commitments
- The new name should connect to PDF or paper. A double "oo" in the name is strongly preferred (user request).
- The brand is international and English-first. It must not use Chulalongkorn University or Chula Fair names or marks.

## Evidence on Hand
- A working product is deployed at pdf-signature-three.vercel.app.
- Guides exist in `content/guides/{en,th}`, but they are drafts pending owner review.
- **Do not fabricate** any of the following, because there are none yet: user counts, testimonials, customer logos, press, legal-validity claims per country, or ratings.

## Product Principles
1. Privacy is shown, not claimed: the file never leaves the device in self-sign.
2. Every page earns trust in seconds, especially for recipients who never asked to be there.
3. One flow works for everyone, including people with non-Latin names, local date formats, and documents scanned at odd angles.
4. Ads pay for the product but never touch a document.

## Accessibility & Inclusion
WCAG 2.1 AA. The site must work fully by keyboard and touch. The product's audience includes complex scripts (Thai, CJK, and Arabic later), so typography must support them.
