/**
 * Small helpers shared by the eBay and Walmart API clients: a call spacer with a daily budget,
 * safe URL checks, price formatting and a tolerant JSON path reader. Server-only.
 */

/** One call at a time, at least `minIntervalMs` apart, and at most `dailyBudget` calls per UTC day. */
export class CallGate {
  private queue: Promise<unknown> = Promise.resolve();
  private lastCallAt = 0;
  private budget = { day: "", used: 0 };

  private readonly name: string;
  private readonly minIntervalMs: number;
  private readonly dailyBudget: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(
    name: string,
    minIntervalMs: number,
    dailyBudget: number,
    now: () => number = Date.now,
    sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
  ) {
    this.name = name;
    this.minIntervalMs = minIntervalMs;
    this.dailyBudget = dailyBudget;
    this.now = now;
    this.sleep = sleep;
  }

  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(async () => {
      this.spend();
      const wait = this.lastCallAt + this.minIntervalMs - this.now();
      if (wait > 0) await this.sleep(wait);
      this.lastCallAt = this.now();
      return task();
    });
    this.queue = next.catch(() => undefined);
    return next;
  }

  usedToday(): number {
    return this.budget.day === utcDay(this.now()) ? this.budget.used : 0;
  }

  private spend() {
    const day = utcDay(this.now());
    if (this.budget.day !== day) this.budget = { day, used: 0 };
    if (this.budget.used >= this.dailyBudget) {
      throw new Error(`Daily ${this.name} budget of ${this.dailyBudget} calls used; resuming after midnight UTC.`);
    }
    this.budget.used++;
  }
}

/** Returns the URL only if it is https and its host is one of `hosts` (or a subdomain of one). */
export function httpsUrlOn(u: unknown, hosts: string[]): string | null {
  if (typeof u !== "string" || !u) return null;
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return null;
    const ok = hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
    return ok ? url.toString() : null;
  } catch {
    return null;
  }
}

/** 1234.5 → "$1,234.50". Anything that isn't a sensible positive amount → null. */
export function usd(value: unknown): { display: string; value: number } | null {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0 || n > 1_000_000) return null;
  return { display: n.toLocaleString("en-US", { style: "currency", currency: "USD" }), value: n };
}

/** Reads a nested value without throwing: get(obj, ["a", "b"]). */
export function get<T = unknown>(obj: unknown, path: (string | number)[]): T | undefined {
  let cur: unknown = obj;
  for (const k of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string | number, unknown>)[k];
  }
  return cur as T | undefined;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Server log only; never shown to visitors and never includes credentials or tokens. */
export function logFailure(api: string, op: string, err: unknown) {
  console.error(`[${api}] ${op} failed: ${err instanceof Error ? err.message : String(err)}`);
}
