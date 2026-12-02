/**
 * Registry of every site on the engine. Add one import + one line per new site.
 * The active site is chosen by NEXT_PUBLIC_SITE_ID at build time.
 */
import type { SiteConfig } from "../src/engine/types.ts";
import waterfilterzen from "./waterfilterzen/site.config.ts";

export const SITES: Record<string, SiteConfig> = {
  waterfilterzen,
};
