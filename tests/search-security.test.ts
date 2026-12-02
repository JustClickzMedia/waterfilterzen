import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_QUERY_LENGTH, pickAllowed, sanitizeQuery } from "../src/engine/search-input.ts";
import { _resetRateLimits, clientKey, rateLimit } from "../src/engine/rate-limit.ts";

const ok = (raw: unknown) => {
  const r = sanitizeQuery(raw);
  assert.equal(r.status, "ok", `expected ok for ${JSON.stringify(raw)}`);
  return r.query;
};
const rejected = (raw: unknown) => assert.equal(sanitizeQuery(raw).status, "rejected", `expected rejected for ${JSON.stringify(raw)}`);
const empty = (raw: unknown) => assert.equal(sanitizeQuery(raw).status, "empty", `expected empty for ${JSON.stringify(raw)}`);

test("normal shopping searches pass through", () => {
  assert.equal(ok("zero gravity under $1,000"), "zero gravity under $1,000");
  assert.equal(ok("Real Relax Favor-03"), "Real Relax Favor-03");
  assert.equal(ok("SL-track & heat"), "SL-track & heat");
  assert.equal(ok("6'2\" tall"), "6'2\" tall");
  assert.equal(ok("silla de masaje"), "silla de masaje");
  assert.equal(ok("  lots   of   spaces  "), "lots of spaces");
});

test("markup, scripts and code are rejected", () => {
  rejected("<script>alert(1)</script>");
  rejected('"><img src=x onerror=alert(1)>');
  rejected("javascript:alert(1)");
  rejected("{{constructor.constructor('x')()}}");
  rejected("chair; DROP TABLE users");
  rejected("C:\\windows\\system32");
  rejected("`whoami`");
});

test("links and email addresses are rejected", () => {
  rejected("https://evil.example");
  rejected("www.spam-site.biz cheap chairs");
  rejected("data:text/html;base64,AAAA");
  rejected("contact me at spam@example.com");
});

test("invisible and control characters are removed", () => {
  assert.equal(ok("zero\u200Bgravity"), "zero gravity");
  assert.equal(ok("heat\u202Eed"), "heat ed");
  assert.equal(ok("line\nbreak\ttab"), "line break tab");
  assert.equal(ok("\uFF33\uFF2C track"), "SL track"); // full-width letters normalized
});

test("disallowed punctuation becomes spaces; nothing-left is empty", () => {
  assert.equal(ok("heat!!! zero*gravity?"), "heat zero gravity");
  empty("!!!***");
  empty("   ");
  empty("");
  empty(undefined);
  empty(42);
  empty({ q: "x" });
});

test("length is capped", () => {
  const long = "zero gravity ".repeat(10);
  const q = ok(long);
  assert.ok(q.length <= MAX_QUERY_LENGTH);
  rejected("a".repeat(301));
});

test("only the first value of a repeated parameter is used", () => {
  assert.equal(ok(["heat", "<script>"]), "heat");
});

test("filters accept only known values", () => {
  const keys = ["heat", "zero-gravity", "sl-track"] as const;
  assert.deepEqual(pickAllowed(["heat", "HEAT", "evil", "sl-track"], keys), ["heat", "sl-track"]);
  assert.deepEqual(pickAllowed("<x>", keys), []);
  assert.deepEqual(pickAllowed(undefined, keys), []);
  assert.deepEqual(pickAllowed(["walmart", "amazon"], ["amazon"] as const, 1), ["amazon"]);
});

test("rate limit blocks after the limit and resets after the window", () => {
  _resetRateLimits();
  const t0 = 1_000_000;
  for (let i = 0; i < 30; i++) assert.equal(rateLimit("ip", 30, 60_000, t0).allowed, true);
  const blocked = rateLimit("ip", 30, 60_000, t0 + 1);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0 && blocked.retryAfterSec <= 60);
  assert.equal(rateLimit("other-ip", 30, 60_000, t0 + 1).allowed, true);
  assert.equal(rateLimit("ip", 30, 60_000, t0 + 60_001).allowed, true);
});

test("client key uses the first forwarded IP and ignores junk", () => {
  assert.equal(clientKey(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" })), "203.0.113.9");
  assert.equal(clientKey(new Headers({ "x-forwarded-for": "<script>" })), "unknown");
  assert.equal(clientKey(new Headers()), "unknown");
});
