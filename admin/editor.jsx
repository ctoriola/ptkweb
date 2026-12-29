import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { collections, locate } from '../cms/schema.mjs';
import { checkEntry } from '../cms/validate.mjs';
import { Button, Confirm, Dialog, IconButton } from './ui.jsx';
import { S, api, backup, canPublish, entries, go, pageUrl, putDraft, toast, useStore, when } from './store.js';
import { Fields } from './fields.jsx';
import { Preview } from './preview.jsx';
import { PublishDialog, Release, discard, titleOf } from './publish.jsx';

export const leaving = { save: null }; // the open editor's save, so moving away never loses work

export function Edit({ k }) {
  useStore(); const at = locate(k), d = S.drafts[k];
  if (!at || (!d && !S.content[k])) return <main class="page"><header class="page-head"><h1>That isn’t here any more</h1></header><p><a href="#/">Back to the overview</a></p></main>;
  if (d?.remove) return <main class="page"><header class="page-head"><h1>{titleOf(k)}</h1><p>{d.by} deleted this {when(d.at)}. It leaves the site when you publish.</p></header><Button kind="main" onClick={() => discard([k]).catch((e) => toast(e.message, { bad: true }))}>Keep it</Button></main>;
  return <Editor k={k} at={at} key={k} />;
}

