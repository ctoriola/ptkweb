// The CMS's one endpoint. POST { action, ... } for everything; GET for draft files and the daily schedule.
import { Problem } from './github.mjs';
import { Store } from './store.mjs';
import { sha256, token, same, hashPassword, checkPassword, passwordProblem, newTotpSecret, checkTotp } from './crypto.mjs';
import { locate, slugify } from '../schema.mjs';

const COOKIE = '__Host-cms', HOURS = 12, ROLES = ['owner', 'editor', 'author'], MB = 1024 * 1024;
const NEEDED = ['CMS_GITHUB_TOKEN', 'CMS_REPO', 'CMS_SECRET', 'CMS_SETUP_KEY'];
const REPO = 'ctoriola/ptkweb'; // used when CMS_REPO is not set
const bad = (message, code = 'bad_request', status = 400) => { throw new Problem(status, code, message); };
const str = (v, max = 300) => (typeof v === 'string' && v.length <= max ? v.trim() : bad('Something in that request wasn’t right.'));
const emailOf = (v) => { const e = str(v, 120).toLowerCase(); return /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(e) ? e : bad('Enter a full email address.'); };
const nameOf = (v) => { const n = str(v, 60).replace(/[\r\n<>]/g, ' ').trim(); return n || bad('Enter a name.'); };
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, disabled: Boolean(u.disabled), lastLogin: u.lastLogin ?? null, codesLeft: u.codes.length });

/* Slows guessing. Held in memory per server instance; the authenticator code is the stronger barrier. */
const tries = new Map(), WINDOW = 15 * 60e3;
const hot = (key, max) => { const t = (tries.get(key) ?? []).filter((x) => x > Date.now() - WINDOW); tries.set(key, t); return t.length >= max; };
const miss = (...ks) => { for (const k of ks) tries.set(k, [...(tries.get(k) ?? []), Date.now()]); if (tries.size > 5000) tries.delete(tries.keys().next().value); };
function guard(ip, who) { if (hot('ip:' + ip, 20) || hot(`pair:${ip}:${who}`, 6) || hot('who:' + who, 40)) bad('Too many attempts. Wait 15 minutes and try again.', 'slow_down', 429); }

