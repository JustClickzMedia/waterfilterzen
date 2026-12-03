import { NextResponse, type NextRequest } from "next/server";
import { clientKey, rateLimit } from "./engine/rate-limit.ts";

/** Search limits per visitor IP. Generous for people, tight for bots. */
export const SEARCH_LIMITS = { perMinute: 30, perHour: 300 } as const;

/**
 * 1. Rate-limits /search/ and /water-finder/ per IP (429 with Retry-After when exceeded).
 * 2. Canonical public URLs end with a slash: /best-whole-house-water-filter/.
 *    The editor and API keep slash-less URLs (Keystatic's router needs them).
 * Plain Next.js proxy: no host SDK, runs on any host.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Search and the water finder render per request from the visitor's input, so they get per-IP limits.
  const limited = pathname.replace(/\/$/, "");
  if (limited === "/search" || (limited === "/water-finder" && req.nextUrl.search.length > 1)) {
    const key = clientKey(req.headers);
    const bucket = limited.slice(1);
    const minute = rateLimit(`${bucket}:m:${key}`, SEARCH_LIMITS.perMinute, 60_000);
    const hour = rateLimit(`${bucket}:h:${key}`, SEARCH_LIMITS.perHour, 3_600_000);
    if (!minute.allowed || !hour.allowed) {
      const retry = !minute.allowed ? minute.retryAfterSec : hour.retryAfterSec;
      return new NextResponse(
        "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Too many requests</title>" +
          "<body style=\"font-family:system-ui;padding:2rem;max-width:40rem\"><h1>Too many requests</h1>" +
          "<p>Please wait a minute and try again. You can still browse <a href=\"/guides/\">all buying guides</a>.</p></body></html>",
        {
          status: 429,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Retry-After": String(retry),
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex",
          },
        }
      );
    }
  }

  if (
    pathname === "/" ||
    pathname.endsWith("/") ||
    pathname.startsWith("/keystatic") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next();
  }
  // Build the URL by hand: NextURL normalizes away a trailing slash when trailingSlash is off.
  const target = new URL(`${pathname}/${req.nextUrl.search}`, req.url);
  return NextResponse.redirect(target, 308);
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
