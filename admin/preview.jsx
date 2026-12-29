// The real page, built in the browser by the same code that builds the site.
import { useEffect, useRef, useState } from 'preact/hooks';
import { renderSite } from '../src/render.mjs';
import { locate } from '../cms/schema.mjs';
import { mendPhotos, working } from './store.js';
import { IconButton } from './ui.jsx';

const css = document.querySelector('meta[name=site-css]').content.replace(/^\//, '');
export function render(key, data) {
  const at = locate(key), target = typeof at.def.preview === 'function' ? at.def.preview(at.id) : at.def.preview, [slug, hash] = target.split('#');
  const later = at.name === 'posts' && data.date > new Date().toISOString().slice(0, 10) ? new Date(data.date + 'T12:00:00Z') : new Date();
  const page = renderSite({ ...working(), [key]: data }, { css, date: later }).pages.find((p) => p.slug === slug);
  return page ? { hash, html: page.html.replace(/<script\b[^]*?<\/script>/g, '').replace(/ (href|src)="(?![a-z]+:|[/#])([^"]*)"/g, ' $1="/$2"').replace(/ srcset="([^"]*)"/g, (m, s) => ` srcset="${s.replace(/(^|, )(?!\/)/g, '$1/')}"`) } : { empty: 'This page joins the site when the first article is published.' };
}
export function Preview({ keyName, data, onLink }) {
  const frame = useRef(), box = useRef(), [wide, setWide] = useState(true), [scale, setScale] = useState(0.5), [first, setFirst] = useState(null), [note, setNote] = useState(''), ready = useRef(false), hash = useRef(), next = useRef();
  const W = wide ? 1280 : 390;
  useEffect(() => { const f = () => { const w = box.current?.clientWidth; if (w) setScale(Math.min(1, w / W)); }; f(); const o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect(); }, [W]);
  const paint = (html) => { // swap the body in place, so the page doesn't jump while someone is typing
    const d = frame.current?.contentDocument; if (!d?.body) return; const n = new DOMParser().parseFromString(html, 'text/html'); d.title = n.title; d.body.className = n.body.className; d.body.replaceChildren(...[...n.body.childNodes].map((c) => d.importNode(c, true)));
  };
  useEffect(() => {
    const t = setTimeout(() => { try { const r = render(keyName, data); if (r.empty) return setNote(r.empty); setNote(''); hash.current = r.hash; next.current = r.html; if (ready.current) paint(r.html); else setFirst((f) => f ?? r.html); } catch (e) { setNote('The preview returns when the missing parts are filled in.'); console.debug(e); } }, first ? 250 : 0);
    return () => clearTimeout(t);
  }, [data, keyName]);
  const loaded = () => { ready.current = true; if (next.current !== first) paint(next.current); const d = frame.current.contentDocument; mendPhotos(d); d.addEventListener('click', (e) => { const a = e.target.closest('a,button,summary'); if (!a) return; if (a.localName !== 'summary') e.preventDefault(); const h = a.getAttribute('href'); if (h) onLink(h); }); d.addEventListener('submit', (e) => e.preventDefault()); if (hash.current) d.getElementById(hash.current)?.scrollIntoView({ behavior: 'instant' }); };
  return <div class="preview"><div class="preview-bar"><span>Preview</span><IconButton n="desktop" label="Computer size" aria-pressed={wide ? 'true' : 'false'} onClick={() => setWide(true)} /><IconButton n="phone" label="Phone size" aria-pressed={wide ? 'false' : 'true'} onClick={() => setWide(false)} /></div>
    <div class={`preview-box${wide ? '' : ' narrow'}`} ref={box}>{first && <iframe ref={frame} title="Page preview" sandbox="allow-same-origin" srcdoc={first} onLoad={loaded} style={{ width: W + 'px', height: `${100 / scale}%`, transform: `scale(${scale})` }} />}{note && <p class="preview-note" role="status">{note}</p>}</div></div>;
}
