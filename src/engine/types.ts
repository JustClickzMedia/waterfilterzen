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
    walmart: { enabled: boolean; affiliateId: string | null };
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
