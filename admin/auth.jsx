import { useEffect, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { Button, Confirm, Dialog, IconButton, Input, Logo, copy } from './ui.jsx';
import { S, api, backup, load, set, toast, when } from './store.js';

const Shell = ({ title, children }) => <main class="gate"><div class="gate-mark"><Logo /></div><section class="gate-in"><h1>{title}</h1>{children}</section></main>;
function useForm(fn) { const [busy, setBusy] = useState(false), [error, setError] = useState(''); return { busy, error, setError, submit: async (e) => { e?.preventDefault(); setBusy(true); setError(''); try { await fn(); } catch (x) { setError(x.message); } setBusy(false); } }; }
const Err = ({ children }) => (children ? <p class="error box" role="alert">{children}</p> : null);

export function Login({ again }) {
  const [email, setEmail] = useState(S.user?.email ?? ''), [password, setPassword] = useState(''), [code, setCode] = useState('');
  const f = useForm(async () => { const same = S.user?.email; const r = await api('login', { email, password, code }); if (again && same !== r.user.email) return location.reload(); await load(); });
  return <form onSubmit={f.submit} class="stack">
    <Input label="Email" type="email" autocomplete="username" required value={email} onInput={setEmail} readOnly={again} />
    <Input label="Password" type="password" autocomplete="current-password" required value={password} onInput={setPassword} />
    <Input label="6-digit code" help="From your authenticator app. A recovery code works too." autocomplete="one-time-code" required value={code} onInput={setCode} spellcheck={false} />
    <Err>{f.error}</Err><Button type="submit" kind="main big" busy={f.busy}>Sign in</Button>
  </form>;
}

// Used for the first owner, for invitations and for resets.
function Enrol({ start, fixed, extra, finish, ok }) {
  const [name, setName] = useState(fixed?.name ?? ''), [email, setEmail] = useState(fixed?.email ?? ''), [key, setKey] = useState(''), [password, setPassword] = useState(''), [e, setE] = useState(fixed?.uri ? fixed : null), [code, setCode] = useState(''), [codes, setCodes] = useState(null), [step, setStep] = useState(1);
  const one = useForm(async () => { if (password.length < 12) throw new Error('Use at least 12 characters for the password.'); if (!e) setE(await start({ key, email })); setStep(2); });
  const two = useForm(async () => { const r = await finish({ key, email, name, password, code, ticket: e.ticket }); setCodes(r.codes); });
  if (codes) return <Codes codes={codes} onDone={ok} />;
  if (step === 1) return <form onSubmit={one.submit} class="stack">{extra && <Input label="Setup key" help="The CMS_SETUP_KEY value from Vercel." type="password" autocomplete="off" required value={key} onInput={setKey} />}
    <Input label="Your name" autocomplete="name" required value={name} onInput={setName} maxLength={60} /><Input label="Email" type="email" autocomplete="username" required value={email} onInput={(v) => { setEmail(v); if (!fixed) setE(null); }} readOnly={Boolean(fixed)} />
    <Input label="Password" type="password" autocomplete="new-password" help="At least 12 characters. Four random words work well." required value={password} onInput={setPassword} /><Err>{one.error}</Err><Button type="submit" kind="main big" busy={one.busy}>Continue</Button></form>;
  const qr = qrcode(0, 'M'); qr.addData(e.uri); qr.make();
  return <form onSubmit={two.submit} class="stack"><p>Scan this with an authenticator app such as Google Authenticator, Microsoft Authenticator or Authy.</p><div class="qr" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true }) }} />
    <details><summary>Can’t scan it?</summary><p>Choose “enter a setup key” in the app and type:</p><code class="secret">{e.secret.match(/.{4}/g).join(' ')}</code></details>
    <Input label="6-digit code from the app" inputmode="numeric" autocomplete="one-time-code" required value={code} onInput={setCode} /><Err>{two.error}</Err><div class="acts"><Button onClick={() => setStep(1)}>Back</Button><Button type="submit" kind="main big" busy={two.busy}>Finish</Button></div></form>;
}
export function Codes({ codes, onDone }) {
  const [kept, setKept] = useState(false);
  return <div class="stack"><p>These recovery codes get you in if you lose your phone. Each works once. They won’t be shown again.</p><ul class="codes">{codes.map((c) => <li>{c}</li>)}</ul>
    <Button icon="copy" onClick={async () => toast((await copy(codes.join('\n'))) ? 'Codes copied.' : 'Select the codes and copy them.')}>Copy codes</Button><label class="check"><input type="checkbox" checked={kept} onChange={(e) => setKept(e.currentTarget.checked)} /><span>I’ve saved these somewhere safe</span></label><Button kind="main big" disabled={!kept} onClick={onDone}>Continue</Button></div>;
}

