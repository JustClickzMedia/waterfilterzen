import type { Guide, GuidePick } from "../content.ts";
import type { LiveOffer } from "../types.ts";
import { PriceSlot } from "./RetailerButtons.tsx";
import { card, cx, notice } from "../ui.ts";
import { INSTALL_LABEL, SYSTEM_TYPE_LABEL, WATER_SOURCE_LABEL, certLine, specLine } from "../specs.ts";

type UsablePick = GuidePick & { product: NonNullable<GuidePick["product"]> };

/**
 * Picks that have a product record and that Amazon has not reported as unavailable. With the API off or
 * failing we know nothing, so every pick stays (shown with "Check price on Amazon").
 */
export function usablePicks(guide: Guide, offers?: Map<string, LiveOffer>): UsablePick[] {
  if (guide.mode === "criteria") return []; // this guide lists current Amazon matches only
  return guide.picks.filter(
    (p): p is UsablePick => Boolean(p.product) && offers?.get(p.product!.asin)?.inStock !== false
  );
}

/*
 * Comparison table styles.
 * On computers it is a normal table. On phones (under 700px, the "max-[699px]:" classes) each row
 * turns into its own card, so the "Check price" button is always visible without scrolling sideways.
 * Each phone card shows a small label above each value, taken from the cell's data-label.
 */
const tableBox =
  "relative my-6 max-w-full overflow-x-auto rounded-lg border border-outline-variant bg-surface-lowest " +
  "max-[699px]:overflow-visible max-[699px]:border-0 max-[699px]:bg-transparent";
const table = "w-full min-w-[860px] border-collapse text-left max-[699px]:block max-[699px]:min-w-0";
const caption =
  "px-4 pt-4 text-left text-base font-bold max-[699px]:block max-[699px]:px-0 max-[699px]:pt-0 max-[699px]:pb-2";
const headRow = "border-b border-outline-variant bg-surface-low max-[699px]:sr-only";
const headCell = "px-4 py-3.5 text-xs font-bold tracking-[0.3px] text-on-surface-variant uppercase";
const body = "max-[699px]:grid max-[699px]:gap-4";
const row =
  "transition-colors duration-150 hover:bg-surface-low " +
  "max-[699px]:block max-[699px]:rounded-lg max-[699px]:border max-[699px]:border-outline-variant max-[699px]:bg-surface-lowest max-[699px]:p-4";
const nameCell =
  "border-t border-surface-container p-4 align-top text-base/6 font-bold text-on-surface " +
  "max-[699px]:mb-2 max-[699px]:block max-[699px]:border-0 max-[699px]:p-0";
const cell =
  "border-t border-surface-container p-4 align-top text-sm/[21px] text-on-surface-variant " +
  "max-[699px]:block max-[699px]:border-0 max-[699px]:px-0 max-[699px]:py-1.5 max-[699px]:text-[15px]/[22px] " +
  // phone label above each value:
  "max-[699px]:before:mb-0.5 max-[699px]:before:block max-[699px]:before:text-xs max-[699px]:before:font-bold " +
  "max-[699px]:before:tracking-[0.3px] max-[699px]:before:uppercase max-[699px]:before:content-[attr(data-label)]";
const priceCell =
  "border-t border-surface-container p-4 text-right align-top whitespace-nowrap " +
  "max-[699px]:block max-[699px]:border-0 max-[699px]:px-0 max-[699px]:pt-2 max-[699px]:text-left max-[699px]:whitespace-normal";

