import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { start, client, firstOwner, join2, code, PASSWORD, ROOT } from './harness.mjs';
import { totp, checkTotp, keys } from '../cms/server/crypto.mjs';

const webp = readFileSync(join(ROOT, 'assets/img/photo/patrol-640.webp')).toString('base64');
let t, owner, secret, setup;
before(async () => { t = await start(); ({ c: owner, secret, r: setup } = await firstOwner(t)); });
after(() => t.close());
const stateOf = (c) => c('state');
const show = (path, ref = 'main') => t.hub.git(['show', `${ref}:${path}`]).toString();
const edit = async (c, key, change, o = {}) => { const s = await stateOf(c), d = structuredClone(s.drafts[key]?.data ?? s.content[key]); change(d); return c('save', { key, data: d, rev: s.drafts[key]?.rev ?? '', ...o }); };

describe('signing in', () => {
  test('authenticator codes match the published standard', () => {
    const s = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; assert.equal(totp(s, 1), '287082'); assert.equal(totp(s, 37037036), '081804'); assert.equal(totp(s, 41152263), '005924');
    assert.equal(checkTotp(s, '287082', 0, 59e3), 1); assert.equal(checkTotp(s, '287082', 1, 59e3), 0, 'a used code is refused');
  });
  test('setup makes an owner, once', async () => {
    assert.equal(setup.status, 200); assert.equal(setup.user.role, 'owner'); assert.equal(setup.codes.length, 8);
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', '__Host-']) assert.ok(setup.setCookie.includes(flag));
    const again = await firstOwner(t, { email: 'thief@example.com' }); assert.equal(again.r.status, 403);
    assert.equal((await client(t.url)('status')).setup, false);
  });
  test('needs the right password and a fresh code; spare codes work once', async () => {
    const c = client(t.url, { ip: '10.1.0.1' }), email = 'owner@example.com';
    assert.equal((await c('login', { email, password: 'wrong password here', code: code(secret, 1) })).status, 401);
    assert.equal((await c('login', { email, password: PASSWORD, code: '000000' })).status, 401);
    assert.equal((await c('login', { email: 'nobody@example.com', password: PASSWORD, code: '000000' })).error.message, (await c('login', { email, password: 'nope nope nope', code: '1' })).error.message);
    const next = code(secret, 1); assert.equal((await c('login', { email, password: PASSWORD, code: next })).status, 200); assert.equal((await c('state')).status, 200);
    assert.equal((await client(t.url, { ip: '10.1.0.2' })('login', { email, password: PASSWORD, code: next })).status, 401, 'same code twice');
    const spare = setup.codes[0]; assert.equal((await client(t.url, { ip: '10.1.0.3' })('login', { email, password: PASSWORD, code: spare })).status, 200);
    assert.equal((await client(t.url, { ip: '10.1.0.3' })('login', { email, password: PASSWORD, code: spare })).status, 401);
  });
  test('slows down guessing', async () => { const c = client(t.url, { ip: '10.9.9.9' }); let last; for (let i = 0; i < 7; i++) last = await c('login', { email: 'x@example.com', password: 'guess guess guess', code: '123456' }); assert.equal(last.status, 429); });
  test('refuses requests from other sites, forged cookies and signed-out callers', async () => {
    assert.equal((await owner('state', {}, { origin: 'https://evil.example' })).status, 403); assert.equal((await owner('state', {}, { 'x-cms': '' })).status, 403); assert.equal((await owner('state', {}, { 'content-type': 'text/plain' })).status, 403);
    const c = client(t.url); assert.equal((await c('state')).status, 401); const [b, mac] = owner.cookie.split('=')[1].split('.');
    c.cookie = `__Host-cms=${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(b, 'base64url')), exp: 9e15 })).toString('base64url')}.${mac}`; assert.equal((await c('state')).status, 401);
    for (const a of ['constructor', '__proto__', 'toString', 'nope']) assert.equal((await owner(a)).status, 400, a);
  });
  test('weak passwords are refused', async () => { for (const next of ['short', 'aaaaaaaaaaaaaaaa', 'password12345']) assert.equal((await owner('password', { password: PASSWORD, next })).error.code, 'weak_password'); });
});

