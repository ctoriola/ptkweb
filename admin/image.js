// Prepares a photo in the browser: turns it upright, drops hidden data such as location, applies the site's
// black-and-white look and saves it in the sizes the site needs.
const load = async (file) => { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo can’t be opened here. Use a JPG, PNG or WebP.'); } };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

function mono(ctx, w, h) { // same treatment as tools/images.py
  const img = ctx.getImageData(0, 0, w, h), d = img.data, hist = new Uint32Array(256), n = w * h;
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = g; hist[g]++; }
  let lo = 0, hi = 255, a = 0, b = 0; while (lo < 255 && (a += hist[lo]) < n * 0.005) lo++; while (hi > 0 && (b += hist[hi]) < n * 0.005) hi--; if (hi <= lo) { lo = 0; hi = 255; }
  const lut = Array.from({ length: 256 }, (_, v) => { let x = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); x += 0.35 * (x * x * (3 - 2 * x) - x); return [13 + x * 231, 12 + x * 230, 11 + x * 228]; });
  for (let i = 0; i < d.length; i += 4) { const c = lut[d[i]]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
  ctx.putImageData(img, 0, 0);
}
function scaled(src, w, h, sx = 0, sy = 0, sw = src.width, sh = src.height) { // halve in steps so detail stays clean
  let cur = src, x = sx, y = sy, cw = sw, ch = sh;
  while (cw / 2 > w && ch / 2 > h) { const c = canvas(Math.round(cw / 2), Math.round(ch / 2)); c.getContext('2d').drawImage(cur, x, y, cw, ch, 0, 0, c.width, c.height); cur = c; x = y = 0; cw = c.width; ch = c.height; }
  const out = canvas(w, h), g = out.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cur, x, y, cw, ch, 0, 0, w, h); return out;
}
const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
export const toBase64 = b64;

async function webp(c, q) {
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q));
  if (blob?.type === 'image/webp' && !window.__noWebp) return blob;
  const [{ default: factory }, { initEmscriptenModule }, { defaultOptions }] = await Promise.all([import('@jsquash/webp/codec/enc/webp_enc.js'), import('@jsquash/webp/utils.js'), import('@jsquash/webp/meta.js')]); // Safari can show WebP but not make it
  const wasm = await WebAssembly.compile(await (await fetch(document.querySelector('meta[name=webp-wasm]').content)).arrayBuffer()), enc = await initEmscriptenModule(factory, wasm);
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  return new Blob([enc.encode(px.data, px.width, px.height, { ...defaultOptions, quality: q * 100 })], { type: 'image/webp' });
}

export async function prepare(file, tone) {
  if (file.size > 40e6) throw new Error('Use a photo under 40 MB.');
  const src = await load(file), max = Math.min(1600, src.width); if (src.width < 600) throw new Error(`This photo is only ${src.width} pixels wide and would look soft. Use one at least 600 wide.`);
  const ratio = src.height / src.width; if (ratio > 3 || ratio < 1 / 4) throw new Error('This photo is too long and thin for the site. Crop it first.');
  const big = scaled(src, max, Math.round(max * ratio)); if (tone === 'mono') mono(big.getContext('2d'), big.width, big.height);
  const widths = [...[640, 1024].filter((w) => w < max * 0.9), max]; let files;
  for (const q of [0.8, 0.65, 0.5, 0.35]) { // the server takes about 3 MB per photo, all sizes together
    files = []; for (const w of widths) files.push({ w, blob: await webp(w === max ? big : scaled(big, w, Math.round(w * ratio)), q) });
    if (files.reduce((n, f) => n + f.blob.size, 0) < 2.6e6 && files.every((f) => f.blob.size < 1.9e6)) break;
  }
  const target = 1200 / 630, cur = big.width / big.height, sw = cur > target ? big.height * target : big.width, sh = cur > target ? big.height : big.width / target;
  const share = await new Promise((ok) => scaled(big, 1200, 630, (big.width - sw) / 2, (big.height - sh) / 2, sw, sh).toBlob(ok, 'image/jpeg', 0.82));
  return { files, share, url: URL.createObjectURL(files.at(-1).blob), width: big.width, height: big.height };
}
