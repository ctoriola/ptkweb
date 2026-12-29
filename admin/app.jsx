import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { blank, collections, entryTitle, locate, slugify } from '../cms/schema.mjs';
import { RESERVED } from '../src/pages.mjs';
import { Button, Dialog, Icon, IconButton, Input, Logo, useSort } from './ui.jsx';
import { S, api, canPublish, dismiss, go, load, mendPhotos, ordered, putDraft, set, thumb, mediaByName, toast, useRoute, useStore, when, working } from './store.js';
import { Account, Gate, Locked, People } from './auth.jsx';
import { Documents, Photos } from './library.jsx';
import { Edit, leaving } from './editor.jsx';
import { Dashboard, PublishDialog, titleOf } from './publish.jsx';

const NAV = [['Pages', Object.values(collections).filter((c) => c.section === 'Pages').map((c) => ['edit/' + c.key, c.label, c.key])],
  ['Content', ['services', 'sectors', 'posts', 'custom'].map((n) => ['list/' + n, collections[n].label, n + '/'])], ['Library', [['photos', 'Photos', 'media/'], ['documents', 'Documents', 'documents/']]],
  ['Settings', [...['settings', 'pillars', 'steps'].map((n) => ['edit/' + collections[n].key, collections[n].label, collections[n].key]), ['order', 'Menu order', 'order']]]];

function Side({ route, open, onClose, onFind }) {
  const drafts = Object.keys(S.drafts), on = (h) => (route === h || (h.startsWith('list/') && route.startsWith('edit/' + h.slice(5) + '/')) ? 'page' : undefined);
  return <nav class={`side${open ? ' open' : ''}`} aria-label="Admin" onClick={(e) => e.target.closest('a') && onClose()}><a class="side-logo" href="#/" aria-label="Overview"><Logo /></a><IconButton n="x" label="Close menu" class="side-x" onClick={onClose} />
    <button type="button" class="side-find" onClick={onFind}><Icon n="search" /><span>Find anything</span><kbd>Ctrl K</kbd></button>
    <a href="#/" aria-current={route === '' ? 'page' : undefined}>Overview{drafts.length > 0 && <b>{drafts.length}</b>}</a>
    {NAV.map(([t, items]) => <div class="side-g"><h2>{t}</h2>{items.map(([h, l, m]) => <a href={'#/' + h} aria-current={on(h)}>{l}{drafts.some((k) => (m.endsWith('/') ? k.startsWith(m) : k === m)) && <i title="Unpublished changes" aria-label="has unpublished changes" />}</a>)}</div>)}
    <div class="side-g end">{S.user.role === 'owner' && <a href="#/people" aria-current={on('people')}>People</a>}<a href="#/account" aria-current={on('account')}>{S.user.name}</a><a href="/" target="_blank" rel="noopener">View site</a></div></nav>;
}

