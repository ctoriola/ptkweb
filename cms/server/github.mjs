// A small GitHub client: read a branch, and change many files in one commit.
export class Problem extends Error { constructor(status, code, message, extra = {}) { super(message); Object.assign(this, { status, code, extra }); } }

const blobs = new Map(); let held = 0; // file contents by id; ids never change meaning, so this never goes stale
export function remember(sha, buf) { if (blobs.has(sha) || buf.length > 8e6) return; blobs.set(sha, buf); held += buf.length; for (const [k, v] of blobs) { if (held < 48e6) break; blobs.delete(k); held -= v.length; } }

export class GitHub {
  constructor({ token, repo, api = 'https://api.github.com' }) { Object.assign(this, { token, repo, api }); this.trees = new Map(); }

  async call(path, { method = 'GET', body, okMissing } = {}) {
    let res;
    for (let i = 0; ; i++) {
      try {
        res = await fetch(`${this.api}/repos/${this.repo}${path}`, { method, headers: { authorization: `Bearer ${this.token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'website-cms', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(25000), cache: 'no-store' });
      } catch { if (i < 2 && method === 'GET') { await wait(300 * (i + 1)); continue; } throw new Problem(502, 'github', 'GitHub didn’t answer. Nothing was changed. Try again in a minute.'); }
      if (res.status >= 500 && i < 2 && method === 'GET') { await wait(300 * (i + 1)); continue; }
      break;
    }
    if (okMissing && (res.status === 404 || res.status === 409)) return null;
    if (res.ok) return res.status === 204 ? null : res.json();
    const info = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Problem(502, 'github_token', 'The website’s GitHub key has expired or was removed. An owner needs to replace CMS_GITHUB_TOKEN in Vercel.');
    if ((res.status === 403 || res.status === 429) && (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.get('retry-after'))) throw new Problem(503, 'github_busy', 'GitHub is limiting requests for now. Try again in a few minutes.');
    if (res.status === 403 || res.status === 404) throw new Problem(502, 'github_access', 'The website’s GitHub key can’t reach the content. An owner needs to check its permissions.');
    throw Object.assign(new Problem(502, 'github', 'GitHub refused the change. Nothing was published.'), { github: res.status, detail: info.message });
  }

  // { commit, files: Map(path -> { sha, size }) } or null when the branch does not exist
  async branch(name) {
    const ref = await this.call(`/git/ref/heads/${name}`, { okMissing: true }); if (!ref) return null;
    return this.at(ref.object.sha);
  }
  async at(commit) {
    if (this.trees.has(commit)) return this.trees.get(commit);
    const c = await this.call(`/git/commits/${commit}`), t = await this.call(`/git/trees/${c.tree.sha}?recursive=1`);
    if (t.truncated) throw new Problem(500, 'too_big', 'The repository is too large for the CMS to read.');
    const snap = { commit, tree: c.tree.sha, files: new Map(t.tree.filter((f) => f.type === 'blob').map((f) => [f.path, { sha: f.sha, size: f.size }])) };
    this.trees.set(commit, snap); if (this.trees.size > 12) this.trees.delete(this.trees.keys().next().value);
    return snap;
  }
  async blob(sha) {
    if (blobs.has(sha)) return blobs.get(sha);
    const b = await this.call(`/git/blobs/${sha}`), buf = Buffer.from(b.content, b.encoding); remember(sha, buf); return buf;
  }
  async addBlob(buf) { const { sha } = await this.call('/git/blobs', { method: 'POST', body: { content: buf.toString('base64'), encoding: 'base64' } }); remember(sha, buf); return sha; }

  // plan(snapshot) returns { changes: { path: Buffer | string | null }, message } or null to do nothing.
  // If someone else commits in between, plan runs again on the new state, so nothing is overwritten.
  async commit(name, plan, { orphan } = {}) {
    for (let i = 0; i < 6; i++) {
      const snap = await this.branch(name);
      if (!snap && !orphan) throw new Problem(502, 'github_access', `The branch “${name}” was not found.`);
      const p = await plan(snap ?? { commit: null, files: new Map() }); if (!p) return { commit: snap?.commit ?? null, result: null };
      const changes = snap ? p.changes : { ...orphan, ...p.changes };
      const tree = await each(Object.entries(changes).filter(([path, v]) => v !== null || snap?.files.has(path)), 6, async ([path, v]) => ({ path, mode: '100644', type: 'blob', ...(v === null ? { sha: null } : typeof v === 'string' ? { content: v } : { sha: await this.addBlob(v) }) })); // text travels inside the tree, which saves a request per file
      if (!tree.length) return { commit: snap?.commit ?? null, result: p.result };
      const t = await this.call('/git/trees', { method: 'POST', body: { ...(snap ? { base_tree: snap.tree } : {}), tree } });
      const c = await this.call('/git/commits', { method: 'POST', body: { message: p.message, tree: t.sha, parents: snap ? [snap.commit] : [] } });
      try {
        if (snap) await this.call(`/git/refs/heads/${name}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
        else await this.call('/git/refs', { method: 'POST', body: { ref: `refs/heads/${name}`, sha: c.sha } });
        return { commit: c.sha, result: p.result };
      } catch (e) { if (e.github !== 422 && e.github !== 409) throw e; await wait(120 * (i + 1) + Math.random() * 200); }
    }
    throw new Problem(503, 'busy', 'Several people are saving at once. Try again.');
  }
  history(path, branch, count = 20) { return this.call(`/commits?sha=${encodeURIComponent(branch)}&path=${encodeURIComponent(path)}&per_page=${count}`); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function each(items, limit, fn) { const out = Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const n = i++; out[n] = await fn(items[n], n); } })); return out; }
