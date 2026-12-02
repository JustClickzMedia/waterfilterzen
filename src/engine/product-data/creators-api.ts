/**
 * Amazon Creators API adapter. Server-only (imported only from product-data/index.ts).
 *
 * Built against Amazon's docs (affiliate-program.amazon.com/creatorsapi/docs, checked 2026-11-23):
 * - Token: POST https://api.amazon.com/auth/o2/token (credential version 3.1, North America),
 *   JSON body { grant_type: "client_credentials", client_id, client_secret, scope: "creatorsapi::default" },
 *   returns a bearer token valid for 3600 seconds.
 * - Calls: POST https://creatorsapi.amazon/catalog/v1/getItems and /catalog/v1/searchItems with
 *   "Authorization: Bearer <token>" and "x-marketplace: www.amazon.com". Body fields are camelCase.
 * - GetItems takes up to 10 ASINs; SearchItems returns up to 10 items. minPrice/maxPrice are in cents.
 * - Access starts at 1 request/second and 8,640/day; we stay under both (see Throttle below).
 *
 * Nothing here ever throws to a page: every failure is logged server-side and returns an empty result,
 * so a page falls back to "Check price on Amazon".
 */
import type { LiveItem } from "../types.ts";

export const API_BASE = "https://creatorsapi.amazon/catalog/v1";

/** Token endpoint per credential version (from Amazon's "Using cURL" page). */
export const TOKEN_ENDPOINTS: Record<string, string> = {
  "3.1": "https://api.amazon.com/auth/o2/token", // US, CA, MX, BR
  "3.2": "https://api.amazon.co.uk/auth/o2/token", // UK and EU
  "3.3": "https://api.amazon.co.jp/auth/o2/token", // JP, SG, AU
};

/** "v3.1", "Version 3.1", " 3.1 " → "3.1"; empty → "3.1". Unsupported values are refused by the client. */
export function normalizeVersion(raw: string | undefined): string {
  const v = (raw ?? "").trim().replace(/^(version|ver|v)\s*/i, "");
  return v || "3.1";
}

export interface CreatorsConfig {
  credentialId: string;
  credentialSecret: string;
  version: string;
  marketplace: string;
  partnerTag: string;
  dailyBudget: number;
  minIntervalMs: number;
}

export interface SearchCriteria {
  keywords: string;
  brand?: string | null;
  minPriceUsd?: number | null;
  maxPriceUsd?: number | null;
  minRating?: number | null;
  count?: number | null;
}

const RESOURCES = [
  "itemInfo.title",
  "images.primary.medium",
  "offersV2.listings.price",
  "offersV2.listings.availability",
  "offersV2.listings.isBuyBoxWinner",
];

type Fetch = typeof fetch;

/** Raised internally; callers of the public methods never see it. */
class CreatorsError extends Error {}

export class CreatorsClient {
  private token: { value: string; expiresAt: number } | null = null;
  private tokenPromise: Promise<string> | null = null;
  private authFailedUntil = 0;
  private queue: Promise<unknown> = Promise.resolve();
  private lastCallAt = 0;
  private budget = { day: "", used: 0 };

  private readonly cfg: CreatorsConfig;
  private readonly fetchImpl: Fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(
    cfg: CreatorsConfig,
    fetchImpl: Fetch = fetch,
    now: () => number = Date.now,
    sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
  ) {
    this.cfg = cfg;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.sleep = sleep;
    if (!TOKEN_ENDPOINTS[cfg.version]) {
      throw new Error(
        `Unsupported Creators API credential version "${cfg.version}". Supported: ${Object.keys(TOKEN_ENDPOINTS).join(", ")}.`
      );
    }
  }

  /** Calls used today (UTC), for the health of the daily budget. */
  usedToday(): number {
    return this.budget.day === utcDay(this.now()) ? this.budget.used : 0;
  }

  /** Looks up to any number of ASINs, 10 per call. Missing or invalid ASINs come back as not in stock. */
  async getItems(asins: string[]): Promise<Map<string, LiveItem>> {
    const out = new Map<string, LiveItem>();
    const unique = [...new Set(asins.filter((a) => /^[A-Z0-9]{10}$/.test(a)))];
    for (let i = 0; i < unique.length; i += 10) {
      const batch = unique.slice(i, i + 10);
      try {
        const json = await this.call("getItems", {
          itemIds: batch,
          itemIdType: "ASIN",
          condition: "New",
          marketplace: this.cfg.marketplace,
          partnerTag: this.cfg.partnerTag,
          resources: RESOURCES,
        });
        const fetchedAt = new Date(this.now()).toISOString();
        const items: unknown[] = get(json, ["itemsResult", "items"]) ?? [];
        for (const raw of items) {
          const item = parseItem(raw, fetchedAt);
          if (item) out.set(item.asin, item);
        }
        // Amazon reports invalid or unavailable ASINs in `errors`; anything it did not return is not buyable now.
        for (const asin of batch) if (!out.has(asin)) out.set(asin, unavailable(asin, fetchedAt));
      } catch (err) {
        logFailure("getItems", err);
        // On failure we know nothing: leave these ASINs out so pages keep their picks and show no price.
      }
    }
    return out;
  }

