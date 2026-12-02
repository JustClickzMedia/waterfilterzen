import type { Guide } from "./content.ts";
import type { LiveOffer, SiteConfig } from "./types.ts";
import { absoluteUrl, siteUrl } from "./site.ts";
import { amazonProductUrl } from "./affiliate.ts";
import { displayablePrice } from "./pricing.ts";

export function organizationSchema(site: SiteConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: `${siteUrl()}/`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl()}/search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function guideSchemas(site: SiteConfig, guide: Guide, offers: Map<string, LiveOffer>) {
  const url = absoluteUrl(guide.slug);
  const out: unknown[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.keyword,
      description: guide.metaDescription,
      mainEntityOfPage: url,
      ...(guide.updated ? { dateModified: guide.updated } : {}),
      author: { "@type": "Organization", name: site.name, url: `${siteUrl()}/` },
      publisher: { "@type": "Organization", name: site.name },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl()}/` },
        { "@type": "ListItem", position: 2, name: "Guides", item: absoluteUrl("guides") },
        { "@type": "ListItem", position: 3, name: guide.keyword, item: url },
      ],
    },
  ];

  if (guide.faq.length > 0) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: guide.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  // Same list the page shows: picks Amazon hasn't reported unavailable (none for "matches only" guides).
  const picks = guide.mode === "criteria" ? [] : guide.picks.filter((p) => p.product && offers.get(p.product.asin)?.inStock !== false);
  if (picks.length > 0) {
    out.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: guide.keyword,
      itemListElement: picks.map((p, i) => {
        const prod = p.product!;
        const offer = offers.get(prod.asin);
        const price = displayablePrice(offer);
        const link = amazonProductUrl(site, prod.asin);
        const pickUrl = `${url}#pick-${i + 1}`;
        // Google rejects a Product with none of offers/review/aggregateRating, and we never invent those.
        // So a pick is a Product only when a live API price exists; otherwise it's a plain named list entry.
        if (!(price && offer && link)) {
          return { "@type": "ListItem", position: i + 1, name: prod.name, url: pickUrl };
        }
        return {
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Product",
            name: prod.name,
            ...(prod.brand ? { brand: { "@type": "Brand", name: prod.brand } } : {}),
            ...(prod.model ? { model: prod.model } : {}),
            ...(prod.asin ? { sku: prod.asin } : {}),
            url: pickUrl,
            // Offer only when it came from the API inside the cache window. Never invented.
            offers: {
              "@type": "Offer",
              url: link,
              price: price.replace(/[^0-9.]/g, ""),
              priceCurrency: "USD",
              availability: offer.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            },
          },
        };
      }),
    });
  }
  return out;
}
