import type { Product } from "../content.ts";
import type { LiveOffer } from "../types.ts";
import { PriceSlot } from "./RetailerButtons.tsx";
import { card } from "../ui.ts";
import { SYSTEM_TYPE_LABEL, specBits, certLine } from "../specs.ts";

/** Card for a verified water system (homepage + search). Only shows specs that were checked; never invents a tier or price. */
export function ProductCard({
  product,
  offer,
  placement,
  position,
}: {
  product: Product;
  offer?: LiveOffer;
  /** For click reports, e.g. "home-product-card". */
  placement: string;
  position?: number;
}) {
  const bits = specBits(product);
  return (
    <article className={`${card} flex h-full flex-col justify-between gap-4 p-6`}>
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-[0.3px] text-primary">{product.brand}</span>
            <span className="font-mono text-xs text-on-surface-variant">{SYSTEM_TYPE_LABEL[product.systemType]}</span>
          </div>
          <h3 className="m-0">{product.name}</h3>
        </header>
        {bits.length ? <p className="m-0 font-mono text-xs text-on-surface-variant">{bits.join(" · ")}</p> : null}
        <p className="m-0 text-xs text-on-surface-variant">
          <strong className="text-on-surface">Certified:</strong> {certLine(product)}
        </p>
        {product.keyFeatures.length ? (
          <p className="m-0 text-[15px]/[23px] text-on-surface-variant">{product.keyFeatures.slice(0, 3).join(". ")}.</p>
        ) : null}
      </div>
      <footer className="flex flex-wrap items-center gap-2 border-t border-surface-container pt-2">
        <PriceSlot asin={product.asin} name={product.name} offer={offer} small placement={placement} position={position} />
      </footer>
    </article>
  );
}
