import { test } from "node:test";
import assert from "node:assert/strict";
import { CreatorsClient, normalizeVersion, parseItem, safeAmazonUrl, safeImageUrl, type CreatorsConfig } from "../src/engine/product-data/creators-api.ts";
import { TtlCache } from "../src/engine/product-data/cache.ts";

const cfg: CreatorsConfig = {
  credentialId: "id",
  credentialSecret: "secret",
  version: "3.1",
  marketplace: "www.amazon.com",
  partnerTag: "waterfilterzen-20",
  dailyBudget: 3,
  minIntervalMs: 1100,
};

const item = (asin: string, type = "IN_STOCK") => ({
  asin,
  detailPageURL: `https://www.amazon.com/dp/${asin}?tag=waterfilterzen-20&linkCode=ogi`,
  itemInfo: { title: { displayValue: `Chair ${asin}` } },
  images: { primary: { medium: { url: `https://m.media-amazon.com/images/I/${asin}.jpg` } } },
  offersV2: { listings: [{ isBuyBoxWinner: true, availability: { type }, price: { money: { displayAmount: "$1,299.99" } } }] },
});

/** Fake Amazon: records calls, answers the token and API endpoints. */
function fakeAmazon(handler: (path: string, body: any) => { status: number; json: unknown }) {
  const calls: { url: string; body: any; headers: Record<string, string> }[] = [];
  let clock = Date.parse("2026-11-23T12:00:00Z");
  const sleeps: number[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, body, headers: init.headers as Record<string, string> });
    if (url.includes("/auth/o2/token")) {
      return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600, token_type: "bearer" }), { status: 200 });
    }
    const r = handler(new URL(url).pathname, body);
    return new Response(JSON.stringify(r.json), { status: r.status });
  }) as typeof fetch;
  const client = new CreatorsClient(cfg, fetchImpl, () => clock, async (ms) => {
    sleeps.push(ms);
    clock += ms;
  });
  return { client, calls, sleeps, advance: (ms: number) => (clock += ms) };
}

test("signs in with client credentials, then calls getItems with a bearer token and the marketplace header", async () => {
  const { client, calls } = fakeAmazon(() => ({ status: 200, json: { itemsResult: { items: [item("B0DCV6XM83")] } } }));
  const out = await client.getItems(["B0DCV6XM83"]);
  assert.equal(calls[0].url, "https://api.amazon.com/auth/o2/token");
  assert.deepEqual(calls[0].body, { grant_type: "client_credentials", client_id: "id", client_secret: "secret", scope: "creatorsapi::default" });
  assert.equal(calls[1].url, "https://creatorsapi.amazon/catalog/v1/getItems");
  assert.equal(calls[1].headers.Authorization, "Bearer tok");
  assert.equal(calls[1].headers["x-marketplace"], "www.amazon.com");
  assert.equal(calls[1].body.partnerTag, "waterfilterzen-20");
  const got = out.get("B0DCV6XM83")!;
  assert.equal(got.inStock, true);
  assert.equal(got.priceDisplay, "$1,299.99");
  assert.equal(got.rating, null, "ratings are never invented");
});

test("ASINs Amazon does not return come back as not in stock; out-of-stock listings too", async () => {
  const { client } = fakeAmazon(() => ({ status: 200, json: { itemsResult: { items: [item("B0DCV6XM83", "OUT_OF_STOCK")] }, errors: [{ code: "InvalidParameterValue" }] } }));
  const out = await client.getItems(["B0DCV6XM83", "B0GMPBBYLH"]);
  assert.equal(out.get("B0DCV6XM83")!.inStock, false);
  assert.equal(out.get("B0GMPBBYLH")!.inStock, false);
});

test("a failed call returns nothing (pages keep their picks), never throws", async () => {
  const { client } = fakeAmazon(() => ({ status: 500, json: { message: "boom" } }));
  const out = await client.getItems(["B0DCV6XM83"]);
  assert.equal(out.size, 0);
});

