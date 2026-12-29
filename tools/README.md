# Building the site

The pages in the repository root are generated. Edit `src/`, then rebuild:

```sh
cd tools
npm install      # first time only
npm run build    # pages, CSS, JS, sitemap
npm run brand    # the same, plus the PDF and the social-share image (needs Chromium)
```

| To change… | Edit |
| --- | --- |
| Services, sectors, exposure-check questions, phone, email | `src/data.mjs` |
| Page layouts and page-specific wording | `src/pages.mjs` |
| Header, menu, footer, `<head>` | `src/layout.mjs` |
| Look and feel | `src/site.css` |
| Behaviour | `src/site.js` |
| Photos | `brand/photos/` and the `PHOTOS` list in `tools/images.py` |
| Company brochure | `tools/brochure.py` (see below) |

**Brochure:** `python3 -I tools/brochure.py "PTK Company Profile.pdf"` copies only the public pages of
the full profile and shrinks them for download, then run `npm run build`. The full profile also holds
certificates, contract letters and other private papers: never upload it, and check the page ranges in
`KEEP` whenever it changes.

**Adding a service:** add an entry to `services` in `src/data.mjs`. Its page, the menus, the
footer, the contact form, the sitemap and the PDF all follow.

**Photos:** put the original in `brand/photos/`, add a line to `PHOTOS`, run
`python3 tools/images.py` (needs Pillow), then use its name in `src/data.mjs`. Every photo gets the
same black-and-white treatment, so pictures from different sources sit together.

## Making the contact form send by itself

By default the form opens the visitor's email app with the message filled in, and shows a copy of it.
To have it send directly, set `formEndpoint` in `src/data.mjs` to a URL that accepts a JSON POST
(an n8n, Make or Zapier webhook, Formspree, or your own script), and add that address to
`connect-src` in `.htaccess`, `_headers` and `vercel.json`. The endpoint must allow requests from the
site's domain (CORS). Fields: `name, organisation, email, phone, service, sector, timing, message,
subject, exposureCheck`.

## Hosting

Plain static files, no server code. Security headers and redirects are in `.htaccess` (Apache),
`_headers` / `_redirects` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel): keep the three in
step. `src/`, `tools/` and `brand/` do not need to be uploaded.
