import Link from "next/link";
import type { Metadata } from "next";
import { getSite, absoluteUrl } from "@/engine/site.ts";
import { getGuides } from "@/engine/content.ts";
import { container } from "@/engine/ui.ts";
import { SearchStrip } from "@/engine/components/SearchForm.tsx";

export const metadata: Metadata = {
  title: "All water filter and softener buying guides",
  description: "Every WaterFilterZen buying guide in one place: by system type, water source, cost and brand.",
  alternates: { canonical: absoluteUrl("guides") },
};

export default async function GuidesIndex() {
  const site = getSite();
  const guides = await getGuides();
  return (
    <>
    <SearchStrip />
    <div className={`${container} pt-6 pb-16`}>
      <h1>All buying guides</h1>
      {guides.length === 0 ? (
        <p className="text-on-surface-variant">Our first guides are being written and checked. Check back soon.</p>
      ) : (
        site.hubs.map((h) => {
          const list = guides.filter((g) => g.pageType === h.pageType);
          if (list.length === 0) return null;
          return (
            <section key={h.pageType} aria-labelledby={`g-${h.pageType}`}>
              <h2 id={`g-${h.pageType}`}>{h.heading}</h2>
              <ul className="list-disc space-y-1 pl-6">
                {list.map((g) => (
                  <li key={g.slug}>
                    <Link href={`/${g.slug}/`}>{g.keyword}</Link>
                    {g.status === "draft" ? " (draft)" : ""}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
    </>
  );
}
