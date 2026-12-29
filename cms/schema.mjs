// What can be edited, and the rules for each field. The admin builds its forms from this, the server
// refuses anything that breaks it, and the build checks it again. No Node APIs: it also runs in the browser.
const text = (label, o = {}) => ({ type: 'text', label, max: 90, required: true, ...o });
const area = (label, o = {}) => ({ type: 'area', label, max: 400, required: true, ...o });
const paras = (label, o = {}) => ({ type: 'area', label, max: 3000, required: true, rows: 7, help: 'Leave an empty line between paragraphs.', ...o });
const group = (label, fields, o = {}) => ({ type: 'group', label, fields, ...o });
const list = (label, of, o = {}) => ({ type: 'list', label, of, min: 1, max: 12, ...o });
const photo = (label = 'Photo', o = {}) => ({ type: 'photo', label, required: true, ...o });
const optional = { required: false };

const seo = group('Search listing', {
  title: text('Title in Google', { max: 70, help: 'About 60 characters show in results.' }),
  description: area('Description in Google', { max: 200, help: 'About 155 characters show in results.' }),
}, { closed: true });
const seoOptional = group('Search listing', {
  title: text('Title in Google', { ...optional, max: 70, help: 'Leave empty to use the name.' }),
  description: area('Description in Google', { ...optional, max: 200, help: 'Leave empty to use the introduction.' }),
}, { closed: true });
const titled = (textMax = 320) => ({ title: text('Heading', { max: 70 }), text: area('Text', { max: textMax }) });
const heading = (o) => text('Heading', { max: 90, ...o });

export const PILLARS = ['intelligence', 'protection', 'technology', 'training', 'innovation'];

