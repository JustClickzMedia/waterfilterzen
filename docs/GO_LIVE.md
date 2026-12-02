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
