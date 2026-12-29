// Stands in for the GitHub API, backed by a real git repository, so tests exercise true commits and conflicts.
import { createServer } from 'node:http';
import { execFileSync, spawnSync } from 'node:child_process';

export async function mockGitHub(repoDir, { name = 'test/site', token = 'test-token', port = 0 } = {}) {
  const git = (args, input) => { const r = spawnSync('git', ['-C', repoDir, ...args], { input, maxBuffer: 1 << 28, env: { ...process.env, GIT_AUTHOR_NAME: 'bot', GIT_AUTHOR_EMAIL: 'bot@example.com', GIT_COMMITTER_NAME: 'bot', GIT_COMMITTER_EMAIL: 'bot@example.com' } }); if (r.status !== 0) throw new Error(r.stderr.toString()); return r.stdout; };
  const line = (...a) => git(a).toString().trim();
  const state = { calls: 0, fail: null, beforeRefUpdate: null };
  const server = createServer(async (req, res) => {
    const parts = []; for await (const c of req) parts.push(c); const body = parts.length ? JSON.parse(Buffer.concat(parts)) : null;
    const send = (s, o, h = {}) => { res.writeHead(s, { 'content-type': 'application/json', ...h }); res.end(JSON.stringify(o)); };
    state.calls++;
    if (req.headers.authorization !== `Bearer ${token}`) return send(401, { message: 'Bad credentials' });
    if (state.fail) { const f = state.fail(req); if (f) return send(f.status, { message: f.message ?? 'fail' }, f.headers); }
    const url = new URL(req.url, 'http://x'), p = url.pathname.replace(`/repos/${name}`, '');
    try {
      let m;
      if (req.method === 'GET' && (m = /^\/git\/ref\/heads\/(.+)$/.exec(p))) { try { return send(200, { ref: 'refs/heads/' + m[1], object: { sha: line('rev-parse', '--verify', `refs/heads/${m[1]}`) } }); } catch { return send(404, { message: 'Not Found' }); } }
      if (req.method === 'GET' && (m = /^\/git\/commits\/(\w+)$/.exec(p))) return send(200, { sha: m[1], tree: { sha: line('rev-parse', `${m[1]}^{tree}`) } });
      if (req.method === 'GET' && (m = /^\/git\/trees\/(\w+)$/.exec(p))) return send(200, { truncated: false, tree: git(['ls-tree', '-r', '-l', '-z', m[1]]).toString().split('\0').filter(Boolean).map((l) => { const [meta, path] = l.split('\t'), [mode, type, sha, size] = meta.split(/\s+/); return { path, mode, type, sha, size: Number(size) }; }) });
      if (req.method === 'GET' && (m = /^\/git\/blobs\/(\w+)$/.exec(p))) return send(200, { encoding: 'base64', content: git(['cat-file', 'blob', m[1]]).toString('base64') });
      if (req.method === 'POST' && p === '/git/blobs') return send(201, { sha: git(['hash-object', '-w', '--stdin'], Buffer.from(body.content, body.encoding)).toString().trim() });
      if (req.method === 'POST' && p === '/git/trees') {
        const env = { ...process.env, GIT_INDEX_FILE: `${repoDir}/idx-${process.hrtime.bigint()}` }, g = (a, input) => { const r = spawnSync('git', ['-C', repoDir, ...a], { env, input }); if (r.status) throw new Error(r.stderr.toString()); return r.stdout.toString().trim(); };
        for (const t of body.tree) if (t.content !== undefined) t.sha = git(['hash-object', '-w', '--stdin'], t.content).toString().trim();
        if (body.base_tree) g(['read-tree', body.base_tree]);
        g(['update-index', '--index-info'], body.tree.map((t) => (t.sha === null ? `0 ${'0'.repeat(40)}\t${t.path}` : `${t.mode} ${t.sha}\t${t.path}`)).join('\n') + '\n');
        const sha = g(['write-tree']); execFileSync('rm', ['-f', env.GIT_INDEX_FILE]); return send(201, { sha });
      }
      if (req.method === 'POST' && p === '/git/commits') return send(201, { sha: git(['commit-tree', body.tree, ...body.parents.flatMap((x) => ['-p', x])], body.message).toString().trim() });
      if (req.method === 'POST' && p === '/git/refs') { try { line('rev-parse', '--verify', body.ref); return send(422, { message: 'Reference already exists' }); } catch { git(['update-ref', body.ref, body.sha]); return send(201, {}); } }
      if (req.method === 'PATCH' && (m = /^\/git\/refs\/(heads\/.+)$/.exec(p))) {
        if (state.beforeRefUpdate) { const f = state.beforeRefUpdate; state.beforeRefUpdate = null; await f(m[1]); }
        const cur = line('rev-parse', `refs/${m[1]}`); if (spawnSync('git', ['-C', repoDir, 'merge-base', '--is-ancestor', cur, body.sha]).status !== 0) return send(422, { message: 'Update is not a fast forward' });
        git(['update-ref', `refs/${m[1]}`, body.sha, cur]); return send(200, {});
      }
      if (req.method === 'GET' && p === '/commits') { const q = url.searchParams; const out = git(['log', `-${q.get('per_page')}`, '--format=%H%x00%cI%x00%an%x00%B%x01', q.get('sha'), '--', q.get('path')]).toString(); return send(200, out.split('\x01').map((s) => s.trim()).filter(Boolean).map((s) => { const [sha, date, an, message] = s.split('\0'); return { sha, commit: { message: message.trim(), author: { name: an }, committer: { date } } }; })); }
      send(404, { message: 'Not Found ' + p });
    } catch (e) { send(500, { message: e.message }); }
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}`, name, token, state, git, line, close: () => server.close() };
}
