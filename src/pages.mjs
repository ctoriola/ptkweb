// Every page of the site. Structured content comes from data.mjs.
import { site, pillars, steps, services, sectors, questions, standards, why, guides, research } from './data.mjs';
import { esc, photo, icon, button, byPillar, service, PDF, brochure } from './layout.mjs';

const crumbs = (list, here) => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="./">Home</a></li>${list.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}<li aria-current="page">${esc(here)}</li></ol></nav>`;

const hero = ({ title, lead, img, pos, alt, trail = [], here, actions = '' }) => `
    <section class="hero">
      <div class="wrap hero-in">
        <div class="hero-copy">
          ${crumbs(trail, here)}
          <h1 class="display">${title}</h1>
          <p class="lead">${lead}</p>
          ${actions ? `<div class="actions">${actions}</div>` : ''}
        </div>
      </div>
      <div class="hero-photo">${photo(img, { sizes: '(min-width: 900px) 52vw, 100vw', pos, alt, eager: true })}</div>
    </section>`;

const faq = (items) => `<div class="faq">${items.map(([q, a]) => `
          <details name="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
        </div>`;
const faqSchema = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const path = (cls = '') => `<ol class="path ${cls}">${steps.map(([n, t]) => `<li><h3>${n}</h3><p>${t}</p></li>`).join('')}</ol>`;

/* ------------------------------------------------------------------ home */
const home = {
  slug: 'index', tone: 'orange',
  title: 'PrimeTEK SSC | Security & Defence Consultancy, Abuja',
  description: 'PrimeTEK Safety & Security Consultants helps organisations in Nigeria understand threats, manage risk and build stronger security: advisory, intelligence, protection, cyber, training.',
  body: `
    <section class="poster" data-poster>
      <div class="poster-mark" aria-hidden="true">
        ${photo('cut/eagle', { sizes: '(min-width: 900px) 52vw, 100vw', eager: true })}
      </div>
      <div class="wrap poster-in">
        <h1 class="display">Effective security begins with understanding the threat.</h1>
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
        <h2 class="display-2">Threats are faster, smarter and more unconventional than ever.</h2>
        <div class="statement-foot">
          <div class="prose">
            <p class="lead">PrimeTEK is built on proactive deterrence and systems-driven security: a strategic force multiplier for an era of dynamic, asymmetric threats.</p>
            <p class="lead">We help organisations, institutions and communities anticipate threats, manage risk and build stronger, more resilient security environments. That work rests on ${new Date().getFullYear() - site.since} years of defence expertise, across ${sectors.length} sectors and environments.</p>
          </div>
          ${button('about.html', 'About PrimeTEK', { kind: 'line' })}
        </div>
      </div>
    </section>

    <section class="ink system" aria-labelledby="system-title">
      <div class="wrap head-row">
        <h2 class="display-2" id="system-title">Security is a system, not a single solution.</h2>
        <p>Effective security requires an integrated system in which intelligence informs strategy, technology supports people, training strengthens capability and preparedness enables effective response.</p>
      </div>
      <div class="blades" data-blades>
        ${pillars.map((p, i) => `<article class="blade${i === 0 ? ' open' : ''}">
          <div class="blade-photo">${photo(p.photo, { sizes: '(min-width: 900px) 50vw, 100vw', pos: p.pos })}</div>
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
          <h2 class="display-2" id="path-title">From assessment to action.</h2>
          <p class="lead">Every engagement follows the same path. You can start at any point on it.</p>
          ${button(PDF, 'Capability statement (PDF)', { kind: 'line', ico: 'down', attrs: 'download' })}
        </div>
        ${path('path-tall')}
      </div>
    </section>

    <section class="band orange check-teaser" aria-labelledby="check-title">
      <div class="wrap split">
        <div>
          <h2 class="display-2" id="check-title">How exposed are you? Find out in three minutes.</h2>
          <p class="lead">Ten plain questions about your organisation. You get a picture of your strengths and gaps, and three things to do first. Nothing you answer leaves your browser.</p>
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
          <h2 class="display-2" id="sectors-title">Who we work for.</h2>
          <p>The risks change with the setting, so the plan does too.</p>
        </div>
        <ul class="sector-list">${sectors.map((s) => `<li><a href="sectors.html#${s.id}">${esc(s.name)}</a></li>`).join('')}</ul>
      </div>
    </section>

    <section class="band white" aria-labelledby="standards-title">
      <div class="wrap split">
        <h2 class="display-2" id="standards-title">Why PrimeTEK?</h2>
        <dl class="standards">${why.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      </div>
    </section>${brochure()}`,
};

/* -------------------------------------------------------------- services */
const serviceIndex = {
  slug: 'service', name: 'Services', section: 'services', crumbs: [],
  title: 'Security & Defence Services in Nigeria | PrimeTEK SSC',
  description: 'Ten security and defence services: advisory, risk assessment, intelligence, protective security, infrastructure protection, surveillance, cyber, training, emergency response, defence technology.',
  schema: [{ '@type': 'ItemList', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${site.url}${s.slug}.html` })) }],
  body: `${hero({ title: 'Services that work as one system.', here: 'Services', img: 'monitors', pos: '40% 40%',
    lead: 'Start with one service or combine several. Each is planned with the others in mind, so nothing works in isolation.',
    actions: button('exposure-check.html', 'Not sure where to start?', { kind: 'orange' }) + button(PDF, 'Capability statement', { kind: 'line', ico: 'down', attrs: 'download' }) })}
    <section class="band white">
      <div class="wrap">
        ${pillars.map((p) => `<div class="svc-group">
          <div class="svc-head"><h2 class="display-3">${p.name} ${p.verb}.</h2><p>${p.text}</p></div>
          <ul class="svc-list">${byPillar(p.id).map((s) => `
            <li><a href="${s.slug}.html"><span class="svc-photo">${photo(s.photo, { sizes: '220px', pos: s.pos })}</span><span class="svc-text"><strong>${esc(s.name)}</strong><span>${s.short}</span></span>${icon.arrow}</a></li>`).join('')}
          </ul>
        </div>`).join('\n        ')}
      </div>
    </section>`,
};

