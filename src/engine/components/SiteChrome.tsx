import Link from "next/link";
import { getSite } from "../site.ts";
import { enabledRetailerNames, joinNames } from "../retailers.ts";
import { getGuides } from "../content.ts";
import { container } from "../ui.ts";
import { CookieSettingsButton } from "./Consent.tsx";
import { DropIcon, SearchIcon } from "./Icons.tsx";

/** Header nav: fixed links plus a few guides, shown only once those guides are published. */
const NAV_GUIDES: { slug: string; label: string }[] = [
  { slug: "best-whole-house-water-filter", label: "Whole-house filters" },
  { slug: "best-water-softener", label: "Softeners" },
];

/** Header buttons: text label hidden visually on small phones (still read by screen readers). */
const headerBtn =
  "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-md border border-outline-variant px-2.5 py-2 text-xs font-bold tracking-[0.3px] text-on-surface no-underline transition-colors duration-150 hover:border-primary hover:text-on-surface";

export async function SiteHeader() {
  const site = getSite();
  const live = new Set((await getGuides()).filter((g) => g.status === "published").map((g) => g.slug));
  const links = [
    { href: "/guides/", label: "Buying guides" },
    ...NAV_GUIDES.filter((n) => live.has(n.slug)).map((n) => ({ href: `/${n.slug}/`, label: n.label })),
    { href: "/about/", label: "About" },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-lowest">
      <div className={`${container} flex min-h-16 items-center justify-between gap-2 sm:gap-4`}>
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-2 text-on-surface no-underline hover:text-on-surface"
          aria-label={`${site.name} home`}
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-white">
            <DropIcon />
          </span>
          <span className="font-display text-[20px]/8 font-medium whitespace-nowrap min-[360px]:text-[22px] min-[421px]:text-[26px]">
            {site.name}
          </span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="py-2 text-sm font-bold tracking-[0.2px] text-on-surface-variant no-underline transition-colors duration-150 hover:text-primary"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/search/" className={`${headerBtn} bg-surface-low sm:px-4`}>
            <SearchIcon size={18} className="text-primary" />
            <span className="max-[479px]:sr-only">Search</span>
          </Link>
          {/* Phones: a native disclosure menu, so it opens with a tap or the keyboard and needs no JavaScript. */}
          <details className="relative md:hidden">
            <summary className={`${headerBtn} list-none bg-surface-lowest min-[400px]:px-3 [&::-webkit-details-marker]:hidden`}>
              <span aria-hidden="true" className="inline-grid w-4 gap-[3px]">
                <span className="block h-0.5 rounded-sm bg-primary" />
                <span className="block h-0.5 rounded-sm bg-primary" />
                <span className="block h-0.5 rounded-sm bg-primary" />
              </span>
              <span className="max-[399px]:sr-only">Menu</span>
            </summary>
            <nav
              aria-label="Primary"
              className="absolute top-[calc(100%+8px)] right-0 z-40 min-w-56 rounded-lg border border-outline-variant bg-surface-lowest p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
            >
              <ul>
                {links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="flex min-h-11 items-center rounded-md px-3 text-[15px] font-bold text-on-surface no-underline hover:bg-surface-low hover:text-primary"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

/** Shown at the top of every page, before the first affiliate link. Names only retailers that are live. */
export function DisclosureBar() {
  const site = getSite();
  const stores = joinNames(enabledRetailerNames(site), "or");
  return (
    <div className="border-b border-outline-variant bg-surface-low py-2">
      <div className={`${container} flex flex-wrap items-center justify-between gap-2`}>
        <p className="m-0 text-[13px]/5 text-on-surface-variant">
          Independent buying guides. We earn a commission if you buy through our {stores} links, at no extra cost to
          you. As an Amazon Associate we earn from qualifying purchases.
        </p>
        <Link
          href="/affiliate-disclosure/"
          className="inline-flex min-h-6 items-center text-xs font-bold tracking-[0.3px] no-underline hover:underline"
        >
          Affiliate disclosure
        </Link>
      </div>
    </div>
  );
}

const footerLink =
  "inline-flex min-h-6 items-center text-xs font-bold tracking-[0.3px] text-on-surface-variant no-underline hover:text-primary hover:underline";

export function SiteFooter() {
  const site = getSite();
  const year = new Date().getFullYear();
  const stores = joinNames(enabledRetailerNames(site), "and");
  return (
    <footer className="border-t border-outline-variant bg-surface-container py-10 text-[13px]/5 text-on-surface-variant">
      <div className={container}>
        <div className="mb-6 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="block font-display text-xl/7 font-medium text-on-surface">{site.name}</span>
            <p className="mt-1">Independent affiliate buying guides for {stores}. Not a retailer or manufacturer.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li><Link className={footerLink} href="/guides/">All guides</Link></li>
              <li><Link className={footerLink} href="/about/">About</Link></li>
              <li><Link className={footerLink} href="/affiliate-disclosure/">Affiliate disclosure</Link></li>
              <li><Link className={footerLink} href="/privacy-policy/">Privacy policy</Link></li>
              <li><Link className={footerLink} href="/terms/">Terms of use</Link></li>
              <li><Link className={footerLink} href="/accessibility/">Accessibility</Link></li>
              <li><Link className={footerLink} href="/contact/">Contact</Link></li>
              {process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID ? (
                <li>
                  <CookieSettingsButton className={`${footerLink} cursor-pointer border-0 bg-transparent p-0`} />
                </li>
              ) : null}
            </ul>
          </nav>
        </div>
        <div className="space-y-2">
          <p>
            {site.name} is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program
            designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com. As
            an Amazon Associate we earn from qualifying purchases.
          </p>
          {site.medical.enabled ? <p>{site.medical.footerNote}</p> : null}
          <p>© {year} Elliottz LLC. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
