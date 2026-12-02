/**
 * Small fixed-window rate limiter for public endpoints (used by src/proxy.ts for /search/).
 *
 * Portability note (docs/PORTABILITY.md rule 10): state is in memory, per instance. With more than one
 * instance, each keeps its own counts, so the effective limit is (limit x instances). When search starts
 * calling the Creators API, move this to a shared store (Redis/Postgres) behind the same function.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export interface RateResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateResult {
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) prune(now);
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  const allowed = b.count <= limit;
  return { allowed, remaining: Math.max(0, limit - b.count), retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
}

function prune(now: number) {
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  // Still full (a flood of distinct keys): drop the oldest entries rather than grow without bound.
  if (buckets.size >= MAX_KEYS) {
    let n = Math.ceil(MAX_KEYS / 10);
    for (const k of buckets.keys()) {
      buckets.delete(k);
      if (--n <= 0) break;
    }
  }
}

/**
 * Client IP for rate limiting. Uses the first X-Forwarded-For entry, which the host's proxy sets.
 * Where the host doesn't overwrite that header it can be spoofed; see the Open item in SECURITY-ARCHITECTURE.md.
 */
export function clientKey(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  const ip = (xff ? xff.split(",")[0] : headers.get("x-real-ip") || "").trim();
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : "unknown";
}

/** Test helper. */
export function _resetRateLimits() {
  buckets.clear();
}
