import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Security headers live in app code (portable across hosts).
 * CSP tradeoff: Next.js hydration uses inline scripts, so script-src needs 'unsafe-inline'
 * on statically generated pages (nonces would force every page to render per request).
 * Mitigation: no user-generated HTML is ever rendered, and only GA, Clarity and the Meta Pixel (after consent) are allowed off-site.
 */
const ga = "https://*.googletagmanager.com";
// Meta Pixel: script from connect.facebook.net, events sent to www.facebook.com (image or fetch).
const metaScript = "https://connect.facebook.net";
const metaCollect = "https://www.facebook.com";
// Microsoft Clarity: loader from www.clarity.ms, main script from scripts.clarity.ms, data to *.clarity.ms (and c.bing.com).
const clarityScript = "https://www.clarity.ms https://scripts.clarity.ms";
const clarityCollect = "https://*.clarity.ms https://c.bing.com";
// AWeber: the email sign-up form posts straight to AWeber, which redirects back to /subscribed/.
const aweberForm = "https://www.aweber.com";
const gaCollect = "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com";
// Amazon image host is allowed for Creators API images later (images are linked, never re-hosted).
const amazonImages = "https://m.media-amazon.com https://images-na.ssl-images-amazon.com";
// Listing images are shown from each retailer's own image servers (never proxied or copied).
const retailerImages = "https://i.ebayimg.com https://i5.walmartimages.com";

const siteCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${ga} ${metaScript} ${clarityScript}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${gaCollect} ${metaCollect} ${clarityCollect} ${amazonImages} ${retailerImages}`,
  "font-src 'self'",
  `connect-src 'self' ${gaCollect} ${metaCollect} ${metaScript} ${clarityCollect}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  `form-action 'self' ${aweberForm}`,
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

// The Keystatic editor talks to GitHub and uses blob: previews. Only on /keystatic.
const editorCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://raw.githubusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.github.com https://github.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const common = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Public URLs end with "/" (e.g. /best-massage-chair-under-1000/). The redirect lives in src/proxy.ts so the
  // Keystatic editor (/keystatic/...) keeps its own slash-less URLs; Next's trailingSlash option breaks its router.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  // Content is read from disk at request time (search, hourly regeneration), so ship it with the standalone server.
  outputFileTracingIncludes: { "/**": ["./sites/**/*"] },
  reactStrictMode: true,
  async headers() {
    return [
      // Every path except the editor gets the strict site CSP (two CSP headers would intersect).
      { source: "/((?!keystatic|api/keystatic).*)", headers: [...common, { key: "Content-Security-Policy", value: siteCsp }] },
      // Search results depend on the visitor's query: never cached by shared caches, never indexed.
      { source: "/search/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, follow" }] },
      { source: "/water-finder/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      // Chair finder answers are in the URL: never kept by shared caches. (Indexing is set per page: the empty finder is indexable.)
      { source: "/chair-finder/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/keystatic/:path*", headers: [...common, { key: "Content-Security-Policy", value: editorCsp }] },
      { source: "/api/keystatic/:path*", headers: [...common, { key: "Content-Security-Policy", value: editorCsp }] },
    ];
  },
};

export default nextConfig;
