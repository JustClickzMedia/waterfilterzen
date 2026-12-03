/**
 * Water system finder logic: turns a visitor's answers into a short list of checked systems, with the
 * reasons in plain words. Pure functions (no I/O), so the page renders on the server and tests can run it.
 *
 * Rules:
 * - Only systems picked in a published guide, with a "specs verified" date, are suggested.
 * - Every reason comes from the system record (certifier listing, flow, install) or from that guide's own
 *   "best for" text. Nothing is invented; a system with no certifier listing says so.
 * - Hard water has no filter answer: we say so and point to the filter-vs-softener explainer.
 */
import type { Guide, GuidePick, Product } from "./content.ts";

export const SOURCES = [
  { key: "city", label: "City (municipal) water" },
  { key: "well", label: "Private well" },
  { key: "not-sure", label: "Not sure" },
] as const;

export const CONCERNS = [
  { key: "chlorine", label: "Chlorine taste or smell" },
  { key: "pfas-lead", label: "PFAS or lead" },
  { key: "fluoride-nitrate", label: "Fluoride, nitrate or arsenic" },
  { key: "iron-sulfur", label: "Orange stains or rotten-egg smell" },
  { key: "bacteria", label: "Bacteria (a failed well test)" },
  { key: "hardness", label: "White scale (hard water)" },
] as const;

export const TESTED = [
  { key: "yes", label: "Yes, I have a report or lab test" },
  { key: "no", label: "Not yet" },
] as const;

export const SCOPES = [
  { key: "whole-house", label: "Every tap in the house" },
  { key: "drinking", label: "Drinking water at the kitchen sink" },
] as const;

export const INSTALLS = [
  { key: "diy", label: "I'll install it myself" },
  { key: "pro", label: "I'll hire a plumber" },
] as const;

export const HOME_SIZES = [
  { key: "small", label: "1 to 3 bathrooms" },
  { key: "large", label: "4 or more bathrooms" },
] as const;

export type SourceKey = (typeof SOURCES)[number]["key"];
export type ConcernKey = (typeof CONCERNS)[number]["key"];
export type TestedKey = (typeof TESTED)[number]["key"];
export type ScopeKey = (typeof SCOPES)[number]["key"];
export type InstallKey = (typeof INSTALLS)[number]["key"];
export type HomeSizeKey = (typeof HOME_SIZES)[number]["key"];

export interface FinderAnswers {
  source: SourceKey;
  concern: ConcernKey;
  tested: TestedKey;
  scope: ScopeKey;
  install: InstallKey;
  /** Optional; only used for whole-house systems. */
  homeSize: HomeSizeKey | null;
}

export interface FinderMatch {
  product: Product;
  score: number;
  reasons: string[];
  /** Things to check before buying (the guide's "who should skip it", flow, install, certification gaps). */
  checks: string[];
}

export interface FinderResult {
  matches: FinderMatch[];
  /** Published guides that fit the answers, best first. */
  guides: Guide[];
  /** Plain notes shown above the matches (test first, hard water, bacteria). */
  notes: string[];
}

/** Guides each concern points to, best fit first (used only when published). */
const CONCERN_GUIDES: Record<ConcernKey, string[]> = {
  chlorine: ["best-whole-house-water-filter", "best-under-sink-water-filter"],
  "pfas-lead": ["best-water-filter-for-pfas-and-lead", "best-under-sink-water-filter"],
  "fluoride-nitrate": ["best-reverse-osmosis-system", "best-under-sink-water-filter"],
  "iron-sulfur": ["best-water-filter-for-iron-and-sulfur", "best-water-filter-for-well-water"],
  bacteria: ["best-water-filter-for-well-water"],
  hardness: [],
};

/** Explainers worth reading for each concern (no product picks of their own). */
const CONCERN_EXPLAINERS: Partial<Record<ConcernKey, string[]>> = {
  hardness: ["water-filter-vs-water-softener", "whole-house-water-filter-cost"],
  chlorine: ["whole-house-water-filter-cost"],
};

/** Words a guide's pick must not contradict: these concerns need a matching claim on the record. */
const CLAIM_WORDS: Partial<Record<ConcernKey, RegExp>> = {
  "pfas-lead": /\b(lead|pfoa|pfos|pfas|pfna|pfhxs|pfhpa)\b/i,
  "fluoride-nitrate": /\b(fluoride|nitrate|arsenic)\b/i,
  bacteria: /NSF\/ANSI 55/i,
};

/** UV systems are certified under NSF/ANSI 55 and treat the whole house at the point of entry. */
const isUv = (p: Product) => p.certifications.some((c) => /NSF\/ANSI 55/i.test(c));

/** Point of entry (every tap) vs point of use (one tap), from the record's system type. */
function isWholeHouse(p: Product): boolean {
  if (isUv(p)) return true;
  return p.systemType !== "under-sink-ro" && p.systemType !== "other";
}

/** The record's own text about what it covers: certifications plus the maker's listed claims. */
const claimText = (p: Product) => [...p.certifications, ...p.reducesAsListed, ...p.keyFeatures].join(" ");

/** Listings that cover materials or structure, not a contaminant-reduction claim. */
const MATERIALS_ONLY = /NSF\/ANSI\/CAN 61|NSF\/ANSI\/CAN 372|CSA B483\.1|materials/i;

