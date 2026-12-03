import Link from "next/link";
import type { Guide } from "../content.ts";
import type { LiveOffer } from "../types.ts";
import { usablePicks } from "./ProductModule.tsx";
import { PriceSlot } from "./RetailerButtons.tsx";
import { card } from "../ui.ts";

const box = `${card} p-4`;
const boxTitle = "mt-0 mb-2 text-base/6 font-semibold text-heading";
const boxLink = "block min-h-6 border-l-2 border-transparent py-1 pl-3 text-[15px]/[21px] text-on-surface no-underline hover:border-primary hover:text-primary";

/**
 * Right-hand column on wide screens: "On this page" links, the top pick, and related guides.
 * Server-rendered and plain links only, so it works without JavaScript. Hidden below the
 * two-column breakpoint, where the same content is already in the page.
 */
export function GuideSidebar({
  guide,
  offers,
  sections,
  related,
}: {
  guide: Guide;
  offers: Map<string, LiveOffer>;
  sections: { id: string; text: string }[];
  related: { slug: string; keyword: string }[];
}) {
  const picks = usablePicks(guide, offers);
  const top = picks[0];
  const toc = [
    ...(picks.length > 0 ? [{ id: "comparison", text: "Quick comparison" }] : []),
    ...picks.map((p, i) => ({ id: `pick-${i + 1}`, text: p.label ? `${p.label.split("·")[0].trim()}: ${p.product.name}` : p.product.name })),
    ...(guide.installNote ? [{ id: "install-note", text: "DIY vs pro install" }] : []),
    ...sections,
    ...(guide.faq.length > 0 ? [{ id: "faq-heading", text: "Frequently asked questions" }] : []),
    ...(guide.verdict ? [{ id: "verdict", text: "Our bottom line" }] : []),
  ];

  return (
    <aside className="hidden h-full wide:block" aria-label="Guide sidebar">
      <div className="sticky top-[88px] grid gap-4 pt-4">
        {toc.length > 1 ? (
          <nav className={box} aria-labelledby="toc-heading">
            <h2 id="toc-heading" className={boxTitle}>In this guide</h2>
            <ol className="grid gap-0.5">
              {toc.map((t) => (
                <li key={t.id}>
                  <a className={boxLink} href={`#${t.id}`}>
                    {t.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {top ? (
          <section className={box} aria-labelledby="top-pick-heading">
            <h2 id="top-pick-heading" className={boxTitle}>Our top pick</h2>
            <p className="mb-1 text-base/[22px] font-bold">{top.product.name}</p>
            {top.bestFor ? <p className="mb-2 text-sm/5 text-on-surface-variant">{top.bestFor}</p> : null}
            <PriceSlot asin={top.product.asin} name={top.product.name} offer={offers.get(top.product.asin)} small placement="sidebar-top-pick" position={1} />
          </section>
        ) : null}

        {related.length > 0 ? (
          <nav className={box} aria-labelledby="aside-related-heading">
            <h2 id="aside-related-heading" className={boxTitle}>Related guides</h2>
            <ul className="grid gap-0.5">
              {related.slice(0, 4).map((r) => (
                <li key={r.slug}>
                  <Link className={boxLink} href={`/${r.slug}/`}>
                    {r.keyword}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </aside>
  );
}
