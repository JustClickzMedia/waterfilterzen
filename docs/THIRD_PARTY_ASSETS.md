# Third-party assets

Every font, icon, image, script and library with its commercial-use license. **No hot-linked assets**: everything is served from our own domain, except the one consent-gated script listed below.

| Asset | Where | License | Commercial use | Notes |
| --- | --- | --- | --- | --- |
| Crimson Pro Variable (`@fontsource-variable/crimson-pro`) | Headings (from the Stitch design), self-hosted from npm | SIL OFL 1.1 | Yes | |
| PT Sans (`@fontsource/pt-sans`, 400/700) | Body text, self-hosted from npm | SIL OFL 1.1 | Yes | |
| PT Mono (`@fontsource/pt-mono`) | Small labels and timestamps, self-hosted from npm | SIL OFL 1.1 | Yes | |
| UI icons (`src/engine/components/Icons.tsx`) | Favicon, logo badge, search/arrow/check/shield icons | Original line art (Elliottz LLC) | Yes | Replaces the Material Symbols font the Stitch file hot-linked |
| Next.js, React | Framework | MIT | Yes | |
| Tailwind CSS 4 (`tailwindcss`, `@tailwindcss/postcss`) | CSS framework, compiled at build time from npm (no CDN) | MIT | Yes | Dev dependency; nothing loads from Tailwind's servers |
| Keystatic (`@keystatic/core`, `@keystatic/next`) | Editor at `/keystatic` | MIT | Yes | |
| Markdoc | Content rendering | MIT | Yes | |
| Zod | Env validation | MIT | Yes | |
| **Google Analytics `gtag.js`** | Loaded from googletagmanager.com **only after "Accept"**, only on public pages | Google terms | Yes | The one consent-gated exception to "no hot-linked scripts". Off while `NEXT_PUBLIC_GA_ID` is empty. |
| Stitch design images (lh3.googleusercontent.com) | Not used | Unknown / AI-generated | No | The design's hero and product photos were not copied: hot-linked, license unclear, and the product photos were labeled as specific chairs they may not show |
| Amazon product images | Linked from Amazon's image hosts (`m.media-amazon.com`, `images-na.ssl-images-amazon.com`) via the Creators API | Amazon Associates terms | Per Associates terms | Linked, never downloaded, proxied or re-hosted (`AmazonMatches.tsx`). Shown only while the API is on. Named in Privacy Policy 1.2. |
| Logo and favicon (`public/logo.webp`, `src/app/favicon.ico`, `src/app/icon.png`, `src/app/apple-icon.png`) | Header logo, favicon, app icons | Supplied by Kenneth (Elliottz LLC), 2026-12-05 | Yes | Resized from Kenneth's PNG files |
