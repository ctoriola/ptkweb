// Turns the files in content/ into the values the templates use.
//
// Every string is HTML-escaped here, once, on the way in. Templates can then print any value safely,
// and nothing typed in the CMS can become markup. Use plain() where the raw text is needed (JSON).
//
// No Node APIs in this file: the build, the CMS server and the live preview in the browser all use it.
import { config } from './config.mjs';
import { richText } from './richtext.mjs';

export const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const plain = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
export const plainDeep = (v) => typeof v === 'string' ? plain(v) : Array.isArray(v) ? v.map(plainDeep)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plainDeep(x)])) : v;

export let site, pillars, steps, services, sectors, questions, page, media, documents, posts, custom, now;

const inOrder = (map, order = []) => [...order.filter((id) => map[id]), ...Object.keys(map).filter((id) => !order.includes(id)).sort()];

// raw: { 'settings': {...}, 'pages/home': {...}, 'services/<slug>': {...}, ... }
export function setContent(raw, { date = new Date() } = {}) {
  now = date;
  const group = (name) => Object.fromEntries(Object.entries(raw).filter(([k]) => k.startsWith(name + '/')).map(([k, v]) => [k.slice(name.length + 1), v]));
  const s = raw.settings;
  const counts = { years: date.getFullYear() - s.since, sectors: Object.keys(group('sectors')).length, services: Object.keys(group('services')).length,
    questions: raw['pages/exposure-check'].questions.length, phone: s.phone, email: s.email, city: s.city };
  const fill = (t) => t.replace(/\{(\w+)\}/g, (m, k) => counts[k] ?? m);
  const isDoc = (v) => v && typeof v === 'object' && v.type === 'doc';
  media = Object.fromEntries(Object.values(group('media')).map((m) => [m.name, m]));
  const clean = (v) => typeof v === 'string' ? escape(fill(v)) : Array.isArray(v) ? v.map(clean)
    : isDoc(v) ? { html: richText(v, { fill, media }), text: docText(v, fill) }
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
  const get = (key) => clean(raw[key]);

  site = { ...get('settings'), ...config, tel: '+' + s.phone.replace(/\(0\)/g, '').replace(/\D/g, '') };
  pillars = get('pillars').items;
  steps = get('steps').items;
  const all = (name, order) => inOrder(group(name), order).map((id) => ({ slug: id, ...get(`${name}/${id}`) }));
  services = all('services', raw.order.services);
  sectors = all('sectors', raw.order.sectors);
  documents = Object.fromEntries(Object.entries(group('documents')).map(([id, d]) => [id, { ...clean(d), size: (d.bytes / 1e6).toFixed(1) }]));
  page = Object.fromEntries(Object.keys(group('pages')).map((id) => [id, get('pages/' + id)]));
  questions = page['exposure-check'].questions;
  const today = date.toISOString().slice(0, 10);
  posts = all('posts').filter((p) => p.date <= today).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  custom = all('custom');
}

export const docText = (doc, fill = (x) => x) => {
  const walk = (n) => n.type === 'text' ? fill(n.text) : (n.content ?? []).map(walk).join(n.type === 'doc' || /List$/.test(n.type) ? ' ' : '');
  return walk(doc).replace(/\s+/g, ' ').trim();
};
export const paragraphs = (text, cls = '') => text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => `<p${cls ? ` class="${cls}"` : ''}>${t.replace(/\n/g, '<br>')}</p>`);
export const service = (slug) => services.find((s) => s.slug === slug) ?? (() => { throw new Error('Unknown service: ' + slug); })();
export const byPillar = (id) => services.filter((s) => s.pillar === id);
