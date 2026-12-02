import { test } from "node:test";
import assert from "node:assert/strict";
import { amazonProductUrl, amazonSearchUrl, ebaySearchUrl, isPaidLanding, walmartSearchUrl, withAmazonTag } from "../src/engine/affiliate.ts";
import { displayablePrice } from "../src/engine/pricing.ts";
import site from "../sites/waterfilterzen/site.config.ts";

test("Amazon links always carry the organic tag", () => {
  assert.equal(amazonProductUrl(site, "B0ABCDEFGH"), "https://www.amazon.com/dp/B0ABCDEFGH?tag=waterfilterzen-20");
  assert.match(amazonSearchUrl(site, "zero gravity")!, /tag=waterfilterzen-20$/);
});

test("invalid ASINs and empty searches produce no link", () => {
  assert.equal(amazonProductUrl(site, "bad"), null);
  assert.equal(amazonSearchUrl(site, "   "), null);
});

test("retailers without tracking IDs never produce links", () => {
  assert.equal(walmartSearchUrl(site, "chair"), null);
  assert.equal(ebaySearchUrl(site, "chair"), null);
});

test("paid landings are detected", () => {
  assert.equal(isPaidLanding(new URLSearchParams("gclid=x")), true);
  assert.equal(isPaidLanding(new URLSearchParams("utm_medium=cpc")), true);
  assert.equal(isPaidLanding(new URLSearchParams("utm_medium=organic")), false);
  assert.equal(isPaidLanding(new URLSearchParams("")), false);
});

test("paid tag swap only touches Amazon URLs", () => {
  assert.match(withAmazonTag("https://www.amazon.com/dp/B0ABCDEFGH?tag=waterfilterzen-20", "waterfilterszen-20"), /tag=waterfilterszen-20/);
  assert.equal(withAmazonTag("https://example.com/?tag=a", "b"), "https://example.com/?tag=a");
});

test("prices older than one hour are hidden", () => {
  const now = Date.parse("2026-11-23T12:00:00Z");
  const offer = { retailer: "amazon" as const, url: "", priceDisplay: "$899.00", rating: null, reviewCount: null, imageUrl: null, inStock: true, fetchedAt: "2026-11-23T11:30:00Z" };
  assert.equal(displayablePrice(offer, now), "$899.00");
  assert.equal(displayablePrice({ ...offer, fetchedAt: "2026-11-23T10:59:00Z" }, now), null);
  assert.equal(displayablePrice(undefined, now), null);
});
