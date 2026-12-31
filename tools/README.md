# The PrimeTEK site and its CMS

Words, photos and documents are edited at `/admin`. Layout, styling and behaviour are edited here.

```sh
cd tools
npm install          # first time only
npm run dev          # site + CMS on http://localhost:8080, with a practice copy of the content
npm run build        # builds everything into dist/
npm test             # the CMS server: sign-in, drafts, publishing, permissions
npm run test:admin   # the admin in a real browser (build first; needs Chromium)
npm run brand        # redraws the capability statement PDF and the social-share image (needs Chromium)
```

| Folder | What it holds |
| --- | --- |
| `content/` | Everything editable, one JSON file per page, service, sector, article, photo or document |
| `src/` | Templates (`pages.mjs`, `layout.mjs`), styling (`site.css`), behaviour (`site.js`) |
| `cms/schema.mjs` | Which fields exist and their limits. The admin's forms are drawn from this |
| `cms/validate.mjs` | The checks used by the admin, the server and the build |
| `cms/server/`, `api/cms.mjs` | The CMS server, one Vercel function |
| `admin/` | The admin's screens |
| `tests/` | Tests, with a stand-in for GitHub backed by a real git repository |

## How the CMS works

- **Publish** makes one commit to `content/` on `main`. Vercel then rebuilds the site. If the CMS or
  GitHub is down, the public site keeps working.
- **Drafts, unpublished photos and accounts** are on the `cms-private` branch, encrypted with
  `CMS_SECRET`. Don't merge, edit or delete that branch.
- A change goes live only if the whole site still passes the checks and builds with it.
- Text is stored as plain text and escaped when printed. Articles are stored as a document tree, not HTML.
- Articles with a future date are released by a daily job (`crons` in `vercel.json`).

## Settings in Vercel (Production)

| Name | Value |
| --- | --- |
| `CMS_GITHUB_TOKEN` | Fine-grained GitHub token for this repository only, with Contents: read and write |
| `CMS_SECRET` | At least 32 random characters. Changing or losing it makes drafts and accounts unreadable |
| `CMS_SETUP_KEY` | At least 16 characters. Creates the first owner, once. A new value allows it once more, for an owner who is locked out |
| `CMS_REPO`, `CMS_BRANCH` | Optional. Default `ctoriola/ptkweb` and `main` |

If the repository moves to another account or name, set `CMS_REPO`.

## Adding a field

Add it to `cms/schema.mjs`, add a value to the matching files in `content/`, and print it in
`src/pages.mjs`. The form, the checks and the preview follow. Values are already escaped in templates.

## Brochure and photos from the command line

- `python3 -I tools/brochure.py "PTK Company Profile.pdf"` copies only the public pages of the full
  profile. That profile also holds certificates, contract letters and other private papers: never
  upload it, and check the page ranges in `KEEP` whenever it changes.
- `python3 tools/images.py` rebuilds the original photos from `brand/photos/` (needs Pillow). Photos
  added in the CMS are left alone.
- The capability statement is drawn from `content/` by `npm run brand`. It doesn't change by itself
  when services are edited in the CMS: run it again, or upload a new PDF under Documents.

## Making the contact form send by itself

By default the form opens the visitor's email app with the message filled in, and shows a copy of it.
To have it send directly, set `formEndpoint` in `src/config.mjs` to a URL that accepts a JSON POST
(an n8n, Make or Zapier webhook, Formspree, or your own script), and add that address to
`connect-src` in `.htaccess`, `_headers` and `vercel.json`. The endpoint must allow requests from the
site's domain (CORS). Fields: `name, organisation, email, phone, service, sector, timing, message,
subject, exposureCheck`.

## Hosting

The site and CMS run on Vercel. `dist/` also works as plain files on any other host, without the CMS.
Headers and redirects are in `vercel.json`, `.htaccess` (Apache) and `_headers` / `_redirects`
(Netlify, Cloudflare Pages): keep them in step.

## The mouse ring and the eagle's eye and blink

`src/site.js` draws the ring from the logo and makes the eagle's P follow the mouse. Only people using a mouse get those two. Phones, reduced motion and high contrast keep the normal cursor. The eagle blinks when it is first seen and on the first scroll, then focuses every few seconds. That is for everyone except people who asked for less motion, and the Pause button on the home page stops it. If the eagle picture ever changes, run `python3 tools/eye.py` to redraw the eye, and check the `.eye` and `.lid` positions in `src/site.css`.
