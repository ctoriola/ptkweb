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

/* home poster: five lines */
{
  const poster = $('[data-poster]');
  if (poster) {
    const says = $$('.says p', poster), tabs = $$('[data-view]', poster), bar = $('.ticker', poster), pause = $('[data-pause]', poster);
    let at = 0, timer = 0, paused = calm, seen = true;
    const run = () => {
      clearTimeout(timer);
      const go = !paused && seen && !document.hidden;
      bar.classList.toggle('running', go);
      if (go) timer = setTimeout(() => show((at + 1) % says.length), 5000);
    };
    const show = (i) => {
      at = i;
      says.forEach((p, n) => p.classList.toggle('on', n === i));
      tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === i));
      const strip = $('.ticker-in', poster);
      if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: tabs[i].offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
      run();
    };
    const setPaused = (p) => { paused = p; pause.setAttribute('aria-pressed', p); pause.firstChild.textContent = p ? 'Play' : 'Pause'; run(); };
    tabs.forEach((t, i) => t.addEventListener('click', () => { setPaused(true); show(i); }));
    pause.addEventListener('click', () => { setPaused(!paused); poster.toggleAttribute('data-still', paused); }); // the eagle rests too
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(poster);
    setPaused(paused);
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

/* the eagle: blinks once when it is seen and once on the first scroll. After that it never shuts its
   eye; every few seconds it focuses, the iris closing in on the white P like a lens. */
let pupil = null; // the P, lifted off the picture so it can move; the mouse steers it below
{
  const mark = $('.poster-mark');
  if (mark && !calm && mark.animate) {
    const pic = (name) => el('img', { alt: '', src: `assets/img/cut/${name}.webp` });
    const base = pic('eagle-eye'), iris = pic('eagle-eye'), lid = pic('eagle-lid');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    p.setAttribute('viewBox', '0 0 2186 2442'); p.innerHTML = '<use href="assets/img/logo/mark.svg#mark"/>';
    const eye = el('span', { className: 'eye' }, base, el('span', { className: 'iris' }, iris), p), box = el('span', { className: 'lid' }, lid); // the box is what gets watched: a clipped picture counts as out of sight
    const at = (y) => `ellipse(85% 100% at 50% ${y}%)`; // the lid's lower edge is curved
    let timer = 0, seen = false, last = 0, met = false;
    const still = () => !seen || document.hidden || mark.parentNode.hasAttribute('data-still');
    const next = (ms) => { clearTimeout(timer); timer = setTimeout(met ? focus : blink, ms); };
    const blink = () => {
      if (!still()) {
        met = true; last = performance.now();
        lid.animate([{ clipPath: at(-100), easing: 'ease-in' }, { clipPath: at(8), offset: .28 }, { clipPath: at(8), offset: .46, easing: 'ease-out' }, { clipPath: at(-100) }], 360);
      }
      next(1500);
    };
    const focus = () => {
      if (!still()) {
        // in quickly, a touch too far, settle, hold, then let go
        const lens = (from, over, to) => [{ ...from, easing: 'cubic-bezier(.5, 0, .2, 1)' }, { ...over, offset: .16, easing: 'ease-in-out' }, { ...to, offset: .26 }, { ...to, offset: .7, easing: 'ease-in-out' }, from];
        p.animate(lens({ scale: 1 }, { scale: .78 }, { scale: .83 }), 1900);
        iris.animate(lens({ scale: 1, filter: 'brightness(1)' }, { scale: 1.2, filter: 'brightness(1.4)' }, { scale: 1.15, filter: 'brightness(1.28)' }), 1900);
      }
      next(4200 + Math.random() * 1800);
    };
    Promise.all([$('img', mark), base, iris, lid].map((i) => i.decode())).then(() => {
      mark.append(eye, box); pupil = { x: 0, y: 0, node: p, eye };
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) next(900); else clearTimeout(timer); }, { threshold: .5 }).observe(box);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && seen) next(900); });
      addEventListener('scroll', function first() {
        if (!seen) return;
        removeEventListener('scroll', first);
        if (performance.now() - last > 450) { [p, iris].forEach((n) => n.getAnimations().forEach((a) => a.cancel())); blink(); }
      }, { passive: true });
    }).catch(() => { /* the picture stays as it was */ });
  }
}

/* the ring from the logo follows the mouse, and the eagle on the home page looks at it.
   Only for a real mouse, and never for people who asked for less motion or more contrast. */
