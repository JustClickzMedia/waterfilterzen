"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Shows its children (a bar fixed to the bottom of the screen) only after the element with id `afterId`
 * has scrolled up out of view, so the bar never repeats what is already on screen. Without JavaScript it
 * stays hidden. While shown, adds "pickbar-open" to <html> so the page keeps room for it (globals.css).
 */
export function StickyReveal({ afterId, children }: { afterId: string; children: ReactNode }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const target = document.getElementById(afterId);
    if (!target) return;
    const io = new IntersectionObserver(([entry]) => {
      // Shown once the target is entirely above the viewport (scrolled past), hidden again when scrolled back.
      setShow(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    io.observe(target);
    return () => io.disconnect();
  }, [afterId]);

  useEffect(() => {
    document.documentElement.classList.toggle("pickbar-open", show);
    return () => document.documentElement.classList.remove("pickbar-open");
  }, [show]);

  return <div hidden={!show}>{children}</div>;
}
