import type { SiteConfig } from "../../src/engine/types.ts";

/** WaterFilterZen: plain-English guides to whole-house water filters, softeners and reverse osmosis. */
const config: SiteConfig = {
  id: "waterfilterzen",
  name: "WaterFilterZen",
  domain: "waterfilterzen.com",
  tagline: "Plain-English guides to whole-house water filters, softeners and reverse osmosis systems.",
  description:
    "Honest buying guides for whole-house water filters and water softeners: what each spec means, who should skip which system, and where to check today's price.",
  productNoun: "water filter",
  searchPlaceholder: "Search for any filter, brand, or problem…",
  contactEmail: "hello@waterfilterzen.com",
  theme: {
    // From the WaterFilterZen design system: teal accent (5.0:1 on white), navy hover, pale aqua.
    accent: "#0e7c7b",
    accentDark: "#0f2a3d",
    accentSoft: "#e6f2f2",
  },
  retailers: {
    amazon: {
      enabled: true,
      marketplace: "www.amazon.com",
      // Created 2026-12-02 in Amazon Associates. Add waterfilterzen.com to the Associates website list before launch.
      organicTag: "waterfilterzen-20",
      paidTag: "waterfilterszen-20",
    },
    // Off until Kenneth has a Walmart (Impact) publisher ID. Links are never shown without tracking.
    walmart: { enabled: false, publisherId: null },
    // Off until Kenneth has an eBay Partner Network campaign ID.
    ebay: { enabled: false, campaignId: null },
  },
  // Water-safety notes (shown on guides flagged as water-safety pages and on the homepage).
  medical: {
    enabled: true,
    pageNotes: [
      "Test your water before you choose a system: the right filter depends on what is actually in it.",
      "If you use a private well, have it tested at least once a year by a certified lab.",
      "What a system reduces is the manufacturer's claim or a certifying body's listing (such as NSF, IAPMO or WQA), not a guarantee. Results depend on your water and on correct installation and filter changes.",
      "Whole-house systems connect to your main water line. Many manufacturers recommend a licensed plumber, and local codes may require a permit.",
    ],
    footerNote:
      "Content on this site is general information, not professional advice. Only a water test can tell you what is in your water. Follow the manufacturer's instructions and local plumbing codes when installing any system.",
  },
  // Promise only what is sent: an email when a guide is published or its picks are re-checked.
  newsletter: {
    heading: "Get new guides by email",
    text: "We'll email you when we publish a new guide or re-check our picks. No spam, and you can unsubscribe any time.",
  },
  hubs: [
    { pageType: "hub", heading: "Start here", blurb: "How to choose a water treatment system for your home." },
    { pageType: "feature", heading: "By system type", blurb: "Whole-house filters, softeners and reverse osmosis, explained." },
    { pageType: "problem", heading: "By water source", blurb: "What changes for well water, city water and hard water." },
    { pageType: "price", heading: "Cost and budget", blurb: "What systems and installation really cost." },
    { pageType: "comparison", heading: "Brand comparisons", blurb: "Side-by-side looks at the brands people compare most." },
    { pageType: "brand", heading: "Brand guides", blurb: "The best picks from a single brand." },
  ],
};

export default config;
