// ---------- the land: tiles, procedural ground and maps ----------
const TL = 24, WS = 256;
const G = { grass: 0, path: 1, leaves: 2, sand: 3, water: 4, snow: 5, candy: 6, moor: 7, cliff: 8, wood: 9, plaza: 10, floor: 11, wall: 12, ice: 13, rock: 14, mud: 15, fall: 16, cloud: 17, void: 18, stair: 19, dug: 20 };
const HARD = [8, 9, 11, 12, 13, 16, 18, 19];
// ground kinds: texture, dark and light tone, two accents
const GK = [['grass', '#6db35f', '#a4dc88', '#fff3dc', '#ff8fa8'], ['sand', '#d0a470', '#efd2a0', '#fff3dc', '#b88850'], ['leaves', '#a85c34', '#e49c50', '#ef6f45', '#ffd060'], ['sand', '#e0b878', '#ffeabc', '#ffffff', '#ff9f80'], ['water', '#3a98c8', '#9ce0f0', '#ffffff', '#ffffff'], ['snow', '#b4cdea', '#ffffff', '#ffffff', '#ffd8e8'], ['candy', '#f090b4', '#ffdce6', '#7fd0d8', '#ffc94d'], ['moon', '#6c648c', '#a49cc4', '#c8b8f0', '#ff9fc0'], ['crystal', '#8a7468', '#c4aa94', '#d8c4b0', '#a08878'], ['wood', '#98602f', '#e0a868', '#e0a868', '#98602f'], ['tiles', '#d8a894', '#fbe4cc', '#ffc94d', '#ff8fa8'], ['tiles', '#9c7c64', '#ccae8c', '#e0c8a8', '#a88c70'], ['crystal', '#54405c', '#8c7490', '#a08ca8', '#6c5874'], ['crystal', '#90c4e8', '#e4f8ff', '#ffffff', '#c0e0f8'],
  ['moon', '#94867c', '#c8b8a4', '#e0d4c4', '#7c6c64'], ['mud', '#64704c', '#a0a868', '#c8d890', '#50603c'], ['water', '#58a8d8', '#d8f4ff', '#ffffff', '#ffffff'], ['cloudy', '#b8a8e8', '#fff4ff', '#ffffff', '#ffe890'], ['stars', '#141030', '#3c3468', '#fff8d8', '#8c80d0'], ['wood', '#a08470', '#dcc4a4', '#dcc4a4', '#a08470'], ['sand', '#a87850', '#c89868', '#8a5a38', '#e8c898']];
TEX.wood = s => { const f = fbm(s, 8); return (x, y, i, r) => { const k = y % 8; return k === 0 ? 0 : 3 + (y >> 3) % 2 + (f[(y % 128) * 128 + (x >> 2)] - .5) * 3 + (k === 1 ? 1 : 0) + ((x + (y >> 3) * 37) % 64 === 0 ? -3 : 0); }; };
TEX.mud = s => { const f = fbm(s), c = cells(30, s); return (x, y, i, r) => { const d = c.a[i], w = 4 + c.id[i] % 7; return c.id[i] % 3 === 0 && d < w ? (d > w - 1.4 ? 4.6 : .5) : 1.4 + f[i] * 3 + (r - .5) * 1.2 + (r > .996 ? 9 : 0); }; };
TEX.cloudy = s => { const c = cells(40, s), f = fbm(s); return (x, y, i, r) => { const d = c.a[i]; return r > .9975 ? 7 : 5.2 - d * .22 + (f[i] - .5) * 1.4 + (c.b[i] - d < 1.2 ? -1.3 : 0); }; };
TEX.stars = s => { const f = fbm(s), g = fbm(s + 3, 16); return (x, y, i, r) => r > .996 ? 6 : r > .992 ? 7 : Math.max(0, f[i] * 5 - 1.4) * (g[i] > .5 ? 1 : .5); };
const REGIONS = ['meadow', 'forest', 'beach', 'snow', 'candy', 'moor', 'marsh', 'desert', 'peaks'];
// which big friend gives a region its colours back, awake and in the Dream World
const FREED = { forest: 'bear', marsh: 'bear', beach: 'octo', desert: 'octo', snow: 'yeti', peaks: 'yeti', candy: 'king', moor: 'king' }, FREED2 = { meadow: 'jack', candy: 'dough', marsh: 'gloop', desert: 'sphinx', snow: 'dragon', beach: 'whale', peaks: 'golem', forest: 'nova', moor: 'nova' };
const isGrey = (r, dream = land && land.name === 'dream') => { const f = dream ? FREED2 : FREED; return r in f && !save.bosses.includes(f[r]); };
const dreamy = q => { const l = q[0] * .3 + q[1] * .5 + q[2] * .2; return [q[0] * .5 + l * .28 + 34, q[1] * .52 + l * .2 + 14, q[2] * .5 + l * .42 + 58].map(v => Math.min(255, v)); };
const THEMES = { den: ['#8c6448', '#c49c70', '#5a3c34', '#946c54'], cave: ['#5c8c98', '#a0d0c8', '#345470', '#6c98a8'], ice: ['#90c0e8', '#e8faff', '#5474a8', '#a4c8ec'], castle: ['#5c5480', '#9488b8', '#342c54', '#6c5c94'],
  toy: ['#c88890', '#f4c8b8', '#584888', '#8870b8'], oven: ['#b87850', '#ecb880', '#74383c', '#a85c50'], mire: ['#5c7850', '#98b078', '#34483c', '#5c7c58'], sand: ['#c09858', '#f0d498', '#7c5438', '#b08050'], nest: ['#88a8d0', '#dcecff', '#4c5c98', '#7c94cc'], wreck: ['#7c6c68', '#b8a088', '#28486c', '#4c7898'], mine: ['#746898', '#a898cc', '#38305c', '#6c589c'], moon: ['#5c5498', '#9c94d8', '#201c48', '#504888'], house: ['#b07c48', '#e4b478', '#c89878', '#f0d0a8'], hole: ['#8c7060', '#bc9c80', '#4c3c44', '#7c6460'] };
const pack = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
const themeOf = n => /^g\d/.test(n) ? 'hole' : n in HOUSES ? 'house' : n;
function lutFor(theme, grey, dream) {
  return once('lut' + theme + grey + dream, () => { const l = new Uint32Array(GK.length * 8); GK.forEach(([, a, b, c, d], k) => { if (theme && k === 11) { a = THEMES[theme][0]; b = THEMES[theme][1]; } if (theme && k === 12) { a = THEMES[theme][2]; b = THEMES[theme][3]; } for (let i = 0; i < 8; i++) { let q = rgb(i < 6 ? mix(a, b, i / 5) : i === 6 ? c : d); if (dream && k !== 17 && k !== 18) q = dreamy(q); if (grey) q = gloom(q); l[k * 8 + i] = pack(q); } }); return l; });
}

