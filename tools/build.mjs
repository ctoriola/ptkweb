// Builds the site: src/ -> *.html, assets/css/site.min.css, assets/js/site.min.js,
// sitemap.xml. With --brand it also renders the PDF and the social image.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform as minCss } from 'lightningcss';
import { transform as minJs } from 'esbuild';
import { pages } from '../src/pages.mjs';
import { layout } from '../src/layout.mjs';
import { site } from '../src/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p));
const write = (p, s) => writeFileSync(join(ROOT, p), s);
const stamp = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

const css = minCss({ filename: 'site.css', code: read('src/site.css'), minify: true }).code.toString();
const js = (await minJs(read('src/site.js').toString(), { minify: true, target: 'es2020', format: 'iife' })).code;
write('assets/css/site.min.css', css);
write('assets/js/site.min.js', js);

let changed = 0;
for (const page of pages) {
  const html = layout(page)
    .replace('{{css}}', `assets/css/site.min.css?v=${stamp(css)}`)
    .replace('{{js}}', `assets/js/site.min.js?v=${stamp(js)}`);
  let old = ''; try { old = read(`${page.slug}.html`).toString(); } catch { /* new page */ }
  if (old !== html) { write(`${page.slug}.html`, html); changed++; }
}

const today = new Date().toISOString().slice(0, 10);
const priority = { index: '1.0', service: '0.9', contact: '0.8', about: '0.8', sectors: '0.8', privacy: '0.2' };
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${site.url}${p.slug === 'index' ? '' : p.slug + '.html'}</loc><lastmod>${today}</lastmod><priority>${priority[p.slug] ?? '0.7'}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`${pages.length} pages (${changed} changed), css ${(css.length / 1024).toFixed(1)} KB, js ${(js.length / 1024).toFixed(1)} KB`);
if (process.argv.includes('--brand')) execSync('node brand.mjs', { cwd: join(ROOT, 'tools'), stdio: 'inherit' });
