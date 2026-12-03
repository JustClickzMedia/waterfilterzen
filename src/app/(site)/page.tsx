import Link from "next/link";
import type { Metadata } from "next";
import { getSite, absoluteUrl } from "@/engine/site.ts";
import { getGuides, getProducts } from "@/engine/content.ts";
import { GUIDE_TAG } from "@/engine/guide-labels.ts";
import { enabledRetailerNames, joinNames } from "@/engine/retailers.ts";
import { getLiveOffers } from "@/engine/product-data/index.ts";
import { SearchForm } from "@/engine/components/SearchForm.tsx";
import { JsonLd } from "@/engine/components/JsonLd.tsx";
import { ProductCard } from "@/engine/components/ProductCard.tsx";
import { ComparisonTable, usablePicks } from "@/engine/components/ProductModule.tsx";
import { CheckIcon } from "@/engine/components/Icons.tsx";
import { band, btn, callout, card, cardGrid, chip, container, cx, finePrint, tag, tagInstall } from "@/engine/ui.ts";
import { GuideCard, SectionHead } from "@/engine/components/Section.tsx";
import { EmailSignup, emailSignupOn } from "@/engine/components/EmailSignup.tsx";

/** Trust strip under the hero search (design: three checkmark items). */
const TRUST = ["Specs verified", "No invented prices", "Install guidance included"];

/** "How we pick": three steps. No test scores: we check published specs and certifier listings. */
const STEPS = [
  { title: "Check verified specs", text: "We check stages, flow rate, filter life and port size against the manufacturer's spec sheet, and each certification against the certifier's own listing (NSF, IAPMO or WQA)." },
  { title: "Compare by water type", text: "We match systems to city water (chlorine or chloramine) or well water (sediment, iron, sulfur), at the flow rate a real home needs." },
  { title: "Link to the store for the price", text: "Every pick links to the retailer for today's price. Any price we show comes straight from the store and is never more than an hour old." },
];

import { organizationSchema } from "@/engine/schema.ts";

export const metadata: Metadata = { alternates: { canonical: absoluteUrl("/") } };
export const revalidate = 3600;


/** Quick searches under the hero. Each is a plain link to /search/ (works without JavaScript). */
const POPULAR = ["Whole-house", "Water softener", "Well water", "Reverse osmosis"];

/** Two quick decisions that point people to the right kind of guide. */
const DECISIONS = [
  {
    tag: "Water source",
    install: false,
    title: "City water vs well water",
    text: "City water usually needs carbon for chlorine or chloramine taste. A private well usually needs sediment filtration first, plus treatment for whatever a water test finds, such as iron or sulfur.",
    links: [
      { href: "/search/?q=city+water", label: "City water" },
      { href: "/search/?q=well+water", label: "Well water" },
    ],
  },
  {
    tag: "Installation",
    install: true,
    title: "DIY vs pro install",
    text: "Whole-house systems connect to your main water line. Compact cartridge housings can be a DIY job; tank systems usually need a licensed plumber, and local codes may require a permit.",
    links: [{ href: "/search/?q=installation", label: "Installation guides" }],
  },
];

