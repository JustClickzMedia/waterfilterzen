// Checks the guide JSON-LD never emits a Product that Google would reject (no offers/review/rating).
import { test } from "node:test";
import assert from "node:assert/strict";
import { guideSchemas } from "../src/engine/schema.ts";
import site from "../sites/waterfilterzen/site.config.ts";
import type { LiveOffer } from "../src/engine/types.ts";

const guide = {
  slug: "best-test-chair",
  keyword: "Best Test Chair",
  metaDescription: "Test",
  faq: [],
  mode: "picks",
  picks: [
    { product: { asin: "B0ABCDEFGH", name: "Chair A", brand: "BrandA", model: "A1" } },
    { product: { asin: "B0ZYXWVUTS", name: "Chair B", brand: "BrandB" } },
  ],
} as never;

function itemList(offers: Map<string, LiveOffer>) {
  const list = (guideSchemas(site, guide, offers) as Array<Record<string, unknown>>).find((s) => s["@type"] === "ItemList");
  assert.ok(list, "ItemList present");
  return list.itemListElement as Array<Record<string, any>>;
}

test("without live prices, picks are plain list entries, not Products", () => {
  const items = itemList(new Map());
  assert.equal(items.length, 2);
  for (const [i, it] of items.entries()) {
    assert.equal(it["@type"], "ListItem");
    assert.equal(it.position, i + 1);
    assert.equal(it.item, undefined);
    assert.match(it.url, new RegExp(`/best-test-chair/#pick-${i + 1}$`));
  }
  assert.equal(items[0].name, "Chair A");
});

test("a pick with a fresh API price becomes a Product with an Offer", () => {
  const offer = {
    retailer: "amazon", url: null, priceDisplay: "$899.99", rating: null, reviewCount: null,
    imageUrl: null, inStock: true, fetchedAt: new Date().toISOString(),
  } as unknown as LiveOffer;
  const items = itemList(new Map([["B0ABCDEFGH", offer]]));
  assert.equal(items[0].item["@type"], "Product");
  assert.equal(items[0].item.offers.price, "899.99");
  assert.equal(items[1].item, undefined, "second pick has no price, so no Product");
});