/** First certification line, trimmed to the standard and certifier, e.g. "NSF/ANSI 53 (WQA)". */
function certShort(c: string): string {
  return c.split(":")[0].trim();
}

export function findSystems(answers: FinderAnswers, guides: Guide[], limit = 3): FinderResult {
  const published = guides.filter((g) => g.status === "published");
  const bySlug = new Map(published.map((g) => [g.slug, g]));
  const notes: string[] = [];

  if (answers.tested === "no") {
    notes.push(
      answers.source === "well"
        ? "Get a certified lab test before you buy: iron, manganese, hydrogen sulfide, hardness, pH and bacteria. Every rating below is a number to compare with that test."
        : "Before you buy, read your utility's annual water quality report (or get a lab test). These matches assume your concern is confirmed."
    );
  }
  if (answers.concern === "hardness") {
    notes.push("A water filter does not remove hardness. White scale needs a water softener; our explainer covers salt-based vs salt-free and when you need both.");
  }
  if (answers.concern === "bacteria") {
    notes.push("A well that fails a bacteria test should also be inspected and shock-chlorinated. UV goes last, after any sediment, iron or hardness treatment.");
  }
  if (answers.concern === "fluoride-nitrate" && answers.scope === "whole-house") {
    notes.push("Fluoride, nitrate and arsenic are usually handled at the drinking tap with reverse osmosis; whole-house reverse osmosis is rarely needed. These matches are under-sink systems.");
  }
  if (answers.concern === "bacteria" && answers.scope === "drinking") {
    notes.push("Disinfection for a well is usually done for the whole house at the point of entry, so these matches are whole-house UV systems.");
  }
  if (answers.concern === "iron-sulfur" && answers.scope === "drinking") {
    notes.push("Iron and sulfur stain fixtures and laundry throughout the house, so they are treated where the water enters. These matches are whole-house systems.");
  }

  // Scope rules: bacteria, iron and sulfur are whole-house problems; fluoride/nitrate is handled at the sink.
  const scope: ScopeKey =
    answers.concern === "bacteria" || answers.concern === "iron-sulfur"
      ? "whole-house"
      : answers.concern === "fluoride-nitrate"
        ? "drinking"
        : answers.scope;

  const seen = new Set<string>();
  const matches: FinderMatch[] = [];
  const guideSlugs = CONCERN_GUIDES[answers.concern];

  guideSlugs.forEach((slug, guideRank) => {
    const g = bySlug.get(slug);
    if (!g) return;
    g.picks.forEach((pick: GuidePick, pickRank) => {
      const p = pick.product;
      if (!p || !p.verifiedAt || seen.has(p.slug)) return;
      if (isWholeHouse(p) !== (scope === "whole-house")) return;
      if (answers.concern === "bacteria" && !isUv(p)) return;
      const need = CLAIM_WORDS[answers.concern];
      if (need && !need.test(claimText(p))) return;
      // Water source: city-only systems are skipped for wells and well systems for city water,
      // except where the concern itself is a well problem.
      if (answers.source === "well" && p.waterSource === "city") return;
      if (answers.source === "city" && p.waterSource === "well" && answers.concern !== "iron-sulfur") return;

      seen.add(p.slug);
      const reasons: string[] = [];
      const checks: string[] = [];
      // Guide order and pick order carry the editor's ranking; earlier = better.
      let score = 20 - guideRank * 5 - pickRank;

      reasons.push(`Picked in our ${g.keyword} guide${pick.bestFor ? ` for: ${pick.bestFor.replace(/\.$/, "")}` : ""}.`);
      const reductionCerts = p.certifications.filter((c) => !MATERIALS_ONLY.test(c));
      if (reductionCerts.length > 0) {
        score += 3;
        const standards = [...new Set(reductionCerts.map(certShort))].slice(0, 3).join("; ");
        reasons.push(`Certified for contaminant reduction: ${standards}.`);
      } else if (p.certifications.length > 0) {
        checks.push("Its certifier listings cover materials, not contaminant reduction: its reduction figures are the maker's own.");
      } else {
        checks.push("No NSF, IAPMO or WQA listing found: its ratings are the maker's own claims.");
      }
      if (p.flowRateGpm && scope === "whole-house") reasons.push(`Rated ${p.flowRateGpm} GPM, per the maker.`);

      if (answers.install === "diy") {
        if (p.installation === "diy") {
          score += 2;
          reasons.push("The maker says DIY installation is possible.");
        } else if (p.installation === "plumber-recommended") {
          checks.push("The maker recommends a licensed plumber.");
        } else if (scope === "whole-house") {
          checks.push("Goes on the main water line: plan for a plumber if cutting the line is new to you.");
        }
      }

      if (scope === "whole-house" && answers.homeSize === "large" && p.flowRateGpm !== null && p.flowRateGpm < 9) {
        score -= 3;
        checks.push(`Rated ${p.flowRateGpm} GPM: check it against how much water your household runs at once.`);
      }
      if (pick.skipIf) checks.push(`Skip it if: ${pick.skipIf.replace(/\.$/, "")}.`);

      matches.push({ product: p, score, reasons, checks });
    });
  });

  matches.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));

  const relevant = [...guideSlugs, ...(CONCERN_EXPLAINERS[answers.concern] ?? [])]
    .map((s) => bySlug.get(s))
    .filter((g): g is Guide => Boolean(g));

  return { matches: matches.slice(0, limit), guides: [...new Set(relevant)], notes };
}
