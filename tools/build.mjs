// Builds the site into dist/: content/ + src/ -> pages, CSS, JS, sitemap and the CMS at /admin.
// With --brand it first redraws the capability statement PDF and the share image.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform as minCss } from 'lightningcss';
import { build as bundle, transform as minJs } from 'esbuild';
import { readContent } from './content-files.mjs';
import { checkSite } from '../cms/validate.mjs';
import { renderSite } from '../src/render.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'dist');
const read = (p) => readFileSync(join(ROOT, p));
const write = (p, s) => { mkdirSync(dirname(join(OUT, p)), { recursive: true }); writeFileSync(join(OUT, p), s); };
const stamp = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

if (process.argv.includes('--brand')) execSync('node brand.mjs', { cwd: join(ROOT, 'tools'), stdio: 'inherit' });

const content = readContent(ROOT), problems = checkSite(content);
if (problems.length) { console.error('The content has problems, so nothing was built:\n' + problems.map((p) => `- ${p.title}${p.path ? ` (${p.path})` : ''}: ${p.message}`).join('\n')); process.exit(1); }

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
for (const f of ['assets', 'files', 'favicon.ico', 'robots.txt', 'site.webmanifest', '.htaccess', '_headers', '_redirects']) {
  if (existsSync(join(ROOT, f)) && !(process.env.VERCEL && /^[._]/.test(f))) cpSync(join(ROOT, f), join(OUT, f), { recursive: true });
}
for (const [k, d] of Object.entries(content)) if (k.startsWith('documents/')) { const p = join(ROOT, d.file); if (!existsSync(p)) { console.error(`Missing file: ${d.file}`); process.exit(1); } cpSync(p, join(OUT, d.file)); }

const css = minCss({ filename: 'site.css', code: read('src/site.css'), minify: true }).code.toString();
const js = (await minJs(read('src/site.js').toString(), { minify: true, target: 'es2020', format: 'iife' })).code;
write('assets/css/site.min.css', css); write('assets/js/site.min.js', js);

const { pages, url, feed } = renderSite(content, { css: `assets/css/site.min.css?v=${stamp(css)}`, js: `assets/js/site.min.js?v=${stamp(js)}` });
for (const p of pages) write(`${p.slug}.html`, p.html);
if (feed) write('feed.xml', feed);

const today = new Date().toISOString().slice(0, 10), priority = { index: '1.0', service: '0.9', contact: '0.8', about: '0.8', sectors: '0.8', privacy: '0.2' };
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${url}${p.slug === 'index' ? '' : p.slug + '.html'}</loc><lastmod>${today}</lastmod><priority>${priority[p.slug] ?? '0.7'}</priority></url>`).join('\n')}
</urlset>
`);
write('version.json', JSON.stringify({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? '' })); // the CMS watches this to see when an update is live

if (existsSync(join(ROOT, 'admin/app.jsx'))) {
  const r = await bundle({ entryPoints: [join(ROOT, 'admin/app.jsx')], outdir: join(OUT, 'admin'), entryNames: 'app-[hash]', chunkNames: 'part-[hash]', bundle: true, splitting: true, minify: true, format: 'esm', target: 'es2022', jsx: 'automatic', jsxImportSource: 'preact', metafile: true, nodePaths: [join(ROOT, 'tools/node_modules')], define: { 'process.env.NODE_ENV': '"production"' }, external: ['module'], legalComments: 'none' });
  const [app, info] = Object.entries(r.metafile.outputs).find(([, o]) => o.entryPoint), style = minCss({ filename: 'admin.css', code: read('admin/admin.css'), minify: true }).code.toString(), wasm = read('tools/node_modules/@jsquash/webp/codec/enc/webp_enc.wasm');
  write(`admin/admin-${stamp(style)}.css`, style); write(`admin/webp-${stamp(wasm)}.wasm`, wasm);
  write('admin/index.html', Object.entries({ js: '/admin/' + app.split('/').pop(), css: `/admin/admin-${stamp(style)}.css`, wasm: `/admin/webp-${stamp(wasm)}.wasm`, 'site-css': `/assets/css/site.min.css?v=${stamp(css)}` }).reduce((h, [k, v]) => h.replace(`{{${k}}}`, v), read('admin/index.html').toString()));
  console.log(`admin ${(info.bytes / 1024).toFixed(0)} KB`);
}
console.log(`${pages.length} pages, css ${(css.length / 1024).toFixed(1)} KB, js ${(js.length / 1024).toFixed(1)} KB`);
