# Content quality rules

Kenneth's rule (2026-11-28): the site grows by publishing pages that carry real, checked data for someone searching, never by publishing pages to fill keywords. This keeps us clear of Google's spam policies on **scaled content abuse** (many pages made mainly to manipulate rankings, however they are produced) and **thin affiliation** (affiliate pages that add nothing of their own). Source: Google Search Central, "Spam policies for Google web search" and the March 2024 spam policy update.

These rules apply to every page (buying guides, chair pages, explainers, fit/measurement pages), whether Kenneth or Claude writes it. `npm run verify:content` enforces the ones marked **[checked]** and runs in CI, so a published page that breaks them fails the build.

## The publish test: every page must pass all of these

1. **One page per search.** A page answers a question no other page on the site answers. Two published guides may not target the same keyword or close variant (e.g. "under $1000" and "under 1000"). If two pages would compete for the same search, merge them and redirect the old URL. **[checked: duplicate target keyword = error]**
2. **No templated pages.** No page is another page with a few words swapped ("best massage chair for [condition]" × 20, "under $[price]" for every price). Real guides on this site share 0–8% of their wording. **[checked: 15%+ shared wording = warning, 30%+ = error]**
3. **Real data on the page.** At least one table or fact comes from our own checked records and shows its date: chair specs from the manufacturer or listing with "verified on", list-price checks with "checked on". Where a listing doesn't state something, we write "not stated". Never guess. **[checked: chair picks must exist, have a "specs verified on" date and a "who should skip it"]**
4. **Enough substance.** Buying guides carry about 1,500+ words of guide text, 3–5 FAQs and verified picks. **[checked]** Explainers and chair pages are as long as the answer needs, not padded to a word count.
5. **Useful without the Amazon button.** A reader who never clicks through still leaves knowing more (whether a chair fits their height, weight, doorway or room; what a feature actually does).
6. **No medical claims.** Never say a chair treats, cures, heals or fixes a condition. Use "owners report relief" or "features that help with…". **[checked: treatment wording = error]**
7. **One condition page per group.** Related conditions (back pain, lower back, neck, sciatica) share one page with a section each, not a page each. **[checked: more than one published condition page = warning]**
8. **Kept current.** Every page can be re-checked when listings change. Guides are re-checked every 120 days and chair specs every 180 days. If we can't maintain a page, we don't publish it. **[checked: overdue = warning]**
9. **A person signs it off.** Claude can draft, but Kenneth reviews every page before it is published, and chair records name who verified them (`verifiedBy`).

## Pace and scale

- Grow by the data we have, not by a page-count target. Rough first-year shape: 8–12 buying guides, one page per chair we have actually verified, 3–5 fit/measurement pages, 5–8 explainers. Dozens of pages, not thousands.
- A chair page only exists for a chair with a complete verified record. No pages for chairs we have only seen in search results.
- Publish in small batches (a few pages a week at most) so each one gets reviewed properly.
- Every 6–10 weeks, check Search Console's Queries report per page: grow the page types that pick up searches; merge or improve the ones that don't.

## When the check fails

- **Same keyword:** merge the two pages, keep the stronger URL, redirect the other.
- **Shared wording:** rewrite the newer page around its own data, or merge it into the older one.
- **Condition pages:** fold the extra condition into the main condition page as a section.
- **Overdue re-check:** re-verify the chair or guide facts, then update the date. Change the date only when the content actually changed.