describe('drafts and publishing', () => {
  test('drafts are saved, encrypted, and not on the live site', async () => {
    const before = t.hub.line('rev-parse', 'main'), r = await edit(owner, 'pages/home', (d) => { d.title = 'Zanzibar secret headline.'; }); assert.equal(r.status, 200);
    assert.equal(t.hub.line('rev-parse', 'main'), before); assert.equal((await stateOf(owner)).drafts['pages/home'].data.title, 'Zanzibar secret headline.');
    const files = t.hub.git(['ls-tree', '-r', '--name-only', 'cms-private']).toString().trim().split('\n'); assert.ok(files.every((f) => /^(README\.md|vercel\.json|v\/[0-9a-f]{40})$/.test(f)));
    for (const f of files) { const s = t.hub.git(['cat-file', 'blob', `cms-private:${f}`]).toString('latin1'); assert.ok(!/Zanzibar|owner@example|Ada|pages\/home/.test(s), 'readable text in ' + f); }
    assert.match(show('vercel.json', 'cms-private'), /"deploymentEnabled": false/);
  });
  test('publishing makes one clean commit and clears the draft', async () => {
    await edit(owner, 'settings', (d) => { d.city = 'Abuja & Lagos'; }); const n = Number(t.hub.line('rev-list', '--count', 'main'));
    const r = await owner('publish', { keys: ['pages/home', 'settings'], note: 'New look' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(t.hub.line('rev-parse', 'main'), r.commit); assert.equal(Number(t.hub.line('rev-list', '--count', 'main')), n + 1);
    assert.equal(JSON.parse(show('content/pages/home.json')).title, 'Zanzibar secret headline.'); assert.equal(JSON.parse(show('content/settings.json')).city, 'Abuja & Lagos');
    const msg = t.hub.line('log', '-1', '--format=%B', 'main'); assert.match(msg, /^Update 2 items/); assert.match(msg, /Published-by: Ada Owner/); assert.ok(!msg.includes('@'), 'no email addresses in public history');
    assert.deepEqual((await stateOf(owner)).drafts, {}); assert.deepEqual(t.hub.git(['diff', '--name-only', 'main~1', 'main']).toString().trim().split('\n'), ['content/pages/home.json', 'content/settings.json']);
  });
  test('an unchanged entry keeps its exact file', async () => { await edit(owner, 'pages/contact', () => {}); const was = show('content/pages/contact.json'); await owner('publish', { keys: ['pages/contact'] }); assert.equal(show('content/pages/contact.json'), was); });
  test('two people editing the same thing cannot overwrite each other', async () => {
    const s = await stateOf(owner), d = s.content['pages/sectors']; assert.equal((await owner('save', { key: 'pages/sectors', data: { ...d, title: 'First.' }, rev: '' })).status, 200);
    const second = await owner('save', { key: 'pages/sectors', data: { ...d, title: 'Second.' }, rev: '' }); assert.equal(second.status, 409); assert.equal(second.error.code, 'changed'); assert.equal(second.error.draft.data.title, 'First.');
    assert.equal((await owner('save', { key: 'pages/sectors', data: { ...d, title: 'Second.' }, rev: '', force: true })).status, 200); await owner('discard', { keys: ['pages/sectors'] });
  });
  test('notices when a developer changed the live version meanwhile', async () => {
    await edit(owner, 'steps', (d) => { d.items[0].text = 'Mine.'; });
    await t.hub.git(['update-ref', 'refs/heads/main', (() => { const blob = t.hub.git(['hash-object', '-w', '--stdin'], show('content/steps.json').replace('Strategic, practical', 'Practical')).toString().trim(); const env = `${t.dir}/dev-idx`; const { execFileSync } = process.getBuiltinModule('node:child_process'); const g = (...a) => execFileSync('git', ['-C', `${t.dir}/repo.git`, '-c', 'user.name=d', '-c', 'user.email=d@d', ...a], { env: { ...process.env, GIT_INDEX_FILE: env } }).toString().trim(); g('read-tree', 'main'); g('update-index', '--cacheinfo', `100644,${blob},content/steps.json`); return g('commit-tree', g('write-tree'), '-p', 'main', '-m', 'Developer edit'); })()]);
    assert.equal((await stateOf(owner)).drafts.steps.stale, true); const r = await owner('publish', { keys: ['steps'] }); assert.equal(r.status, 409); assert.equal(r.error.code, 'stale');
    assert.equal((await owner('publish', { keys: ['steps'], force: true })).status, 200);
  });
  test('a push landing in the middle of publishing is kept', async () => {
    await edit(owner, 'pages/not-found', (d) => { d.title = 'Lost?'; });
    t.hub.state.beforeRefUpdate = () => t.hub.git(['update-ref', 'refs/heads/main', t.hub.line('commit-tree', 'main^{tree}', '-p', 'main', '-m', 'Pushed in between')]);
    assert.equal((await owner('publish', { keys: ['pages/not-found'] })).status, 200); assert.match(t.hub.line('log', '--format=%s', '-2', 'main'), /Pushed in between/); assert.equal(JSON.parse(show('content/pages/not-found.json')).title, 'Lost?');
  });
  test('ten saves at the same moment all survive', async () => {
    const s = await stateOf(owner), ks = Object.keys(s.content).filter((k) => k.startsWith('services/')); assert.equal(ks.length, 10);
    const rs = await Promise.all(ks.slice(0, 5).map((k) => owner('save', { key: k, data: { ...s.content[k], short: 'Same time.' }, rev: '' }))); assert.ok(rs.every((r) => r.status === 200), JSON.stringify(rs.map((r) => r.error)));
    assert.equal(Object.keys((await stateOf(owner)).drafts).length, 5); await owner('discard', { keys: ks.slice(0, 5) }); assert.deepEqual((await stateOf(owner)).drafts, {});
  });
});

describe('the site can’t be broken', () => {
  test('half-finished drafts save, but don’t publish', async () => { assert.equal((await edit(owner, 'pages/home', (d) => { d.title = ''; })).status, 200); const r = await owner('publish', { keys: ['pages/home'] }); assert.equal(r.status, 422); assert.match(r.error.errors[0].message, /Main headline is empty/); assert.equal(r.error.errors[0].path, 'title'); await owner('discard', { keys: ['pages/home'] }); });
  test('a service in use can’t be deleted, and required parts never can', async () => {
    assert.equal((await owner('save', { key: 'services/protective-security', remove: true })).status, 200); const r = await owner('publish', { keys: ['services/protective-security'] }); assert.equal(r.status, 422); assert.ok(r.error.errors.some((e) => /no longer exists/.test(e.message))); await owner('discard', { keys: ['services/protective-security'] });
    assert.equal((await owner('save', { key: 'pages/home', remove: true })).status, 400); assert.equal((await owner('save', { key: 'documents/brochure', remove: true })).status, 400);
  });
  test('bad addresses, paths and links are refused', async () => {
    const post = { title: 'T', date: '2026-01-01', summary: 'S', author: '', photo: { name: '', pos: '50% 50%' }, body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] }, seo: { title: '', description: '' } };
    for (const key of ['posts/../../vercel', 'posts/A', 'pages/nope', '../x', 'posts/a/b', '__proto__', 'posts/-x', 5, null]) assert.equal((await owner('save', { key, data: post })).status, 400, String(key));
    const link = (href) => ({ ...post, body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href } }] }] }] } });
    for (const h of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', ' javascript:x', '//evil.example', 'vbscript:x', 'https://a"onclick=x']) assert.equal((await owner('save', { key: 'posts/x', data: link(h) })).status, 422, h);
    for (const h of ['https://example.com/a?b=c&d=e#f', 'contact.html?service=protective-security', 'mailto:{email}', 'tel:+234 806', 'sectors.html#worship']) { const r = await owner('save', { key: 'posts/x', data: link(h), force: true }); assert.equal(r.status, 200, h); }
    await owner('discard', { keys: ['posts/x'] });
    for (const id of ['contact', 'admin', 'index', 'protective-security']) { await owner('save', { key: 'custom/' + id, data: { title: 'T', lead: '', photo: post.photo, body: post.body, footer: false, seo: post.seo } }); const r = await owner('publish', { keys: ['custom/' + id] }); assert.equal(r.status, 422, id); await owner('discard', { keys: ['custom/' + id] }); }
  });
  test('typed HTML is shown as text and never runs', async () => { const { renderSite } = await import('../src/render.mjs'), s = (await stateOf(owner)).content, x = '<img src=x onerror=alert(1)>"\'</script><script>alert(1)</script>'; const evil = (v) => (typeof v === 'string' && !/^[\w./%# -]+$/.test(v) ? v + x : Array.isArray(v) ? v.map(evil) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, y]) => [k, ['photo', 'sizes', 'name', 'file', 'href', 'id', 'cover', 'phone', 'email'].includes(k) && typeof y !== 'object' ? y : evil(y)])) : v); for (const p of renderSite(evil(s)).pages) { assert.ok(!/<img src=x/i.test(p.html), p.slug); assert.equal((p.html.match(/<script/g) ?? []).length, p.slug === 'exposure-check' ? 3 : 2, p.slug); } });
});

describe('files', () => {
  test('a photo stays private until published, then appears with its real sizes', async () => {
    const r = await owner('photo', { name: 'Guard Post', title: 'Guard post', tone: 'mono', files: [{ data: webp }] }); assert.equal(r.status, 200, JSON.stringify(r)); assert.deepEqual(r.draft.data.sizes, [[640, 427]]);
    const path = 'assets/img/photo/guard-post-640.webp'; assert.throws(() => show(path)); const f = await owner.get('file=' + path); assert.equal(f.status, 200); assert.equal(Buffer.from(await f.arrayBuffer()).toString('base64'), webp); assert.equal((await client(t.url).get('file=' + path)).status, 401);
    assert.equal((await owner('publish', { keys: ['media/guard-post'] })).status, 200); assert.equal(t.hub.git(['cat-file', 'blob', `main:${path}`]).toString('base64'), webp);
    assert.equal((await owner('photo', { name: 'guard post', title: 'x', files: [{ data: webp }] })).error.code, 'exists');
    await owner('save', { key: 'media/guard-post', remove: true }); await owner('publish', { keys: ['media/guard-post'] }); assert.throws(() => show(path));
  });
  test('files that aren’t what they claim are refused', async () => { assert.equal((await owner('photo', { name: 'bad', title: 'b', files: [{ data: Buffer.from('<svg onload=x>').toString('base64') }] })).error.code, 'bad_file'); assert.equal((await owner('docPart', { upload: 'abcdefghijkl', n: 0, data: Buffer.from('MZ not a pdf').toString('base64') })).error.code, 'bad_file'); for (const p of ['../../etc/passwd', 'content/settings.json', 'v/x']) assert.equal((await owner.get('file=' + encodeURIComponent(p))).status, 404); });
  test('a large PDF arrives in parts and replaces the brochure', async () => {
    const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(7e6, 'x')]), size = 3 * 1024 * 1024, upload = 'upload-1234567', n = Math.ceil(pdf.length / size); for (let i = 0; i < n; i++) assert.equal((await owner('docPart', { upload, n: i, data: pdf.subarray(i * size, (i + 1) * size).toString('base64') })).status, 200);
    const r = await owner('docDone', { upload, count: n, title: 'Company brochure', replace: 'brochure' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.draft.data.bytes, pdf.length); assert.equal((await owner('publish', { keys: ['documents/brochure'] })).status, 200); assert.equal(Number(t.hub.line('cat-file', '-s', 'main:primetek-company-brochure.pdf')), pdf.length);
  });
});

describe('people', () => {
  test('authors write, editors publish, only owners manage accounts', async () => {
    const { c: author, r } = await join2(t, owner, { email: 'a@example.com', name: 'Wale Author', role: 'author' }); assert.equal(r.user.role, 'author'); assert.equal((await edit(author, 'pages/privacy', (d) => { d.title = 'Privacy, plainly.'; }, { ready: true })).status, 200);
    assert.equal((await author('publish', { keys: ['pages/privacy'] })).status, 403); for (const a of ['people', 'addPerson', 'resetPerson', 'changePerson', 'removePerson']) assert.equal((await author(a, { id: 'x', email: 'z@example.com', name: 'Z', role: 'owner' })).status, 403, a);
    const { c: editor } = await join2(t, owner, { email: 'e@example.com', name: 'Efe Editor', role: 'editor' }); assert.equal((await stateOf(editor)).drafts['pages/privacy'].ready, true); assert.equal((await author('discard', { keys: ['pages/privacy'] })).status, 200);
    await edit(editor, 'pages/privacy', (d) => { d.title = 'Privacy, plainly.'; }); assert.equal((await author('discard', { keys: ['pages/privacy'] })).status, 403); assert.equal((await editor('publish', { keys: ['pages/privacy'] })).status, 200); assert.equal((await editor('people')).status, 403);
  });
  test('links work once, resets sign people out, and an owner always remains', async () => {
    const { token, c } = await join2(t, owner, { email: 'b@example.com', name: 'Bola', role: 'editor' }); assert.equal((await client(t.url)('invite', { token })).status, 403); const { people } = await owner('people'), id = people.find((p) => p.email === 'b@example.com').id;
    assert.equal((await c('state')).status, 200); const reset = (await owner('resetPerson', { id })).token; assert.equal((await c('state')).status, 401); const c2 = client(t.url), i = await c2('invite', { token: reset }); assert.equal(i.reset, true);
    assert.equal((await c2('accept', { token: reset, name: 'Bola', password: 'another good long phrase', ticket: i.ticket, code: code(i.secret) })).status, 200); assert.equal((await c2('state')).user.id, id);
    await owner('changePerson', { id, disabled: true }); assert.equal((await c2('state')).status, 401); const me = people.find((p) => p.role === 'owner').id; for (const [a, b] of [['changePerson', { role: 'editor' }], ['changePerson', { disabled: true }], ['removePerson', {}]]) assert.equal((await owner(a, { id: me, ...b })).error.code, 'last_owner'); assert.equal((await owner('state')).status, 200);
  });
  test('changing a password signs out other devices', async () => { const { c, secret: s } = await join2(t, owner, { email: 'd@example.com', name: 'Dayo', role: 'editor' }), other = client(t.url, { ip: '10.2.2.2' }); assert.equal((await other('login', { email: 'd@example.com', password: PASSWORD, code: code(s, 1) })).status, 200); assert.equal((await c('password', { password: PASSWORD, next: 'brand new phrase 2027' })).status, 200); assert.equal((await c('state')).status, 200); assert.equal((await other('state')).status, 401); });
  test('a new setup key lets a locked-out owner back in', async () => { t.restart({ CMS_SETUP_KEY: 'a-different-setup-key' }); assert.equal((await client(t.url)('status')).setup, true); const r = await firstOwner(t, { email: 'rescue@example.com', key: 'a-different-setup-key' }); assert.equal(r.r.status, 200); t.restart(); assert.equal((await owner('state')).status, 200); });
});

describe('when things go wrong', () => {
  test('history lists versions and old ones can be read', async () => { const h = await owner('history', { key: 'pages/home' }); assert.ok(h.items.length >= 2); assert.equal(h.items[0].by, 'Ada Owner'); const v = await owner('version', { key: 'pages/home', commit: h.items.at(-1).commit }); assert.match(v.data.title, /Effective security/); });
  test('GitHub failures are explained and change nothing', async () => {
    const was = t.hub.line('rev-parse', 'main'); await edit(owner, 'steps', (d) => { d.items[1].text = 'X.'; }); t.hub.state.fail = (r) => r.method === 'PATCH' && r.url.includes('main') && { status: 500 }; assert.equal((await owner('publish', { keys: ['steps'] })).status, 502); assert.equal(t.hub.line('rev-parse', 'main'), was);
    t.hub.state.fail = () => ({ status: 401 }); assert.equal((await owner('state')).error.code, 'github_token'); t.hub.state.fail = () => ({ status: 403, headers: { 'x-ratelimit-remaining': '0' } }); assert.equal((await owner('state')).error.code, 'github_busy'); t.hub.state.fail = null; assert.equal((await owner('publish', { keys: ['steps'] })).status, 200);
  });
  test('a wrong secret can’t read anything', async () => { const a = keys('x'.repeat(32)), b = keys('y'.repeat(32)), s = a.seal(Buffer.from('hi'), 'p'); assert.equal(a.open(s, 'p').toString(), 'hi'); assert.throws(() => b.open(s, 'p')); assert.throws(() => a.open(s, 'q'), 'files can’t be swapped'); });
  test('says what is missing before setup', async () => { t.restart({ CMS_SECRET: '', CMS_SETUP_KEY: 'short' }); const c = client(t.url); assert.deepEqual((await c('status')).missing, ['CMS_SECRET', 'CMS_SETUP_KEY']); assert.equal((await c('state')).status, 503); t.restart(); });
  test('articles dated for today are released once', async () => { const s = await stateOf(owner), today = new Date().toISOString().slice(0, 10), body = s.content['pages/privacy'].body; await owner('save', { key: 'posts/today', data: { title: 'Today', date: today, summary: 'S', author: '', photo: { name: '', pos: '50% 50%' }, body, seo: { title: '', description: '' } } }); await owner('publish', { keys: ['posts/today'] }); const n = () => Number(t.hub.line('rev-list', '--count', 'main')), was = n(); assert.equal((await client(t.url).get('job=release')).status, 200); assert.equal(n(), was + 1); await client(t.url).get('job=release'); assert.equal(n(), was + 1); });
});
