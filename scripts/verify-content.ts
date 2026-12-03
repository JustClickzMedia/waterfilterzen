/**
 * Content gate. Run: npm run verify:content  (also runs in CI).
 * Published guides must pass every rule (errors fail the build). Drafts get warnings so you can see what's left.
 */
import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../keystatic.config.ts";

const reader = createReader(process.cwd(), keystaticConfig);
const errors: string[] = [];
const warnings: string[] = [];

const guides = await reader.collections.guides.all();
const products = await reader.collections.products.all();
const pages = await reader.collections.pages.all();
const productBySlug = new Map(products.map((p) => [p.slug, p.entry]));
const validPaths = new Set<string>(["/", "/guides/", "/search/", ...guides.map((g) => `/${g.slug}/`), ...pages.map((p) => `/${p.slug}/`)]);

// Affirmative treatment claims are never allowed (negations like "does not treat" are fine).
const CLAIM = /\b(treats|treat|cures|cure|heals|fixes|eliminates)\b/i;
// Water claims we can't back: absolute removal or safety promises (the manufacturer's or certifier's own wording goes in the product record).
const WATER_CLAIM = /(\b100 ?%|\bremoves all\b|\bremoves every\b|\bguarantee[sd]?\b|\bcompletely safe\b|\bsafe to drink\b|\bpure water guaranteed\b)/i;
const NEGATION = /\b(not|n't|no|never|cannot|nor)\b/i;

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/);
}

function plain(node: { walk(): Iterable<{ type: string; attributes: Record<string, unknown> }> }): { text: string; links: string[] } {
  let text = "";
  const links: string[] = [];
  for (const n of node.walk()) {
    if (n.type === "text" && typeof n.attributes.content === "string") text += n.attributes.content + " ";
    if (n.type === "link" && typeof n.attributes.href === "string") links.push(n.attributes.href);
  }
  return { text, links };
}

for (const { slug, entry } of guides) {
  const published = entry.status === "published";
  const report = (msg: string) => (published ? errors : warnings).push(`${slug}: ${msg}`);
  const { node } = await entry.body();
  const { text, links } = plain(node);
  const words = (entry.intro + " " + text).split(/\s+/).filter(Boolean).length;

  if (words < 1500) report(`${words} words of guide text (minimum ~1,500 to publish)`);
  const t = entry.seoTitle || entry.keyword;
  if (t.length > 60) report(`title tag is ${t.length} characters (aim for about 60)`);
  const m = entry.metaDescription.length;
  if (m < 120 || m > 160) report(`meta description is ${m} characters (120-160)`);
  if (!entry.intro.toLowerCase().includes(entry.keyword.toLowerCase().replace(/^best /, "best "))) {
    if (!entry.intro.toLowerCase().includes(entry.keyword.toLowerCase())) report("intro does not contain the exact keyword");
  }
  const faqCount = entry.faq.length;
  if (faqCount < 3 || faqCount > 5) report(`${faqCount} FAQ entries (3-5)`);

  const picks = entry.products.picks.filter((p) => p.product);
  const mode = entry.products.mode;
  if (mode !== "manual" && !entry.products.criteria.keywords?.trim()) report("Amazon matches are on but the criteria have no search keywords");
  // With Amazon matches on, the list fills itself; your picks are optional.
  const minPicks = mode !== "manual" || entry.pageType === "hub" ? 0 : entry.pageType === "comparison" ? 2 : 5;
  if (picks.length < minPicks) report(`${picks.length} verified picks (need ${minPicks}+ to publish)`);
  for (const p of picks) {
    const prod = productBySlug.get(p.product!);
    if (!prod) report(`pick "${p.product}" is not in the Water systems collection`);
    else if (!prod.verifiedAt) report(`system "${p.product}" has no "specs verified on" date`);
    else if (prod.certifications.filter(Boolean).length > 0 && !prod.certificationSourceUrl)
      report(`system "${p.product}" lists certifications but has no certifier listing URL`);
    if (!p.skipIf) report(`pick "${p.product}" has no "who should skip it"`);
  }

  for (const href of links) {
    if (href.startsWith("/") && !validPaths.has(href.split("#")[0])) errors.push(`${slug}: broken internal link ${href}`);
  }
  for (const r of entry.related) if (r && !guides.some((g) => g.slug === r)) errors.push(`${slug}: related guide "${r}" does not exist`);

  // Every sentence we write is checked for claims: intro, body, FAQ, picks (label, why, pros, cons, skip), install note, bottom line.
  const pickText = entry.products.picks.flatMap((p) => [p.label ?? "", p.bestFor, p.why, ...(p.pros ?? []), ...(p.cons ?? []), p.skipIf]);
  const allText = [entry.intro, text, ...entry.faq.flatMap((f) => [f.question, f.answer]), ...pickText, entry.installNote ?? "", entry.verdict ?? ""].join(" ");
  for (const s of sentences(allText)) {
    if (CLAIM.test(s) && !NEGATION.test(s)) errors.push(`${slug}: possible treatment claim: "${s.trim().slice(0, 140)}"`);
    if (WATER_CLAIM.test(s) && !NEGATION.test(s)) errors.push(`${slug}: possible unbacked water claim: "${s.trim().slice(0, 140)}"`);
  }
}

