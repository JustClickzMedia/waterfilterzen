"use client";

import { track } from "../tracking/events.ts";
import { btn } from "../ui.ts";

/** Input + button row; stacks on small phones so the button never squeezes the email box. */
const row = "flex flex-col gap-2 sm:flex-row sm:items-center";
const input =
  "min-h-11 w-full min-w-0 flex-1 rounded-md border border-outline-variant bg-surface-lowest px-3 py-2 text-[15px]/[23px] text-on-surface placeholder:text-on-surface-variant focus-visible:border-primary";

/**
 * AWeber's standard sign-up form: a plain HTML POST to AWeber (works without JavaScript).
 * AWeber shows its own error page for a bad address and sends a confirmation email if the list uses
 * confirmed opt-in. On submit we count a "generate_lead" event (only if analytics was accepted).
 * The email box is masked in Clarity recordings.
 */
export function EmailSignupForm({
  id,
  placement,
  listName,
  formId,
  thanksUrl,
}: {
  id: string;
  placement: string;
  listName: string;
  formId: string;
  thanksUrl: string;
}) {
  return (
    <form
      method="post"
      action="https://www.aweber.com/scripts/addlead.pl"
      acceptCharset="UTF-8"
      onSubmit={() => track("generate_lead", { placement })}
    >
      <input type="hidden" name="listname" value={listName} />
      <input type="hidden" name="meta_web_form_id" value={formId} />
      <input type="hidden" name="meta_split_id" value="" />
      <input type="hidden" name="redirect" value={thanksUrl} />
      <input type="hidden" name="meta_redirect_onlist" value={thanksUrl} />
      <input type="hidden" name="meta_adtracking" value={placement} />
      <input type="hidden" name="meta_message" value="1" />
      <input type="hidden" name="meta_required" value="email" />
      <input type="hidden" name="meta_tooltip" value="" />
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        Email address
      </label>
      <div className={row}>
        <input
          id={id}
          className={input}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          data-clarity-mask="true"
        />
        <button type="submit" className={btn.primary}>
          Sign up
        </button>
      </div>
    </form>
  );
}