const NAMES = { CMS_GITHUB_TOKEN: 'a GitHub key that can change this repository', CMS_SECRET: 'at least 32 random characters. Keep a copy: drafts and accounts can’t be read without it', CMS_SETUP_KEY: 'at least 16 characters. You’ll type it once to make the first account' };
export function Gate() {
  const token = /^#invite=([\w-]+)$/.exec(location.hash)?.[1], [invite, setInvite] = useState(null), [bad, setBad] = useState('');
  useEffect(() => { if (token) api('invite', { token }).then(setInvite, (e) => setBad(e.message)); }, []);
  const enter = async () => { history.replaceState(null, '', '/admin/#/'); await load().catch((e) => toast(e.message, { bad: true })); };
  if (S.missing) return <Shell title="Finish setting up"><p>The admin needs these values in Vercel, under Settings, then Environment Variables. Add them and redeploy.</p><dl class="need">{S.missing.map((k) => <><dt>{k}</dt><dd>{NAMES[k]}</dd></>)}</dl></Shell>;
  if (token) return <Shell title={invite?.reset ? 'Set up your sign-in again' : 'Join the website team'}>{bad ? <Err>{bad}</Err> : invite ? <Enrol fixed={invite} finish={(b) => api('accept', { ...b, token })} ok={enter} /> : <p>Checking your link…</p>}</Shell>;
  if (S.setup) return <Shell title="Create the owner account"><Enrol extra start={(b) => api('setupStart', b)} finish={(b) => api('setup', b)} ok={enter} /></Shell>;
  return <Shell title="Sign in"><Login /></Shell>;
}
export const Locked = () => <Dialog title="Sign in to carry on"><p>You’ve been signed out. Your work is still here.</p><Login again /></Dialog>;
export async function signOut() { await api('logout').catch(() => {}); set({ user: null, content: null, drafts: {} }); location.hash = '/'; }

