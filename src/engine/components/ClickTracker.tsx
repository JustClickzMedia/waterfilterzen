"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "../tracking/events.ts";

/**
 * Counts clicks on retailer links (a[data-retailer]) as an "affiliate_click" event, with where on the page
 * the link sat, so reports show which spots (comparison table, pick details, quiz, mobile bar...) send
 * people to Amazon. Reads the link's data-placement / data-position / data-asin attributes.
 * Sends nothing until the visitor accepts analytics (see tracking/events.ts).
 */
export function ClickTracker() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-retailer]");
      if (!link) return;
      track("affiliate_click", {
        retailer: link.getAttribute("data-retailer") || "unknown",
        placement: link.getAttribute("data-placement") || "other",
        position: Number(link.getAttribute("data-position") || 0),
        item_id: link.getAttribute("data-asin") || "",
        page_path: pathname,
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);
  return null;
}
