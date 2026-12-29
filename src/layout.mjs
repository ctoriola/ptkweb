// The shell every page shares: <head>, header, mobile menu, closing call to action, footer.
import { readFileSync, statSync } from 'node:fs';
import { site, pillars, services, service } from './data.mjs';

const photos = JSON.parse(readFileSync(new URL('./photos.json', import.meta.url), 'utf8'));
export const esc = (s) => String(s).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const photo = (name, { sizes = '100vw', pos = '50% 50%', eager = false, alt = '', cls = '' } = {}) => {
  const v = photos[name];
  if (!v) throw new Error('Unknown photo: ' + name);
  const src = (w) => `assets/img/${name.startsWith('cut/') ? '' : 'photo/'}${name}-${w}.webp`;
  const [w, h] = v.at(-1);
  return `<img${cls ? ` class="${cls}"` : ''} src="${src(v[Math.min(1, v.length - 1)][0])}" srcset="${v.map(([x]) => `${src(x)} ${x}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" style="object-position:${pos}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
};

export const icon = {
  arrow: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5.5 19.5 12 13 18.5"/></svg>',
  phone: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l1.6 4.4-2.2 1.6a12 12 0 0 0 5.6 5.6l1.6-2.2L20 15v4a1.6 1.6 0 0 1-1.7 1.6C10.600 20 4 13.400 3.400 5.700A1.600 1.600 0 0 1 5 4Z"/></svg>',
  down: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M6.500 10 12 15.500 17.500 10M5 20h14"/></svg>',
};
const logo = '<svg class="logo" viewBox="0 0 3658 908" aria-hidden="true"><use href="assets/img/logo/logo.svg#logo"/></svg>';

export const button = (href, label, { kind = 'solid', ico = 'arrow', attrs = '' } = {}) =>
  `<a class="btn btn-${kind}" href="${href}"${attrs ? ' ' + attrs : ''}><span>${label}</span>${icon[ico] ?? ''}</a>`;

export const PDF = 'primetek-capability-statement.pdf';
export const BROCHURE = 'primetek-company-brochure.pdf'; // made by tools/brochure.py
const brochureSize = (statSync(new URL(`../${BROCHURE}`, import.meta.url)).size / 1e6).toFixed(1);

export const brochure = () => `
    <section class="band ink brochure" id="brochure" aria-labelledby="brochure-title">
      <div class="wrap split">
        <div>
          <h2 class="display-2" id="brochure-title">Take the brochure with you.</h2>
          <p class="lead">Our services, the sectors we work in, training for schools and worship centres, and our research and development, in one document to read or share with your team.</p>
          <div class="actions">${button(BROCHURE, 'Download the brochure', { kind: 'orange', ico: 'down', attrs: 'download' })}</div>
          <p class="file-note">PDF, ${brochureSize} MB</p>
        </div>
        <img class="brochure-cover" src="assets/img/brochure/cover-640.webp" srcset="assets/img/brochure/cover-640.webp 640w, assets/img/brochure/cover-1200.webp 1200w" sizes="(min-width: 900px) 50vw, 92vw" width="1200" height="675" alt="Cover of the PrimeTEK company profile" loading="lazy" decoding="async">
      </div>
    </section>`;
const byPillar = (id) => services.filter((s) => s.pillar === id);