  /** Up to 10 in-stock, new items matching the criteria, in Amazon's relevance order. */
  async searchItems(c: SearchCriteria): Promise<LiveItem[]> {
    const keywords = c.keywords.trim();
    if (!keywords) return [];
    const body: Record<string, unknown> = {
      keywords,
      searchIndex: "All",
      itemCount: clamp(c.count ?? 8, 1, 10),
      availability: "Available",
      condition: "New",
      sortBy: "Relevance",
      marketplace: this.cfg.marketplace,
      partnerTag: this.cfg.partnerTag,
      resources: RESOURCES,
    };
    if (c.brand?.trim()) body.brand = c.brand.trim();
    if (c.minPriceUsd) body.minPrice = Math.round(c.minPriceUsd * 100);
    if (c.maxPriceUsd) body.maxPrice = Math.round(c.maxPriceUsd * 100);
    if (c.minRating) body.minReviewsRating = clamp(Math.floor(c.minRating), 1, 4);
    try {
      const json = await this.call("searchItems", body);
      const fetchedAt = new Date(this.now()).toISOString();
      const items: unknown[] = get(json, ["searchResult", "items"]) ?? [];
      return items.map((r) => parseItem(r, fetchedAt)).filter((i): i is LiveItem => Boolean(i && i.inStock));
    } catch (err) {
      // "No results" is reported by Amazon as an error; that is an empty list, not a failure.
      if (err instanceof CreatorsError && /ResourceNotFound|No results/i.test(err.message)) return [];
      logFailure("searchItems", err);
      return [];
    }
  }

  // ---- internals ---------------------------------------------------------------------------------

  private async call(operation: "getItems" | "searchItems", body: unknown): Promise<unknown> {
    return this.enqueue(async () => {
      this.spend();
      const token = await this.getToken();
      const res = await this.fetchImpl(`${API_BASE}/${operation}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "x-marketplace": this.cfg.marketplace,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      const text = await res.text();
      if (res.status === 401) this.token = null; // expired early: fetch a new one next time
      if (!res.ok) throw new CreatorsError(`${operation} HTTP ${res.status}: ${text.slice(0, 300)}`);
      return JSON.parse(text);
    });
  }

  /** One call at a time, at least minIntervalMs apart (Amazon starts accounts at 1 request/second). */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(async () => {
      const wait = this.lastCallAt + this.cfg.minIntervalMs - this.now();
      if (wait > 0) await this.sleep(wait);
      this.lastCallAt = this.now();
      return task();
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private spend() {
    const day = utcDay(this.now());
    if (this.budget.day !== day) this.budget = { day, used: 0 };
    if (this.budget.used >= this.cfg.dailyBudget) {
      throw new CreatorsError(`Daily Creators API budget of ${this.cfg.dailyBudget} calls used; resuming after midnight UTC.`);
    }
    this.budget.used++;
  }

  private async getToken(): Promise<string> {
    const now = this.now();
    if (this.token && this.token.expiresAt - 60_000 > now) return this.token.value;
    if (now < this.authFailedUntil) throw new CreatorsError("Sign-in to the Creators API failed recently; waiting before retrying.");
    this.tokenPromise ??= this.requestToken().finally(() => (this.tokenPromise = null));
    return this.tokenPromise;
  }

  private async requestToken(): Promise<string> {
    try {
      return await this.requestTokenOnce();
    } catch (err) {
      // Bad credentials or no network: pause sign-in attempts so a build or a busy hour doesn't hammer Amazon.
      this.authFailedUntil = this.now() + 5 * 60_000;
      throw err;
    }
  }

  private async requestTokenOnce(): Promise<string> {
    const res = await this.fetchImpl(TOKEN_ENDPOINTS[this.cfg.version], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: this.cfg.credentialId,
        client_secret: this.cfg.credentialSecret,
        scope: "creatorsapi::default",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
    if (!res.ok || !json.access_token) {
      throw new CreatorsError(`Token request failed with HTTP ${res.status}. Check the credential ID, secret and version.`);
    }
    this.token = { value: json.access_token, expiresAt: this.now() + (json.expires_in ?? 3600) * 1000 };
    return json.access_token;
  }
}

// ---- parsing (exported for tests) ----------------------------------------------------------------

export function parseItem(raw: unknown, fetchedAt: string): LiveItem | null {
  const asin = get<string>(raw, ["asin"]);
  if (!asin || !/^[A-Z0-9]{10}$/.test(asin)) return null;
  const listings: unknown[] = get(raw, ["offersV2", "listings"]) ?? [];
  const listing = listings.find((l) => get(l, ["isBuyBoxWinner"]) === true) ?? listings[0];
  const availability = get<string>(listing, ["availability", "type"]);
  const price = get<string>(listing, ["price", "money", "displayAmount"]);
  return {
    asin,
    retailer: "amazon",
    title: get<string>(raw, ["itemInfo", "title", "displayValue"])?.trim() || null,
    url: safeAmazonUrl(get<string>(raw, ["detailPageURL"])),
    priceDisplay: typeof price === "string" && price.length <= 20 ? price : null,
    rating: null, // The Creators API does not return ratings; we never show them.
    reviewCount: null,
    imageUrl: safeImageUrl(get<string>(raw, ["images", "primary", "medium", "url"])),
    inStock: availability === "IN_STOCK",
    fetchedAt,
  };
}

function unavailable(asin: string, fetchedAt: string): LiveItem {
  return { asin, retailer: "amazon", title: null, url: null, priceDisplay: null, rating: null, reviewCount: null, imageUrl: null, inStock: false, fetchedAt };
}

/** Only https Amazon product URLs from the API are used as links; anything else falls back to our own link builder. */
export function safeAmazonUrl(u: string | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && /(^|\.)amazon\.com$/.test(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Images may only come from Amazon's image hosts, which the CSP also allows. */
export function safeImageUrl(u: string | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && ["m.media-amazon.com", "images-na.ssl-images-amazon.com"].includes(url.hostname)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function get<T = any>(obj: unknown, path: string[]): T | undefined {
  let cur: any = obj;
  for (const k of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  return cur as T;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function logFailure(op: string, err: unknown) {
  // Server log only; never shown to visitors. Never logs credentials or tokens.
  console.error(`[creators-api] ${op} failed: ${err instanceof Error ? err.message : String(err)}`);
}
