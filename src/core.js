// Pixel art and texture helpers, shared with Snack Cat.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// ---------- pixel art helpers ----------
const $ = id => document.getElementById(id);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const INK = '#4e2603';
// Draws smooth shapes four times too big, then lets each pixel take its most common colour.
function pixels(w, h, pal, draw) {
  const K = 4, big = canvas(w * K, h * K), g = big.getContext('2d', { willReadFrequently: true });
  g.scale(K, K); g.lineJoin = g.lineCap = 'round'; draw(g);
  const src = g.getImageData(0, 0, w * K, h * K).data, out = canvas(w, h), o = out.getContext('2d'), im = o.createImageData(w, h);
  const P = pal.map(rgb), n = new Uint8Array(P.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    n.fill(0); let hit = 0;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
      const q = ((y * K + j) * w * K + x * K + i) * 4;
      if (src[q + 3] < 128) continue;
      hit++; let b = 0, bd = 1e9;
      for (let k = 0; k < P.length; k++) { const d = (P[k][0] - src[q]) ** 2 + (P[k][1] - src[q + 1]) ** 2 + (P[k][2] - src[q + 2]) ** 2; if (d < bd) { bd = d; b = k; } }
      n[b]++;
    }
    if (hit < 8) continue;
    let b = 0; for (let k = 1; k < P.length; k++) if (n[k] > n[b]) b = k;
    const q = (y * w + x) * 4; im.data[q] = P[b][0]; im.data[q + 1] = P[b][1]; im.data[q + 2] = P[b][2]; im.data[q + 3] = 255;
  }
  o.putImageData(im, 0, 0); return out;
}
// The same drawing at any size, with soft dithered shade on the lower right so it looks round.
function round3d(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), a = im.data, ink = rgb(INK);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = (y * w + x) * 4; if (!a[q + 3] || (a[q] === ink[0] && a[q + 1] === ink[1])) continue;
    const l = (x / w - .5) * .75 + (y / h - .5), k = l > .3 || (l > .17 && (x + y) % 2 === 0) ? .8 : l < -.34 ? 1.1 : 1;
    if (k !== 1) for (let i = 0; i < 3; i++) a[q + i] = Math.min(255, a[q + i] * k);
  }
  g.putImageData(im, 0, 0); return c;
}
const TAU = Math.PI * 2;
const pen = g => ({
  c(x, y, r, f, s = 0) { g.beginPath(); g.arc(x, y, r, 0, TAU); this.f(f, s); },
  e(x, y, a, b, f, s = 0, t = 0) { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); this.f(f, s); },
  p(d, f, s = 0) { const q = new Path2D(d); if (s) { g.lineWidth = s; g.strokeStyle = INK; g.stroke(q); } if (f) { g.fillStyle = f; g.fill(q); } },
  l(d, col, w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(new Path2D(d)); },
  f(f, s) { if (s) { g.lineWidth = s; g.strokeStyle = INK; g.stroke(); } if (f) { g.fillStyle = f; g.fill(); } }
});
const art = (w, h, pal, fn, z = 1) => pixels(Math.round(w * z), Math.round(h * z), [INK, ...pal], g => { g.scale(z, z); fn(pen(g), g); });
// A tiny sprite typed out pixel by pixel.
const dots = (rows, col) => { const c = canvas(rows[0].length, rows.length), g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((k, x) => { if (col[k]) { g.fillStyle = col[k]; g.fillRect(x, y, 1, 1); } })); return c; };
const HEART = 'M16 27C4 18 3 12 5 8C8 3 14 4 16 9C18 4 24 3 27 8C29 12 28 18 16 27Z';
function dice(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
// ---------- procedural textures ----------
const TS = 128;   // texture size in pixels; every texture repeats without a seam
function noiseTile(cell, seed) {
  const n = TS / cell, r = dice(seed), g = Float32Array.from({ length: n * n }, r), out = new Float32Array(TS * TS), f = t => t * t * (3 - 2 * t);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const gx = x / cell | 0, gy = y / cell | 0, u = f(x / cell - gx), v = f(y / cell - gy), a = g[gy * n + gx], b = g[gy * n + (gx + 1) % n], c = g[(gy + 1) % n * n + gx], d = g[(gy + 1) % n * n + (gx + 1) % n];
    out[y * TS + x] = (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  } return out;
}
const fbmMemo = {};
function fbm(seed, top = 32) { return fbmMemo[seed + '/' + top] ||= (() => { const out = new Float32Array(TS * TS); let amp = .5, sum = 0; for (let c = top; c >= 2; c >>= 1) { const o = noiseTile(c, seed + c); for (let i = 0; i < out.length; i++) out[i] += o[i] * amp; sum += amp; amp *= .55; } for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(1, (out[i] / sum - .5) * 1.9 + .5)); return out; })(); }
function cells(n, seed) {   // distance to the nearest and second nearest point, and which one it is
  const r = dice(seed), p = Array.from({ length: n }, () => [r() * TS, r() * TS]), a = new Float32Array(TS * TS), b = new Float32Array(TS * TS), id = new Uint8Array(TS * TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let m = 1e9, m2 = 1e9, k = 0; for (let i = 0; i < n; i++) { let dx = Math.abs(p[i][0] - x), dy = Math.abs(p[i][1] - y); if (dx > TS / 2) dx = TS - dx; if (dy > TS / 2) dy = TS - dy; const q = dx * dx + dy * dy; if (q < m) { m2 = m; m = q; k = i; } else if (q < m2) m2 = q; } const q = y * TS + x; a[q] = Math.sqrt(m); b[q] = Math.sqrt(m2); id[q] = k; }
  return { a, b, id };
}
// Each recipe gives a tone from 0 (dark) to 5 (light); 6 and 7 are the two accent colours.
const TEX = {
  grass(s) { const f = fbm(s), g = fbm(s + 9, 8); return (x, y, i, r) => { const v = f[i] * 3.1 + g[(y % TS) * TS + x] * 1.4; return r > .9966 ? 6 : r > .9945 ? 7 : r > .91 ? v + 1.6 : r < .08 ? v - 1.2 : v; }; },
  sand(s) { const f = fbm(s); return (x, y, i, r) => 2.6 + Math.sin(TAU * y / 16 + f[i] * 9) * 1.5 + (r - .5) * 1.1 + (r > .997 ? 9 : 0); },
  snow(s) { const f = fbm(s); return (x, y, i, r) => r > .993 ? 6 : 2 + f[i] * 3.4 + (r - .5) * .5; },
  candy(s) { const f = fbm(s); return (x, y, i, r) => { const k = (x + y + f[i] * 7 | 0) % 32; return r > .994 ? 6 : r > .988 ? 7 : (k < 16 ? 4.4 : 1.8) + (k % 16 < 2 ? .8 : k % 16 > 13 ? -.9 : 0); }; },
  tiles(s) { const f = fbm(s, 16); return (x, y, i, r) => { const e = x % 16, h = y % 16; return e === 0 || h === 0 ? .4 : ((x >> 4) + (y >> 4) & 1 ? 4 : 2) + (e === 1 || h === 1 ? 1 : 0) + (f[i] - .5) * 1.8; }; },
  leaves(s) { const c = cells(70, s), f = fbm(s); return (x, y, i) => c.b[i] - c.a[i] < 1.1 ? .4 : c.id[i] % 9 === 0 ? 6 : c.id[i] % 7 === 0 ? 7 : 1 + c.id[i] % 4 + (f[i] - .5) * 1.6; },
  moon(s) { const c = cells(13, s), f = fbm(s); return (x, y, i, r) => { const R = 5 + c.id[i] % 6, d = c.a[i]; return (d < R - 1.5 ? 1.2 : d < R + 1 ? 4.8 : 2.4 + f[i] * 1.6) + (r - .5) * .8 + (r > .998 ? 9 : 0); }; },
  water(s) { const c = cells(34, s), f = fbm(s); return (x, y, i, r) => { const e = c.b[i] - c.a[i]; return r > .998 ? 6 : e < 1.3 ? 5 : e < 2.6 ? 3.6 : 1 + f[i] * 2; }; },
  waffle(s) { const f = fbm(s, 16); return (x, y, i, r) => { const a = x % 21.34, b = y % 21.34; return a < 4 || b < 4 ? 3.8 + (f[i] - .5) * 1.5 + (a < 1.1 || b < 1.1 ? 1 : 0) : a < 7 || b < 7 ? .7 : 2 + (f[i] - .5) * 1.6 + (r > .985 ? 4 : 0); }; },
  crystal(s) { const c = cells(26, s); return (x, y, i, r) => c.b[i] - c.a[i] < 1 ? 5 : r > .997 ? 6 : 1 + c.id[i] % 3 + c.a[i] * .13 + (x + y & 1) * .4; }
};
const texMemo = {};
function texture(kind, seed) {   // tone maps at three sharpness levels, so far ground does not flicker
  return texMemo[kind + seed] ||= (() => {
    const f = TEX[kind](seed), r = dice(seed + 5), t0 = new Uint8Array(TS * TS), out = [t0];
    for (let y = 0, i = 0; y < TS; y++) for (let x = 0; x < TS; x++, i++) { const v = f(x, y, i, r()), k = v | 0; t0[i] = v >= 9 ? 6 : v >= 6 ? k : Math.max(0, Math.min(5, v - k > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? k + 1 : k)); }
    for (const w of [2, 5]) { const m = new Uint8Array(TS * TS); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let s = 0, n = 0; for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const q = t0[((y + j) & 127) * TS + ((x + i) & 127)]; if (q < 6) { s += q; n++; } } const v = s / n, k = v | 0; m[y * TS + x] = Math.min(5, v - k > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? k + 1 : k); } out.push(m); }
    return out;
  })();
}

