# waterfilterzen

WaterFilterZen (waterfilterzen.com), an Elliottz LLC affiliate site. Copied from `affiliate-engine` (MassageChairsZen) on 2026-12-02. Read `README.md`, `docs/DECISIONS.md` and `docs/KEYWORDS.md` first.

## Rules (every session)
- Never invent prices, ratings, reviews, specs or customer claims. System specs come from the manufacturer and carry a "verified on" date. A certification is listed only when it appears in the certifier's own listing (NSF, IAPMO, WQA), with that URL; "tested to" is not certified.
- Never write that a product treats, cures or fixes a condition, or that it removes all/100% of anything or makes water "safe". What a system reduces is shown only as the manufacturer's claim. `npm run verify:content` must pass.
- No retailer link without tracking. No Amazon prices/images/ratings except from the Creators API inside its cache window.
- Product data, guide text and Product JSON-LD must be in the server-rendered HTML.
- Work on a branch and open a PR; don't push to main.
- Every new page passes `docs/CONTENT-QUALITY.md` (one page per search, no templated pages, real checked data, kept current, Kenneth signs it off). Grow by verified data, never by a page-count target; never mass-produce pages.

## Look and feel
- Follow `docs/DESIGN.md` (WaterFilterZen design system from Stitch, 2026-12-02): navy headings and footer, one teal accent, pale aqua callouts and table headers, amber only for install notes, Instrument Sans + Spline Sans Mono, 1120px max width, 8px corners, hairline borders, no shadows, light mode only, sentence case. Store buttons always say "Check price on Amazon" (never "Buy now").

## Styling and readable code (required, every session; Kenneth's rule from 2026-11-24)
- Use a CSS framework: **Tailwind CSS 4**, installed from npm and compiled at build time (never a CDN). No new hand-written CSS rules; `src/app/globals.css` holds only design tokens, element defaults and styles for editor-generated text (`.prose`).
- Write code a person can follow: repeated styles get a plain-English name in `src/engine/ui.ts` (`btn.primary`, `card`, `cardGrid`, ...); long class lists become a named constant with a one-line comment; one job per component; a short comment at the top of each file says what it does.
- Write Tailwind classes out in full (`max-[699px]:block`), never built from variables, or Tailwind won't include them.
- A framework does not make a page mobile-ready by itself: before calling UI work done, check every changed page at 320, 375, 414, 768 and 1280px wide (nothing wider than the screen, nothing cut off, tap targets 24px+).

## Security (required, every session)
Follow `docs/SECURITY-ARCHITECTURE.md`: check changes against the Standing rules and log findings under Open items.

## Portability (required, every session)
Follow `docs/PORTABILITY.md` (section 3 checklist on every change).

## Accessibility (required, every session)
Follow `docs/ACCESSIBILITY.md` (WCAG 2.2 AA).