/** Two-up grid for the decision cards. */
const twoUp = "grid grid-cols-1 items-stretch gap-6 md:grid-cols-2";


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
  // Start here: the first four guides in editor order. Latest: the six most recently updated of the rest.
  const startHere = guides.slice(0, 4);
  const latest = guides
    .filter((g) => !startHere.includes(g))
    .sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""))
    .slice(0, 6);

  return (
    <>
      <JsonLd data={organizationSchema(site)} />

      {/* Hero: headline, search, popular searches, trust strip, and what every guide gives you */}
      <section className="border-b border-outline-variant py-12 md:py-16" aria-labelledby="hero-heading">
        <div className={`${container} grid items-center gap-8 lg:grid-cols-[7fr_5fr] [&>*]:min-w-0`}>
          <div className="flex flex-col gap-6 [&>*]:min-w-0">
            <h1 id="hero-heading" className="m-0">
              Find the right water filter for your home, without the guesswork
            </h1>
            <p className="m-0 max-w-[65ch] text-[18px]/[31px]">
              Plain-English comparison guides, specs checked against the manufacturer, and honest install guidance for
              city and well water. Check today&apos;s price on {joinNames(stores, "or")}.
            </p>
            <SearchForm id="hero-search" large />
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[13px]/[18px] font-medium text-on-surface-variant">Popular:</span>
              {POPULAR.map((q) => (
                <Link key={q} className={chip} href={`/search/?q=${encodeURIComponent(q)}`}>
                  {q}
                </Link>
              ))}
            </div>
            <p className="m-0 text-[15px]/[22px]">
              Not sure what you need?{" "}
              <Link href="/water-finder/" className="font-bold">
                Try the water filter finder
              </Link>
              : six questions, up to three checked systems.
            </p>
            <ul className="m-0 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-outline-variant pt-4" aria-label="Our standards">
              {TRUST.map((t) => (
                <li key={t} className="flex items-center gap-1.5 text-sm/5 font-semibold text-heading">
                  <CheckIcon className="shrink-0 text-primary" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <aside className={`${card} bg-surface-low p-8`} aria-labelledby="every-guide">
            <h2 id="every-guide" className="mt-0 mb-4 text-[20px]/7 lg:text-[24px]/8">
              What every guide gives you
            </h2>
            <ul className="m-0 grid gap-4">
              <li className="text-[15px]/[22px]"><strong className="block text-heading">A comparison table up top</strong>Who each system suits, its specs and certifications, and who should skip it.</li>
              <li className="text-[15px]/[22px]"><strong className="block text-heading">Pros, cons and the specs that matter</strong>Flow rate, stages, filter life and port size, from the manufacturer, with the date we checked.</li>
              <li className="text-[15px]/[22px]"><strong className="block text-heading">Install guidance</strong>Which systems are a DIY job and which usually need a licensed plumber.</li>
            </ul>
          </aside>
        </div>
      </section>

      {/* Start here: the first guides, or a note until they're published */}
      <section className="py-12 md:py-16" aria-labelledby="start-heading">
        <div className={container}>
          <SectionHead
            id="start-heading"
            title="Start here"
            action={
              guides.length > 0 ? (
                <Link className="inline-flex min-h-6 items-center text-sm/5 font-semibold no-underline hover:underline" href="/guides/">
                  Browse all guides
                </Link>
              ) : undefined
            }
          />
          {guides.length === 0 ? (
            <div className={`${card} flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between`}>
              <div>
                <h3 className="m-0">Our first guides are on the way</h3>
                <p className="mt-1 mb-0 text-[15px]/[22px] text-on-surface-variant">
                  Each guide is published only after its specs are checked by hand. Meanwhile, search for any filter or softener.
                </p>
              </div>
              <Link className={btn.primary} href="/search/">
                Search systems
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
              {startHere.map((g) => (
                <GuideCard key={g.slug} href={`/${g.slug}/`} eyebrow={GUIDE_TAG[g.pageType]} title={g.keyword} text={g.metaDescription} draft={g.status === "draft"} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How we pick: three steps on pale aqua */}
      <section className="border-y border-outline-variant bg-secondary-container py-12" aria-labelledby="how-heading">
        <div className={container}>
          <h2 id="how-heading" className="mt-0 mb-6 text-on-secondary-container">
            How we pick
          </h2>
          <ol className="m-0 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className={`${card} flex flex-col gap-2 p-6`}>
                <span className="self-start rounded-sm bg-secondary-container px-2 py-1 font-mono text-sm/5 text-on-secondary-container">Step {i + 1}</span>
                <h3 className="m-0">{step.title}</h3>
                <p className="m-0 text-[15px]/[22px]">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Not sure where to start? Two quick decisions */}
      <section className="border-b border-outline-variant py-12 md:py-16" aria-labelledby="decide-heading">
        <div className={container}>
          <SectionHead id="decide-heading" title="Not sure where to start?" text="Narrow it down with two quick decisions." />
          <div className={twoUp}>
            {DECISIONS.map((d) => (
              <article key={d.title} className={`${card} flex flex-col gap-4 bg-surface-low p-8`}>
                <span className={d.install ? tagInstall : tag}>{d.tag}</span>
                <h3 className="m-0 text-[24px]/8 font-bold tracking-[-0.3px]">{d.title}</h3>
                <p className="m-0 flex-1">{d.text}</p>
                <div className="flex flex-wrap gap-4 pt-2">
                  {d.links.map((l) => (
                    <Link key={l.href} className={btn.secondary} href={l.href}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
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

      {/* Latest guides (newest first, not repeating Start here) */}
      {latest.length > 0 ? (
        <section className="py-12 md:py-16" aria-labelledby="latest-heading">
          <div className={container}>
            <SectionHead id="latest-heading" title="Latest guides" />
            <div className={cardGrid}>
              {latest.map((g) => (
                <GuideCard key={g.slug} href={`/${g.slug}/`} eyebrow={GUIDE_TAG[g.pageType]} title={g.keyword} text={g.metaDescription} draft={g.status === "draft"} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Email sign-up (shown only once an AWeber list is set) */}
      {emailSignupOn() ? (
        <div className={`${container} my-12`}>
          <EmailSignup placement="home" />
        </div>
      ) : null}

      {/* Water-safety note: key-takeaway callout */}
      {site.medical.enabled ? (
        <div className={`${container} pb-12`}>
          <aside className={cx(callout, "max-w-read")} aria-labelledby="safety-heading">
            <h2 id="safety-heading">Test your water first</h2>
            <ul>
              {site.medical.pageNotes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </aside>
        </div>
      ) : null}
    </>
  );
}
