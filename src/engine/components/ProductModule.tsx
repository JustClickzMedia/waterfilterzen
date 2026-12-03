import type { Guide, GuidePick } from "../content.ts";
import type { LiveOffer } from "../types.ts";
import { PriceSlot } from "./RetailerButtons.tsx";
import { card, cx, notice } from "../ui.ts";
import { CheckIcon, MinusIcon } from "./Icons.tsx";
import { INSTALL_LABEL, SYSTEM_TYPE_LABEL, WATER_SOURCE_LABEL, certLine } from "../specs.ts";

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
 * Comparison table styles (design "table-standard": pale aqua header row, zebra rows, hairline dividers).
 * On computers it is a normal table. On phones (under 700px, the "max-[699px]:" classes) each row
 * turns into its own card, so the "Check price" button is always visible without scrolling sideways.
 * Each phone card shows a small label above each value, taken from the cell's data-label.
 */
const tableBox =
  "relative my-6 max-w-full overflow-x-auto rounded-md border border-outline-variant bg-surface-lowest " +
  "max-[699px]:overflow-visible max-[699px]:border-0 max-[699px]:bg-transparent";
const table = "w-full min-w-[900px] border-collapse text-left max-[699px]:block max-[699px]:min-w-0";
const caption =
  "px-4 pt-4 pb-2 text-left text-[20px]/7 font-semibold text-heading max-[699px]:block max-[699px]:px-0 max-[699px]:pt-0";
const headRow = "border-b border-outline-variant bg-secondary-container max-[699px]:sr-only";
const headCell = "px-4 py-3 text-sm/5 font-semibold text-on-secondary-container";
const body = "max-[699px]:grid max-[699px]:gap-4";
const row =
  "even:bg-surface-low " +
  "max-[699px]:block max-[699px]:rounded-md max-[699px]:border max-[699px]:border-outline-variant max-[699px]:bg-surface-lowest max-[699px]:p-4";
const nameCell =
  "border-t border-outline-variant p-4 align-top text-base/6 font-semibold text-heading " +
  "max-[699px]:mb-2 max-[699px]:block max-[699px]:border-0 max-[699px]:p-0";
const cell =
  "border-t border-outline-variant p-4 align-top text-[15px]/[22px] text-on-surface " +
  "max-[699px]:block max-[699px]:border-0 max-[699px]:px-0 max-[699px]:py-1.5 " +
  // phone label above each value:
  "max-[699px]:before:mb-0.5 max-[699px]:before:block max-[699px]:before:text-[13px]/[18px] max-[699px]:before:font-medium " +
  "max-[699px]:before:text-on-surface-variant max-[699px]:before:content-[attr(data-label)]";
