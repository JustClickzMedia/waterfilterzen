/**
 * One place to send site events (browser only) to the analytics tools the visitor accepted:
 * Google Analytics 4 (event + parameters) and Microsoft Clarity (event name, page tags for heatmap filters).
 *
 * Nothing is sent before consent. Events raised before ConsentManager has loaded the tools (for example
 * a search page reporting its results on first load) wait in a short queue; "Accept" sends them,
 * "Decline" throws them away. Parameters must never hold personal data.
 */

export type EventParams = Record<string, string | number | boolean>;

interface TrackState {
  ready: boolean;
  queue: (() => void)[];
}

declare global {
  interface Window {
    __mczTrack?: TrackState;
  }
}

const MAX_QUEUE = 20;

function state(): TrackState {
  if (!window.__mczTrack) window.__mczTrack = { ready: false, queue: [] };
  return window.__mczTrack;
}

function run(job: () => void) {
  if (typeof window === "undefined") return;
  const s = state();
  if (s.ready) job();
  else if (s.queue.length < MAX_QUEUE) s.queue.push(job);
}

/** Send one event, e.g. track("affiliate_click", { placement: "comparison-table", position: 1 }). */
export function track(name: string, params: EventParams = {}) {
  run(() => {
    window.gtag?.("event", name, params);
    window.clarity?.("event", name);
  });
}

/** Label the current page in Clarity so heatmaps and recordings can be filtered (e.g. page_type = "problem"). */
export function tagPage(key: string, value: string) {
  run(() => window.clarity?.("set", key, value));
}

/** Called by ConsentManager once the accepted tools are loaded: send anything waiting. */
export function trackingReady() {
  const s = state();
  s.ready = true;
  const waiting = s.queue.splice(0);
  waiting.forEach((job) => job());
}

/** Called on "Decline" (or on pages where tracking never runs): stop sending and drop the queue. */
export function trackingOff() {
  const s = state();
  s.ready = false;
  s.queue = [];
}
