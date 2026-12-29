// Keys, encryption, passwords, authenticator codes and signed sessions. Node's own crypto only.
import { hkdfSync, randomBytes, createCipheriv, createDecipheriv, createHmac, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const kdf = promisify(scrypt);
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const same = (a, b) => { const x = Buffer.from(sha256(String(a))), y = Buffer.from(sha256(String(b))); return timingSafeEqual(x, y); };

export function keys(secret) {
  const derive = (use) => Buffer.from(hkdfSync('sha256', secret, 'primetek-cms-v1', use, 32));
  const box = derive('storage'), names = derive('names'), session = derive('session');
  return {
    // The path is bound in, so an encrypted file cannot be swapped for another.
    seal(data, path) {
      const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', box, iv); c.setAAD(Buffer.from(path));
      const body = Buffer.concat([c.update(data), c.final()]);
      return Buffer.concat([Buffer.from([1]), iv, c.getAuthTag(), body]);
    },
    open(buf, path) {
      if (buf[0] === 65) buf = Buffer.from(buf.toString('latin1'), 'base64'); // small files are kept as text
      if (buf[0] !== 1) throw new Error('Unknown storage format');
      const d = createDecipheriv('aes-256-gcm', box, buf.subarray(1, 13)); d.setAAD(Buffer.from(path)); d.setAuthTag(buf.subarray(13, 29));
      return Buffer.concat([d.update(buf.subarray(29)), d.final()]);
    },
    hide: (name) => createHmac('sha256', names).update(name).digest('hex').slice(0, 40),
    sign(payload) { const b = Buffer.from(JSON.stringify(payload)).toString('base64url'); return `${b}.${createHmac('sha256', session).update(b).digest('base64url')}`; },
    verify(t) {
      const [b, mac] = String(t ?? '').split('.'); if (!b || !mac || !same(mac, createHmac('sha256', session).update(b).digest('base64url'))) return null;
      try { const p = JSON.parse(Buffer.from(b, 'base64url')); return p.exp > Date.now() ? p : null; } catch { return null; }
    },
  };
}

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(password) { const salt = randomBytes(16); return `s1$${salt.toString('base64url')}$${(await kdf(password.normalize('NFKC'), salt, 32, COST)).toString('base64url')}`; }
const DUMMY = `s1$${'A'.repeat(22)}$${'A'.repeat(43)}`;
export async function checkPassword(password, stored) { // same work whether or not the account exists
  const [, salt, hash] = (stored || DUMMY).split('$');
  const got = await kdf(String(password).normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, COST);
  return timingSafeEqual(got, Buffer.from(hash, 'base64url')) && Boolean(stored);
}
export function passwordProblem(pw, { name = '', email = '' } = {}) {
  if (typeof pw !== 'string' || pw.length < 12) return 'Use at least 12 characters.';
  if (pw.length > 200) return 'Use 200 characters or fewer.';
  if (new Set(pw).size < 6) return 'Use a wider mix of characters.';
  const l = pw.toLowerCase();
  if (/^(password|primetek|123456|qwerty|letmein|welcome)/.test(l) && l.length < 20) return 'That is too easy to guess.';
  if ([email.split('@')[0], ...name.split(/\s+/)].some((p) => p.length > 3 && l.includes(p.toLowerCase()) && l.length < 20)) return 'Leave your name and email out of it.';
  return '';
}

/* Authenticator codes (RFC 6238: SHA-1, 6 digits, 30 seconds) */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newTotpSecret = () => [...randomBytes(32)].map((b) => B32[b & 31]).join('');
const b32 = (s) => { let bits = 0, n = 0; const out = []; for (const c of s) { n = (n << 5) | B32.indexOf(c); bits += 5; if (bits >= 8) { out.push((n >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); };
export function totp(secret, step) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', b32(secret)).update(m).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}
// Returns the time step the code belongs to, or 0. Codes at or before `after` were used already.
export function checkTotp(secret, code, after = 0, now = Date.now()) {
  const c = String(code ?? '').replace(/\s/g, ''), t = Math.floor(now / 30000); let hit = 0;
  if (!/^\d{6}$/.test(c)) return 0;
  for (const s of [t - 1, t, t + 1]) if (same(totp(secret, s), c) && s > after) hit = s;
  return hit;
}