/** Comparison table, rendered into the HTML on the server (Google sees it on first load). */
export function ComparisonTable({
  guide,
  offers,
  caption: captionText,
  linkToPicks = true,
}: {
  guide: Guide;
  offers: Map<string, LiveOffer>;
  caption?: string;
  linkToPicks?: boolean;
}) {
  const picks = usablePicks(guide, offers);
  if (picks.length === 0) {
    if (guide.mode === "criteria" || usablePicks(guide).length > 0) {
      // Either this guide lists Amazon matches only, or every pick is out of stock right now:
      // the matches section (if any) carries the page; no "being verified" note.
      return null;
    }
    return (
      <div className={notice} role="note">
        <h2>Picks are being verified</h2>
        <p>
          The comparison for this guide is filled in only after each system&apos;s specs are checked by hand against the
          manufacturer and its certifications against the certifier&apos;s listing. This draft is not published until then.
        </p>
      </div>
    );
  }
  return (
    <div className={tableBox} id="comparison" tabIndex={0} role="region" aria-label="Comparison table">
      <table className={table}>
        <caption className={caption}>{captionText ?? `${guide.keyword}: quick comparison`}</caption>
        <thead className={headRow}>
          <tr>
            <th scope="col" className={headCell}>System &amp; brand</th>
            <th scope="col" className={headCell}>Best for</th>
            <th scope="col" className={headCell}>Type &amp; specs</th>
            <th scope="col" className={headCell}>Certified</th>
            <th scope="col" className={headCell}>Who should skip</th>
            <th scope="col" className={cx(headCell, "text-right")}>Price</th>
          </tr>
        </thead>
        <tbody className={body}>
          {picks.map((p, i) => (
            <tr key={p.product.slug} className={row}>
              <th scope="row" className={nameCell}>
                {linkToPicks ? (
                  <a href={`#pick-${i + 1}`} className="inline-block min-h-6 py-0.5 text-on-surface no-underline hover:text-primary hover:underline">
                    {p.product.name}
                  </a>
                ) : (
                  p.product.name
                )}
              </th>
              <td className={cx(cell, "text-[15px]/[23px]")} data-label="Best for">{p.bestFor}</td>
              <td className={cell} data-label="Type & specs">{specLine(p.product)}</td>
              <td className={cell} data-label="Certified">{certLine(p.product)}</td>
              <td className={cell} data-label="Skip it if">{p.skipIf || "—"}</td>
              <td className={priceCell}>
                <PriceSlot asin={p.product.asin} name={p.product.name} offer={offers.get(p.product.asin)} small placement="comparison-table" position={i + 1} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One section per system: best for, features, who should skip it, price. */
export function PickCards({ guide, offers }: { guide: Guide; offers: Map<string, LiveOffer> }) {
  const picks = usablePicks(guide, offers);
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="picks-heading">
      <h2 id="picks-heading">Our picks, in detail</h2>
      {picks.map((p, i) => (
        <article className={`${card} my-6 p-6`} id={`pick-${i + 1}`} key={p.product.slug}>
          <p className="m-0 text-xs font-bold tracking-[0.3px] text-primary">{p.product.brand}</p>
          <h3 className="mt-0">
            {i + 1}. {p.product.name}
          </h3>
          <dl className="my-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[15px] [&_dd]:m-0 [&_dd]:text-on-surface-variant [&_dt]:font-bold">
            <dt>Best for</dt>
            <dd>{p.bestFor}</dd>
            <dt>Type</dt>
            <dd>{SYSTEM_TYPE_LABEL[p.product.systemType]}</dd>
            <dt>Made for</dt>
            <dd>{WATER_SOURCE_LABEL[p.product.waterSource]}</dd>
            <dt>Stages</dt>
            <dd>{p.product.stages ?? "Not stated"}</dd>
            <dt>Flow rate</dt>
            <dd>{p.product.flowRateGpm ? `${p.product.flowRateGpm} gallons per minute` : "Not stated"}</dd>
            <dt>Filter life</dt>
            <dd>{p.product.filterLife || "Not stated"}</dd>
            {p.product.grainCapacity ? (
              <>
                <dt>Grain capacity</dt>
                <dd>{p.product.grainCapacity.toLocaleString("en-US")}</dd>
              </>
            ) : null}
            {p.product.portSize ? (
              <>
                <dt>Ports</dt>
                <dd>{p.product.portSize}</dd>
              </>
            ) : null}
            <dt>Certified</dt>
            <dd>
              {certLine(p.product)}
              {p.product.certifications.length && p.product.certificationSourceUrl ? (
                <>
                  {" "}
                  (<a href={p.product.certificationSourceUrl} rel="noopener">certifier listing</a>)
                </>
              ) : null}
            </dd>
            <dt>Installation</dt>
            <dd>{INSTALL_LABEL[p.product.installation]}</dd>
          </dl>
          {p.why ? <p className="mb-4">{p.why}</p> : null}
          {p.product.reducesAsListed.length > 0 ? (
            <p className="mb-4 text-[15px]/[23px]">
              <strong>Manufacturer says it reduces:</strong> {p.product.reducesAsListed.join(", ")}. This is the
              manufacturer&apos;s claim, not a test result from us.
            </p>
          ) : null}
          {p.product.installNotes ? <p className="mb-4 text-[15px]/[23px]">{p.product.installNotes}</p> : null}
          {p.product.keyFeatures.length > 0 ? (
            <ul className="mb-4 list-disc pl-6">
              {p.product.keyFeatures.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          ) : null}
          {p.skipIf ? (
            <p className="mb-4">
              <strong>Skip it if:</strong> {p.skipIf}
            </p>
          ) : null}
          <PriceSlot asin={p.product.asin} name={p.product.name} offer={offers.get(p.product.asin)} align="start" placement="pick-detail" position={i + 1} />
        </article>
      ))}
    </section>
  );
}
