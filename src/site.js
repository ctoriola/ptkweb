// PrimeTEK site behaviour. No libraries. Every feature is optional: pages read
// fully without it.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { // storage can be blocked; the site must not care
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* private mode */ } },
};
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

$$('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });

/* header: takes the hero's colour, turns black once the hero has gone */
{
  const header = $('[data-header]'), first = $('main > section');
  if (header && first && document.body.classList.contains('tone-orange')) {
    new IntersectionObserver(([e]) => header.classList.toggle('past', !e.isIntersecting), { rootMargin: '-77px 0px 0px' }).observe(first);
  }
  const item = $('.has-panel'), toggle = $('.panel-toggle');
  const open = (on) => { item.classList.toggle('open', on); toggle.setAttribute('aria-expanded', on); };
  toggle.addEventListener('click', () => open(!item.classList.contains('open')));
  item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && item.classList.contains('open')) { open(false); toggle.focus(); } });
  document.addEventListener('click', (e) => { if (!item.contains(e.target)) open(false); });

  const menu = $('#menu'), burger = $('.burger');
  burger.addEventListener('click', () => { menu.showModal(); burger.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; });
  menu.addEventListener('close', () => { burger.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; });
  $('.menu-close').addEventListener('click', () => menu.close());
  $$('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));
}

/* home poster: five views through the eagle */
{
  const poster = $('[data-poster]');
  if (poster) {
    const imgs = $$('.poster-window img', poster), tabs = $$('[data-view]', poster), bar = $('.ticker', poster), pause = $('[data-pause]', poster);
    let at = 0, timer = 0, paused = calm, seen = true;
    const run = () => {
      clearTimeout(timer);
      const go = !paused && seen && !document.hidden;
      bar.classList.toggle('running', go);
      if (go) timer = setTimeout(() => show((at + 1) % imgs.length), 5000);
    };
    const show = (i) => {
      at = i;
      imgs[i].loading = 'eager'; imgs[(i + 1) % imgs.length].loading = 'eager';
      imgs.forEach((im, n) => im.classList.toggle('on', n === i));
      tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === i));
      const strip = $('.ticker-in', poster);
      if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: tabs[i].offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
      run();
    };
    const setPaused = (p) => { paused = p; pause.setAttribute('aria-pressed', p); pause.firstChild.textContent = p ? 'Play' : 'Pause'; run(); };
    tabs.forEach((t, i) => t.addEventListener('click', () => { setPaused(true); show(i); }));
    pause.addEventListener('click', () => setPaused(!paused));
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(poster);
    setPaused(paused);
    if (!calm && matchMedia('(hover: hover)').matches) {
      const win = $('.poster-window', poster);
      poster.addEventListener('pointermove', (e) => {
        win.style.setProperty('--px', `${(0.5 - e.clientX / innerWidth) * 2.4}%`);
        win.style.setProperty('--py', `${(0.5 - e.clientY / innerHeight) * 2.4}%`);
      }, { passive: true });
    }
  }
}

/* blades */
{
  const blades = $$('.blade');
  blades.forEach((b) => $('button', b).addEventListener('click', () => {
    const closeSelf = b.classList.contains('open') && innerWidth < 1100;
    blades.forEach((x) => { const on = x === b && !closeSelf; x.classList.toggle('open', on); $('button', x).setAttribute('aria-expanded', on); });
  }));
}

/* sectors: mark the one being read */
{
  const nav = $('[data-spy]');
  if (nav) {
    const links = Object.fromEntries($$('a', nav).map((a) => [a.hash.slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) Object.values(links).forEach((a) => a.classList.toggle('on', a === links[e.target.id])); }), { rootMargin: '-30% 0px -65%' });
    $$('.sector').forEach((s) => io.observe(s));
  }
}

