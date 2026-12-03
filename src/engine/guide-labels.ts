/** Small tag shown above a guide's title (guide cards, guide page header). */
import type { GuidePageType } from "./types.ts";

export const GUIDE_TAG: Record<GuidePageType, string> = {
  price: "Cost and budget",
  problem: "Water source",
  feature: "System type",
  comparison: "Comparison",
  brand: "Brand guide",
  hub: "Start here",
};
