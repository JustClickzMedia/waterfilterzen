import type { Guide } from "../content.ts";
import type { LiveOffer } from "../types.ts";
import { usablePicks } from "./ProductModule.tsx";
import { PriceSlot } from "./RetailerButtons.tsx";
import { StickyReveal } from "./StickyReveal.tsx";
import { container } from "../ui.ts";

/*
 * Bar along the bottom of the screen on phones and tablets: the guide's top pick and its Amazon button.
 * Appears once the reader scrolls past the comparison table and hides from 1100px up (the sidebar shows
 * the same pick there) and while the cookie banner is open (both sit at the bottom).
 */
const bar =
  "fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface-lowest py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] " +
  "wide:hidden in-[.consent-open]:hidden";

export function StickyPickBar({ guide, offers }: { guide: Guide; offers: Map<string, LiveOffer> }) {
  const top = usablePicks(guide, offers)[0];
  if (!top) return null;
  return (
    <StickyReveal afterId="comparison">
      <aside className={bar} aria-label="Top pick">
        <div className={`${container} flex items-center justify-between gap-3`}>
          <p className="m-0 min-w-0 text-[13px]/[18px]">
            <span className="block font-bold text-primary">Our top pick</span>
            <span className="line-clamp-2 [overflow-wrap:anywhere]">{top.product.name}</span>
          </p>
          <div className="shrink-0">
            <PriceSlot asin={top.product.asin} name={top.product.name} offer={offers.get(top.product.asin)} small placement="mobile-bar" position={1} />
          </div>
        </div>
      </aside>
    </StickyReveal>
  );
}
