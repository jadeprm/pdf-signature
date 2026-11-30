---
name: playdf
description: Formal, approachable PDF signing. Airmail is the accent, not the costume.
colors:
  air: "#dde7f3"
  air-deep: "#c6d6ea"
  envelope: "#f7f9fc"
  ink: "#14213d"
  ink-soft: "#3a4a68"
  stamp-red: "#c8102e"
  stamp-red-deep: "#a00d25"
  avion-blue: "#1d3f8f"
  avion-blue-deep: "#142f6d"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Anuphan, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Bricolage Grotesque, Anuphan, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Bricolage Grotesque, Anuphan, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.1em"
rounded:
  label: "3px"
  control: "6px"
  window: "8px"
  sheet: "8px"
spacing:
  section: "7rem"
  envelope-border: "12px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.envelope}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.avion-blue}"
  button-secondary:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  label-par-avion:
    backgroundColor: "{colors.avion-blue}"
    textColor: "{colors.envelope}"
    rounded: "{rounded.label}"
---

# Design System: playdf

## Overview

**Creative North Star: "Registered mail, plainly done"**

playdf should feel like a well-run post office: official, calm, and easy for anyone to use the first time. The airmail idea survives as an accent: a thin Par Avion edge on the hero sheet, the closing panel and the footer, and the stamp logo. Everything else is plain paper, clear type and obvious controls.

**Key Characteristics:**
- White page; the hero sits on a pale air-blue band as one white letter sheet with a thin Par Avion edge.
- The primary action (choose a PDF) is visible in the first viewport on every screen size.
- Sentence-case labels, plain words first, metaphor second.
- Stamp red is the logo and the final step only; avion blue carries links and icons.

## Colors

### Primary
- **Ink** `#14213d`: text and the primary button.
- **Avion Blue** `#1d3f8f`: links, icons, step markers, focus rings. Deep `#142f6d`.
- **Stamp Red** `#c8102e`: logo, the Par Avion edge, the final "returned" step, errors (`#a00d25`).

### Neutral
- **White** `#ffffff`: page and sheets. **Air** `#dde7f3`: the hero band (at 60%), table headers (50%), drop zone tint (35%). **Air Deep** `#c6d6ea`: borders and rules.
- **Ink Soft** `#3a4a68`: secondary text (8.4:1 on white).

### Named Rules
**The Thin Edge Rule.** Par Avion stripes are 6px edges on the hero sheet, the closing panel and the footer, nothing more. Never a full frame.
**The Red Is Rare Rule.** Stamp red marks the logo, the last step and errors. It is not a button colour.

## Typography

**Display:** Bricolage Grotesque 700 (self-hosted). **Body:** Anuphan 400–600 (Latin + Thai). Thai headings fall through to Anuphan.

### Hierarchy
- **Display** (H1): 2.25rem → 3rem, 700, 1.08 leading, -0.02em.
- **Heading** (H2): 1.75rem → 2.25rem, 700, -0.01em.
- **Body**: 1.0625rem, 1.65 leading, measure ≤ 68ch. Small text never below 0.875rem.
- **Step label**: 0.75rem caps, +0.12em, ink soft (Latin only).

### Named Rules
**The Thai Leading Rule.** Under `:lang(th)` headings take 1.22 leading and zero tracking; caps tracking drops to 0.02em.

## Layout

Max width 72rem. Sections 6rem apart on desktop, 4rem on mobile. Hero: one white sheet, copy in 6 columns, drop zone and secondary action in 6. On mobile the facts list moves below the actions so the drop zone stays in view.

## Elevation & Depth

Mostly flat. Only the hero sheet lifts (`0 1px 2px ink/6%, 0 12px 32px -20px ink/35%`); everything else uses 1px air-deep borders.

## Shapes

Radii: sheets and drop zone 8px, controls 6px, step markers round.

## Components

### Buttons
- **Primary** (ink, white text, 48px): Choose PDF file, Sign PDF.
- **Secondary** (white, ink text, 1px ink/25% border, 48px, leading icon): Request signatures.

### Drop zone (signature component)
A dashed avion border on a light air tint, centred icon, sentence-case title, primary button, limits line. While a file hovers, the border becomes Par Avion stripes. Errors sit below in a white alert with stamp-red-deep text.

### Steps
Numbered circles (avion; the last in stamp red) on a dashed line, with a caps postal label, a short title and one sentence each.

### Navigation
White header with a 1px air-deep rule; ink-soft links turning avion on hover. Footer on ink with a thin Par Avion edge.

## Do's and Don'ts

### Do:
- Do put the working action (drop zone) in the first viewport.
- Do write in plain, formal sentence case; explain the metaphor, don't lead with it.
- Do keep "your file is not uploaded" visible beside the action.

### Don't:
- Don't frame whole sections in chevrons, or use postmarks small enough that their text cannot be read.
- Don't use stamp red for buttons or body text.
- Don't put a label or eyebrow above a heading.
- Don't use hard offset shadows, gradient text, or icon-tile card grids.
- Don't load ad scripts on any page that shows a document.