function List({ name }) {
  const def = collections[name], [adding, setAdding] = useState(false), [q, setQ] = useState(''), site = working();
  const gone = Object.keys(S.drafts).filter((k) => k.startsWith(name + '/') && S.drafts[k].remove).map((key) => ({ key, title: titleOf(key), data: S.content[key], gone: true }));
  let items = ordered(name); if (name === 'posts') items.sort((a, b) => b.data.date.localeCompare(a.data.date)); items = [...items, ...gone].filter((e) => e.title.toLowerCase().includes(q.toLowerCase()));
  const photos = mediaByName(), pillar = Object.fromEntries(site.pillars.items.map((p) => [p.id, p.name])), today = new Date().toISOString().slice(0, 10);
  return <main class="page"><header class="page-head"><h1>{def.label}</h1>{def.ordered && <p>Shown in menu order. <a href="#/order">Change the order</a></p>}{name === 'posts' && <p>Articles appear on the site, in the menu and on the home page once the first one is published.</p>}{name === 'custom' && <p>Extra pages for anything that doesn’t fit elsewhere, such as careers or a policy.</p>}<Button kind="main" icon="plus" onClick={() => setAdding(true)}>New {def.noun}</Button></header>
    {ordered(name).length > 8 && <label class="find"><Icon n="search" /><input type="search" aria-label={`Find a ${def.noun}`} placeholder={`Find a ${def.noun}`} value={q} onInput={(e) => setQ(e.currentTarget.value)} /></label>}
    <ul class="rows entries">{items.map((e) => <li class={e.gone ? 'off' : ''}><a class="grow" href={'#/edit/' + e.key}>{def.fields.photo && (photos[e.data.photo?.name] ? <img src={thumb(photos[e.data.photo.name])} alt="" loading="lazy" style={{ objectPosition: e.data.photo.pos }} /> : <span class="noimg" />)}<span><strong>{e.title}</strong><small>{name === 'services' ? `${pillar[e.data.pillar]} · ${e.data.short}` : name === 'posts' ? `${e.data.date}${e.data.date > today ? ', scheduled' : ''}` : e.data.text ?? e.data.lead}</small></span></a>{S.drafts[e.key] && <span class={`tag${e.gone ? ' red' : ''}`}>{e.gone ? 'Will be deleted' : S.content[e.key] ? 'Changed' : 'Not published'}</span>}</li>)}</ul>
    {!items.length && <p class="empty">{q ? 'Nothing matches.' : `No ${def.label.toLowerCase()} yet.`}</p>}{adding && <NewEntry name={name} def={def} onClose={() => setAdding(false)} />}</main>;
}
function NewEntry({ name, def, onClose }) {
  const [title, setTitle] = useState(''), [addr, setAddr] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), id = addr ?? slugify(title), page = name !== 'sectors';
  const make = async (e) => { e?.preventDefault(); if (!title.trim()) return setError('Give it a name.'); if (!locate(`${name}/${id}`)) return setError('Use small letters, numbers and hyphens for the address.');
    const taken = S.content[`${name}/${id}`] || S.drafts[`${name}/${id}`] || (['services', 'custom'].includes(name) && (RESERVED.includes(id) || id.startsWith('insights-') || ['services', 'custom'].some((n) => S.content[`${n}/${id}`] || S.drafts[`${n}/${id}`]))); if (taken) return setError('That address is already in use. Choose another.');
    setBusy(true); try { const data = blank({ type: 'group', fields: def.fields }); data[def.titleKey ?? 'name'] = title.trim(); if (name === 'posts') data.date = new Date().toLocaleDateString('en-CA'); if (name === 'custom') data.footer = true; const { draft } = await api('save', { key: `${name}/${id}`, data, rev: '' }); putDraft(`${name}/${id}`, { ...draft, stale: false }); onClose(); go(`edit/${name}/${id}`); } catch (x) { setError(x.message); setBusy(false); } };
  return <Dialog title={`New ${def.noun}`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" busy={busy} onClick={make}>Create {def.noun}</Button></>}><form class="stack" onSubmit={make}><Input label={def.titleKey === 'title' ? 'Title' : 'Name'} value={title} onInput={(v) => { setTitle(v); setError(''); }} maxLength={100} />
    <Input label={page ? 'Web address' : 'Reference'} value={id} onInput={(v) => { setAddr(v.toLowerCase().replace(/[^a-z0-9-]+/g, '-')); setError(''); }} help={page ? `${location.host}/${name === 'posts' ? 'insights-' : ''}${id || '…'}.html. This can’t be changed later, so links keep working.` : 'Used in links. This can’t be changed later.'} spellcheck={false} />{error && <p class="error" role="alert">{error}</p>}<button hidden type="submit" /></form></Dialog>;
}