const nav = (page) => {
  const link = (href, label, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''}>${label}</a>`;
  return `
      <div class="nav-item has-panel">
        ${link('service.html', 'Services', page.section === 'services')}
        <button class="panel-toggle" type="button" aria-expanded="false" aria-controls="services-panel" aria-label="Show all services"><svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1.500 5 5 5-5"/></svg></button>
        <div class="panel" id="services-panel">
          <div class="panel-grid">${pillars.map((p) => `
            <div>
              <p class="panel-title">${p.name}</p>
              ${byPillar(p.id).map((s) => link(`${s.slug}.html`, esc(s.name), page.slug === s.slug)).join('\n              ')}
            </div>`).join('')}
          </div>
        </div>
      </div>
      <div class="nav-item">${link('sectors.html', 'Sectors', page.slug === 'sectors')}</div>
      <div class="nav-item">${link('about.html', 'About', page.slug === 'about')}</div>
      <div class="nav-item">${link('exposure-check.html', 'Exposure check', page.slug === 'exposure-check')}</div>`;
};

const org = {
  '@type': 'ProfessionalService', '@id': site.url + '#organization', name: site.name, alternateName: site.short, url: site.url,
  logo: site.url + 'assets/img/logo/primetek-logo.png', image: site.url + 'assets/img/og/primetek.jpg',
  description: 'Nigerian security and defence consultancy covering advisory, risk assessment, intelligence, protective security, infrastructure protection, surveillance, cybersecurity, training and emergency response.',
  telephone: site.tel, email: site.email, foundingDate: String(site.since),
  address: { '@type': 'PostalAddress', addressLocality: 'Abuja', addressRegion: 'FCT', addressCountry: 'NG' },
  areaServed: { '@type': 'Country', name: 'Nigeria' }, knowsAbout: services.map((s) => s.name),
};

function schema(page, url) {
  const graph = [org];
  if (page.slug === 'index') graph.push({ '@type': 'WebSite', '@id': site.url + '#website', url: site.url, name: site.short, publisher: { '@id': org['@id'] }, inLanguage: 'en-NG' });
  if (page.crumbs) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', site.url], ...page.crumbs.map(([n, h]) => [n, site.url + h]), [page.name, url]]
      .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [...graph, ...(page.schema ?? [])] }).replace(/</g, '\\u003c');
}

const closing = (c = {}) => `
  <section class="closing" aria-labelledby="closing-title">
    <svg class="closing-mark" viewBox="0 0 2186 2442" aria-hidden="true"><use href="assets/img/logo/mark.svg#mark"/></svg>
    <div class="wrap">
      <h2 class="display" id="closing-title">${c.title ?? 'Your security challenge is our starting point.'}</h2>
      <p class="lead">${c.text ?? 'Let’s understand your environment. Let’s identify the risks. Let’s build the right solution. Security is no longer optional. It must be intelligent.'}</p>
      <div class="actions">
        ${button(c.href ?? 'contact.html', c.label ?? 'Request a consultation', { kind: 'ink' })}
        ${button(`tel:${site.tel}`, site.phone, { kind: 'line', ico: 'phone' })}
      </div>
    </div>
  </section>`;

const footer = () => `
  <footer class="footer">
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-contact">
          <h2>Talk to us</h2>
          <a class="big" href="mailto:${site.email}">${site.email}</a>
          <a class="big" href="tel:${site.tel}">${site.phone}</a>
          <p>${site.city}</p>
          <p class="note">If life is in danger, call 112 first.</p>
        </div>
        <nav aria-label="Services">
          <h2>Services</h2>
          <ul>${services.map((s) => `<li><a href="${s.slug}.html">${esc(s.name)}</a></li>`).join('')}</ul>
        </nav>
        <nav aria-label="Company">
          <h2>Company</h2>
          <ul>
            <li><a href="about.html">About</a></li>
            <li><a href="sectors.html">Sectors</a></li>
            <li><a href="exposure-check.html">Exposure check</a></li>
            <li><a href="${BROCHURE}" download>Company brochure (PDF)</a></li>
            <li><a href="${PDF}" download>Capability statement (PDF)</a></li>
            <li><a href="contact.html">Contact</a></li>
            <li><a href="privacy.html">Privacy</a></li>
          </ul>
        </nav>
      </div>
      <a class="footer-logo" href="./" aria-label="PrimeTEK home">${logo}</a>
      <p class="legal">© ${site.since}–<span data-year>${new Date().getFullYear()}</span> ${esc(site.name)}</p>
    </div>
  </footer>`;

export function layout(page) {
  const file = page.slug === 'index' ? '' : `${page.slug}.html`;
  const url = site.url + file;
  const og = `${site.url}assets/img/og/primetek.jpg`;
  return `<!DOCTYPE html>
<html lang="en-NG">
<!-- Generated by tools/build.mjs from src/. Edit the source, not this file. -->
<head>
<meta charset="utf-8">
${page.slug === '404' ? '<base href="/">\n' : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="${page.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="${page.tone === 'orange' ? '#ef5b00' : '#0f0e0d'}">
${page.noindex ? '' : `<link rel="canonical" href="${url}">
`}<meta property="og:locale" content="en_NG">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.short}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="PrimeTEK eagle mark on orange">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" href="assets/img/logo/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/img/logo/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{{css}}">
<script src="{{js}}" defer></script>
<script type="application/ld+json">${schema(page, url)}</script>
</head>
<body class="tone-${page.tone ?? 'ink'} page-${page.kind ?? page.slug}">
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" data-header>
    <div class="header-in">
      <a class="brand" href="./" aria-label="PrimeTEK home">${logo}</a>
      <nav class="nav" aria-label="Main">${nav(page)}
      </nav>
      <div class="header-end">
        <a class="header-tel" href="tel:${site.tel}" aria-label="Call ${site.phone}">${icon.phone}<span>${site.phone}</span></a>
        ${button('contact.html', 'Contact', { kind: 'head' })}
        <button class="burger" type="button" aria-expanded="false" aria-controls="menu"><span class="burger-label">Menu</span><i aria-hidden="true"></i></button>
      </div>
    </div>
  </header>
  <dialog class="menu" id="menu" aria-label="Menu">
    <div class="menu-top"><a class="brand" href="./" aria-label="PrimeTEK home">${logo}</a><button class="menu-close" type="button">Close</button></div>
    <nav aria-label="Menu">
      <details${page.section === 'services' ? ' open' : ''}><summary>Services</summary><ul><li><a href="service.html">All services</a></li>${services.map((s) => `<li><a href="${s.slug}.html"${page.slug === s.slug ? ' aria-current="page"' : ''}>${esc(s.name)}</a></li>`).join('')}</ul></details>
      ${[['sectors.html', 'Sectors'], ['about.html', 'About'], ['exposure-check.html', 'Exposure check'], ['contact.html', 'Contact']].map(([h, l]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${l}</a>`).join('\n      ')}
    </nav>
    <div class="menu-foot"><a href="tel:${site.tel}">${site.phone}</a><a href="mailto:${site.email}">${site.email}</a></div>
  </dialog>
  <main id="main">${page.body}${page.closing === false ? '' : closing(page.closing)}
  </main>${footer()}
</body>
</html>
`;
}

export { closing, byPillar, service };
