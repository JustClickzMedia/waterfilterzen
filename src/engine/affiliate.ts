import type { SiteConfig } from "./types.ts";

/**
 * Affiliate link builders. Rules:
 * - Never return a retailer link without tracking. A disabled retailer returns null and no button is shown.
 * - Links are plain, visible retailer URLs (no on-site redirect pages).
 * - The organic tag is rendered into the HTML; AffiliateTagSwitcher swaps it for the paid tag
 *   in the browser when the visit started from a paid ad.
 */

export function amazonProductUrl(site: SiteConfig, asin: string): string | null {
  const a = site.retailers.amazon;
  if (!a.enabled || !/^[A-Z0-9]{10}$/.test(asin)) return null;
  return `https://${a.marketplace}/dp/${asin}?tag=${encodeURIComponent(a.organicTag)}`;
}

export function amazonSearchUrl(site: SiteConfig, query: string): string | null {
  const a = site.retailers.amazon;
  const q = query.trim();
  if (!a.enabled || !q) return null;
  return `https://${a.marketplace}/s?k=${encodeURIComponent(q)}&tag=${encodeURIComponent(a.organicTag)}`;
}

/** Walmart and eBay builders stay null until each program is approved and its tracking format verified. */
export function walmartSearchUrl(site: SiteConfig, _query: string): string | null {
  if (!site.retailers.walmart.enabled || !site.retailers.walmart.publisherId) return null;
  // TODO(launch): implement with the tracking format from Walmart's affiliate program once approved.
  return null;
}

export function ebaySearchUrl(site: SiteConfig, _query: string): string | null {
  if (!site.retailers.ebay.enabled || !site.retailers.ebay.campaignId) return null;
  // TODO(launch): implement with eBay Partner Network tracking parameters once approved.
  return null;
}

/** Query-string signals that a visit started from a paid ad. */
export const PAID_SIGNALS = ["gclid", "gbraid", "wbraid", "fbclid", "msclkid", "ttclid", "twclid", "li_fat_id", "epik"];
export const PAID_UTM_MEDIUMS = ["cpc", "ppc", "paid", "paidsocial", "paid_social", "display", "cpm"];

export function isPaidLanding(search: URLSearchParams): boolean {
  if (PAID_SIGNALS.some((k) => search.has(k))) return true;
  const medium = (search.get("utm_medium") || "").toLowerCase();
  return PAID_UTM_MEDIUMS.includes(medium);
}

/** Replace the tag on an Amazon URL. Used client-side for paid visits. */
export function withAmazonTag(href: string, tag: string): string {
  try {
    const u = new URL(href);
    if (!/(^|\.)amazon\.[a-z.]+$/.test(u.hostname)) return href;
    u.searchParams.set("tag", tag);
    return u.toString();
  } catch {
    return href;
  }
}