const GROUND = [G.grass, G.leaves, G.sand, G.snow, G.candy, G.moor, G.mud, G.sand, G.rock];
class Land {
  constructor(name, w, h) { this.name = name; this.w = w; this.h = h; this.t = new Uint8Array(w * h); this.reg = new Uint8Array(w * h); this.solid = new Uint8Array(w * h); this.deco = {}; this.chunks = new Map(); this.objs = []; this.spawns = []; this.open = name === 'world' || name === 'dream'; this.dark = !this.open; this.lev = new Uint8Array(w * h); }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? (this.dark ? G.wall : G.cliff) : this.t[y * this.w + x]; }
  set(x, y, k) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y * this.w + x] = k; }
  region(px, py) { const x = Math.max(0, Math.min(this.w - 1, px / TL | 0)), y = Math.max(0, Math.min(this.h - 1, py / TL | 0)); return REGIONS[this.reg[y * this.w + x]]; }
  // kind: 0 walks, 1 swims or floats, 2 flies over everything but walls
  blocked(x, y, kind = 0) { const k = this.at(x, y); if (k === G.wall || (k === G.cliff && kind < 2)) return true; if (!this.dark && (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1)) return true; if ((k === G.water && !kind) || ((k === G.fall || k === G.void) && kind < 2)) return true; return this.solid[y * this.w + x] > 0 && (kind < 2 || this.dark); }
  // how many cliff tiles there are down to the foot of the face; 0 means a rim seen from behind
  drop(x, y) { let n = 0; while (n < 4 && this.at(x, y + n) === G.cliff) n++; if (!n || n > 3) return n ? 9 : 0; const L = y + n < this.h && x >= 0 && x < this.w ? this.lev[(y + n) * this.w + x] : 0, me = y >= 0 && x >= 0 && x < this.w && y < this.h ? this.lev[y * this.w + x] : 9; return L < me ? n : 0; }
  cap(x, y) { const r = x >= 0 && y >= 0 && x < this.w && y < this.h ? this.reg[y * this.w + x] : 0; return GROUND[r]; }
  addDeco(x, y, kind, solid = 1, dx = 0, dy = 0) { const q = y * this.w + x; if (this.deco[q]) return; this.deco[q] = { kind, x: (x + .5) * TL + dx, y: (y + 1) * TL - 3 + dy, tx: x, ty: y, solid }; if (solid) this.solid[q]++; }
  dropDeco(x, y) { const q = y * this.w + x, d = this.deco[q]; if (d) { delete this.deco[q]; if (d.solid) this.solid[q]--; } return d; }
  chunk(cx, cy) { const id = cy * 512 + cx, max = 64; let c = this.chunks.get(id); if (!c) { if (this.chunks.size > max) this.chunks.delete(this.chunks.keys().next().value); c = this.bake(cx, cy); } else this.chunks.delete(id); this.chunks.set(id, c); return c; }
  bake(cx, cy) {
    const S = 192, P = 8, F = S + P * 2, w = this.w, kinds = new Uint8Array(F * F), regs = new Uint8Array(F * F), n1 = fbm(41, 16), n2 = fbm(57, 16), theme = this.dark ? themeOf(this.name) : '', dream = this.name === 'dream';
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
      const wx = cx * S + x - P, wy = cy * S + y - P, tx = Math.floor(wx / TL), ty = Math.floor(wy / TL), raw = this.at(tx, ty), q = y * F + x, u = (wy & 127) * 128 + (wx & 127); let k = raw;
      const ox = wx + (n1[u] - .5) * 22, oy = wy + (n2[u] - .5) * 22, ax = Math.floor(ox / TL), ay = Math.floor(oy / TL);
      if (!HARD.includes(raw)) { const b = this.at(ax, ay); if (!HARD.includes(b)) k = b; }
      kinds[q] = k; regs[q] = ax >= 0 && ay >= 0 && ax < w && ay < this.h ? this.reg[ay * w + ax] : 0;
    }
    const c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), px = new Uint32Array(im.data.buffer), ink = pack(rgb(INK)), luts = REGIONS.map(r => lutFor(theme, !this.dark && isGrey(r, dream), dream)), tex = GK.map((k, i) => texture(k[0], i + 2)[0]), soft = GK.map((k, i) => texture(k[0], i + 2)[1]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const q = (y + P) * F + x + P, k = kinds[q], wx = cx * S + x, wy = cy * S + y, u = (wy & 127) * 128 + (wx & 127), L = luts[regs[q]]; let v = tex[k][u], up = k, col;
      if (k === G.grass && v < 6 && (wx * 7 + wy * 13 & 31) > 6) v = soft[k][u];   // calm grass with a few busy spots
      if (k === G.water || k === G.cloud || k === G.void) {
        const a = kinds[q - F * 3], b = kinds[q - F * 6], land0 = z => z !== k && z !== G.wood && z !== G.fall;
        if (land0(a) && k !== G.cloud) { px[y * S + x] = kinds[q - F] !== k ? ink : L[(a === G.wall ? G.wall : a === G.cliff ? G.cliff : k === G.void ? G.cliff : G.path) * 8 + (k === G.void ? 1 : 0)]; continue; }
        if (k === G.cloud) { if (land0(kinds[q - F]) || land0(kinds[q - 1]) || land0(kinds[q + 1]) || land0(kinds[q + F])) v = 6; else if (land0(b)) v = 1; }
        else if (land0(b)) v = 0; else if (k === G.water && (kinds[q + 2] !== k || kinds[q - 2] !== k || kinds[q + F * 2] !== k)) v = 6;
      } else if (k === G.fall) { const n = fbm(57, 16)[((wy >> 3) & 127) * 128 + (wx * 3 & 127)]; v = kinds[q - 1] !== k || kinds[q + 1] !== k ? 6 : Math.min(5, 1 + n * 5 | 0); }
      else if (k === G.cliff) {
        const tx = Math.floor(wx / TL), ty = Math.floor(wy / TL), n = this.drop(tx, ty), edge = kinds[q - 1] !== k || kinds[q + 1] !== k || kinds[q - F] !== k || kinds[q + F] !== k;
        if (n > 0 && n < 3) {   // a rock face, up to two tiles high: grass hangs over the top, then layers of stone
          const top2 = this.drop(tx, ty - 1) === n + 1 ? 2 : n, fy = (top2 - n) * TL + wy - ty * TL, H2 = top2 * TL, hang = 3 + fbm(41, 16)[(wx * 5 & 127)] * 7 | 0, up2 = kinds[q - F * Math.min(8, fy + 1)];
          if (fy < hang && top2 === n + (top2 - n)) { const g0 = this.cap(tx, ty - (top2 - n)); px[y * S + x] = fy === hang - 1 ? ink : L[g0 * 8 + Math.min(5, tex[g0][u] < 6 ? Math.max(1, tex[g0][u]) : 3)]; continue; }
          if (kinds[q - 1] !== k || kinds[q + 1] !== k || kinds[q + F] !== k) { px[y * S + x] = ink; continue; }
          const f = fbm(57, 16), w1 = f[((wy >> 3) & 127) * 128 + (wx * 2 & 127)], lay = (wy + (f[(wx >> 1) & 127] * 9 | 0)) % 13, crackd = f[((wx * 3) & 127) * 128 + ((wy >> 2) & 127)];
          v = fy < hang + 3 ? 1 : lay === 0 ? 0 : lay === 1 ? 5 : crackd > .8 ? 0 : Math.max(0, Math.min(5, 1 + w1 * 4.4 - fy / H2 * 1.6 | 0)); px[y * S + x] = L[G.cliff * 8 + v]; continue;
        }
        if (edge) { px[y * S + x] = ink; continue; } v = Math.min(5, 2 + (v >> 1) + (kinds[q - F * 3] !== k || kinds[q - 3] !== k ? 1 : kinds[q + F * 3] !== k || kinds[q + 3] !== k ? -1 : 0));
      } else if (k === G.stair) {
        const ty = Math.floor(wy / TL), s = (wy - ty * TL) % 8; v = kinds[q - 1] !== k || kinds[q + 1] !== k ? -1 : s === 7 ? 0 : s === 0 ? 5 : 3 + (n1[u] > .5 ? 1 : 0); if (v < 0) { px[y * S + x] = ink; continue; }
      } else if (k === G.wall) {
        const edge = kinds[q - 1] !== k || kinds[q + 1] !== k || kinds[q - F] !== k || kinds[q + F] !== k, tx = Math.floor(wx / TL), ty = Math.floor(wy / TL), face = this.at(tx, ty + 1) !== k, fy = wy - ty * TL;
        if (edge) { px[y * S + x] = ink; continue; }
        if (face && fy >= 4) { const row = fy >> 3, bx = (wx + (row & 1) * 8) & 15; if (fy === 4) { px[y * S + x] = ink; continue; } v = (fy & 7) === 7 || bx === 0 ? 0 : (fy & 7) === 0 || bx === 1 ? 4 : 2 + (tex[k][u] > 3 ? 1 : 0); }
        else v = Math.min(2, v >> 1);
      } else {
        const a = kinds[q - F], b = kinds[q - F * 3], c = kinds[q - F * 8], hi = z => z === G.cliff || z === G.wall || z === G.fall; if (hi(a) || hi(b)) v = 0; else if (hi(c)) v = Math.max(0, v - 2); else if (k !== kinds[q + F] && kinds[q + F] !== G.water && !HARD.includes(k) && !HARD.includes(kinds[q + F])) v = 0;
        if (!this.dark && v < 5 && v > 0) { const l = this.at(Math.floor(wx / TL), Math.floor(wy / TL)) >= 0 ? this.lev[Math.floor(wy / TL) * w + Math.floor(wx / TL)] : 0; if (l && l * 4 > BAYER[(wy & 3) * 4 + (wx & 3)]) v++; }   // higher ground is lighter
      }
      px[y * S + x] = L[k * 8 + Math.min(7, v)];
    }
    g.putImageData(im, 0, 0); return c;
  }
}


