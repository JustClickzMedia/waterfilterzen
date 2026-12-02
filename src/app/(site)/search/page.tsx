import Link from "next/link";
import type { Metadata } from "next";
import { getSite } from "@/engine/site.ts";
import { getGuidePlainText, getGuides, getProducts, type Product } from "@/engine/content.ts";
import { amazonSearchUrl } from "@/engine/affiliate.ts";
import { searchAllRetailers } from "@/engine/product-data/listings.ts";
import { RetailerMatches } from "@/engine/components/RetailerMatches.tsx";
import { enabledRetailers, RETAILER_NAMES } from "@/engine/retailers.ts";
import { pickAllowed, sanitizeQuery } from "@/engine/search-input.ts";
import { SearchForm } from "@/engine/components/SearchForm.tsx";
import { PageEvent } from "@/engine/components/PageEvents.tsx";
import { ProductCard } from "@/engine/components/ProductCard.tsx";
import { SYSTEM_TYPE_LABEL } from "@/engine/specs.ts";
import { GuideCard, SectionHead } from "@/engine/components/Section.tsx";
import { band, btn, card, cardGrid, chip, container, finePrint, notice } from "@/engine/ui.ts";

// Rendered per request: depends on the visitor's query. Not indexed, not cached (see next.config.ts headers).
export const dynamic = "force-dynamic";
// The query is never put in the <title> (no reflected text in search-engine snippets or tabs).
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

const STOP = new Set(["the", "a", "an", "for", "of", "and", "or", "to", "in", "on", "with", "best", "system", "systems"]);
const FEATURES = [
  { key: "well", label: "Made for well water", test: (p: Product) => p.waterSource === "well" || p.waterSource === "both" },
  { key: "softener", label: "Softens water", test: (p: Product) => p.systemType === "softener" || p.systemType === "filter-softener-combo" },
  { key: "certified", label: "Has a certification", test: (p: Product) => p.certifications.length > 0 },
] as const;
const FEATURE_KEYS = FEATURES.map((f) => f.key);

function tokens(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}$ ]+/gu, " ")
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t))
    .slice(0, 8);
}

