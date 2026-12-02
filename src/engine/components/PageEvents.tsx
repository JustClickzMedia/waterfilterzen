"use client";

import { useEffect } from "react";
import { type EventParams, tagPage, track } from "../tracking/events.ts";

/**
 * Drop-in reporters for server-rendered pages. They render nothing and send nothing until the visitor
 * accepts analytics (tracking/events.ts holds events until then).
 */

/** Labels the page in Clarity so heatmaps and recordings can be filtered, e.g. { page_type: "problem" }. */
export function PageTags({ tags }: { tags: Record<string, string> }) {
  const key = JSON.stringify(tags);
  useEffect(() => {
    Object.entries(JSON.parse(key) as Record<string, string>).forEach(([k, v]) => tagPage(k, v));
  }, [key]);
  return null;
}

/** Sends one event when the page loads (e.g. search results, an email sign-up). */
export function PageEvent({ name, params, tags }: { name: string; params: EventParams; tags?: Record<string, string> }) {
  const key = JSON.stringify({ name, params, tags });
  useEffect(() => {
    const e = JSON.parse(key) as { name: string; params: EventParams; tags?: Record<string, string> };
    Object.entries(e.tags ?? {}).forEach(([k, v]) => tagPage(k, v));
    track(e.name, e.params);
  }, [key]);
  return null;
}
