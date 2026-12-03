/**
 * Small inline SVG icons (original line art, no icon font or CDN).
 * All are decorative: aria-hidden, with the meaning carried by visible text.
 */
type P = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
});

export function SearchIcon({ size = 20, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

export function ArrowIcon({ size = 20, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Water-drop mark used in the logo badge. */
export function DropIcon({ size = 18, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3.5c-3.3 4.2-6 7.6-6 10.6a6 6 0 0 0 12 0c0-3-2.7-6.4-6-10.6Z" />
      <path d="M9 14.5a3 3 0 0 0 3 3" />
    </svg>
  );
}

export function ShieldIcon({ size = 28, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3 5 6v5.5c0 4.3 2.9 8.1 7 9.5 4.1-1.4 7-5.2 7-9.5V6l-7-3Z" />
      <path d="M12 9v6M9 12h6" />
    </svg>
  );
}

export function CheckIcon({ size = 18, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** "Opens in a new tab" arrow, after store buttons. */
export function ExternalIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

/** Minus sign (cons list, open FAQ). */
export function MinusIcon({ size = 18, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 12h14" />
    </svg>
  );
}

/** Plus sign (closed FAQ). */
export function PlusIcon({ size = 18, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
