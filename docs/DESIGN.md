---
name: "WaterFilterZen"
description: "Calm, trustworthy, modern editorial design system for WaterFilterZen.com — an Amazon Associates home water filtration buying-guide site."
---

## Overview

WaterFilterZen is a calm, clean, and trustworthy editorial buying-guide site for US homeowners (ages 30–65) researching whole-house, under-sink, and reverse-osmosis water filtration systems. The visual direction pairs a Wirecutter-inspired editorial minimalism with generous whitespace, clear typographic hierarchy, and a single teal accent used sparingly.

The entire site is strictly **light mode** — evoking clear water and quiet expertise rather than a plumbing-supply warehouse or a thin affiliate site. No gradients, no pop-ups, no countdown timers, no star-rating clutter, and no people in hero imagery.

## Colors

Deep navy (`#0F2A3D`) anchors headings and the footer, while calm teal (`#0E7C7B`) serves as the single interactive accent for links, primary CTAs, and verified checkmarks. Pale aqua (`#E6F2F2`) provides soft contrast for callout boxes, table headers, and decision helpers. Warm amber (`#B45309` on `#FEF3C7`) is reserved strictly for pro-installation guidance notes.

```yaml
colors:
  primary: "#0F2A3D"
  on-primary: "#FFFFFF"
  accent: "#0E7C7B"
  on-accent: "#FFFFFF"
  accent-light: "#E6F2F2"
  on-accent-light: "#0F2A3D"
  surface: "#FFFFFF"
  on-surface: "#334155"
  surface-subtle: "#F8FAFC"
  on-surface-muted: "#64748B"
  border: "#E2E8F0"
  warning: "#B45309"
  warning-surface: "#FEF3C7"
  on-warning-surface: "#78350F"
  footer: "#0F2A3D"
  on-footer: "#FFFFFF"
```

## Typography

**Instrument Sans** is used across all headings, body copy, tables, and UI labels for a clean, modern editorial feel. Headings use bold weights and tight letter-spacing in sentence case (never all-caps). Body copy sits at 17–18px with a generous 1.7 line-height for effortless long-form reading. **Spline Sans Mono** is available for technical spec values and flow-rate figures.

```yaml
typography:
  headline-xl:
    fontFamily: "Instrument Sans"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.8px
  headline-xl-mobile:
    fontFamily: "Instrument Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Instrument Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 31px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 29px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The site uses a centered **Fixed-Max-Width Grid** (`max-w-[1120px]`) on desktop with generous side padding (`24px` on desktop, `16px` on mobile) and a **Fluid Grid** on mobile. A strict 8px spacing rhythm (with a 4px micro-step) keeps sections airy and scannable.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

## Elevation & Depth

Visual hierarchy relies on **low-contrast outlines** (`1px solid #E2E8F0`) and subtle surface shifts (`#FFFFFF` vs `#F8FAFC` vs `#E6F2F2`) rather than drop shadows. Cards sit flat on the page with crisp hairline borders. No glassmorphism, no backdrop blur, and no heavy shadows.

## Shapes

Buttons, cards, inputs, and callout boxes share a consistent, understated `8px` (`DEFAULT`) corner radius — approachable and structured, never pill-shaped for primary buttons.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is minimal, calm, and functional. Interactive states (link underlines, button hovers, accordion chevrons) transition in `150ms` with `ease-out`. Nothing loops or animates purely for decoration, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  accordion-toggle:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, expert, plain-English, honest. Write like an experienced consumer-testing editor, never like a hype-driven affiliate marketer.
- **Capitalisation:** Sentence case for all headings, navigation items, and button labels. Never use ALL CAPS.
- **Content rules (strict):**
  - Never invent prices, star ratings, review counts, test scores, or contaminant-removal percentages. Use placeholders like `[price from Amazon]` or `[verified spec]` where real values would go.
  - Never claim a filter treats, cures, or removes a health condition, or removes "all" contaminants. Use factual phrasing such as "reduces chlorine taste" or "NSF-certified to reduce lead."
  - Never put a price on an image or in a headline.
  - Every Amazon link must be a clearly labelled button: `"Check price on Amazon"` — never `"Buy now"`.
  - Include the Amazon Associates affiliate disclosure (`"As an Amazon Associate, we earn from qualifying purchases."`) in the footer on all pages and near the top and CTA buttons of buying guide pages.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
