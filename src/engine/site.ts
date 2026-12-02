import { SITES } from "../../sites/index.ts";
import type { SiteConfig } from "./types.ts";

/** The site this build serves. Safe for client and server (public values only). */
export function getSite(): SiteConfig {
  const id = process.env.NEXT_PUBLIC_SITE_ID || "waterfilterzen";
  const site = SITES[id];
  if (!site) throw new Error(`Unknown NEXT_PUBLIC_SITE_ID "${id}". Add it to sites/index.ts.`);
  return site;
}

export function siteUrl(): string {
  const site = getSite();
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  return (fromEnv || `https://www.${site.domain}`).replace(/\/$/, "");
}

/** Absolute canonical URL for a path. Paths end with a slash (trailingSlash: true). */
export function absoluteUrl(path: string): string {
  const clean = path === "/" ? "/" : `/${path.replace(/^\/|\/$/g, "")}/`;
  return `${siteUrl()}${clean}`;
}
