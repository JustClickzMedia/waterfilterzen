import { amazonProductUrl, amazonSearchUrl } from "../affiliate.ts";
import { getSite } from "../site.ts";
import { displayablePrice } from "../pricing.ts";
import type { LiveOffer } from "../types.ts";
import { btn } from "../ui.ts";
import { ExternalIcon } from "./Icons.tsx";

/**
 * Price + retailer buttons for one product. Shows a price only when it came from the API inside its 1-hour
 * window, with a timestamp and Amazon's accuracy wording. Otherwise: "Check price on Amazon", no price.
 * `placement` and `position` label the button for click reports (ClickTracker), e.g. "comparison-table", 2.
 */
export function PriceSlot({
  asin,
  name,
  offer,
  small = false,
  align = "end",
  placement,
  position,
}: {
  asin: string;
  name: string;
  offer?: LiveOffer;
  small?: boolean;
  /** Where the button sits in its row: "end" in tables and cards, "start" under a pick's text. */
  align?: "start" | "end";
  /** Where the button sits, for click reports: "comparison-table", "pick-detail", ... */
  placement: string;
  /** 1-based rank in its list, if it has one. */
  position?: number;
}) {
  const site = getSite();
  const href = amazonProductUrl(site, asin) ?? amazonSearchUrl(site, name);
  const price = displayablePrice(offer);
  if (!href) return <span className="text-on-surface-variant">Not available on our partner stores</span>;
  return (
    <div className={`flex flex-wrap items-center gap-2 ${align === "start" ? "justify-start" : "justify-end"}`}>
      {price && offer ? (
        <>
          <strong>{price}</strong>
          <span className="font-mono text-xs text-on-surface-variant">
            as of {new Date(offer.fetchedAt).toLocaleString("en-US", { timeZone: "America/New_York", timeZoneName: "short" })}.
            Prices and availability are accurate as of the date/time indicated and are subject to change.
          </span>
        </>
      ) : null}
      <a
        className={small ? btn.small : btn.primary}
        href={href}
        data-retailer="amazon"
        data-placement={placement}
        data-position={position}
        data-asin={asin || undefined}
        rel="sponsored noopener"
        target="_blank"
      >
        {price ? "View on Amazon" : "Check price on Amazon"}
        <ExternalIcon className="shrink-0" />
        <span className="sr-only"> for {name} (opens in a new tab)</span>
      </a>
    </div>
  );
}
