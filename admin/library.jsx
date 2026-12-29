import { useEffect, useRef, useState } from 'preact/hooks';
import { locate, slugify } from '../cms/schema.mjs';
import { Button, Confirm, Dialog, Icon, Input } from './ui.jsx';
import { S, api, entries, mediaUrl, putDraft, toast, useStore, working } from './store.js';
import { prepare, toBase64 } from './image.js';

const usedBy = (name) => Object.entries(working()).filter(([k, d]) => !k.startsWith('media/') && JSON.stringify(d).includes(`"name":"${name}"`) || (k === 'pages/home' && d.brochure.cover === name)).map(([k, d]) => { const l = locate(k); return l.def.kind === 'single' ? l.def.label : d[l.def.titleKey ?? 'name']; });
const State = ({ k }) => { const d = S.drafts[k]; return d ? <span class={`tag${d.remove ? ' red' : ''}`}>{d.remove ? 'Will be deleted' : S.content[k] ? 'Changed' : 'Not published'}</span> : null; };

export function PhotoGrid({ onPick, picking }) {
  useStore(); const [q, setQ] = useState(''), [file, setFile] = useState(null), [drop, setDrop] = useState(false), input = useRef();
  const all = entries('media').sort((a, b) => Number(Boolean(S.drafts[b.key])) - Number(Boolean(S.drafts[a.key])) || a.title.localeCompare(b.title)), list = all.filter((e) => e.title.toLowerCase().includes(q.toLowerCase()));
  const take = (fs) => { const f = [...(fs ?? [])].find((x) => /^image\//.test(x.type) || /\.(heic|heif)$/i.test(x.name)); if (f) setFile(f); else if (fs?.length) toast('Choose a photo.', { bad: true }); };
  return <div class={`library${drop ? ' drop' : ''}`} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDrop(true); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrop(false); }} onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setDrop(false); take(e.dataTransfer.files); } }}>
    <div class="bar"><label class="find"><Icon n="search" /><input type="search" placeholder="Find a photo" aria-label="Find a photo" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></label><Button kind="main" icon="upload" onClick={() => input.current.click()}>Upload photo</Button><input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.currentTarget.files); e.currentTarget.value = ''; }} /></div>
    <ul class="grid">{list.map((e) => <li><button type="button" onClick={() => onPick(e)}><img src={mediaUrl(e.data, e.data.sizes[0][0])} alt="" loading="lazy" /><span>{e.title}</span><State k={e.key} /></button></li>)}</ul>
    {!list.length && <p class="empty">{q ? 'No photo has that name.' : 'No photos yet.'}</p>}
    {file && <Upload file={file} onClose={() => setFile(null)} onDone={(key) => { setFile(null); if (picking) onPick(entries('media').find((e) => e.key === key)); }} />}
  </div>;
}
export const PhotoPicker = ({ onPick, onClose }) => <Dialog title="Choose a photo" wide onClose={onClose}><PhotoGrid picking onPick={(e) => onPick(e.data)} /></Dialog>;