test("batches 10 ASINs per call and spaces calls at least 1.1 s apart", async () => {
  const asins = Array.from({ length: 12 }, (_, i) => `B0000000${String(i).padStart(2, "0")}`);
  const { client, calls, sleeps } = fakeAmazon((_p, body) => ({ status: 200, json: { itemsResult: { items: body.itemIds.map((a: string) => item(a)) } } }));
  const out = await client.getItems(asins);
  const apiCalls = calls.filter((c) => c.url.includes("getItems"));
  assert.equal(apiCalls.length, 2);
  assert.equal(apiCalls[0].body.itemIds.length, 10);
  assert.equal(out.size, 12);
  assert.ok(sleeps.some((ms) => ms >= 1100), "second call waited");
});

test("stops at the daily budget", async () => {
  const { client, calls } = fakeAmazon(() => ({ status: 200, json: { itemsResult: { items: [] } } }));
  for (let i = 0; i < 5; i++) await client.getItems([`B00000000${i}`]);
  assert.equal(calls.filter((c) => c.url.includes("getItems")).length, 3);
  assert.equal(client.usedToday(), 3);
});

test("searchItems sends prices in cents, keeps only in-stock items, and treats 'no results' as empty", async () => {
  let reply: { status: number; json: unknown } = { status: 200, json: { searchResult: { items: [item("B0DCV6XM83"), item("B0GMPBBYLH", "OUT_OF_STOCK")] } } };
  const { client, calls } = fakeAmazon(() => reply);
  const found = await client.searchItems({ keywords: "zero gravity massage chair", brand: "Real Relax", maxPriceUsd: 1000, count: 20 });
  const req = calls.find((c) => c.url.endsWith("/searchItems"))!.body;
  assert.equal(req.maxPrice, 100000);
  assert.equal(req.itemCount, 10, "Amazon returns at most 10");
  assert.equal(req.brand, "Real Relax");
  assert.deepEqual(found.map((f) => f.asin), ["B0DCV6XM83"]);
  reply = { status: 404, json: { __type: "com.amazon.creators#ResourceNotFoundException", message: "No results found for your search request" } };
  assert.deepEqual(await client.searchItems({ keywords: "nothing matches this" }), []);
});

test("bad credentials: one sign-in attempt, then a 5-minute pause", async () => {
  const calls: string[] = [];
  const fetchImpl = (async (url: string) => {
    calls.push(url);
    return new Response("{}", { status: 401 });
  }) as typeof fetch;
  const client = new CreatorsClient(cfg, fetchImpl, () => Date.parse("2026-11-23T12:00:00Z"), async () => {});
  await client.getItems(["B0DCV6XM83"]);
  await client.getItems(["B0GMPBBYLH"]);
  assert.equal(calls.filter((u) => u.includes("/auth/o2/token")).length, 1);
});

test("only Amazon links and Amazon image hosts are accepted from the API", () => {
  assert.equal(safeAmazonUrl("javascript:alert(1)"), null);
  assert.equal(safeAmazonUrl("https://evil.example/dp/B0DCV6XM83"), null);
  assert.ok(safeAmazonUrl("https://www.amazon.com/dp/B0DCV6XM83?tag=x"));
  assert.equal(safeImageUrl("https://evil.example/a.jpg"), null);
  assert.ok(safeImageUrl("https://m.media-amazon.com/images/I/a.jpg"));
  assert.equal(parseItem({ asin: "not-an-asin" }, "2026-11-23T12:00:00Z"), null);
});

test("cache entries expire and concurrent loads share one request", async () => {
  let now = 0;
  const cache = new TtlCache<number>(1000, 10, () => now);
  cache.set("a", 1);
  assert.equal(cache.get("a"), 1);
  now = 1000;
  assert.equal(cache.get("a"), undefined);
  let loads = 0;
  const load = async () => ++loads;
  await Promise.all([cache.dedupe("k", load), cache.dedupe("k", load)]);
  assert.equal(loads, 1);
});

test("unsupported credential versions are refused", () => {
  assert.throws(() => new CreatorsClient({ ...cfg, version: "2.1" }));
});

test("credential version tolerates how people type it", () => {
  assert.equal(normalizeVersion("3.1"), "3.1");
  assert.equal(normalizeVersion(" v3.1 "), "3.1");
  assert.equal(normalizeVersion("Version 3.1"), "3.1");
  assert.equal(normalizeVersion(""), "3.1");
  assert.equal(normalizeVersion(undefined), "3.1");
  assert.equal(normalizeVersion("2.1"), "2.1", "left as-is so the client refuses it with a clear log");
});