function Editor({ k, at }) {
  const live = S.content[k], d = S.drafts[k];
  const [data, setDataRaw] = useState(() => d?.data ?? live), [rev, setRev] = useState(d?.rev ?? ''), saved = useRef(data), cur = useRef(data), revNow = useRef(rev), saving = useRef(null);
  const [status, setStatus] = useState('idle'), [problem, setProblem] = useState(''), [clash, setClash] = useState(null), [strict, setStrict] = useState(false), [pane, setPane] = useState('edit'), [pub, setPub] = useState(false), [hist, setHist] = useState(false), [ask, setAsk] = useState(null), form = useRef();
  const dirty = data !== saved.current;
  const setRevs = (r) => { revNow.current = r; setRev(r); };
  const setData = useCallback((f) => { cur.current = typeof f === 'function' ? f(cur.current) : f; setDataRaw(cur.current); backup.put(k, cur.current, revNow.current); }, [k]);
  const reset = (v, r) => { cur.current = saved.current = v; setDataRaw(v); setRevs(r); backup.drop(k); setStatus('idle'); setProblem(''); };

  useEffect(() => { // work left on this device
    const b = backup.get(k); if (!b || JSON.stringify(b.data) === JSON.stringify(data)) return backup.drop(k);
    if (b.rev === rev && !checkEntry(k, b.data, { draft: true }).errors.length) { cur.current = b.data; setDataRaw(b.data); toast('Brought back unsaved work from this device.', { action: { label: 'Discard it', run: () => reset(S.drafts[k]?.data ?? S.content[k], revNow.current) } }); }
    else backup.drop(k);
  }, []);

  const save = useCallback(async (o = {}) => {
    if (saving.current) await saving.current; const sending = cur.current;
    if (sending === saved.current && !o.force && o.ready === undefined) return true;
    const run = (async () => { setStatus('saving'); setProblem('');
      try { const { draft } = await api('save', { key: k, data: sending, rev: revNow.current, ready: o.ready ?? false, force: o.force }); saved.current = sending; setRevs(draft.rev); putDraft(k, { ...draft, stale: S.drafts[k]?.stale ?? false }); if (cur.current === sending) backup.drop(k); else backup.put(k, cur.current, draft.rev); setStatus('saved'); return true; }
      catch (e) { if (e.code === 'changed') { setStatus('idle'); setClash(e.draft ?? { gone: true }); } else { setStatus('failed'); setProblem(e.message); if (e.errors) setStrict(true); } return false; } })();
    saving.current = run; const ok = await run; saving.current = null; return ok;
  }, [k]);

  useEffect(() => { leaving.save = async () => (cur.current === saved.current ? true : save()); const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } }, un = (e) => { if (cur.current !== saved.current) e.preventDefault(); }; addEventListener('keydown', key); addEventListener('beforeunload', un); return () => { leaving.save = null; removeEventListener('keydown', key); removeEventListener('beforeunload', un); }; }, [save]);
  useEffect(() => { if (!dirty || clash) return; const t = setTimeout(() => save(), 45e3); return () => clearTimeout(t); }, [data, clash]);

  const { all, hard } = useMemo(() => ({ all: checkEntry(k, data).errors, hard: checkEntry(k, data, { draft: true }).errors }), [data]);
  const errs = Object.fromEntries((strict ? all : hard).map((e) => [e.path, e.message]).reverse());
  const show = (path) => { setPane('edit'); setTimeout(() => { const parts = path.split('.'); let el; while (parts.length && !(el = form.current?.querySelector(`[data-path="${parts.join('.')}"]`))) parts.pop(); if (el) { el.scrollIntoView({ block: 'center' }); el.querySelector('input,textarea,select,[contenteditable],button')?.focus({ preventScroll: true }); } }, 80); };
  useEffect(() => { const f = () => { const p = sessionStorage.getItem('cms:show'); if (p !== null) { sessionStorage.removeItem('cms:show'); setStrict(true); show(p); } }; f(); addEventListener('cms:problems', f); return () => removeEventListener('cms:problems', f); }, []);

  const publish = async () => { if (all.length) { setStrict(true); show(all[0].path); return toast(all.length === 1 ? all[0].message : `${all.length} things to fix. The first: ${all[0].message}`, { bad: true }); } if (await save()) { if (!S.drafts[k]) return toast('There’s nothing new to publish here.'); setPub(true); } };
  const { name, def, id } = at, many = def.kind === 'many', url = pageUrl(k), title = many ? data[def.titleKey ?? 'name'] || `New ${def.noun}` : def.label;
  const link = (h) => { const slug = h.startsWith('#') ? '' : new URL(h, location.origin + '/').pathname.slice(1).replace(/\.html$/, '') || 'index', all2 = [...Object.values(collections).filter((c) => c.section === 'Pages').map((c) => [c.preview, c.key]), ...['services', 'custom'].flatMap((n) => entries(n).map((e) => [e.id, e.key])), ...entries('posts').map((e) => ['insights-' + e.id, e.key])], hit = all2.find(([s]) => s === slug); if (hit && hit[1] !== k) toast(`That goes to ${titleOf(hit[1])}.`, { action: { label: 'Edit it', run: () => go('edit/' + hit[1]) } }); };
  const word = status === 'saving' ? 'Saving…' : status === 'failed' ? 'Not saved' : dirty ? 'Unsaved changes' : S.drafts[k] ? 'Draft saved' : 'Same as the live site';
  return <main class={`editor show-${pane}`}>
    <header class="ed-head">{many && <a class="ib" href={`#/list/${name}`} aria-label={`Back to ${def.label}`} title={`Back to ${def.label}`}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a>}<div class="ed-title"><h1>{title}</h1><p class={`state ${status}${dirty ? ' dirty' : ''}`} role="status">{word}</p></div>
      <div class="ed-act"><IconButton n="clock" label="History" onClick={() => setHist(true)} />{url && live && <a class="ib" href={url} target="_blank" rel="noopener" aria-label="Open the live page" title="Open the live page"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-9 9M17 14v5H5V7h5" /></svg></a>}
        {S.drafts[k] && <IconButton n="bin" label="Remove this draft" onClick={() => setAsk({ title: 'Remove this draft?', yes: 'Remove draft', danger: true, text: live ? 'The page goes back to the live version. Unpublished changes here are lost.' : `This ${def.noun} was never published, so it will be gone.`, run: async () => { await discard([k]); backup.drop(k); if (live) reset(live, ''); else { cur.current = saved.current; go('list/' + name); } } })} />}
        {many && live && !def.fixed?.includes(id) && !S.drafts[k] && <IconButton n="bin" label={`Delete this ${def.noun}`} onClick={() => setAsk({ title: `Delete “${title}”?`, yes: `Delete ${def.noun}`, danger: true, text: 'It leaves the site when you publish. Until then you can change your mind.', run: async () => { const r = await api('save', { key: k, remove: true, rev: revNow.current }); cur.current = saved.current; putDraft(k, r.draft); } })} />}
        <Button onClick={() => save()} busy={status === 'saving'} disabled={!dirty && status !== 'failed'}>Save</Button>
        {canPublish() ? <Button kind="main" onClick={publish}>Publish</Button> : <Button kind="main" disabled={!dirty && S.drafts[k]?.ready} onClick={async () => { if (all.length) { setStrict(true); return show(all[0].path); } if (await save({ ready: true })) toast('Marked ready. An editor can publish it now.'); }}>{!dirty && S.drafts[k]?.ready ? 'Ready for review' : 'Send for review'}</Button>}</div></header>
    <div class="ed-tabs" role="tablist"><button type="button" role="tab" aria-selected={pane === 'edit' ? 'true' : 'false'} onClick={() => setPane('edit')}>Edit</button><button type="button" role="tab" aria-selected={pane === 'view' ? 'true' : 'false'} onClick={() => setPane('view')}>Preview</button></div>
    <div class="ed-body"><div class="form" ref={form}><Release />{problem && <p class="error box" role="alert">{problem}</p>}{S.drafts[k]?.stale && <p class="warn">The live version of this changed after the draft was started. Check the history before you publish.</p>}
      {many && <p class="addr">Address: <code>{url}</code></p>}<Fields defs={def.fields} value={data} onInput={setData} errs={errs} /></div>
      <Preview keyName={k} data={data} onLink={link} /></div>
    {pub && <PublishDialog initial={[k]} onClose={() => setPub(false)} onDone={(ks) => { if (ks.includes(k)) reset(S.content[k] ?? cur.current, ''); }} />}
    {hist && <History k={k} onClose={() => setHist(false)} onRestore={(v, t) => { const was = cur.current; setData(v); setHist(false); toast(`Brought back the version from ${t}. Publish to put it live.`, { action: { label: 'Undo', run: () => setData(was) } }); }} />}
    {ask && <Confirm {...ask} onClose={() => setAsk(null)} onYes={async () => { try { await ask.run(); setAsk(null); } catch (e) { toast(e.message, { bad: true }); } }} />}
    {clash && <Dialog title="Someone else changed this" footer={<><Button onClick={() => { const o = clash; setClash(null); if (o.gone || o.remove) { putDraft(k, o.gone ? null : o); reset(S.content[k] ?? cur.current, o.rev ?? ''); } else { putDraft(k, o); reset(o.data, o.rev); } }}>Use {clash.by ? 'theirs' : 'the live version'}</Button><Button kind="main" onClick={async () => { setClash(null); await save({ force: true }); }}>Keep mine</Button></>}><p>{clash.by ? `${clash.by} saved this ${when(clash.at)}, while you were working on it.` : 'The draft you were working on was published or removed.'} Choose which version to continue with.</p></Dialog>}
  </main>;
}

function History({ k, onClose, onRestore }) {
  const [items, setItems] = useState(null), [busy, setBusy] = useState(''), [error, setError] = useState('');
  useEffect(() => { api('history', { key: k }).then((r) => setItems(r.items), (e) => setError(e.message)); }, []);
  const back = async (c) => { setBusy(c.commit); setError(''); try { const { data } = await api('version', { key: k, commit: c.commit }); const r = data && checkEntry(k, data, { draft: true }); if (!r?.data || r.errors.length) throw new Error('That version is too old to bring back here.'); onRestore(r.data, when(c.at)); } catch (e) { setError(e.message); } setBusy(''); };
  return <Dialog title="History" side onClose={onClose}>{error && <p class="error box" role="alert">{error}</p>}{!items ? !error && <p>Loading…</p> : <ol class="hist">{items.map((c, i) => <li><div class="grow"><strong>{when(c.at)}</strong><small>{c.by} · {c.title}</small></div>{i === 0 ? <span class="tag green">Live</span> : <Button kind="small" busy={busy === c.commit} onClick={() => back(c)}>Bring back</Button>}</li>)}</ol>}{items && !items.length && <p>This hasn’t been published yet.</p>}</Dialog>;
}
