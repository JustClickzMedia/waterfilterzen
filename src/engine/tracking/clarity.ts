/**
 * Microsoft Clarity helpers (browser only): click heatmaps, scroll maps and session recordings.
 * Used by ConsentManager, never before the visitor clicks "Accept".
 * - Clarity hides what visitors type by default; the email box is also marked data-clarity-mask.
 * - Consent is passed to Clarity explicitly (consentv2): analytics granted, ad storage denied.
 */

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

/** A Clarity project ID is short, lowercase letters and digits (e.g. "ab12cd34ef"). */
export function isClarityId(id: string): boolean {
  return /^[a-z0-9]{6,20}$/.test(id);
}

/** Load Clarity once. Safe to call more than once. */
export function loadClarity(id: string) {
  if (!isClarityId(id) || window.clarity) return;
  // Clarity's standard loader, written out: queue calls until the script arrives.
  const clarity: ClarityFn = function () {
    // eslint-disable-next-line prefer-rest-params
    (clarity.q = clarity.q || []).push(arguments);
  };
  window.clarity = clarity;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  document.head.appendChild(s);
  clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
}

/** On "Decline" after an earlier "Accept": tell Clarity, stop it, and remove its first-party cookies. */
export function revokeClarity() {
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  window.clarity?.("consent", false);
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  ["_clck", "_clsk"].forEach((name) => {
    domains.forEach((d) => {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    });
  });
}
