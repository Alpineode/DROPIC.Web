# Dropic Landing Page

A minimal fashion landing page with a prominent logo, buy and sell sections, a download link, a support form and draft legal notices.

## Run locally

Install Node.js 24, then run from the repository root

```sh
npm ci
npm test
npm start
```

Open http://localhost:3000. Use npm run build for the hosted site. The local support server is only for development, never expose it to the internet.

## Customize

Edit `config.js` to set the direct App Store URL, legal company name, address, representative, contact email, registration details and hosting information. Until a direct URL is supplied, the button opens an App Store search for Dropic.

The legal notices in `pages.mjs` are drafts. Complete and review them for the applicable jurisdictions and actual data processing before publication.

Page content is in `index.html`, styling in `style.css`, and form and legal interactions in `pages.mjs`. Logos and images are in `assets/`. The supplied Dropic wordmark uses the original logo artwork. All other text uses Arial with a standard sans-serif fallback.

## Support form

The included Node server saves submissions as JSON lines in `.dropic-data/messages.jsonl`. It does not send email automatically. Set `DROPIC_DATA_DIR` to choose a different storage location. Define a suitable retention period for messages.

The form requires the Node server. Static-only hosting needs a separate form endpoint. Set `PORT` and `HOST` for hosted environments. The server defaults to local access. Configure hosting and data handling for the intended deployment.

## Images

The Dropic logo and icon and Alpineode icon come from the supplied brand files. Fashion photographs are illustrative Unsplash images. Review usage rights, depicted people and visible brands for the intended campaign before launch.

Image IDs from images.unsplash.com

- hero: photo-1529139574466-a303027c1d8b
- editorial: photo-1515886657613-9f3515b0c78f
- street: photo-1539109136881-3be0616acf4b
- clothes: photo-1525507119028-ed4c629a60a3
- jewelry: photo-1535632066927-ab7c9ab60908
- shirt: photo-1523398002811-999ca8dec234

Unsplash license: https://unsplash.com/license

## Deploy on Vercel

The included vercel.json builds the static website into dist. Import the repository with the project root set to the repository root and the framework preset set to Other. Redeploy after changing settings.

The /api/contact function sends support messages through Resend. Set RESEND_API_KEY, CONTACT_FROM (a sender on your verified domain), and CONTACT_TO (your support inbox) in the Vercel project environment variables, then redeploy. Without these settings the form returns an error. Keep the API key in Vercel environment variables only. The local Node server still stores messages locally.

If the site still returns 500, check the deployment URL and the deployment's Function Logs in Vercel. The error reference alone does not identify the failing code.

## Admin dashboard

`/admin` shows reports and shops waiting for review. Access is checked in the database by `dropic_is_admin()`, not only in the page. First install `services/api/ops/admin_access.sql` from Alpineode/DROPIC. Run `supabase/admin_setup.sql` and then `supabase/shop_review.sql` in the Supabase SQL Editor. Both can be run again after changes.

Reported chat messages have their own section. The list shows no message text. Opening a report shows the reported message with up to 5 messages before and after it and is logged. The functions (`dropic_admin_chat_reports`, `dropic_admin_open_chat_report`, `dropic_admin_moderate`, `dropic_admin_moderation_log`) come from the migration `20270101000000_order_chat.sql` in the app repository. Run it before `supabase/admin_setup.sql`.

Approving a shop makes it public in the app. Returning a shop needs a message, which the seller reads in the app before submitting again.


## Release configuration

Admin access now requires a verified authenticator factor on a dedicated account and its Auth UUID in dropic_private.admins. No email authorises access. Follow the DROPIC launch runbook before switching the console. Sign out any old admin sessions. The dashboard uses the first verified TOTP factor and keeps the session in memory.

An account without an authenticator sets one up at its first login on `/admin`: the page shows a QR code, and the first code from the app confirms it. Whoever logs in first with the password sets up the authenticator, so do this right after adding an account to `dropic_private.admins`. If the account is not in that table, the page denies access and removes the new authenticator again. For a lost phone the project owner removes the factor of that account as database owner, and the next login shows a new QR code. While an authenticator is set up, Supabase only allows password changes after entering a code, so the password reset in the app does not work for admin accounts.

Test the login, report workflow, idle timeout and revocation in staging.

Before publishing, replace the draft text in pages.mjs with approved copy, including operator, retention and transfer details, and check every contact. Keep the Supabase origin in vercel.json aligned with config.js when changing projects. Confirm the deployed /privacy, /terms, /community-guidelines, /support, /imprint and /delete-account URLs without login. Confirm Turnstile, rate limiting and mail delivery separately.
