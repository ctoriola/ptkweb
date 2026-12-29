// The article editor. It can only make what the site can show: headings, lists, quotes, links, photos.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { safeHref } from '../src/richtext.mjs';
import { collections } from '../cms/schema.mjs';
import { Button, Dialog, Input } from './ui.jsx';
import { entries, mediaByName, mediaUrl, pageUrl } from './store.js';
import { PhotoPicker } from './library.jsx';

const allowed = (h) => safeHref(String(h).replace(/\{\w+\}/g, 'x'));
const photoNode = (open) => Node.create({
  name: 'photo', group: 'block', atom: true, draggable: true,
  addAttributes: () => ({ name: { default: '' }, alt: { default: '' }, caption: { default: '' } }),
  parseHTML: () => [{ tag: 'figure[data-photo]', getAttrs: (el) => ({ name: el.dataset.photo, alt: el.dataset.alt ?? '', caption: el.dataset.caption ?? '' }) }],
  renderHTML: ({ node }) => ['figure', { 'data-photo': node.attrs.name, 'data-alt': node.attrs.alt, 'data-caption': node.attrs.caption }],
  addNodeView: () => ({ node, getPos }) => {
    const dom = document.createElement('figure'), m = mediaByName()[node.attrs.name]; dom.className = 'rt-photo';
    if (m) { const i = document.createElement('img'); i.src = mediaUrl(m, m.sizes[0][0]); i.alt = ''; dom.append(i); } else dom.append('This photo was deleted.');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = node.attrs.alt ? 'Edit photo' : 'Describe this photo'; b.onclick = () => open({ pos: getPos(), ...node.attrs }); dom.append(b);
    if (node.attrs.caption) { const c = document.createElement('figcaption'); c.textContent = node.attrs.caption; dom.append(c); }
    return { dom };
  },
});