// ---------- the big map: 256 x 256 tiles, grown from a handful of numbers, awake and dreaming ----------
const smooth = (seed, sc) => { const f = fbm(seed, 32); return (x, y) => { x = x * sc + 512; y = y * sc + 512; const a = x | 0, b = y | 0, u = x - a, v = y - b, g = (i, j) => f[(j & 127) * 128 + (i & 127)]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; }; };
const TOWN = [128, 136];
// every place with a door: [goes to, x, y, picture, width, sign]
const DOORS = [['den', 34, 112, 'den', 4, 'f'], ['cave', 70, 214, 'den', 4, 's'], ['ice', 104, 24, 'den', 4, 'n'], ['castle', 216, 32, 'castle', 6, 'c']];
const DREAMS = [['toy', 150, 122, 'portal', 4, '', ''], ['oven', 224, 128, 'portal', 4, '', ''], ['mire', 36, 188, 'portal', 4, '', 'heavy'], ['sand', 206, 190, 'portal', 4, '', 'heavy'], ['nest', 138, 22, 'portal', 4, '', 'post0'], ['wreck', 138, 236, 'portal', 4, '', 'void'], ['mine', 164, 62, 'portal', 4, '', 'crack'], ['moon', 216, 32, 'tower', 6, '', 'moon']];
const TOWNS = [['home', 110, 143], ['hall', 126, 125], ['shop', 138, 128], ['bakery', 114, 128], ['treg', 142, 141], ['kvakk', 126, 150]];
const HOUSES = { home: 1, hall: 1, shop: 1, bakery: 1, treg: 1, kvakk: 1 };
// small caves: [name, wanted place, what blocks it awake]
const HOLES = [['g1', 60, 92, ''], ['g2', 20, 144, 'heavy'], ['g3', 132, 46, 'crack'], ['g4', 176, 108, ''], ['g5', 226, 88, 'heavy'], ['g6', 190, 176, 'crack'], ['g7', 82, 182, ''], ['g8', 232, 206, 'heavy'], ['g9', 148, 86, 'crack'], ['g10', 108, 96, ''], ['g11', 50, 40, 'veil'], ['g12', 190, 52, 'veil'], ['g13', 150, 176, ''], ['g14', 30, 218, 'veil']];
const POSTS = [['v', 122, 143], ['f', 44, 118], ['s', 80, 214], ['n', 110, 32], ['c', 206, 40], ['m', 52, 184], ['d', 196, 188], ['p', 160, 88], ['k', 214, 118], ['b', 200, 214]];
const FAMILIES = [['hog', 58, 134, 226, 160], ['penguin', 84, 48, 172, 90], ['crab', 116, 216, 40, 160], ['newt', 66, 176, 112, 62]];   // home, and where the little one got lost
const NUDGE = [[0, 0]]; for (let r = 1; r < 26; r++) for (let i = 0; i < r * 8; i++) { const a = i / r / 8 * TAU; NUDGE.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]); }
function makeWorld(dream = false) {
  const W2 = WS, m = new Land(dream ? 'dream' : 'world', W2, W2), r = dice(dream ? 811 : 2612), n = smooth(5, .5), n2 = smooth(23, .62), n3 = smooth(71, 2.1), at = (x, y) => y * W2 + x, lev = m.lev, t = m.t, reg = m.reg;
  const inside = (x, y) => x > 2 && y > 2 && x < W2 - 3 && y < W2 - 3;
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
    const wob = (n3(x * .7, y * .7) - .5) * 14, j = (n(x, y) - .5) * 38 + wob, k = (n2(x, y) - .5) * 24 + wob * .8, hill = n2(x + 90, y + 40); let g = 0, h = 0;
    const pk = 1 - Math.hypot((x - 154) / 32, (y - 70) / 24);
    if (y > 208 + k) g = 2; else if (y < 56 + k && x < 176 + j * .8) g = 3; else if (x > 176 + j * .8 && y < 76 + k) g = 5; else if (pk > .06) g = 8; else if (x < 78 + j && y < 160 + k) g = 1; else if (x < 92 + j && y >= 160 + k) g = 6; else if (x > 160 + j && y > 164 + k) g = 7; else if (x > 182 + j) g = 4;
    if (g === 3) h = Math.max(0, (60 - y) / 13 + (hill - .5) * 3.4); else if (g === 8) h = .7 + pk * 3.6 + (hill - .5) * 2; else if (g === 5) h = Math.max(0, (72 - y) / 20 + (hill - .5) * 2.6); else if (g === 7) h = hill > .64 ? 2 : hill > .55 ? 1 : 0; else if (g === 1) h = hill > .72 ? 2 : hill > .6 ? 1 : 0; else if (g === 0 || g === 4) h = hill > .68 ? 1.2 : 0; else if (g === 6) h = 0;
    reg[at(x, y)] = g; lev[at(x, y)] = Math.min(5, Math.round(h));
  }
  // flat ground where something is going to stand
  const flat = (cx, cy, R) => { cx |= 0; cy |= 0; const L = lev[at(cx, cy)]; for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) { const X = cx + x, Y = cy + y; if (inside(X, Y) && Math.hypot(x, y) < R + n3(X, Y) * 2.4) lev[at(X, Y)] = L; } };
  lev[at(...TOWN)] = 0; flat(...TOWN, 21); for (const [, x, y, , w] of DOORS) flat(x + w / 2, y + 2, 9); for (const [, x, y, , w] of DREAMS) flat(x + w / 2, y + 2, 9); for (const [, x, y] of HOLES) flat(x, y, 4); for (const [, x, y] of POSTS) flat(x, y, 3); for (const f of FAMILIES) { flat(f[1], f[2], 4); flat(f[3], f[4], 3); }
  for (let p = 0; p < 2; p++) for (let y = 3; y < W2 - 3; y++) for (let x = 3; x < W2 - 3; x++) { const q = at(x, y), L = lev[q]; if (L && lev[q - 1] < L && lev[q + 1] < L) lev[q] = L - 1; else if (L && lev[q - W2] < L && (lev[q + W2] < L || lev[q + W2 * 2] < L)) lev[q] = L - 1; }
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) t[at(x, y)] = GROUND[reg[at(x, y)]];
  // water: the sea, lakes, and rivers that run from the mountains to the sea
  const blob = (cx, cy, a, b, k, only) => { for (let y = cy - b - 3 | 0; y <= cy + b + 3; y++) for (let x = cx - a - 3 | 0; x <= cx + a + 3; x++) if (inside(x, y) && ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1 + (n3(x, y) - .5) * .9) { if (only !== undefined && t[at(x, y)] !== only) continue; m.set(x, y, k); } };
  const road = new Uint8Array(W2 * W2), river = new Uint8Array(W2 * W2);
  const walk = (pts, wd, put, wig = 1.6) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) * 2 | 0; for (let s = 0; s <= l; s++) { const e = Math.sin(s / l * Math.PI), x = ax + (bx - ax) * s / l + Math.sin(s * .13 + ax) * wig * e, y = ay + (by - ay) * s / l + Math.cos(s * .11 + ay) * wig * e; for (let v = 0; v < wd; v++) for (let u = 0; u < wd; u++) { const X = Math.round(x + u - (wd - 1) / 2), Y = Math.round(y + v - (wd - 1) / 2); if (inside(X, Y)) put(X, Y); } } } };
  const wet = (X, Y) => { river[at(X, Y)] = 1; };
  for (const [p, w] of [[[[120, 30], [116, 50], [104, 74], [94, 98], [92, 122], [90, 150], [100, 178], [100, 206], [96, 232]], 4], [[[164, 78], [174, 98], [170, 124], [180, 148], [170, 176], [170, 206], [174, 232]], 4], [[[62, 146], [60, 166], [48, 200], [50, 232]], 3], [[[208, 62], [204, 84], [192, 104], [174, 118]], 3], [[[60, 28], [66, 52], [84, 72], [98, 88]], 3]]) walk(p, w, wet, 3.4);
  for (let q = 0; q < river.length; q++) if (river[q]) t[q] = G.water;
  blob(146, 104, 11, 8, G.water); blob(162, 76, 6, 4, G.water); blob(44, 146, 7, 5, G.water); blob(66, 194, 6, 5, G.water); blob(28, 200, 6, 4, G.water); blob(228, 176, 6, 4, G.water); blob(70, 24, 8, 5, G.ice); blob(212, 98, 6, 4, G.water); blob(98, 38, 4, 3, G.water);
  for (let y = 214; y < W2; y++) for (let x = 0; x < W2; x++) if (y > 227 + (n(x + 30, y) - .5) * 16 + (Math.abs(x - 70) < 14 ? 5 : 0)) t[at(x, y)] = G.water;
  for (const [x, y, a, b] of [[146, 104, 3, 2], [30, 240, 6, 4], [112, 242, 5, 3], [140, 240, 9, 6], [186, 242, 7, 4], [226, 240, 8, 5], [44, 146, 2, 2]]) { blob(x, y, a, b, y > 200 ? G.sand : GROUND[reg[at(x, y)]]); }
  // cliffs: the edge of every height, two tiles deep towards the south where you see the rock face
  const L0 = (x, y) => lev[at(Math.max(0, Math.min(W2 - 1, x)), Math.max(0, Math.min(W2 - 1, y)))];
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
    const L = L0(x, y), q = at(x, y); if (!inside(x, y)) { t[q] = G.cliff; lev[q] = 6; continue; }
    let e = L0(x, y + 2) < L; for (let j = -1; j <= 1 && !e; j++) for (let i = -1; i <= 1; i++) if (L0(x + i, y + j) < L) { e = true; break; } if (e && L) t[q] = t[q] === G.water && river[q] ? G.fall : G.cliff;
  }
  // roads: bridges over water, stairs up the cliffs
  const pave = (X, Y) => { const q = at(X, Y), k = t[q]; road[q] = 1; t[q] = k === G.water ? G.wood : k === G.wood ? k : k === G.cliff || k === G.fall ? G.stair : k === G.stair ? k : reg[q] === 7 || reg[q] === 2 || reg[q] === 3 || reg[q] === 8 ? G.path : G.path; };
  const [cx, cy] = TOWN;
  for (const p of [[[cx, cy], [108, 134], [84, 130], [62, 124], [38, 119]], [[cx, cy], [124, 110], [118, 88], [112, 60], [108, 42], [107, 30]], [[cx, cy], [128, 160], [122, 184], [100, 204], [73, 219]], [[cx, cy], [152, 134], [176, 136], [204, 130], [216, 120], [212, 92], [206, 64], [214, 50], [219, 38]], [[128, 160], [152, 172], [184, 184], [206, 196]], [[84, 130], [80, 156], [62, 178], [40, 193]], [[118, 88], [140, 92], [158, 88], [166, 68]], [[108, 42], [128, 34], [140, 28]], [[206, 196], [200, 214], [174, 214], [138, 212], [100, 204]], [[204, 130], [226, 134]], [[62, 124], [58, 92], [52, 60], [72, 40], [107, 30]], [[152, 134], [152, 128]]]) walk(p, 3, pave, 2.2);
  blob(cx, cy, 13, 9, G.plaza);
  // whatever stands somewhere needs room around it
  const taken = new Uint8Array(W2 * W2), reserve = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(x + i, y + j)) taken[at(x + i, y + j)] = 1; };
  const plain = q => t[q] !== G.water && t[q] !== G.cliff && t[q] !== G.fall && t[q] !== G.wood && t[q] !== G.stair && t[q] !== G.ice;
  const level = (cx, cy, a, b) => { const g = GROUND[reg[at(cx, cy)]]; for (let y = cy - b; y <= cy + b; y++) for (let x = cx - a; x <= cx + a; x++) if (inside(x, y) && !plain(at(x, y))) { t[at(x, y)] = g; lev[at(x, y)] = lev[at(cx, cy)]; } };
  const room = (x, y, w, h, onRoad) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = at(x + i, y + j); if (!inside(x + i, y + j) || !plain(q) || taken[q] || m.solid[q] || (road[q] && !onRoad) || t[q] === G.plaza) return false; } return true; };
  const find = (x, y, w, h, onRoad) => { for (const [i, j] of NUDGE) if (room(x + i, y + j, w, h, onRoad)) return [x + i, y + j]; return [x, y]; };
  const big = (kind, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) m.solid[at(x + i, y - j)]++; m.deco[at(x, y)] = { kind, x: (x + w / 2) * TL, y: (y + 1) * TL - 1, tx: x, ty: y, big: 1, w }; reserve(x - 1, y - h, w + 2, h + 4); };
  const barrier = (k, x, y, id) => { if (k === 'heavy' || k === 'crack' || k === 'veil') m.objs.push({ k, x, y, id }); else if (/post/.test(k)) m.objs.push({ k: 'post', x, y, c: +k[4], id }); else if (k === 'moon') m.objs.push({ k: 'moongate', x, y, id }); };
  // an entrance in a nook of rock, with one gap that something may block
  const nook = (x, y, w, block, id) => { const mid = x + Math.floor((w - 1) / 2), wide = w > 4 ? 2 : (w & 1) ? 1 : 2, wall = block === 'void' ? G.void : G.cliff; for (let j = -1; j <= 3; j++) for (const i of [-1, w]) if (inside(x + i, y + j)) { t[at(x + i, y + j)] = wall; } for (let i = -1; i <= w; i++) { const q = at(x + i, y + 4); if (i + x >= mid && i + x < mid + wide) { if (block !== 'void') barrier(block, x + i, y + 4, id + i); else t[q] = G.void; if (t[q] === G.cliff) t[q] = G.path; } else t[q] = wall; }
    if (block === 'void') for (let i = -1; i <= w; i++) t[at(x + i, y + 5)] = G.void; for (let j = 1; j <= 3; j++) for (let i = 0; i < w; i++) if (!plain(at(x + i, y + j))) t[at(x + i, y + j)] = GROUND[reg[at(x, y)]]; reserve(x - 3, y - 4, w + 6, 13); };
  for (const [to, x, y, kind, w, sign] of DOORS) { if (dream) continue; level(x + 2, y + 2, 5, 5); big(kind, x, y, w, 3); m.objs.push({ k: 'warp', to, x: x + (w - 1) / 2, y, w: 1.4 }, { k: 'sign', x: x + w, y: y + 2, s: sign }); reserve(x - 2, y - 3, w + 5, 9); if (to === 'castle') { nook(x, y, w, '', 'castle'); for (const i of [2, 3]) m.objs.push({ k: 'castlegate', x: x + i, y: y + 4 }); } }
  if (dream) for (const [to, x, y, kind, w, , block] of DREAMS) { level(x + 2, y + 2, 5, 6); big(kind, x, y, w, 3); m.objs.push({ k: 'warp', to, x: x + (w - 1) / 2, y, w: 1.4 }); if (block) nook(x, y, w, block, 'dream-' + to); else reserve(x - 2, y - 3, w + 5, 9); }
  for (const [to, x, y] of TOWNS) { level(x + 1, y, 3, 3); big('house', x, y, 4, 2); if (!dream) m.objs.push({ k: 'warp', to, x: x + 1.5, y, w: 1 }); }
  big('fountain', cx - 1, cy - 2, 3, 1); m.objs.push({ k: 'fountain', x: cx, y: cy - 2 }); if (!dream) m.objs.push({ k: 'sign', x: cx + 4, y: cy + 6, s: 'v' });
  for (const [id, x, y] of POSTS) { const [X, Y] = find(x, y, 2, 2, true); reserve(X, Y, 2, 2); m.objs.push({ k: 'lamp', id, x: X, y: Y }); }
  for (const [x, y] of [[cx - 7, cy - 5], [cx + 7, cy - 4], [cx - 7, cy + 6], [cx + 7, cy + 6]]) { m.addDeco(x, y, dream ? 'star' : 'lamp'); reserve(x, y, 1, 1); }
  if (!dream) {
    for (const [who, x, y] of [['bunny', 0, 3], ['frog', 9, -4], ['sheep', -9, -3], ['duck', -1, 9], ['turtle', 8, 5], ['gro', 12, 8], ['nils', -14, 2]]) { m.objs.push({ k: 'npc', who, x: cx + x, y: cy + y }); reserve(cx + x - 1, cy + y - 1, 3, 3); m.solid[at(cx + x, cy + y)] = 0; }
    { const [x, y] = find(146, 150, 9, 8); for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) t[at(x + i, y + j)] = G.dug; m.dig = { x, y, w: 8, h: 6 }; reserve(x - 1, y - 1, 10, 9); m.objs.push({ k: 'npc', who: 'mole', x: x + 8, y: y + 6 }); level(x + 8, y + 6, 1, 1); }
    for (const [i, x, y] of [[0, 72, 116], [1, 150, 160], [2, 168, 144]]) { const [X, Y] = find(x, y, 2, 2); reserve(X, Y, 2, 2); m.objs.push({ k: 'duckling', i, x: X, y: Y }); }
    FAMILIES.forEach(([kind, hx, hy, kx, ky], i) => { const [X, Y] = find(hx, hy, 4, 4); big('house', X, Y + 1, 4, 2); m.objs.push({ k: 'npc', who: 'fam' + i, kind, x: X + 3, y: Y + 3 }); reserve(X - 1, Y - 1, 7, 7); const [a, b] = find(kx, ky, 2, 2); reserve(a, b, 2, 2); m.objs.push({ k: 'kid', i, kind, x: a, y: b }); });
    HOLES.forEach(([to, x, y, block]) => { const [X, Y] = find(x, y, 5, 5); big('grotto', X + 1, Y + 2, 2, 2); m.objs.push({ k: 'warp', to, x: X + 1.5, y: Y + 2, w: .8 }); reserve(X, Y, 5, 5); if (block) for (const i of [1, 2]) barrier(block, X + i, Y + 3, to + '-' + i); if (block) for (const i of [0, 3]) { t[at(X + i, Y + 3)] = G.cliff; t[at(X + i, Y + 2)] = G.cliff; } });
    m.objs.push({ k: 'chest', id: 'isle1', x: 146, y: 104, gift: 'crumb' }, { k: 'chest', id: 'isle2', x: 226, y: 240, gift: 'crumb' }, { k: 'chest', id: 'isle3', x: 30, y: 240, gift: 'c80' }, { k: 'chest', id: 'isle4', x: 44, y: 146, gift: 'c60' }); for (const [x, y] of [[146, 104], [226, 240], [30, 240], [44, 146]]) { level(x, y, 1, 1); reserve(x - 1, y - 1, 3, 3); }
  }
  // the dream: water has become clouds, and here and there the ground is missing
  if (dream) for (let q = 0; q < t.length; q++) { if (t[q] === G.water || t[q] === G.fall || t[q] === G.wood) t[q] = G.cloud; else if (plain(q) && !road[q] && !taken[q] && t[q] !== G.plaza && n3(q % W2 * .55 + 60, (q >> 8) * .55 + 9) > .79) t[q] = G.void; }
  // stairs and bridges until every larger piece of land can be reached
  const comp = new Int32Array(W2 * W2), size = [0], up = [0], root = a => { while (up[a] !== a) a = up[a]; return a; };
  const shutAt = new Set(m.objs.filter(o => ['heavy', 'crack', 'veil', 'post', 'castlegate', 'moongate'].includes(o.k)).map(o => at(o.x, o.y))), free = q => !shutAt.has(q) && !m.blocked(q & 255, q >> 8);
  for (let s = 0; s < comp.length; s++) { if (comp[s] || !free(s)) continue; const id = size.length, st = [s]; size.push(0); up.push(id); comp[s] = id; while (st.length) { const q = st.pop(); size[id]++; for (const d of [1, -1, W2, -W2]) if (!comp[q + d] && free(q + d)) { comp[q + d] = id; st.push(q + d); } } }
  const links = [];
  for (let y = 4; y < W2 - 5; y++) for (let x = 4; x < W2 - 5; x++) { const q = at(x, y), a = comp[q]; if (!a || size[a] < 50) continue; for (const [d, side, k, max] of [[W2, 1, G.stair, 7], [W2, 1, G.wood, 9], [1, W2, G.wood, 9], [1, W2, G.stair, 5]]) { if (comp[q + side] !== a) continue; let e = 1; const is = p => k === G.stair ? t[p] === G.cliff || t[p] === G.fall : t[p] === G.water; while (e < max && is(q + d * e) && is(q + d * e + side) && !taken[q + d * e]) e++; if (e < 2) continue; const b = comp[q + d * e]; if (b && b !== a && size[b] >= 50 && comp[q + d * e + side] === b) links.push([a, b, q, d, side, k, e, (k === G.stair ? 0 : 9) + e + r() * 3]); } }
  links.sort((a, b) => a[7] - b[7]); const used = {};
  for (const [a, b, q, d, side, k, e] of links) { const key = a < b ? a + '/' + b : b + '/' + a, far = !(used[key] || []).some(p => Math.hypot((p & 255) - (q & 255), (p >> 8) - (q >> 8)) < 34); if (root(a) === root(b) && !(k === G.stair && far && used[key] && used[key].length < 5)) continue; up[root(a)] = root(b); (used[key] ||= []).push(q); for (let i = 1; i < e; i++) { t[q + d * i] = k; t[q + d * i + side] = k; road[q + d * i] = road[q + d * i + side] = 1; } for (const p of [q, q + side, q + d * e, q + d * e + side]) road[p] = 1; }
  // trees, bushes and flowers
  const solidish = new Set(m.objs.flatMap(o => { const a = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) a.push((o.y + j) * W2 + Math.round(o.x) + i); return a; }));
  const FL = dream ? [['dreamtree', 'balloon', 'dreamtree', 'star'], ['dreamtree', 'mushroom', 'dreamtree', 'pillow'], ['balloon', 'pillow', 'star', 'balloon'], ['pine', 'crystal', 'star', 'pine'], ['lolly', 'cupcake', 'lolly', 'balloon'], ['crystal', 'star', 'crystal', 'pillow'], ['willow', 'mushroom', 'dreamtree', 'mushroom'], ['pillow', 'crystal', 'star', 'cactus'], ['crystal', 'crystal', 'star', 'rock']]
    : [['oak', 'oak', 'tree', 'tree'], ['autumn', 'autumn', 'pine', 'autumn'], ['palm', 'palm', 'rock', 'palm'], ['pine', 'pine', 'pine', 'snowman'], ['lolly', 'lolly', 'cupcake', 'lolly'], ['crystal', 'rock', 'crystal', 'rock'], ['willow', 'willow', 'reed', 'willow'], ['cactus', 'rock', 'cactus', 'bones'], ['pine', 'rock', 'rock', 'pine']], dens = [.15, .23, .1, .18, .15, .12, .19, .07, .12];
  for (let y = 3; y < W2 - 3; y++) for (let x = 3; x < W2 - 3; x++) {
    const q = at(x, y), k = t[q], g = reg[q], v = n(x * 2 + 40, y * 2), z = r(), z2 = r(), a = r(), b = r(); if (!plain(q) || k === G.path || k === G.plaza || k === G.dug || k === G.cloud || k === G.void || solidish.has(q) || taken[q] || m.solid[q] || m.solid[q - W2] || m.solid[q + W2] || road[q]) continue;
    const near = road[q + 1] || road[q - 1] || road[q + W2] || road[q - W2];
    if (!near && z < dens[g] * (v > .5 ? 1.7 : .35)) m.addDeco(x, y, FL[g][z2 * 4 | 0], 1, (a - .5) * 8, (b - .5) * 5);
    else if (z > .968) m.addDeco(x, y, g === 1 && z2 > .45 ? 'berrybush' : 'shrub', 1);
    else if (z > .9 && (g === 0 || g === 1 || g === 4 || g === 6)) m.addDeco(x, y, g === 6 && z2 < .5 ? 'reed' : z2 < .5 ? 'tulip' : 'daisy', 0, (a - .5) * 12, (b - .5) * 12); else if (z > .935 && (g === 5 || g === 6)) m.addDeco(x, y, 'mushroom', 0);
  }
  // where can the cat walk? Grumps and secrets only go there.
  const flood = (from, kind) => { const seen = new Uint8Array(W2 * W2), st = [from]; seen[from] = 1; while (st.length) { const q = st.pop(); for (const d of [1, -1, W2, -W2]) { const p = q + d; if (!seen[p] && !shutAt.has(p) && !m.blocked(p & 255, p >> 8, kind)) { seen[p] = 1; st.push(p); } } } return seen; };
  const seen = m.reach = flood(at(cx, cy + 1), 0); m.reachWet = flood(at(cx, cy + 1), 1);
  const secret = (g, i, dry = seen) => { for (let k = 0; k < 4000; k++) { const x = 5 + r() * (W2 - 10) | 0, y = 5 + r() * (W2 - 10) | 0, q = at(x, y); if (reg[q] === g && dry[q] && plain(q) && t[q] !== G.path && !m.solid[q] && !taken[q] && !road[q] && t[q] !== G.cloud && !m.objs.some(o => Math.hypot(o.x - x, o.y - y) < 14)) { reserve(x - 1, y - 1, 3, 3); m.dropDeco(x, y); for (const d of [1, -1, W2, -W2]) m.dropDeco((q + d) & 255, (q + d) >> 8); return { x, y }; } } return { x: cx, y: cy + 12 + i }; };
  if (!dream) {
    [[0, 'crumb'], [1, 'c40'], [7, 'crumb'], [2, 'c40'], [8, 'c50'], [6, 'c40'], [4, 'c40'], [3, 'crumb']].forEach(([g, gift], i) => m.objs.push({ k: 'glint', id: 'dig' + i, gift, ...secret(g, i) }));
    [[2, 'crumb'], [2, 'c60'], [6, 'c50']].forEach(([g, gift], i) => m.objs.push({ k: 'clam', id: 'clam' + i, gift, ...secret(g, i) }));
    [[7, 'crumb'], [5, 'c60'], [8, 'crumb']].forEach(([g, gift], i) => m.objs.push({ k: 'sprout', id: 'sprout' + i, gift, ...secret(g, i) }));
    [[0, 'c20'], [1, 'c30'], [2, 'c30'], [3, 'c30'], [4, 'c40'], [5, 'c40'], [6, 'c30'], [7, 'c40'], [8, 'crumb']].forEach(([g, gift], i) => m.objs.push({ k: 'chest', id: 'field' + i, gift, ...secret(g, i) }));
  } else {
    [[1, 'crumb'], [5, 'crumb'], [2, 'c80'], [6, 'c60'], [3, 'c60'], [7, 'c60']].forEach(([g, gift], i) => m.objs.push({ k: 'chest', id: 'dreamchest' + i, gift, ...secret(g, i) }));
    const home = { hog: 0, slime: 0, shroom: 1, owl: 1, crab: 2, puffer: 2, penguin: 3, yetling: 3, sweet: 4, cupcake: 4, cloud: 5, ghost: 5, newt: 6, midge: 6, cactus: 7, beetle: 7, goat: 8, bat: 8, sock: 0, clock: 0, moth: 1, teddy: 1 }; Object.entries(home).forEach(([kind, g], i) => m.objs.push({ k: 'wish', kind, ...secret(g, i) }));
  }
  for (const o of m.objs) if (['glint', 'clam', 'sprout', 'chest', 'wish', 'kid', 'duckling'].includes(o.k)) m.dropDeco(o.x, o.y);
  const kinds = dream ? [['sock', 'clock'], ['moth', 'teddy'], ['sock', 'moth'], ['teddy', 'clock'], ['sweet', 'cupcake'], ['ghost', 'moth'], ['midge', 'sock'], ['clock', 'teddy'], ['bat', 'moth']] : [['hog', 'slime'], ['shroom', 'owl'], ['crab', 'puffer'], ['penguin', 'yetling'], ['sweet', 'cupcake'], ['cloud', 'ghost'], ['newt', 'midge'], ['cactus', 'beetle'], ['goat', 'bat']], want = dream ? [16, 12, 10, 14, 12, 12, 12, 12, 10] : [20, 20, 16, 20, 18, 16, 16, 18, 14], got = want.map(() => 0);
  for (let i = 0; i < 30000; i++) { const x = 4 + r() * (W2 - 8) | 0, y = 4 + r() * (W2 - 8) | 0, q = at(x, y), g = reg[q]; if (got[g] >= want[g] || !seen[q] || Math.hypot(x - cx, y - cy) < 23 || m.spawns.some(s => Math.hypot(s.x - x, s.y - y) < 7) || taken[q] || [G.plaza, G.wood, G.stair].includes(t[q])) continue; m.spawns.push({ id: `${m.name}/${g}-${got[g]}`, kind: kinds[g][got[g] & 1], x, y }); got[g]++; }
  m.road = road; return m;
}

