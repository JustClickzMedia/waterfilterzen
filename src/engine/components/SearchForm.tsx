import { getSite } from "../site.ts";
import { MAX_QUERY_LENGTH } from "../search-input.ts";
import { SearchIcon } from "./Icons.tsx";
import { btn, container } from "../ui.ts";

/**
 * Plain GET form: works without JavaScript. Results are rendered on the server at /search/.
 * The browser limits length; the server re-checks everything (src/engine/search-input.ts).
 */
export function SearchForm({
  id,
  defaultValue = "",
  large = false,
  buttonLabel = "Search",
}: {
  id: string;
  defaultValue?: string;
  large?: boolean;
  buttonLabel?: string;
}) {
  const site = getSite();
  return (
    <form
      className="flex w-full max-w-full min-w-0 items-center rounded-btn border border-outline-variant bg-surface-lowest p-1 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--secondary-container)]"
      role="search"
      action="/search/"
      method="get"
    >
      <SearchIcon size={large ? 24 : 20} className="mr-2 ml-3 shrink-0 text-on-surface-variant" />
      <label htmlFor={id} className="sr-only">
        Search {site.name}
      </label>
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={site.searchPlaceholder}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={MAX_QUERY_LENGTH}
        required
        className={`min-w-0 flex-1 border-0 bg-transparent px-2 text-heading placeholder:text-on-surface-variant focus-visible:outline-none ${large ? "py-2.5 text-[17px]/[29px]" : "py-1.5 text-[15px]/[22px]"}`}
      />
      <button type="submit" className={`shrink-0 ${large ? btn.primary : btn.small}`}>
        {buttonLabel}
      </button>
    </form>
  );
}

/**
 * Full-width search band under the header on phones and tablets, so every page has a search bar above the
 * fold. Computers already have the search box in the header (design), so the band is hidden there.
 */
export function SearchStrip() {
  return (
    <div className="border-b border-outline-variant bg-surface-low py-3 lg:hidden">
      <div className={container}>
        <div className="mx-auto max-w-3xl">
          <SearchForm id="strip-search" buttonLabel="Search" />
        </div>
      </div>
    </div>
  );
}

/** Compact header search (computers): subtle grey box that turns white with a teal border when focused. */
export function HeaderSearch() {
  const site = getSite();
  return (
    <form
      className="flex w-full items-center rounded-btn border border-outline-variant bg-surface-low px-2 transition-colors duration-150 focus-within:border-primary focus-within:bg-surface-lowest"
      role="search"
      action="/search/"
      method="get"
    >
      <SearchIcon size={18} className="shrink-0 text-on-surface-variant" />
      <label htmlFor="header-search" className="sr-only">
        Search {site.name}
      </label>
      <input
        id="header-search"
        type="search"
        name="q"
        placeholder={site.searchPlaceholder}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={MAX_QUERY_LENGTH}
        required
        className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 text-[15px]/[22px] text-heading placeholder:text-on-surface-variant focus-visible:outline-none"
      />
      {/* Enter submits; this button is for keyboard and screen-reader users who look for one. */}
      <button type="submit" className="sr-only focus:not-sr-only focus:px-2 focus:text-sm focus:font-semibold">
        Search
      </button>
    </form>
  );
}
