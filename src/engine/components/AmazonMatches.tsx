import type { LiveItem } from "../types.ts";
import { PriceSlot } from "./RetailerButtons.tsx";
import { card } from "../ui.ts";

/**
 * Systems that currently match a guide's criteria on Amazon, straight from the Creators API.
 * Title, image and price are Amazon's own, refreshed at most hourly; we add no claims, ratings or specs.
 * Rendered on the server, so it is in the HTML.
 */
export function AmazonMatches({
  items,
  heading,
  intro,
}: {
  items: LiveItem[];
  heading: string;
  intro: string;
}) {
  if (items.length === 0) return null;
  return (
    <section className="my-8" aria-labelledby="matches-heading">
      <h2 id="matches-heading">{heading}</h2>
      <p className="text-on-surface-variant">{intro}</p>
      <ul className="mt-4 grid gap-4">
        {items.map((item, i) => {
          const name = item.title ?? `Amazon item ${item.asin}`;
          return (
            <li key={item.asin} className={`${card} grid grid-cols-[96px_1fr] items-start gap-4 p-4`}>
              {item.imageUrl ? (
                // Amazon requires its images be shown from its own servers, so this is a plain <img>, not a proxied one.
                // eslint-disable-next-line @next/next/no-img-element
                <img className="block size-24 rounded-md bg-white object-contain" src={item.imageUrl} alt="" width={96} height={96} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              ) : (
                <span className="block size-24 rounded-md bg-surface-low" aria-hidden="true" />
              )}
              <div>
                <h3 className="mt-0 mb-2 text-[17px]/6 [overflow-wrap:anywhere]">{name}</h3>
                <PriceSlot asin={item.asin} name={name} offer={item} small align="start" placement="amazon-matches" position={i + 1} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