// ---------- dungeons: 11 x 11 rooms drawn with letters ----------
// # wall  . floor  ~ water  D locked door  S door that opens when the room is friendly  G gate for the orb, plate or torches of the room
// o orb  B block  p plate  I ice  C chest  t torch  P pot  a b grumps  K the big grump  E way out  * lit torch
const ROOMS = {
  den: { kinds: ['shroom', 'hog', 'owl'], boss: 'bear', gifts: { den1: 'key', den2: 'yarn', den3: 'key' }, grid: [
    [null, ['###########', '#*.......*#', '#.........#', '#.........#', '#....K....#', '#.........#', '#.........#', '#.........#', '#P.......P#', '#PP.....PP#', '#####.#####'], null],
    [null, ['#####D#####', '#*.......*#', '#.P.....P.#', '#.........#', '#..##.##..#', '#..#...#..#', '#..#...#..#', '#.........#', '#.P.....P.#', '#.........#', '#####.#####'], ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '#~~~~~~~~.#', '#~~~~o~~~.#', '#~~~~~~~~.#', '#....b....#', '#..a......#', '#####.#####']],
    [null, ['#####G#####', '#*.......*#', '#~~~~.~~~~#', '#~~o~.~~~~#', '#~~~~.~~~~#', '#.........D', '#..a...c..#', '#.........#', '#.PP...PP.#', '#*.......*#', '#####.#####'], ['#####.#####', '#*.......*#', '#.a.....b.#', '#...###...#', '#..#PPP#..#', '...#.C.#..#', '#..##.##..#', '#.........#', '#....c....#', '#*.......*#', '###########']],
    [['###########', '#*...C...*#', '#.........#', '#..#...#..#', '#....a....#', '#.b.......S', '#....a....#', '#..#...#..#', '#.........#', '#PP.....PP#', '###########'], ['#####.#####', '#*.......*#', '#.........#', '#..P...P..#', '#.........#', '.....a.....', '#.........#', '#..P...P..#', '#.........#', '#*.......*#', '#####E#####'], null]] },
  cave: { kinds: ['crab', 'puffer', 'slime'], boss: 'octo', gifts: { cave1: 'ring', cave2: 'key', cave3: 'key' }, grid: [
    [null, ['###########', '#~~.....~~#', '#~.......~#', '#.........#', '#....K....#', '#.........#', '#.........#', '#.........#', '#~.......~#', '#~~.P.P.~~#', '#####.#####'], null],
    [['###########', '#*~~~~~~~*#', '#~~~~~~~~~#', '#~~#####~~#', '#~~#.C.#~~#', '#~~#...#~~~', '#~~##.##~~#', '#~~~~~~~~~#', '#~~~~b~~~~#', '#*~~~~~~~*#', '###########'], ['#####D#####', '#*.......*#', '#.........#', '#~~~~~~~~~#', '#~~~b~~~~~#', '~~~~~~~~~~#', '#~~~~~~~~~#', '#~~~~~b~~~#', '#~~~~~~~~~#', '#*~~~~~~~*#', '#####~#####'], null],
    [['###########', '#*...C...*#', '#.........#', '#.~~...~~.#', '#.~a...a~.#', '#.~.....~.D', '#.~..c..~.#', '#.~~...~~.#', '#.........#', '#PP.....PP#', '###########'], ['#####~#####', '#*~~~~~~~*#', '#~~~~~~~~~#', '#~~~~~~~~~#', '#.........#', '...........', '#.a.....c.#', '#.........#', '#.........#', '#*.PP.PP.*#', '#####.#####'], ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '...B...p..#', '#.........#', '#......a..#', '#..P...P..#', '#*.......*#', '###########']],
    [null, ['#####.#####', '#*.......*#', '#.........#', '#.~~...~~.#', '#.~.....~.#', '#....a....#', '#.~.....~.#', '#.~~...~~.#', '#..P...P..#', '#*.......*#', '#####E#####'], null]] },
  ice: { kinds: ['penguin', 'yetling', 'slime'], boss: 'yeti', gifts: { ice1: 'key', ice2: 'lamp', ice3: 'key' }, grid: [
    [null, ['###########', '#*.......*#', '#.........#', '#.........#', '#....K....#', '#.........#', '#.........#', '#.........#', '#.........#', '#*P.....P*#', '#####.#####'], null],
    [null, ['#####D#####', '#.........#', '#.t.....t.#', '#.........#', '#..a......#', '#.........G', '#......b..#', '#.........#', '#.t.....t.#', '#.........#', '#####.#####'], ['###########', '#*...C...*#', '#..I...I..#', '#.........#', '#.b.....a.#', '......b...#', '#.........#', '#..I...I..#', '#.........#', '#*PP...PP*#', '###########']],
    [['###########', '#*...C...*#', '#.........#', '#.#.....#.#', '#...b.b...#', '#.........D', '#....a....#', '#.#.....#.#', '#.........#', '#PP.....PP#', '###########'], ['#####I#####', '#*..III..*#', '#....I....#', '#.........#', '#.P.....P.#', '......b...#', '#.P.....P.#', '#.........#', '#.........#', '#*.......*#', '#####.#####'], null],
    [null, ['#####.#####', '#*.......*#', '#.........#', '#..#...#..#', '#.........#', '#....a.....', '#.........#', '#..#...#..#', '#.........#', '#*.......*#', '#####E#####'], ['###########', '#*...C...*#', '#.........#', '#..a...b..#', '#.........#', '..........#', '#..b...a..#', '#.........#', '#.........#', '#*.......*#', '###########']]] },
  castle: { kinds: ['cloud', 'ghost', 'cloud'], boss: 'king', gifts: { castle1: 'key', castle2: 'key', castle3: 'letter' }, grid: [
    [null, ['###########', '#*.......*#', '#.........#', '#.........#', '#....K....#', '#.........#', '#.........#', '#.........#', '#.........#', '#*.......*#', '#####.#####'], null],
    [null, ['#####S#####', '#*.C.....*#', '#.P.....P.#', '#.........#', '#..a...b..#', '#.........#', '#..b...a..#', '#.........#', '#.P.....P.#', '#*.......*#', '#####.#####'], null],
    [null, ['#####D#####', '#*.......*#', '#~~~~.~~~~#', '#.........#', '#####G#####', '#~~~~~~~~~#', '#~~~~o~~~~#', '#~~~~~~~~~#', '#..a...b..#', '#*.......*#', '#####.#####'], null],
    [['###########', '#*..PCP..*#', '#.........#', '#~~~~~~~~~#', '#~~~~a~~~~#', '#~~~~~~~~~~', '#~~~~~~a~~#', '#~~~~~~~~~#', '#~~~~~~~~~#', '#*~~~~~~~*#', '###########'], ['#####D#####', '#*.......*#', '#.........#', '#..P...P..#', '#.........#', '~~...a...II', '#.........#', '#..P...P..#', '#.........#', '#*.......*#', '#####.#####'], ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '..t..b..t.#', '#.........#', '#..t...t..#', '#....a....#', '#*.......*#', '###########']],
    [null, ['#####.#####', '#*.......*#', '#.........#', '#.........#', '#..a...b..#', '#.........#', '#..P...P..#', '#.........#', '#.........#', '#*.......*#', '#####E#####'], null]] }
};
