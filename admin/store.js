// Everything the admin knows, and the calls that change it.
import { useEffect, useState } from 'preact/hooks';
import { locate, entryTitle } from '../cms/schema.mjs';
import { mediaSrc } from '../src/richtext.mjs';

export const S = { user: undefined, content: null, drafts: {}, missing: null, setup: false, locked: false, toasts: [], release: null };
const subs = new Set();
export const set = (patch) => { Object.assign(S, patch); for (const f of subs) f(); };
export function useStore() { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => subs.delete(f); }, []); return S; }

export class ApiError extends Error { constructor(e, status) { super(e.message); Object.assign(this, e, { status }); } }
export async function api(action, body = {}) {
  let r; try { r = await fetch('/api/cms', { method: 'POST', headers: { 'content-type': 'application/json', 'x-cms': '1' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new ApiError({ code: 'offline', message: 'You seem to be offline. Your work is kept on this device.' }, 0); }
  const out = await r.json().catch(() => ({ error: { code: 'server', message: r.status === 413 ? 'That file is too large.' : 'The server didn’t answer properly. Try again.' } }));
  if (out.error) { if (out.error.code === 'signed_out' && S.content) set({ locked: true }); throw new ApiError(out.error, r.status); }
  return out;
}

let toastId = 0;
export function toast(text, { bad = false, action } = {}) { const id = ++toastId; set({ toasts: [...S.toasts.slice(-2), { id, text, bad, action }] }); setTimeout(() => dismiss(id), bad ? 9000 : 4500); }
export const dismiss = (id) => set({ toasts: S.toasts.filter((t) => t.id !== id) });

const withPreview = (m, files) => files?.length ? { ...m, preview: Object.fromEntries(files.map((f) => [/-(\w+\.\w+)$/.exec(f)[1], `/api/cms?file=${encodeURIComponent(f)}&v=${m.v ?? ''}`])) } : m;
export async function load() { const s = await api('state'); set({ content: s.content, drafts: s.drafts, commit: s.commit, user: s.user, locked: false, setup: false }); }
// The site as it would be if every draft went live. Photos not published yet point at their private copies.
export function working() {
  if (working.c === S.content && working.d === S.drafts) return working.v;
  const v = { ...S.content };
  for (const [k, d] of Object.entries(S.drafts)) { if (d.remove) delete v[k]; else v[k] = k.startsWith('media/') ? withPreview({ ...d.data, v: d.rev.slice(0, 8) }, d.files) : d.data; }
  Object.assign(working, { c: S.content, d: S.drafts, v }); return v;
}
export const putDraft = (key, draft) => { const drafts = { ...S.drafts }; if (draft) drafts[key] = draft; else delete drafts[key]; set({ drafts }); };
export const entries = (name) => Object.entries(working()).filter(([k]) => k.startsWith(name + '/')).map(([key, data]) => ({ key, id: key.slice(name.length + 1), data, title: entryTitle(key, data) }));
export function ordered(name) { const list = entries(name), order = working().order[name] ?? [], at = (id) => { const i = order.indexOf(id); return i < 0 ? 999 : i; }; return list.sort((a, b) => at(a.id) - at(b.id) || a.id.localeCompare(b.id)); }
export const thumb = (m) => m && mediaUrl(m, m.sizes[0][0]);
export const mediaUrl = (m, w) => { const s = mediaSrc(m, w); return s.startsWith('/') ? s : '/' + s; };
export const mediaByName = () => Object.fromEntries(entries('media').map((e) => [e.data.name, e.data]));
export const canPublish = () => S.user && S.user.role !== 'author';
export const pageUrl = (key) => { const l = locate(key); if (!l?.def.preview) return null; const p = typeof l.def.preview === 'function' ? l.def.preview(l.id) : l.def.preview; const [s, h] = p.split('#'); return '/' + (s === 'index' ? '' : s + '.html') + (h ? '#' + h : ''); };

/* Work that hasn't reached the server yet, kept on this device in case the tab closes. */
const slot = (key) => `cms:${S.user?.id}:${key}`;
export const backup = {
  put(key, data, rev) { try { localStorage.setItem(slot(key), JSON.stringify({ data, rev, at: Date.now() })); } catch { /* full or blocked */ } },
  get(key) { try { const b = JSON.parse(localStorage.getItem(slot(key))); return b && Date.now() - b.at < 14 * 864e5 ? b : null; } catch { return null; } },
  drop(key) { try { localStorage.removeItem(slot(key)); } catch { /* blocked */ } },
  clear() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('cms:')) localStorage.removeItem(k); } catch { /* blocked */ } },
};

// After publishing, watch the public site until it reports the new version.
export async function follow(commit) {
  set({ release: { commit, state: 'building', from: Date.now() } });
  while (S.release?.commit === commit && Date.now() - S.release.from < 6 * 60e3) {
    await new Promise((r) => setTimeout(r, 3500));
    try { const v = await (await fetch('/version.json?' + Date.now(), { cache: 'no-store' })).json(); if (v.commit === commit) { if (S.release?.commit === commit) set({ release: { ...S.release, state: 'live' } }); return; } } catch { /* mid-deploy */ }
  }
  if (S.release?.commit === commit) set({ release: { ...S.release, state: 'slow' } });
}

export function useRoute() { const get = () => location.hash.replace(/^#\/?/, ''); const [r, setR] = useState(get); useEffect(() => { const f = () => setR(get()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return r; }
export const go = (r) => { location.hash = '/' + r; };
export const when = (iso) => { const d = new Date(iso), m = (Date.now() - d) / 60e3; if (m < 1) return 'just now'; if (m < 60) return `${Math.floor(m)} min ago`; const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); if (d.toDateString() === new Date().toDateString()) return `today, ${t}`; return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })}, ${t}`; };

// A photo that was just published reaches the public site a minute later. Until then, fetch it from the repository.
export const mendPhotos = (doc) => doc.addEventListener('error', (e) => { const i = e.target, m = i.localName === 'img' && /^\/(assets\/img\/.+)$/.exec(new URL(i.currentSrc || i.src, location.origin).pathname); if (m && !i.dataset.mended) { i.dataset.mended = '1'; i.removeAttribute('srcset'); i.src = '/api/cms?file=' + encodeURIComponent(m[1]); } }, true);
