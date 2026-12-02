import { config, collection, fields } from "@keystatic/core";

/**
 * Keystatic editor config. Content for the active site lives in sites/<SITE_ID>/content.
 * Edit at /keystatic. In "github" mode every save is a commit to the repo, and the host rebuilds.
 */
const siteId = process.env.NEXT_PUBLIC_SITE_ID || "waterfilterzen";
const base = `sites/${siteId}/content`;
const storageKind = process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github" ? "github" : "local";
const repo = (process.env.NEXT_PUBLIC_KEYSTATIC_REPO || "JustClickzMedia/waterfilterzen") as `${string}/${string}`;

export default config({
  storage: storageKind === "github" ? { kind: "github", repo } : { kind: "local" },
  ui: { brand: { name: siteId } },
  collections: {
    guides: collection({
      label: "Guides",
      slugField: "keyword",
      path: `${base}/guides/*`,
      format: { contentField: "body" },
      entryLayout: "content",
      columns: ["keyword", "status"],
      schema: {
        keyword: fields.slug({
          name: {
            label: "Keyword (becomes the H1)",
            description: 'The exact search phrase, e.g. "Best Whole House Water Filter".',
            validation: { length: { min: 5 } },
          },
          slug: { label: "URL slug", description: "Matches the keyword, e.g. best-whole-house-water-filter" },
        }),
        status: fields.select({
          label: "Status",
          description: "Drafts are never shown on the live site. Publish only when the system list is verified and the text is 1,500+ words.",
          options: [
            { label: "Draft", value: "draft" },
            { label: "Published", value: "published" },
          ],
          defaultValue: "draft",
        }),
        pageType: fields.select({
          label: "Page type",
          options: [
            { label: "Price", value: "price" },
            { label: "Problem / condition", value: "problem" },
            { label: "Feature", value: "feature" },
            { label: "Brand comparison", value: "comparison" },
            { label: "Brand", value: "brand" },
            { label: "Hub", value: "hub" },
          ],
          defaultValue: "price",
        }),
        order: fields.integer({ label: "Display order", defaultValue: 100 }),
        conditionPage: fields.checkbox({
          label: "Water-safety page (adds the water-testing note box)",
          defaultValue: false,
        }),
        seoTitle: fields.text({ label: "Title tag (about 60 characters)", validation: { length: { max: 70 } } }),
        metaDescription: fields.text({
          label: "Meta description (120-160 characters)",
          multiline: true,
          validation: { length: { max: 170 } },
        }),
        updated: fields.date({ label: "Last updated", description: "Change only when the content actually changes." }),
        intro: fields.text({
          label: "Answer-first intro",
          description: "Use the exact keyword in this paragraph. Shown above the comparison table.",
          multiline: true,
        }),
        products: fields.object(
          {
            mode: fields.select({
              label: "How the product list fills",
              options: [
                { label: "Your picks only", value: "manual" },
                { label: "Current Amazon matches only (from the criteria below)", value: "criteria" },
                { label: "Your picks first, then Amazon matches to fill the list", value: "criteria_with_fallback" },
              ],
              defaultValue: "manual",
            }),
            picks: fields.array(
              fields.object({
                product: fields.relationship({ label: "System", collection: "products" }),
                label: fields.text({ label: "Label above the name", description: 'e.g. "Best overall · City water" or "Best budget · DIY-friendly"' }),
                bestFor: fields.text({ label: "Best for (short)" }),
                why: fields.text({ label: "Why it made the list (your words)", multiline: true }),
                pros: fields.array(fields.text({ label: "Pro" }), { label: "Pros (2-4, your words)", itemLabel: (x) => x.value || "Pro" }),
                cons: fields.array(fields.text({ label: "Con" }), { label: "Cons (2-4, your words)", itemLabel: (x) => x.value || "Con" }),
                skipIf: fields.text({ label: "Who should skip it", multiline: true }),
              }),
              { label: "Manual picks (5-10)", itemLabel: (p) => p.fields.product.value ?? "Pick a system" }
            ),
            criteria: fields.object(
              {
                keywords: fields.text({ label: "Search keywords", description: "What Amazon is searched for, e.g. whole house water filter" }),
                brand: fields.text({ label: "Brand (optional)", description: "Only this brand, exactly as Amazon spells it" }),
                minPrice: fields.integer({ label: "Min price (USD)" }),
                maxPrice: fields.integer({ label: "Max price (USD)" }),
                minRating: fields.number({ label: "Min Amazon rating filter (1-4)", step: 1, description: "Filters Amazon's results; ratings are never shown" }),
                count: fields.integer({ label: "How many to show (max 10)", defaultValue: 8 }),
              },
              { label: "Amazon criteria (used when the Creators API is connected; unavailable systems drop off on their own)" }
            ),
          },
          { label: "Product module" }
        ),
        faq: fields.array(
          fields.object({
            question: fields.text({ label: "Question" }),
            answer: fields.text({ label: "Answer", multiline: true }),
          }),
          { label: "FAQ (3-5)", itemLabel: (p) => p.fields.question.value || "Question" }
        ),
        installNote: fields.text({
          label: "DIY vs pro install note",
          description: "Shown in the amber install box. Which systems in this guide are DIY-friendly and which usually need a licensed plumber. Leave empty for no box.",
          multiline: true,
        }),
        verdict: fields.text({
          label: "Our bottom line",
          description: "2-3 sentences at the end of the guide. Leave empty for no box.",
          multiline: true,
        }),
        related: fields.array(fields.relationship({ label: "Guide", collection: "guides" }), {
          label: "Related guides (sideways links)",
          itemLabel: (p) => p.value ?? "Pick a guide",
        }),
        body: fields.markdoc({ label: "Guide text (how to choose, sections)" }),
      },
    }),
    products: collection({
      label: "Water systems",
      slugField: "name",
      path: `${base}/products/*`,
      format: "yaml",
      columns: ["name", "brand"],
      schema: {
        name: fields.slug({ name: { label: "System name" } }),
        brand: fields.text({ label: "Brand" }),
        model: fields.text({ label: "Model" }),
        asin: fields.text({
          label: "Amazon ASIN",
          description: "10 characters from the Amazon product URL. Leave empty if not sold on Amazon.",
          validation: { length: { max: 10 } },
        }),
        systemType: fields.select({
          label: "System type",
          options: [
            { label: "Whole-house filter", value: "whole-house-filter" },
            { label: "Water softener (salt-based)", value: "softener" },
            { label: "Salt-free conditioner", value: "salt-free-conditioner" },
            { label: "Whole-house filter + softener combo", value: "filter-softener-combo" },
            { label: "Whole-house reverse osmosis", value: "whole-house-ro" },
            { label: "Under-sink reverse osmosis", value: "under-sink-ro" },
            { label: "Other", value: "other" },
          ],
          defaultValue: "whole-house-filter",
        }),
        waterSource: fields.select({
          label: "Made for (as the manufacturer states)",
          options: [
            { label: "Not stated", value: "unknown" },
            { label: "City (municipal) water", value: "city" },
            { label: "Well water", value: "well" },
            { label: "City or well water", value: "both" },
          ],
          defaultValue: "unknown",
        }),
        stages: fields.integer({ label: "Filter stages", description: "Leave empty if not stated." }),
        flowRateGpm: fields.number({ label: "Flow rate (gallons per minute)", description: "As listed. Leave empty if not stated." }),
        filterLife: fields.text({ label: "Filter / media life (as listed)", description: 'e.g. "6 months or 100,000 gallons"' }),
        grainCapacity: fields.integer({ label: "Grain capacity (softeners only)" }),
        portSize: fields.text({ label: "Port / connection size", description: 'e.g. "1 inch"' }),
        certifications: fields.array(fields.text({ label: "Certification" }), {
          label: "Certifications (only if found in the certifier's own listing)",
          description: 'e.g. "NSF/ANSI 42 (IAPMO)". A "tested to" claim on the box is not a certification: leave it out.',
          itemLabel: (p) => p.value || "Certification",
        }),
        certificationSourceUrl: fields.url({ label: "Certifier listing (source)" }),
        reducesAsListed: fields.array(fields.text({ label: "Contaminant" }), {
          label: "Manufacturer says it reduces",
          description: "Shown as the manufacturer's claim. Copy only what the spec sheet states.",
          itemLabel: (p) => p.value || "Contaminant",
        }),
        installation: fields.select({
          label: "Installation",
          options: [
            { label: "Not stated", value: "unknown" },
            { label: "Manufacturer recommends a plumber", value: "plumber-recommended" },
            { label: "Manufacturer says DIY is possible", value: "diy" },
          ],
          defaultValue: "unknown",
        }),
        installNotes: fields.text({ label: "Installation notes (your words)", multiline: true }),
        listPriceBand: fields.select({
          label: "Regular list price band (when checked)",
          description: "From the regular list price on the listing, not a sale price. Never shown as a number on the site.",
          options: [
            { label: "Not checked", value: "unknown" },
            { label: "Under $500", value: "under-500" },
            { label: "$500 to $1,000", value: "500-1000" },
            { label: "$1,000 to $2,000", value: "1000-2000" },
            { label: "Over $2,000", value: "over-2000" },
          ],
          defaultValue: "unknown",
        }),
        listPriceCheckedOn: fields.date({ label: "List price band checked on" }),
        keyFeatures: fields.array(fields.text({ label: "Feature" }), {
          label: "Key features (your words, not manufacturer copy)",
          itemLabel: (p) => p.value || "Feature",
        }),
        specSourceUrl: fields.url({ label: "Manufacturer spec page (source)" }),
        verifiedAt: fields.date({ label: "Specs verified on" }),
        verifiedBy: fields.text({ label: "Verified by" }),
      },
    }),
    pages: collection({
      label: "Site pages",
      slugField: "title",
      path: `${base}/pages/*`,
      format: { contentField: "body" },
      entryLayout: "content",
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        metaDescription: fields.text({ label: "Meta description", multiline: true }),
        updated: fields.date({ label: "Last updated" }),
        body: fields.markdoc({ label: "Content" }),
      },
    }),
  },
});
