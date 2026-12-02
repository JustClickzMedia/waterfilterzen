# waterfilterzen

Site code for **WaterFilterZen** (waterfilterzen.com): plain-English buying guides to whole-house water filters, water softeners and reverse osmosis systems. Started 2026-12-02 as a copy of Kenneth's `affiliate-engine` (the MassageChairsZen code), adapted for water systems.

**How it earns:** Meta ads first, then organic search, bring visitors to buying guides; every retailer link carries an affiliate tag. Amazon is on (`waterfilterzen-20` organic, `waterfilterszen-20` paid); eBay and Walmart switch on when their programs approve you.

**Built with:** Next.js 16, Tailwind CSS 4 (from npm, no CDN), Keystatic editor. Code is written to be readable by people: see `CLAUDE.md`.
## Run it

```bash
npm install
cp .env.example .env.local     # optional; defaults work
npm run dev                    # http://localhost:3000
```

- **Edit content:** http://localhost:3000/keystatic (guides, water systems, site pages). Saves go straight to files in `sites/waterfilterzen/content`.
- **See drafts:** `SHOW_DRAFTS=true npm run dev` (drafts are hidden otherwise, and never indexed).
- **Check content before publishing:** `npm run verify:content`.
- **Production build:** `npm run build && npm start` (copy `.next/static` and `public` into `.next/standalone` first, or use the `Dockerfile`).

## Where things are

| Path | What |
| --- | --- |
| `sites/<id>/site.config.ts` | Name, domain, colours, Amazon tags, medical notes, homepage groups |
| `sites/<id>/content/guides/*.mdoc` | Buying guides (front matter + Markdoc) |
| `sites/<id>/content/products/*.yaml` | Verified water systems (specs, certifications + sources + verified date) |
| `sites/<id>/content/pages/*.mdoc` | About, disclosure, privacy, terms, accessibility, contact |
| `src/engine/` | Shared engine: affiliate links, content reader, product-data (Amazon Creators API client: live prices, stock and matches; off until credentials are set), components |
| `src/engine/ui.ts` | Shared Tailwind styles with plain names (buttons, cards, chips, container) |
| `src/app/globals.css` | Tailwind setup: design tokens (colours, fonts) and editor-text styles only |
| `src/app/` | Routes: `/`, `/guides/`, `/<slug>/`, `/search/`, `/keystatic`, `/api/health/`, sitemap, robots |
| `docs/` | Decisions, go-live checklist, security, portability, accessibility, assets, content review |

## Status (2026-12-02)

- Engine copied from affiliate-engine and adapted: water-system product fields (type, water source, stages, flow rate, filter life, grain capacity, ports, certifications with certifier source, manufacturer "reduces" claims, installation), comparison table and pick cards, search filters, water-safety notes, stricter claim checks. Chair finder removed.
- Site pages written: about, affiliate disclosure, privacy, terms, accessibility, contact.
- **No guides or products yet**: each needs verified manufacturer and certifier data first. Keyword plan: `docs/KEYWORDS.md`.
- Not deployed. Next steps: `docs/GO_LIVE.md`.
