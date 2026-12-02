import Link from "next/link";
import type { Metadata } from "next";
import { SearchStrip } from "@/engine/components/SearchForm.tsx";
import { container, cx, reading } from "@/engine/ui.ts";

// Where AWeber sends people after the email sign-up form. Not a search landing page, so never indexed.
export const metadata: Metadata = { title: "Thanks for signing up", robots: { index: false, follow: true } };

export default function SubscribedPage() {
  return (
    <>
      <SearchStrip />
      <div className={`${container} pt-6 pb-16`}>
        <div className={cx(reading, "prose")}>
          <h1>Thanks for signing up</h1>
          <p>
            If we asked you to confirm your address, look for an email from us and click the link in it. If it isn&apos;t
            there in a few minutes, check your spam or promotions folder.
          </p>
          <p>
            While you wait, browse{" "}
            <Link href="/guides/">all buying guides</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
