// Draws a form from the schema. path matches the paths the validator reports, so errors land on their field.
import { useRef, useState } from 'preact/hooks';
import { blankItem } from '../cms/schema.mjs';
import { Button, Icon, IconButton, Input, useSort } from './ui.jsx';
import { mediaByName, ordered, thumb, toast, working } from './store.js';
import { Rich } from './rich.jsx';
import { PhotoPicker } from './library.jsx';

const errIn = (errs, path) => Object.keys(errs).some((p) => p === path || p.startsWith(path + '.'));
export function Fields({ defs, value, onInput, errs, path = '' }) {
  const keys = Object.entries(defs), put = (k) => (x) => onInput((v) => ({ ...v, [k]: typeof x === 'function' ? x(v[k]) : x }));
  return keys.map(([k, f]) => <Field key={k} f={f} v={value[k]} put={put(k)} errs={errs} path={path ? `${path}.${k}` : k} />);
}

function Field({ f, v, put, errs, path }) {
  const error = errs[path], id = 'x-' + path.replaceAll('.', '-');
  const wrap = (inner, help = f.help) => <div class={`f${error ? ' has-error' : ''}`} data-path={path}><div class="f-top"><label for={id}>{f.label}{f.required === false && <small> optional</small>}</label></div>{inner}{help && <p class="help">{help}</p>}{error && <p class="error" id={id + 'e'}>{error}</p>}</div>;
  switch (f.type) {
    case 'text': case 'email': case 'phone': case 'href': return <div data-path={path}><Input id={id} label={<>{f.label}{f.required === false && <small> optional</small>}</>} value={v ?? ''} onInput={put} count={f.max} error={error} help={f.help ?? (f.type === 'href' ? 'A full web address, or a page here such as contact.html.' : undefined)} type={f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text'} spellcheck={f.type === 'text'} /></div>;
    case 'area': return <div data-path={path}><Input id={id} area label={<>{f.label}{f.required === false && <small> optional</small>}</>} value={v ?? ''} onInput={put} count={f.max} error={error} help={f.help} rows={f.rows ?? 3} /></div>;
    case 'number': return <div data-path={path} class="narrow"><Input id={id} label={f.label} type="number" min={f.min} max={f.max} value={v} onInput={(x) => put(x === '' ? '' : Number(x))} error={error} help={f.help} /></div>;
    case 'date': return <div data-path={path} class="narrow"><Input id={id} label={f.label} type="date" value={v} onInput={put} error={error} help={f.help} /></div>;
    case 'bool': return <label class="check" data-path={path}><input type="checkbox" checked={v === true} onChange={(e) => put(e.currentTarget.checked)} /><span>{f.label}</span></label>;
    case 'select': return wrap(<select id={id} value={v} onChange={(e) => put(e.currentTarget.value)}>{Object.entries(f.options).map(([k, l]) => <option value={k}>{l}</option>)}</select>);
    case 'pillar': return wrap(<select id={id} value={v} onChange={(e) => put(e.currentTarget.value)}>{working().pillars.items.map((p) => <option value={p.id}>{p.name}</option>)}</select>);
    case 'ref': return wrap(<select id={id} value={v} onChange={(e) => put(e.currentTarget.value)}><option value="">Choose…</option>{ordered(f.to).map((e) => <option value={e.id}>{e.title}</option>)}</select>);
    case 'refs': return <fieldset class={`f refs${error ? ' has-error' : ''}`} data-path={path}><legend>{f.label}{f.max && <small> up to {f.max}</small>}</legend><div class="chips">{ordered(f.to).map((e) => { const on = v.includes(e.id); return <label class="chip"><input type="checkbox" checked={on} disabled={!on && f.max && v.length >= f.max} onChange={() => put((x) => (on ? x.filter((y) => y !== e.id) : [...x, e.id]))} /><span>{e.title}</span></label>; })}</div>{error && <p class="error">{error}</p>}</fieldset>;
    case 'photo': return <Photo f={f} v={v} put={put} error={error} path={path} />;
    case 'photoName': return <Photo f={f} v={{ name: v, pos: null }} put={(x) => put(typeof x === 'function' ? x({ name: v }).name : x.name)} error={error} path={path} />;
    case 'rich': return <Rich label={f.label} value={v} onInput={put} error={error} photos={f.photos} path={path} />;
    case 'group': return <Group f={f} v={v ?? {}} put={put} errs={errs} path={path} />;
    case 'list': return <List f={f} v={v ?? []} put={put} errs={errs} path={path} error={error} />;
    default: return null; // references and file details are kept, not shown
  }
}

function Group({ f, v, put, errs, path }) {
  const [open, setOpen] = useState(!f.closed), bad = errIn(errs, path);
  return <section class={`group${bad ? ' bad' : ''}`} data-path={path}>
    <h2><button type="button" aria-expanded={open || bad ? 'true' : 'false'} onClick={() => setOpen(!open)}><span>{f.label}</span><Icon n={open || bad ? 'up' : 'down'} /></button></h2>
    {(open || bad) && <div class="group-in"><Fields defs={f.fields} value={v} onInput={put} errs={errs} path={path} /></div>}
  </section>;
}

let uid = 0; const ids = new WeakMap(), idOf = (x) => { if (!ids.has(x)) ids.set(x, ++uid); return ids.get(x); };
function List({ f, v, put, errs, path, error }) {
  const simple = Boolean(f.of.type), [open, setOpen] = useState(-1), sort = useSort(v, (c, a, b) => { put(c); setOpen((o) => (o === a ? b : -1)); });
  const last = useRef(), H = path.includes('.') ? 'h3' : 'h2'; last.current = put;
  const nameOf = (x) => x[f.nameKey ?? 'title'] || `New ${f.noun}`;
  const add = () => { const item = blankItem(f); if (!simple) for (const [k, d] of Object.entries(f.of)) { if (d.type === 'id') item[k] = 'i' + Math.random().toString(36).slice(2, 9); if (k === 'order') item[k] = Math.min(v.length + 1, d.max); } put((x) => [...x, item]); setOpen(v.length); };
  const remove = (i) => { const gone = v[i]; put((x) => x.filter((_, n) => n !== i)); setOpen(-1); toast(`Removed ${simple ? f.noun : `“${nameOf(gone).slice(0, 40)}”`}.`, { action: { label: 'Undo', run: () => last.current((x) => [...x.slice(0, i), gone, ...x.slice(i)]) } }); };
  const tools = (i, name) => !f.locked && <span class="row-tools"><IconButton n="up" label={`Move ${name} up`} disabled={i === 0} onClick={() => sort.move(i, i - 1)} /><IconButton n="down" label={`Move ${name} down`} disabled={i === v.length - 1} onClick={() => sort.move(i, i + 1)} /><IconButton n="bin" label={`Remove ${name}`} disabled={v.length <= f.min} onClick={() => remove(i)} /></span>;
  return <section class={`list${error ? ' has-error' : ''}`} data-path={path}><H class="list-h">{f.label}</H>
    <ol>{v.map((x, i) => { const p = `${path}.${i}`, bad = errIn(errs, p), on = open === i || bad;
      return simple ? <li class={`row simple${sort.over === i ? ' over' : ''}`} {...sort.row(i)}><span class="grip" {...(f.locked ? {} : sort.handle(i))}><Icon n="grip" /></span><SimpleItem f={f.of} n={i} v={x} error={errs[p]} path={p} put={(y) => put((c) => c.map((z, n) => (n === i ? y : z)))} />{tools(i, `${f.noun} ${i + 1}`)}</li>
        : <li key={x.id || idOf(x)} class={`row${on ? ' open' : ''}${bad ? ' bad' : ''}${sort.over === i ? ' over' : ''}`} {...sort.row(i)}><div class="row-head">{!f.locked && <span class="grip" {...sort.handle(i)}><Icon n="grip" /></span>}<button type="button" class="row-name" aria-expanded={on ? 'true' : 'false'} onClick={() => setOpen(open === i ? -1 : i)}>{nameOf(x)}</button>{tools(i, nameOf(x))}</div>
          {on && <div class="row-in"><Fields defs={f.of} value={x} errs={errs} path={p} onInput={(g) => put((c) => c.map((z, n) => { if (n !== i) return z; const y = g(z); ids.set(y, idOf(z)); return y; }))} /></div>}</li>; })}</ol>
    {error && <p class="error">{error}</p>}
    {!f.locked && <Button kind="small" icon="plus" disabled={v.length >= f.max} onClick={add}>Add {f.noun}</Button>}{v.length >= f.max && !f.locked && <p class="help">{f.max} is the most this section can hold.</p>}
  </section>;
}
const SimpleItem = ({ f, n, v, put, error, path }) => <div data-path={path} class="grow"><Input label={`${f.label} ${n + 1}`} area={f.type === 'area'} rows={f.rows} value={v} onInput={put} count={f.max} error={error} /></div>;

function Photo({ f, v, put, error, path }) {
  const [pick, setPick] = useState(false), m = mediaByName()[v?.name], pos = v?.pos ?? null, [x, y] = (pos ?? '50% 50%').split(' ').map((n) => parseInt(n, 10));
  const set = (nx, ny) => put((o) => ({ ...o, pos: `${Math.round(Math.min(100, Math.max(0, nx)))}% ${Math.round(Math.min(100, Math.max(0, ny)))}%` }));
  return <div class={`f photo-field${error ? ' has-error' : ''}`} data-path={path}><div class="f-top"><span class="lab">{f.label}{f.required === false && <small> optional</small>}</span></div>
    <div class="photo-box">{m ? (pos ? <button type="button" class="focus" aria-label={`Focus point, ${x}% across and ${y}% down. Use the arrow keys to move it.`} onClick={(e) => { if (!e.detail) return; const r = e.currentTarget.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); }} onKeyDown={(e) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); set(x + d[0], y + d[1]); } }}><img src={thumb(m)} alt="" /><i style={{ left: x + '%', top: y + '%' }} /></button> : <span class="focus"><img src={thumb(m)} alt="" /></span>) : <span class="none">{v?.name ? 'This photo was deleted' : 'No photo'}</span>}
      <div class="photo-act"><strong>{m?.title}</strong><Button kind="small" onClick={() => setPick(true)}>{m ? 'Change photo' : 'Choose photo'}</Button>{m && f.required === false && <Button kind="small quiet" onClick={() => put({ name: '', pos: '50% 50%' })}>No photo</Button>}{m && pos && <p class="help">Click the part that should stay in view when the photo is cropped.</p>}</div></div>
    {error && <p class="error">{error}</p>}
    {pick && <PhotoPicker onClose={() => setPick(false)} onPick={(n) => { setPick(false); put({ name: n.name, pos: '50% 50%' }); }} />}
  </div>;
}
