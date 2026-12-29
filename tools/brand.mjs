// Renders the capability statement PDF and the social-share image from the same
// content as the site. Run with `npm run brand` after changing services, sectors or contact details.
import { existsSync, readFileSync, statSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { setContent, site, pillars, steps, services, sectors } from '../src/content.mjs';
import { readContent } from './content-files.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
setContent(readContent(ROOT));
const executablePath = [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!executablePath) throw new Error('No Chromium found. Set CHROMIUM_PATH.');

const mark = readFileSync(join(ROOT, 'assets/img/logo/mark.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const logo = readFileSync(join(ROOT, 'assets/img/logo/logo.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const logoSvg = (w, fill) => `<svg viewBox="0 0 3658 908" style="width:${w};display:block" fill="${fill}"><path fill-rule="evenodd" d="${logo}"/></svg>`;
const eagle = (style) => `<img src="assets/img/cut/eagle-1500.webp" alt="" style="position:absolute;${style}">`;
const base = `@font-face{font-family:Display;src:url(assets/fonts/figtree.woff2);font-weight:600 900}@font-face{font-family:"DM Sans";src:url(assets/fonts/dm-sans.woff2);font-weight:400 700}
*{box-sizing:border-box;margin:0;padding:0;letter-spacing:var(--ls)}body{--ls:-.04em;font-family:"DM Sans";color:#0f0e0d;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2{font-family:Display;--ls:-.06em;word-spacing:-.015em;line-height:1.03;font-weight:790}h3{--ls:-.05em;line-height:1.15;font-weight:700}ul,ol{list-style:none}`;

const pdf = `<!DOCTYPE html><html lang="en-NG"><head><meta charset="utf-8"><title>PrimeTEK capability statement</title><style>${base}
@page{size:A4;margin:0}body{font-size:10.2pt;line-height:1.5}
section{width:210mm;height:297mm;padding:17mm;position:relative;overflow:hidden;break-after:page}section:last-child{break-after:auto}
.o{background:#ef5b00}.k{background:#0f0e0d;color:#fff}h2{font-size:27pt;margin-bottom:9mm;max-width:150mm}h3{font-size:12pt;line-height:1.15}
.cover h1{font-size:46pt;max-width:140mm;position:relative}.cover .foot{position:absolute;left:17mm;bottom:17mm;width:30mm}
.five{display:grid;gap:0;margin-bottom:13mm}.five li{display:grid;grid-template-columns:62mm 1fr;gap:8mm;padding:4.2mm 0;border-top:1.6pt solid}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:7mm 6mm}.steps li{font-size:9pt;line-height:1.42}.steps h3{margin-bottom:1.5mm}
.svc{display:grid;grid-template-columns:1fr 1fr;gap:7.5mm 11mm}.svc h3{color:#ff7a26;font-size:12.5pt}.svc p{margin-top:1.6mm;font-size:9.3pt;line-height:1.45;color:#dcd8d3}.svc .cov{font-size:8pt;color:#a8a29b}
.sec li{display:grid;grid-template-columns:68mm 1fr;gap:6mm;padding:3.1mm 0;border-top:.8pt solid;font-size:9.4pt;line-height:1.4}.sec h3{font-size:12pt}
.con{position:absolute;left:0;right:0;bottom:0;padding:15mm 17mm 17mm;background:#ef5b00}.con h2{margin-bottom:6mm}.con p{font-size:14pt;font-weight:650;line-height:1.45}
.intro{font-size:12.5pt;line-height:1.5;max-width:150mm;margin-bottom:11mm}</style></head><body>
<section class="o cover">${eagle('width:182mm;right:0;bottom:-3mm')}${logoSvg('52mm', '#0f0e0d')}<h1 style="margin-top:13mm">Effective security begins with understanding<br>the threat.</h1><div class="foot"><p style="font-size:12pt;font-weight:700">Capability statement</p></div></section>
<section><h2>Security is a system, not a single solution.</h2><p class="intro">PrimeTEK Safety &amp; Security Consultants Ltd is a security and defence solutions company, working from Abuja since ${site.since}. We help organisations, institutions and communities anticipate threats, manage risk and build stronger, more resilient security.</p>
<ul class="five">${pillars.map((p) => `<li><h3 style="font-size:14pt">${p.name} ${p.verb}.</h3><p>${p.text}</p></li>`).join('')}</ul>
<h2 style="font-size:18pt;margin-bottom:6mm">From assessment to action</h2><ol class="steps">${steps.map((s, i) => `<li><h3><span style="color:#c04a00">${i + 1}</span> ${s.title}</h3>${s.text}</li>`).join('')}</ol></section>
<section class="k"><h2>What we do</h2><div class="svc">${services.map((s) => `<div><h3>${s.name}</h3><p>${s.lead}</p><p class="cov">${s.scope.map((x) => x.title).join(' / ')}</p></div>`).join('')}</div></section>
<section><h2>Who we work for</h2><ul class="sec">${sectors.map((s) => `<li><h3>${s.name}</h3><p>${s.text}</p></li>`).join('')}</ul>
<div class="con"><h2>Tell us what you are protecting.</h2><p>${site.phone}<br>${site.email}<br>${site.url.replace(/^https:\/\/|\/$/g, '')}<br>${site.city}</p><svg viewBox="0 0 2186 2442" style="position:absolute;right:17mm;bottom:17mm;width:46mm"><path fill-rule="evenodd" d="${mark}"/></svg></div></section></body></html>`;

const og = `<!DOCTYPE html><style>${base}body{width:1200px;height:630px;background:#ef5b00;position:relative;overflow:hidden}h1{position:absolute;left:64px;top:132px;font-size:72px;width:560px}</style>
<div style="position:absolute;left:64px;top:56px">${logoSvg('200px', '#0f0e0d')}</div><h1>Effective security begins with understanding<br>the threat.</h1><p style="position:absolute;left:66px;bottom:52px;font-size:25px;font-weight:600">Security and defence consultants, Abuja</p>${eagle('width:560px;right:0;bottom:-8px')}`;

const tmp = join(ROOT, '.brand-tmp.html');
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const open = async (html) => { writeFileSync(tmp, html); await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); };
  await open(pdf);
  await page.pdf({ path: join(ROOT, 'primetek-capability-statement.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true });
  await open(og);
  await page.screenshot({ path: join(ROOT, 'assets/img/og/primetek.jpg'), type: 'jpeg', quality: 86 });
  const doc = join(ROOT, 'content/documents/capability.json'), info = JSON.parse(readFileSync(doc, 'utf8'));
  writeFileSync(doc, JSON.stringify({ ...info, bytes: statSync(join(ROOT, info.file)).size }, null, 2) + '\n');
  console.log('Wrote primetek-capability-statement.pdf and assets/img/og/primetek.jpg');
} finally { await browser.close(); unlinkSync(tmp); }
