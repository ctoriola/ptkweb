// Every page of the site. The words come from content/ through content.mjs.
import { site, pillars, steps, services, sectors, questions, page, posts, custom, media, service, byPillar, paragraphs, plain, plainDeep, now } from './content.mjs';
import { esc, photo, icon, button, download, brochure, dateText } from './layout.mjs';
import { mediaSrc } from './richtext.mjs';

const list = (items) => items.map(({ title, text }) => `<div><dt>${title}</dt><dd>${text}</dd></div>`).join('');
const crumbs = (list, here) => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="./">Home</a></li>${list.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}<li aria-current="page">${esc(here)}</li></ol></nav>`;

const hero = ({ title, lead, img, alt, trail = [], here, actions = '' }) => `
    <section class="hero">
      <div class="wrap hero-in">
        <div class="hero-copy">
          ${crumbs(trail, here)}
          <h1 class="display">${title}</h1>
          <p class="lead">${lead}</p>
          ${actions ? `<div class="actions">${actions}</div>` : ''}
        </div>
      </div>
      <div class="hero-photo">${photo(img.name, { sizes: '(min-width: 900px) 52vw, 100vw', pos: img.pos, alt, eager: true })}</div>
    </section>`;

const faq = (items) => `<div class="faq">${items.map(({ q, a }) => `
          <details name="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
        </div>`;
const faqSchema = (items) => ({ '@type': 'FAQPage', mainEntity: plainDeep(items).map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const path = (cls = '') => `<ol class="path ${cls}">${steps.map((s) => `<li><h3>${s.title}</h3><p>${s.text}</p></li>`).join('')}</ol>`;

const seo = (id) => ({ title: page[id].seo.title, description: page[id].seo.description });

/* ------------------------------------------------------------------ home */
const home = () => ({
  slug: 'index', tone: 'orange',
  ...seo('home'),
  body: `
    <section class="poster" data-poster>
      <div class="poster-mark" aria-hidden="true">
        ${photo('cut/eagle', { sizes: '(min-width: 900px) 52vw, 100vw', eager: true })}
      </div>
      <div class="wrap poster-in">
        <h1 class="display">${page.home.title}</h1>
        <div class="poster-foot">
          <div class="says">${pillars.map((p, i) => `<p class="lead${i === 0 ? ' on' : ''}">${p.text}</p>`).join('')}</div>
          <div class="actions">${button('contact.html', 'Request a consultation', { kind: 'ink' })}${button('exposure-check.html', 'Check your exposure', { kind: 'line' })}</div>
        </div>
      </div>
      <div class="ticker">
        <div class="wrap ticker-in">
          ${pillars.map((p, i) => `<button type="button" data-view="${i}"${i === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"'}><b>${p.name}</b> ${p.verb}</button>`).join('\n          ')}
          <button class="ticker-pause" type="button" data-pause aria-pressed="false"><span>Pause</span></button>
        </div>
      </div>
    </section>

    <section class="band ink statement">
      <div class="wrap">
        <h2 class="display-2">${page.home.statement.title}</h2>
        <div class="statement-foot">
          <div class="prose">
            ${paragraphs(page.home.statement.text, 'lead').join('\n            ')}
          </div>
          ${button('about.html', 'About PrimeTEK', { kind: 'line' })}
        </div>
      </div>
    </section>

    <section class="ink system" aria-labelledby="system-title">
      <div class="wrap head-row">
        <h2 class="display-2" id="system-title">${page.home.system.title}</h2>
        <p>${page.home.system.text}</p>
      </div>
      <div class="blades" data-blades>
        ${pillars.map((p, i) => `<article class="blade${i === 0 ? ' open' : ''}">
          <div class="blade-photo">${photo(p.photo.name, { sizes: '(min-width: 900px) 50vw, 100vw', pos: p.photo.pos })}</div>
          <h3><button type="button" aria-expanded="${i === 0}" aria-controls="blade-${p.id}"><span>${p.name}</span> <span class="verb">${p.verb}</span></button></h3>
          <div class="blade-body" id="blade-${p.id}">
            <p>${p.text}</p>
            <ul>${byPillar(p.id).map((s) => `<li><a href="${s.slug}.html">${esc(s.name)}${icon.arrow}</a></li>`).join('')}</ul>
          </div>
        </article>`).join('\n        ')}
      </div>
    </section>

    <section class="band white" aria-labelledby="path-title">
      <div class="wrap split">
        <div class="stick">
          <h2 class="display-2" id="path-title">${page.home.path.title}</h2>
          <p class="lead">${page.home.path.text}</p>
          ${download('capability', 'Capability statement (PDF)')}
        </div>
        ${path('path-tall')}
      </div>
    </section>

    <section class="band orange check-teaser" aria-labelledby="check-title">
      <div class="wrap split">
        <div>
          <h2 class="display-2" id="check-title">${page.home.check.title}</h2>
          <p class="lead">${page.home.check.text}</p>
        </div>
        <form class="q-card" action="exposure-check.html" method="get">
          <fieldset>
            <legend><span class="q-count">Question 1 of ${questions.length}</span>${questions[0].q}</legend>
            <div class="answers">
              ${[['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No'], ['unsure', 'Not sure']].map(([v, l]) => `<button name="${questions[0].id}" value="${v}">${l}</button>`).join('')}
            </div>
          </fieldset>
        </form>
      </div>
    </section>

    <section class="band ink" aria-labelledby="sectors-title">
      <div class="wrap">
        <div class="head-row">
          <h2 class="display-2" id="sectors-title">${page.home.sectors.title}</h2>
          <p>${page.home.sectors.text}</p>
        </div>
        <ul class="sector-list">${sectors.map((s) => `<li><a href="sectors.html#${s.slug}">${esc(s.name)}</a></li>`).join('')}</ul>
      </div>
    </section>

    <section class="band white" aria-labelledby="standards-title">
      <div class="wrap split">
        <h2 class="display-2" id="standards-title">${page.home.why.title}</h2>
        <dl class="standards">${list(page.home.why.items)}</dl>
      </div>
    </section>${latest()}${brochure()}`,
});

/* -------------------------------------------------------------- services */
const serviceIndex = () => ({
  slug: 'service', name: 'Services', section: 'services', crumbs: [],
  ...seo('services'),
  schema: () => [{ '@type': 'ItemList', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: plain(s.name), url: `${site.url}${s.slug}.html` })) }],
  body: `${hero({ title: page.services.title, here: 'Services', img: page.services.photo, lead: page.services.lead,
    actions: button('exposure-check.html', 'Not sure where to start?', { kind: 'orange' }) + download('capability', 'Capability statement') })}
    <section class="band white">
      <div class="wrap">
        ${pillars.map((p) => `<div class="svc-group">
          <div class="svc-head"><h2 class="display-3">${p.name} ${p.verb}.</h2><p>${p.text}</p></div>
          <ul class="svc-list">${byPillar(p.id).map((s) => `
            <li><a href="${s.slug}.html"><span class="svc-photo">${photo(s.photo.name, { sizes: '220px', pos: s.photo.pos })}</span><span class="svc-text"><strong>${esc(s.name)}</strong><span>${s.short}</span></span>${icon.arrow}</a></li>`).join('')}
          </ul>
        </div>`).join('\n        ')}
      </div>
    </section>`,
});

const summary = (t) => { const s = plain(t); return s.length > 158 ? s.slice(0, 155).replace(/\s\S*$/, '') + '…' : s; };

const servicePage = (s) => {
  const p = pillars.find((x) => x.id === s.pillar);
  const t = page.services.headings;
  const used = sectors.filter((x) => x.services.includes(s.slug));
  return {
    slug: s.slug, kind: 'service-detail', name: s.name, section: 'services', crumbs: [['Services', 'service.html']],
    title: s.seo.title || `${s.name} | ${site.short}`, description: s.seo.description || summary(s.lead),
    schema: () => [plainDeep({ '@type': 'Service', name: s.name, description: s.lead, serviceType: s.name, provider: { '@id': site.url + '#organization' }, areaServed: { '@type': 'Country', name: 'Nigeria' } }), ...(s.faq.length ? [faqSchema(s.faq)] : [])],
    closing: { ...page.services.closing, href: `contact.html?service=${s.slug}` },
    body: `${hero({ title: s.name, lead: s.lead, img: s.photo, trail: [['Services', 'service.html']], here: s.name,
      actions: button(`contact.html?service=${s.slug}`, page.services.closing.label, { kind: 'orange' }) })}
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">${t.when}</h2>
        <ul class="when">${s.when.map((w) => `<li>${w}</li>`).join('')}</ul>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap">
        <h2 class="display-2">${t.scope}</h2>
        <dl class="scope">${list(s.scope)}</dl>
      </div>
    </section>
    <section class="band orange">
      <div class="wrap split">
        <h2 class="display-2">${t.outputs}</h2>
        <ul class="outputs">${s.outputs.map((o) => `<li>${o}</li>`).join('')}</ul>
      </div>
    </section>
    ${s.faq.length ? `<section class="band white">
      <div class="wrap split">
        <h2 class="display-2">${t.faq}</h2>
        ${faq(s.faq)}
      </div>
    </section>` : ''}
    <section class="band ink">
      <div class="wrap split related">
        <div>
          <h2 class="display-3">Works well with</h2>
          <ul class="link-list">${s.related.map(service).map((r) => `<li><a href="${r.slug}.html">${esc(r.name)}${icon.arrow}</a></li>`).join('')}</ul>
        </div>
        <div>
          <h2 class="display-3">${used.length ? 'Often used by' : 'Part of'}</h2>
          <ul class="link-list">${used.length ? used.slice(0, 5).map((x) => `<li><a href="sectors.html#${x.slug}">${esc(x.name)}${icon.arrow}</a></li>`).join('') : `<li><a href="service.html">${p.name}${icon.arrow}</a></li>`}</ul>
        </div>
      </div>
    </section>`,
  };
};

/* --------------------------------------------------------------- sectors */
const sectorsPage = () => ({
  slug: 'sectors', name: 'Sectors', crumbs: [],
  ...seo('sectors'),
  body: `${hero({ title: page.sectors.title, here: 'Sectors', img: page.sectors.photo, lead: page.sectors.lead })}
    <section class="band white sectors">
      <div class="wrap sector-layout">
        <nav class="sector-nav" aria-label="Sectors" data-spy>${sectors.map((s) => `<a href="#${s.slug}">${esc(s.name)}</a>`).join('')}</nav>
        <div>${sectors.map((s) => `
          <article class="sector" id="${s.slug}">
            <h2 class="display-3">${esc(s.name)}</h2>
            <p class="lead">${s.text}</p>
            ${s.detail.length ? `<dl class="standards">${list(s.detail)}</dl>` : ''}
            <div class="sector-cols">
              <div><h3>Typical exposures</h3><ul>${s.risks.map((r) => `<li>${r}</li>`).join('')}</ul></div>
              <div><h3>Where we usually start</h3><ul class="plain-links">${s.services.map(service).map((v) => `<li><a href="${v.slug}.html">${esc(v.name)}</a></li>`).join('')}</ul></div>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </section>`,
});

/* ----------------------------------------------------------------- about */
const about = () => { const a = page.about; return {
  slug: 'about', name: 'About', crumbs: [],
  ...seo('about'),
  body: `${hero({ title: a.title, here: 'About', img: a.photo, lead: a.lead })}
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">${a.intro.title}</h2>
        <div class="prose">
          ${paragraphs(a.intro.text).join('\n          ')}
        </div>
      </div>
    </section>
    <section class="band orange creed">
      <div class="wrap">
        <h2 class="sr">What we believe</h2>
        <ul>${pillars.map((p) => `<li class="display">${p.name} ${p.verb}.</li>`).join('')}</ul>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap split">
        ${[a.vision, a.mission].map((v) => `<div><h2 class="display-3">${v.title}</h2><p class="lead"><strong>${v.line}</strong></p><p class="lead">${v.text}</p></div>`).join('\n        ')}
      </div>
    </section>
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">${a.guides.title}</h2>
        <dl class="standards one">${list(a.guides.items)}</dl>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap split">
        <div><h2 class="display-2">${a.people.title}</h2></div>
        <div class="prose">
          ${a.people.items.map((p) => [`<h3 class="display-3">${p.name}</h3>`, `<p class="role">${p.role}</p>`, ...paragraphs(p.text)].join('\n          ')).join('\n          ')}
        </div>
      </div>
    </section>
    <section class="band white">
      <div class="wrap">
        <div class="head-row">
          <h2 class="display-2">${a.sides.title}</h2>
          <p>${a.sides.text}</p>
        </div>
        <div class="group">
          <div class="group-a"><h3 class="display-3">${a.sides.left.title}</h3><p>${a.sides.left.text}</p></div>
          <div class="group-b"><h3 class="display-3">${a.sides.right.title}</h3><p>${a.sides.right.text}</p></div>
        </div>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap">
        <div class="head-row">
          <h2 class="display-2">${a.research.title}</h2>
          <p>${a.research.text}</p>
        </div>
        <dl class="scope two">${list(a.research.items)}</dl>
        <p class="after">${button(`${service(a.research.service).slug}.html`, a.research.label, { kind: 'line' })}</p>
      </div>
    </section>
    <section class="band white">
      <div class="wrap">
        <h2 class="display-2">${a.path.title}</h2>
        ${path('path-grid')}
      </div>
    </section>
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">${a.standards.title}</h2>
        <dl class="standards">${list(a.standards.items)}</dl>
      </div>
    </section>${brochure()}`,
}; };

/* -------------------------------------------------------- exposure check */
const answers = [['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No'], ['unsure', 'Not sure']];
const check = () => ({
  slug: 'exposure-check', name: 'Exposure check', crumbs: [], tone: 'orange', closing: false,
  ...seo('exposure-check'),
  body: `
    <section class="check" data-check>
      <div class="wrap">
        <div class="check-intro">
          ${crumbs([], 'Exposure check')}
          <h1 class="display-2">${page['exposure-check'].title}</h1>
          <p class="lead">${page['exposure-check'].lead}</p>
        </div>
        <form class="q-form" novalidate>
          <div class="q-progress" aria-hidden="true">${questions.map(() => '<i></i>').join('')}</div>
          ${questions.map((q, i) => `<fieldset class="q" data-q="${q.id}">
            <legend><span class="q-count">Question ${i + 1} of ${questions.length}</span>${q.q}</legend>
            <div class="answers">${answers.map(([v, l]) => `<label><input type="radio" name="${q.id}" value="${v}"><span>${l}</span></label>`).join('')}</div>
          </fieldset>`).join('\n          ')}
          <div class="q-nav"><button type="button" class="text-btn" data-back hidden>Back</button><p class="q-hint">Keys 1 to 4 also work.</p></div>
          <noscript><p>This check needs JavaScript to work out your result. You can still read the questions above, or call us on ${site.phone}.</p></noscript>
        </form>
        <div class="result" data-result hidden tabindex="-1">
          <div class="result-top">
            <div><h2 class="display-2" data-verdict></h2><p class="lead" data-summary></p></div>
            <div class="blade-chart" data-chart role="img"></div>
          </div>
          <h3 class="display-3" data-first-title>Do these first</h3>
          <ol class="priorities" data-priorities></ol>
          <div class="actions" data-actions>
            ${button('contact.html?from=check', 'Send this to PrimeTEK', { kind: 'ink', attrs: 'data-send' })}
            <button type="button" class="btn btn-line" data-print><span>Print or save as PDF</span></button>
            <button type="button" class="text-btn" data-restart>Start again</button>
          </div>
          <p class="note">${page['exposure-check'].note}</p>
        </div>
        <script type="application/json" id="check-data">${JSON.stringify(plainDeep({
          pillars: pillars.map(({ id, name }) => ({ id, name })),
          questions: questions.map(({ id, pillar, order, q, gap, first, service: s }) => ({ id, pillar, order, q, gap, first, slug: s, service: service(s).name })),
        })).replace(/</g, '\\u003c')}</script>
      </div>
    </section>`,
});

/* --------------------------------------------------------------- contact */
const field = (id, label, control, hint = '') => `<div class="field"><label for="${id}">${label}</label>${control}${hint ? `<p class="hint" id="${id}-hint">${hint}</p>` : ''}</div>`;
const contact = () => ({
  slug: 'contact', name: 'Contact', crumbs: [], closing: false,
  ...seo('contact'),
  body: `
    <section class="contact">
      <div class="contact-side ink">
        ${crumbs([], 'Contact')}
        <h1 class="display-2">${page.contact.title}</h1>
        <dl class="contact-list">
          <div><dt>Call</dt><dd><a href="tel:${site.tel}">${site.phone}</a></dd></div>
          <div><dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
          <div><dt>Office</dt><dd>${site.city}</dd></div>
        </dl>
        <div class="contact-next">
          <h2 class="display-3">${page.contact.next.title}</h2>
          <ol>${page.contact.next.items.map((x) => `<li>${x}</li>`).join('')}</ol>
        </div>
        <p class="alert">If life is in danger, call <a href="tel:112">112</a>, Nigeria’s emergency number. This form is not monitored for emergencies.</p>
      </div>
      <div class="contact-main white">
        <form id="brief" data-endpoint="${esc(site.formEndpoint)}" data-email="${site.email}" novalidate>
          <h2 class="display-3">${page.contact.form.title}</h2>
          <p class="hint">${page.contact.form.text}</p>
          <div class="attached" data-attached hidden><p><strong>Your exposure check is attached.</strong> <span data-attached-text></span></p><button type="button" class="text-btn" data-detach>Remove</button></div>
          <div class="fields">
            ${field('name', 'Your name', '<input id="name" name="name" autocomplete="name" required>')}
            ${field('organisation', 'Organisation <span>(optional)</span>', '<input id="organisation" name="organisation" autocomplete="organization">')}
            ${field('email', 'Email', '<input id="email" name="email" type="email" autocomplete="email" required>')}
            ${field('phone', 'Phone <span>(optional)</span>', '<input id="phone" name="phone" type="tel" autocomplete="tel">')}
            ${field('service', 'What do you need?', `<select id="service" name="service"><option value="">Not sure yet</option>${services.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</select>`)}
            ${field('sector', 'Your sector', `<select id="sector" name="sector"><option value="">Choose one</option>${sectors.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}<option value="other">Something else</option></select>`)}
          </div>
          <fieldset class="field when-field"><legend>How soon?</legend><div class="chips">${['This week', 'This month', 'This quarter', 'Just exploring'].map((t, i) => `<label><input type="radio" name="timing" value="${t}"${i === 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
          ${field('message', 'What is going on?', '<textarea id="message" name="message" rows="6" required></textarea>')}
          <p class="form-error" role="alert" data-error hidden></p>
          <div class="actions"><button class="btn btn-orange" type="submit"><span>Send brief</span>${icon.arrow}</button><p class="hint">We use these details only to reply. <a href="privacy.html">Privacy</a></p></div>
        </form>
        <div class="sent" data-sent hidden tabindex="-1">
          <h2 class="display-3" data-sent-title></h2>
          <p data-sent-text></p>
          <div data-sent-copy>
            <pre data-sent-body tabindex="0"></pre>
            <div class="actions"><button type="button" class="btn btn-orange" data-copy><span>Copy message</span></button><button type="button" class="text-btn" data-edit>Back to the form</button></div>
          </div>
        </div>
      </div>
    </section>`,
});

/* --------------------------------------------------------------- privacy */
const privacy = () => ({
  slug: 'privacy', name: 'Privacy', crumbs: [], closing: false,
  ...seo('privacy'),
  body: `
    <section class="band white first">
      <div class="wrap split">
        <div>${crumbs([], 'Privacy')}<h1 class="display-2">${page.privacy.title}</h1></div>
        <div class="prose">
          ${page.privacy.body.html}
        </div>
      </div>
    </section>`,
});

const notFound = () => ({
  slug: '404', tone: 'orange', noindex: true, closing: false,
  ...seo('not-found'),
  body: `
    <section class="lost">
      <svg class="closing-mark" viewBox="0 0 2186 2442" aria-hidden="true"><use href="assets/img/logo/mark.svg#mark"/></svg>
      <div class="wrap">
        <h1 class="display">${page['not-found'].title}</h1>
        <p class="lead">${page['not-found'].lead}</p>
        <div class="actions">${button('./', 'Home', { kind: 'ink' })}${button('service.html', 'Services', { kind: 'line' })}${button('contact.html', 'Contact', { kind: 'line' })}</div>
      </div>
    </section>`,
});

/* -------------------------------------------------------------- insights */
const card = (p) => `<li><a class="post-card" href="insights-${p.slug}.html">${p.photo.name ? `<span class="post-photo">${photo(p.photo.name, { sizes: '(min-width: 900px) 33vw, 92vw', pos: p.photo.pos })}</span>` : ''}<span class="post-meta">${dateText(p.date)}</span><strong>${p.title}</strong><span>${p.summary}</span></a></li>`;
const cards = (items) => `<ul class="post-list">${items.map(card).join('')}</ul>`;

function latest() {
  return posts.length ? `
    <section class="band orange" aria-labelledby="insights-title">
      <div class="wrap">
        <div class="head-row"><h2 class="display-2" id="insights-title">${page.insights.home.title}</h2><p>${button('insights.html', 'All insights', { kind: 'line' })}</p></div>
        ${cards(posts.slice(0, 3))}
      </div>
    </section>` : '';
}

const insightsPage = () => ({
  slug: 'insights', name: 'Insights', section: 'insights', crumbs: [],
  ...seo('insights'),
  body: `${hero({ title: page.insights.title, here: 'Insights', img: page.insights.photo, lead: page.insights.lead })}
    <section class="band white">
      <div class="wrap">${cards(posts)}</div>
    </section>`,
});

const article = ({ title, lead, img, meta, body, trail, here }) => `
    <article>
      <header class="band ink first article-head">
        <div class="wrap">
          ${crumbs(trail, here)}
          <h1 class="display">${title}</h1>
          ${lead ? `<p class="lead">${lead}</p>` : ''}
          ${meta ? `<p class="post-meta">${meta}</p>` : ''}
        </div>
      </header>
      ${img?.name ? `<div class="article-photo">${photo(img.name, { sizes: '100vw', pos: img.pos, eager: true })}</div>` : ''}
      <div class="band white"><div class="wrap"><div class="prose rich">
          ${body}
      </div></div></div>
    </article>`;

const postPage = (p) => ({
  slug: `insights-${p.slug}`, kind: 'article', article: true, name: p.title, section: 'insights', crumbs: [['Insights', 'insights.html']],
  title: p.seo.title || `${p.title} | ${site.short}`, description: p.seo.description || summary(p.summary), image: shareImage(p.photo),
  schema: () => [plainDeep({ '@type': 'Article', headline: p.title, description: p.summary, datePublished: p.date, author: p.author ? { '@type': 'Person', name: p.author } : { '@id': site.url + '#organization' }, publisher: { '@id': site.url + '#organization' }, mainEntityOfPage: `${site.url}insights-${p.slug}.html` })],
  body: article({ title: p.title, lead: p.summary, img: p.photo, body: p.body.html, trail: [['Insights', 'insights.html']], here: p.title,
    meta: `<time datetime="${p.date}">${dateText(p.date)}</time>${p.author ? ` · ${p.author}` : ''}` }),
});
const shareImage = (ph) => (ph?.name && media[ph.name]?.share ? mediaSrc(media[ph.name], 'share', 'jpg') : '');

const customPage = (p) => ({
  slug: p.slug, kind: 'article', name: p.title, crumbs: [], title: p.seo.title || `${p.title} | ${site.short}`, description: p.seo.description || summary(p.lead || p.body.text),
  image: shareImage(p.photo), body: article({ title: p.title, lead: p.lead, img: p.photo, body: p.body.html, trail: [], here: p.title }),
});

// Addresses the built-in pages use. The CMS refuses extra pages and services that would overwrite them.
export const RESERVED = ['index', 'service', 'sectors', 'about', 'exposure-check', 'contact', 'privacy', 'insights', '404', 'admin', 'api', 'assets', 'files'];

export const buildPages = () => [home(), serviceIndex(), ...services.map(servicePage), sectorsPage(), about(), check(), ...(posts.length ? [insightsPage(), ...posts.map(postPage)] : []), ...custom.map(customPage), contact(), privacy(), notFound()];

export const feed = () => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${site.short}: ${page.insights.title}</title><link>${site.url}insights.html</link><description>${page.insights.seo.description}</description><language>en-ng</language>
${posts.slice(0, 30).map((p) => `<item><title>${p.title}</title><link>${site.url}insights-${p.slug}.html</link><guid>${site.url}insights-${p.slug}.html</guid><pubDate>${new Date(p.date + 'T08:00:00Z').toUTCString()}</pubDate><description>${p.summary}</description></item>`).join('\n')}
</channel></rss>
`;