// kind 'single': one file. kind 'many': a folder, one file per entry.
export const collections = {
  home: { kind: 'single', key: 'pages/home', label: 'Home', section: 'Pages', preview: 'index', fields: {
    title: text('Main headline', { max: 80 }),
    statement: group('Opening statement', { title: heading(), text: paras('Text', { help: 'Leave an empty line between paragraphs. {years} and {sectors} fill in by themselves.' }) }),
    system: group('Five parts of security', { title: heading(), text: area('Text') }),
    path: group('How it works', { title: heading(), text: area('Text') }),
    check: group('Exposure check teaser', { title: heading(), text: area('Text') }),
    sectors: group('Sectors', { title: heading(), text: area('Text') }),
    why: group('Why PrimeTEK', { title: heading(), items: list('Reasons', titled(), { max: 9, noun: 'reason' }) }),
    brochure: group('Brochure', { title: heading(), text: area('Text'), label: text('Button', { max: 40 }), cover: { type: 'photoName', label: 'Cover picture', required: true } }),
    seo } },
  about: { kind: 'single', key: 'pages/about', label: 'About', section: 'Pages', preview: 'about', fields: {
    title: text('Main headline', { max: 90 }), lead: area('Introduction'), photo: photo(),
    intro: group('Who we are', { title: heading(), text: paras('Text') }),
    vision: group('Vision', { title: heading(), line: text('Key line', { max: 120 }), text: area('Text') }),
    mission: group('Mission', { title: heading(), line: text('Key line', { max: 120 }), text: area('Text') }),
    guides: group('What guides us', { title: heading(), items: list('Principles', titled(), { max: 6, noun: 'principle' }) }),
    people: group('Management', { title: heading(), items: list('People', { name: text('Name'), role: text('Role'), text: paras('Biography') }, { max: 12, noun: 'person', nameKey: 'name' }) }),
    sides: group('Strategy and capability', { title: heading(), text: area('Text'), left: group('Dark side', titled()), right: group('Orange side', titled()) }),
    research: group('Research and development', { title: heading(), text: area('Text'), items: list('Areas', titled(), { max: 8, noun: 'area' }), label: text('Button', { max: 40 }), service: { type: 'ref', to: 'services', label: 'Button goes to', required: true } }),
    path: group('How we work', { title: heading() }),
    standards: group('Standards', { title: heading(), items: list('Standards', titled(), { max: 8, noun: 'standard' }) }),
    seo } },
  servicesPage: { kind: 'single', key: 'pages/services', label: 'Services overview', section: 'Pages', preview: 'service', fields: {
    title: text('Main headline'), lead: area('Introduction'), photo: photo(),
    headings: group('Headings on every service page', { when: heading({ label: 'When to call' }), scope: heading({ label: 'Scope' }), outputs: heading({ label: 'Results' }), faq: heading({ label: 'Questions' }) }),
    closing: group('Closing section on service pages', { title: heading(), text: area('Text'), label: text('Button', { max: 40 }) }), seo } },
  sectorsPage: { kind: 'single', key: 'pages/sectors', label: 'Sectors overview', section: 'Pages', preview: 'sectors', fields: { title: text('Main headline'), lead: area('Introduction'), photo: photo(), seo } },
  check: { kind: 'single', key: 'pages/exposure-check', label: 'Exposure check', section: 'Pages', preview: 'exposure-check', fields: {
    title: text('Main headline'), lead: area('Introduction'),
    questions: list('Questions', {
      q: area('Statement', { max: 200, rows: 2, help: 'Written so that “Yes” is the safe answer.' }),
      gap: text('Weakness shown in the result', { max: 90 }), first: area('What to do first', { max: 260 }),
      pillar: { type: 'pillar', label: 'Part of security', required: true }, service: { type: 'ref', to: 'services', label: 'Service that helps', required: true },
      order: { type: 'number', label: 'Priority', min: 1, max: 50, required: true, help: '1 is raised first when results tie.' },
      id: { type: 'id', label: 'Reference' },
    }, { min: 5, max: 15, noun: 'question', nameKey: 'q' }),
    note: area('Small print under the result'), seo } },
  contact: { kind: 'single', key: 'pages/contact', label: 'Contact', section: 'Pages', preview: 'contact', fields: {
    title: text('Main headline'), next: group('What happens next', { title: heading(), items: list('Steps', area('Step', { max: 200, rows: 2 }), { max: 6, noun: 'step' }) }),
    form: group('Form', { title: heading(), text: area('Advice above the form') }), seo } },
  privacy: { kind: 'single', key: 'pages/privacy', label: 'Privacy', section: 'Pages', preview: 'privacy', fields: { title: text('Main headline'), body: { type: 'rich', label: 'Text', required: true }, seo } },
  insightsPage: { kind: 'single', key: 'pages/insights', label: 'Insights overview', section: 'Pages', preview: 'insights', fields: { title: text('Main headline'), lead: area('Introduction'), photo: photo(), home: group('On the home page', { title: heading() }), seo } },
  notFound: { kind: 'single', key: 'pages/not-found', label: 'Page not found', section: 'Pages', preview: '404', fields: { title: text('Main headline'), lead: area('Text'), seo } },

  services: { kind: 'many', label: 'Services', noun: 'service', section: 'Content', ordered: 'services', preview: (id) => id, min: 1, fields: {
    name: text('Name', { max: 60 }), pillar: { type: 'pillar', label: 'Part of security', required: true }, photo: photo(),
    short: text('One-line summary', { max: 110 }), lead: area('Introduction'),
    when: list('When to call us', area('Situation', { max: 160, rows: 2 }), { max: 8, noun: 'situation' }),
    scope: list('What the work covers', titled(260), { max: 12, noun: 'item' }),
    outputs: list('What the client gets', text('Result', { max: 90 }), { max: 6, noun: 'result' }),
    faq: list('Common questions', { q: text('Question', { max: 140 }), a: area('Answer', { max: 600 }) }, { min: 0, noun: 'question', nameKey: 'q' }),
    related: { type: 'refs', to: 'services', label: 'Works well with', max: 4, min: 0 }, seo: seoOptional } },
  sectors: { kind: 'many', label: 'Sectors', noun: 'sector', section: 'Content', ordered: 'sectors', preview: (id) => 'sectors#' + id, min: 1, fields: {
    name: text('Name', { max: 60 }), text: area('Introduction'),
    detail: list('Details', titled(), { min: 0, max: 14, noun: 'detail' }),
    risks: list('Typical exposures', text('Exposure', { max: 90 }), { max: 6, noun: 'exposure' }),
    services: { type: 'refs', to: 'services', label: 'Where we usually start', min: 1, max: 5 } } },
  posts: { kind: 'many', label: 'Insights', noun: 'article', section: 'Content', preview: (id) => 'insights-' + id, titleKey: 'title', fields: {
    title: text('Title', { max: 100 }), date: { type: 'date', label: 'Date', required: true, help: 'A later date keeps the article off the site until the first update on or after that day.' },
    summary: area('Summary', { max: 260 }), author: text('Author', { ...optional, max: 60 }), photo: photo('Photo', optional),
    body: { type: 'rich', label: 'Article', required: true, photos: true }, seo: seoOptional } },
  custom: { kind: 'many', label: 'Extra pages', noun: 'page', section: 'Content', preview: (id) => id, titleKey: 'title', fields: {
    title: text('Title', { max: 80 }), lead: area('Introduction', optional), photo: photo('Photo', optional), body: { type: 'rich', label: 'Page text', required: true, photos: true },
    footer: { type: 'bool', label: 'Show in the footer menu' }, seo: seoOptional } },

  media: { kind: 'many', label: 'Photos', noun: 'photo', section: 'Library', special: true, titleKey: 'title', fields: {
    title: text('Name', { max: 80 }), name: { type: 'mediaPath', label: 'File', required: true }, sizes: { type: 'sizes', label: 'Sizes', required: true },
    tone: { type: 'select', label: 'Colour', options: { mono: 'Black and white', original: 'Original colours' }, required: true }, share: { type: 'bool', label: 'Share image' } } },
  documents: { kind: 'many', label: 'Documents', noun: 'document', section: 'Library', special: true, titleKey: 'title', fixed: ['brochure', 'capability'], fields: {
    title: text('Name', { max: 80 }), file: { type: 'filePath', label: 'File', required: true }, bytes: { type: 'number', label: 'Size', min: 1, max: 25e6, required: true } } },

  settings: { kind: 'single', key: 'settings', label: 'Company details', section: 'Settings', preview: 'contact', fields: {
    phone: { type: 'phone', label: 'Phone', required: true, max: 30 }, email: { type: 'email', label: 'Email', required: true, max: 90 }, city: text('Office', { max: 60 }),
    name: text('Registered name', { max: 80 }), short: text('Short name', { max: 30 }), since: { type: 'number', label: 'Founded', min: 1900, max: 2100, required: true },
    about: area('Description for search engines'), emergency: text('Emergency line in the footer', { max: 90 }),
    announcement: group('Announcement bar', { on: { type: 'bool', label: 'Show at the top of every page' }, text: text('Message', { ...optional, max: 140 }), href: { type: 'href', label: 'Link', max: 200 }, label: text('Link text', { ...optional, max: 30 }) }),
    closing: group('Closing section', { title: heading(), text: area('Text'), label: text('Button', { max: 40 }) }) } },
  pillars: { kind: 'single', key: 'pillars', label: 'Five parts of security', section: 'Settings', preview: 'index', fields: {
    items: list('Parts', { id: { type: 'pillarId', label: 'Reference' }, name: text('Name', { max: 20 }), verb: text('Verb', { max: 14 }), text: area('Text', { max: 200 }), photo: photo() }, { min: 5, max: 5, noun: 'part', nameKey: 'name', locked: true }) } },
  steps: { kind: 'single', key: 'steps', label: 'Steps we follow', section: 'Settings', preview: 'about', fields: { items: list('Steps', { title: text('Step', { max: 20 }), text: area('Text', { max: 120, rows: 2 }) }, { min: 3, max: 9, noun: 'step' }) } },
  order: { kind: 'single', key: 'order', label: 'Menu order', section: 'Settings', special: true, preview: 'service', fields: { services: { type: 'order', to: 'services' }, sectors: { type: 'order', to: 'sectors' } } },
};