const ROLES = { owner: ['Owner', 'Everything, including people'], editor: ['Editor', 'Write and publish'], author: ['Author', 'Write drafts for someone else to publish'] };
export function People() {
  const [d, setD] = useState(null), [add, setAdd] = useState(false), [link, setLink] = useState(null), [ask, setAsk] = useState(null), refresh = () => api('people').then(setD, (e) => toast(e.message, { bad: true }));
  useEffect(() => { refresh(); }, []);
  const run = async (fn) => { try { await fn(); await refresh(); } catch (e) { toast(e.message, { bad: true }); refresh(); } };
  const show = (name, token) => setLink({ name, url: `${location.origin}/admin/#invite=${token}` });
  return <main class="page"><header class="page-head"><h1>People</h1><p>Everyone signs in with their own password and phone code.</p><Button kind="main" icon="plus" onClick={() => setAdd(true)}>Invite someone</Button></header>
    {!d ? <p class="empty">Loading…</p> : <><ul class="rows">{d.people.map((p) => <li class={p.disabled ? 'off' : ''}><div class="grow"><strong>{p.name}{p.id === S.user.id && ' (you)'}</strong><small>{p.email} · {p.disabled ? 'Access paused' : p.lastLogin ? `Signed in ${when(p.lastLogin)}` : 'Never signed in'}</small></div>
      <select aria-label={`Role for ${p.name}`} value={p.role} onChange={(e) => run(() => api('changePerson', { id: p.id, role: e.currentTarget.value }))}>{Object.entries(ROLES).map(([k, [l]]) => <option value={k}>{l}</option>)}</select>
      <Button kind="small" onClick={() => setAsk({ title: `Reset sign-in for ${p.name}?`, yes: 'Reset sign-in', text: 'They’re signed out everywhere and need the link you’ll get next to choose a new password and phone.', run: async () => show(p.name, (await api('resetPerson', { id: p.id })).token) })}>Reset</Button>
      <Button kind="small" onClick={() => run(() => api('changePerson', { id: p.id, disabled: !p.disabled }))}>{p.disabled ? 'Restore access' : 'Pause access'}</Button>
      <Button kind="small quiet-danger" onClick={() => setAsk({ title: `Remove ${p.name}?`, yes: 'Remove person', danger: true, text: 'They lose access straight away. Their drafts stay.', run: () => api('removePerson', { id: p.id }) })}>Remove</Button></li>)}</ul>
      {d.invites.length > 0 && <><h2>Waiting to join</h2><ul class="rows">{d.invites.map((i) => <li><div class="grow"><strong>{i.name}</strong><small>{i.email} · {i.reset ? 'Resetting sign-in' : ROLES[i.role][0]} · link ends {when(new Date(i.exp).toISOString())}</small></div><Button kind="small quiet-danger" onClick={() => run(() => api('removePerson', { id: i.id }))}>Cancel link</Button></li>)}</ul></>}</>}
    {add && <Invite onClose={() => setAdd(false)} onDone={(n, t) => { setAdd(false); show(n, t); refresh(); }} />}
    {link && <Dialog title={`Send this link to ${link.name}`} onClose={() => setLink(null)}><p>Send it privately. It works once and ends in 7 days.</p><div class="copy"><input readOnly value={link.url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} /><IconButton n="copy" label="Copy link" onClick={async () => (await copy(link.url)) && toast('Link copied.')} /></div></Dialog>}
    {ask && <Confirm {...ask} onClose={() => setAsk(null)} onYes={async () => { await run(ask.run); setAsk(null); }} />}
  </main>;
}
function Invite({ onClose, onDone }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [role, setRole] = useState('editor'), f = useForm(async () => onDone(name, (await api('addPerson', { name, email, role })).token));
  return <Dialog title="Invite someone" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" busy={f.busy} onClick={f.submit}>Make invitation link</Button></>}><form class="stack" onSubmit={f.submit}><Input label="Name" value={name} onInput={setName} maxLength={60} /><Input label="Email" type="email" value={email} onInput={setEmail} />
    <fieldset class="f seg col"><legend>What can they do?</legend>{Object.entries(ROLES).map(([k, [l, h]]) => <label><input type="radio" name="role" checked={role === k} onChange={() => setRole(k)} /><span>{l}<small>{h}</small></span></label>)}</fieldset><Err>{f.error}</Err><button hidden type="submit" /></form></Dialog>;
}
export function Account() {
  const [cur, setCur] = useState(''), [next, setNext] = useState(''), [pw, setPw] = useState(''), [codes, setCodes] = useState(null);
  const a = useForm(async () => { await api('password', { password: cur, next }); setCur(''); setNext(''); toast('Password changed. Other devices are signed out.'); }), b = useForm(async () => { setCodes((await api('newCodes', { password: pw })).codes); setPw(''); });
  return <main class="page slim"><header class="page-head"><h1>Your account</h1><p>{S.user.name}, {S.user.email}. {ROLES[S.user.role][0]}.</p></header>
    <section class="card"><h2>Change password</h2><form class="stack" onSubmit={a.submit}><Input label="Current password" type="password" autocomplete="current-password" required value={cur} onInput={setCur} /><Input label="New password" type="password" autocomplete="new-password" help="At least 12 characters." required value={next} onInput={setNext} /><Err>{a.error}</Err><Button type="submit" busy={a.busy}>Change password</Button></form></section>
    <section class="card"><h2>Recovery codes</h2><p>{S.user.codesLeft} left. Making new ones cancels the old ones.</p><form class="stack" onSubmit={b.submit}><Input label="Password" type="password" autocomplete="current-password" required value={pw} onInput={setPw} /><Err>{b.error}</Err><Button type="submit" busy={b.busy}>Make new codes</Button></form></section>
    <section class="card"><h2>Devices</h2><p>Lost a laptop or used a shared computer? Sign out everywhere except here. For a new phone, an owner resets your sign-in under People.</p><div class="acts"><Button onClick={async () => { try { await api('signOutAll'); toast('Every other device is signed out.'); } catch (e) { toast(e.message, { bad: true }); } }}>Sign out other devices</Button><Button onClick={() => { backup.clear(); signOut(); }}>Sign out</Button></div></section>
    {codes && <Dialog title="New recovery codes"><Codes codes={codes} onDone={() => { setCodes(null); load(); }} /></Dialog>}
  </main>;
}
