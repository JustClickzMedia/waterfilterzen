/**
 * Shared types for every affiliate site built on this engine.
 * A new site = a new folder under /sites with a site.config.ts and content.
 */

export type RetailerId = "amazon" | "walmart" | "ebay";

export interface SiteConfig {
  /** Folder name under /sites, also NEXT_PUBLIC_SITE_ID. */
  id: string;
  name: string;
  /** Apex domain, no protocol. */
  domain: string;
  tagline: string;
  /** Default meta description for the homepage (120-160 chars). */
  description: string;
  /** Singular product noun, e.g. "water filter". */
  productNoun: string;
  searchPlaceholder: string;
  contactEmail: string;
  theme: {
    /** Main accent colour (buttons, links). Must reach 4.5:1 on white. */
    accent: string;
    accentDark: string;
    accentSoft: string;
  };
  retailers: {
    amazon: {
      enabled: boolean;
      marketplace: string; // e.g. www.amazon.com
      /** Tag used for organic visitors. */
      organicTag: string;
      /** Tag used for visitors who arrived from a paid ad (kept separate so any disqualification is visible and contained). */
      paidTag: string;
    };
    /** Walmart pays affiliates through Impact: publisherId is your Impact publisher (account) ID. */
    walmart: { enabled: boolean; publisherId: string | null };
    ebay: { enabled: boolean; campaignId: string | null };
  };
  /** Shows the medical disclaimer box on pages flagged as condition pages. */
  medical: {
    enabled: boolean;
    pageNotes: string[];
    footerNote: string;
  };
  /** Email sign-up wording (the form itself is on only when NEXT_PUBLIC_AWEBER_LIST_NAME is set). */
  newsletter: { heading: string; text: string };
  /** Homepage guide groups, in display order. Keys match a guide's pageType. */
  hubs: { pageType: GuidePageType; heading: string; blurb: string }[];
}

export type GuidePageType = "price" | "problem" | "feature" | "comparison" | "brand" | "hub";

/** A price or rating may only be shown when it came from a live, permitted source (e.g. Creators API) inside its cache window. */
export interface LiveOffer {
  retailer: RetailerId;
  /** Retailer product link from the API (already carries our tag), or null to use our own link builder. */
  url: string | null;
  priceDisplay: string | null;
  rating: number | null;
  reviewCount: number | null;
  imageUrl: string | null;
  inStock: boolean;
  fetchedAt: string; // ISO timestamp
}

/** One product as the retailer API returned it. Title and image are the retailer's, shown only inside the cache window. */
export interface LiveItem extends LiveOffer {
  asin: string;
  title: string | null;
}

/**
 * One listing from any retailer, in the same shape for all three. Title, price and image are the
 * retailer's own, shown only inside the 1-hour cache window. `url` always carries our tracking.
 */
export interface Listing {
  retailer: RetailerId;
  /** The retailer's own ID: ASIN (Amazon), item ID (Walmart), item ID (eBay). */
  id: string;
  title: string;
  url: string;
  priceDisplay: string | null;
  /** Price in US dollars, for sorting and filtering only (never shown on its own). */
  priceValue: number | null;
  imageUrl: string | null;
  /** "New", "Used", ... when the retailer says; Amazon and Walmart results are new-only. */
  condition: string | null;
  fetchedAt: string;
}

/** How one retailer's part of a combined search went. */
export interface RetailerSearchStatus {
  /** "off": not configured; "ok": answered; "error": failed or timed out (logged server-side). */
  status: "off" | "ok" | "error";
  count: number;
  /** How long the retailer took to answer, in milliseconds (0 when off or cached). */
  ms: number;
  /** True when served from the 1-hour cache instead of a fresh call. */
  cached: boolean;
}

/** The single object a combined search returns: every retailer queried at once, results merged. */
export interface ListingsResult {
  query: string;
  fetchedAt: string;
  /** All retailers' results in one list, interleaved so each keeps its own relevance order. */
  listings: Listing[];
  retailers: Record<RetailerId, RetailerSearchStatus>;
}
