import type { Listing } from "../types.ts";
import { RETAILER_NAMES } from "../retailers.ts";
import { displayablePrice } from "../pricing.ts";
import { btn, card } from "../ui.ts";

/**
 * Current listings from Amazon, Walmart and eBay (one merged list from searchAllRetailers).
 * Title, image and price are the retailer's own, refreshed at most hourly; we add no claims, ratings or specs.
 * Rendered on the server, so it is in the HTML. Every link is the retailer's tracked affiliate URL.
 */
export function RetailerMatches({
  listings,
  heading,
  intro,
  placement,
}: {
  listings: Listing[];
  heading: string;
  intro: string;
  /** For click reports, e.g. "guide-matches" or "search-matches". */
  placement: string;
}) {
  if (listings.length === 0) return null;
  return (
    <section className="my-8" aria-labelledby={`${placement}-heading`}>
      <h2 id={`${placement}-heading`}>{heading}</h2>
      <p className="text-on-surface-variant">{intro}</p>
      <ul className="mt-4 grid gap-4">
        {listings.map((l, i) => (
          <ListingCard key={`${l.retailer}-${l.id}`} listing={l} placement={placement} position={i + 1} />
        ))}
      </ul>
    </section>
  );
}

/** Image | title, store, price with its timestamp, and the store button. */
const listingRow = "grid grid-cols-[96px_1fr] items-start gap-4 p-4";

function ListingCard({ listing, placement, position }: { listing: Listing; placement: string; position: number }) {
  const store = RETAILER_NAMES[listing.retailer];
  const price = displayablePrice({ ...listing, rating: null, reviewCount: null, inStock: true });
  return (
    <li className={`${card} ${listingRow}`}>
      {listing.imageUrl ? (
        // Retailers require their images be shown from their own servers, so this is a plain <img>.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="block size-24 rounded-md bg-white object-contain" src={listing.imageUrl} alt="" width={96} height={96} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      ) : (
        <span className="block size-24 rounded-md bg-surface-low" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="m-0 text-xs font-bold tracking-[0.3px] text-primary">
          {store}
          {listing.condition && listing.condition !== "New" ? ` · ${listing.condition}` : null}
        </p>
        <h3 className="mt-1 mb-2 text-[17px]/6 [overflow-wrap:anywhere]">{listing.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {price ? (
            <>
              <strong>{price}</strong>
              <span className="font-mono text-xs text-on-surface-variant">
                as of {new Date(listing.fetchedAt).toLocaleString("en-US", { timeZone: "America/New_York", timeZoneName: "short" })}.
                Prices and availability are accurate as of the date/time indicated and are subject to change.
              </span>
            </>
          ) : null}
          <a
            className={btn.small}
            href={listing.url}
            data-retailer={listing.retailer}
            data-placement={placement}
            data-position={position}
            // Reported as item_id: the ASIN on Amazon, the item ID on Walmart and eBay.
            data-asin={listing.id}
            rel="sponsored noopener"
            target="_blank"
          >
            {price ? `View on ${store}` : `Check price on ${store}`}
            <span className="sr-only"> for {listing.title} (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </li>
  );
}
