import Link from "next/link";
import type { ReactNode } from "react";
import { card } from "../ui.ts";
import { ArrowIcon } from "./Icons.tsx";

/** Section heading with an optional line of text and an optional button on the right. */
export function SectionHead({ id, title, text, action }: { id: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 id={id} className="m-0">
          {title}
        </h2>
        {text ? <p className="mt-1 mb-0 max-w-[65ch] text-[15px]/[23px] text-on-surface-variant">{text}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Clickable card for a buying guide (homepage and search results). */
export function GuideCard({ href, eyebrow, title, text, draft = false }: { href: string; eyebrow?: string; title: string; text: string; draft?: boolean }) {
  return (
    <Link
      href={href}
      className={`${card} group flex h-full flex-col justify-between gap-4 p-6 text-on-surface no-underline transition-colors duration-150 hover:border-primary hover:text-on-surface`}
    >
      <header className="flex flex-col gap-1">
        {eyebrow ? (
          <span className="text-xs font-bold tracking-[0.3px] text-primary">
            {eyebrow}
            {draft ? (
              <span className="ml-2 inline-block rounded-full bg-surface-container px-2 text-[11px] text-on-surface-variant">Draft</span>
            ) : null}
          </span>
        ) : null}
        <h3 className="m-0 group-hover:text-primary">{title}</h3>
      </header>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-[13px]/5 text-on-surface-variant">{text}</p>
        <ArrowIcon className="shrink-0 text-primary" />
      </div>
    </Link>
  );
}