function Order() {
  const live = working().order, full = (n) => ordered(n).map((e) => e.id), [v, setV] = useState(() => ({ services: full('services'), sectors: full('sectors') })), [busy, setBusy] = useState(false), [pub, setPub] = useState(false), [base, setBase] = useState(() => JSON.stringify(v)), dirty = JSON.stringify(v) !== base;
  const save = async () => { setBusy(true); try { const { draft } = await api('save', { key: 'order', data: v, rev: S.drafts.order?.rev ?? '' }); putDraft('order', { ...draft, stale: false }); setBase(JSON.stringify(v)); setBusy(false); return true; } catch (e) { toast(e.message, { bad: true }); if (e.code === 'changed') await load(); setBusy(false); return false; } };
  useEffect(() => { leaving.save = async () => (dirty ? save() : true); return () => { leaving.save = null; }; });
  return <main class="page"><header class="page-head"><h1>Menu order</h1><p>Drag, or use the arrows. This sets the order in menus, lists and the footer.</p><div class="acts"><Button disabled={!dirty} busy={busy} onClick={async () => (await save()) && toast('Order saved.')}>Save</Button>{canPublish() && <Button kind="main" disabled={!dirty && !S.drafts.order} onClick={async () => { if (!dirty || (await save())) setPub(true); }}>Publish</Button>}</div></header>
    <div class="two">{['services', 'sectors'].map((n) => <SortList key={n} title={collections[n].label} ids={v[n]} name={n} onChange={(x) => setV((o) => ({ ...o, [n]: x }))} />)}</div>{pub && <PublishDialog initial={['order']} onClose={() => setPub(false)} />}</main>;
}
function SortList({ title, ids, name, onChange }) {
  const s = useSort(ids, onChange), names = Object.fromEntries(ordered(name).map((e) => [e.id, e.title]));
  return <section class="list"><h2>{title}</h2><ol>{ids.map((id, i) => <li key={id} class={`row${s.over === i ? ' over' : ''}`} {...s.row(i)}><div class="row-head"><span class="grip" {...s.handle(i)}><Icon n="grip" /></span><span class="row-name">{names[id]}</span><span class="row-tools"><IconButton n="up" label={`Move ${names[id]} up`} disabled={i === 0} onClick={() => s.move(i, i - 1)} /><IconButton n="down" label={`Move ${names[id]} down`} disabled={i === ids.length - 1} onClick={() => s.move(i, i + 1)} /></span></div></li>)}</ol></section>;
}

const strings = (v, path = '') => (typeof v === 'string' ? [[path, v]] : v && typeof v === 'object' ? (v.type === 'text' ? [[path, v.text]] : Object.entries(v).flatMap(([k, x]) => strings(x, v.type === 'doc' || /content/.test(path) ? path : path ? `${path}.${k}` : k))) : []);
function Find({ onClose }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), box = useRef();
  const index = useMemo(() => [...NAV.flatMap(([, x]) => x).map(([r, l]) => ({ r, l, t: '' })), { r: '', l: 'Overview', t: '' }, { r: 'account', l: 'Your account', t: '' }, ...Object.entries(working()).filter(([k]) => locate(k) && !/^(media|documents|order)/.test(k)).flatMap(([k, d]) => { const l = entryTitle(k, d); return [...(locate(k).id ? [{ r: 'edit/' + k, l, t: '' }] : []), ...strings(d).filter(([, s]) => s.length > 3 && /\s|@|\+/.test(s)).map(([p, s]) => ({ r: 'edit/' + k, l, t: s, p }))]; })], []);
  const w = q.trim().toLowerCase(), hits = (w ? [...index.filter((x) => !x.t && x.l.toLowerCase().includes(w)), ...(w.length > 2 ? index.filter((x) => x.t.toLowerCase().includes(w)) : [])] : index.filter((x) => !x.t)).slice(0, 24);
  const open = (h) => { onClose(); if (h.p) sessionStorage.setItem('cms:show', h.p); go(h.r); setTimeout(() => dispatchEvent(new CustomEvent('cms:problems')), 60); }, cut = (t) => { const a = Math.max(0, t.toLowerCase().indexOf(w) - 30); return (a ? '…' : '') + t.slice(a, a + 110) + (t.length > a + 110 ? '…' : ''); };
  useEffect(() => { box.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [i]);
  return <Dialog title="Find anything" onClose={onClose}><label class="find"><Icon n="search" /><input autofocus role="combobox" aria-expanded="true" aria-controls="find-list" aria-activedescendant={hits[i] ? 'hit' + i : undefined} aria-label="Find a page, setting or any words on the site" placeholder="A page, a setting, or any words on the site" value={q} onInput={(e) => { setQ(e.currentTarget.value); setI(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, hits.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === 'Enter' && hits[i]) { e.preventDefault(); open(hits[i]); } }} /></label>
    <ul class="hits" id="find-list" role="listbox" aria-label="Results" ref={box}>{hits.map((h, n) => <li id={'hit' + n} role="option" aria-selected={n === i ? 'true' : 'false'} onClick={() => open(h)} onMouseMove={() => i !== n && setI(n)}><strong>{h.l}</strong>{h.t && <small>{cut(h.t)}</small>}</li>)}</ul>{!hits.length && <p class="empty">Nothing on the site matches.</p>}</Dialog>;
}

