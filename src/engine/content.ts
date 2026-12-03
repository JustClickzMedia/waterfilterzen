import "server-only";
import { createReader } from "@keystatic/core/reader";
import Markdoc, { type Node } from "@markdoc/markdoc";
import keystaticConfig from "../../keystatic.config.ts";
import type { GuidePageType } from "./types.ts";

const reader = createReader(process.cwd(), keystaticConfig);

export function showDrafts(): boolean {
  return process.env.SHOW_DRAFTS === "true";
}

/** One verified water treatment system. Fields left empty mean "not stated by the manufacturer". */
export interface Product {
  slug: string;
  name: string;
  brand: string;
  model: string;
  asin: string;
  systemType: SystemType;
  waterSource: "city" | "well" | "both" | "unknown";
  stages: number | null;
  flowRateGpm: number | null;
  /** Filter or media life exactly as listed, e.g. "6 months or 100,000 gallons". */
  filterLife: string;
  /** Softeners only: grain capacity as listed. */
  grainCapacity: number | null;
  portSize: string;
  /** Certifications found in the certifier's own listing, e.g. "NSF/ANSI 42 (IAPMO)". */
  certifications: string[];
  certificationSourceUrl: string | null;
  /** What the manufacturer says it reduces (shown as the manufacturer's claim, never ours). */
  reducesAsListed: string[];
  installation: "plumber-recommended" | "diy" | "unknown";
  installNotes: string;
  listPriceBand: "unknown" | "under-500" | "500-1000" | "1000-2000" | "over-2000";
  listPriceCheckedOn: string | null;
  keyFeatures: string[];
  specSourceUrl: string | null;
  verifiedAt: string | null;
}

export type SystemType =
  | "whole-house-filter"
  | "softener"
  | "salt-free-conditioner"
  | "filter-softener-combo"
  | "whole-house-ro"
  | "under-sink-ro"
  | "other";

export interface GuidePick {
  product: Product | null;
  productSlug: string | null;
  /** Short label above the name, e.g. "Best overall · City water". */
  label: string;
  bestFor: string;
  why: string;
  /** Pros and cons in Kenneth's words (never copied from the manufacturer). */
  pros: string[];
  cons: string[];
  skipIf: string;
}

export interface Guide {
  slug: string;
  keyword: string;
  status: "draft" | "published";
  pageType: GuidePageType;
  order: number;
  conditionPage: boolean;
  seoTitle: string;
  metaDescription: string;
  updated: string | null;
  intro: string;
  mode: "manual" | "criteria" | "criteria_with_fallback";
  picks: GuidePick[];
  criteria: { keywords: string; brand: string; minPrice: number | null; maxPrice: number | null; minRating: number | null; count: number | null };
  faq: { question: string; answer: string }[];
  /** "DIY vs pro install" note shown in the amber box (empty = no box). */
  installNote: string;
  /** "Our bottom line" summary at the end (empty = no box). */
  verdict: string;
  related: string[];
}

export async function getProducts(): Promise<Product[]> {
  const all = await reader.collections.products.all();
  return all.map(({ slug, entry }) => ({
    slug,
    name: entry.name,
    brand: entry.brand,
    model: entry.model,
    asin: entry.asin.trim().toUpperCase(),
    systemType: entry.systemType,
    waterSource: entry.waterSource,
    stages: entry.stages ?? null,
    flowRateGpm: entry.flowRateGpm ?? null,
    filterLife: entry.filterLife,
    grainCapacity: entry.grainCapacity ?? null,
    portSize: entry.portSize,
    certifications: entry.certifications.filter(Boolean),
    certificationSourceUrl: entry.certificationSourceUrl ?? null,
    reducesAsListed: entry.reducesAsListed.filter(Boolean),
    installation: entry.installation,
    installNotes: entry.installNotes,
    listPriceBand: entry.listPriceBand,
    listPriceCheckedOn: entry.listPriceCheckedOn ?? null,
    keyFeatures: [...entry.keyFeatures],
    specSourceUrl: entry.specSourceUrl ?? null,
    verifiedAt: entry.verifiedAt ?? null,
  }));
}

/** All guides visible in this build (published only, unless SHOW_DRAFTS=true for a preview). */
export async function getGuides(): Promise<Guide[]> {
  const [all, products] = await Promise.all([reader.collections.guides.all(), getProducts()]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return all
    .map(({ slug, entry }): Guide => ({
      slug,
      keyword: entry.keyword,
      status: entry.status,
      pageType: entry.pageType,
      order: entry.order ?? 100,
      conditionPage: entry.conditionPage,
      seoTitle: entry.seoTitle || entry.keyword,
      metaDescription: entry.metaDescription,
      updated: entry.updated ?? null,
      intro: entry.intro,
      mode: entry.products.mode,
      picks: entry.products.picks.map((p) => ({
        productSlug: p.product,
        product: p.product ? bySlug.get(p.product) ?? null : null,
        label: p.label ?? "",
        bestFor: p.bestFor,
        why: p.why,
        pros: (p.pros ?? []).filter(Boolean),
        cons: (p.cons ?? []).filter(Boolean),
        skipIf: p.skipIf,
      })),
      criteria: {
        keywords: entry.products.criteria.keywords,
        brand: entry.products.criteria.brand ?? "",
        minPrice: entry.products.criteria.minPrice ?? null,
        maxPrice: entry.products.criteria.maxPrice ?? null,
        minRating: entry.products.criteria.minRating ?? null,
        count: entry.products.criteria.count ?? null,
      },
      faq: entry.faq.map((f) => ({ question: f.question, answer: f.answer })),
      installNote: entry.installNote ?? "",
      verdict: entry.verdict ?? "",
      related: entry.related.filter((r): r is string => Boolean(r)),
    }))
    .filter((g) => g.status === "published" || showDrafts())
    .sort((a, b) => a.order - b.order || a.keyword.localeCompare(b.keyword));
}

export async function getGuide(slug: string): Promise<Guide | null> {
  return (await getGuides()).find((g) => g.slug === slug) ?? null;
}

export async function getGuideBody(slug: string): Promise<Node | null> {
  const entry = await reader.collections.guides.read(slug);
  if (!entry) return null;
  const { node } = await entry.body();
  return node;
}

/** Plain text of a guide body, used for search and word counts. */
export async function getGuidePlainText(slug: string): Promise<string> {
  const node = await getGuideBody(slug);
  return node ? nodeText(node) : "";
}

function nodeText(node: Node): string {
  let out = "";
  for (const n of node.walk()) {
    if (n.type === "text" && typeof n.attributes.content === "string") out += n.attributes.content + " ";
  }
  return out;
}

export interface SitePage {
  slug: string;
  title: string;
  metaDescription: string;
  updated: string | null;
}

export async function getPages(): Promise<SitePage[]> {
  const all = await reader.collections.pages.all();
  return all.map(({ slug, entry }) => ({
    slug,
    title: entry.title,
    metaDescription: entry.metaDescription,
    updated: entry.updated ?? null,
  }));
}

export async function getPageBody(slug: string): Promise<Node | null> {
  const entry = await reader.collections.pages.read(slug);
  if (!entry) return null;
  const { node } = await entry.body();
  return node;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export { Markdoc };
