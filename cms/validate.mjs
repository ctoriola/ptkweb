// Checks one entry against the schema, and the whole site against itself.
import { collections, locate, PILLARS, entryTitle } from './schema.mjs';
import { safeHref, NODES, MARKS } from '../src/richtext.mjs';
import { RESERVED } from '../src/pages.mjs';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;

// Returns { data, errors }. data holds only known fields, in schema order. With draft: true, empty and
// overlong text is allowed so half-finished work can be saved; wrong types never are.
export function checkEntry(key, input, { draft = false } = {}) {
  const errors = [], at = locate(key);
  if (!at) return { data: null, errors: [{ path: '', message: 'Unknown entry.' }] };
  const fail = (path, message, hard = false) => { if (hard || !draft) errors.push({ path, message }); };

  const string = (f, v, path) => {
    if (typeof v !== 'string') { fail(path, 'This should be text.', true); return ''; }
    if (v.length > 20000 || CONTROL.test(v)) { fail(path, 'This contains characters that can’t be used.', true); return ''; }
    v = v.replace(/\r\n?/g, '\n').trim();
    if (f.type !== 'area') v = v.replace(/\s*\n\s*/g, ' ');
    if (!v && f.required) fail(path, `${f.label} is empty.`);
    if (f.max && v.length > f.max) fail(path, `${f.label} is ${v.length - f.max} characters too long.`);
    return v;
  };
  const rich = (n, path, depth = 0) => {
    if (!isObj(n) || !NODES.includes(n.type) || depth > 12) { fail(path, 'The text contains something the site can’t show.', true); return null; }
    if (n.type === 'text') {
      if (typeof n.text !== 'string' || CONTROL.test(n.text)) { fail(path, 'The text contains characters that can’t be used.', true); return null; }
      const marks = (Array.isArray(n.marks) ? n.marks : []).filter((m) => MARKS.includes(m?.type)).map((m) => m.type === 'link' ? { type: 'link', attrs: { href: String(m.attrs?.href ?? '') } } : { type: m.type });
      for (const m of marks) if (m.type === 'link' && !safeHref(m.attrs.href.replace(/\{\w+\}/g, 'x'))) fail(path, `The link “${m.attrs.href.slice(0, 60)}” isn’t a valid address.`, true);
      return { type: 'text', text: n.text, ...(marks.length ? { marks } : {}) };
    }
    const out = { type: n.type };
    if (n.type === 'heading') out.attrs = { level: n.attrs?.level === 3 ? 3 : 2 };
    if (n.type === 'photo') out.attrs = { name: String(n.attrs?.name ?? ''), alt: String(n.attrs?.alt ?? '').slice(0, 200), caption: String(n.attrs?.caption ?? '').slice(0, 200) };
    if (Array.isArray(n.content)) out.content = n.content.map((c) => rich(c, path, depth + 1)).filter(Boolean);
    return out;
  };
  const hasText = (n) => n.type === 'text' ? /\S/.test(n.text) : n.type === 'photo' || (n.content ?? []).some(hasText);

  const field = (f, v, path) => {
    switch (f.type) {
      case 'text': case 'area': return string(f, v ?? '', path);
      case 'email': { const s = string(f, v ?? '', path); if (s && !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(s)) fail(path, 'Enter a full email address.'); return s; }
      case 'phone': { const s = string(f, v ?? '', path); if (s && (!/^\+[\d\s()-]+$/.test(s) || s.replace(/\D/g, '').length < 8)) fail(path, 'Start with + and the country code, for example +234 (0) 806 840 0087.'); return s; }
      case 'href': { const s = string(f, v ?? '', path); if (s && !safeHref(s)) fail(path, 'Enter a full web address, or a page on this site such as contact.html.', true); return s; }
      case 'date': { const s = string(f, v ?? '', path); if (s && (!/^\d{4}-\d\d-\d\d$/.test(s) || Number.isNaN(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s)) fail(path, 'Choose a date.', true); return s; }
      case 'number': { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; if (typeof n !== 'number' || !Number.isFinite(n) || !Number.isInteger(n)) { fail(path, `${f.label} should be a whole number.`, true); return f.min ?? 0; } if (n < f.min || n > f.max) fail(path, `${f.label} should be between ${f.min} and ${f.max}.`); return n; }
      case 'bool': return v === true;
      case 'select': if (!Object.hasOwn(f.options, v)) fail(path, `Choose a ${f.label.toLowerCase()}.`, true); return v;
      case 'pillar': case 'pillarId': if (!PILLARS.includes(v)) fail(path, 'Choose one of the five parts.', true); return v;
      case 'id': { const s = String(v ?? ''); if (!/^[a-z0-9-]{1,40}$/.test(s)) fail(path, 'This item has no valid reference.', true); return s; }
      case 'ref': { const s = String(v ?? ''); if (!s) fail(path, `Choose: ${f.label.toLowerCase()}.`); else if (!locate(`${f.to}/${s}`)) fail(path, 'Unknown choice.', true); return s; }
      case 'refs': case 'order': { if (!Array.isArray(v) || v.some((x) => !locate(`${f.to}/${x}`))) { fail(path, 'Unknown choice.', true); return []; } const u = [...new Set(v)]; if (f.min && u.length < f.min) fail(path, `Choose at least ${f.min}: ${f.label.toLowerCase()}.`); if (f.max && u.length > f.max) fail(path, `Choose no more than ${f.max}: ${f.label.toLowerCase()}.`); return u; }
      case 'photo': { const name = String(v?.name ?? ''), pos = String(v?.pos ?? '50% 50%'); if (!/^\d{1,3}% \d{1,3}%$/.test(pos)) { fail(path, 'The focus point isn’t valid.', true); return { name: '', pos: '50% 50%' }; } if (!name && f.required) fail(path, 'Choose a photo.'); return { name, pos }; }
      case 'photoName': { const s = String(v ?? ''); if (!s) fail(path, 'Choose a photo.'); return s; }
      case 'mediaPath': { const s = String(v ?? ''); if (!/^(?:[a-z0-9]+\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) || s.replace('/', '--') !== at.id) fail(path, 'The file name isn’t valid.', true); return s; }
      case 'sizes': { const ok = Array.isArray(v) && v.length >= 1 && v.length <= 4 && v.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n > 0 && n <= 4000)); if (!ok) { fail(path, 'The photo sizes aren’t valid.', true); return []; } return v; }
      case 'filePath': { const s = String(v ?? ''); if (!/^(files\/)?[a-z0-9]+(?:-[a-z0-9]+)*\.pdf$/.test(s)) fail(path, 'The file name isn’t valid.', true); return s; }
      case 'rich': { const d = rich(v, path); if (f.required && (!d || !hasText(d))) fail(path, `${f.label} is empty.`); return d ?? { type: 'doc', content: [] }; }
      case 'group': if (v !== undefined && !isObj(v)) { fail(path, 'This section isn’t valid.', true); return {}; } return fields(f.fields, v ?? {}, path);
      case 'list': {
        if (!Array.isArray(v)) { fail(path, 'This list isn’t valid.', true); return []; }
        if (v.length > 60) { fail(path, 'This list is too long.', true); return []; }
        if (v.length < f.min) fail(path, `${f.label}: add at least ${f.min}.`);
        if (v.length > f.max) fail(path, `${f.label}: keep to ${f.max} or fewer.`);
        return v.map((x, i) => f.of.type ? field(f.of, x, `${path}.${i}`) : field({ type: 'group', fields: f.of }, x, `${path}.${i}`));
      }
      default: throw new Error('Unknown field type ' + f.type);
    }
  };
  const fields = (defs, v, path) => Object.fromEntries(Object.entries(defs).map(([k, f]) => [k, field(f, v[k], path ? `${path}.${k}` : k)]));
  if (!isObj(input)) return { data: null, errors: [{ path: '', message: 'This entry isn’t valid.' }] };
  const data = fields(at.def.fields, input, '');
  if (at.name === 'check' && new Set(data.questions.map((q) => q.id)).size !== data.questions.length) fail('questions', 'Two questions share the same reference.', true);
  if (at.name === 'pillars' && data.items.map((p) => p.id).join() !== PILLARS.join()) fail('items', 'The five parts must stay in place.', true);
  if (at.name === 'settings' && data.announcement.on && !data.announcement.text) fail('announcement.text', 'Write a message, or turn the announcement off.');
  return { data, errors };
}

