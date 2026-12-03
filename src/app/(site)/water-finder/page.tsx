import Link from "next/link";
import type { Metadata } from "next";
import { absoluteUrl } from "@/engine/site.ts";
import { getGuides } from "@/engine/content.ts";
import { pickAllowed } from "@/engine/search-input.ts";
import {
  CONCERNS,
  HOME_SIZES,
  INSTALLS,
  SCOPES,
  SOURCES,
  TESTED,
  findSystems,
  type FinderAnswers,
} from "@/engine/water-finder.ts";
import { SYSTEM_TYPE_LABEL } from "@/engine/specs.ts";
import type { Product } from "@/engine/content.ts";
import { SearchStrip } from "@/engine/components/SearchForm.tsx";
import { PriceSlot } from "@/engine/components/RetailerButtons.tsx";
import { GuideCard } from "@/engine/components/Section.tsx";
import { EmailSignup, emailSignupOn } from "@/engine/components/EmailSignup.tsx";
import { PageEvent } from "@/engine/components/PageEvents.tsx";
import { band, btn, callout, card, cardGrid, chip, container, finePrint, label, notice } from "@/engine/ui.ts";

/*
 * Water system finder: six questions, answered with a plain GET form (works without JavaScript), and up
 * to three checked systems with the reasons in plain words. All logic is in src/engine/water-finder.ts.
 * Answers come back as URL values and only known values are accepted (pickAllowed).
 * The empty page is indexable; result pages are not (they'd be near-duplicates of each other).
 */

export const dynamic = "force-dynamic";

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const keysOf = <T extends { key: string }>(list: readonly T[]) => list.map((x) => x.key) as T["key"][];

function readAnswers(sp: Record<string, string | string[] | undefined>) {
  const source = pickAllowed(sp.source, keysOf(SOURCES), 1)[0];
  const concern = pickAllowed(sp.concern, keysOf(CONCERNS), 1)[0];
  const tested = pickAllowed(sp.tested, keysOf(TESTED), 1)[0];
  const scope = pickAllowed(sp.scope, keysOf(SCOPES), 1)[0];
  const install = pickAllowed(sp.install, keysOf(INSTALLS), 1)[0];
  const homeSize = pickAllowed(sp.size, keysOf(HOME_SIZES), 1)[0] ?? null;
  const touched = [sp.source, sp.concern, sp.tested, sp.scope, sp.install, sp.size].some((v) => v !== undefined);
  const complete = source && concern && tested && scope && install;
  const answers: FinderAnswers | null = complete ? { source, concern, tested, scope, install, homeSize } : null;
  return { answers, partial: { source, concern, tested, scope, install, homeSize }, touched };
}

export async function generateMetadata({ searchParams }: SP): Promise<Metadata> {
  const { touched } = readAnswers(await searchParams);
  return {
    title: "Water filter finder: six questions, three checked systems",
    description:
      "Answer six quick questions about your water source, your problem, your test and your install, and get up to three water systems we've checked, with the reasons.",
    alternates: { canonical: absoluteUrl("water-finder") },
    robots: touched ? { index: false, follow: true } : undefined,
  };
}

