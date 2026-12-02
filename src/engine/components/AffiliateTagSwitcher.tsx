"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isPaidLanding, withAmazonTag } from "../affiliate.ts";

const KEY = "mcz-traffic";

/**
 * If this browser tab's visit started from a paid ad (gclid, fbclid, utm_medium=cpc, ...), every Amazon link
 * on every page of the visit uses the separate paid tag. Organic visits keep the organic tag rendered in the HTML.
 * Uses sessionStorage only (cleared when the tab closes); nothing is sent anywhere.
 */
export function AffiliateTagSwitcher({ paidTag }: { paidTag: string }) {
  const pathname = usePathname();
  useEffect(() => {
    let paid = false;
    try {
      if (isPaidLanding(new URLSearchParams(window.location.search))) {
        window.sessionStorage.setItem(KEY, "paid");
      }
      paid = window.sessionStorage.getItem(KEY) === "paid";
    } catch {
      paid = isPaidLanding(new URLSearchParams(window.location.search));
    }
    if (!paid) return;
    document.querySelectorAll<HTMLAnchorElement>('a[data-retailer="amazon"]').forEach((a) => {
      a.href = withAmazonTag(a.href, paidTag);
    });
  }, [pathname, paidTag]);
  return null;
}
