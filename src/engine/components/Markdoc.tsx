import Markdoc, { type Node } from "@markdoc/markdoc";
import React from "react";

/** Renders Keystatic Markdoc on the server. Raw HTML in content is not supported by Markdoc, so nothing unsafe is injected. */
const SAFE_HREF = /^(\/(?!\/)|#|https:\/\/|http:\/\/|mailto:)/i;

/** Scroll box around tables in guide text, with a visible focus ring for keyboard users. */
const tableScrollBox =
  "my-4 max-w-full overflow-x-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

export function MarkdocContent({ node }: { node: Node | null }) {
  if (!node) return null;
  const tree = Markdoc.transform(node, {
    nodes: {
      // Only safe link targets render as links (blocks javascript:, data: etc. even if an editor pastes one).
      link: {
        children: ["strong", "em", "s", "code", "text", "tag"],
        attributes: { href: { type: String, required: true }, title: { type: String } },
        transform(n, config) {
          const href = String(n.attributes.href || "");
          const children = n.transformChildren(config);
          if (!SAFE_HREF.test(href)) return children;
          const external = /^https?:/i.test(href);
          return new Markdoc.Tag("a", { href, ...(external ? { rel: "noopener", target: "_blank" } : {}) }, children);
        },
      },
      // Tables in guide text scroll sideways inside their own box on small phones instead of widening the page.
      // The box can take keyboard focus (tabIndex 0) so keyboard users can scroll it too.
      table: {
        transform(n, config) {
          const table = new Markdoc.Tag("table", {}, n.transformChildren(config));
          return new Markdoc.Tag(
            "div",
            { className: tableScrollBox, tabIndex: 0, role: "region", "aria-label": "Table (scrolls sideways on small screens)" },
            [table],
          );
        },
      },
      heading: {
        children: ["inline"],
        attributes: { level: { type: Number, required: true } },
        transform(n, config) {
          const children = n.transformChildren(config);
          const text = children.filter((c) => typeof c === "string").join(" ");
          const id = headingId(text);
          // Body headings start at h2; the page H1 is the keyword.
          const level = Math.max(2, Number(n.attributes.level));
          return new Markdoc.Tag(`h${level}`, { id }, children);
        },
      },
    },
  });
  return <>{Markdoc.renderers.react(tree, React)}</>;
}

/** Same id rule as the rendered headings, so "On this page" links always match. */
export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The body's h2 sections (Markdoc level 1-2 headings), for the "On this page" list. */
export function bodyHeadings(node: Node | null): { id: string; text: string }[] {
  if (!node) return [];
  const out: { id: string; text: string }[] = [];
  for (const n of node.walk()) {
    if (n.type !== "heading" || Number(n.attributes.level) > 2) continue;
    const text = [...n.walk()]
      .filter((c) => c.type === "text" && typeof c.attributes.content === "string")
      .map((c) => String(c.attributes.content))
      .join(" ")
      .trim();
    if (text) out.push({ id: headingId(text), text });
  }
  return out;
}
