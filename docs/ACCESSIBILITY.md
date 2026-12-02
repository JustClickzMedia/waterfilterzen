# Accessibility Standard (all Elliottz LLC sites and apps)

Every website, web app, mobile app (iOS, Android, cross-platform) and customer email we ship (Riydez, Kelviz, Elliottz Motors and anything new) must meet this standard. Copy this file to `docs/ACCESSIBILITY.md` in each repo. It works like `docs/SECURITY-ARCHITECTURE.md` (in Kelviz, `docs/05-SECURITY-NOTES.md`): a living log with standing rules, a checklist for every change, and an **Open items** list for anything not yet fixed.

> Not legal advice. This is an engineering standard built from current law and case trends. Have counsel review the accessibility statement before launch.

Last reviewed: 2026-11-23 (ported from Kelviz `docs/ACCESSIBILITY.md`; sections 1–8 are the shared standard, sections 9–10 are specific to this repo)

## 1. The target: WCAG 2.2 Level AA

**We build to WCAG 2.2 Level AA**, for mobile apps as well as websites (section 3 maps it to iOS and Android). That one target covers every rule we can be measured against:

| Rule | What it requires | Applies to us? |
|---|---|---|
| ADA Title III (U.S. businesses open to the public) | No written technical standard, but courts and settlements use **WCAG 2.1 AA** as the yardstick | Yes, every public-facing site |
| ADA Title II rule (DOJ, 2024) | WCAG 2.1 AA for state and local government websites **and mobile apps**; deadlines moved to April 2027 / April 2028 | Not directly, but it is the benchmark plaintiffs point to |
| California Unruh Act, New York and Florida laws | Turn an ADA violation into money damages (Unruh: **at least $4,000 per violation**, plus fees) | Yes, whenever a California, New York or Florida resident can use the site |
| European Accessibility Act (since June 28, 2025) | EN 301 549 (WCAG 2.1 AA, plus extra requirements for native apps) for e-commerce and similar consumer services sold in the EU, websites and apps alike | Only if we sell to EU consumers and are not a microenterprise (fewer than 10 staff and under EUR 2M) |
| Section 508 | WCAG 2.0 AA for U.S. federal agencies and their contractors | Only if we ever sell to the federal government |

WCAG 2.2 AA includes everything in 2.1 AA (and 2.0 AA), so meeting 2.2 AA satisfies all of the above.

**Why this matters now:** website accessibility suits in U.S. federal court rose 27% in 2025 to 3,117, the highest in three years, and many more are filed in state courts. California, New York, Florida and Illinois account for most of them. Small businesses get demand letters too.

## 2. Standing rules (check every new page, component and email against these)

### Structure and meaning
- [ ] Every page has a unique, descriptive `<title>` and `<html lang="en">` (or the right language).
- [ ] One `<h1>` per page; headings go in order (`h2` under `h1`, no skipped levels for styling).
- [ ] Use landmarks: `<header>`, `<nav>`, `<main>`, `<footer>`. Add a **Skip to main content** link as the first focusable item.
- [ ] Use real elements: `<button>` for actions, `<a href>` for navigation, `<table>` with `<th>` for data. Never a clickable `<div>` or `<span>`.
- [ ] Lists are `<ul>`/`<ol>`; data tables have header cells and a caption or nearby heading.
- [ ] ARIA only when no native element does the job. Wrong ARIA is worse than none.

### Images, icons and media
- [ ] Every meaningful image has `alt` text that says what it shows or does; decorative images use `alt=""`.
- [ ] Icon-only buttons and links have an accessible name (`aria-label` or visually hidden text), for example the sign-out icon, the notifications bell, the menu toggle.
- [ ] Logos: `alt` is the company name. A logo that links home: "Kelviz home".
- [ ] QR codes always come with the same link as text next to them.
- [ ] Charts and diagrams have a text summary or data table nearby.
- [ ] Videos have accurate captions (not just auto-captions); audio-only content has a transcript. Nothing autoplays with sound.

### Color and contrast
- [ ] Body text contrast at least **4.5:1**; large text (24px, or 19px bold) at least **3:1**.
- [ ] Buttons, form-field borders, focus rings and icons that carry meaning: at least **3:1** against what's next to them.
- [ ] Never use color alone to show status or errors (add text or an icon: "Overdue", not just a red dot).
- [ ] Check every theme we ship (light and dark).

