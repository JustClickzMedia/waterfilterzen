"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { btn, container } from "../ui.ts";
import { loadMetaPixel, revokeMetaPixel, trackMetaOutboundClick, trackMetaPageView } from "../tracking/meta-pixel.ts";
import { loadClarity, revokeClarity } from "../tracking/clarity.ts";
import { trackingOff, trackingReady } from "../tracking/events.ts";

/**
 * Consent-first Google Analytics 4, Microsoft Clarity and Meta Pixel (Kenneth's search-and-analytics baseline):
 * - Nothing from Google, Microsoft or Meta loads before "Accept". Accept and Decline are equal choices; the banner is not a modal.
 * - One choice covers every tool that is switched on, and the banner names them. The storage key is versioned:
 *   adding a tool bumps it (v3 added Clarity), so everyone is asked again, because an earlier "Accept" didn't cover it.
 * - Site events (src/engine/tracking/events.ts) are sent only after "Accept"; "Decline" drops them.
 * - Marketing pages only (isMarketingPath). Everywhere else the ga-disable flag is set.
 * - page_location keeps only the path + utm_* values.
 * - No Google signals, no ad personalization, ad consent denied by default.
 */

const KEY = "mcz-consent-v3";
const OPEN_EVENT = "consent:open";

type Choice = "granted" | "denied" | null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

export function isMarketingPath(path: string): boolean {
  return !(path.startsWith("/keystatic") || path.startsWith("/api"));
}

function cleanLocation(): string {
  const url = new URL(window.location.href);
  const keep = new URLSearchParams();
  url.searchParams.forEach((v, k) => {
    if (k.startsWith("utm_")) keep.set(k, v);
  });
  const qs = keep.toString();
  return `${url.origin}${url.pathname}${qs ? `?${qs}` : ""}`;
}

function readChoice(): Choice {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

function writeChoice(c: Exclude<Choice, null>) {
  try {
    window.localStorage.setItem(KEY, c);
  } catch {
    /* storage blocked: choice lasts for this page only */
  }
}

function loadGa(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  window.gtag("config", id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

function deleteGaCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (name === "_ga" || name.startsWith("_ga_") || name === "_gid") {
      domains.forEach((d) => {
        document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
      });
    }
  });
}

export function ConsentManager({
  gaId,
  metaPixelId = "",
  clarityId = "",
}: {
  gaId: string;
  metaPixelId?: string;
  clarityId?: string;
}) {
  const pathname = usePathname() || "/";
  const enabled = Boolean(gaId || metaPixelId || clarityId);
  const [choice, setChoice] = useState<Choice>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const c = readChoice();
    setChoice(c);
    if (c === null) setOpen(true);
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [enabled]);

  // Keep the banner from covering focused content (WCAG 2.4.11).
  useEffect(() => {
    document.documentElement.classList.toggle("consent-open", open);
  }, [open]);

  useEffect(() => {
    if (!enabled) return;
    const allowed = choice === "granted" && isMarketingPath(pathname);
    if (gaId) window[`ga-disable-${gaId}`] = !allowed;
    if (!allowed) {
      if (choice !== null || !isMarketingPath(pathname)) trackingOff();
      return;
    }
    if (gaId) {
      loadGa(gaId);
      window.gtag?.("event", "page_view", { page_location: cleanLocation(), page_path: pathname });
    }
    if (metaPixelId) {
      loadMetaPixel(metaPixelId);
      trackMetaPageView();
    }
    // Clarity follows page changes on its own; it only needs loading once.
    if (clarityId) loadClarity(clarityId);
    trackingReady();
  }, [choice, pathname, gaId, metaPixelId, clarityId, enabled]);

  // Meta: count clicks on retailer links (a[data-retailer]) so ads can be judged by Amazon clicks.
  useEffect(() => {
    if (!metaPixelId || choice !== "granted" || !isMarketingPath(pathname)) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-retailer]");
      if (link) trackMetaOutboundClick(link.getAttribute("data-retailer") || "unknown", pathname);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [choice, pathname, metaPixelId]);

  const decide = useCallback(
    (c: Exclude<Choice, null>) => {
      writeChoice(c);
      setChoice(c);
      setOpen(false);
      if (c === "denied") {
        if (gaId) {
          window[`ga-disable-${gaId}`] = true;
          deleteGaCookies();
        }
        if (metaPixelId) revokeMetaPixel();
        if (clarityId) revokeClarity();
        trackingOff();
      }
    },
    [gaId, metaPixelId, clarityId]
  );

  if (!enabled || !open) return null;
  return (
    <section
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-primary bg-surface-lowest shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
      aria-label="Cookie choices"
    >
      <div className={`${container} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4`}>
        <p className="m-0 max-w-[70ch] text-[15px]/[23px]">
          {bannerText(Boolean(gaId), Boolean(clarityId), Boolean(metaPixelId))} They only run if you accept, never on editor pages, and
          you can change your mind any time from &quot;Cookie settings&quot; in the footer.{" "}
          <a href="/privacy-policy/">Privacy policy</a>.
        </p>
        <div className="flex gap-2.5">
          <button type="button" className={btn.secondary} onClick={() => decide("denied")}>
            Decline
          </button>
          <button type="button" className={btn.secondary} onClick={() => decide("granted")}>
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}

/** Names exactly the tools that are switched on for this build. */
function bannerText(ga: boolean, clarity: boolean, meta: boolean): string {
  const tools = [
    ga ? "Google Analytics" : null,
    clarity ? "Microsoft Clarity (click heatmaps and session recordings)" : null,
    meta ? "the Meta Pixel" : null,
  ].filter((t): t is string => Boolean(t));
  const purposes = [
    ga || clarity ? "which guides are useful and what visitors look for" : null,
    meta ? "whether our Facebook and Instagram ads work" : null,
  ].filter((t): t is string => Boolean(t));
  const list = tools.length > 1 ? `${tools.slice(0, -1).join(", ")} and ${tools[tools.length - 1]}` : tools[0];
  return `We'd like to use ${list} to see ${purposes.join(", and ")}.`;
}

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}