export function Upload({ file, replace, onClose, onDone }) {
  const [tone, setTone] = useState(replace?.data.tone ?? 'mono'), [title, setTitle] = useState(replace?.title ?? file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').slice(0, 60)), [ready, setReady] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { let off = false; setReady(null); setError(''); prepare(file, tone).then((r) => !off && setReady(r), (e) => !off && setError(e.message)); return () => { off = true; }; }, [tone, file]);
  const save = async () => { setBusy(true); setError('');
    try { const files = []; for (const f of ready.files) files.push({ data: await toBase64(f.blob) });
      const r = await api('photo', { name: slugify(title), title: title.trim(), tone, files, share: await toBase64(ready.share), replace: replace?.id }); putDraft(r.key, r.draft); toast(`“${title}” is ready to use. It goes live when you publish.`); onDone(r.key);
    } catch (e) { setError(e.message); } setBusy(false); };
  return <Dialog title={replace ? 'Replace photo' : 'Upload photo'} onClose={busy ? undefined : onClose} footer={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button kind="main" busy={busy} disabled={!ready || !title.trim()} onClick={save}>{busy ? 'Uploading…' : replace ? 'Replace photo' : 'Upload photo'}</Button></>}>
    <div class="up-view">{ready ? <img src={ready.url} alt="How the photo will look" /> : !error && <p>Preparing…</p>}</div>
    <Input label="Name" value={title} onInput={setTitle} maxLength={80} />
    <fieldset class="f seg"><legend>Colour</legend>{[['mono', 'Black and white', 'Matches the rest of the site'], ['original', 'Original colours', '']].map(([k, l, h]) => <label><input type="radio" name="tone" checked={tone === k} onChange={() => setTone(k)} /><span>{l}{h && <small>{h}</small>}</span></label>)}</fieldset>
    {error && <p class="error" role="alert">{error}</p>}
  </Dialog>;
}

export function Photos() {
  const [sel, setSel] = useState(null);
  return <main class="page"><header class="page-head"><h1>Photos</h1><p>Uploads are resized for you, and hidden details such as where a photo was taken are removed.</p></header><PhotoGrid onPick={setSel} />{sel && <PhotoDetails k={sel.key} onClose={() => setSel(null)} />}</main>;
}
function PhotoDetails({ k, onClose }) {
  useStore(); const e = entries('media').find((x) => x.key === k), d = S.drafts[k], old = S.content[k], shown = e ?? (old && { key: k, id: k.slice(6), data: old, title: old.title }); const [title, setTitle] = useState(shown?.title), [file, setFile] = useState(null), [busy, setBusy] = useState(''), input = useRef();
  if (!shown) return null; const uses = usedBy(shown.data.name);
  const act = (name, fn) => async () => { setBusy(name); try { await fn(); } catch (x) { toast(x.message, { bad: true }); } setBusy(''); };
  const undo = act('undo', async () => { await api('discard', { keys: [k] }); putDraft(k, null); if (!old) onClose(); });
  return <Dialog title={shown.title} onClose={onClose} footer={<>{d ? <Button kind="quiet-danger" busy={busy === 'undo'} onClick={undo}>{old ? 'Undo changes' : 'Delete'}</Button> : <Button kind="quiet-danger" disabled={uses.length > 0} busy={busy === 'del'} onClick={act('del', async () => { const r = await api('save', { key: k, remove: true, rev: '' }); putDraft(k, r.draft); toast('The photo will be deleted when you publish.'); onClose(); })}>Delete</Button>}{!d?.remove && <Button onClick={() => input.current.click()}>Replace</Button>}{!d && title.trim() && title !== shown.title && <Button kind="main" busy={busy === 'name'} onClick={act('name', async () => { const r = await api('retitle', { key: k, title }); putDraft(k, r.draft); toast('Name saved. It changes when you publish.'); })}>Save name</Button>}</>}>
    <div class="up-view"><img src={mediaUrl(shown.data, shown.data.sizes.at(-1)[0])} alt="" /></div>
    {d ? <State k={k} /> : <Input label="Name" value={title} onInput={setTitle} maxLength={80} help="Only shown here." />}
    <p class="help">{shown.data.sizes.at(-1).join(' × ')} pixels. {uses.length ? `Used on: ${[...new Set(uses)].join(', ')}. Change those first if you want to delete it.` : 'Not used anywhere.'}</p>
    <input ref={input} type="file" accept="image/*" hidden onChange={(ev) => setFile(ev.currentTarget.files[0])} />
    {file && <Upload file={file} replace={shown} onClose={() => setFile(null)} onDone={() => { setFile(null); onClose(); }} />}
  </Dialog>;
}

const PART = 3 * 1024 * 1024;
export function Documents() {
  useStore(); const [up, setUp] = useState(null), [title, setTitle] = useState(''), [progress, setProgress] = useState(0), [error, setError] = useState(''), [del, setDel] = useState(null), input = useRef(), target = useRef(null);
  const keys = [...new Set([...Object.keys(S.content), ...Object.keys(S.drafts)])].filter((k) => k.startsWith('documents/')).sort();
  const choose = (replace) => { target.current = replace; input.current.click(); };
  const picked = (f) => { if (!f) return; if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return toast('Choose a PDF.', { bad: true }); if (f.size > 20 * 1024 * 1024) return toast('Use a PDF under 20 MB.', { bad: true }); setError(''); setProgress(0); setTitle(target.current ? working()[target.current]?.title ?? '' : f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ')); setUp(f); };
  const send = async () => { const upload = crypto.randomUUID(), count = Math.ceil(up.size / PART); setError(''); setProgress(0.02);
    try { for (let n = 0; n < count; n++) { await api('docPart', { upload, n, data: await toBase64(up.slice(n * PART, (n + 1) * PART)) }); setProgress((n + 1) / (count + 1)); }
      const r = await api('docDone', { upload, count, title, replace: target.current?.slice(10) }); putDraft(r.key, r.draft); toast(`“${title}” is uploaded. It goes live when you publish.`); setUp(null); } catch (e) { setError(e.message); } setProgress(0); };
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, { bad: true }); } };
  return <main class="page"><header class="page-head"><h1>Documents</h1><p>PDFs people can download. To link to a new one from a page, copy its address.</p><Button kind="main" icon="upload" onClick={() => choose(null)}>Upload PDF</Button></header>
    <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => { picked(e.currentTarget.files[0]); e.currentTarget.value = ''; }} />
    <ul class="rows">{keys.map((k) => { const d = S.drafts[k], v = d && !d.remove ? d.data : S.content[k], fixed = ['documents/brochure', 'documents/capability'].includes(k); return <li><div class="grow"><strong>{v.title}</strong><small>{v.file} · {(v.bytes / 1e6).toFixed(1)} MB</small></div><State k={k} /><a class="btn small" href={d?.files ? `/api/cms?file=${encodeURIComponent(v.file)}` : '/' + v.file} target="_blank" rel="noopener"><span>Open</span></a>{!d?.remove && <Button kind="small" onClick={() => choose(k)}>Replace</Button>}{d ? <Button kind="small quiet-danger" onClick={() => run(async () => { await api('discard', { keys: [k] }); putDraft(k, null); })}>Undo</Button> : !fixed && <Button kind="small quiet-danger" onClick={() => setDel(k)}>Delete</Button>}</li>; })}</ul>
    {up && <Dialog title={target.current ? 'Replace document' : 'Upload document'} onClose={progress ? undefined : () => setUp(null)} footer={<><Button disabled={progress > 0} onClick={() => setUp(null)}>Cancel</Button><Button kind="main" busy={progress > 0} disabled={!title.trim()} onClick={send}>{progress ? `Uploading ${Math.round(progress * 100)}%` : target.current ? 'Replace document' : 'Upload document'}</Button></>}><p>{up.name}, {(up.size / 1e6).toFixed(1)} MB</p><Input label="Name" value={title} onInput={setTitle} maxLength={80} />{progress > 0 && <progress value={progress} aria-label="Upload" />}{error && <p class="error" role="alert">{error}</p>}</Dialog>}
    {del && <Confirm title="Delete this document?" danger yes="Delete document" text={`“${S.content[del].title}” stops working for anyone with the link once you publish.`} onClose={() => setDel(null)} onYes={() => run(async () => { const r = await api('save', { key: del, remove: true, rev: '' }); putDraft(del, r.draft); setDel(null); })} />}
  </main>;
}
