import "server-only";
import type { Listing, ListingsResult, LiveItem } from "../types.ts";
import { getSite } from "../site.ts";
import { amazonProductUrl } from "../affiliate.ts";
import { PRICE_MAX_AGE_MS } from "../pricing.ts";
import { TtlCache } from "./cache.ts";
import { creatorsApiConfigured, searchLiveItems } from "./index.ts";
import { EbayClient, type ListingSearch } from "./ebay-api.ts";
import { WalmartClient } from "./walmart-api.ts";
import { combineSearches, type SourceResult } from "./combine.ts";
import { logFailure, usd } from "./http.ts";

/**
 * Listings from Amazon, Walmart and eBay in ONE call: `searchAllRetailers(criteria)`.
 *
 * - The three searches run at the same time (see combine.ts) and come back as one ListingsResult:
 *   a merged `listings` array plus a status per retailer ("off", "ok" or "error", with timing).
 * - Each retailer is off until its credentials AND its tracking ID are set (no link without tracking):
 *   Amazon: AMAZON_CREATORS_* + organicTag; eBay: EBAY_CLIENT_ID/SECRET + ebay.campaignId;
 *   Walmart: WALMART_CONSUMER_ID/PRIVATE_KEY + walmart.publisherId. Plus `enabled: true` in site.config.ts.
 * - Answers are cached for 1 hour per retailer and query (prices may only be shown inside that window).
 *
 * Portability: caches and call budgets live in this process's memory (same as the Amazon adapter).
 */

/** What to look for. brand and minRating narrow Amazon only (the other APIs have no matching filter). */
export interface AllRetailersSearch extends ListingSearch {
  brand?: string | null;
  minRating?: number | null;
  /** Most listings in the merged result (default 30). */
  limit?: number;
}

const ebayCache = new TtlCache<Listing[]>(PRICE_MAX_AGE_MS);
const walmartCache = new TtlCache<Listing[]>(PRICE_MAX_AGE_MS);
let ebay: EbayClient | null | undefined;
let walmart: WalmartClient | null | undefined;

export function ebayConfigured(): boolean {
  const e = getSite().retailers.ebay;
  return Boolean(e.enabled && e.campaignId && process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET);
}

export function walmartConfigured(): boolean {
  const w = getSite().retailers.walmart;
  return Boolean(w.enabled && w.publisherId && process.env.WALMART_CONSUMER_ID && process.env.WALMART_PRIVATE_KEY);
}

function getEbay(): EbayClient | null {
  if (ebay !== undefined) return ebay;
  if (!ebayConfigured()) return (ebay = null);
  const site = getSite();
  try {
    ebay = new EbayClient({
      clientId: process.env.EBAY_CLIENT_ID!,
      clientSecret: process.env.EBAY_CLIENT_SECRET!,
      campaignId: site.retailers.ebay.campaignId!,
      referenceId: site.id,
      dailyBudget: Number(process.env.EBAY_DAILY_BUDGET) || 4000,
      minIntervalMs: 250,
    });
  } catch (err) {
    logFailure("ebay-api", "start", err);
    ebay = null;
  }
  return ebay;
}

function getWalmart(): WalmartClient | null {
  if (walmart !== undefined) return walmart;
  if (!walmartConfigured()) return (walmart = null);
  const site = getSite();
  try {
    walmart = new WalmartClient({
      consumerId: process.env.WALMART_CONSUMER_ID!,
      privateKeyPem: process.env.WALMART_PRIVATE_KEY!,
      keyVersion: process.env.WALMART_KEY_VERSION || "1",
      publisherId: site.retailers.walmart.publisherId!,
      dailyBudget: Number(process.env.WALMART_DAILY_BUDGET) || 4000,
      minIntervalMs: 250,
    });
  } catch (err) {
    logFailure("walmart-api", "start", err);
    walmart = null;
  }
  return walmart;
}

/** Search all three retailers at once and get back one merged result. Never throws. */
export async function searchAllRetailers(c: AllRetailersSearch): Promise<ListingsResult> {
  const query = c.keywords.trim();
  const key = JSON.stringify([query.toLowerCase(), c.minPriceUsd ?? 0, c.maxPriceUsd ?? 0, c.count ?? 8]);
  const amazonOn = creatorsApiConfigured() && getSite().retailers.amazon.enabled;
  const eb = getEbay();
  const wm = getWalmart();

  return combineSearches(
    query,
    {
      amazon: amazonOn ? () => amazonSource(c) : null,
      walmart: wm ? () => cached(walmartCache, key, () => wm.search(c)) : null,
      ebay: eb ? () => cached(ebayCache, key, () => eb.search(c)) : null,
    },
    { limit: c.limit ?? 30 }
  );
}

/** Amazon goes through the existing Creators API layer (its own cache, throttle and daily budget). */
async function amazonSource(c: AllRetailersSearch): Promise<SourceResult> {
  const items = await searchLiveItems({
    keywords: c.keywords,
    brand: c.brand ?? null,
    minPriceUsd: c.minPriceUsd,
    maxPriceUsd: c.maxPriceUsd,
    minRating: c.minRating ?? null,
    count: Math.min(10, c.count ?? 8),
  });
  const site = getSite();
  const listings = items
    .map((i): Listing | null => {
      const url = i.url ?? amazonProductUrl(site, i.asin);
      if (!url || !i.title) return null;
      return {
        retailer: "amazon",
        id: i.asin,
        title: i.title,
        url,
        priceDisplay: i.priceDisplay,
        priceValue: amazonPriceValue(i),
        imageUrl: i.imageUrl,
        condition: "New",
        fetchedAt: i.fetchedAt,
      };
    })
    .filter((l): l is Listing => l !== null);
  return { listings, cached: false };
}

function amazonPriceValue(i: LiveItem): number | null {
  return usd(i.priceDisplay?.replace(/[^0-9.]/g, ""))?.value ?? null;
}

async function cached(cache: TtlCache<Listing[]>, key: string, load: () => Promise<Listing[]>): Promise<SourceResult> {
  const hit = cache.get(key);
  if (hit) return { listings: hit, cached: true };
  const listings = await cache.dedupe(key, load);
  cache.set(key, listings);
  return { listings, cached: false };
}

/** Calls used today by this process, per retailer (for health checks; never shown to visitors). */
export function listingCallsToday(): { ebay: number; walmart: number } {
  return { ebay: getEbay()?.usedToday() ?? 0, walmart: getWalmart()?.usedToday() ?? 0 };
}
