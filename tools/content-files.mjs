import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// { 'pages/home': {...}, 'services/protective-security': {...}, ... }
export function readContent(root) {
  const base = join(root, 'content'), out = {};
  const walk = (dir) => { for (const f of readdirSync(dir).sort()) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json')) out[relative(base, p).replace(/\.json$/, '')] = JSON.parse(readFileSync(p, 'utf8')); } };
  walk(base);
  return out;
}
