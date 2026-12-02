import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSite, absoluteUrl } from "@/engine/site.ts";
import { getGuide, getGuideBody, getGuides, getPageBody, getPages, type Guide } from "@/engine/content.ts";
import { getLiveOffers } from "@/engine/product-data/index.ts";
import { searchAllRetailers } from "@/engine/product-data/listings.ts";
import { RETAILER_NAMES, joinNames } from "@/engine/retailers.ts";
import { RetailerMatches } from "@/engine/components/RetailerMatches.tsx";
import type { Listing, LiveOffer } from "@/engine/types.ts";
import { guideSchemas } from "@/engine/schema.ts";
import { JsonLd } from "@/engine/components/JsonLd.tsx";
import { MarkdocContent, bodyHeadings } from "@/engine/components/Markdoc.tsx";
import { GuideSidebar } from "@/engine/components/GuideSidebar.tsx";
import { ComparisonTable, PickCards, usablePicks } from "@/engine/components/ProductModule.tsx";
import { SearchStrip } from "@/engine/components/SearchForm.tsx";
import { StickyPickBar } from "@/engine/components/StickyPickBar.tsx";
import { EmailSignup } from "@/engine/components/EmailSignup.tsx";
import { PageTags } from "@/engine/components/PageEvents.tsx";
import { btn, container, cx, notice, reading } from "@/engine/ui.ts";

/* Page layout: content column, plus the sidebar column from 1100px ("wide:") up. */
const pagePad = `${container} pt-6 pb-16`;
const metaLine = "font-mono text-xs text-on-surface-variant";
const breadcrumbs =
  "mt-6 text-[13px] text-on-surface-variant [&_ol]:flex [&_ol]:flex-wrap [&_ol]:gap-1.5 [&_li+li]:before:mr-1.5 [&_li+li]:before:content-['›']";

export const dynamicParams = false;
// Pages regenerate at most hourly once live prices exist (price cache window is 1 hour).
export const revalidate = 3600;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const [guides, pages] = await Promise.all([getGuides(), getPages()]);
  return [...guides.map((g) => ({ slug: g.slug })), ...pages.map((p) => ({ slug: p.slug }))];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getGuide(slug);
  if (guide) {
    return {
      title: { absolute: guide.seoTitle },
      description: guide.metaDescription,
      alternates: { canonical: absoluteUrl(guide.slug) },
      openGraph: { title: guide.seoTitle, description: guide.metaDescription, url: absoluteUrl(guide.slug), type: "article" },
      robots: guide.status === "draft" ? { index: false, follow: false } : undefined,
    };
  }
  const page = (await getPages()).find((p) => p.slug === slug);
  if (!page) return {};
  return { title: page.title, description: page.metaDescription, alternates: { canonical: absoluteUrl(page.slug) } };
}

export default async function SlugPage({ params }: Params) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  if (guide) return <GuidePage guide={guide} />;
  const page = (await getPages()).find((p) => p.slug === slug);
  if (!page) notFound();
  const body = await getPageBody(slug);
  return (
    <>
      <SearchStrip />
      <div className={pagePad}>
        <div className={cx(reading, "prose")}>
          <h1>{page.title}</h1>
          {page.updated ? <p className={metaLine}>Last updated {formatDate(page.updated)}</p> : null}
          <MarkdocContent node={body} />
        </div>
      </div>
    </>
  );
}