export function Rich({ label, value, onInput, error, photos, path }) {
  const host = useRef(), ed = useRef(), latest = useRef(onInput), own = useRef(new WeakSet([value])), [, draw] = useState(0), [link, setLink] = useState(null), [pick, setPick] = useState(false), [photo, setPhoto] = useState(null);
  latest.current = onInput;
  useEffect(() => {
    const e = new Editor({ element: host.current, content: value, injectCSS: false,
      extensions: [StarterKit.configure({ code: false, codeBlock: false, strike: false, underline: false, heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: false, linkOnPaste: true, isAllowedUri: allowed, HTMLAttributes: { rel: null, target: null } } }), ...(photos ? [photoNode(setPhoto)] : [])],
      editorProps: { attributes: { class: 'rt-text', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
      onUpdate: ({ editor }) => { const d = editor.getJSON(); own.current.add(d); latest.current(d); }, onTransaction: () => draw((n) => n + 1) });
    ed.current = e; draw((n) => n + 1); return () => e.destroy();
  }, []);
  useEffect(() => { if (ed.current && !own.current.has(value)) { own.current.add(value); ed.current.commands.setContent(value, { emitUpdate: false }); } }, [value]); // only when restored or undone from outside: anything typed here is already on screen
  const e = ed.current, is = (...a) => e?.isActive(...a), run = (f) => () => f(e.chain().focus()).run();
  const T = ({ on, act, name, children, disabled }) => <button type="button" class="tb" aria-pressed={on === undefined ? undefined : on ? 'true' : 'false'} aria-label={name} title={name} disabled={disabled} onMouseDown={(ev) => ev.preventDefault()} onClick={act}>{children}</button>;
  return <div class={`f rt${error ? ' has-error' : ''}`} data-path={path}>
    <div class="f-top"><span class="lab">{label}</span></div>
    <div class="rt-box">
      <div class="rt-bar" role="toolbar" aria-label="Formatting">{e && <>
        <T name="Heading" on={is('heading', { level: 2 })} act={run((c) => c.toggleHeading({ level: 2 }))}>Heading</T>
        <T name="Small heading" on={is('heading', { level: 3 })} act={run((c) => c.toggleHeading({ level: 3 }))}><small>Heading</small></T>
        <T name="Bold (Ctrl+B)" on={is('bold')} act={run((c) => c.toggleBold())}><b>B</b></T>
        <T name="Italic (Ctrl+I)" on={is('italic')} act={run((c) => c.toggleItalic())}><i>I</i></T>
        <T name="Bulleted list" on={is('bulletList')} act={run((c) => c.toggleBulletList())}>• List</T>
        <T name="Numbered list" on={is('orderedList')} act={run((c) => c.toggleOrderedList())}>1. List</T>
        <T name="Quote" on={is('blockquote')} act={run((c) => c.toggleBlockquote())}>Quote</T>
        <T name="Link (Ctrl+K inside the text)" on={is('link')} act={() => setLink({ href: e.getAttributes('link').href ?? '', empty: e.state.selection.empty && !is('link') })}>Link</T>
        {photos && <T name="Add photo" act={() => setPick(true)}>Photo</T>}
        <T name="Undo" act={run((c) => c.undo())} disabled={!e.can().undo()}>Undo</T><T name="Redo" act={run((c) => c.redo())} disabled={!e.can().redo()}>Redo</T></>}
      </div>
      <div ref={host} onKeyDownCapture={(ev) => { if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); ev.stopPropagation(); setLink({ href: e.getAttributes('link').href ?? '', empty: e.state.selection.empty && !is('link') }); } }} />
    </div>
    {error && <p class="error">{error}</p>}
    {link && <LinkDialog {...link} onClose={() => setLink(null)} onSave={(href, text) => { const c = e.chain().focus(); if (link.empty) c.insertContent({ type: 'text', text: text || href, marks: [{ type: 'link', attrs: { href } }] }).run(); else c.extendMarkRange('link').setLink({ href }).command(({ tr, commands }) => commands.setTextSelection(tr.selection.to)).run(); /* so typing on doesn't replace the linked words */ setLink(null); }} onRemove={link.href && (() => { e.chain().focus().extendMarkRange('link').unsetLink().run(); setLink(null); })} />}
    {pick && <PhotoPicker onClose={() => setPick(false)} onPick={(m) => { setPick(false); e.chain().focus().insertContent([{ type: 'photo', attrs: { name: m.name, alt: '', caption: '' } }, { type: 'paragraph' }]).run(); }} />}
    {photo && <PhotoDialog photo={photo} onClose={() => setPhoto(null)} onSave={(a) => { e.chain().focus().command(({ tr }) => { tr.setNodeMarkup(photo.pos, undefined, { name: photo.name, ...a }); return true; }).run(); setPhoto(null); }} onRemove={() => { e.chain().focus().command(({ tr }) => { tr.delete(photo.pos, photo.pos + 1); return true; }).run(); setPhoto(null); }} />}
  </div>;
}
function PhotoDialog({ photo, onClose, onSave, onRemove }) {
  const [alt, setAlt] = useState(photo.alt), [caption, setCaption] = useState(photo.caption);
  return <Dialog title="Photo in the text" onClose={onClose} footer={<><Button kind="quiet-danger" onClick={onRemove}>Remove</Button><Button kind="main" onClick={() => onSave({ alt, caption })}>Done</Button></>}>
    <Input label="Description" help="Say what the photo shows, for people who can’t see it." value={alt} onInput={setAlt} maxLength={200} /><Input label="Caption" help="Optional. Shown under the photo." value={caption} onInput={setCaption} maxLength={200} /></Dialog>;
}
function LinkDialog({ href, empty, onClose, onSave, onRemove }) {
  const [v, setV] = useState(href), [text, setText] = useState(''), [bad, setBad] = useState('');
  const pages = [...Object.values(collections).filter((c) => c.section === 'Pages' && c.preview !== '404').map((c) => ({ title: c.label, url: pageUrl(c.key) })), ...['services', 'sectors', 'posts', 'custom'].flatMap((n) => entries(n).map((e) => ({ title: e.title, url: pageUrl(e.key) })))];
  const save = () => { let h = v.trim(); if (/^[\w-]+(\.[\w-]+)*\.(com|org|net|ng|gov|co|io|edu|info)([/?#]|$)/i.test(h) && !/\.html/.test(h)) h = 'https://' + h; if (/^[^\s@/:]+@[^\s@]+\.\w+$/.test(h)) h = 'mailto:' + h; if (!allowed(h)) return setBad('Enter a full web address, an email address, or choose a page.'); onSave(h, text); };
  return <Dialog title="Link" onClose={onClose} footer={<>{onRemove && <Button kind="quiet-danger" onClick={onRemove}>Remove link</Button>}<Button kind="main" onClick={save}>{href ? 'Save link' : 'Add link'}</Button></>}>
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      {empty && <Input label="Text to show" value={text} onInput={setText} />}
      <Input label="Address" value={v} onInput={(x) => { setV(x); setBad(''); }} error={bad} placeholder="https://…" />
      <div class="f"><label for="lk-page">Or a page on this site</label><select id="lk-page" value={v} onChange={(e) => { const p = pages.find((x) => x.url === e.currentTarget.value); setV(p ? (p.url === '/' ? 'index.html' : p.url.slice(1)) : ''); }}><option value="">Choose…</option>{pages.map((p) => <option value={p.url} selected={p.url.slice(1) === v}>{p.title}</option>)}</select></div>
      <button hidden type="submit" />
    </form></Dialog>;
}