### Keyboard and focus
- [ ] Everything works with a keyboard alone: Tab, Shift+Tab, Enter, Space, Escape, and arrow keys in menus.
- [ ] Focus is always visible (never `outline: none` without a clear replacement) and is not hidden behind sticky headers, cookie banners or chat bubbles. *(WCAG 2.2: 2.4.11)*
- [ ] Focus order follows the visual order. No keyboard traps.
- [ ] Dialogs and menus: focus moves into them on open, stays inside while open, and returns to the trigger on close; Escape closes them.
- [ ] Nothing requires dragging; give a click or tap alternative. *(2.2: 2.5.7)*
- [ ] Click and tap targets at least **24 x 24 px**, or spaced so they don't overlap. *(2.2: 2.5.8)*

### Forms, errors and sign-in
- [ ] Every field has a visible `<label>` tied to it. Placeholder text is never the only label.
- [ ] Required fields are marked in text, not just with color or an asterisk alone.
- [ ] Use correct `autocomplete` values (`email`, `name`, `tel`, `street-address`, `one-time-code`, `current-password`, `new-password`).
- [ ] Errors are shown in text next to the field, say how to fix it, and are announced to screen readers (`aria-describedby` + `aria-live` or focus on an error summary).
- [ ] Don't make people re-type information they already gave in the same flow; prefill it or let them pick it. *(2.2: 3.3.7)*
- [ ] **Sign-in can't depend on a memory or puzzle test.** Allow password managers and pasting into password and code fields; no CAPTCHA without an accessible alternative. Two-factor codes: allow paste and `autocomplete="one-time-code"`. *(2.2: 3.3.8)*
- [ ] Before a legal, financial or data-changing submission (signing an agreement, paying, deleting), the user can review and correct it, or undo it.

### Time limits, motion and changes
- [ ] Any time limit (session timeout, idle sign-out) warns the user before it ends and lets them extend it with one simple action. Kelviz's 25-minute idle sign-out with a 2-minute warning and **Stay signed in** (`components/scaffold/idle-session-guard.tsx`) meets this.
- [ ] Moving, blinking or auto-updating content (carousels, tickers) can be paused, and auto-advances only if it can be stopped.
- [ ] Nothing flashes more than 3 times per second.
- [ ] Respect `prefers-reduced-motion`.
- [ ] Status messages ("Saved", "3 results", "Payment failed") are announced without moving focus (`role="status"` / `aria-live="polite"`).

### Layout, zoom and mobile
- [ ] Never disable zoom (no `maximum-scale=1` or `user-scalable=no`).
- [ ] Usable at **200% zoom** and reflows to a **320px-wide** screen without sideways scrolling (except real data tables and maps).
- [ ] Text spacing can be increased (line height 1.5, letter spacing 0.12em) without clipping.
- [ ] Works in portrait and landscape.

### Help and consistency
- [ ] Help (contact link, email, chat) sits in the same place on every page. *(2.2: 3.2.6)*
- [ ] Navigation and repeated components appear in the same order and with the same names across pages.
- [ ] Link text makes sense on its own: "View reconciliation report", not "click here".

### Documents, emails and third parties
- [ ] PDFs we generate (agreements, notices, invoices) are tagged, have a title and reading order, or have an accessible HTML version.
- [ ] HTML emails: real text (not text in images), `alt` on images, a heading structure, sufficient contrast, a `lang` attribute, and a plain-text part.
- [ ] Third-party pieces we embed (Stripe Elements, maps, schedulers, chat) count as ours. Prefer vendors that publish a WCAG 2.1+ AA conformance report (VPAT/ACR) and keep it on file below.

## 3. Mobile apps (iOS, Android, React Native, Flutter)

Apps follow every rule in section 2 that applies to a screen (contrast, labels, errors, time limits, help, sign-in), plus these. A web view inside an app is held to the web rules.

