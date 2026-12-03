// Checks the water finder: guide-based matching, scope and source rules, claim checks and plain notes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { findSystems, type FinderAnswers } from "../src/engine/water-finder.ts";
import type { Guide, Product } from "../src/engine/content.ts";

function sys(slug: string, over: Partial<Product> = {}): Product {
  return {
    slug,
    name: slug,
    brand: "Brand",
    model: "",
    asin: "",
    systemType: "whole-house-filter",
    waterSource: "unknown",
    stages: null,
    flowRateGpm: null,
    filterLife: "",
    grainCapacity: null,
    portSize: "",
    certifications: [],
    certificationSourceUrl: null,
    reducesAsListed: [],
    installation: "unknown",
    installNotes: "",
    listPriceBand: "unknown",
    listPriceCheckedOn: null,
    keyFeatures: [],
    specSourceUrl: null,
    verifiedAt: "2026-12-02",
    ...over,
  };
}

function guide(slug: string, picks: [Product, string, string?][], status: Guide["status"] = "published"): Guide {
  return {
    slug,
    keyword: slug,
    status,
    pageType: "feature",
    order: 1,
    conditionPage: false,
    seoTitle: slug,
    metaDescription: "",
    updated: null,
    intro: "",
    mode: "manual",
    picks: picks.map(([product, bestFor, skipIf]) => ({ product, productSlug: product.slug, label: "", bestFor, why: "", pros: [], cons: [], skipIf: skipIf ?? "" })),
    criteria: { keywords: "", brand: "", minPrice: null, maxPrice: null, minRating: null, count: null },
    faq: [],
    installNote: "",
    verdict: "",
    related: [],
  };
}

const base: FinderAnswers = { source: "city", concern: "chlorine", tested: "yes", scope: "whole-house", install: "pro", homeSize: null };
const slugs = (r: ReturnType<typeof findSystems>) => r.matches.map((m) => m.product.slug);

const tank = sys("tank", { waterSource: "city", flowRateGpm: 9, installation: "diy" });
const certified = sys("certified", { flowRateGpm: 5.7, certifications: ["NSF/ANSI 53 (WQA): PFOA, PFOS"] });
const sink = sys("sink", { systemType: "other", certifications: ["NSF/ANSI 53 (WQA): lead, PFOA, PFOS"], installation: "diy" });
const ro = sys("ro", { systemType: "under-sink-ro", certifications: ["NSF/ANSI 58 (WQA): fluoride, nitrate"] });
const uv = sys("uv", { systemType: "other", waterSource: "well", certifications: ["NSF/ANSI 55 Class A, 10 GPM (NSF)"] });
const iron = sys("iron", { waterSource: "well", reducesAsListed: ["Iron up to 7 ppm"] });

const guides = [
  guide("best-whole-house-water-filter", [[tank, "City homes"], [certified, "PFAS reports", "No PFAS on your report."]]),
  guide("best-under-sink-water-filter", [[sink, "Most kitchens"], [ro, "Fluoride"]]),
  guide("best-water-filter-for-pfas-and-lead", [[sink, "PFAS and lead at the sink"], [certified, "PFAS at every tap"]]),
  guide("best-reverse-osmosis-system", [[ro, "Broad claims"]]),
  guide("best-water-filter-for-well-water", [[iron, "Iron up to 7 ppm"], [uv, "Failed bacteria test"]]),
  guide("water-filter-vs-water-softener", []),
];

test("matches come only from published guides, in the guide's own words", () => {
  const r = findSystems(base, guides);
  assert.deepEqual(slugs(r).sort(), ["certified", "tank"]);
  assert.ok(r.matches.every((m) => m.reasons[0].startsWith("Picked in our best-whole-house-water-filter guide")));
  const draftOnly = [guide("best-whole-house-water-filter", [[tank, "City homes"]], "draft")];
  assert.equal(findSystems(base, draftOnly).matches.length, 0);
});

test("scope keeps whole-house and sink systems apart", () => {
  assert.ok(!slugs(findSystems(base, guides)).includes("sink"));
  const drinking = slugs(findSystems({ ...base, scope: "drinking" }, guides));
  assert.ok(drinking.includes("sink"));
  assert.ok(!drinking.includes("tank"));
});

test("PFAS and lead need a matching claim on the record", () => {
  const r = slugs(findSystems({ ...base, concern: "pfas-lead" }, guides));
  assert.deepEqual(r, ["certified"]);
  const atSink = slugs(findSystems({ ...base, concern: "pfas-lead", scope: "drinking" }, guides));
  assert.deepEqual(atSink, ["sink"]);
});

test("bacteria always returns NSF/ANSI 55 UV, even when the visitor picks the sink", () => {
  const r = findSystems({ ...base, source: "well", concern: "bacteria", scope: "drinking" }, guides);
  assert.deepEqual(slugs(r), ["uv"]);
  assert.ok(r.notes.some((n) => /point of entry/.test(n)));
});

test("fluoride and nitrate always return under-sink RO", () => {
  const r = findSystems({ ...base, concern: "fluoride-nitrate" }, guides);
  assert.deepEqual(slugs(r), ["ro"]);
  assert.ok(r.notes.some((n) => /reverse osmosis/.test(n)));
});

test("city-only systems are not suggested for wells", () => {
  const r = slugs(findSystems({ ...base, source: "well" }, guides));
  assert.ok(!r.includes("tank"));
});

test("hard water gets the explainer and a plain note, no products", () => {
  const r = findSystems({ ...base, concern: "hardness" }, guides);
  assert.equal(r.matches.length, 0);
  assert.ok(r.notes.some((n) => /does not remove hardness/.test(n)));
  assert.deepEqual(r.guides.map((g) => g.slug), ["water-filter-vs-water-softener"]);
});

test("materials-only listings do not count as a reduction certification", () => {
  const materials = sys("materials", { waterSource: "city", certifications: ["NSF/ANSI/CAN 61, materials in contact with water only (WQA)"] });
  const r = findSystems(base, [guide("best-whole-house-water-filter", [[materials, "Chlorine"]])]);
  assert.ok(r.matches[0].checks.some((x) => /cover materials/.test(x)));
  assert.ok(!r.matches[0].reasons.some((x) => /Certified for/.test(x)));
});

test("untested water adds a test-first note; missing certification and low flow add checks", () => {
  const r = findSystems({ ...base, tested: "no", homeSize: "large", install: "diy" }, guides);
  assert.ok(r.notes[0].includes("water quality report"));
  const c = r.matches.find((m) => m.product.slug === "certified")!;
  assert.ok(c.checks.some((x) => /Rated 5.7 GPM/.test(x)));
  assert.ok(c.checks.some((x) => x.startsWith("Skip it if: No PFAS")));
  const t = r.matches.find((m) => m.product.slug === "tank")!;
  assert.ok(t.checks.some((x) => /maker's own claims/.test(x)));
  assert.ok(t.reasons.some((x) => /DIY/.test(x)));
});
