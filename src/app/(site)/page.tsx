import Link from "next/link";
import type { Metadata } from "next";
import { getSite, absoluteUrl } from "@/engine/site.ts";
import { getGuides, getProducts } from "@/engine/content.ts";
import type { GuidePageType } from "@/engine/types.ts";
import { enabledRetailerNames, joinNames } from "@/engine/retailers.ts";
import { getLiveOffers } from "@/engine/product-data/index.ts";
import { SearchForm } from "@/engine/components/SearchForm.tsx";
import { JsonLd } from "@/engine/components/JsonLd.tsx";
import { ProductCard } from "@/engine/components/ProductCard.tsx";
import { ComparisonTable, usablePicks } from "@/engine/components/ProductModule.tsx";
import { CheckIcon, ShieldIcon } from "@/engine/components/Icons.tsx";
import { band, btn, card, cardGrid, chip, container, finePrint } from "@/engine/ui.ts";
import { GuideCard, SectionHead } from "@/engine/components/Section.tsx";
import { EmailSignup, emailSignupOn } from "@/engine/components/EmailSignup.tsx";

/** The three promises in the hero panel. */
const PROMISES = [
  { title: "A comparison table up top", text: "Who each system suits, its specs and certifications, and who should skip it." },
  { title: "Specs and certifications checked", text: "Specs from the manufacturer, certifications from the certifier's own listing, with the date we checked." },
  { title: "No stale prices", text: "We send you to the retailer for today's price instead of guessing." },
];

import { organizationSchema } from "@/engine/schema.ts";

export const metadata: Metadata = { alternates: { canonical: absoluteUrl("/") } };
export const revalidate = 3600;

const EYEBROW: Record<GuidePageType, string> = {
  price: "Cost guide",
  problem: "Water source guide",
  feature: "System guide",
  comparison: "Brand comparison",
  brand: "Brand guide",
  hub: "Start here",
};

/** Quick searches under the hero. Each is a plain link to /search/ (works without JavaScript). */
const POPULAR = ["Whole house filter", "Water softener", "Well water", "Reverse osmosis", "NSF certified"];

