// The shell every page shares: <head>, header, mobile menu, closing call to action, footer.
import { site, pillars, services, media, documents, page as pageText, posts, custom, now, byPillar, plain, plainDeep } from './content.mjs';
import { mediaSrc } from './richtext.mjs';

// Content arrives escaped already; this is for text written in the templates themselves, and is safe to repeat.
export const esc = (s) => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const photo = (name, { sizes = '100vw', pos = '50% 50%', eager = false, alt = '', cls = '' } = {}) => {
  const m = media[name];
  if (!m) throw new Error('Unknown photo: ' + name);
  const v = m.sizes, src = (w) => mediaSrc(m, w);
  const [w, h] = v.at(-1);
  return `<img${cls ? ` class="${cls}"` : ''} src="${src(v[Math.min(1, v.length - 1)][0])}" srcset="${v.map(([x]) => `${src(x)} ${x}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" style="object-position:${pos}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dateText = (d) => { const [y, m, day] = d.split('-').map(Number); return `${day} ${MONTHS[m - 1]} ${y}`; };

export const icon = {
  arrow: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5.5 19.5 12 13 18.5"/></svg>',
  phone: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l1.6 4.4-2.2 1.6a12 12 0 0 0 5.6 5.6l1.6-2.2L20 15v4a1.6 1.6 0 0 1-1.7 1.6C10.600 20 4 13.400 3.400 5.700A1.600 1.600 0 0 1 5 4Z"/></svg>',
  down: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M6.500 10 12 15.500 17.500 10M5 20h14"/></svg>',
};
const logo = '<svg class="logo" viewBox="0 0 3658 908" aria-hidden="true"><use href="assets/img/logo/logo.svg#logo"/></svg>';

export const button = (href, label, { kind = 'solid', ico = 'arrow', attrs = '' } = {}) =>
  `<a class="btn btn-${kind}" href="${href}"${attrs ? ' ' + attrs : ''}><span>${label}</span>${icon[ico] ?? ''}</a>`;

export const download = (id, label, kind = 'line') => button(documents[id].file, label, { kind, ico: 'down', attrs: 'download' });

export const brochure = () => {
  const t = pageText.home.brochure, m = media[t.cover];
  const [w, h] = m.sizes.at(-1);
  return `
    <section class="band ink brochure" id="brochure" aria-labelledby="brochure-title">
      <div class="wrap split">
        <div>
          <h2 class="display-2" id="brochure-title">${t.title}</h2>
          <p class="lead">${t.text}</p>
          <div class="actions">${download('brochure', t.label, 'orange')}</div>
          <p class="file-note">PDF, ${documents.brochure.size} MB</p>
        </div>
        <img class="brochure-cover" src="${mediaSrc(m, m.sizes[0][0])}" srcset="${m.sizes.map(([x]) => `${mediaSrc(m, x)} ${x}w`).join(', ')}" sizes="(min-width: 900px) 50vw, 92vw" width="${w}" height="${h}" alt="Cover of the PrimeTEK company profile" loading="lazy" decoding="async">
      </div>
    </section>`;
};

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
      <div class="nav-item">${link('exposure-check.html', 'Exposure check', page.slug === 'exposure-check')}</div>${posts.length ? `
      <div class="nav-item">${link('insights.html', 'Insights', page.section === 'insights')}</div>` : ''}`;
};

const org = () => plainDeep({
  '@type': 'ProfessionalService', '@id': site.url + '#organization', name: site.name, alternateName: site.short, url: site.url,
  logo: site.url + 'assets/img/logo/primetek-logo.png', image: site.url + 'assets/img/og/primetek.jpg',
  description: site.about,
  telephone: site.tel, email: site.email, foundingDate: String(site.since),
  address: { '@type': 'PostalAddress', addressLocality: 'Abuja', addressRegion: 'FCT', addressCountry: 'NG' },
  areaServed: { '@type': 'Country', name: 'Nigeria' }, knowsAbout: services.map((s) => s.name),
});

function schema(page, url) {
  const company = org(), graph = [company];
  if (page.slug === 'index') graph.push({ '@type': 'WebSite', '@id': site.url + '#website', url: site.url, name: plain(site.short), publisher: { '@id': company['@id'] }, inLanguage: 'en-NG' });
  if (page.crumbs) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', site.url], ...page.crumbs.map(([n, h]) => [n, site.url + h]), [plain(page.name), url]]
      .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [...graph, ...(page.schema?.() ?? [])] }).replace(/</g, '\\u003c');
}

const closing = (c = {}) => `
  <section class="closing" aria-labelledby="closing-title">
    <svg class="closing-mark" viewBox="0 0 2186 2442" aria-hidden="true"><use href="assets/img/logo/mark.svg#mark"/></svg>
    <div class="wrap">
      <h2 class="display" id="closing-title">${c.title ?? site.closing.title}</h2>
      <p class="lead">${c.text ?? site.closing.text}</p>
      <div class="actions">
        ${button(c.href ?? 'contact.html', c.label ?? site.closing.label, { kind: 'ink' })}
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
          <p class="note">${site.emergency}</p>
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
${posts.length ? `            <li><a href="insights.html">Insights</a></li>
` : ''}${custom.filter((p) => p.footer).map((p) => `            <li><a href="${p.slug}.html">${p.title}</a></li>
`).join('')}            <li><a href="${documents.brochure.file}" download>Company brochure (PDF)</a></li>
            <li><a href="${documents.capability.file}" download>Capability statement (PDF)</a></li>
            <li><a href="contact.html">Contact</a></li>
            <li><a href="privacy.html">Privacy</a></li>
          </ul>
        </nav>
      </div>
      <a class="footer-logo" href="./" aria-label="PrimeTEK home">${logo}</a>
      <p class="legal">© ${site.since}–<span data-year>${now.getFullYear()}</span> ${esc(site.name)}</p>
    </div>
  </footer>`;

export function layout(page) {
  const file = page.slug === 'index' ? '' : `${page.slug}.html`;
  const url = site.url + file;
  const og = page.image ? site.url + page.image : `${site.url}assets/img/og/primetek.jpg`;
  const notice = site.announcement;
  return `<!DOCTYPE html>
<html lang="en-NG">
<!-- Generated by tools/build.mjs from src/ and content/. Edit those, not this file. -->
<head>
<meta charset="utf-8">
${page.slug === '404' ? '<base href="/">\n' : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="${page.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="${page.tone === 'orange' ? '#ef5b00' : '#0f0e0d'}">
${page.noindex ? '' : `<link rel="canonical" href="${url}">
`}<meta property="og:locale" content="en_NG">
<meta property="og:type" content="${page.article ? 'article' : 'website'}">
<meta property="og:site_name" content="${site.short}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${page.image ? esc(page.title) : 'PrimeTEK eagle mark on orange'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" href="assets/img/logo/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/img/logo/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">${posts.length ? `
<link rel="alternate" type="application/rss+xml" title="PrimeTEK Insights" href="feed.xml">` : ''}
<link rel="preload" href="assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{{css}}">
<script src="{{js}}" defer></script>
<script type="application/ld+json">${schema(page, url)}</script>
</head>
<body class="tone-${page.tone ?? 'ink'} page-${page.kind ?? page.slug}">
  <a class="skip" href="#main">Skip to content</a>
${notice.on && notice.text ? `  <aside class="notice" aria-label="Announcement"><p>${notice.text}${notice.href ? ` <a href="${notice.href}">${notice.label || 'Read more'}</a>` : ''}</p></aside>
` : ''}  <header class="header" data-header>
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
      ${[['sectors.html', 'Sectors'], ['about.html', 'About'], ['exposure-check.html', 'Exposure check'], ...(posts.length ? [['insights.html', 'Insights']] : []), ['contact.html', 'Contact']].map(([h, l]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${l}</a>`).join('\n      ')}
    </nav>
    <div class="menu-foot"><a href="tel:${site.tel}">${site.phone}</a><a href="mailto:${site.email}">${site.email}</a></div>
  </dialog>
  <main id="main">${page.body}${page.closing === false ? '' : closing(page.closing)}
  </main>${footer()}
</body>
</html>
`;
}
