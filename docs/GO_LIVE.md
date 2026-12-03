# Go-live checklist: WaterFilterZen

Everything left before waterfilterzen.com goes live, in order. Items marked **(Kenneth)** need your accounts or decisions; Claude can do the rest.

## 1. Content (nothing publishes without verified data)
- [ ] Research systems for the first guide (best water filtration system for home): manufacturer spec pages, ASINs, and certifications checked in the certifier's own listing (NSF, IAPMO, WQA). Load them in `/keystatic` → Water systems, each with a source URL and a verified date.
- [ ] **(Kenneth)** Confirm each researched system on its Amazon page.
- [ ] Write guides in the order of `docs/KEYWORDS.md` (one page per search pool). Each needs 1,500+ words, 5+ verified picks with "who should skip it", 3-5 FAQs, and `npm run verify:content` passing.
- [ ] **(Kenneth)** Sign off each guide before it is set to Published.

## 2. Domain and hosting
- [x] **(Kenneth)** Domain chosen: waterfilterzen.com (2026-12-02).
- [ ] **(Kenneth)** Register it if not already done. Turn on WHOIS privacy, domain lock and auto-renew.
- [ ] Host: new Vercel project `waterfilterzen` from this repo. Env vars from `.env.example`; `NEXT_PUBLIC_SITE_ID=waterfilterzen`, `NEXT_PUBLIC_SITE_URL=https://www.waterfilterzen.com`; redirect the apex to `www`.
- [ ] **(Kenneth)** Create the mailbox hello@waterfilterzen.com (it's on the Contact, Accessibility and Privacy pages).

## 3. Amazon Associates
- [x] Tracking IDs created 2026-12-02: `waterfilterzen-20` (organic) and `waterfilterszen-20` (visits from paid ads). Both are in `sites/waterfilterzen/site.config.ts`.
- [ ] **(Kenneth)** Add waterfilterzen.com to your Associates profile (Account settings → website list) before the site goes live.
- [ ] Creators API: off until the account qualifies; same steps as MassageChairsZen (credentials only in the host's env).

## 3b. Retailer listings: Amazon, Walmart and eBay (code done 2026-12-02)
`searchAllRetailers()` (in `src/engine/product-data/listings.ts`) searches all three stores at the same time and returns one combined result: a merged `listings` list plus each store's status ("off", "ok" or "error"). Guides and the search page show those listings. Each store stays off until its keys and tracking ID are in place:

- [ ] **Amazon (Creators API):** **(Kenneth)** needs 10 qualifying sales in 30 days first. Then Associates Central → Tools → Creators API → create credentials and put `AMAZON_CREATORS_CREDENTIAL_ID` / `_SECRET` in the host's env.
- [ ] **eBay:** **(Kenneth)** (1) join eBay Partner Network (partnernetwork.ebay.com) and create a campaign for WaterFilterZen; send Claude the 10-digit campaign ID. (2) Create a developer account at developer.ebay.com, create an app, get its **Production** keyset, and apply for Buy API (Browse) production access. Put the App ID in `EBAY_CLIENT_ID` and the Cert ID in `EBAY_CLIENT_SECRET` in the host's env (never in chat or the repo). Claude then sets `ebay: { enabled: true, campaignId: "…" }` in `site.config.ts`.
- [ ] **Walmart:** **(Kenneth)** (1) apply to Walmart's affiliate program on Impact (impact.com); once approved, send Claude your Impact publisher (account) ID. (2) At walmart.io create an application, generate an RSA key pair, upload the public key, and note the Consumer ID and key version. Put `WALMART_CONSUMER_ID`, `WALMART_PRIVATE_KEY` (the PEM) and `WALMART_KEY_VERSION` in the host's env. Claude then sets `walmart: { enabled: true, publisherId: "…" }`.
- Status 2026-12-02: **eBay Partner Network** applied (account "Elliottz LLC", USD, site www.waterfilterzen.com), under review ~24h. **eBay Developers** account `elliottz-07` registered, pending approval (1+ business day). **Walmart Affiliates** application submitted, under review. walmart.io app not created yet (waits for Walmart approval and the Impact publisher ID).
- [ ] After each store is switched on: one test search on a preview deploy to confirm results and tracked links (see `docs/SECURITY-ARCHITECTURE.md` open items).
- [ ] Add each store to `affiliate-disclosure.mdoc` when it goes live (the page already says it will list each program).

## 4. Analytics and Search Console
- [ ] **(Kenneth)** Google Analytics: its own property "WaterFilterZen" (2-month retention, Google signals off). Put the Measurement ID in the host env.
- [ ] **(Kenneth)** Search Console Domain property `sc-domain:waterfilterzen.com` (manual TXT record); submit the sitemap.
- [ ] Optional: Microsoft Clarity project and AWeber list for WaterFilterZen, as on MassageChairsZen.

## 5. Meta ads (the launch traffic)
- [ ] **(Kenneth)** Verify waterfilterzen.com in Meta Business Manager; set the Meta Pixel ID in the host env (it loads only after consent).
- Ads link **only** to a real WaterFilterZen guide page. Never to Amazon, never to a redirect or doorway page.
- No Amazon name, URL or "buy on Amazon" wording in any ad. No health or "safe water" promises in ads: the same claim rules as the site apply.
- Ad visits automatically use the paid tag (`waterfilterszen-20`) on every Amazon link for the rest of the visit (detected from `fbclid`, `utm_medium=cpc/paid/...` and the other ad click IDs). Use UTM tags on every ad.
- Watch the paid tag's numbers separately in Associates. If its sales are disqualified, stop the ads.
