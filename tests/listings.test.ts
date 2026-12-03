/** Tests for the eBay and Walmart clients and the combined all-retailer search (no network: fetch is faked). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { combineSearches, interleave, type Sources } from "../src/engine/product-data/combine.ts";
import { EbayClient, parseEbayItem, EBAY_TOKEN_URL } from "../src/engine/product-data/ebay-api.ts";
import { WalmartClient, parseWalmartItem, trackedWalmartUrl } from "../src/engine/product-data/walmart-api.ts";
import type { Listing, RetailerId } from "../src/engine/types.ts";

const AT = "2026-12-02T15:00:00.000Z";
const noSleep = async () => {};

function listing(retailer: RetailerId, id: string): Listing {
  return { retailer, id, title: `${retailer} ${id}`, url: `https://${retailer}.example/${id}`, priceDisplay: "$10.00", priceValue: 10, imageUrl: null, condition: "New", fetchedAt: AT };
}

// ---- combined search ------------------------------------------------------------------------------

test("all retailers run at the same time and come back as one object", async () => {
  const started: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const slow = (r: RetailerId) => async () => {
    started.push(r);
    await gate;
    return { listings: [listing(r, "1"), listing(r, "2")], cached: false };
  };
  const pending = combineSearches("water filter", { amazon: slow("amazon"), walmart: slow("walmart"), ebay: slow("ebay") });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(started.sort(), ["amazon", "ebay", "walmart"], "all three started before any finished");
  release();
  const res = await pending;
  assert.equal(res.query, "water filter");
  assert.deepEqual(
    res.listings.map((l) => `${l.retailer}:${l.id}`),
    ["amazon:1", "walmart:1", "ebay:1", "amazon:2", "walmart:2", "ebay:2"],
    "interleaved so each store keeps its own order"
  );
  for (const r of ["amazon", "walmart", "ebay"] as const) assert.equal(res.retailers[r].status, "ok");
});

test("a failing or stuck retailer doesn't block the others", async () => {
  const sources: Sources = {
    amazon: async () => ({ listings: [listing("amazon", "a")], cached: true }),
    walmart: async () => {
      throw new Error("HTTP 500");
    },
    ebay: () => new Promise(() => {}), // never answers
  };
  const orig = console.error;
  console.error = () => {};
  try {
    const res = await combineSearches("q", sources, { timeoutMs: 20 });
    assert.deepEqual(res.listings.map((l) => l.id), ["a"]);
    assert.equal(res.retailers.amazon.status, "ok");
    assert.equal(res.retailers.amazon.cached, true);
    assert.equal(res.retailers.walmart.status, "error");
    assert.equal(res.retailers.ebay.status, "error");
  } finally {
    console.error = orig;
  }
});

test("retailers that are off report 'off'; mislabelled results are dropped", async () => {
  const res = await combineSearches("q", {
    amazon: null,
    walmart: async () => ({ listings: [listing("ebay", "x"), listing("walmart", "w")], cached: false }),
    ebay: null,
  });
  assert.equal(res.retailers.amazon.status, "off");
  assert.equal(res.retailers.ebay.status, "off");
  assert.deepEqual(res.listings.map((l) => `${l.retailer}:${l.id}`), ["walmart:w"]);
});

test("interleave drops repeated URLs and respects the limit", () => {
  const a = [listing("amazon", "1"), listing("amazon", "2")];
  const dup = { ...listing("walmart", "9"), url: a[0].url };
  assert.equal(interleave([a, [dup, listing("walmart", "3")]], 10).length, 3);
  assert.equal(interleave([a, [listing("walmart", "3")]], 2).length, 2);
});

// ---- eBay ------------------------------------------------------------------------------------------

const ebayItem = {
  itemId: "v1|1234|0",
  title: "iSpring WGB32B 3-Stage Whole House Water Filter",
  price: { value: "429.99", currency: "USD" },
  image: { imageUrl: "https://i.ebayimg.com/images/g/abc/s-l225.jpg" },
  itemAffiliateWebUrl: "https://www.ebay.com/itm/1234?mkcid=1&campid=5339000000",
  itemWebUrl: "https://www.ebay.com/itm/1234",
  condition: "New",
};

test("eBay items need the tracked affiliate URL and a USD price", () => {
  const l = parseEbayItem(ebayItem, AT)!;
  assert.equal(l.retailer, "ebay");
  assert.equal(l.priceDisplay, "$429.99");
  assert.equal(l.url, ebayItem.itemAffiliateWebUrl);
  assert.equal(parseEbayItem({ ...ebayItem, itemAffiliateWebUrl: undefined }, AT), null, "untracked → dropped");
  assert.equal(parseEbayItem({ ...ebayItem, itemAffiliateWebUrl: "https://evil.example/x" }, AT), null);
  assert.equal(parseEbayItem({ ...ebayItem, price: { value: "10", currency: "GBP" } }, AT), null);
  assert.equal(parseEbayItem({ ...ebayItem, image: { imageUrl: "https://evil.example/a.jpg" } }, AT)!.imageUrl, null);
});

test("eBay client gets a token, then searches with the EPN header and filters", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url === EBAY_TOKEN_URL) return new Response(JSON.stringify({ access_token: "tok", expires_in: 7200 }), { status: 200 });
    return new Response(JSON.stringify({ itemSummaries: [ebayItem] }), { status: 200 });
  }) as typeof fetch;
  const c = new EbayClient(
    { clientId: "id", clientSecret: "secret", campaignId: "5339000000", referenceId: "waterfilterzen", dailyBudget: 10, minIntervalMs: 0 },
    fakeFetch,
    () => Date.parse(AT),
    noSleep
  );
  const res = await c.search({ keywords: "whole house water filter", maxPriceUsd: 1000, count: 5 });
  assert.equal(res.length, 1);
  assert.equal(calls[0].url, EBAY_TOKEN_URL);
  assert.equal((calls[0].init.headers as Record<string, string>).Authorization, `Basic ${Buffer.from("id:secret").toString("base64")}`);
  const search = new URL(calls[1].url);
  assert.equal(search.searchParams.get("q"), "whole house water filter");
  assert.equal(search.searchParams.get("limit"), "5");
  assert.match(search.searchParams.get("filter")!, /conditions:\{NEW\}/);
  assert.match(search.searchParams.get("filter")!, /price:\[\.\.1000\]/);
  const h = calls[1].init.headers as Record<string, string>;
  assert.equal(h["X-EBAY-C-MARKETPLACE-ID"], "EBAY_US");
  assert.equal(h["X-EBAY-C-ENDUSERCTX"], "affiliateCampaignId=5339000000,affiliateReferenceId=waterfilterzen");
  await c.search({ keywords: "softener" });
  assert.equal(calls.filter((x) => x.url === EBAY_TOKEN_URL).length, 1, "token is reused");
});

test("eBay client refuses a campaign ID that isn't 10 digits", () => {
  assert.throws(() => new EbayClient({ clientId: "a", clientSecret: "b", campaignId: "abc", referenceId: "x", dailyBudget: 1, minIntervalMs: 0 }));
});

// ---- Walmart ---------------------------------------------------------------------------------------

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

const walmartItem = {
  itemId: 123456789,
  name: "Pelican Whole House Water Filter",
  salePrice: 899.0,
  mediumImage: "https://i5.walmartimages.com/asr/abc.jpeg",
  productTrackingUrl: "https://goto.walmart.com/c/1234567/568844/9383?u=https%3A%2F%2Fwww.walmart.com%2Fip%2F123456789",
  stock: "Available",
  availableOnline: true,
};

test("Walmart signature is RSA-SHA256 over consumer id, timestamp and key version", () => {
  const c = new WalmartClient({ consumerId: "cid-1", privateKeyPem: pem.replace(/\n/g, "\\n"), keyVersion: "1", publisherId: "1234567", dailyBudget: 5, minIntervalMs: 0 });
  const h = c.signedHeaders("1764687600000");
  assert.equal(h["WM_CONSUMER.ID"], "cid-1");
  assert.equal(h["WM_SEC.KEY_VERSION"], "1");
  const ok = createVerify("RSA-SHA256").update("cid-1\n1764687600000\n1\n").verify(publicKey, h["WM_SEC.AUTH_SIGNATURE"], "base64");
  assert.equal(ok, true);
});

test("Walmart items need a tracked link carrying our publisher ID and must be in stock", () => {
  const l = parseWalmartItem(walmartItem, AT, "1234567")!;
  assert.equal(l.id, "123456789");
  assert.equal(l.priceDisplay, "$899.00");
  assert.equal(parseWalmartItem(walmartItem, AT, "7654321"), null, "someone else's link → dropped");
  assert.equal(parseWalmartItem({ ...walmartItem, stock: "Not available" }, AT, "1234567"), null);
  assert.equal(parseWalmartItem({ ...walmartItem, productTrackingUrl: "https://www.walmart.com/ip/1" }, AT, "1234567"), null);
  assert.equal(trackedWalmartUrl("http://goto.walmart.com/c/1234567/x", "1234567"), null, "https only");
});

test("Walmart client signs the call, passes the publisher ID and applies the price range", async () => {
  let seen: { url: string; headers: Record<string, string> } | null = null;
  const fakeFetch = (async (url: string, init: RequestInit) => {
    seen = { url, headers: init.headers as Record<string, string> };
    const cheap = { ...walmartItem, itemId: 1, salePrice: 99 };
    return new Response(JSON.stringify({ items: [walmartItem, cheap] }), { status: 200 });
  }) as typeof fetch;
  const c = new WalmartClient(
    { consumerId: "cid-1", privateKeyPem: pem, keyVersion: "1", publisherId: "1234567", dailyBudget: 5, minIntervalMs: 0 },
    fakeFetch,
    () => Date.parse(AT),
    noSleep
  );
  const res = await c.search({ keywords: "whole house water filter", minPriceUsd: 500, count: 30 });
  assert.deepEqual(res.map((l) => l.id), ["123456789"], "under-$500 item filtered out");
  const u = new URL(seen!.url);
  assert.equal(u.searchParams.get("publisherId"), "1234567");
  assert.equal(u.searchParams.get("numItems"), "25", "capped at Walmart's max");
  assert.ok(seen!.headers["WM_SEC.AUTH_SIGNATURE"]);
});

test("Walmart client stays off with a bad key or publisher ID", () => {
  assert.throws(() => new WalmartClient({ consumerId: "c", privateKeyPem: "not a key", keyVersion: "1", publisherId: "1234567", dailyBudget: 1, minIntervalMs: 0 }));
  assert.throws(() => new WalmartClient({ consumerId: "c", privateKeyPem: pem, keyVersion: "1", publisherId: "abc", dailyBudget: 1, minIntervalMs: 0 }));
});

test("daily budget stops calls once used up", async () => {
  const fakeFetch = (async (url: string) =>
    url === EBAY_TOKEN_URL
      ? new Response(JSON.stringify({ access_token: "t" }), { status: 200 })
      : new Response(JSON.stringify({ itemSummaries: [] }), { status: 200 })) as typeof fetch;
  const c = new EbayClient({ clientId: "a", clientSecret: "b", campaignId: "5339000000", referenceId: "x", dailyBudget: 1, minIntervalMs: 0 }, fakeFetch, () => Date.parse(AT), noSleep);
  await c.search({ keywords: "one" });
  await assert.rejects(c.search({ keywords: "two" }), /budget/);
});