const servicePage = (s) => {
  const p = pillars.find((x) => x.id === s.pillar);
  const used = sectors.filter((x) => x.services.includes(s.slug));
  return {
    slug: s.slug, kind: 'service-detail', name: s.name, section: 'services', crumbs: [['Services', 'service.html']],
    title: `${s.name} | PrimeTEK SSC`, description: s.lead.length > 158 ? s.lead.slice(0, 155).replace(/\s\S*$/, '') + '…' : s.lead,
    schema: [{ '@type': 'Service', name: s.name, description: s.lead, serviceType: s.name, provider: { '@id': site.url + '#organization' }, areaServed: { '@type': 'Country', name: 'Nigeria' } }, faqSchema(s.faq)],
    closing: { title: 'Tell us what you are protecting.', text: 'A short brief is enough to start. Leave out anything sensitive; we will agree a safe way to share it.', href: `contact.html?service=${s.slug}`, label: 'Discuss this service' },
    body: `${hero({ title: esc(s.name), lead: s.lead, img: s.photo, pos: s.pos, trail: [['Services', 'service.html']], here: s.name,
      actions: button(`contact.html?service=${s.slug}`, 'Discuss this service', { kind: 'orange' }) })}
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">When to call us.</h2>
        <ul class="when">${s.when.map((w) => `<li>${w}</li>`).join('')}</ul>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap">
        <h2 class="display-2">What the work covers.</h2>
        <dl class="scope">${s.scope.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      </div>
    </section>
    <section class="band orange">
      <div class="wrap split">
        <h2 class="display-2">What you come away with.</h2>
        <ul class="outputs">${s.outputs.map((o) => `<li>${o}</li>`).join('')}</ul>
      </div>
    </section>
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">Common questions.</h2>
        ${faq(s.faq)}
      </div>
    </section>
    <section class="band ink">
      <div class="wrap split related">
        <div>
          <h2 class="display-3">Works well with</h2>
          <ul class="link-list">${s.related.map(service).map((r) => `<li><a href="${r.slug}.html">${esc(r.name)}${icon.arrow}</a></li>`).join('')}</ul>
        </div>
        <div>
          <h2 class="display-3">${used.length ? 'Often used by' : 'Part of'}</h2>
          <ul class="link-list">${used.length ? used.slice(0, 5).map((x) => `<li><a href="sectors.html#${x.id}">${esc(x.name)}${icon.arrow}</a></li>`).join('') : `<li><a href="service.html">${p.name}${icon.arrow}</a></li>`}</ul>
        </div>
      </div>
    </section>`,
  };
};

