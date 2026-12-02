import type { RetailerId, SiteConfig } from "./types.ts";

export const RETAILER_NAMES: Record<RetailerId, string> = { amazon: "Amazon", walmart: "Walmart", ebay: "eBay" };

/** A retailer counts as live only when it is enabled AND has its tracking ID. No link is ever shown without tracking. */
export function enabledRetailers(site: SiteConfig): RetailerId[] {
  const r = site.retailers;
  const out: RetailerId[] = [];
  if (r.amazon.enabled && r.amazon.organicTag) out.push("amazon");
  if (r.walmart.enabled && r.walmart.affiliateId) out.push("walmart");
  if (r.ebay.enabled && r.ebay.campaignId) out.push("ebay");
  return out;
}

export function enabledRetailerNames(site: SiteConfig): string[] {
  return enabledRetailers(site).map((r) => RETAILER_NAMES[r]);
}

export function joinNames(names: string[], conj: "and" | "or"): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} ${conj} ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, ${conj} ${names[names.length - 1]}`;
}