export default async function HomePage() {
  const site = getSite();
  const [guides, products] = await Promise.all([getGuides(), getProducts()]);
  const stores = enabledRetailerNames(site);
  const allVerified = products.filter((p) => p.verifiedAt);
  const offers = await getLiveOffers(allVerified.map((p) => p.asin).filter(Boolean));
  // Systems Amazon reports as unavailable drop off; the next verified system takes the spot.
  const verified = allVerified.filter((p) => offers.get(p.asin)?.inStock !== false).slice(0, 6);
  // Homepage comparison comes from the flagship guide (first budget guide with verified picks).
  const flagship = guides.find((g) => g.pageType === "price" && usablePicks(g).length > 0);
  const flagshipOffers = flagship
    ? await getLiveOffers(usablePicks(flagship).map((p) => p.product.asin).filter(Boolean))
    : new Map();

  return (
    <>
      <JsonLd data={organizationSchema(site)} />

      {/* Hero: headline, search, popular searches, and what every guide gives you */}
      <section className={band} aria-labelledby="hero-heading">
        <div className={`${container} grid items-center gap-8 lg:grid-cols-[7fr_5fr] [&>*]:min-w-0`}>
          <div className="flex flex-col gap-6 [&>*]:min-w-0">
            <h1 id="hero-heading" className="m-0">
              Find the right whole-house water filter without the sales pitch.
            </h1>
            <p className="m-0 max-w-[65ch] text-on-surface-variant">
              Search any brand, system type or budget and check today&apos;s price on {joinNames(stores, "or")}, backed by
              plain-spoken guides to filters, softeners and reverse osmosis for city and well water.
            </p>
            <SearchForm id="hero-search" large />
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[13px]/5 text-on-surface-variant">Popular searches:</span>
              {POPULAR.map((q) => (
                <Link key={q} className={chip} href={`/search/?q=${encodeURIComponent(q)}`}>
                  {q}
                </Link>
              ))}
            </div>
          </div>
          <aside className="rounded-xl border border-outline-variant bg-surface-low p-8" aria-labelledby="every-guide">
            <h2 id="every-guide" className="mt-0 mb-4 text-[26px]/8">
              What every guide gives you
            </h2>
            <ul className="grid gap-4">
              {PROMISES.map((item) => (
                <li key={item.title} className="grid grid-cols-[28px_1fr] gap-2 text-[15px]/[23px] text-on-surface-variant">
                  <span className="inline-flex size-7 items-center justify-center rounded-full bg-secondary-container text-primary">
                    <CheckIcon />
                  </span>
                  <span>
                    <strong className="block text-base/6 text-on-surface">{item.title}</strong>
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      {/* Systems we've checked */}
      {verified.length > 0 ? (
        <section className={`${band} bg-surface-low`} aria-labelledby="systems-heading">
          <div className={container}>
            <SectionHead
              id="systems-heading"
              title="Systems we've checked"
              text="Specs verified against each manufacturer, certifications against the certifier. Click through for live pricing."
              action={
                <Link className={btn.smallSecondary} href="/search/">
                  Search all systems
                </Link>
              }
            />
            <div className={cardGrid}>
              {verified.map((p, i) => (
                <ProductCard key={p.slug} product={p} offer={offers.get(p.asin)} placement="home-product-card" position={i + 1} />
              ))}
            </div>
            <p className={finePrint}>
              Prices and availability are shown on each retailer&apos;s page and are subject to change.
            </p>
          </div>
        </section>
      ) : null}

      {/* Sample comparison table from the flagship guide */}
      {flagship ? (
        <section className={band} aria-labelledby="compare-heading">
          <div className={container}>
            <SectionHead
              id="compare-heading"
              title="Comparison at a glance"
              text="Every guide starts with a table like this: who a system suits, its specs and certifications, and who should skip it."
            />
            <ComparisonTable guide={flagship} offers={flagshipOffers} caption={flagship.keyword} linkToPicks={false} />
            <p>
              <Link href={`/${flagship.slug}/`}>Read the full guide: {flagship.keyword}</Link>
            </p>
          </div>
        </section>
      ) : null}

      {/* All guides as cards */}
      <section className={band} aria-labelledby="guides-heading">
        <div className={container}>
          <SectionHead
            id="guides-heading"
            title="Core buying guides"
            text="Original comparisons organized by system type, water source, cost and brand."
          />
          {guides.length === 0 ? (
            <div className={`${card} my-6 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between`}>
              <div>
                <h3 className="m-0 text-base/6">Our first guides are on the way</h3>
                <p className="mt-1 mb-0 text-[13px]/5 text-on-surface-variant">
                  Each guide is published only after its specs are checked by hand. Meanwhile, search for any filter or softener.
                </p>
              </div>
              <Link className={btn.primary} href="/search/">
                Search systems
              </Link>
            </div>
          ) : (
            <div className={cardGrid}>
              {guides.map((g) => (
                <GuideCard
                  key={g.slug}
                  href={`/${g.slug}/`}
                  eyebrow={EYEBROW[g.pageType]}
                  title={g.keyword}
                  text={g.metaDescription}
                  draft={g.status === "draft"}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Email sign-up (shown only once an AWeber list is set) */}
      {emailSignupOn() ? (
        <div className={`${container} my-12`}>
          <EmailSignup placement="home" />
        </div>
      ) : null}

      {/* Water-safety note */}
      {site.medical.enabled ? (
        <section className="bg-surface-low py-12 lg:py-16" aria-labelledby="safety-heading">
          <div className={container}>
            <div className={`${card} flex flex-col items-start gap-6 p-6 md:flex-row`}>
              <ShieldIcon className="shrink-0 text-primary" />
              <div>
                <h2 id="safety-heading" className="mt-0 mb-1 font-body text-base/6 font-bold">
                  Test your water first
                </h2>
                <p className="m-0 max-w-[75ch] text-[13px]/5 text-on-surface-variant">{site.medical.pageNotes.join(" ")}</p>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