// ---- Site-wide quality rules (docs/CONTENT-QUALITY.md): stop the site drifting into "scaled content". ----
const published = [];
for (const { slug, entry } of guides) {
  if (entry.status !== "published") continue;
  const { node } = await entry.body();
  published.push({ slug, entry, text: entry.intro + " " + plain(node).text });
}

// Rule 1: one page per search. Two published guides must not target the same keyword.
const normKeyword = (k: string) => k.toLowerCase().replace(/\$/g, "").replace(/\b(the|a|an|best)\b/g, " ").replace(/\s+/g, " ").trim();
const byKeyword = new Map<string, string[]>();
for (const g of published) byKeyword.set(normKeyword(g.entry.keyword), [...(byKeyword.get(normKeyword(g.entry.keyword)) ?? []), g.slug]);
for (const [k, slugs] of byKeyword) if (slugs.length > 1) errors.push(`${slugs.join(" + ")}: same target keyword ("${k}"). Merge them or give one a different search.`);

// Rule 2: no templated pages. Pages that share most of their wording are one page with words swapped.
const SIMILAR_ERROR = 0.3;
const SIMILAR_WARN = 0.15;
const shingles = (t: string) => {
  const w = t.toLowerCase().replace(/[^a-z0-9$' ]+/g, " ").split(/\s+/).filter(Boolean);
  const s = new Set<string>();
  for (let i = 0; i + 5 <= w.length; i++) s.add(w.slice(i, i + 5).join(" "));
  return s;
};
const sets = published.map((g) => ({ slug: g.slug, s: shingles(g.text) }));
for (let i = 0; i < sets.length; i++) {
  for (let j = i + 1; j < sets.length; j++) {
    const a = sets[i].s, b = sets[j].s;
    let shared = 0;
    for (const x of a) if (b.has(x)) shared++;
    const overlap = shared / (a.size + b.size - shared || 1);
    const pct = Math.round(overlap * 100);
    if (overlap >= SIMILAR_ERROR) errors.push(`${sets[i].slug} + ${sets[j].slug}: ${pct}% of wording is shared. Rewrite one or merge them.`);
    else if (overlap >= SIMILAR_WARN) warnings.push(`${sets[i].slug} + ${sets[j].slug}: ${pct}% of wording is shared (limit ${SIMILAR_ERROR * 100}%).`);
  }
}

// Rule 3: one water-safety page per group of related topics, not one page per contaminant.
const conditionPages = published.filter((g) => g.entry.conditionPage).map((g) => g.slug);
if (conditionPages.length > 1) warnings.push(`${conditionPages.length} published water-safety pages (${conditionPages.join(", ")}). Prefer one page with a section per topic.`);

// Rule 4: kept current. Old pages and old spec checks get flagged for a re-check.
const DAY = 86_400_000;
const ageDays = (d: string | null | undefined) => (d ? Math.floor((Date.now() - Date.parse(d)) / DAY) : Infinity);
for (const g of published) {
  if (ageDays(g.entry.updated) > 120) warnings.push(`${g.slug}: last updated ${g.entry.updated ?? "never"}; re-check picks and facts (every 120 days).`);
  for (const p of g.entry.products.picks) {
    const prod = p.product ? productBySlug.get(p.product) : undefined;
    if (prod?.verifiedAt && ageDays(prod.verifiedAt) > 180) warnings.push(`${g.slug}: system "${p.product}" specs verified ${prod.verifiedAt}; re-verify (every 180 days).`);
  }
}

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(`\n${guides.length} guides checked: ${errors.length} errors, ${warnings.length} warnings (drafts only warn).`);
if (errors.length) process.exit(1);
