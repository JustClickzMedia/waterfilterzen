/**
 * Meta Pixel helpers (browser only). Used by ConsentManager, never before the visitor clicks "Accept".
 * - autoConfig is off, so the pixel does not scrape button text or page metadata on its own.
 * - Events we send: PageView on each page, and "OutboundClick" when a retailer link is clicked
 *   (retailer name and page path only; no product, price or personal data).
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const SCRIPT_SRC = "https://connect.facebook.net/en_US/fbevents.js";

/** A Meta Pixel / dataset ID is all digits. */
export function isMetaPixelId(id: string): boolean {
  return /^\d{10,20}$/.test(id);
}

/** Load fbevents.js once and start the pixel. Safe to call more than once. */
export function loadMetaPixel(id: string) {
  if (!isMetaPixelId(id) || window.fbq) return;
  // Meta's standard loader, written out so it is readable: queue calls until the script arrives.
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;

  const s = document.createElement("script");
  s.async = true;
  s.src = SCRIPT_SRC;
  document.head.appendChild(s);

  fbq("set", "autoConfig", false, id);
  fbq("consent", "grant");
  fbq("init", id);
}

export function trackMetaPageView() {
  window.fbq?.("track", "PageView");
}

/** Sent when a visitor clicks a tracked retailer link (a[data-retailer]). */
export function trackMetaOutboundClick(retailer: string, path: string) {
  window.fbq?.("trackCustom", "OutboundClick", { retailer, page_path: path });
}

/** On "Decline" after an earlier "Accept": stop sending and remove Meta's first-party cookies. */
export function revokeMetaPixel() {
  window.fbq?.("consent", "revoke");
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  ["_fbp", "_fbc"].forEach((name) => {
    domains.forEach((d) => {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    });
  });
}
