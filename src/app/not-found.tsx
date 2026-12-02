import Link from "next/link";
import { DisclosureBar, SiteFooter, SiteHeader } from "@/engine/components/SiteChrome.tsx";
import { SearchStrip } from "@/engine/components/SearchForm.tsx";
import { container } from "@/engine/ui.ts";

export default function NotFound() {
  return (
    <>
      <DisclosureBar />
      <SiteHeader />
      <SearchStrip />
      <main id="main" className={`${container} pt-6 pb-16`}>
        <h1>Page not found</h1>
        <p>That page doesn&apos;t exist, or it isn&apos;t published yet.</p>
        <p>
          <Link href="/">Go to the homepage</Link> or <Link href="/guides/">browse all guides</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