// raw: every entry. Finds problems that only show up between entries, such as a link to a deleted service.
export function checkSite(raw) {
  const errors = [];
  const has = (key) => Object.hasOwn(raw, key);
  const photos = new Set(Object.entries(raw).filter(([k]) => k.startsWith('media/')).map(([, m]) => m.name));
  for (const [key, data] of Object.entries(raw)) {
    const at = locate(key), title = entryTitle(key, data);
    const r = checkEntry(key, data);
    for (const e of r.errors) errors.push({ key, title, ...e });
    if (r.errors.length || !at) continue;
    const add = (path, message) => errors.push({ key, title, path, message });
    const richPhotos = (n, path) => { if (n.type === 'photo' && !photos.has(n.attrs.name)) add(path, 'A photo in the text no longer exists.'); (n.content ?? []).forEach((c) => richPhotos(c, path)); };
    const walk = (f, v, path) => {
      if (f.type === 'group') for (const [k, x] of Object.entries(f.fields)) walk(x, v[k], path ? `${path}.${k}` : k);
      else if (f.type === 'list') v.forEach((x, i) => walk(f.of.type ? f.of : { type: 'group', fields: f.of }, x, `${path}.${i}`));
      else if (f.type === 'ref' && v && !has(`${f.to}/${v}`)) add(path, `Links to ${v.replace(/-/g, ' ')}, which no longer exists.`);
      else if (f.type === 'refs') { for (const x of v) if (!has(`${f.to}/${x}`)) add(path, `Links to ${x.replace(/-/g, ' ')}, which no longer exists.`); }
      else if (f.type === 'photo' && v.name && !photos.has(v.name)) add(path, 'The chosen photo no longer exists.');
      else if (f.type === 'photoName' && !photos.has(v)) add(path, 'The chosen photo no longer exists.');
      else if (f.type === 'rich') richPhotos(v, path);
    };
    walk({ type: 'group', fields: at.def.fields }, data, '');
    if (at.name === 'services' && data.related.includes(at.id)) add('related', 'A service can’t be related to itself.');
    if ((at.name === 'services' || at.name === 'custom') && (RESERVED.includes(at.id) || at.id.startsWith('insights-'))) add('', 'This address is already used by another page.');
    if (at.name === 'custom' && has('services/' + at.id)) add('', 'This address is already used by a service.');
  }
  for (const [name, c] of Object.entries(collections)) {
    if (c.kind === 'single' && !has(c.key)) errors.push({ key: c.key, title: c.label, path: '', message: 'This is missing.' });
    if (c.min && !Object.keys(raw).some((k) => k.startsWith(name + '/'))) errors.push({ key: name, title: c.label, path: '', message: `Keep at least one ${c.noun}.` });
    for (const id of c.fixed ?? []) if (!has(`${name}/${id}`)) errors.push({ key: `${name}/${id}`, title: c.label, path: '', message: 'The site needs this document.' });
  }
  return errors;
}