if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(forced-colors: active), (prefers-contrast: more)').matches) {
  const root = document.documentElement, svg = (tag, props, ...kids) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(props).forEach(([k, v]) => n.setAttribute(k, v)); n.append(...kids); return n; };
  // The dot is a cursor picture (site.css), so it never lags. The ring is drawn here.
  const looks = { rest: { r: 21, block: 5.5, gap: 0, tick: 1 }, link: { r: 16, block: 6, gap: 3.5, tick: 0 }, photo: { r: 38, block: 0, gap: 0, tick: 0 }, photoLink: { r: 28, block: 0, gap: 0, tick: 0 } }; // plain over photos: they show people, and this must never look like a gun sight
  const halo = svg('circle', { class: 'halo' }), hoop = svg('circle', {});
  const blocks = [0, 90, 180, 270].map((a) => svg('path', { transform: `rotate(${a})` })), ticks = [45, 135, 225, 315].map((a) => svg('path', { transform: `rotate(${a})` }));
  const ring = el('div', { className: 'ring' }, svg('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, halo, hoop, ...blocks, ...ticks));
  const draw = ({ r, block, gap, tick }) => {
    halo.setAttribute('r', r); hoop.setAttribute('r', r);
    const top = gap - r, end = top + block; // four blocks on the hoop; they move in when it locks on
    blocks.forEach((b) => { b.setAttribute('d', `M-3.200 ${top}L3.200 ${top}L1.900 ${end}L-1.900 ${end}Z`); b.style.opacity = Math.min(1, block / 3); });
    ticks.forEach((t) => { t.setAttribute('d', `M-.9 ${-r}L.9 ${-r}L0 ${-r + 7.5 * tick}Z`); t.style.opacity = tick; });
  };

  let mouse = null;
  // What the mouse is over: a link, a photo or neither, and whether that surface is orange.
  const orange = (c) => { const [r, g, b, a = 1] = (c.match(/[\d.]+/g) || []).map(Number); return a < .5 ? null : r > 200 && g > 60 && g < 150 && b < 80; };
  const onOrange = (n) => {
    if (n.closest('.path-tall li, .answers button')) return true; // these turn orange under the mouse
    const blade = n.closest('.blade.open');
    if (blade && innerWidth >= 1100) { // its orange part: a share of the width, leaning 12 degrees
      const b = blade.getBoundingClientRect(), share = blade.matches(':first-child') ? .68 : .62;
      return mouse.x < b.left + (b.bottom - mouse.y) * .2126 + blade.offsetWidth * share;
    }
    for (; n && n !== document; n = n.parentElement) {
      if (n.tagName === 'IMG') return false;
      const own = orange(getComputedStyle(n, n.matches('.btn') ? '::before' : null).backgroundColor); // a button's colour is on its slanted shape
      if (own !== null) return own;
    }
    return false;
  };
  const read = (n) => {
    const label = n.closest('label'), field = n.closest('input, textarea, select');
    const link = n.closest('a[href], button, summary') || (label && /radio|checkbox/.test(label.control?.type));
    ring.classList.toggle('off', !!field && !/radio|checkbox/.test(field.type));
    const lit = onOrange(n), pictured = n.closest('.blade:not(.open)') || (link && link !== true && $('img', link));
    root.classList.toggle('on-orange', lit);
    return link ? (pictured ? looks.photoLink : looks.link) : n.tagName === 'IMG' && !lit ? looks.photo : looks.rest;
  };

  let now = null, want = looks.rest, over = null, frame = 0, last = 0, press = 0, stale = false;
  const step = (t) => {
    const ms = Math.max(1, Math.min(50, t - last)), k = (speed) => 1 - Math.exp(-ms / speed); // the same feel at any refresh rate
    last = t; frame = 0;
    if (stale) { stale = false; const n = document.elementFromPoint(mouse.x, mouse.y); if (n) { over = n; want = read(n); } }
    let moving = false;
    const ease = (o, key, to, speed, near) => { const d = to - o[key]; if (Math.abs(d) < near) o[key] = to; else { o[key] += d * k(speed); moving = true; } };
    ease(now, 'x', mouse.x, 55, .1); ease(now, 'y', mouse.y, 55, .1);
    for (const key in want) ease(now, key, want[key], 70, .02);
    if (press > 0) { press = Math.max(0, press - ms / 260); moving = true; }
    ring.style.transform = `translate(${now.x}px, ${now.y}px)`;
    draw(press ? { ...now, r: now.r * (1 - .28 * Math.sin(press * Math.PI)) } : now);
    if (pupil) {
      const b = pupil.eye.getBoundingClientRect(), dx = mouse.x - (b.left + b.width / 2), dy = mouse.y - (b.top + b.height / 2), far = Math.hypot(dx, dy) || 1;
      if (b.bottom > 0) {
        const pull = Math.min(1, far / (b.width * 1.6)); // eases to the middle as the mouse reaches the eye
        ease(pupil, 'x', dx / far * pull, 130, .002); ease(pupil, 'y', dy / far * pull, 130, .002);
        pupil.node.style.transform = `translate(${pupil.x * 21}%, ${pupil.y * 13}%) scale(${1 - Math.abs(pupil.x) * .09}, ${1 - Math.abs(pupil.y) * .07})`;
      }
    }
    if (moving) go();
  };
  function go() { if (!frame && mouse) { frame = requestAnimationFrame(step); } }
  const hide = () => { ring.classList.remove('on'); };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return hide();
    mouse = { x: e.clientX, y: e.clientY };
    if (!now) { now = { ...mouse, ...looks.rest }; root.classList.add('aim'); }
    else if (!ring.classList.contains('on')) Object.assign(now, mouse); // appear where the mouse is
    const home = $('dialog[open]') || document.body; // the phone menu covers everything else
    if (ring.parentNode !== home) home.append(ring);
    ring.classList.add('on');
    if (e.target !== over || e.target.closest?.('.blade.open')) { over = e.target; want = read(over.closest ? over : document.body); }
    if (!frame) last = performance.now();
    go();
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && now) { press = 1; go(); } }, { passive: true });
  const again = () => { if (mouse) { stale = true; go(); } }; // the page may have changed under the mouse
  document.addEventListener('click', again); document.addEventListener('transitionend', (e) => { if (!ring.contains(e.target)) again(); });
  addEventListener('scroll', again, { passive: true });
  root.addEventListener('pointerleave', hide);
  addEventListener('blur', hide);
}
