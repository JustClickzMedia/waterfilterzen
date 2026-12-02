/**
 * Runs every retailer's search at the same time and merges the answers into ONE ListingsResult.
 * Pure (no network, no env), so it is tested directly. listings.ts supplies the real searches.
 *
 * - All searches start together (Promise.allSettled): a slow or failing retailer never blocks the others.
 * - Each retailer also gets a hard time limit, so one stuck API can't hold up a page.
 * - A retailer that is off reports status "off"; one that failed reports "error" (logged server-side).
 * - Results are interleaved (1st Amazon, 1st Walmart, 1st eBay, 2nd Amazon, ...) so each retailer keeps its
 *   own relevance order and no retailer is buried. Duplicate URLs are dropped.
 */
import type { Listing, ListingsResult, RetailerId, RetailerSearchStatus } from "../types.ts";
import { logFailure } from "./http.ts";

export const RETAILER_ORDER: RetailerId[] = ["amazon", "walmart", "ebay"];

/** What one retailer's search returns; `cached` = answered from the 1-hour cache. */
export interface SourceResult {
  listings: Listing[];
  cached: boolean;
}

/** null = this retailer is off (not configured or not enabled). */
export type Sources = Record<RetailerId, (() => Promise<SourceResult>) | null>;

export async function combineSearches(
  query: string,
  sources: Sources,
  opts: { timeoutMs?: number; limit?: number; now?: () => number } = {}
): Promise<ListingsResult> {
  const now = opts.now ?? Date.now;
  const timeoutMs = opts.timeoutMs ?? 9_000;

  const settled = await Promise.allSettled(
    RETAILER_ORDER.map(async (retailer) => {
      const run = sources[retailer];
      if (!run) return { retailer, off: true as const };
      const started = now();
      const result = await withTimeout(run(), timeoutMs, retailer);
      return { retailer, off: false as const, result, ms: now() - started };
    })
  );

  const retailers = {} as Record<RetailerId, RetailerSearchStatus>;
  const perRetailer: Listing[][] = [];
  settled.forEach((s, i) => {
    const retailer = RETAILER_ORDER[i];
    if (s.status === "rejected") {
      logFailure(`${retailer}-listings`, "search", s.reason);
      retailers[retailer] = { status: "error", count: 0, ms: 0, cached: false };
      return;
    }
    const v = s.value;
    if (v.off) {
      retailers[retailer] = { status: "off", count: 0, ms: 0, cached: false };
      return;
    }
    // Never trust a source to label its own retailer correctly.
    const listings = v.result.listings.filter((l) => l.retailer === retailer);
    perRetailer.push(listings);
    retailers[retailer] = { status: "ok", count: listings.length, ms: v.result.cached ? 0 : v.ms, cached: v.result.cached };
  });

  return {
    query,
    fetchedAt: new Date(now()).toISOString(),
    listings: interleave(perRetailer, opts.limit ?? 30),
    retailers,
  };
}

/** Round-robin merge, dropping repeated URLs, up to `limit` items. */
export function interleave(lists: Listing[][], limit: number): Listing[] {
  const out: Listing[] = [];
  const seen = new Set<string>();
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest && out.length < limit; i++) {
    for (const list of lists) {
      const item = list[i];
      if (!item || seen.has(item.url)) continue;
      seen.add(item.url);
      out.push(item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} did not answer within ${ms} ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}
