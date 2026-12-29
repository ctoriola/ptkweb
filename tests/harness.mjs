// A throwaway copy of the site: real git repository, stand-in GitHub, real CMS server.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mockGitHub } from './mock-github.mjs';
import { createHandler } from '../cms/server/handler.mjs';
import { totp } from '../cms/server/crypto.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.pdf': 'application/pdf', '.ico': 'image/x-icon' };

export async function start({ port = 0, env = {}, keep, onPublish } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cms-')), work = join(dir, 'work'), bare = join(dir, 'repo.git');
  const git = (...a) => execFileSync('git', a, { stdio: 'pipe' });
  for (const f of ['content', 'assets/img', 'primetek-company-brochure.pdf', 'primetek-capability-statement.pdf']) cpSync(join(ROOT, f), join(work, f), { recursive: true });
  git('init', '-q', '-b', 'main', work); git('-C', work, 'add', '-A'); git('-C', work, '-c', 'user.name=Dev', '-c', 'user.email=dev@example.com', 'commit', '-q', '-m', 'Start'); git('clone', '-q', '--bare', work, bare);
  const hub = await mockGitHub(bare);
  const full = { CMS_GITHUB_TOKEN: hub.token, CMS_REPO: hub.name, CMS_GITHUB_API: hub.url, CMS_SECRET: 'test-secret-'.repeat(4), CMS_SETUP_KEY: 'setup-key-for-tests-only', ...env };
  let handler = createHandler({ env: full, root: ROOT }), version = '';
  const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json')));
  const adminHeaders = Object.fromEntries(vercel.headers.find((h) => h.source.startsWith('/admin')).headers.map((h) => [h.key, h.value])), siteHeaders = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/api/cms') return handler(req, res);
    if (path === '/version.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ commit: version })); }
    let f = join(ROOT, 'dist', path); if (path.includes('..')) f = ''; if (f && existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    const ok = f && existsSync(f); res.writeHead(ok ? 200 : 404, { 'content-type': TYPES[extname(ok ? f : '.html')] ?? 'application/octet-stream', ...(path.startsWith('/admin') ? adminHeaders : siteHeaders) }); res.end(ok ? readFileSync(f) : readFileSync(join(ROOT, 'dist/404.html')));
  });
  await new Promise((r) => server.listen(port, 'localhost', r));
  const url = `http://localhost:${server.address().port}`;
  return { url, hub, env: full, dir, setVersion: (v) => { version = v; }, restart: (e = {}) => { handler = createHandler({ env: { ...full, ...e }, root: ROOT }); }, close: () => { server.close(); hub.close(); if (!keep) rmSync(dir, { recursive: true, force: true }); } };
}

// A signed-in (or not) caller, like one browser.
export function client(url, { ip = '10.0.0.1' } = {}) {
  let cookie = '';
  const call = async (action, body = {}, headers = {}) => {
    const r = await fetch(url + '/api/cms', { method: 'POST', headers: { 'content-type': 'application/json', 'x-cms': '1', origin: url, 'x-real-ip': ip, ...(cookie ? { cookie } : {}), ...headers }, body: JSON.stringify({ action, ...body }) });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: r.status, ...(await r.json()), setCookie: set };
  };
  Object.defineProperty(call, 'cookie', { get: () => cookie, set: (v) => { cookie = v; } });
  return Object.assign(call, { get: (q) => fetch(`${url}/api/cms?${q}`, { headers: cookie ? { cookie } : {} }) });
}
export const code = (secret, offset = 0) => totp(secret, Math.floor(Date.now() / 30000) + offset);
export const PASSWORD = 'a long river crossing 47';
export async function firstOwner(t, { email = 'owner@example.com', name = 'Ada Owner', key } = {}) {
  const c = client(t.url), k = key ?? t.env.CMS_SETUP_KEY, s = await c('setupStart', { key: k, email });
  const r = await c('setup', { key: k, email, name, password: PASSWORD, ticket: s.ticket, code: s.secret ? code(s.secret) : '000000' });
  return { c, secret: s.secret, r };
}
export async function join2(t, owner, { email, name, role }) {
  const { token } = await owner('addPerson', { email, name, role }), c = client(t.url), i = await c('invite', { token });
  const r = await c('accept', { token, name, password: PASSWORD, ticket: i.ticket, code: code(i.secret) }); return { c, r, token, secret: i.secret };
}
