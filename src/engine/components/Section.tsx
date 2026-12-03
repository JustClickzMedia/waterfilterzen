import Link from "next/link";
import type { ReactNode } from "react";
import { card, tag } from "../ui.ts";

/** Section heading with an optional line of text and an optional button on the right. */
export function SectionHead({ id, title, text, action }: { id: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 id={id} className="m-0">
          {title}
        </h2>
        {text ? <p className="mt-1 mb-0 max-w-[65ch] text-on-surface-variant">{text}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Clickable guide card (design "card-interactive"): tag, title, one-line description, "Read the guide". */
export function GuideCard({ href, eyebrow, title, text, draft = false }: { href: string; eyebrow?: string; title: string; text: string; draft?: boolean }) {
  return (
    <Link
      href={href}
      className={`${card} group flex h-full flex-col gap-2 p-6 text-on-surface no-underline transition-colors duration-150 hover:border-primary hover:text-on-surface`}
    >
      {eyebrow || draft ? (
        <span className="flex flex-wrap gap-2">
          {eyebrow ? <span className={tag}>{eyebrow}</span> : null}
          {draft ? <span className="inline-block rounded-sm bg-surface-container px-2 py-1 text-[13px]/[18px] font-medium text-heading">Draft</span> : null}
        </span>
      ) : null}
      <h3 className="m-0 transition-colors duration-150 group-hover:text-primary">{title}</h3>
      <p className="m-0 flex-1 text-[15px]/[22px] text-on-surface-variant">{text}</p>
      <span className="pt-1 text-sm/5 font-semibold text-primary">Read the guide</span>
    </Link>
  );
}
