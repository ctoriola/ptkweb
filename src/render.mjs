// raw content in, finished pages out. Shared by the build, the CMS publish check and the live preview.
import { setContent, site, posts } from './content.mjs';
import { buildPages, feed } from './pages.mjs';
import { layout } from './layout.mjs';

export function renderSite(raw, { css = 'assets/css/site.min.css', js = 'assets/js/site.min.js', date = new Date() } = {}) {
  setContent(raw, { date });
  const pages = buildPages().map((p) => ({ slug: p.slug, noindex: p.noindex, html: layout(p).replace('{{css}}', css).replace('{{js}}', js) }));
  return { pages, url: site.url, feed: posts.length ? feed() : '' };
}
