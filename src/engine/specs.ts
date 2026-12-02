/**
 * Plain-English labels for water system specs, shared by product cards, guide tables and search.
 * Works only from what the product record states: anything the manufacturer doesn't state shows as
 * "Not stated". We never guess a spec.
 */
import type { Product, SystemType } from "./content.ts";

export const SYSTEM_TYPE_LABEL: Record<SystemType, string> = {
  "whole-house-filter": "Whole-house filter",
  softener: "Water softener",
  "salt-free-conditioner": "Salt-free conditioner",
  "filter-softener-combo": "Filter + softener combo",
  "whole-house-ro": "Whole-house reverse osmosis",
  "under-sink-ro": "Under-sink reverse osmosis",
  other: "Water system",
};

export const WATER_SOURCE_LABEL: Record<Product["waterSource"], string> = {
  city: "City water",
  well: "Well water",
  both: "City or well water",
  unknown: "Not stated",
};

export const INSTALL_LABEL: Record<Product["installation"], string> = {
  "plumber-recommended": "Manufacturer recommends a plumber",
  diy: "Manufacturer says DIY is possible",
  unknown: "Not stated",
};

/** Short spec chips, e.g. ["3 stages", "15 GPM"]. Only stated values. */
export function specBits(p: Product): string[] {
  return [
    p.stages ? `${p.stages} ${p.stages === 1 ? "stage" : "stages"}` : null,
    p.flowRateGpm ? `${p.flowRateGpm} GPM` : null,
    p.grainCapacity ? `${p.grainCapacity.toLocaleString("en-US")} grain` : null,
    p.portSize ? `${p.portSize} ports` : null,
  ].filter((x): x is string => Boolean(x));
}

/** One plain line for cards and tables, e.g. "Whole-house filter · Well water · 3 stages · 15 GPM". */
export function specLine(p: Product): string {
  const source = p.waterSource !== "unknown" ? WATER_SOURCE_LABEL[p.waterSource] : null;
  return [SYSTEM_TYPE_LABEL[p.systemType], source, ...specBits(p)].filter(Boolean).join(" · ");
}

/** Certifications line, or a plain note when none were found in a certifier listing. */
export function certLine(p: Product): string {
  return p.certifications.length ? p.certifications.join(", ") : "None found in certifier listings";
}
