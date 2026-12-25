# Intro calendar opens

Count one activation of an introductory call link as an attempted calendar open.
The entire site-supplied [data layer message](https://developers.google.com/tag-platform/tag-manager/datalayer) is
`{event: 'open_intro_calendar'}`. It carries no visitor, form, health, URL or appointment data.
Meta Contact with `booking_click` remains separate.

The link opens /book in a new tab. Its automatic refresh to Google Calendar emits
nothing. A direct visit to /book also counts zero. If refresh is disabled, a manual
fallback click pushes the same message locally. That redirect page has no GTM
container, so don't expect delivery from the fallback.

The source page cannot tell whether Calendar loaded, a visitor abandoned the
flow or an appointment was confirmed. Completed attribution would require a
verified confirmation from the scheduler and a permitted way to associate it
with the originating visit. This flow supplies neither. Never infer completion
from an open, redirect, elapsed time or return to the site.

## Verify in GTM Preview

1. In GTM-58PBRJK6 select Preview and connect Tag Assistant to a test copy
   of the branch. Use synthetic data. On page load and menu expansion expect
   zero open events.
2. Try the mobile menu on each page, both homepage buttons, the Programs
   call link and the Contact call link (including its arrow). Check that
   /book opens in a new tab and forwards to Calendar. Stop before scheduling.
3. On the original tab select open_intro_calendar in the timeline. Inspect
   the individual push in Data Layer, separate from merged state and GTM
   metadata. Expect exactly one per activation, including a second deliberate
   click. A generic Link Click may also appear. Never count both.
4. Repeat with keyboard Enter. Check that right-click, email links and form
   interactions produce no open. Verify Meta Contact once per normal click
   when enabled. Inspect Tags Fired and Tags Not Fired on the custom event.
   A visible event alone proves neither GA4 delivery nor Ads attribution.

## Separate configuration and release checks

- **GTM** — Review existing tags, consent settings and click triggers first.
  If approved, use one Custom Event trigger matching open_intro_calendar
  exactly. Reuse the existing Google tag and destination. Avoid a second
  trigger on generic clicks or /book page views.
- **GA4** — If permitted, connect one GA4 Event tag with the same name
  and no custom parameters. Keep it an ordinary engagement event. Before
  publishing, check Preview, network payloads and GA4 DebugView for one
  event per allowed click. Test denied consent too. Audit automatic page
  locations, titles, referrers, query strings, enhanced measurement and
  inherited fields for sensitive context. Keep forwarding disabled unless
  collection is permitted and unsafe fields are excluded.
- **Google Ads** — [Google's healthcare restriction](https://support.google.com/google-ads/answer/17199940)
  prohibits appointment booking links and goals for healthcare campaigns.
  Leave this event out of Ads. Verify no Ads conversion tag fires, no GA4
  import maps it to a conversion and no account, campaign or custom goal
  uses it for bidding. Do not use Book Appointment or relabel the action
  to bypass policy. Any future Ads measurement requires separate eligibility,
  privacy and consent review.

## Browser regression test

From the repository root with Node 22 and Playwright available, run
`node --test tests/calendar.test.cjs`. For a clean checkout install with
`npm install --no-save --package-lock=false playwright` and
`npx playwright install chromium`. The test intercepts network requests
and checks the local pages and redirect without sending live events.