const byKey = Object.fromEntries(Object.entries(collections).filter(([, c]) => c.kind === 'single').map(([name, c]) => [c.key, name]));

// 'pages/home' -> { name: 'home', def } ; 'services/x' -> { name: 'services', id: 'x', def }
export function locate(key) {
  if (typeof key !== 'string') return null;
  if (Object.hasOwn(byKey, key)) return { name: byKey[key], id: null, def: collections[byKey[key]] };
  const m = /^(services|sectors|posts|custom|media|documents)\/([a-z0-9]+(?:-{1,2}[a-z0-9]+)*)$/.exec(key);
  return m && m[2].length <= 80 ? { name: m[1], id: m[2], def: collections[m[1]] } : null;
}
export const keyOf = (name, id) => collections[name].kind === 'single' ? collections[name].key : `${name}/${id}`;
export const entryTitle = (key, data) => { const l = locate(key); return !l ? key : l.def.kind === 'single' ? l.def.label : data?.[l.def.titleKey ?? 'name'] || l.id; };
export const slugify = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

export function blank(field) {
  if (field.fields && field.type !== 'list') return Object.fromEntries(Object.entries(field.fields).map(([k, f]) => [k, blank(f)]));
  switch (field.type) {
    case 'list': return Array.from({ length: Math.min(field.min, 1) }, () => blankItem(field));
    case 'refs': case 'order': case 'sizes': return [];
    case 'bool': return false;
    case 'number': return field.min ?? 0;
    case 'photo': return { name: '', pos: '50% 50%' };
    case 'rich': return { type: 'doc', content: [{ type: 'paragraph' }] };
    case 'pillar': return PILLARS[0];
    case 'select': return Object.keys(field.options)[0];
    default: return '';
  }
}
export const blankItem = (listField) => listField.of.type ? blank(listField.of) : blank({ type: 'group', fields: listField.of });
