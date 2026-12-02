import "server-only";
import type { LiveItem } from "../types.ts";
import { getSite } from "../site.ts";
import { PRICE_MAX_AGE_MS } from "../pricing.ts";
import { CreatorsClient, normalizeVersion, type SearchCriteria } from "./creators-api.ts";
import { TtlCache } from "./cache.ts";

/**
 * Product data layer. The ONLY place that talks to a retailer API.
 *
 * - Off until AMAZON_CREATORS_CREDENTIAL_ID and AMAZON_CREATORS_CREDENTIAL_SECRET are set. While off,
 *   every function returns nothing and pages show "Check price on Amazon" with no price.
 * - Everything from Amazon is kept for at most 1 hour (prices are in every response, and a price may only
 *   be shown inside that window). Pages also re-render at most hourly (`revalidate = 3600`).
 * - Calls are spaced at least 1.1 s apart and capped per day (AMAZON_CREATORS_DAILY_BUDGET), process-wide.
 *
 * Portability: the cache and the call budget live in this process's memory. One instance is fine; with
 * several instances each keeps its own, so lower the budget per instance or move both to a shared store.
 */

const offerCache = new TtlCache<LiveItem>(PRICE_MAX_AGE_MS);
const searchCache = new TtlCache<LiveItem[]>(PRICE_MAX_AGE_MS);
let client: CreatorsClient | null | undefined;

export function creatorsApiConfigured(): boolean {
  return Boolean(process.env.AMAZON_CREATORS_CREDENTIAL_ID && process.env.AMAZON_CREATORS_CREDENTIAL_SECRET);
}

function getClient(): CreatorsClient | null {
  if (client !== undefined) return client;
  const site = getSite();
  if (!creatorsApiConfigured() || !site.retailers.amazon.enabled) return (client = null);
  try {
    client = new CreatorsClient({
      credentialId: process.env.AMAZON_CREATORS_CREDENTIAL_ID!,
      credentialSecret: process.env.AMAZON_CREATORS_CREDENTIAL_SECRET!,
      version: normalizeVersion(process.env.AMAZON_CREATORS_CREDENTIAL_VERSION),
      marketplace: site.retailers.amazon.marketplace,
      partnerTag: site.retailers.amazon.organicTag,
      dailyBudget: Number(process.env.AMAZON_CREATORS_DAILY_BUDGET) || 8000,
      minIntervalMs: 1100,
    });
  } catch (err) {
    console.error(`[creators-api] not started: ${err instanceof Error ? err.message : String(err)}`);
    client = null;
  }
  return client;
}

/**
 * Live data for these ASINs, keyed by ASIN. An entry with inStock=false means Amazon says it can't be
 * bought now (or no longer exists). An ASIN missing from the map means we don't know (API off or failed).
 */
export async function getLiveOffers(asins: string[]): Promise<Map<string, LiveItem>> {
  const out = new Map<string, LiveItem>();
  const c = getClient();
  if (!c) return out;
  const missing: string[] = [];
  for (const a of new Set(asins)) {
    const hit = offerCache.get(a);
    if (hit) out.set(a, hit);
    else missing.push(a);
  }
  if (missing.length) {
    const fresh = await offerCache.dedupe(`batch:${missing.sort().join(",")}`, () => c.getItems(missing));
    for (const [a, item] of fresh) {
      offerCache.set(a, item);
      out.set(a, item);
    }
  }
  return out;
}

/** Current in-stock matches on Amazon for a guide's criteria (Amazon's relevance order), or [] when off. */
export async function searchLiveItems(criteria: SearchCriteria): Promise<LiveItem[]> {
  const c = getClient();
  if (!c || !criteria.keywords.trim()) return [];
  const key = JSON.stringify([criteria.keywords.trim().toLowerCase(), criteria.brand ?? "", criteria.minPriceUsd ?? 0, criteria.maxPriceUsd ?? 0, criteria.minRating ?? 0, criteria.count ?? 8]);
  const hit = searchCache.get(key);
  if (hit) return hit;
  const items = await searchCache.dedupe(key, () => c.searchItems(criteria));
  if (items.length) {
    searchCache.set(key, items);
    for (const i of items) offerCache.set(i.asin, i);
  }
  return items;
}

/** Calls used today (UTC) by this process; for the health of the budget, not shown to visitors. */
export function creatorsCallsToday(): number {
  return getClient()?.usedToday() ?? 0;
}

export { PRICE_MAX_AGE_MS, CONTENT_MAX_AGE_MS, displayablePrice } from "../pricing.ts";