/* --------------------------------------------------------------- sectors */
const sectorsPage = {
  slug: 'sectors', name: 'Sectors', crumbs: [],
  title: 'Sectors We Protect | PrimeTEK SSC',
  description: 'Security planning for government, military, law enforcement, critical infrastructure, companies, schools, worship centres, executives and communities in Nigeria.',
  body: `${hero({ title: 'Different settings, different risks.', here: 'Sectors', img: 'patrol', pos: '30% 40%',
    lead: 'We adapt strategy to the risks, responsibilities and realities of each environment. Find yours below.' })}
    <section class="band white sectors">
      <div class="wrap sector-layout">
        <nav class="sector-nav" aria-label="Sectors" data-spy>${sectors.map((s) => `<a href="#${s.id}">${esc(s.name)}</a>`).join('')}</nav>
        <div>${sectors.map((s) => `
          <article class="sector" id="${s.id}">
            <h2 class="display-3">${esc(s.name)}</h2>
            <p class="lead">${s.text}</p>
            ${s.detail ? `<dl class="standards">${s.detail.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` : ''}
            <div class="sector-cols">
              <div><h3>Typical exposures</h3><ul>${s.risks.map((r) => `<li>${r}</li>`).join('')}</ul></div>
              <div><h3>Where we usually start</h3><ul class="plain-links">${s.services.map(service).map((v) => `<li><a href="${v.slug}.html">${esc(v.name)}</a></li>`).join('')}</ul></div>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </section>`,
};

/* ----------------------------------------------------------------- about */
const about = {
  slug: 'about', name: 'About', crumbs: [],
  title: 'About PrimeTEK SSC | Security & Defence Consultants, Abuja',
  description: 'PrimeTEK Safety & Security Consultants Ltd is a Nigerian security and defence solutions company working since 2012 across advisory, intelligence, technology, protection and training.',
  body: `${hero({ title: 'Securing people. Protecting assets. Strengthening resilience.', here: 'About', img: 'briefing', pos: '58% 40%',
    lead: 'PrimeTEK Safety &amp; Security Consultants Ltd is a security and defence solutions company, working from Abuja since 2012.' })}
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">A security partner built around intelligence and preparedness.</h2>
        <div class="prose">
          <p>Security challenges are becoming more complex. Organisations face physical threats, cyber risks, evolving criminal activity and weaknesses in critical infrastructure, often at the same time.</p>
          <p>Our approach rests on a simple principle: effective security begins with understanding the threat. We work closely with clients to understand their environment, identify vulnerabilities and assess risk. Then we develop practical measures for their specific needs.</p>
          <p>We bring together strategic consulting, intelligence, technology, surveillance, protective security, cybersecurity, training and emergency preparedness, so that each part supports the rest.</p>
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
        <div><h2 class="display-3">Our vision</h2><p class="lead"><strong>A safer, more secure and resilient future.</strong></p><p class="lead">We envision a future where organisations, institutions and communities are better prepared to understand, prevent and respond to security threats.</p></div>
        <div><h2 class="display-3">Our mission</h2><p class="lead"><strong>To deliver security solutions that make a difference.</strong></p><p class="lead">We provide professional, intelligent and technology-enabled solutions that help clients protect their people, assets, information and operations.</p></div>
      </div>
    </section>
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">What guides everything we do.</h2>
        <dl class="standards one">${guides.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap split">
        <div><h2 class="display-2">Top management.</h2></div>
        <div class="prose">
          <h3 class="display-3">Dr. Ese Okotie</h3>
          <p class="role">Chairman/Managing Director</p>
          <p>A seasoned entrepreneur, CEO, business consultant and security expert with decades of experience spanning civil and maritime construction, ICT, defence, energy and renewables, media, manufacturing, oil and gas, e-commerce, automotive, logistics, aviation and agriculture.</p>
          <p>An innovative and driven leader, he served as an Executive Board Member of K3 Solar (UK) and later as Managing Director of Sales Media Evolution (D-banner Africa), United Kingdom. The company delivered pioneering services to major clients, including Walt Disney, Virgin, Chrysler Dodge, BBC and Tesco.</p>
        </div>
      </div>
    </section>
    <section class="band white">
      <div class="wrap">
        <div class="head-row">
          <h2 class="display-2">Strategy on one side, capability on the other.</h2>
          <p>PrimeTEK is a group. Together, its companies help clients move from understanding a challenge to having the means to address it.</p>
        </div>
        <div class="group">
          <div class="group-a"><h3 class="display-3">PrimeTEK Safety &amp; Security Consultants</h3><p>The strategic foundation: advisory, intelligence, assessment, protection planning, cybersecurity, training and emergency preparedness.</p></div>
          <div class="group-b"><h3 class="display-3">PrimeTEK Multi Biz Solutions</h3><p>Specialised security and defence technologies, equipment, mobility solutions, unmanned systems and indigenous manufacturing.</p></div>
        </div>
      </div>
    </section>
    <section class="band ink">
      <div class="wrap">
        <div class="head-row">
          <h2 class="display-2">Research and development: the nucleus of our innovation.</h2>
          <p>We bridge the gap between theory and theatre, between conceptual security frameworks and functional, deployable technologies. The aim is indigenous security and defence capability for Nigeria.</p>
        </div>
        <dl class="scope two">${research.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
        <p class="after">${button('defence-technology-support.html', 'Defence technology support', { kind: 'line' })}</p>
      </div>
    </section>
    <section class="band white">
      <div class="wrap">
        <h2 class="display-2">How we work.</h2>
        ${path('path-grid')}
      </div>
    </section>
    <section class="band white">
      <div class="wrap split">
        <h2 class="display-2">The same standard on every engagement.</h2>
        <dl class="standards">${standards.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      </div>
    </section>${brochure()}`,
};

/* -------------------------------------------------------- exposure check */
const answers = [['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No'], ['unsure', 'Not sure']];
const check = {
  slug: 'exposure-check', name: 'Exposure check', crumbs: [], tone: 'orange', closing: false,
  title: 'Security Exposure Check: 10 Questions | PrimeTEK SSC',
  description: 'Answer ten plain questions to see where your organisation is strong, where it is exposed and what to do first. Free, private and done in your browser.',
  body: `
    <section class="check" data-check>
      <div class="wrap">
        <div class="check-intro">
          ${crumbs([], 'Exposure check')}
          <h1 class="display-2">How exposed are you?</h1>
          <p class="lead">Ten statements about your organisation. Answer honestly; nobody else sees this. Your answers stay in your browser.</p>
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
          <p class="note">This is a quick self-check, not a professional assessment. It shows where to look first. It can’t tell you how likely an attack is.</p>
        </div>
        <script type="application/json" id="check-data">${JSON.stringify({
          pillars: pillars.map(({ id, name }) => ({ id, name })),
          questions: questions.map(({ id, pillar, order, q, gap, first, service: s }) => ({ id, pillar, order, q, gap, first, slug: s, service: service(s).name })),
        }).replace(/</g, '\\u003c')}</script>
      </div>
    </section>`,
};

/* --------------------------------------------------------------- contact */
const field = (id, label, control, hint = '') => `<div class="field"><label for="${id}">${label}</label>${control}${hint ? `<p class="hint" id="${id}-hint">${hint}</p>` : ''}</div>`;
const contact = {
  slug: 'contact', name: 'Contact', crumbs: [], closing: false,
  title: 'Contact PrimeTEK SSC | Security Consultants in Abuja',
  description: 'Talk to PrimeTEK in Abuja about advisory, assessment, protection, cybersecurity or training. Call +234 806 840 0087 or send a short brief.',
  body: `
    <section class="contact">
      <div class="contact-side ink">
        ${crumbs([], 'Contact')}
        <h1 class="display-2">Tell us what you are protecting.</h1>
        <dl class="contact-list">
          <div><dt>Call</dt><dd><a href="tel:${site.tel}">${site.phone}</a></dd></div>
          <div><dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
          <div><dt>Office</dt><dd>${site.city}</dd></div>
        </dl>
        <div class="contact-next">
          <h2 class="display-3">What happens next</h2>
          <ol><li>We read your brief and contact you to understand the situation.</li><li>We agree how to share anything sensitive safely.</li><li>You get a proposed scope before any work starts.</li></ol>
        </div>
        <p class="alert">If life is in danger, call <a href="tel:112">112</a>, Nigeria’s emergency number. This form is not monitored for emergencies.</p>
      </div>
      <div class="contact-main white">
        <form id="brief" data-endpoint="${esc(site.formEndpoint)}" data-email="${site.email}" novalidate>
          <h2 class="display-3">Send a short brief</h2>
          <p class="hint">Please leave out passwords, guard schedules, locations of valuables or anything else sensitive.</p>
          <div class="attached" data-attached hidden><p><strong>Your exposure check is attached.</strong> <span data-attached-text></span></p><button type="button" class="text-btn" data-detach>Remove</button></div>
          <div class="fields">
            ${field('name', 'Your name', '<input id="name" name="name" autocomplete="name" required>')}
            ${field('organisation', 'Organisation <span>(optional)</span>', '<input id="organisation" name="organisation" autocomplete="organization">')}
            ${field('email', 'Email', '<input id="email" name="email" type="email" autocomplete="email" required>')}
            ${field('phone', 'Phone <span>(optional)</span>', '<input id="phone" name="phone" type="tel" autocomplete="tel">')}
            ${field('service', 'What do you need?', `<select id="service" name="service"><option value="">Not sure yet</option>${services.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</select>`)}
            ${field('sector', 'Your sector', `<select id="sector" name="sector"><option value="">Choose one</option>${sectors.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}<option value="other">Something else</option></select>`)}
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
};

/* --------------------------------------------------------------- privacy */
const privacy = {
  slug: 'privacy', name: 'Privacy', crumbs: [], closing: false,
  title: 'Privacy | PrimeTEK SSC', description: 'What the PrimeTEK website does and does not do with your information.',
  body: `
    <section class="band white first">
      <div class="wrap split">
        <div>${crumbs([], 'Privacy')}<h1 class="display-2">Privacy, in plain terms.</h1></div>
        <div class="prose">
          <h2>This website</h2>
          <p>The site sets no cookies and has no analytics, advertising or tracking scripts. Fonts and images come from our own server. Like most web servers, ours may keep standard technical logs, such as IP address and time of visit, for security and troubleshooting.</p>
          <h2>The exposure check</h2>
          <p>Your answers are worked out in your browser. We never see them unless you choose “Send this to PrimeTEK” and then submit the contact form. They are cleared when you close the tab.</p>
          <h2>When you contact us</h2>
          <p>We receive what you put in your message: your name, contact details and what you tell us about your situation. We use it to reply, to discuss your needs and to prepare a proposal if you ask for one. We do not sell it.</p>
          <p>Please don’t send sensitive security details through the website. We will agree a safer way with you first.</p>
          <h2>Your rights</h2>
          <p>Under the Nigeria Data Protection Act 2023 you can ask what personal data we hold about you, and ask us to correct or delete it. Write to <a href="mailto:${site.email}">${site.email}</a>. You can also complain to the Nigeria Data Protection Commission.</p>
        </div>
      </div>
    </section>`,
};

const notFound = {
  slug: '404', tone: 'orange', noindex: true, closing: false,
  title: 'Page not found | PrimeTEK SSC', description: 'This page has moved or no longer exists.',
  body: `
    <section class="lost">
      <svg class="closing-mark" viewBox="0 0 2186 2442" aria-hidden="true"><use href="assets/img/logo/mark.svg#mark"/></svg>
      <div class="wrap">
        <h1 class="display">Nothing here, and we looked.</h1>
        <p class="lead">The page may have moved. These should get you back on track.</p>
        <div class="actions">${button('./', 'Home', { kind: 'ink' })}${button('service.html', 'Services', { kind: 'line' })}${button('contact.html', 'Contact', { kind: 'line' })}</div>
      </div>
    </section>`,
};

export const pages = [home, serviceIndex, ...services.map(servicePage), sectorsPage, about, check, contact, privacy, notFound];
