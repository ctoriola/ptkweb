import { useEffect, useMemo, useState } from 'preact/hooks';
import { collections, entryTitle, locate } from '../cms/schema.mjs';
import { checkSite } from '../cms/validate.mjs';
import { Button, Dialog, Icon, Input } from './ui.jsx';
import { S, api, canPublish, follow, go, load, putDraft, toast, useStore, when } from './store.js';

export const titleOf = (k) => entryTitle(k, S.drafts[k]?.data ?? S.content[k]);
export const kindOf = (k) => { const l = locate(k); return l.def.kind === 'single' ? (l.def.section === 'Pages' ? 'Page' : 'Settings') : l.def.noun[0].toUpperCase() + l.def.noun.slice(1); };
export const routeOf = (k) => { const l = locate(k); return l.name === 'media' ? 'photos' : l.name === 'documents' ? 'documents' : l.name === 'order' ? 'order' : 'edit/' + k; };

// A page that uses a new photo or links to a new service needs that to go live with it.
export function needs(keys) {
  const all = new Set(keys), byName = Object.fromEntries(Object.entries(S.drafts).filter(([k, d]) => k.startsWith('media/') && !d.remove && !S.content[k]).map(([k, d]) => [d.data.name, k]));
  const walk = (v) => { if (typeof v === 'string') { if (byName[v]) add(byName[v]); for (const c of ['services', 'sectors']) { const k = `${c}/${v}`; if (S.drafts[k] && !S.drafts[k].remove && !S.content[k]) add(k); } } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  const add = (k) => { if (!all.has(k)) { all.add(k); walk(S.drafts[k].data); } };
  for (const k of keys) if (S.drafts[k] && !S.drafts[k].remove) walk(S.drafts[k].data);
  return all;
}

export function PublishDialog({ initial, onClose, onDone }) {
  useStore(); const keys = Object.keys(S.drafts).sort((a, b) => (S.drafts[b].at > S.drafts[a].at ? 1 : -1)), [sel, setSel] = useState(() => needs(initial ?? keys)), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(null), [force, setForce] = useState(false);
  const chosen = keys.filter((k) => sel.has(k)), stale = chosen.filter((k) => S.drafts[k].stale);
  const problems = useMemo(() => { const site = { ...S.content }; for (const k of chosen) if (S.drafts[k].remove) delete site[k]; else site[k] = S.drafts[k].data; return checkSite(site); }, [chosen.join(), S.drafts, S.content]);
  const list = error?.errors ?? problems;
  const toggle = (k) => { setError(null); const n = new Set(sel); if (n.has(k)) n.delete(k); else for (const x of needs([k])) n.add(x); setSel(n); };
  const send = async () => { setBusy(true); setError(null);
    try { const { commit } = await api('publish', { keys: chosen, note, force: force && stale.length > 0 }); follow(commit); await load(); onDone?.(chosen); onClose(); }
    catch (e) { setError(e); if (['stale', 'gone'].includes(e.code)) load().catch(() => {}); } setBusy(false); };
  return <Dialog title="Publish" onClose={busy ? undefined : onClose} footer={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button kind="main" busy={busy} disabled={!chosen.length || problems.length > 0 || (stale.length > 0 && !force)} onClick={send}>{busy ? 'Publishing…' : `Publish ${chosen.length === 1 ? '1 item' : chosen.length + ' items'}`}</Button></>}>
    <ul class="pick">{keys.map((k) => <li><label class="check"><input type="checkbox" checked={sel.has(k)} onChange={() => toggle(k)} /><span><strong>{titleOf(k)}</strong><small>{kindOf(k)}{S.drafts[k].remove ? ', will be deleted' : S.content[k] ? '' : ', new'} · {S.drafts[k].by}, {when(S.drafts[k].at)}</small></span></label></li>)}</ul>
    {stale.length > 0 && <div class="warn"><p>{stale.map(titleOf).join(', ')} changed on the live site after this draft was started. Publishing replaces that newer version.</p><label class="check"><input type="checkbox" checked={force} onChange={(e) => setForce(e.currentTarget.checked)} /><span>Replace it with this draft</span></label></div>}
    {list.length > 0 && <div class="warn" role="alert"><p>Fix {list.length === 1 ? 'this' : 'these'} first:</p><ul>{list.slice(0, 12).map((p) => <li><button type="button" class="link" onClick={() => { onClose(); if (locate(p.key)) { sessionStorage.setItem('cms:show', p.path); go(routeOf(p.key)); dispatchEvent(new CustomEvent('cms:problems')); } }}>{p.title}</button>: {p.message}</li>)}</ul></div>}
    {error && !error.errors && <p class="error box" role="alert">{error.message}</p>}
    <Input label="Note for the history" help="Optional. The history of this site can be seen by anyone who can see its code." value={note} onInput={setNote} maxLength={300} />
  </Dialog>;
}

export function Release() {
  useStore(); const r = S.release; useEffect(() => { if (r?.state === 'live') { const t = setTimeout(() => S.release === r && (S.release = null), 60e3); return () => clearTimeout(t); } }, [r]);
  if (!r) return null; return <p class={`release ${r.state}`} role="status"><i aria-hidden="true" />{r.state === 'building' ? 'Published. The site is updating, usually within a minute.' : r.state === 'live' ? <>Your changes are live. <a href="/" target="_blank" rel="noopener">See the site</a></> : 'Published, but the site hasn’t updated yet. If it takes longer than ten minutes, check the deployment in Vercel.'}</p>;
}

export function Dashboard() {
  useStore(); const [recent, setRecent] = useState(null), [pub, setPub] = useState(false), keys = Object.keys(S.drafts).sort((a, b) => (S.drafts[b].at > S.drafts[a].at ? 1 : -1));
  useEffect(() => { api('history').then((r) => setRecent(r.items), () => setRecent([])); }, [S.commit]);
  return <main class="page"><header class="page-head"><h1>Overview</h1></header><Release />
    <section class="pending"><header><h2>{keys.length ? `${keys.length} unpublished ${keys.length === 1 ? 'change' : 'changes'}` : 'Everything is published'}</h2>{keys.length > 0 && canPublish() && <Button kind="main" onClick={() => setPub(true)}>Review and publish</Button>}</header>
      {keys.length ? <ul class="rows">{keys.map((k) => <li><a class="grow" href={'#/' + routeOf(k)}><strong>{titleOf(k)}</strong><small>{kindOf(k)}{S.drafts[k].remove ? ', will be deleted' : S.content[k] ? '' : ', new'} · {S.drafts[k].by}, {when(S.drafts[k].at)}</small></a>{S.drafts[k].ready && <span class="tag green">Ready for review</span>}{S.drafts[k].stale && <span class="tag red">Live version changed</span>}</li>)}</ul> : <p>Changes you save wait here until someone publishes them.</p>}</section>
    <div class="two"><section><h2>Edit</h2><ul class="tiles">{[['edit/pages/home', 'Home page', 'page'], ['list/services', 'Services', 'list'], ['list/posts', 'Insights', 'page'], ['edit/settings', 'Company details', 'gear'], ['photos', 'Photos', 'photo'], ['documents', 'Brochure and documents', 'file']].map(([h, l, i]) => <li><a href={'#/' + h}><Icon n={i} />{l}</a></li>)}</ul></section>
      <section><h2>Recently published</h2>{!recent ? <p class="empty">Loading…</p> : recent.length ? <ul class="log">{recent.slice(0, 8).map((c) => <li><span>{c.title}</span><small>{c.by}, {when(c.at)}</small></li>)}</ul> : <p class="empty">Nothing yet.</p>}</section></div>
    {pub && <PublishDialog onClose={() => setPub(false)} />}
  </main>;
}
export async function discard(keys) { await api('discard', { keys }); for (const k of keys) putDraft(k, null); toast('Draft removed. The live version is unchanged.'); }
