import type { MetadataRoute } from "next";
import { siteUrl } from "@/engine/site.ts";

export default function robots(): MetadataRoute.Robots {
  // Preview builds (drafts shown) are never crawlable.
  if (process.env.SHOW_DRAFTS === "true") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/keystatic/", "/api/", "/search/"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
