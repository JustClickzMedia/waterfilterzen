/**
 * eBay Browse API client (search). Server-only (imported only from product-data/listings.ts).
 *
 * Built against eBay's docs (developer.ebay.com, checked 2026-12-02):
 * - Token: POST https://api.ebay.com/identity/v1/oauth2/token with HTTP Basic auth (client ID + secret),
 *   form body grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope. Valid ~2 hours.
 * - Search: GET https://api.ebay.com/buy/browse/v1/item_summary/search?q=...&limit=...&filter=...
 *   with headers X-EBAY-C-MARKETPLACE-ID: EBAY_US and
 *   X-EBAY-C-ENDUSERCTX: affiliateCampaignId=<EPN campaign ID>,affiliateReferenceId=<site id>.
 * - With that header eBay returns itemAffiliateWebUrl. eBay Partner Network only pays on that URL, so a
 *   result without it is dropped (no link without tracking).
 * - Production use of the Buy APIs needs eBay's approval of the developer app.
 *
 * Failures never reach a page: they're logged and the caller gets [] (shown as status "error").
 */
import type { Listing } from "../types.ts";
import { CallGate, clamp, get, httpsUrlOn, usd } from "./http.ts";

export const EBAY_TOKEN_URL = "https://api.ebay.com/identity/v1/oauth2/token";
export const EBAY_SEARCH_URL = "https://api.ebay.com/buy/browse/v1/item_summary/search";
const SCOPE = "https://api.ebay.com/oauth/api_scope";

export interface EbayConfig {
  clientId: string;
  clientSecret: string;
  /** eBay Partner Network campaign ID (10 digits). */
  campaignId: string;
  /** Shows in EPN reports which site sent the sale, e.g. "waterfilterzen". */
  referenceId: string;
  dailyBudget: number;
  minIntervalMs: number;
}

export interface ListingSearch {
  keywords: string;
  minPriceUsd?: number | null;
  maxPriceUsd?: number | null;
  count?: number | null;
}

type Fetch = typeof fetch;

export class EbayClient {
  private token: { value: string; expiresAt: number } | null = null;
  private tokenPromise: Promise<string> | null = null;
  private authFailedUntil = 0;
  private readonly cfg: EbayConfig;
  private readonly fetchImpl: Fetch;
  private readonly now: () => number;
  private readonly gate: CallGate;

  constructor(cfg: EbayConfig, fetchImpl: Fetch = fetch, now: () => number = Date.now, sleep?: (ms: number) => Promise<void>) {
    if (!/^\d{10}$/.test(cfg.campaignId)) throw new Error("eBay campaign ID must be the 10-digit EPN campaign ID.");
    this.cfg = cfg;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.gate = new CallGate("eBay API", cfg.minIntervalMs, cfg.dailyBudget, now, sleep);
  }

  usedToday(): number {
    return this.gate.usedToday();
  }

  /** New, Buy It Now listings for the keywords, in eBay's best-match order. Throws on failure (caller logs). */
  async search(c: ListingSearch): Promise<Listing[]> {
    const q = c.keywords.trim();
    if (!q) return [];
    const filters = ["buyingOptions:{FIXED_PRICE}", "conditions:{NEW}", "deliveryCountry:US"];
    if (c.minPriceUsd || c.maxPriceUsd) {
      filters.push(`price:[${c.minPriceUsd ?? ""}..${c.maxPriceUsd ?? ""}]`, "priceCurrency:USD");
    }
    const params = new URLSearchParams({ q, limit: String(clamp(c.count ?? 8, 1, 50)), filter: filters.join(",") });
    const json = await this.gate.run(async () => {
      const token = await this.getToken();
      const res = await this.fetchImpl(`${EBAY_SEARCH_URL}?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
          "X-EBAY-C-ENDUSERCTX": `affiliateCampaignId=${this.cfg.campaignId},affiliateReferenceId=${encodeURIComponent(this.cfg.referenceId)}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8_000),
      });
      const text = await res.text();
      if (res.status === 401) this.token = null;
      if (!res.ok) throw new Error(`search HTTP ${res.status}: ${text.slice(0, 300)}`);
      return JSON.parse(text) as unknown;
    });
    const fetchedAt = new Date(this.now()).toISOString();
    const items: unknown[] = get(json, ["itemSummaries"]) ?? [];
    return items.map((raw) => parseEbayItem(raw, fetchedAt)).filter((l): l is Listing => l !== null);
  }

  private async getToken(): Promise<string> {
    const now = this.now();
    if (this.token && this.token.expiresAt - 60_000 > now) return this.token.value;
    if (now < this.authFailedUntil) throw new Error("eBay sign-in failed recently; waiting before retrying.");
    this.tokenPromise ??= this.requestToken().finally(() => (this.tokenPromise = null));
    return this.tokenPromise;
  }

  private async requestToken(): Promise<string> {
    try {
      const basic = Buffer.from(`${this.cfg.clientId}:${this.cfg.clientSecret}`).toString("base64");
      const res = await this.fetchImpl(EBAY_TOKEN_URL, {
        method: "POST",
        headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "client_credentials", scope: SCOPE }).toString(),
        signal: AbortSignal.timeout(8_000),
      });
      const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
      if (!res.ok || !json.access_token) throw new Error(`token HTTP ${res.status}. Check EBAY_CLIENT_ID and EBAY_CLIENT_SECRET.`);
      this.token = { value: json.access_token, expiresAt: this.now() + (json.expires_in ?? 7200) * 1000 };
      return json.access_token;
    } catch (err) {
      // Bad credentials or no network: pause sign-in attempts for 5 minutes.
      this.authFailedUntil = this.now() + 5 * 60_000;
      throw err;
    }
  }
}

/** One eBay item summary → Listing. Dropped (null) without a tracked affiliate URL, a title or a USD price. */
export function parseEbayItem(raw: unknown, fetchedAt: string): Listing | null {
  const id = get<string>(raw, ["itemId"]);
  const title = get<string>(raw, ["title"])?.trim();
  const url = httpsUrlOn(get(raw, ["itemAffiliateWebUrl"]), ["ebay.com"]);
  const currency = get<string>(raw, ["price", "currency"]);
  const price = currency === "USD" ? usd(get(raw, ["price", "value"])) : null;
  if (!id || !title || !url || !price) return null;
  return {
    retailer: "ebay",
    id,
    title: title.slice(0, 200),
    url,
    priceDisplay: price.display,
    priceValue: price.value,
    imageUrl: httpsUrlOn(get(raw, ["image", "imageUrl"]), ["i.ebayimg.com"]),
    condition: get<string>(raw, ["condition"])?.slice(0, 40) ?? null,
    fetchedAt,
  };
}
