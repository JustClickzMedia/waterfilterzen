import Link from "next/link";
import { getSite } from "../site.ts";
import { enabledRetailerNames, joinNames } from "../retailers.ts";
import { getGuides } from "../content.ts";
import { container } from "../ui.ts";
import { CookieSettingsButton } from "./Consent.tsx";
import { DropIcon, SearchIcon } from "./Icons.tsx";
import { HeaderSearch } from "./SearchForm.tsx";

/** Header nav: fixed links plus a few guides, shown only once those guides are published. */
const NAV_GUIDES: { slug: string; label: string }[] = [
  { slug: "best-whole-house-water-filter", label: "Whole-house" },
  { slug: "best-water-softener", label: "Softeners" },
  { slug: "best-water-filter-for-well-water", label: "Well water" },
];

/** Square header button (search on phones, menu). */
const headerBtn =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-btn border border-outline-variant bg-surface-lowest text-heading no-underline transition-colors duration-150 hover:border-primary hover:text-primary";

/** Header nav link (design "label-md": 14px semibold, slate, teal on hover). */
const navLink = "py-2 text-sm/5 font-semibold whitespace-nowrap text-on-surface no-underline transition-colors duration-150 hover:text-primary";

export async function SiteHeader() {
  const site = getSite();
  const live = new Set((await getGuides()).filter((g) => g.status === "published").map((g) => g.slug));
  const links = [
    { href: "/guides/", label: "Guides" },
    { href: "/water-finder/", label: "Finder" },
    ...NAV_GUIDES.filter((n) => live.has(n.slug)).map((n) => ({ href: `/${n.slug}/`, label: n.label })),
    { href: "/about/", label: "How we pick" },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-lowest">
      <div className={`${container} flex h-16 items-center justify-between gap-4 lg:gap-6`}>
        <Link href="/" className="inline-flex min-w-0 shrink-0 items-center gap-2 text-heading no-underline hover:text-heading" aria-label={`${site.name} home`}>
          {/* Kenneth's logo (it includes the site name): 44px tall on phones, 52px from 640px up. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.webp" width={523} height={168} alt={site.name} className="block h-11 w-auto max-w-full sm:h-13" />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={navLink}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {/* Computers: the compact search box is always in the header. */}
          <div className="hidden w-72 lg:block">
            <HeaderSearch />
          </div>
          <Link href="/search/" className={`${headerBtn} lg:hidden`} aria-label="Search">
            <SearchIcon size={20} />
          </Link>
          {/* Phones: a native disclosure menu, so it opens with a tap or the keyboard and needs no JavaScript. */}
          <details className="relative md:hidden">
            <summary className={`${headerBtn} list-none [&::-webkit-details-marker]:hidden`} aria-label="Open navigation menu">
              <span aria-hidden="true" className="inline-grid w-4 gap-[3px]">
                <span className="block h-0.5 rounded-sm bg-heading" />
                <span className="block h-0.5 rounded-sm bg-heading" />
                <span className="block h-0.5 rounded-sm bg-heading" />
              </span>
            </summary>
            <nav aria-label="Primary" className="absolute top-[calc(100%+8px)] right-0 z-40 min-w-56 rounded-md border border-outline-variant bg-surface-lowest p-1.5">
              <ul>
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="flex min-h-11 items-center rounded-btn px-3 text-[15px] font-semibold text-on-surface no-underline hover:bg-secondary-container hover:text-heading">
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
        <p className="m-0 text-[13px]/[18px] text-on-surface-variant">
          Independent buying guides. We earn a commission if you buy through our {stores} links, at no extra cost to
          you. As an Amazon Associate we earn from qualifying purchases.
        </p>
        <Link
          href="/affiliate-disclosure/"
          className="inline-flex min-h-6 items-center text-[13px]/[18px] font-semibold no-underline hover:underline"
        >
          Affiliate disclosure
        </Link>
      </div>
    </div>
  );
}

/** Footer link: white at 90% on navy (13:1), full white on hover. */
const footerLink =
  "inline-flex min-h-6 items-center text-sm/5 font-semibold whitespace-nowrap text-on-ink/90 no-underline hover:text-on-ink hover:underline";

/** Dark navy footer with the Associates statement on every page. */
export function SiteFooter() {
  const site = getSite();
  const year = new Date().getFullYear();
  const stores = joinNames(enabledRetailerNames(site), "and");
  return (
    <footer className="bg-ink py-12 text-[15px]/[22px] text-on-ink/85">
      <div className={container}>
        <div className="mb-6 flex flex-col justify-between gap-6 border-b border-on-ink/20 pb-6 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-[20px]/7 font-semibold text-on-ink">
              <DropIcon size={24} />
              {site.name}
            </span>
            <p className="mt-1 mb-0">Independent affiliate buying guides for {stores}. Not a retailer or manufacturer.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="mb-0 flex flex-wrap gap-x-6 gap-y-2">
              <li><Link className={footerLink} href="/guides/">All guides</Link></li>
              <li><Link className={footerLink} href="/about/">About</Link></li>
              <li><Link className={footerLink} href="/affiliate-disclosure/">Affiliate disclosure</Link></li>
              <li><Link className={footerLink} href="/privacy-policy/">Privacy</Link></li>
              <li><Link className={footerLink} href="/terms/">Terms</Link></li>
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
        <div className="space-y-2 [&_p]:mb-0">
          <p className="font-semibold text-on-ink">As an Amazon Associate we earn from qualifying purchases.</p>
          <p>
            {site.name} is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program
            designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com.
          </p>
          {site.medical.enabled ? <p>{site.medical.footerNote}</p> : null}
          <p>© {year} Elliottz LLC. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