async function GuidePage({ guide }: { guide: Guide }) {
  const site = getSite();
  const [body, all] = await Promise.all([getGuideBody(guide.slug), getGuides()]);
  const asins = guide.picks.map((p) => p.product?.asin).filter((a): a is string => Boolean(a));
  const offers = await getLiveOffers(asins);
  const related = relatedGuides(guide, all);
  const matches = await guideMatches(guide, offers);
  const storeNames = [...new Set(matches.map((m) => RETAILER_NAMES[m.retailer]))];

  return (
    <>
      {guide.status === "draft" ? (
        <div className="bg-ink p-1.5 text-center text-[13px] text-[#f0f1ee]" role="note">
          Draft preview: not published and not indexed.
        </div>
      ) : null}
      <SearchStrip />
      {guideSchemas(site, guide, offers).map((s, i) => (
        <JsonLd key={i} data={s} />
      ))}
      <div className={pagePad}>
        <nav aria-label="Breadcrumb" className={breadcrumbs}>
          <ol>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/guides/">Guides</Link></li>
            <li aria-current="page">{guide.keyword}</li>
          </ol>
        </nav>
        <div className="block wide:grid wide:grid-cols-[minmax(0,1fr)_280px] wide:items-start wide:gap-8 [&>*]:min-w-0">
        <article>
          <header className={cx(reading, "wide:max-w-none")}>
            <h1>{guide.keyword}</h1>
            {guide.updated ? <p className={metaLine}>Updated {formatDate(guide.updated)}</p> : null}
            {guide.intro ? <p className="text-on-surface-variant">{guide.intro}</p> : null}
          </header>

          <ComparisonTable guide={guide} offers={offers} />

          {guide.conditionPage && site.medical.enabled ? (
            <aside className={cx(notice, reading, "wide:max-w-none")} aria-labelledby="medical-heading">
              <h2 id="medical-heading">Before you buy: test your water</h2>
              <ul>
                {site.medical.pageNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </aside>
          ) : null}

          <div className={cx(reading, "wide:max-w-none")}>
            <PickCards guide={guide} offers={offers} />
            <RetailerMatches
              listings={matches}
              placement="guide-matches"
              heading={guide.mode === "criteria" ? `Systems that match right now on ${joinNames(storeNames, "and")}` : `More current listings on ${joinNames(storeNames, "and")}`}
              intro="Each store's current results for this guide's criteria, refreshed at least hourly. We have not reviewed these systems, so check the certifications, flow rate, port size, condition and return policy on the listing before you buy."
            />
            <div className="prose">
              <MarkdocContent node={body} />
            </div>

            {guide.faq.length > 0 ? (
              <section aria-labelledby="faq-heading">
                <h2 id="faq-heading">Questions people ask</h2>
                {guide.faq.map((f) => (
                  <details key={f.question} className="border-t border-outline-variant py-4 last:border-b">
                    <summary className="min-h-6 font-bold hover:text-primary">{f.question}</summary>
                    <p className="mt-2 mb-0">{f.answer}</p>
                  </details>
                ))}
              </section>
            ) : null}
            <EmailSignup placement={`guide-${guide.slug}`} className="my-8" />

            {related.length > 0 ? (
              <section aria-labelledby="related-heading">
                <h2 id="related-heading">Related guides</h2>
                <ul className="mb-4 list-disc pl-6">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link href={`/${r.slug}/`}>{r.keyword}</Link>
                    </li>
                  ))}
                </ul>
                <p>
                  <Link href="/guides/">See all buying guides</Link>
                </p>
              </section>
            ) : null}
          </div>
        </article>
        <GuideSidebar guide={guide} offers={offers} sections={bodyHeadings(body)} related={related} />
        </div>
      </div>
      <StickyPickBar guide={guide} offers={offers} />
      <PageTags tags={{ page_type: guide.pageType, guide: guide.slug }} />
    </>
  );
}

/** Explicit related links first, then the hub, then siblings of the same type (sideways links). */
function relatedGuides(guide: Guide, all: Guide[]): Guide[] {
  const bySlug = new Map(all.map((g) => [g.slug, g]));
  const out: Guide[] = [];
  const add = (g: Guide | undefined) => {
    if (g && g.slug !== guide.slug && !out.some((o) => o.slug === g.slug)) out.push(g);
  };
  guide.related.forEach((s) => add(bySlug.get(s)));
  all.filter((g) => g.pageType === "hub").forEach(add);
  all.filter((g) => g.pageType === guide.pageType).forEach(add);
  all.forEach((g) => out.length < 6 && add(g));
  return out.slice(0, 6);
}

function formatDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

/**
 * Current listings for a guide from all three stores at once (searchAllRetailers returns one merged result).
 * "criteria": the listings are the list. "criteria_with_fallback": your in-stock picks come first; listings
 * fill up to the count. Never repeats a system that is already one of your picks.
 */
async function guideMatches(guide: Guide, offers: Map<string, LiveOffer>): Promise<Listing[]> {
  if (guide.mode === "manual") return [];
  const want = Math.min(10, Math.max(1, guide.criteria.count ?? 8));
  const shown = usablePicks(guide, offers);
  const room = guide.mode === "criteria" ? want : want - shown.length;
  if (room <= 0) return [];
  const result = await searchAllRetailers({
    keywords: guide.criteria.keywords,
    brand: guide.criteria.brand || null,
    minPriceUsd: guide.criteria.minPrice,
    maxPriceUsd: guide.criteria.maxPrice,
    minRating: guide.criteria.minRating,
    count: want,
    limit: want * 3,
  });
  const taken = new Set(shown.map((p) => p.product.asin));
  return result.listings.filter((l) => !(l.retailer === "amazon" && taken.has(l.id))).slice(0, room);
}