/* exposure check */
{
  const root = $('[data-check]');
  if (root) {
    const { pillars, questions } = JSON.parse($('#check-data').textContent);
    const form = $('.q-form', root), result = $('[data-result]', root), intro = $('.check-intro', root);
    const sets = $$('.q', root), back = $('[data-back]', root), dots = $$('.q-progress i', root);
    const points = { yes: 2, partly: 1, no: 0, unsure: 0 }, words = { yes: 'Yes', partly: 'Partly', no: 'No', unsure: 'Not sure' };
    let saved = store.get('check') || {}, at = 0, locked = false;

    // The home page asks question one and sends the answer in the address.
    const given = new URLSearchParams(location.search);
    questions.forEach((q) => { if (given.get(q.id) in points) saved = { [q.id]: given.get(q.id) }; });
    if (location.search) history.replaceState(null, '', location.pathname);

    const show = (i, focus) => {
      at = i; locked = false;
      sets.forEach((s, n) => s.classList.toggle('now', n === i));
      dots.forEach((d, n) => d.classList.toggle('done', n <= i));
      back.hidden = i === 0;
      const input = $('input:checked', sets[i]) || $('input', sets[i]);
      if (focus) input.focus({ preventScroll: true });
    };
    const answer = (value) => {
      if (locked) return;
      locked = true;
      saved[questions[at].id] = value; store.set('check', saved);
      $(`input[value=${value}]`, sets[at]).checked = true;
      setTimeout(() => (at + 1 < questions.length ? show(at + 1, true) : finish()), calm ? 0 : 220);
    };
    const finish = () => {
      const scores = pillars.map((p) => { const mine = questions.filter((q) => q.pillar === p.id); return { ...p, v: mine.reduce((t, q) => t + points[saved[q.id]], 0) / (mine.length * 2) }; });
      const total = questions.reduce((t, q) => t + points[saved[q.id]], 0);
      const gaps = questions.filter((q) => points[saved[q.id]] < 2).sort((a, b) => points[saved[a.id]] - points[saved[b.id]] || a.order - b.order);
      const unsure = questions.filter((q) => saved[q.id] === 'unsure').length;
      const level = total >= 17 ? ['You have strong foundations.', 'Most of the basics are in place. The work now is testing them and keeping them current.']
        : total >= 11 ? ['A good base, with real gaps.', 'You have done some of the work. The gaps below are where a problem would find you first.']
        : total >= 5 ? ['You are more exposed than you should be.', 'Several basics are missing. The good news is that the first fixes are quick and cheap.']
        : ['You are relying on luck.', 'Almost nothing is in place yet. Start with the three steps below; you can take all of them this month.'];
      $('[data-verdict]', root).textContent = level[0];
      $('[data-summary]', root).textContent = `${level[1]} You scored ${total} out of ${questions.length * 2}.${unsure ? (unsure === 1 ? ' You were not sure about one answer. It counts as a gap until you know.' : ` You were not sure about ${unsure} answers. They count as gaps until you know.`) : ''}`;
      const label = (v) => (v === 1 ? 'In place' : v >= .5 ? 'Partly' : v > 0 ? 'Weak' : 'Missing');
      const chart = $('[data-chart]', root);
      chart.replaceChildren(...scores.map((s) => { const bar = el('i'); bar.style.setProperty('--v', `${Math.max(3, s.v * 100)}%`); return el('div', {}, bar, el('span', {}, s.name, el('small', { textContent: label(s.v) }))); }));
      chart.setAttribute('aria-label', scores.map((s) => `${s.name}: ${label(s.v)}`).join('. '));
      const top = gaps.slice(0, 3);
      $('[data-first-title]', root).textContent = top.length ? (top.length === 1 ? 'Do this first' : 'Do these first') : 'Nothing urgent. Keep testing it.';
      $('[data-priorities]', root).replaceChildren(...top.map((q) => el('li', {}, el('h4', { textContent: q.gap }), el('p', { textContent: q.first }), el('a', { href: `${q.slug}.html`, textContent: q.service }))));
      store.set('check-result', { score: `${total}/${questions.length * 2}`, verdict: level[0], service: top[0]?.slug || '', text: [`Exposure check: ${total}/${questions.length * 2}. ${level[0]}`, ...questions.map((q) => `- ${words[saved[q.id]]}: ${q.q}`)].join('\n') });
      form.hidden = true; intro.hidden = true; result.hidden = false; scrollTo(0, 0); result.focus({ preventScroll: true });
    };

    form.classList.add('stepping');
    questions.forEach((q, i) => { if (saved[q.id]) $(`input[value=${saved[q.id]}]`, sets[i]).checked = true; });
    // A click or Enter/Space answers; arrow keys only move between the choices.
    sets.forEach((s) => {
      $$('label', s).forEach((l) => l.addEventListener('click', (e) => { if (e.target.tagName === 'INPUT' && e.detail === 0 && e.isTrusted && !e.pointerType) return; if (e.target.tagName !== 'INPUT') { e.preventDefault(); answer($('input', l).value); } }));
      s.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('input')) { e.preventDefault(); answer(e.target.value); } });
    });
    document.addEventListener('keydown', (e) => { if (!form.hidden && !e.metaKey && !e.ctrlKey && !e.altKey && '1234'.includes(e.key) && !$('#menu').open) answer(Object.keys(points)[e.key - 1]); });
    back.addEventListener('click', () => show(at - 1, true));
    $('[data-print]', root).addEventListener('click', () => print());
    $('[data-restart]', root).addEventListener('click', () => { saved = {}; store.del('check'); store.del('check-result'); form.reset(); form.hidden = false; intro.hidden = false; result.hidden = true; show(0); scrollTo(0, 0); });
    const next = questions.findIndex((q) => !saved[q.id]);
    if (next === -1) finish(); else show(next);
    if (next > 0) sets[next].scrollIntoView({ block: 'center' });
  }
}

