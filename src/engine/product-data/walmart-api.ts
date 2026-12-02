/**
 * Walmart Affiliate (walmart.io) Product API client (search). Server-only (imported only from product-data/listings.ts).
 *
 * Built against walmart.io's Affiliates docs (checked 2026-12-02):
 * - Search: GET https://developer.api.walmart.com/api-proxy/service/affil/product/v2/search
 *   ?query=...&numItems=1-25&publisherId=<Impact publisher ID>. Results are items available online.
 * - Every call is signed. Headers: WM_CONSUMER.ID, WM_CONSUMER.INTIMESTAMP (epoch ms), WM_SEC.KEY_VERSION,
 *   WM_SEC.AUTH_SIGNATURE = base64(RSA-SHA256 over "<consumer id>\n<timestamp>\n<key version>\n") made with
 *   the private key whose public half you uploaded to walmart.io.
 * - With publisherId set, productTrackingUrl is the Impact affiliate link that Walmart pays on. A result
 *   without a tracked link is dropped (no link without tracking).
 *
 * Failures never reach a page: they're logged and the caller gets [] (shown as status "error").
 */
import { createPrivateKey, createSign, type KeyObject } from "node:crypto";
import type { Listing } from "../types.ts";
import type { ListingSearch } from "./ebay-api.ts";
import { CallGate, clamp, get, httpsUrlOn, usd } from "./http.ts";

export const WALMART_SEARCH_URL = "https://developer.api.walmart.com/api-proxy/service/affil/product/v2/search";

export interface WalmartConfig {
  consumerId: string;
  /** PEM private key (PKCS#8 or PKCS#1). "\n" written as two characters is accepted. */
  privateKeyPem: string;
  keyVersion: string;
  /** Impact publisher (account) ID; makes productTrackingUrl an affiliate link. */
  publisherId: string;
  dailyBudget: number;
  minIntervalMs: number;
}

type Fetch = typeof fetch;

export class WalmartClient {
  private readonly cfg: WalmartConfig;
  private readonly key: KeyObject;
  private readonly fetchImpl: Fetch;
  private readonly now: () => number;
  private readonly gate: CallGate;

  constructor(cfg: WalmartConfig, fetchImpl: Fetch = fetch, now: () => number = Date.now, sleep?: (ms: number) => Promise<void>) {
    if (!/^\d{4,12}$/.test(cfg.publisherId)) throw new Error("Walmart publisher ID must be your Impact publisher (account) ID, digits only.");
    // Throws early (and the client stays off) if the key is not a valid private key.
    this.key = createPrivateKey(cfg.privateKeyPem.replace(/\\n/g, "\n").trim());
    this.cfg = cfg;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.gate = new CallGate("Walmart API", cfg.minIntervalMs, cfg.dailyBudget, now, sleep);
  }

  usedToday(): number {
    return this.gate.usedToday();
  }

  /** Signed headers for one call (exported shape is tested against the documented canonical string). */
  signedHeaders(timestamp = String(this.now())): Record<string, string> {
    const canonical = `${this.cfg.consumerId}\n${timestamp}\n${this.cfg.keyVersion}\n`;
    const signature = createSign("RSA-SHA256").update(canonical).sign(this.key, "base64");
    return {
      "WM_CONSUMER.ID": this.cfg.consumerId,
      "WM_CONSUMER.INTIMESTAMP": timestamp,
      "WM_SEC.KEY_VERSION": this.cfg.keyVersion,
      "WM_SEC.AUTH_SIGNATURE": signature,
      Accept: "application/json",
    };
  }

  /** Items for the keywords in Walmart's relevance order. Throws on failure (caller logs). */
  async search(c: ListingSearch): Promise<Listing[]> {
    const q = c.keywords.trim();
    if (!q) return [];
    const want = clamp(c.count ?? 8, 1, 25);
    const params = new URLSearchParams({ query: q, numItems: String(want), publisherId: this.cfg.publisherId });
    const json = await this.gate.run(async () => {
      const res = await this.fetchImpl(`${WALMART_SEARCH_URL}?${params}`, {
        headers: this.signedHeaders(),
        signal: AbortSignal.timeout(8_000),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`search HTTP ${res.status}: ${text.slice(0, 300)}`);
      return JSON.parse(text) as unknown;
    });
    const fetchedAt = new Date(this.now()).toISOString();
    const items: unknown[] = get(json, ["items"]) ?? [];
    // The API has no price filter, so the guide's price range is applied here.
    return items
      .map((raw) => parseWalmartItem(raw, fetchedAt, this.cfg.publisherId))
      .filter((l): l is Listing => l !== null)
      .filter((l) => inRange(l.priceValue, c.minPriceUsd, c.maxPriceUsd));
  }
}

/** One Walmart item → Listing. Dropped (null) when out of stock or without a tracked link, a name or a price. */
export function parseWalmartItem(raw: unknown, fetchedAt: string, publisherId: string): Listing | null {
  const id = get<number | string>(raw, ["itemId"]);
  const title = get<string>(raw, ["name"])?.trim();
  const url = trackedWalmartUrl(get(raw, ["productTrackingUrl"]), publisherId);
  const price = usd(get(raw, ["salePrice"]));
  const stock = get<string>(raw, ["stock"]);
  const online = get<boolean>(raw, ["availableOnline"]);
  if (id == null || !title || !url || !price) return null;
  if (online === false || (stock && !/^available$/i.test(stock))) return null;
  return {
    retailer: "walmart",
    id: String(id),
    title: title.slice(0, 200),
    url,
    priceDisplay: price.display,
    priceValue: price.value,
    imageUrl: httpsUrlOn(get(raw, ["mediumImage"]) ?? get(raw, ["thumbnailImage"]), ["i5.walmartimages.com"]),
    condition: "New",
    fetchedAt,
  };
}

/** Only https Walmart links that carry our Impact publisher ID count as tracked. */
export function trackedWalmartUrl(u: unknown, publisherId: string): string | null {
  const url = httpsUrlOn(u, ["walmart.com"]);
  return url && url.includes(publisherId) ? url : null;
}

function inRange(v: number | null, min?: number | null, max?: number | null): boolean {
  if (v == null) return false;
  if (min && v < min) return false;
  if (max && v > max) return false;
  return true;
}
