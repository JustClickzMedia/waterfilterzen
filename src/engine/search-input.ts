/**
 * What a visitor may type into search, enforced on the server (the browser's maxLength is only a convenience).
 *
 * Allowed:  letters and numbers in any language, spaces, and  - ' " $ , . & / + ( ) % #
 * Removed:  every other character (replaced with a space), invisible/control characters, extra spaces
 * Rejected: links (http:, www., ://), email addresses (@), markup or code characters (< > { } ` \ ;),
 *           anything longer than MAX_RAW_LENGTH before cleaning, or nothing left after cleaning
 * Capped:   MAX_QUERY_LENGTH characters after cleaning (cut at a word boundary)
 *
 * The cleaned query is only ever (1) rendered as text by React, which escapes it, and
 * (2) put into a retailer search URL with encodeURIComponent. It is never stored, logged by the app,
 * put in the page <title>, or used in a database query.
 */

export const MAX_QUERY_LENGTH = 80;
export const MAX_RAW_LENGTH = 300;

export type QueryResult =
  | { status: "ok"; query: string }
  | { status: "empty"; query: "" }
  | { status: "rejected"; query: ""; reason: string };

const REJECT = /(https?:|ftp:|www\.|:\/\/|@|[<>{}`\\;]|javascript:|data:)/i;
const INVISIBLE = /[\p{Cc}\p{Cf}\u2028\u2029]/gu;
const NOT_ALLOWED = /[^\p{L}\p{M}\p{N} \-'"$,.&/+()%#]/gu;
const HAS_WORD = /[\p{L}\p{N}]/u;

export function sanitizeQuery(raw: unknown): QueryResult {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return { status: "empty", query: "" };
  if (value.length > MAX_RAW_LENGTH) {
    return { status: "rejected", query: "", reason: `Searches can be up to ${MAX_QUERY_LENGTH} characters.` };
  }
  let q = value.normalize("NFKC").replace(INVISIBLE, " ");
  if (REJECT.test(q)) {
    return {
      status: "rejected",
      query: "",
      reason: "Links, email addresses and code can't be searched. Try a system, brand or water problem.",
    };
  }
  q = q.replace(NOT_ALLOWED, " ").replace(/\s+/g, " ").trim();
  if (q.length > MAX_QUERY_LENGTH) {
    const cut = q.slice(0, MAX_QUERY_LENGTH);
    const lastSpace = cut.lastIndexOf(" ");
    q = (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim();
  }
  if (!q || !HAS_WORD.test(q)) return { status: "empty", query: "" };
  return { status: "ok", query: q };
}

/** Only known filter values pass; anything else in the URL is ignored. */
export function pickAllowed<T extends string>(raw: unknown, allowed: readonly T[], max = allowed.length): T[] {
  const list = (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]).filter((v): v is string => typeof v === "string");
  const out: T[] = [];
  for (const v of list) {
    const k = v.trim().toLowerCase() as T;
    if (allowed.includes(k) && !out.includes(k)) out.push(k);
    if (out.length >= max) break;
  }
  return out;
}