function score(text: string, toks: string[], weight: number): number {
  const t = text.toLowerCase();
  return toks.reduce((s, tok) => s + (t.includes(tok) ? weight : 0), 0);
}

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SearchPage({ searchParams }: SP) {
  const site = getSite();
  const sp = await searchParams;
  const input = sanitizeQuery(sp.q);
  const q = input.query;
  const activeFeatures = pickAllowed(sp.f, FEATURE_KEYS);
  const retailers = enabledRetailers(site);
  const activeRetailer: string = pickAllowed(sp.r, retailers, 1)[0] ?? "all";
  const toks = tokens(q);

  const [guides, products] = await Promise.all([getGuides(), getProducts()]);
  const guideHits = q
    ? (
        await Promise.all(
          guides.map(async (g) => {
            const body = await getGuidePlainText(g.slug);
            return { g, s: score(g.keyword, toks, 5) + score(`${g.metaDescription} ${g.intro}`, toks, 2) + score(body, toks, 1) };
          })
        )
      )
        .filter((x) => x.s > 0 || toks.length === 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 6)
        .map((x) => x.g)
    : [];

  const productHits = q
    ? products
        .filter((p) => p.verifiedAt)
        .map((p) => ({ p, s: score(`${p.name} ${p.brand} ${p.model} ${SYSTEM_TYPE_LABEL[p.systemType]}`, toks, 4) + score([...p.keyFeatures, ...p.certifications].join(" "), toks, 1) }))
        .filter((x) => (x.s > 0 || toks.length === 0) && FEATURES.filter((f) => activeFeatures.includes(f.key)).every((f) => f.test(x.p)))
        // Only Amazon listings exist today; other retailers filter to nothing until their programs are live.
        .filter(() => activeRetailer === "all" || activeRetailer === "amazon")
        .sort((a, b) => b.s - a.s)
        .slice(0, 9)
        .map((x) => x.p)
    : [];

  const storeQuery = `${q}${/filter|soften|osmosis|purif/i.test(q) ? "" : ` ${site.productNoun}`}`;
  const amazonHref = q ? amazonSearchUrl(site, storeQuery) : null;
  // All three stores are searched at once and come back as one merged result (cached for an hour per query).
  const live = q ? await searchAllRetailers({ keywords: storeQuery, count: 6, limit: 12 }) : null;
  const liveListings = (live?.listings ?? []).filter((l) => activeRetailer === "all" || l.retailer === activeRetailer);
  const filterHref = (r: string) => {
    const u = new URLSearchParams({ q });
    if (r !== "all") u.set("r", r);
    activeFeatures.forEach((f) => u.append("f", f));
    return `/search/?${u.toString()}`;
  };

  return (
    <>
      {/* What people search for (and what finds nothing) is the best list of guides to write next.
          The cleaned query goes to analytics only after the visitor accepts; see tracking/events.ts. */}
      {q ? (
        <PageEvent
          name="view_search_results"
          params={{
            search_term: q,
            results_products: productHits.length,
            results_listings: liveListings.length,
            results_guides: guideHits.length,
            no_results: productHits.length + guideHits.length === 0,
          }}
          tags={{ search_results: productHits.length + guideHits.length === 0 ? "none" : "some" }}
        />
      ) : null}
      {/* Search box */}
      <section className={band} aria-labelledby="search-heading">
        <div className={`${container} grid gap-6`}>
          <h1 id="search-heading" className="m-0">
            {q ? <>Results for “{q}”</> : "Search water filters and softeners"}
          </h1>
          <div className="max-w-3xl">
            <SearchForm id="page-search" defaultValue={q} large />
          </div>
          {input.status === "rejected" ? (
            <p className={`${notice} m-0`} role="alert">
              {input.reason}
            </p>
          ) : null}
          {!q && input.status !== "rejected" ? (
            <p className="m-0 text-on-surface-variant">
              Type a system, brand or water problem, for example “whole house filter for well water”.
            </p>
          ) : null}
        </div>
      </section>

      {/* Store search link, feature filters and matching systems */}
      {q ? (
        <section className={`${band} bg-surface-low`} aria-labelledby="results-heading">
          <div className={container}>
            <SectionHead
              id="results-heading"
              title="Search the stores"
              text={`See every current listing for “${q}”, with today's prices, on the retailer's site.`}
              action={
                retailers.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by retailer">
                    {["all", ...retailers].map((r) => (
                      <Link key={r} className={chip} href={filterHref(r)} aria-current={activeRetailer === r ? "true" : undefined}>
                        {r === "all" ? "All retailers" : RETAILER_NAMES[r as keyof typeof RETAILER_NAMES]}
                      </Link>
                    ))}
                  </div>
                ) : null
              }
            />
            {amazonHref ? (
              <a className={btn.primary} href={amazonHref} data-retailer="amazon" data-placement="search-amazon-top" rel="sponsored noopener" target="_blank">
                Search Amazon for “{q}”<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}

            <h2 className="text-[26px]/8 lg:text-[26px]/8">Systems we&apos;ve checked</h2>
            <form className="mb-6 flex flex-wrap items-center gap-2" action="/search/" method="get" aria-label="Filter systems by feature">
              <input type="hidden" name="q" value={q} />
              {activeRetailer !== "all" ? <input type="hidden" name="r" value={activeRetailer} /> : null}
              {FEATURES.map((f) => (
                <label key={f.key} className={chip}>
                  {/* Visually hidden checkbox; the whole pill is the click target and shows the checked state. */}
                  <input className="absolute size-px opacity-0" type="checkbox" name="f" value={f.key} defaultChecked={activeFeatures.includes(f.key)} />
                  {f.label}
                </label>
              ))}
              <button className={btn.smallSecondary} type="submit">
                Apply filters
              </button>
            </form>
            {productHits.length > 0 ? (
              <div className={cardGrid}>
                {productHits.map((p, i) => (
                  <ProductCard key={p.slug} product={p} placement="search-product-card" position={i + 1} />
                ))}
              </div>
            ) : null}
            {productHits.length < 3 && amazonHref ? (
              <div className={`${card} my-6 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between`}>
                <div>
                  <h3 className="m-0 text-base/6">
                    {productHits.length === 0 ? "No systems we've checked match yet" : "Need more options for that search?"}
                  </h3>
                  <p className="mt-1 mb-0 text-[13px]/5 text-on-surface-variant">
                    Check current pricing and stock directly on Amazon for the widest selection.
                  </p>
                </div>
                <a className={btn.primary} href={amazonHref} data-retailer="amazon" data-placement="search-amazon-fallback" rel="sponsored noopener" target="_blank">
                  Check current price on Amazon<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            ) : null}
            <RetailerMatches
              listings={liveListings}
              placement="search-matches"
              heading="Current listings"
              intro="Each store's current results for your search, refreshed at least hourly. We have not reviewed these, so check the certifications, specs, condition and return policy on the listing before you buy."
            />
            <p className={finePrint}>Prices and availability are shown on each retailer&apos;s page and are subject to change.</p>
          </div>
        </section>
      ) : null}

      {/* Matching buying guides */}
      {q ? (
        <section className="py-12 lg:py-16" aria-labelledby="guide-hits-heading">
          <div className={container}>
            <SectionHead id="guide-hits-heading" title="Our buying guides" />
            {guideHits.length === 0 ? (
              <p className="text-on-surface-variant">
                No guide matches yet. <Link href="/guides/">Browse all guides</Link>.
              </p>
            ) : (
              <div className={cardGrid}>
                {guideHits.map((g) => (
                  <GuideCard key={g.slug} href={`/${g.slug}/`} title={g.keyword} text={g.metaDescription} />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