/** Spec values (flow rate, stages) in the mono face, as in the design. */
const monoCell = `${cell} font-mono text-sm/5`;
const priceCell =
  "border-t border-outline-variant p-4 text-right align-top whitespace-nowrap " +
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
    if (guide.mode === "criteria" || usablePicks(guide).length > 0 || guide.pageType === "hub") {
      // Either this guide lists Amazon matches only, every pick is out of stock right now, or it is a
      // "Start here" explainer that has no product picks by design: no "being verified" note.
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
            <th scope="col" className={headCell}>Product</th>
            <th scope="col" className={headCell}>Best for</th>
            <th scope="col" className={headCell}>Flow rate</th>
            <th scope="col" className={headCell}>Filtration stages</th>
            <th scope="col" className={headCell}>Certified</th>
            <th scope="col" className={headCell}>Install</th>
            <th scope="col" className={cx(headCell, "text-right")}>Price</th>
          </tr>
        </thead>
        <tbody className={body}>
          {picks.map((p, i) => (
            <tr key={p.product.slug} className={row}>
              <th scope="row" className={nameCell}>
                {linkToPicks ? (
                  <a href={`#pick-${i + 1}`} className="inline-block min-h-6 py-0.5 text-primary underline-offset-[3px] hover:text-primary-hover">
                    {p.product.name}
                  </a>
                ) : (
                  p.product.name
                )}
              </th>
              <td className={cell} data-label="Best for">{p.bestFor}</td>
              <td className={monoCell} data-label="Flow rate">{p.product.flowRateGpm ? `${p.product.flowRateGpm} GPM` : "Not stated"}</td>
              <td className={monoCell} data-label="Filtration stages">
                {p.product.stages ? `${p.product.stages}-stage` : "Not stated"} · {SYSTEM_TYPE_LABEL[p.product.systemType]}
              </td>
              <td className={cell} data-label="Certified">{certLine(p.product)}</td>
              <td className={cell} data-label="Install">{INSTALL_SHORT[p.product.installation]}</td>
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

/** Short install wording for the comparison table. */
const INSTALL_SHORT = { "plumber-recommended": "Pro recommended", diy: "DIY-friendly", unknown: "Not stated" } as const;

/** Pros / cons lists: icon + text per line. */
const listLine = "flex items-start gap-2 text-[15px]/[22px]";
/** Key specs table inside a pick (row headers on the left). */
const specTable = "my-4 w-full border-collapse text-left text-[15px]/[22px] [&_td]:border-t [&_td]:border-outline-variant [&_td]:py-2 [&_th]:w-40 [&_th]:border-t [&_th]:border-outline-variant [&_th]:py-2 [&_th]:pr-4 [&_th]:align-top [&_th]:font-semibold [&_th]:text-heading";

/**
 * One section per system (design "pick card"): label, name, store image when the API gives one, why it's
 * here, the store button with the affiliate note, pros and cons, a key specs table, and who should skip it.
 */
export function PickCards({ guide, offers }: { guide: Guide; offers: Map<string, LiveOffer> }) {
  const picks = usablePicks(guide, offers);
  if (picks.length === 0) return null;
  return (
    <div>
      {picks.map((p, i) => {
        const offer = offers.get(p.product.asin);
        const image = offer?.imageUrl ?? null;
        return (
          <section className={`${card} my-8 p-6`} id={`pick-${i + 1}`} key={p.product.slug} aria-labelledby={`pick-${i + 1}-name`}>
            <p className="m-0 text-sm/5 font-semibold text-primary">{p.label || `${p.product.brand} · Pick ${i + 1}`}</p>
            <h2 id={`pick-${i + 1}-name`} className="mt-1 mb-4 text-[24px]/8 tracking-[-0.3px]">
              {p.product.name}
            </h2>
            <div className={cx("grid gap-6", image ? "sm:grid-cols-[160px_1fr]" : "")}>
              {image ? (
                <div className="flex items-center justify-center rounded-md border border-outline-variant bg-surface-low p-4">
                  {/* Image from Amazon's own servers via the Creators API, only inside its cache window. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt={p.product.name} width={128} height={128} className="max-h-32 w-auto object-contain" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                </div>
              ) : null}
              <div>
                {p.bestFor ? (
                  <p className="mb-2">
                    <strong className="text-heading">Best for:</strong> {p.bestFor}
                  </p>
                ) : null}
                {p.why ? <p className="mb-4">{p.why}</p> : null}
                <div className="flex flex-wrap items-center gap-3">
                  <PriceSlot asin={p.product.asin} name={p.product.name} offer={offer} align="start" placement="pick-detail" position={i + 1} />
                  <span className="text-[13px]/[18px] text-on-surface-variant">Affiliate link: we may earn a commission.</span>
                </div>
              </div>
            </div>

            {p.pros.length > 0 || p.cons.length > 0 ? (
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {p.pros.length > 0 ? (
                  <div>
                    <h3 className="mt-0 mb-2 text-base/6">Pros</h3>
                    <ul className="m-0 grid gap-2">
                      {p.pros.map((x) => (
                        <li key={x} className={listLine}>
                          <CheckIcon className="mt-0.5 shrink-0 text-primary" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {p.cons.length > 0 ? (
                  <div>
                    <h3 className="mt-0 mb-2 text-base/6">Cons</h3>
                    <ul className="m-0 grid gap-2">
                      {p.cons.map((x) => (
                        <li key={x} className={listLine}>
                          <MinusIcon className="mt-0.5 shrink-0 text-on-surface-variant" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            <table className={specTable}>
              <caption className="sr-only">{p.product.name}: key specs</caption>
              <tbody>
                <tr><th scope="row">Type</th><td>{SYSTEM_TYPE_LABEL[p.product.systemType]}</td></tr>
                <tr><th scope="row">Made for</th><td>{WATER_SOURCE_LABEL[p.product.waterSource]}</td></tr>
                <tr><th scope="row">Flow rate</th><td className="font-mono text-sm/5">{p.product.flowRateGpm ? `${p.product.flowRateGpm} GPM` : "Not stated"}</td></tr>
                <tr><th scope="row">Stages</th><td className="font-mono text-sm/5">{p.product.stages ?? "Not stated"}</td></tr>
                <tr><th scope="row">Filter life</th><td>{p.product.filterLife || "Not stated"}</td></tr>
                {p.product.grainCapacity ? (
                  <tr><th scope="row">Grain capacity</th><td className="font-mono text-sm/5">{p.product.grainCapacity.toLocaleString("en-US")}</td></tr>
                ) : null}
                {p.product.portSize ? (
                  <tr><th scope="row">Ports</th><td>{p.product.portSize}</td></tr>
                ) : null}
                <tr>
                  <th scope="row">Certified</th>
                  <td>
                    {certLine(p.product)}
                    {p.product.certifications.length && p.product.certificationSourceUrl ? (
                      <>
                        {" "}
                        (<a href={p.product.certificationSourceUrl} rel="noopener">certifier listing</a>)
                      </>
                    ) : null}
                  </td>
                </tr>
                <tr><th scope="row">Installation</th><td>{INSTALL_LABEL[p.product.installation]}</td></tr>
                {p.product.verifiedAt ? (
                  <tr><th scope="row">Specs checked</th><td>{p.product.verifiedAt}</td></tr>
                ) : null}
              </tbody>
            </table>

            {p.product.reducesAsListed.length > 0 ? (
              <p className="mb-4 text-[15px]/[22px]">
                <strong className="text-heading">Manufacturer says it reduces:</strong> {p.product.reducesAsListed.join(", ")}. This
                is the manufacturer&apos;s claim, not a test result from us.
              </p>
            ) : null}
            {p.product.installNotes ? <p className="mb-4 text-[15px]/[22px]">{p.product.installNotes}</p> : null}
            {p.skipIf ? (
              <p className="mb-0">
                <strong className="text-heading">Skip it if:</strong> {p.skipIf}
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