### Screen readers (VoiceOver, TalkBack)
- [ ] Every control and meaningful image has a label, role and state: iOS `accessibilityLabel` / `accessibilityTraits` / `accessibilityValue`; Android `contentDescription` and the right widget role; React Native `accessibilityLabel` / `accessibilityRole` / `accessibilityState`; Flutter `Semantics`. Decorative images are hidden from the screen reader.
- [ ] Reading and swipe order matches the visual order; related items (a card's title, price and button) are grouped so they're read as one.
- [ ] Custom components (sliders, toggles, tabs, bottom sheets) announce what they are and their current value.
- [ ] Screen changes, errors and toasts are announced (iOS `UIAccessibility.post`, Android `announceForAccessibility` / live regions, RN `AccessibilityInfo.announceForAccessibility`).
- [ ] Modals and bottom sheets trap screen-reader focus while open and return it on close.

### Text size and display settings
- [ ] Supports the system text size (iOS Dynamic Type, Android font scale) up to at least **200%** without cut-off, overlapping or truncated text; layouts scroll instead.
- [ ] Respects Bold Text, Increase Contrast, Reduce Motion, Reduce Transparency and dark mode; contrast rules apply in every mode.
- [ ] Works in portrait and landscape unless an orientation is essential.

### Touch and input
- [ ] Touch targets at least **44 x 44 pt** on iOS and **48 x 48 dp** on Android (larger than the web minimum), with space between them.
- [ ] No action needs a complex gesture alone (multi-finger swipes, shake, long-press, drag); give a visible button for the same thing.
- [ ] Works with an external keyboard, iOS Switch Control / Full Keyboard Access and Android Switch Access: everything reachable, focus visible.
- [ ] Haptics or sound are never the only feedback; pair them with on-screen text.
- [ ] Sign-in supports password managers, paste, passkeys and biometrics as options; code fields use iOS `textContentType = .oneTimeCode` / Android `autofillHints` so codes autofill.

### Media and notifications
- [ ] Videos have captions; nothing plays sound automatically.
- [ ] Push notifications make sense when read aloud on their own (no emoji-only or image-only messages).

### Testing apps
- [ ] Automated: iOS `XCUIApplication().performAccessibilityAudit()` in UI tests (Xcode 15+); Android Espresso `AccessibilityChecks.enable()` and Google's Accessibility Scanner; React Native / Flutter: their accessibility lint rules and the platform audits above.
- [ ] Manual, every release: complete the main flows with VoiceOver (iPhone) and TalkBack (Android), at the largest text size, and with an external keyboard.
- [ ] App store listings: describe the accessibility features honestly; never claim full compliance.

## 4. Never do this

- **No accessibility overlays or "one-click compliance" widgets** (accessiBe, UserWay, EqualWeb and similar). They don't fix the code, they often interfere with screen readers, sites using them keep getting sued, and the FTC fined accessiBe $1 million in 2025 for claiming its widget made sites compliant.
- No claim of "fully ADA compliant" or "WCAG certified" in marketing. Say what we target and how to reach us.
- No text baked into images, no color-only meaning, no disabled zoom, no placeholder-only labels, no autoplaying audio, no CAPTCHA without an alternative.

## 5. How we check (every repo)

**Every pull request that touches UI**
- [ ] Run the checklist in section 2 for the changed screens.
- [ ] Automated scan in CI: **axe-core** on key pages and components (Angular: `@axe-core/playwright` or `vitest-axe` in component tests; Next.js: `eslint-plugin-jsx-a11y` plus axe in Playwright). The build fails on serious or critical violations.
- [ ] Keyboard pass of the changed flow: complete it without a mouse.

Automated tools catch only about a third of problems, so manual checks are required.

**Before each release / monthly**
- [ ] Screen reader pass of the main flows (VoiceOver on Mac and iPhone; NVDA on Windows if possible): sign-up, sign-in, CSV import, reconciliation review, tickets, reimbursements, reports and billing.
- [ ] Zoom to 200% and a 320px-wide window; check nothing is cut off or overlapping.
- [ ] Contrast check of any new colors.

**Once a year, and before a major launch**
- [ ] A human audit by an accessibility specialist against WCAG 2.2 AA, with the report kept on file. Fix serious findings within 30 days and log the rest as open items.

## 6. Accessibility statement (required on every site and app)

Publish at `/accessibility` and link it in the footer of every page, next to Privacy and Terms. Mobile apps link to the same page from Settings / About and from the app store listing. Template:

> **Accessibility at [Product]**
> [Product] is committed to making our website and mobile apps usable by everyone, including people with disabilities. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2, Level AA.
> **What we do:** we build with accessibility in mind, test with automated tools, keyboard-only use and screen readers, and review our site regularly.
> **Known limitations:** [list any known issues and the date we expect to fix them, or "None known as of [date]."]
> **Need help or found a problem?** Email [accessibility@domain] or call [phone]. Tell us the page and what happened. We reply within 2 business days and will provide the information or service another way while we fix it.
> Last reviewed: [date].

Every report through that channel is logged under **Open items** below, answered within 2 business days, and fixed or given a workaround as quickly as possible. Keep the emails; a prompt, documented response is our best defense.

## 7. Rolling this out to existing sites and apps

1. Add this file to the repo as `docs/ACCESSIBILITY.md` and reference it in the repo's `CLAUDE.md` (or contributor guide). *(Kelviz: done 2026-11-12.)*
2. Run an automated scan (axe or Lighthouse) on every public page and the main signed-in flows, and the platform audits on every app screen; log every finding under Open items.
3. Fix in this order: anything that blocks a task (can't sign up, sign in, import, reconcile, or pay with a keyboard or screen reader), then forms and errors, then contrast and alt text, then everything else.
4. Publish the accessibility statement and the contact channel.
5. Add the CI scan so new problems can't ship.
6. Book the human audit before a public launch or ad campaign.

## 8. Vendor conformance reports on file

| Vendor | Used for | Conformance report (VPAT/ACR) | Checked |
|---|---|---|---|
| Stripe | Checkout and Billing portal (hosted pages) | | |
| Supabase | Auth emails (default templates; none customized in this repo yet) | | |
| AWeber | Marketing emails | | |
| (add others) | | | |

## 9. Open items

| Item | Found | Fix |
| --- | --- | --- |
| No automated axe scan in CI yet | 2026-11-23 build | _Fix:_ add `@axe-core/playwright` against `/`, one guide, `/search/?q=test` and a legal page; fail on serious/critical |
| Screen reader pass not done | 2026-11-23 | _Fix:_ VoiceOver pass of home → search → guide → Amazon button before launch |
| Keystatic editor UI is a vendor component | 2026-11-23 | _Fix:_ editor is owner-only; note on file, re-check if a VA will use it |

## 10. In place (affiliate-engine, 2026-11-23)

- `<html lang="en">`, one `<h1>` per page, landmarks (`header`, `nav`, `main`, `footer`), **Skip to main content** link.
- Search works without JavaScript (plain GET form) and has a visible-to-screen-readers label.
- Comparison table: `<caption>`, `<th scope>`, scrollable region with a label and `tabIndex=0` for keyboard scrolling.
- Retailer buttons announce the chair name and "opens in a new tab".
- Primary `#134231` on white is about 11:1; secondary text `#414944` is about 9:1 on the light backgrounds; focus ring is a 2px primary outline with offset (Stitch design, 2026-11-23).
- Popular-search chips are real links; feature filters are real checkboxes inside labels (selected state shown by colour **and** a border); retailer filter uses `aria-current`.
- Search rejection message uses `role="alert"`; rate-limit page is plain HTML with a link back to the guides.
- Consent banner is not a modal; Accept and Decline are equal; page gets bottom padding and `scroll-padding-bottom` while it's open (2.4.11).
- `prefers-reduced-motion` respected; zoom not disabled.
- **Reflow (1.4.10), fixed 2026-11-24:** pages were laying out at 666-682px on phones (hidden text in the comparison table escaped its scroll box; hero search couldn't shrink) and guides had no side padding. Now measured with headless Chrome: no page wider than the screen at 320, 375, 414, 768 or 1280px. Below 700px the comparison table becomes one card per chair (labels via `data-label`, the real table headers stay for screen readers).
- **Phone navigation:** a `<details>` Menu (keyboard and tap, no JavaScript, 44px links). Header Search and Menu keep their text names for screen readers when shown icon-only on small phones.
- **Guide sidebar (1100px+):** "On this page" is a `<nav>` with a heading; links are real anchors; sidebar is hidden below 1100px because the same content is in the page.
- **Target size (2.5.8):** chair-name links in the table are at least 24px tall.
- Accessibility statement at `/accessibility/`, linked in every footer.
