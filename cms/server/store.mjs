// Content lives on the site's branch as plain JSON. Everything not yet public (drafts, new photos, accounts)
// lives on a second branch, encrypted, because the repository itself may be public.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { GitHub, Problem, each, remember } from './github.mjs';
import { keys } from './crypto.mjs';
import { collections, locate, entryTitle } from '../schema.mjs';
import { checkEntry, checkSite } from '../validate.mjs';
import { readContent } from '../../tools/content-files.mjs';
import { renderSite } from '../../src/render.mjs';

const PRIVATE = 'cms-private';
const ORPHAN = { 'README.md': 'Working files for the website CMS. Encrypted. Do not edit, merge or deploy this branch.\n', 'vercel.json': '{ "git": { "deploymentEnabled": false } }\n' };
const file = (key) => `content/${key}.json`;
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const mediaPath = (m, w, ext) => `assets/img/${m.name.includes('/') ? '' : 'photo/'}${m.name}-${w}.${ext}`;

// The deployed copy is nearly always what is on the branch, so start with it in memory and skip the downloads.
let warmed = false;
function warm(root) {
  if (warmed) return; warmed = true;
  try { for (const key of Object.keys(readContent(root))) { const b = readFileSync(`${root}/${file(key)}`); remember(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'), b); } } catch { /* not bundled: read from GitHub */ }
}

export class Store {
  constructor(env, root) {
    this.gh = new GitHub({ token: env.CMS_GITHUB_TOKEN, repo: env.CMS_REPO, api: env.CMS_GITHUB_API || undefined });
    this.live = env.CMS_BRANCH || 'main'; this.k = keys(env.CMS_SECRET); warm(root);
  }
  /* ---- private branch ---- */
  path(name) { return `v/${this.k.hide(name)}`; }
  async readPrivate(snap, name) { const f = snap?.files.get(this.path(name)); return f ? this.k.open(await this.gh.blob(f.sha), this.path(name)) : null; }
  sealed(name, data) { const p = this.path(name); return [p, Buffer.isBuffer(data) ? this.k.seal(data, p) : this.k.seal(Buffer.from(JSON.stringify(data)), p).toString('base64')]; }
  privateBranch() { return this.gh.branch(PRIVATE); }
  change(plan) { return this.gh.commit(PRIVATE, plan, { orphan: ORPHAN }); }

  async users(snap) { const b = await this.readPrivate(snap ?? await this.privateBranch(), 'users'); return b ? JSON.parse(b) : { list: [], invites: [], setupUsed: [] }; }
  async changeUsers(fn) {
    let out; await this.change(async (snap) => { const u = await this.users(snap); out = await fn(u); if (out === false) return null; return { changes: Object.fromEntries([this.sealed('users', u)]), message: 'Update accounts' }; });
    return out;
  }
  async index(snap) { const b = await this.readPrivate(snap, 'index'); return b ? JSON.parse(b) : {}; }

  /* ---- content ---- */
  async content(snap) {
    const list = [...snap.files].filter(([p]) => /^content\/.+\.json$/.test(p));
    const entries = await each(list, 12, async ([p, f]) => { const key = p.slice(8, -5); try { return [key, JSON.parse(await this.gh.blob(f.sha)), f.sha]; } catch (e) { if (e instanceof Problem) throw e; throw new Problem(500, 'bad_content', `The file for “${key}” is damaged. A developer needs to repair it.`); } });
    return { raw: Object.fromEntries(entries.map(([k, v]) => [k, v])), shas: Object.fromEntries(entries.map(([k, , s]) => [k, s])) };
  }
  async state() {
    const [main, priv] = await Promise.all([this.gh.branch(this.live), this.privateBranch()]);
    if (!main) throw new Problem(502, 'github_access', 'The website’s content branch was not found.');
    const [{ raw, shas }, index] = await Promise.all([this.content(main), this.index(priv)]);
    const drafts = Object.fromEntries((await each(Object.keys(index), 10, async (key) => { const b = await this.readPrivate(priv, 'draft:' + key); return b && [key, { ...JSON.parse(b), stale: index[key].base !== (shas[key] ?? null) }]; })).filter(Boolean));
    return { commit: main.commit, content: raw, drafts };
  }

  // rev is the draft version the editor started from; '' means they started from the live version.
  async save({ key, data, remove = false, rev = '', ready = false, force = false }, user) {
    const at = locate(key); if (!at) throw new Problem(400, 'bad_entry', 'That entry doesn’t exist.');
    let clean = null;
    if (!remove) { const r = checkEntry(key, data, { draft: true }); if (r.errors.length) throw new Problem(422, 'invalid', r.errors[0].message, { errors: r.errors }); clean = r.data; }
    else if (at.def.kind === 'single' || at.def.fixed?.includes(at.id)) throw new Problem(400, 'locked', 'The site needs this. You can edit it, but not delete it.');
    const main = await this.gh.branch(this.live), base = main.files.get(file(key))?.sha ?? null;
    const { result } = await this.change(async (snap) => {
      const index = await this.index(snap), old = index[key];
      if (!force && (old?.rev ?? '') !== rev) throw new Problem(409, 'changed', `${old ? old.by : 'Someone'} changed this while you were working on it.`, { draft: old ? JSON.parse(await this.readPrivate(snap, 'draft:' + key)) : null });
      if (remove && base === null) return this.dropPlan(snap, index, [key], 'Discard draft'); // never published: just forget it
      const draft = { data: clean, remove, by: user.name, byId: user.id, at: new Date().toISOString(), ready: Boolean(ready), base: old && !force ? old.base : base, rev: crypto.randomUUID() };
      index[key] = { rev: draft.rev, base: draft.base, by: draft.by, files: old?.files };
      return { changes: Object.fromEntries([this.sealed('draft:' + key, draft), this.sealed('index', index)]), message: 'Save draft', result: draft };
    });
    return result ?? null;
  }
  dropPlan(snap, index, names, message) {
    const changes = {};
    for (const key of names) { for (const f of index[key]?.files ?? []) changes[this.path('file:' + f)] = null; changes[this.path('draft:' + key)] = null; delete index[key]; }
    Object.assign(changes, Object.fromEntries([this.sealed('index', index)]));
    return { changes, message };
  }
  async discard(names) { await this.change(async (snap) => { const index = await this.index(snap), hit = names.filter((n) => index[n]); return hit.length ? this.dropPlan(snap, index, hit, 'Discard draft') : null; }); }

  // files: { 'assets/img/photo/x-640.webp': Buffer }. Stored encrypted until the entry is published.
  async addFiles(key, data, files, user) {
    const r = checkEntry(key, data); if (r.errors.length) throw new Problem(422, 'invalid', r.errors[0].message, { errors: r.errors });
    const main = await this.gh.branch(this.live), base = main.files.get(file(key))?.sha ?? null;
    const { result } = await this.change(async (snap) => {
      const index = await this.index(snap), draft = { data: r.data, remove: false, by: user.name, byId: user.id, at: new Date().toISOString(), ready: false, base, rev: crypto.randomUUID(), files: Object.keys(files) };
      const stale = (index[key]?.files ?? []).filter((f) => !files[f]);
      index[key] = { rev: draft.rev, base, by: draft.by, files: draft.files };
      return { changes: Object.fromEntries([...stale.map((f) => [this.path('file:' + f), null]), ...Object.entries(files).map(([p, b]) => this.sealed('file:' + p, b)), this.sealed('draft:' + key, draft), this.sealed('index', index)]), message: 'Add file', result: draft };
    });
    return result;
  }
  async draftFile(path) {
    const own = await this.readPrivate(await this.privateBranch(), 'file:' + path); if (own) return own;
    const f = (await this.gh.branch(this.live)).files.get(path); return f ? this.gh.blob(f.sha) : null; // published, but the site is still updating
  }
  async putChunk(id, n, buf) { await this.change(async () => ({ changes: Object.fromEntries([this.sealed(`chunk:${id}:${n}`, buf)]), message: 'Upload' })); }
  async joinChunks(id, count) {
    const snap = await this.privateBranch(), parts = await each(Array.from({ length: count }, (_, n) => n), 3, (n) => this.readPrivate(snap, `chunk:${id}:${n}`));
    if (parts.some((p) => !p)) throw new Problem(400, 'upload', 'Part of the file didn’t arrive. Upload it again.');
    await this.change(async () => ({ changes: Object.fromEntries(parts.map((_, n) => [this.path(`chunk:${id}:${n}`), null])), message: 'Upload finished' }));
    return Buffer.concat(parts);
  }

  // Everything chosen goes live in one commit, or nothing does.
  async publish(names, user, { force = false, note = '' } = {}) {
    names = [...new Set(names)]; if (!names.length) throw new Problem(400, 'nothing', 'Choose something to publish.');
    const { commit } = await this.gh.commit(this.live, async (main) => {
      const [{ raw, shas }, priv] = await Promise.all([this.content(main), this.privateBranch()]), index = await this.index(priv);
      const next = { ...raw }, changes = {}, titles = [];
      for (const key of names) {
        if (!index[key]) throw new Problem(409, 'gone', `“${entryTitle(key, raw[key])}” has no unpublished changes any more. Reload to see the latest.`);
        const d = JSON.parse(await this.readPrivate(priv, 'draft:' + key));
        if (!force && d.base !== (shas[key] ?? null)) throw new Problem(409, 'stale', `“${entryTitle(key, d.data ?? raw[key])}” was changed on the live site after this draft was started.`, { key });
        const title = entryTitle(key, d.data ?? raw[key]), at = locate(key);
        if (d.remove) {
          delete next[key]; changes[file(key)] = null; const old = raw[key];
          if (at.name === 'media' && old) { for (const [w] of old.sizes) changes[mediaPath(old, w, 'webp')] = null; if (old.share) changes[mediaPath(old, 'share', 'jpg')] = null; }
          if (at.name === 'documents' && old) changes[old.file] = null;
        } else {
          next[key] = d.data; changes[file(key)] = json(d.data);
          if (at.name === 'media' && raw[key] && d.files?.length) for (const [w] of raw[key].sizes) if (!d.data.sizes.some(([x]) => x === w)) changes[mediaPath(raw[key], w, 'webp')] = null;
          for (const p of d.files ?? []) { const b = await this.readPrivate(priv, 'file:' + p); if (!b) throw new Problem(409, 'gone', `The file for “${title}” is missing. Upload it again.`); changes[p] = b; }
        }
        titles.push(`${d.remove ? 'Remove' : raw[key] ? 'Update' : 'Add'} ${collections[at.name].kind === 'single' ? title : `${collections[at.name].noun}: ${title}`}`);
      }
      const errors = checkSite(next);
      if (errors.length) throw new Problem(422, 'site_invalid', 'Some things need fixing before this can go live.', { errors: errors.slice(0, 40) });
      try { renderSite(next); } catch (e) { throw new Problem(422, 'site_invalid', 'The site could not be built with these changes.', { errors: [{ key: names[0], title: titles[0], path: '', message: e.message }] }); }
      const head = titles.length === 1 ? titles[0] : `Update ${titles.length} items`;
      const line = (s) => s.replace(/[\r\n]+/g, ' ').trim();
      return { changes, message: `${line(head).slice(0, 100)}\n\n${[note && line(note).slice(0, 300), titles.length > 1 && titles.map((t) => '- ' + line(t)).join('\n')].filter(Boolean).join('\n\n')}\n\nPublished-by: ${line(user.name)}`.replace(/\n{3,}/g, '\n\n') };
    });
    // If this step fails the site is still right; the drafts just show as unpublished until the next try.
    await this.change(async (snap) => { const index = await this.index(snap), hit = names.filter((n) => index[n]); return hit.length ? this.dropPlan(snap, index, hit, 'Published') : null; }).catch(() => {});
    return commit;
  }

  async history(key) {
    const list = await this.gh.history(key ? file(key) : 'content', this.live, key ? 30 : 15);
    return list.map((c) => { const [head, ...rest] = c.commit.message.split('\n'); return { commit: c.sha, title: head, by: /^Published-by: (.+)$/m.exec(rest.join('\n'))?.[1] ?? c.commit.author?.name ?? 'Developer', at: c.commit.committer?.date }; });
  }
  async version(key, commit) {
    if (!locate(key) || !/^[0-9a-f]{40}$/.test(commit)) throw new Problem(400, 'bad_entry', 'That version doesn’t exist.');
    const f = (await this.gh.at(commit)).files.get(file(key)); return f ? JSON.parse(await this.gh.blob(f.sha)) : null;
  }
  // Articles dated in the future appear on the first update after their day. This makes that update happen.
  async releaseDue(today = new Date().toISOString().slice(0, 10)) {
    return this.gh.commit(this.live, async (main) => {
      const { raw } = await this.content(main), mark = main.files.get('content/.released'), last = mark ? String(await this.gh.blob(mark.sha)).trim() : '';
      const due = Object.entries(raw).filter(([k, p]) => k.startsWith('posts/') && p.date === today);
      return due.length && last < today ? { changes: { 'content/.released': today + '\n' }, message: `Publish on schedule: ${due.map(([, p]) => p.title).join(', ').slice(0, 90)}` } : null;
    });
  }
}
