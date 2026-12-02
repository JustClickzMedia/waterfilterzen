import "@fontsource-variable/crimson-pro";
import "@fontsource/pt-sans/400.css";
import "@fontsource/pt-sans/700.css";
import "@fontsource/pt-mono/400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import "@/engine/env.ts";
import { getSite, siteUrl } from "@/engine/site.ts";

const site = getSite();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: "en_US" },
  twitter: { card: "summary" },
  robots: process.env.SHOW_DRAFTS === "true" ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: site.theme.accent };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--primary": site.theme.accent,
    "--primary-hover": site.theme.accentDark,
    "--secondary-container": site.theme.accentSoft,
  } as CSSProperties;
  return (
    <html lang="en" style={style}>
      <body>{children}</body>
    </html>
  );
}