const makeCodes = () => Array.from({ length: 8 }, () => token(9).replace(/[-_]/g, 'x').toLowerCase().replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3'));
const newUser = async ({ name, email, role, password, secret, step }) => { const codes = makeCodes(); return { codes, user: { id: crypto.randomUUID(), name, email, role, pass: await hashPassword(password), totp: secret, totpAfter: step, codes: codes.map((c) => sha256(c)), sv: 1, lastLogin: new Date().toISOString() } }; };

export function createHandler({ env = process.env, root = process.cwd() } = {}) {
  env = { ...env, CMS_REPO: env.CMS_REPO || REPO };
  const missing = NEEDED.filter((k) => !env[k] || (k === 'CMS_SECRET' && env[k].length < 32) || (k === 'CMS_SETUP_KEY' && env[k].length < 16));
  const store = missing.length ? null : new Store(env, root);
  const cookie = (v, age) => `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
  const setupOpen = (u) => !u.setupUsed.includes(sha256(env.CMS_SETUP_KEY));

  async function whoami(req) {
    const s = store.k.verify(/(?:^|;\s*)__Host-cms=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]); if (!s) return null;
    const u = (await store.users()).list.find((x) => x.id === s.id); return u && !u.disabled && u.sv === s.sv ? u : null;
  }
  const session = (u) => cookie(store.k.sign({ id: u.id, sv: u.sv, exp: Date.now() + HOURS * 3600e3 }), HOURS * 3600);
  const enrolment = (email) => { const secret = newTotpSecret(); return { secret, uri: `otpauth://totp/${encodeURIComponent('PrimeTEK website')}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent('PrimeTEK website')}`, ticket: store.k.sign({ use: 'enrol', secret, email, exp: Date.now() + 20 * 60e3 }) }; };
  const enrolled = (b, email) => { const t = store.k.verify(b.ticket); if (t?.use !== 'enrol' || t.email !== email) bad('That took too long. Reload the page and start again.', 'expired'); const step = checkTotp(t.secret, b.code); if (!step) bad('That code isn’t right. Check the time on your phone is set automatically, then use the newest code.', 'bad_code'); return { secret: t.secret, step }; };
  const goodPassword = (pw, who) => { const p = passwordProblem(pw, who); if (p) bad(p, 'weak_password'); return pw; };

  const open = { // no sign-in needed
    status: async (b, { req }) => { if (missing.length) return { missing }; const [u, me] = [await store.users(), await whoami(req)]; return { setup: setupOpen(u) && !me, user: me && publicUser(me) }; },
    setupStart: async (b, { ip }) => { guard(ip, 'setup'); const u = await store.users(); if (!setupOpen(u) || !same(str(b.key), env.CMS_SETUP_KEY)) { miss('ip:' + ip, `pair:${ip}:setup`); bad('That setup key isn’t right, or it has been used already.', 'bad_key', 403); } return enrolment(emailOf(b.email)); },
    setup: async (b, { ip }) => {
      guard(ip, 'setup'); if (!same(str(b.key), env.CMS_SETUP_KEY)) { miss('ip:' + ip, `pair:${ip}:setup`); bad('That setup key isn’t right.', 'bad_key', 403); }
      if (!setupOpen(await store.users())) bad('Setup is already finished. Sign in instead.', 'bad_key', 403);
      const email = emailOf(b.email), name = nameOf(b.name), password = goodPassword(b.password, { name, email }), t = enrolled(b, email), made = await newUser({ name, email, role: 'owner', password, ...t });
      await store.changeUsers((u) => { if (!setupOpen(u)) bad('Setup is already finished. Sign in instead.', 'bad_key', 403); u.list = [...u.list.filter((x) => x.email !== email), made.user]; u.setupUsed.push(sha256(env.CMS_SETUP_KEY)); });
      return { user: publicUser(made.user), codes: made.codes, cookie: session(made.user) };
    },
    login: async (b, { ip }) => {
      const email = str(b.email, 120).toLowerCase(), code = str(b.code, 40); guard(ip, email);
      const no = () => { miss('ip:' + ip, `pair:${ip}:${email}`, 'who:' + email); bad('Those details don’t match. Check your email, password and code.', 'no_match', 401); };
      const found = (await store.users()).list.find((x) => x.email === email && !x.disabled);
      if (!(await checkPassword(str(b.password, 200), found?.pass))) no();
      let me; // the code is checked while saving, so the same one can't be used twice at once
      const ok = await store.changeUsers((u) => {
        me = u.list.find((x) => x.id === found.id && x.pass === found.pass && !x.disabled); if (!me) return false;
        const step = checkTotp(me.totp, code, me.totpAfter), spare = me.codes.indexOf(sha256(code.toLowerCase()));
        if (step) me.totpAfter = step; else if (spare >= 0) me.codes.splice(spare, 1); else return false;
        me.lastLogin = new Date().toISOString(); return true;
      });
      if (!ok) no();
      return { user: publicUser(me), cookie: session(me) };
    },
    logout: async () => ({ cookie: cookie('', 0) }),
    invite: async (b, { ip }) => { guard(ip, 'invite'); const i = await findInvite(b, ip); return { name: i.name, email: i.email, role: i.role, reset: Boolean(i.userId), ...enrolment(i.email) }; },
    accept: async (b, { ip }) => {
      guard(ip, 'invite'); const i = await findInvite(b, ip), name = nameOf(b.name), password = goodPassword(b.password, { name, email: i.email }), t = enrolled(b, i.email), made = await newUser({ name, email: i.email, role: i.role, password, ...t });
      await store.changeUsers((u) => {
        if (!u.invites.some((x) => x.id === i.id)) bad('This link has already been used.', 'bad_link', 403);
        u.invites = u.invites.filter((x) => x.id !== i.id); const old = u.list.find((x) => x.id === i.userId);
        if (i.userId) { if (!old) bad('That account was removed.', 'bad_link', 403); Object.assign(made.user, { id: old.id, sv: old.sv + 1, role: old.role }); }
        u.list = [...u.list.filter((x) => x.email !== i.email && x.id !== i.userId), made.user];
      });
      return { user: publicUser(made.user), codes: made.codes, cookie: session(made.user) };
    },
  };
  async function findInvite(b, ip) { const i = (await store.users()).invites.find((x) => x.hash === sha256(str(b.token, 100)) && x.exp > Date.now()); if (!i) { miss('ip:' + ip, `pair:${ip}:invite`); bad('This link has expired or was already used. Ask an owner for a new one.', 'bad_link', 403); } return i; }

  const publisher = (me) => { if (me.role === 'author') bad('Your account can write drafts. Ask an editor or owner to publish.', 'not_allowed', 403); };
  const owner = (me) => { if (me.role !== 'owner') bad('Only an owner can do that.', 'not_allowed', 403); };
  const confirm = async (me, b, ip) => { guard(ip, me.email); if (!(await checkPassword(str(b.password, 200), me.pass))) { miss(`pair:${ip}:${me.email}`, 'who:' + me.email); bad('That password isn’t right.', 'no_match', 403); } };
  const active = (u) => u.list.filter((x) => x.role === 'owner' && !x.disabled);
  const link = (user, by, u) => { const t = token(32); u.invites = [...u.invites.filter((x) => x.exp > Date.now() && x.email !== user.email), { ...user, id: crypto.randomUUID(), hash: sha256(t), exp: Date.now() + 7 * 864e5, by: by.name }]; return t; };
  const file64 = (v, max, what) => { if (typeof v !== 'string' || v.length > max * 1.4) bad(`${what} is too large.`, 'too_large', 413); return Buffer.from(v, 'base64'); };

  const signedIn = {
    state: async (b, { me }) => ({ ...(await store.state()), user: publicUser(me) }),
    save: async (b, { me }) => { if (['media', 'documents'].includes(locate(b.key)?.name) && !b.remove) bad('Upload files from the library.'); return { draft: await store.save(b, me) }; },
    retitle: async (b, { me }) => { // rename a published photo or document without a new file
      const at = locate(b.key); if (!at || !['media', 'documents'].includes(at.name)) bad('That entry doesn’t exist.');
      const cur = (await store.state()).content[b.key]; if (!cur) bad('Publish this file first, then rename it.');
      return { draft: await store.save({ key: b.key, data: { ...cur, title: str(b.title, 80) }, rev: b.rev ?? '' }, me) };
    },
    discard: async (b, { me }) => { const names = list(b.keys); if (me.role === 'author') { const { drafts } = await store.state(); if (names.some((n) => drafts[n] && drafts[n].byId !== me.id)) bad('You can only discard your own drafts.', 'not_allowed', 403); } await store.discard(names); return {}; },
    publish: async (b, { me }) => { publisher(me); return { commit: await store.publish(list(b.keys), me, { force: b.force === true, note: str(b.note ?? '', 300) }) }; },
    history: async (b) => ({ items: await store.history(b.key && locate(b.key) ? b.key : null) }),
    version: async (b) => ({ data: await store.version(b.key, str(b.commit, 40)) }),
    photo: async (b, { me }) => {
      const id = slugify(str(b.name, 80)); if (!id) bad('Give the photo a name.');
      const { content } = await store.state(), old = content['media/' + (b.replace ? str(b.replace, 90) : id)];
      if (!b.replace && old) bad('A photo with that name already exists. Choose another name.', 'exists', 409); if (b.replace && !old) bad('That photo doesn’t exist.');
      const name = old?.name ?? id, dir = `assets/img/${name.includes('/') ? '' : 'photo/'}${name}`, files = {}, sizes = [];
      if (!Array.isArray(b.files) || !b.files.length || b.files.length > 4) bad('The photo didn’t arrive. Try again.');
      for (const f of b.files) { const buf = file64(f.data, 2 * MB, 'This photo'), dim = webpSize(buf); if (!dim || dim[0] > 4000 || dim[1] > 4000) bad('The photo couldn’t be read. Try another file.', 'bad_file'); if (files[`${dir}-${dim[0]}.webp`]) continue; files[`${dir}-${dim[0]}.webp`] = buf; sizes.push(dim); }
      if (b.share) { const j = file64(b.share, MB, 'This photo'); if (j[0] !== 0xff || j[1] !== 0xd8) bad('The photo couldn’t be read. Try another file.', 'bad_file'); files[`${dir}-share.jpg`] = j; }
      sizes.sort((x, y) => x[0] - y[0]);
      const key = 'media/' + name.replace('/', '--');
      return { key, draft: await store.addFiles(key, { title: str(b.title, 80) || id, name, sizes, tone: b.tone === 'original' ? 'original' : 'mono', share: Boolean(b.share) }, files, me) };
    },
    docPart: async (b) => { const n = Number(b.n); if (!/^[\w-]{10,60}$/.test(b.upload ?? '') || !Number.isInteger(n) || n < 0 || n > 9) bad('The upload didn’t start properly. Try again.'); const buf = file64(b.data, 3 * MB, 'This file'); if (n === 0 && buf.subarray(0, 5).toString() !== '%PDF-') bad('That isn’t a PDF.', 'bad_file'); await store.putChunk(b.upload, n, buf); return {}; },
    docDone: async (b, { me }) => {
      const count = Number(b.count); if (!/^[\w-]{10,60}$/.test(b.upload ?? '') || !Number.isInteger(count) || count < 1 || count > 10) bad('The upload didn’t finish. Try again.');
      const title = str(b.title, 80), { content } = await store.state(), old = b.replace && content['documents/' + b.replace], id = old ? b.replace : slugify(title);
      if (!id) bad('Give the document a name.'); if (b.replace && !old) bad('That document doesn’t exist.'); if (!old && content['documents/' + id]) bad('A document with that name already exists.', 'exists', 409);
      const buf = await store.joinChunks(b.upload, count); if (buf.subarray(0, 5).toString() !== '%PDF-' || buf.length > 20 * MB) bad('Use a PDF under 20 MB.', 'bad_file');
      const path = old?.file ?? `files/${id}.pdf`;
      return { key: 'documents/' + id, draft: await store.addFiles('documents/' + id, { title: title || old.title, file: path, bytes: buf.length }, { [path]: buf }, me) };
    },
    /* accounts */
    people: async (b, { me }) => { owner(me); const u = await store.users(); return { people: u.list.map(publicUser), invites: u.invites.filter((i) => i.exp > Date.now()).map(({ id, name, email, role, exp, userId }) => ({ id, name, email, role, exp, reset: Boolean(userId) })) }; },
    addPerson: async (b, { me }) => { owner(me); const email = emailOf(b.email), name = nameOf(b.name), role = ROLES.includes(b.role) ? b.role : bad('Choose a role.'); return { token: await store.changeUsers((u) => { if (u.list.some((x) => x.email === email)) bad('Someone with that email already has an account.', 'exists', 409); return link({ email, name, role }, me, u); }) }; },
    resetPerson: async (b, { me }) => { owner(me); return { token: await store.changeUsers((u) => { const p = u.list.find((x) => x.id === b.id) ?? bad('That account doesn’t exist.'); p.sv++; return link({ email: p.email, name: p.name, role: p.role, userId: p.id }, me, u); }) }; },
    changePerson: async (b, { me }) => { owner(me); await store.changeUsers((u) => { const p = u.list.find((x) => x.id === b.id) ?? bad('That account doesn’t exist.'); if (b.role) p.role = ROLES.includes(b.role) ? b.role : bad('Choose a role.'); if (typeof b.disabled === 'boolean') { p.disabled = b.disabled; p.sv++; } if (!active(u).length) bad('Keep at least one active owner.', 'last_owner', 409); }); return {}; },
    removePerson: async (b, { me }) => { owner(me); await store.changeUsers((u) => { u.list = u.list.filter((x) => x.id !== b.id); u.invites = u.invites.filter((x) => x.id !== b.id && x.userId !== b.id); if (!active(u).length) bad('Keep at least one active owner.', 'last_owner', 409); }); return {}; },
    password: async (b, { me, ip }) => { await confirm(me, b, ip); const pass = await hashPassword(goodPassword(b.next, me)); let u2; await store.changeUsers((u) => { u2 = u.list.find((x) => x.id === me.id); u2.pass = pass; u2.sv++; }); return { cookie: session(u2) }; },
    newCodes: async (b, { me, ip }) => { await confirm(me, b, ip); const codes = makeCodes(); await store.changeUsers((u) => { u.list.find((x) => x.id === me.id).codes = codes.map((c) => sha256(c)); }); return { codes }; },
    signOutAll: async (b, { me }) => { let u2; await store.changeUsers((u) => { u2 = u.list.find((x) => x.id === me.id); u2.sv++; }); return { cookie: session(u2) }; },
  };
  const list = (v) => (Array.isArray(v) && v.length <= 200 && v.every((k) => locate(k)) ? v : bad('Choose at least one item.'));

  let releasedAt = 0;
  return async function handle(req, res) {
    const send = (status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', ...headers }); res.end(JSON.stringify(body)); };
    try {
      const url = new URL(req.url, 'http://x'), ip = String(req.headers['x-real-ip'] ?? req.socket?.remoteAddress ?? '');
      if (req.method === 'GET') {
        if (!store) return send(503, { error: { code: 'not_ready', message: 'The CMS isn’t set up yet.' } });
        if (url.searchParams.get('job') === 'release') { if (Date.now() - releasedAt < 6e5) return send(200, { ok: true }); releasedAt = Date.now(); const r = await store.releaseDue(); return send(200, { ok: true, commit: r.commit }); } // safe to call by anyone: at most one update a day
        const path = url.searchParams.get('file') ?? ''; if (!(await whoami(req))) return send(401, { error: { code: 'signed_out', message: 'Please sign in.' } });
        const m = /^(?:assets\/img|files)\/[a-z0-9/-]+\.(webp|jpg|pdf)$|^[a-z0-9-]+\.(pdf)$/.exec(path), buf = m && await store.draftFile(path);
        if (!buf) return send(404, { error: { code: 'not_found', message: 'That file isn’t here.' } });
        res.writeHead(200, { 'content-type': { webp: 'image/webp', jpg: 'image/jpeg', pdf: 'application/pdf' }[m[1] ?? m[2]], 'cache-control': 'private, max-age=300', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }); return res.end(buf);
      }
      if (req.method !== 'POST') return send(405, { error: { code: 'method', message: 'Not allowed.' } }, { allow: 'GET, POST' });
      // Another website can't send this header or this content type without permission, and the origin must be ours.
      const host = req.headers['x-forwarded-host'] ?? req.headers.host; let from = ''; try { from = new URL(req.headers.origin ?? '').host; } catch { /* missing */ }
      if (req.headers['x-cms'] !== '1' || !/^application\/json/.test(req.headers['content-type'] ?? '') || from !== host) return send(403, { error: { code: 'origin', message: 'That request didn’t come from the admin.' } });
      const b = await readBody(req); if (!b || typeof b !== 'object' || typeof b.action !== 'string') bad('Something in that request wasn’t right.');
      if (!store && b.action !== 'status') return send(503, { error: { code: 'not_ready', message: 'The CMS isn’t set up yet.' } });
      let out;
      if (Object.hasOwn(open, b.action)) { if (hot('open:' + ip, 150)) bad('Too many requests. Wait 15 minutes and try again.', 'slow_down', 429); miss('open:' + ip); out = await open[b.action](b, { req, ip }); }
      else if (Object.hasOwn(signedIn, b.action)) { const me = await whoami(req); if (!me) return send(401, { error: { code: 'signed_out', message: 'You’ve been signed out. Sign in again to carry on.' } }); out = await signedIn[b.action](b, { req, ip, me }); }
      else bad('Something in that request wasn’t right.');
      const { cookie: c, ...body } = out; send(200, body, c ? { 'set-cookie': c } : {});
    } catch (e) {
      if (e instanceof Problem) return send(e.status, { error: { code: e.code, message: e.message, ...e.extra } });
      console.error('cms', e?.stack ?? e); send(500, { error: { code: 'server', message: 'Something went wrong on the server. Nothing was published.' } });
    }
  };
}

async function readBody(req) {
  let body; try { body = req.body; } catch { bad('Something in that request wasn’t right.'); } // Vercel has read it already
  if (body !== undefined) return Buffer.isBuffer(body) || typeof body === 'string' ? parse(String(body)) : body;
  const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > 4.5 * MB) bad('That file is too large.', 'too_large', 413); parts.push(c); }
  return parse(Buffer.concat(parts).toString());
}
const parse = (s) => { try { return JSON.parse(s); } catch { return bad('Something in that request wasn’t right.'); } };

// Reads the real width and height out of a WebP file, so the name on disk always tells the truth.
export function webpSize(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
}