/* contact brief */
{
  const form = $('#brief');
  if (form) {
    const query = new URLSearchParams(location.search), sent = $('[data-sent]'), error = $('[data-error]'), attached = $('[data-attached]');
    const pick = (name) => { const v = query.get(name); if (v && [...form.elements[name].options].some((o) => o.value === v)) form.elements[name].value = v; };
    pick('service'); pick('sector');
    let check = query.get('from') === 'check' ? store.get('check-result') : null;
    if (check) {
      attached.hidden = false; $('[data-attached-text]').textContent = `Score ${check.score}.`;
      if (check.service && !form.elements.service.value) form.elements.service.value = check.service;
      $('[data-detach]').addEventListener('click', () => { check = null; attached.hidden = true; });
    }
    const chosen = (name) => { const s = form.elements[name]; return s.value ? s.selectedOptions[0].text : ''; };
    const say = (title, text, body) => {
      $('[data-sent-title]').textContent = title; $('[data-sent-text]').textContent = text;
      $('[data-sent-copy]').hidden = !body; $('[data-sent-body]').textContent = body || '';
      form.hidden = true; sent.hidden = false; sent.focus(); sent.scrollIntoView({ block: 'nearest' });
    };
    form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); error.hidden = true; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = [...form.elements].filter((f) => f.willValidate && !f.checkValidity());
      if (bad.length) {
        bad.forEach((f) => f.setAttribute('aria-invalid', 'true'));
        const names = { name: 'your name', email: bad.find((f) => f.id === 'email')?.value ? 'an email address that works' : 'your email', message: 'a line about what is going on' };
        error.textContent = `Please add ${bad.map((f) => names[f.id]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`; error.hidden = false; bad[0].focus();
        return;
      }
      const f = Object.fromEntries(new FormData(form)), rows = [['Name', f.name], ['Organisation', f.organisation], ['Email', f.email], ['Phone', f.phone], ['Need', chosen('service')], ['Sector', chosen('sector')], ['Timing', f.timing]].filter(([, v]) => v);
      const body = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${f.message}${check ? `\n\n${check.text}` : ''}`;
      const subject = `Website brief from ${f.organisation || f.name}`;
      const { endpoint, email } = form.dataset;
      if (endpoint) {
        const btn = $('[type=submit]', form); btn.disabled = true;
        try {
          const r = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ ...f, service: chosen('service'), sector: chosen('sector'), subject, exposureCheck: check?.text || '' }) });
          if (!r.ok) throw new Error(r.status);
          say('Your brief is with us.', `We will reply to ${f.email}.`); return;
        } catch { btn.disabled = false; say('We could not send that.', `Your message is safe below. Copy it and email it to ${email}, or call us.`, body); return; }
      }
      location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say('One more step: press send in your email app.', `Your message should now be open there, addressed to ${email}. If nothing opened, copy it from here and email it to us.`, body);
    });
    $('[data-edit]').addEventListener('click', () => { sent.hidden = true; form.hidden = false; });
    $('[data-copy]').addEventListener('click', async (e) => {
      const label = $('span', e.currentTarget), pre = $('[data-sent-body]');
      try { await navigator.clipboard.writeText(pre.textContent); label.textContent = 'Copied'; }
      catch { getSelection().selectAllChildren(pre); label.textContent = 'Selected. Now copy it'; }
      setTimeout(() => { label.textContent = 'Copy message'; }, 2500);
    });
  }
}
