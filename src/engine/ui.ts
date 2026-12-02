/**
 * Shared Tailwind class recipes. Pages compose these with their own utilities, so a button or a
 * card looks the same everywhere. Keep each recipe a plain string (no runtime library needed).
 */

/** Page width + side padding. Children may shrink so nothing pushes past a phone screen. */
export const container = "mx-auto w-full max-w-site px-4 lg:px-8 [&>*]:min-w-0";

/** Readable line length for prose. */
export const reading = "max-w-read";

const btnBase =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-btn border px-6 py-2.5 text-center text-sm/5 font-bold tracking-[0.2px] no-underline transition-colors duration-150 sm:whitespace-nowrap";

const smallBase =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border px-4 py-2 text-center text-xs font-bold tracking-[0.3px] no-underline transition-colors duration-150 sm:whitespace-nowrap";

export const btn = {
  primary: `${btnBase} border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover hover:text-white`,
  secondary: `${btnBase} border-outline-variant bg-surface-lowest text-primary hover:border-primary hover:bg-surface-low hover:text-primary`,
  quiet: `${btnBase} border-surface-low bg-surface-low text-on-surface hover:border-surface-container hover:bg-surface-container hover:text-on-surface`,
  /** Smaller button for tables, cards and the sidebar. */
  small: `${smallBase} border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover hover:text-white`,
  /** Smaller outlined button (e.g. "Search all systems"). */
  smallSecondary: `${smallBase} border-outline-variant bg-surface-lowest text-primary hover:border-primary hover:bg-surface-low hover:text-primary`,
};

/** Pill link or label. Checked/current state shows by colour and border (not colour alone). */
export const chip =
  "relative inline-flex min-h-8 items-center rounded-full border border-outline-variant bg-surface-low px-4 py-1.5 text-xs font-bold tracking-[0.3px] text-on-surface no-underline transition-colors duration-150 hover:border-primary hover:bg-surface-container hover:text-on-surface aria-[current=true]:border-primary aria-[current=true]:bg-secondary-container aria-[current=true]:text-on-secondary-container has-checked:border-primary has-checked:bg-secondary-container has-checked:text-on-secondary-container has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

/** Card grid: 1 column on phones, 2 on tablets, 3 on computers. */
export const cardGrid = "grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3";

/** Fine print under a list of products. */
export const finePrint = "mt-6 font-mono text-xs text-on-surface-variant";

/** White card with a border. */
export const card = "rounded-lg border border-outline-variant bg-surface-lowest";

/** Section band (full-width stripe with vertical padding). */
export const band = "border-b border-outline-variant py-12 lg:py-16";

/** Small uppercase label. */
export const label = "text-xs font-bold tracking-[0.3px]";

/** Yellow notice box (medical notes, warnings). */
export const notice = "my-6 rounded-lg border border-warn-line bg-warn-bg px-6 py-4 [&_h2]:mt-0 [&_h2]:font-body [&_h2]:text-base/6 [&_h2]:font-bold [&_h3]:mt-0 [&_h3]:font-body [&_h3]:text-base/6 [&_ul]:mb-0 [&_ul]:list-disc [&_ul]:pl-6";

/** Join class names, skipping empty ones. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
