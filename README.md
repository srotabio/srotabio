# SrotaBio website

Static website served with GitHub Pages. No build command is required.

## Preview locally

From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>.

## Structure

- `index.html` — homepage
- `blog.html` — blog index
- `blog/from-pcos-to-pmos.html` — first article
- `blog.css` — blog layout and Nunito Sans typography
- `assets/blog/` — article images
- Other root HTML files — additional website pages
- `community/register.html` — community registration page
- `styles.css`, `home.css` — website styles
- `script.js` — form validation and submission
- `site-config.js` — signup configuration
- `assets/` — images, icons, fonts and font licenses
- `CNAME` — custom domain configuration
- `.nojekyll` — static-file serving configuration

## Signup configuration

GitHub Pages cannot store form submissions. Set `waitlistEndpoint` in
`site-config.js` to an authorized HTTPS receiver. Local and production forms submit to their configured receivers. The Contact
form uses the Google Forms action and field IDs in `site-config.js`.

## Deployment

The default branch is `master`. Check **Settings → Pages** for the configured
publishing source before changing deployment settings. Website publication
requires the responsible owner's explicit authorization.

## Repository scope

Keep this public repository limited to website code, required assets,
licenses and public technical documentation. Internal brand guidance,
operating context, personal preferences, private source locators and local
workspace paths belong outside this repository.

## Contact-action measurement

The existing Meta Pixel records `PageView`. The shared script also emits the
standard `Contact` event when a visitor initiates an enquiry. Its
`contact_action` parameter distinguishes:

| Value | Trigger |
| --- | --- |
| `booking_click` | Activating a configured calendar link, including the homepage and Contact page buttons |
| `email_click` | Activating a business-enquiry email link marked with `data-contact-email` |
| `form_request_sent` | A validated Contact form request resolves without a network error |

Calendar clicks do not establish completed bookings. Google Forms returns an
opaque response, so `form_request_sent` does not verify acceptance or storage by
the destination. No `Schedule` or `Lead` event is emitted for these actions.
Privacy-request email links are excluded from enquiry tracking.

Only the fixed action value is added to each event. No form values, email
addresses, phone numbers, link destinations or button text are included in the
custom parameters. The Pixel's existing default context still applies.
Tracking uses the existing Pixel function and neither initializes another Pixel
nor enables advanced matching. Missing or throwing analytics does not prevent
navigation or form submission.

Before using `Contact` for ad optimization, verify allowed events and data-source
restrictions in Events Manager. After deployment, use Test Events to verify one
`Contact` per action, check for duplicate event rules in Tag Manager or Meta's
Event Setup Tool, and retain separate reporting for actual bookings. These changes
do not introduce a consent mechanism or alter the existing Pixel loading policy.

Run the isolated contact-tracking checks without sending analytics or forms:

```sh
node --test tests/contact-tracking.test.cjs
```