/** One question: a fieldset of pill-shaped radio buttons. */
function Question({
  name,
  legend,
  hint,
  options,
  selected,
  required = true,
}: {
  name: string;
  legend: string;
  hint?: string;
  options: readonly { key: string; label: string }[];
  selected: string | null | undefined;
  required?: boolean;
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 p-0 text-base/6 font-bold">{legend}</legend>
      {hint ? <p className="mt-0 mb-2 text-[13px]/5 text-on-surface-variant">{hint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.key} className={`${chip} min-h-10 cursor-pointer text-[13px]`}>
            {/* Visually hidden input; the whole pill is the tap target and shows the checked state. */}
            <input
              className="absolute size-px opacity-0"
              type="radio"
              name={name}
              value={o.key}
              defaultChecked={selected === o.key}
              required={required}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Card eyebrow: the record's system type, with plainer words for UV and sink filters ("other" in the CMS). */
function typeLabel(p: Product): string {
  if (p.certifications.some((c) => /NSF\/ANSI 55/i.test(c))) return "UV disinfection";
  if (p.systemType === "other") return "Under-sink filter";
  return SYSTEM_TYPE_LABEL[p.systemType];
}

export default async function WaterFinderPage({ searchParams }: SP) {
  const { answers, partial, touched } = readAnswers(await searchParams);
  const guides = await getGuides();
  const result = answers ? findSystems(answers, guides) : null;

  return (
    <>
      <SearchStrip />
      <section className={band} aria-labelledby="finder-heading">
        <div className={`${container} grid gap-6`}>
          <div>
            <h1 id="finder-heading" className="mb-2">
              Water filter finder
            </h1>
            <p className="m-0 max-w-[65ch] text-on-surface-variant">
              Six quick questions. We match your answers against the systems we&apos;ve checked by hand and the picks in
              our guides, and tell you why each one fits and what to check before you buy. Every question is required
              except question 6.
            </p>
          </div>

          <form action="/water-finder/#results" method="get" className={`${card} grid gap-6 p-6`} aria-label="Water filter finder questions">
            <Question name="source" legend="1. Where does your water come from?" options={SOURCES} selected={partial.source} />
            <Question name="concern" legend="2. What's the main problem?" hint="Pick the one that matters most. You can run the finder again for another." options={CONCERNS} selected={partial.concern} />
            <Question name="tested" legend="3. Has your water been tested?" hint="A utility water quality report counts." options={TESTED} selected={partial.tested} />
            <Question name="scope" legend="4. Where do you want filtered water?" options={SCOPES} selected={partial.scope} />
            <Question name="install" legend="5. Who will install it?" options={INSTALLS} selected={partial.install} />
            <Question name="size" legend="6. How big is your home? (optional)" hint="Only used for whole-house systems, to compare against their rated flow." options={HOME_SIZES} selected={partial.homeSize} required={false} />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={btn.primary}>
                Show my matches
              </button>
              {touched ? (
                <Link href="/water-finder/" className="inline-flex min-h-6 items-center text-sm font-bold">
                  Start over
                </Link>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      {touched && !answers ? (
        <div className={container}>
          <p className={notice} role="alert" id="results">
            Please answer questions 1 to 5, then press &quot;Show my matches&quot;.
          </p>
        </div>
      ) : null}

      {result && answers ? (
        <section className={`${band} bg-surface-low`} aria-labelledby="results-heading" id="results" tabIndex={-1}>
          <div className={container}>
            <PageEvent
              name="quiz_complete"
              params={{
                source: answers.source,
                concern: answers.concern,
                tested: answers.tested,
                scope: answers.scope,
                install: answers.install,
                home_size: answers.homeSize ?? "not-given",
                matches: result.matches.length,
              }}
              tags={{ water_finder: result.matches.length > 0 ? "matches" : "no_matches" }}
            />
            <h2 id="results-heading" className="mt-0">
              {result.matches.length > 0 ? "Your best matches" : "No checked system matches these answers yet"}
            </h2>
            {result.notes.map((n) => (
              <p key={n} className={`${callout} max-w-[75ch]`}>
                {n}
              </p>
            ))}
            {result.matches.length === 0 ? (
              <p className="max-w-[70ch]">
                {answers.concern === "hardness"
                  ? "Read the guide below, or "
                  : "We add systems only after checking them by hand, so try a different answer, read the guides below, or "}
                <Link href="/search/">search all systems</Link>.
              </p>
            ) : (
              <ol className={cardGrid}>
                {result.matches.map((m, i) => (
                  <li key={m.product.slug} className={`${card} flex h-full flex-col justify-between gap-4 p-6`}>
                    <div>
                      <p className={`${label} m-0 text-primary`}>
                        {i + 1}. {m.product.brand} · {typeLabel(m.product)}
                      </p>
                      <h3 className="mt-1 mb-2">{m.product.name}</h3>
                      {m.reasons.length > 0 ? (
                        <>
                          <p className="mb-1 text-sm font-bold">Why it matches</p>
                          <ul className="mb-3 list-disc pl-5 text-[15px]/[22px]">
                            {m.reasons.map((r) => (
                              <li key={r}>{r}</li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                      {m.checks.length > 0 ? (
                        <>
                          <p className="mb-1 text-sm font-bold">Check before you buy</p>
                          <ul className="mb-0 list-disc pl-5 text-[15px]/[22px] text-on-surface-variant">
                            {m.checks.map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </div>
                    <PriceSlot asin={m.product.asin} name={m.product.name} small align="start" placement="water-finder" position={i + 1} />
                  </li>
                ))}
              </ol>
            )}
            <p className={finePrint}>
              Specs come from each manufacturer&apos;s own page or manual, and certifications from the certifier&apos;s own
              listing, on the date we checked them. Prices and availability are shown on the retailer&apos;s page and are
              subject to change. Only a water test can tell you what is in your water.
            </p>

            {result.guides.length > 0 ? (
              <>
                <h2 className="text-[26px]/8 lg:text-[26px]/8">Guides for your answers</h2>
                <div className={cardGrid}>
                  {result.guides.map((g) => (
                    <GuideCard key={g.slug} href={`/${g.slug}/`} title={g.keyword} text={g.metaDescription} />
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      {emailSignupOn() ? (
        <div className={`${container} py-12`}>
          <EmailSignup placement="water-finder" />
        </div>
      ) : null}
    </>
  );
}
