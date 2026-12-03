# Security architecture: waterfilterzen (copied from affiliate-engine)

Living log, reviewed at every phase. Fix in the same pass when possible; otherwise log it under **Open items** (the pre-launch punch list). Modeled on Kelviz `docs/05-SECURITY-NOTES.md`.

Last reviewed: 2026-12-02 (water finder; Clarity heatmaps, site events, AWeber sign-up); 2026-11-30 (Meta Pixel added behind consent); 2026-11-24 (GA4 live); before that 2026-11-23 (Phase 1 engine + shell; then full review with the Stitch redesign and search hardening, see "Reviewed and fixed already").

## Standing rules

### Authentication & sessions
- The public site has **no accounts and no sign-in**.
- The only authenticated surface is the Keystatic editor (`/keystatic`). In production it returns 404 unless `KEYSTATIC_ENABLED=true` (`src/app/keystatic/layout.tsx`, `src/app/api/keystatic/[...params]/route.ts`). In GitHub mode, sign-in is GitHub OAuth through Keystatic's GitHub App and only repo collaborators can commit.
- Owner GitHub account must have 2FA on (it controls publishing).

### Authorization & multi-tenancy
- Not applicable: no database, no tenants. Each site is a separate build with its own config.

### Input validation & injection
- **Search is the only visitor input.** Rules live in `src/engine/search-input.ts` and are enforced on the server; the form's `maxLength` is only a convenience:
  - **Allowed:** letters and numbers in any language, spaces, and `- ' " $ , . & / + ( ) % #`.
  - **Removed:** every other character (becomes a space), control and invisible characters (zero-width, bidi overrides, line separators), repeated spaces. Text is NFKC-normalized first so look-alike full-width characters can't sneak past.
  - **Rejected with a message:** links (`http:`, `www.`, `://`, `data:`, `javascript:`), email addresses (`@`), markup or code characters (`< > { } `` ` `` \ ;`), and anything over 300 characters before cleaning.
  - **Capped:** 80 characters after cleaning, cut at a word boundary. Only the first `q` value is used if the parameter repeats.
  - **Filters:** `f` (features) and `r` (retailer) accept only known values (`pickAllowed`); anything else is ignored. Retailer filter only offers retailers that are live.
  - **Where the query goes:** rendered as text by React (escaped); put into the Amazon search link with `encodeURIComponent`. Never stored by the app, never in the page `<title>`, never in a database query, never logged by our code.
  - Tests: `tests/search-security.test.ts` (script tags, attribute breakouts, template injection, SQL-looking text, links, emails, invisible characters, length, filter allowlist).
- **Water finder** (`/water-finder/`, `src/app/(site)/water-finder/page.tsx`, added 2026-12-02): every answer is a fixed choice read with `pickAllowed`, so anything else is ignored; nothing the visitor sends is echoed back except the chosen labels from our own list. Results come from `src/engine/water-finder.ts` (pure functions, tests in `tests/water-finder.test.ts`). Pages with answers are `noindex` and `Cache-Control: private, no-store` (`next.config.ts`).
- **Email sign-up** (`src/engine/components/EmailSignupForm.tsx`): a plain HTML POST straight to AWeber (`https://www.aweber.com/scripts/addlead.pl`); our server never receives or stores the address. Hidden fields are fixed values from env vars (`NEXT_PUBLIC_AWEBER_LIST_NAME`, validated `^[A-Za-z0-9._-]{2,60}$`; optional form ID, digits). Off (no form rendered) until the list name is set.
- Content links: Markdoc links render only for `/`, `#`, `http(s):` and `mailto:` targets (`src/engine/components/Markdoc.tsx`), so a pasted `javascript:` link can't become clickable even if an editor adds one.
- Content is Markdoc, which doesn't render raw HTML (`src/engine/components/Markdoc.tsx`). JSON-LD escapes `<` (`src/engine/components/JsonLd.tsx`).
- Affiliate URLs are built with `encodeURIComponent`; ASINs must match `^[A-Z0-9]{10}$` (`src/engine/affiliate.ts`).
- Environment variables are validated with Zod at startup (`src/engine/env.ts`).

### Secrets
- Public values only in `NEXT_PUBLIC_*`. Server secrets (Creators API, Keystatic GitHub app) are read only in server modules (`server-only` guard in `src/engine/content.ts`, `src/engine/product-data/index.ts`).
- `.env*` is gitignored and dockerignored; `.env.example` lists every variable.
- Amazon tracking IDs are public by nature and live in `sites/<id>/site.config.ts`.

### Payments
- Not applicable: no payments. Purchases happen on retailer sites.

### Rate limiting
- Every Creators API call goes through one client (`src/engine/product-data/creators-api.ts`): one call at a time, at least 1.1 s apart (Amazon starts accounts at 1/second), and a daily cap per running instance (`AMAZON_CREATORS_DAILY_BUDGET`, default 8,000 of Amazon's 8,640). Results are cached in memory for 1 hour with concurrent requests de-duplicated, and pages re-render at most hourly. A failed sign-in (bad credentials or no network) pauses sign-in attempts for 5 minutes. Over the budget, pages fall back to "Check price on Amazon". Tested in `tests/creators-api.test.ts`. The budget belongs to the Associates account, so with more than one site running, split it between them (DECISIONS #13).
- `/water-finder/` with answers gets the same per-IP limits as search, counted separately (`src/proxy.ts`); the empty finder isn't counted because every page prefetches it.
- `/search/` is rate-limited per IP in `src/proxy.ts` using `src/engine/rate-limit.ts`: **30 searches per minute and 300 per hour**; over the limit returns `429` with `Retry-After` and a plain page linking to the guides. Verified live 2026-11-23 (requests 31-32 from one IP got 429; a second IP was unaffected).
- Search responses send `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, follow`; `robots.txt` disallows `/search/`, so query pages can't be cached by shared caches or indexed as spam pages.

### Retailer API data (Creators API)
- Credentials (`AMAZON_CREATORS_CREDENTIAL_ID`/`_SECRET`) are read only in `src/engine/product-data/index.ts` (`server-only`); never logged; tokens kept in memory only. CI builds with canary values and checks they don't reach `.next/static`.
- Data from the API is treated as untrusted: links are used only if they are `https` on `amazon.com` (`safeAmazonUrl`), images only from `m.media-amazon.com` / `images-na.ssl-images-amazon.com` (`safeImageUrl`, matching the CSP `img-src`), prices only as short display strings; titles are rendered as text by React (never as HTML).
- We never show ratings or review counts (the API doesn't return them) and never write claims about API-only chairs: the "current matches" section shows Amazon's title, image and price only, labelled as not reviewed by us.
- Out-of-stock or missing chairs are hidden from guides, the homepage and the Product JSON-LD; if the API is off or fails, nothing is hidden and no price is shown.

### Retailer API data (eBay Browse API, Walmart Affiliate API) — added 2026-12-02
- Secrets (`EBAY_CLIENT_ID`/`_SECRET`, `WALMART_CONSUMER_ID`/`WALMART_PRIVATE_KEY`) are read only in `src/engine/product-data/listings.ts` (`server-only`); never logged; the eBay token and the parsed Walmart key live in memory only. Errors log the HTTP status and at most 300 characters of the response body, never request headers.
- Same untrusted-data rules as Amazon: a listing is dropped unless its link is `https` on `ebay.com` (eBay's `itemAffiliateWebUrl`) or on `walmart.com` and contains our Impact publisher ID (`productTrackingUrl`), so no untracked or off-site link is ever rendered. Images only from `i.ebayimg.com` / `i5.walmartimages.com` (added to CSP `img-src`); titles capped at 200 characters and rendered as text; prices only as positive USD amounts we format ourselves.
- Each retailer is off unless its credentials AND its tracking ID are set. Calls are spaced and capped per day (`EBAY_DAILY_BUDGET`, `WALMART_DAILY_BUDGET`), cached for 1 hour per query, and each has an 8-second timeout plus a 9-second cap in the combined search, so a slow API can't hold a page.
- Only the search words go to the retailers' APIs (server to server); no visitor IP, cookie or identifier.

### HTTP headers / CORS / CSP
- All six headers set in app code (`next.config.ts`): CSP, HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy. Verified on the standalone build 2026-11-23.
- No API is called cross-origin, so no CORS allowlist is needed (`/api/health` is a same-origin GET).
- **CSP tradeoff:** `script-src 'unsafe-inline'` because statically generated Next.js pages use inline hydration scripts (nonces would force per-request rendering). Mitigated: no user HTML is ever rendered; off-site scripts limited to consent-gated GA, Microsoft Clarity (`www.clarity.ms`, `scripts.clarity.ms`; data to `*.clarity.ms`, `c.bing.com`) and Meta Pixel (`connect.facebook.net` script, events to `www.facebook.com`). `form-action` allows `https://www.aweber.com` for the email sign-up only. The editor routes get a separate, looser CSP (GitHub API, blob previews) only on `/keystatic` and `/api/keystatic`.

### Error handling
- Invalid environment logs details server-side and fails startup with a generic message. Pages fall back to `not-found.tsx`; no stack traces reach visitors in production.

### Audit logging
- Content changes are Git commits (author, time, diff), which is the audit trail for publishing. No other consequential mutations exist.

### PII & retention
- No accounts, and no form that stores data on our side. Search terms and water finder answers are not stored by us; after "Accept" the cleaned search words and water finder answers (fixed choices only, read through `pickAllowed`) go to GA as events, and Clarity sees page addresses (both in the Privacy Policy 1.2). Event parameters never hold names, emails or free text other than the cleaned search query (which refuses emails and links).
- Email sign-ups go to AWeber only (address + which box was used); Clarity masks the email box (`data-clarity-mask`) and masks typed text by default. Contact is by email only.
- `sessionStorage` marks paid-ad visits (no identifiers); `localStorage` keeps the consent choice. Both described in the Privacy Policy.

### Legal & compliance (launch blockers, not legal advice)
- Every asset licensed and self-hosted: `docs/THIRD_PARTY_ASSETS.md` (fonts from npm, no CDN).
- No tracker loads before opt-in: GA, Microsoft Clarity and the Meta Pixel only after "Accept", only on public pages (`src/engine/components/Consent.tsx`, `src/engine/tracking/meta-pixel.ts`). One choice covers both; the banner names whichever tools are on. Adding Meta bumped the consent key to v2 so earlier GA-only accepts are asked again. Pixel `autoConfig` is off; events are PageView and `OutboundClick` (retailer name + page path only). Clarity (2026-12-02) bumped the consent key to v3 for the same reason, and gets `consentv2` with ad storage denied. Site events (`src/engine/tracking/events.ts`) wait in a 20-item queue until consent and are dropped on Decline. Verified 2026-12-02 on a production build with test IDs: zero third-party requests before Accept; after Accept only `gtag.js` and `clarity.ms/tag/<id>`; `view_search_results`, `affiliate_click` (placement, position, ASIN) and Clarity page tags sent after consent. Verified 2026-11-23 with GA off (zero third-party requests) and 2026-11-24 live with GA on (nothing from Google before Accept; see "Reviewed and fixed already").
- Privacy Policy, Terms, Affiliate Disclosure, Accessibility linked in every footer; Amazon's required Associate statement on every page (top bar and footer).
- No medical treatment claims: `npm run verify:content` blocks affirmative "treats/cures/fixes" sentences on published guides.
- Paid ads: never link to Amazon, never use Amazon wording or URLs in an ad; ad visits use the separate paid tag (`AffiliateTagSwitcher.tsx`). Rules in `docs/GO_LIVE.md`.

### Supply chain
- CI (`.github/workflows/ci.yml`): `npm audit --omit=dev --audit-level=high`, typecheck, content gate, unit tests, build, client-bundle secret grep, CDN grep, **gitleaks** secret scan over full history, container boot + health check.
- **Dependabot** weekly for npm, monthly for GitHub Actions (`.github/dependabot.yml`).
- Disclosure contact: root `SECURITY.md`.
- `npm audit` clean on 2026-11-23.

## Open items: complete before launch

### High
- **Privacy Policy and Terms need a review against the final setup** (host, any email sign-up). GA is now live and the policy (v1.3) covers it, including 2-month retention and outbound-click measurement. Evidence: `sites/massagechairszen/content/pages/privacy-policy.mdoc` still names no host (Vercel). _Fix:_ name the host; have counsel or a policy generator check it.

### Medium
- **eBay and Walmart listings not tested against the live APIs (2026-12-02).** Evidence: built from the published docs and tested with faked responses (`tests/listings.test.ts`); the workspace can't reach api.ebay.com or developer.api.walmart.com. _Fix:_ once the keys exist, run one search on a preview deploy and confirm results, tracked links (EPN `campid`, Impact publisher ID) and the per-retailer status in the server log.
- **Search page now calls three retailer APIs per new query (2026-12-02).** Evidence: `/search/` is rate-limited per IP and answers are cached for an hour, but many unique queries can use up a day's budget. _Fix:_ watch the daily call counts after launch; lower `count` or skip live listings on search if budgets run short.
- **New external link: certifier listing (2026-12-02).** Evidence: `ProductModule.tsx` renders `certificationSourceUrl` as a link (`rel="noopener"`). The value comes only from the editor's URL field, which rejects non-URL text. _Fix:_ before launch, confirm a `javascript:` value can't be saved, or allow only https links in `content.ts`.
- **Clarity not yet verified live.** Evidence: added 2026-12-02; no `NEXT_PUBLIC_CLARITY_ID` set yet; checked only on a local build with a fake ID (the workspace can't reach clarity.ms). _Fix:_ after the ID is set and deployed, check in Chrome: nothing from clarity.ms before Accept; after Accept `clarity.ms/tag/<id>` loads and recordings show in the Clarity dashboard within ~2 hours with the email box masked; Decline removes `_clck`/`_clsk`. In Clarity settings: masking "Balanced" or stricter, IP blocking for Kenneth's own IP optional, and "Cookies" on.
- **AWeber sign-up not tested end to end.** Evidence: form built to AWeber's standard `addlead.pl` fields; no list name yet and the workspace can't reach aweber.com. _Fix:_ once `NEXT_PUBLIC_AWEBER_LIST_NAME` is set, sign up once with a real address: it should land on `/subscribed/`, the confirmation email arrive (if confirmed opt-in is on), and the subscriber show ad tracking = the box's placement. Confirm the CSP doesn't block the post (browser console).
- **Meta Pixel not yet verified live.** Evidence: added 2026-11-30 in `feat/meta-pixel`; no `NEXT_PUBLIC_META_PIXEL_ID` set yet. _Fix:_ after the ID is set and deployed, repeat the 2026-11-24 GA check in Chrome: nothing from Meta before Accept; after Accept one `fbevents.js` load and a PageView to facebook.com; clicking an Amazon button sends `OutboundClick`; Decline removes `_fbp`. Confirm in Events Manager > Test events.
- **US state privacy laws treat ad pixels as "sharing" for targeted ads.** Opt-in consent covers this more strictly than the opt-out these laws require, but the Privacy Policy should be part of the High item above (counsel / generator review). Meta's Limited Data Use flag is not set; _Decision:_ revisit if the site adds California-specific handling.
- **Rate-limit IP comes from `X-Forwarded-For`.** Evidence: `src/engine/rate-limit.ts` `clientKey`. On hosts that overwrite the header (Vercel, Render, Cloudflare) this is reliable; elsewhere a bot can rotate fake values. _Fix:_ when the host is chosen, confirm how it sets the client IP and switch `clientKey` to that header if different.
- **Rate-limit counts are per instance (in memory).** Evidence: `src/engine/rate-limit.ts`. Fine on one instance; with several, the limit multiplies. _Fix:_ move to a shared store before scaling out or before search calls the Creators API.
- **`hello@massagechairszen.com` doesn't exist yet** but is the disclosure contact in `SECURITY.md`. _Fix:_ create the mailbox before launch.
- **Creators API budget and cache are per instance (in memory).** Evidence: `src/engine/product-data/index.ts`. One instance per site is fine; with several instances or several sites, each keeps its own count. _Fix:_ set `AMAZON_CREATORS_DAILY_BUDGET` per instance so the total stays under the account's limit, or move the counter and cache to a shared store before scaling out.
- **Amazon product images contact Amazon before consent.** Evidence: `src/engine/components/AmazonMatches.tsx` (shown only once the Creators API is on). Amazon requires its images be loaded from its servers, so a visitor's IP reaches Amazon on pages that show them. Mitigated: `referrerPolicy="no-referrer"`, lazy loading, named in Privacy Policy 1.2. _Decision needed before turning the API on:_ accept (essential to show the product, named in the policy) or show the matches without images.
- **Creators API not tested against Amazon's live service.** Built and unit-tested from Amazon's published docs (checked 2026-11-23) and a local fake Amazon. _Fix:_ when credentials exist, run one build with them and confirm a guide shows prices, then check the server log for `[creators-api]` errors.

### Low
- **Keystatic's editor bundle tries to load Inter from Google Fonts.** Evidence: Keystatic chunk in `.next/static` (editor only). The editor CSP (`style-src 'self'`) blocks it, so nothing is sent; the editor falls back to system fonts. Public pages never load this chunk. _Decision:_ accepted; re-check on Keystatic upgrades.
- **Keystatic production mode not set up** (GitHub App, secrets). _Fix:_ run Keystatic's GitHub setup when hosting is chosen; keep `KEYSTATIC_ENABLED=false` until then.

## Pre-production quick check (every production deploy)
1. `npm run verify:content` passes (no draft accidentally published, no treatment claims, links resolve).
2. CI's canary check passes: no `AMAZON_CREATORS_CREDENTIAL_SECRET` or Keystatic secret value in `.next/static`.
3. Fresh load in DevTools → Network contacts only our domain (plus GA, clarity.ms and connect.facebook.net / facebook.com after Accept).
4. Six headers present on `/` and a guide page; `/keystatic` returns 404 unless intentionally enabled.
5. Footer links to Privacy, Terms, Disclosure, Accessibility; Amazon statement visible above the first affiliate link.
6. `SHOW_DRAFTS` is not `true`.

## Reviewed and fixed already
- 2026-11-24: Consent banner tested live with the real GA ID (`G-H0RBX8YGL6`) in Chrome on www.massagechairszen.com. Fresh load with no stored choice: banner shown, every request went to our own domain, nothing from Google. After Accept: `gtag.js` from googletagmanager.com, then one `page_view` to google-analytics.com with `npa=1` and `dl` = page path only. `/keystatic`: no Google requests and gtag never loads. The workspace can't reach the live site, so this was checked in Kenneth's browser, not headless.
- 2026-11-23: Two CSP headers would have applied to `/keystatic` (site + editor), intersecting and breaking the editor. Fixed with a negative-lookahead source in `next.config.ts`. Verified: one CSP header per route.
- 2026-11-23: Standalone server couldn't read content at runtime (search returned no guides). Fixed with `outputFileTracingIncludes`. Verified: `/search/?q=zero+gravity+under+1000` returns the matching guides.

- 2026-11-23: Next's `trailingSlash` option broke the Keystatic editor's router (every editor page showed "Not found"). Moved the slash redirect into `src/proxy.ts`, which skips `/keystatic` and `/api`. Verified: `/about` → 308 `/about/`; editor loads and opens guides in dev; production `/keystatic` and `/api/keystatic/*` return 404 with the editor disabled; a draft guide URL returns 404.

- **2026-11-23 full security review (Stitch redesign + search hardening).** Checked every Standing rule against the code and a running production build:
  - Search input: added server-side allowlist/reject rules, length caps, filter allowlists (above). Verified live: `?q=<script>…` and `"><svg onload=…>` show the "can't be searched" message and render nothing executable (the only trace is URL-encoded inside Next's JSON payload); `?f=<x>&r=walmart` is ignored.
  - Rate limiting: added (above), verified live.
  - Caching/indexing of search: `no-store` + `noindex` headers verified on `/search/?q=heat`.
  - Content links: `javascript:`/`data:` links in Markdoc no longer render as links.
  - **Design import:** the Stitch file loaded Tailwind from a CDN, Google Fonts, Material Symbols and Google-hosted images. None of that was copied. Fonts are self-hosted from npm (Crimson Pro, PT Sans, PT Mono, all OFL), icons are inline SVG, no images. Verified: a fresh page load makes zero third-party requests.
  - Headers: six headers present on `/`, a guide, `/search/`; one CSP per route.
  - Secrets: none in `.next/static`; editor and `/api/keystatic` return 404 in production with the editor disabled; drafts return 404.
  - Dependencies: `npm audit` 0 vulnerabilities. Added Dependabot, gitleaks and `npm audit` to CI; added `SECURITY.md`.
  - Privacy Policy 1.1: says searches can appear in host request logs and that search counts are kept briefly per IP.

- **2026-11-23 CI fixes.** (1) The bundle secret check grepped for secret *names* and failed on Keystatic's editor code, which mentions its own variable names; it now builds with fake canary secret values and fails only if a canary or a secret-shaped value reaches `.next/static`. (2) Docker builds failed because unset build args arrive as empty strings and `NEXT_PUBLIC_SITE_URL=""` failed URL validation; `src/engine/env.ts` now treats empty values as unset. (3) The gitleaks GitHub Action returned 403 (needs pull-request read access, and a paid license for organization accounts); replaced with the gitleaks CLI container, workflow permissions set to `contents: read`. Verified locally: build with empty env + canaries passes every check step; 16 tests pass.

- **2026-11-23 Creators API adapter.** Reviewed against every Standing rule. Verified: 10 new unit tests (sign-in body, bearer/marketplace headers, 10-ASIN batches, 1.1 s spacing, daily cap, cents conversion, "no results" handling, 5-minute pause after failed sign-in, URL/image allowlists); production build with fake credentials and no network stays static and shows no prices; build against a local fake Amazon made one sign-in, spaced calls ~1.1 s apart, hid an out-of-stock chair and a missing chair from the homepage, and rendered matches with timestamps; CSP `img-src` allows only Amazon's two image hosts; canary secrets absent from `.next/static`.

## Standing practice
- After any AI-generated UI change, run the audit: "Host all fonts, icon libraries, scripts and stylesheets locally instead of fetching them from an external URL or CDN. Then audit the code and list anything else that still sends visitors' data or IP addresses to a third-party company before consent." Log findings above.
- Every phase is checked against the Standing rules before it's called done. Launch requires an empty Open items list or a written decision for each.
