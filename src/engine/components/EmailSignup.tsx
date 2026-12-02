import { getSite, siteUrl } from "../site.ts";
import { card } from "../ui.ts";
import { EmailSignupForm } from "./EmailSignupForm.tsx";

/**
 * Email sign-up box. Shown only when an AWeber list is configured (NEXT_PUBLIC_AWEBER_LIST_NAME),
 * so the site never shows a form that goes nowhere. AWeber stores the address and sends the
 * confirmation email; we store nothing. `placement` tells AWeber (and analytics) which box was used.
 */
/** True when an AWeber list is set, so pages can skip the space around the box when it's off. */
export function emailSignupOn(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_AWEBER_LIST_NAME);
}

export function EmailSignup({ placement, className = "" }: { placement: string; className?: string }) {
  const listName = process.env.NEXT_PUBLIC_AWEBER_LIST_NAME || "";
  if (!listName) return null;
  const site = getSite();
  return (
    <section className={`${card} p-6 ${className}`} aria-labelledby={`signup-${placement}`}>
      <h2 id={`signup-${placement}`} className="mt-0 mb-1 font-body text-xl/7 font-bold">
        {site.newsletter.heading}
      </h2>
      <p className="mb-4 max-w-[65ch] text-[15px]/[23px] text-on-surface-variant">{site.newsletter.text}</p>
      <EmailSignupForm
        id={`email-${placement}`}
        placement={placement}
        listName={listName}
        formId={process.env.NEXT_PUBLIC_AWEBER_FORM_ID || ""}
        thanksUrl={`${siteUrl()}/subscribed/`}
      />
      <p className="mt-3 mb-0 text-[13px]/5 text-on-surface-variant">
        Your email address goes to AWeber, the service that sends our emails, and is used only for these emails.{" "}
        <a href="/privacy-policy/">Privacy policy</a>.
      </p>
    </section>
  );
}
