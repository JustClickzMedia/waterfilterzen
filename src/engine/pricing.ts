import type { LiveOffer } from "./types.ts";

/** Amazon cache windows used by the Creators API adapter (confirm against the Creators API terms at access time). */
export const PRICE_MAX_AGE_MS = 60 * 60 * 1000;
export const CONTENT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** A price may only be shown when it came from the API inside the 1-hour window. Otherwise hide it (never show a stale price). */
export function displayablePrice(offer: LiveOffer | undefined, now = Date.now()): string | null {
  if (!offer || !offer.priceDisplay) return null;
  const age = now - Date.parse(offer.fetchedAt);
  if (!Number.isFinite(age) || age < 0 || age > PRICE_MAX_AGE_MS) return null;
  return offer.priceDisplay;
}