function App() {
  useStore(); const wanted = useRoute(), [route, setRoute] = useState(wanted), [menu, setMenu] = useState(false), [find, setFind] = useState(false), [boot, setBoot] = useState('');
  useEffect(() => { (async () => { try { const s = await api('status'); if (s.user) await load(); else set({ user: null, setup: s.setup, missing: s.missing ?? null }); } catch (e) { setBoot(e.message); } })(); }, []);
  useEffect(() => { let off = false; if (wanted !== route) (async () => { const ok = leaving.save ? await leaving.save() : true; if (off) return; if (ok) { setRoute(wanted); scrollTo(0, 0); } else go(route); })(); return () => { off = true; }; }, [wanted]);
  useEffect(() => { const f = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && S.content && !document.querySelector('dialog[open]')) { e.preventDefault(); setFind(true); } }, v = () => { if (document.visibilityState === 'visible' && S.content && !S.locked && !leaving.save) load().catch(() => {}); }; addEventListener('keydown', f); document.addEventListener('visibilitychange', v); return () => { removeEventListener('keydown', f); document.removeEventListener('visibilitychange', v); }; }, []);
  const toasts = <div class="toasts" role="status" popover="manual" ref={(el) => { if (el) { if (S.toasts.length) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } else if (el.matches(':popover-open')) el.hidePopover(); } }}>{S.toasts.map((t) => <p key={t.id} class={t.bad ? 'bad' : ''}><span>{t.text}</span>{t.action && <button type="button" onClick={() => { t.action.run(); dismiss(t.id); }}>{t.action.label}</button>}<IconButton n="x" label="Dismiss" onClick={() => dismiss(t.id)} /></p>)}</div>;
  if (boot) return <main class="gate"><section class="gate-in"><h1>The admin couldn’t start</h1><p>{boot}</p><Button kind="main" onClick={() => location.reload()}>Try again</Button></section></main>;
  if (S.user === undefined) return <p class="boot">Loading…</p>; if (!S.content) return <><Gate />{toasts}</>;
  const [a, ...rest] = route.split('/'), view = a === '' ? <Dashboard /> : a === 'list' && collections[rest[0]]?.kind === 'many' && !collections[rest[0]].special ? <List name={rest[0]} key={rest[0]} /> : a === 'edit' ? <Edit k={rest.join('/')} /> : a === 'photos' ? <Photos /> : a === 'documents' ? <Documents /> : a === 'order' ? <Order /> : a === 'people' && S.user.role === 'owner' ? <People /> : a === 'account' ? <Account /> : <Dashboard />;
  return <div class="shell"><header class="top"><IconButton n="menu" label="Open menu" onClick={() => setMenu(true)} /><a href="#/" aria-label="Overview"><Logo /></a><IconButton n="search" label="Find anything" onClick={() => setFind(true)} /></header>
    {menu && <div class="shade" onClick={() => setMenu(false)} />}<Side route={route} open={menu} onClose={() => setMenu(false)} onFind={() => setFind(true)} /><div class="main">{view}</div>{find && <Find onClose={() => setFind(false)} />}{S.locked && <Locked />}{toasts}</div>;
}
mendPhotos(document);
const root = document.getElementById('app'); root.textContent = ''; render(<App />, root);
