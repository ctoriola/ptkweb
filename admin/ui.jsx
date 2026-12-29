import { useEffect, useRef, useState } from 'preact/hooks';

const paths = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', page: 'M6 3h8l4 4v14H6zM14 3v4h4', list: 'M4 6h16M4 12h16M4 18h16', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01', file: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6', people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4.500v5M6 14.500v5',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500', back: 'M15 5l-7 7 7 7', out: 'M14 5h5v5M19 5l-9 9M17 14v5H5V7h5', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2', bin: 'M5 7h14M10 4h4M7 7l1 13h8l1-13', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', desktop: 'M3 5h18v11H3zM9 20h6M12 16v4', phone: 'M8 3h8v18H8zM11 18h2', menu: 'M4 7h16M4 12h16M4 17h16', check: 'M5 12.500l4.500 4.500L19 7', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', upload: 'M12 16V5M7 9.500 12 4.500l5 5M5 20h14',
};
export const Icon = ({ n }) => <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[n]} /></svg>;
export const Logo = () => <svg class="logo" viewBox="0 0 3658 908" role="img" aria-label="PrimeTEK"><use href="/assets/img/logo/logo.svg#logo" /></svg>;

export function Button({ kind = '', icon, busy, children, ...p }) { return <button type="button" {...p} class={`btn ${kind} ${p.class ?? ''}`} aria-busy={busy ? 'true' : undefined} disabled={p.disabled || busy}>{icon && <Icon n={icon} />}{children && <span>{children}</span>}</button>; }
export const IconButton = ({ n, label, ...p }) => <button type="button" class={`ib ${p.class ?? ''}`} aria-label={label} title={label} {...p}><Icon n={n} /></button>;

export function Dialog({ title, onClose, children, wide, side, footer }) {
  const ref = useRef(), [id] = useState(() => 'd' + Math.random().toString(36).slice(2));
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.open && d.close(); }, []);
  return <dialog ref={ref} class={`dlg${wide ? ' wide' : ''}${side ? ' drawer' : ''}`} aria-labelledby={id} onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose?.(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose?.(); }}>
    <div class="dlg-in"><header><h2 id={id}>{title}</h2>{onClose && <IconButton n="x" label="Close" onClick={onClose} />}</header><div class="dlg-body">{children}</div>{footer && <footer>{footer}</footer>}</div>
  </dialog>;
}

export function Input({ label, help, error, value, onInput, area, count, id, ...p }) {
  const [auto] = useState(() => 'f' + Math.random().toString(36).slice(2)), i = id ?? auto, T = area ? 'textarea' : 'input', len = String(value ?? '').length;
  const ref = useRef();
  useEffect(() => { const t = ref.current; if (area && t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 520) + 'px'; } }, [value]);
  return <div class={`f${error ? ' has-error' : ''}`}>
    <div class="f-top"><label for={i}>{label}</label>{count && len > count * 0.75 && <span class={`count${len > count ? ' over' : ''}`}>{len}/{count}</span>}</div>
    <T ref={ref} id={i} value={value} onInput={(e) => onInput(e.currentTarget.value)} aria-invalid={error ? 'true' : undefined} aria-describedby={[error && i + 'e', help && i + 'h'].filter(Boolean).join(' ') || undefined} {...p} />
    {help && <p class="help" id={i + 'h'}>{help}</p>}{error && <p class="error" id={i + 'e'}>{error}</p>}
  </div>;
}

export function Confirm({ title, text, yes, danger, onYes, onClose }) {
  const [busy, setBusy] = useState(false);
  return <Dialog title={title} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind={danger ? 'danger' : 'main'} busy={busy} onClick={async () => { setBusy(true); try { await onYes(); } finally { setBusy(false); } }}>{yes}</Button></>}><p>{text}</p></Dialog>;
}

// Reorder by dragging the handle, or with the arrow buttons.
export function useSort(items, onChange) {
  const drag = useRef(null), [over, setOver] = useState(-1);
  const move = (a, b) => { if (b < 0 || b >= items.length || a === b) return; const c = [...items]; c.splice(b, 0, c.splice(a, 1)[0]); onChange(c, a, b); };
  return { move, over, handle: (i) => ({ draggable: true, onDragStart: (e) => { drag.current = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); const row = e.currentTarget.closest('[data-row]'); if (row) e.dataTransfer.setDragImage(row, 12, 12); }, onDragEnd: () => { drag.current = null; setOver(-1); } }),
    row: (i) => ({ 'data-row': i, onDragOver: (e) => { if (drag.current !== null) { e.preventDefault(); e.stopPropagation(); if (over !== i) setOver(i); } }, onDrop: (e) => { if (drag.current !== null) { e.preventDefault(); e.stopPropagation(); move(drag.current, i); drag.current = null; setOver(-1); } } }) };
}
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
