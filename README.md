# Dropic Landing Page

A focused fashion landing page with a prominent logo, an interactive Discover preview, a brand download link, a support form and draft legal notices.

## Run locally

Install Node.js 18 or newer, then run from the repository root

```sh
npm start
```

Open http://localhost:3000. No additional packages are required.

## Customize

Edit `config.js` to set the direct App Store URL, legal company name, address, representative, contact email, registration details and hosting information. Until a direct URL is supplied, the button opens an App Store search for Dropic.

The legal notices in `app.js` are drafts. Complete and review them for the applicable jurisdictions and actual data processing before publication.

Page content is in `index.html`, styling in `style.css`, and preview items in `app.js`. Logos and images are in `assets/`. The supplied Dropic wordmark uses the original logo artwork. All other text uses Arial with a standard sans-serif fallback.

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
