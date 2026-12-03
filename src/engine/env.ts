import { z } from "zod";

/**
 * All configuration comes from environment variables, validated here.
 * Every variable is listed in .env.example. Never read host-injected vars (VERCEL_*, RENDER_*).
 */
const bool = z
  .enum(["true", "false", ""])
  .optional()
  .transform((v) => v === "true");

const schema = z.object({
  NEXT_PUBLIC_SITE_ID: z.string().min(1).default("waterfilterzen"),
  /** Canonical origin, e.g. https://www.waterfilterzen.com (no trailing slash). */
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
  /** GA4 measurement ID (G-...). Empty = analytics off. */
  NEXT_PUBLIC_GA_ID: z
    .string()
    .regex(/^(G-[A-Z0-9]+)?$/)
    .optional()
    .default(""),
  /** Meta Pixel (dataset) ID, all digits. Empty = Meta Pixel off. Loads only after cookie consent. */
  NEXT_PUBLIC_META_PIXEL_ID: z
    .string()
    .regex(/^(\d{10,20})?$/)
    .optional()
    .default(""),
  /** Microsoft Clarity project ID (heatmaps + recordings), lowercase letters/digits. Empty = off. Loads only after consent. */
  NEXT_PUBLIC_CLARITY_ID: z
    .string()
    .regex(/^([a-z0-9]{6,20})?$/)
    .optional()
    .default(""),
  /** AWeber list name for the email sign-up form (e.g. awlist1234567). Empty = sign-up form hidden. */
  NEXT_PUBLIC_AWEBER_LIST_NAME: z
    .string()
    .regex(/^([A-Za-z0-9._-]{2,60})?$/)
    .optional()
    .default(""),
  /** Optional AWeber sign-up form ID (digits), so AWeber's reports show which form a subscriber used. */
  NEXT_PUBLIC_AWEBER_FORM_ID: z
    .string()
    .regex(/^(\d{1,15})?$/)
    .optional()
    .default(""),
  /** Preview builds only: render draft guides (always noindex). Never true in production. */
  SHOW_DRAFTS: bool,
  /** "local" (edit files on your computer) or "github" (edit on the live site, commits to GitHub). */
  NEXT_PUBLIC_KEYSTATIC_STORAGE: z.enum(["local", "github"]).optional().default("local"),
  NEXT_PUBLIC_KEYSTATIC_REPO: z.string().optional().default("JustClickzMedia/waterfilterzen"),
  /** Must be "true" for the /keystatic editor to be reachable in a production build. */
  KEYSTATIC_ENABLED: bool,
  // Amazon Creators API (server-only secrets). Empty = off: pages show "Check price on Amazon", no price.
  AMAZON_CREATORS_CREDENTIAL_ID: z.string().optional().default(""),
  AMAZON_CREATORS_CREDENTIAL_SECRET: z.string().optional().default(""),
  /** Shown next to the credentials in Associates Central. 3.1 = North America (amazon.com). */
  // Not validated here: a wrong value must not break the whole site. product-data normalizes it
  // ("v3.1", "Version 3.1 ", "3.1") and turns the API off with a server log if it's unsupported.
  AMAZON_CREATORS_CREDENTIAL_VERSION: z.string().optional().default("3.1"),
  /** Most API calls per day per running instance (Amazon starts accounts at 8,640). */
  AMAZON_CREATORS_DAILY_BUDGET: z.coerce.number().int().min(1).max(100000).optional().default(8000),
  // eBay Browse API (server-only secrets). Empty = eBay listings off. Also needs ebay.campaignId in site.config.ts.
  EBAY_CLIENT_ID: z.string().optional().default(""),
  EBAY_CLIENT_SECRET: z.string().optional().default(""),
  /** Most eBay API calls per day per running instance (eBay's default Browse limit is 5,000/day). */
  EBAY_DAILY_BUDGET: z.coerce.number().int().min(1).max(100000).optional().default(4000),
  // Walmart Affiliate API (walmart.io; server-only secrets). Empty = Walmart listings off.
  // Also needs walmart.publisherId (your Impact publisher ID) in site.config.ts.
  WALMART_CONSUMER_ID: z.string().optional().default(""),
  /** PEM private key matching the public key uploaded to walmart.io. "\n" escapes are accepted. */
  WALMART_PRIVATE_KEY: z.string().optional().default(""),
  WALMART_KEY_VERSION: z.string().regex(/^\d{1,3}$/).optional().default("1"),
  WALMART_DAILY_BUDGET: z.coerce.number().int().min(1).max(100000).optional().default(4000),
});

// Docker build args and some host dashboards pass unset values as "" — treat those as not set.
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
const parsed = schema.safeParse(raw);
if (!parsed.success) {
  // Log details server-side only; fail the build/boot loudly.
  console.error("Invalid environment configuration", parsed.error.issues);
  throw new Error("Invalid environment configuration. See .env.example.");
}

export const env = parsed.data;
