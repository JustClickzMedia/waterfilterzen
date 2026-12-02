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
      className="flex w-full max-w-full min-w-0 items-center rounded-md border border-outline-variant bg-surface-lowest p-1.5 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--secondary-container)]"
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
        className={`min-w-0 flex-1 border-0 bg-transparent px-2 text-[15px]/[23px] text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none ${large ? "py-2.5" : "py-1.5"}`}
      />
      <button type="submit" className={`shrink-0 ${large ? btn.primary : btn.small}`}>
        {buttonLabel}
      </button>
    </form>
  );
}

/** Slim search band under the header, so every page has a search bar above the fold. */
export function SearchStrip() {
  return (
    <div className="border-b border-outline-variant bg-surface-low py-3">
      <div className={container}>
        <div className="mx-auto max-w-3xl">
          <SearchForm id="strip-search" buttonLabel="Search" />
        </div>
      </div>
    </div>
  );
}
