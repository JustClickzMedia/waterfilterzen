import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/engine/site.ts";
import { getGuides, getPages } from "@/engine/content.ts";

/** Published guides + site pages only. Drafts never appear here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [guides, pages] = await Promise.all([getGuides(), getPages()]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("guides"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("water-finder"), changeFrequency: "monthly", priority: 0.7 },
    ...guides
      .filter((g) => g.status === "published")
      .map((g) => ({
        url: absoluteUrl(g.slug),
        ...(g.updated ? { lastModified: g.updated } : {}),
        changeFrequency: "monthly" as const,
        priority: 0.9,
      })),
    ...pages.map((p) => ({ url: absoluteUrl(p.slug), ...(p.updated ? { lastModified: p.updated } : {}), priority: 0.3 })),
  ];
}
