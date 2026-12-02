import { getSite } from "@/engine/site.ts";
import { SiteFooter, SiteHeader, DisclosureBar } from "@/engine/components/SiteChrome.tsx";
import { ConsentManager } from "@/engine/components/Consent.tsx";
import { ClickTracker } from "@/engine/components/ClickTracker.tsx";
import { AffiliateTagSwitcher } from "@/engine/components/AffiliateTagSwitcher.tsx";

/** Public site chrome: disclosure first (before any affiliate link), header with search, footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = getSite();
  return (
    <>
      <a
        className="absolute top-0 -left-[999px] z-[100] bg-primary px-4 py-2.5 text-white focus:top-4 focus:left-4 focus:text-white"
        href="#main"
      >
        Skip to main content
      </a>
      <DisclosureBar />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <ConsentManager
        gaId={process.env.NEXT_PUBLIC_GA_ID || ""}
        metaPixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID || ""}
        clarityId={process.env.NEXT_PUBLIC_CLARITY_ID || ""}
      />
      <ClickTracker />
      <AffiliateTagSwitcher paidTag={site.retailers.amazon.paidTag} />
    </>
  );
}
