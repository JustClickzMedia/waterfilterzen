/**
 * Shared Tailwind class recipes. Pages compose these with their own utilities, so a button or a
 * card looks the same everywhere. Keep each recipe a plain string (no runtime library needed).
 */

/** Page width + side padding. Children may shrink so nothing pushes past a phone screen. */
export const container = "mx-auto w-full max-w-site px-4 lg:px-6 [&>*]:min-w-0";

/** Readable line length for prose. */
export const reading = "max-w-read";

/** Design "label-lg" button: 16px semibold, 8px corners, never pill-shaped. */
const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn border px-6 py-2.5 text-center text-base/6 font-semibold no-underline transition-colors duration-150 sm:whitespace-nowrap";

/** Design "label-md" button for tables and cards. */
const smallBase =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-btn border px-4 py-2 text-center text-sm/5 font-semibold no-underline transition-colors duration-150 sm:whitespace-nowrap";

export const btn = {
  primary: `${btnBase} border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover hover:text-white`,
  /** White with a navy border and navy text (design secondary button, e.g. "Read the guide"). */
  secondary: `${btnBase} border-heading bg-surface-lowest text-heading hover:border-heading hover:bg-secondary-container hover:text-heading`,
  quiet: `${btnBase} border-surface-low bg-surface-low text-on-surface hover:border-surface-container hover:bg-surface-container hover:text-on-surface`,
  /** Smaller button for tables, cards and the sidebar. */
  small: `${smallBase} border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover hover:text-white`,
  /** Smaller outlined button (e.g. "Search all systems"). */
  smallSecondary: `${smallBase} border-heading bg-surface-lowest text-heading hover:border-heading hover:bg-secondary-container hover:text-heading`,
};

/**
 * Quick-filter chip (pale aqua, navy text; teal with white text on hover). The checked/current state is
 * teal with white text AND a check-style inset ring, so it doesn't rely on colour alone.
 */
export const chip =
  "relative inline-flex min-h-8 items-center rounded-btn border border-secondary-container bg-secondary-container px-4 py-1 text-sm/5 font-semibold text-on-secondary-container no-underline transition-colors duration-150 hover:border-primary hover:bg-primary hover:text-white aria-[current=true]:border-heading aria-[current=true]:bg-primary aria-[current=true]:text-white aria-[current=true]:underline has-checked:border-heading has-checked:bg-primary has-checked:text-white has-checked:underline has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

/** Card grid: 1 column on phones, 2 on tablets, 3 on computers. */
export const cardGrid = "grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3";

/** Fine print under a list of products. */
export const finePrint = "mt-6 font-mono text-xs text-on-surface-variant";

/** White card with a border. */
export const card = "rounded-md border border-outline-variant bg-surface-lowest";

/** Section band (full-width stripe with vertical padding). */
export const band = "border-b border-outline-variant py-12 lg:py-16";

/** Small label text (design "label-sm"). */
export const label = "text-[13px]/[18px] font-medium";

/** Small category tag, e.g. "Whole-house" (pale aqua, navy text). */
export const tag = "inline-block self-start rounded-sm bg-secondary-container px-2 py-1 text-[13px]/[18px] font-medium text-on-secondary-container no-underline";

/** Amber tag, used only for installation topics. */
export const tagInstall = "inline-block self-start rounded-sm bg-warn-bg px-2 py-1 text-[13px]/[18px] font-medium text-on-warn no-underline";

/** Amber install note: pale amber with an amber left border. Reserved for installation guidance. */
export const notice =
  "my-6 rounded-md border-l-4 border-warn-line bg-warn-bg px-6 py-4 text-on-warn [&_h2]:mt-0 [&_h2]:text-[20px]/[28px] [&_h2]:text-on-warn [&_h3]:mt-0 [&_h3]:text-base/6 [&_h3]:text-on-warn [&_ul]:mb-0 [&_ul]:list-disc [&_ul]:pl-6 [&_p]:mb-0";

/** Key-takeaway callout: pale aqua with a teal left border (water-testing note, takeaways). */
export const callout =
  "my-6 rounded-md border-l-4 border-primary bg-secondary-container px-6 py-4 text-on-secondary-container [&_a]:text-heading [&_h2]:mt-0 [&_h2]:text-[20px]/[28px] [&_h3]:mt-0 [&_ul]:mb-0 [&_ul]:list-disc [&_ul]:pl-6 [&_p]:mb-0";

/** Bottom-line box at the end of a guide: pale aqua, hairline border. */
export const verdictBox = "my-8 rounded-md border border-outline-variant bg-secondary-container p-6 text-on-secondary-container [&_a]:text-heading [&_h2]:mt-0";

/** Join class names, skipping empty ones. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
