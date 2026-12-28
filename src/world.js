// ---------- the land: tiles, procedural ground and maps ----------
const TL = 24, N128 = 128;
const G = { grass: 0, path: 1, leaves: 2, sand: 3, water: 4, snow: 5, candy: 6, moor: 7, cliff: 8, wood: 9, plaza: 10, floor: 11, wall: 12, ice: 13 };
const HARD = [8, 9, 11, 12, 13];
// ground kinds: texture, dark and light tone, two accents
const GK = [['grass', '#6db35f', '#a4dc88', '#fff3dc', '#ff8fa8'], ['sand', '#d0a470', '#efd2a0', '#fff3dc', '#b88850'], ['leaves', '#a85c34', '#e49c50', '#ef6f45', '#ffd060'], ['sand', '#e0b878', '#ffeabc', '#ffffff', '#ff9f80'], ['water', '#3a98c8', '#9ce0f0', '#ffffff', '#ffffff'], ['snow', '#b4cdea', '#ffffff', '#ffffff', '#ffd8e8'], ['candy', '#f090b4', '#ffdce6', '#7fd0d8', '#ffc94d'], ['moon', '#6c648c', '#a49cc4', '#c8b8f0', '#ff9fc0'], ['crystal', '#8a7468', '#c4aa94', '#d8c4b0', '#a08878'], ['wood', '#98602f', '#e0a868', '#e0a868', '#98602f'], ['tiles', '#d8a894', '#fbe4cc', '#ffc94d', '#ff8fa8'], ['tiles', '#9c7c64', '#ccae8c', '#e0c8a8', '#a88c70'], ['crystal', '#54405c', '#8c7490', '#a08ca8', '#6c5874'], ['crystal', '#90c4e8', '#e4f8ff', '#ffffff', '#c0e0f8']];
TEX.wood = s => { const f = fbm(s, 8); return (x, y, i, r) => { const k = y % 8; return k === 0 ? 0 : 3 + (y >> 3) % 2 + (f[(y % 128) * 128 + (x >> 2)] - .5) * 3 + (k === 1 ? 1 : 0) + ((x + (y >> 3) * 37) % 64 === 0 ? -3 : 0); }; };
const REGIONS = ['meadow', 'forest', 'beach', 'snow', 'candy', 'moor'];
const FREED = { forest: 'bear', beach: 'octo', snow: 'yeti', candy: 'king', moor: 'king' };
const isGrey = r => r in FREED && !save.bosses.includes(FREED[r]);
const THEMES = { den: ['#8c6448', '#c49c70', '#5a3c34', '#946c54'], cave: ['#5c8c98', '#a0d0c8', '#345470', '#6c98a8'], ice: ['#90c0e8', '#e8faff', '#5474a8', '#a4c8ec'], castle: ['#5c5480', '#9488b8', '#342c54', '#6c5c94'] };
const pack = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
function lutFor(theme, grey) {
  return once('lut' + theme + grey, () => { const l = new Uint32Array(14 * 8); GK.forEach(([, a, b, c, d], k) => { if (theme && k === 11) { a = THEMES[theme][0]; b = THEMES[theme][1]; } if (theme && k === 12) { a = THEMES[theme][2]; b = THEMES[theme][3]; } for (let i = 0; i < 8; i++) { let q = rgb(i < 6 ? mix(a, b, i / 5) : i === 6 ? c : d); if (grey) q = gloom(q); l[k * 8 + i] = pack(q); } }); return l; });
}

class Land {
  constructor(name, w, h) { this.name = name; this.w = w; this.h = h; this.t = new Uint8Array(w * h); this.reg = new Uint8Array(w * h); this.solid = new Uint8Array(w * h); this.deco = {}; this.chunks = new Map(); this.objs = []; this.spawns = []; this.dark = name !== 'world'; }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? (this.dark ? G.wall : G.cliff) : this.t[y * this.w + x]; }
  set(x, y, k) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y * this.w + x] = k; }
  region(px, py) { const x = Math.max(0, Math.min(this.w - 1, px / TL | 0)), y = Math.max(0, Math.min(this.h - 1, py / TL | 0)); return REGIONS[this.reg[y * this.w + x]]; }
  // kind: 0 walks, 1 swims or floats, 2 flies over everything but walls
  blocked(x, y, kind = 0) { const k = this.at(x, y); if (k === G.wall || (k === G.cliff && kind < 2)) return true; if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return true; if (k === G.water && !kind) return true; return this.solid[y * this.w + x] > 0 && (kind < 2 || this.dark); }
  addDeco(x, y, kind, solid = 1, dx = 0, dy = 0) { const q = y * this.w + x; if (this.deco[q]) return; this.deco[q] = { kind, x: (x + .5) * TL + dx, y: (y + 1) * TL - 3 + dy, tx: x, ty: y, solid }; if (solid) this.solid[q]++; }
  dropDeco(x, y) { const q = y * this.w + x, d = this.deco[q]; if (d) { delete this.deco[q]; if (d.solid) this.solid[q]--; } return d; }
  chunk(cx, cy) { const id = cy * 512 + cx; let c = this.chunks.get(id); if (!c) { if (this.chunks.size > 48) this.chunks.delete(this.chunks.keys().next().value); c = this.bake(cx, cy); } else this.chunks.delete(id); this.chunks.set(id, c); return c; }
  bake(cx, cy) {
    const S = 192, P = 8, F = S + P * 2, w = this.w, kinds = new Uint8Array(F * F), regs = new Uint8Array(F * F), n1 = fbm(41, 16), n2 = fbm(57, 16), theme = this.dark ? this.name : '';
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
      const wx = cx * S + x - P, wy = cy * S + y - P, tx = Math.floor(wx / TL), ty = Math.floor(wy / TL), raw = this.at(tx, ty), q = y * F + x, u = (wy & 127) * 128 + (wx & 127); let k = raw;
      const ox = wx + (n1[u] - .5) * 22, oy = wy + (n2[u] - .5) * 22, ax = Math.floor(ox / TL), ay = Math.floor(oy / TL);
      if (!HARD.includes(raw)) { const b = this.at(ax, ay); if (!HARD.includes(b)) k = b; }
      kinds[q] = k; regs[q] = ax >= 0 && ay >= 0 && ax < w && ay < this.h ? this.reg[ay * w + ax] : 0;
    }
    const c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), px = new Uint32Array(im.data.buffer), ink = pack(rgb(INK)), luts = REGIONS.map(r => lutFor(theme, !this.dark && isGrey(r))), tex = GK.map((k, i) => texture(k[0], i + 2)[0]), soft = GK.map((k, i) => texture(k[0], i + 2)[1]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const q = (y + P) * F + x + P, k = kinds[q], wx = cx * S + x, wy = cy * S + y, u = (wy & 127) * 128 + (wx & 127), L = luts[regs[q]]; let v = tex[k][u], up = k, col;
      if (k === G.grass && v < 6 && (wx * 7 + wy * 13 & 31) > 6) v = soft[k][u];   // calm grass with a few busy spots
      if (k === G.water) { const a = kinds[q - F * 3], b = kinds[q - F * 6]; if (a !== k && a !== G.wood) { px[y * S + x] = kinds[q - F] !== k ? ink : L[(a === G.wall ? G.wall : G.path) * 8]; continue; } if (b !== k && b !== G.wood) v = 0; else if (kinds[q + 2] !== k || kinds[q - 2] !== k || kinds[q + F * 2] !== k) v = 6; }
      else if (k === G.cliff || k === G.wall) {
        const edge = kinds[q - 1] !== k || kinds[q + 1] !== k || kinds[q - F] !== k || kinds[q + F] !== k, tx = Math.floor(wx / TL), ty = Math.floor(wy / TL), face = this.at(tx, ty + 1) !== k, fy = wy - ty * TL;
        if (edge) { px[y * S + x] = ink; continue; }
        if (face && fy >= 4) { if (k === G.cliff && fy > 4) { const f = fbm(57, 16)[((wy >> 2) & 127) * 128 + (wx * 3 & 127)]; px[y * S + x] = L[k * 8 + (fy > 20 ? 0 : Math.max(0, Math.min(4, f * 4.6 - fy * .05 | 0)))]; continue; } const row = fy >> 3, bx = (wx + (row & 1) * 8) & 15; if (fy === 4) { px[y * S + x] = ink; continue; } v = (fy & 7) === 7 || bx === 0 ? 0 : (fy & 7) === 0 || bx === 1 ? 4 : 2 + (tex[k][u] > 3 ? 1 : 0); }
        else v = this.dark ? Math.min(2, v >> 1) : 3 + (v >> 1);
      } else { const a = kinds[q - F], b = kinds[q - F * 3]; if (a === G.cliff || a === G.wall || b === G.cliff || b === G.wall) v = 0; else if (kinds[q - F * 6] === G.wall || kinds[q - F * 6] === G.cliff) v = Math.max(0, v - 2); else if (k !== kinds[q + F] && kinds[q + F] !== G.water && !HARD.includes(k) && !HARD.includes(kinds[q + F])) v = 0; }
      px[y * S + x] = L[k * 8 + Math.min(7, v)];
    }
    g.putImageData(im, 0, 0); return c;
  }
}

function makeWorld() {
  const m = new Land('world', N128, N128), r = dice(2612), f = fbm(5, 32), n = (x, y) => f[(y & 127) * 128 + (x & 127)], R = REGIONS;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const j = (n(x, y) - .5) * 9; let k = G.grass, g = 0;
    if (y < 33) { k = G.snow; g = 3; } else if (x < 43 + j && y < 94 + j) { k = G.leaves; g = 1; }
    if (x > 88 + j && y > 42) { k = G.candy; g = 4; } if (x > 86 && y <= 42) { k = G.moor; g = 5; }
    if (y > 95 + j && x < 90 + j) { k = G.sand; g = 2; } if (y > 114 + j * .7) k = G.water;
    if (x < 2 || y < 2 || x > 125) k = G.cliff; m.set(x, y, k); m.reg[y * 128 + x] = g;
  }
  const blob = (cx, cy, a, b, k) => { for (let y = cy - b - 2 | 0; y <= cy + b + 2; y++) for (let x = cx - a - 2 | 0; x <= cx + a + 2; x++) if (((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1 + (n(x * 3, y * 3) - .5) * .5) m.set(x, y, k); };
  const road = [], walk = (pts, k, wd) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) * 2 | 0; for (let s = 0; s <= l; s++) { const x = ax + (bx - ax) * s / l + Math.sin(s * .16) * .8, y = ay + (by - ay) * s / l + Math.cos(s * .13) * .8; for (let v = 0; v < wd; v++) for (let u = 0; u < wd; u++) { const X = Math.round(x + u - (wd - 1) / 2), Y = Math.round(y + v - (wd - 1) / 2), old = m.at(X, Y); if (k === G.path) road[Y * 128 + X] = 1; m.set(X, Y, k === G.path && old === G.water ? G.wood : k); } } } };
  // ridges, with gaps to walk through
  for (let x = 2; x < 126; x++) { const y = 33 + Math.round(Math.sin(x / 7) * 1.4); if (x < 87 && Math.abs(x - 58) > 3 && Math.abs(x - 20) > 2) { m.set(x, y, G.cliff); m.set(x, y + 1, G.cliff); } if (x > 85 && x !== 106 && x !== 107) { m.set(x, 42, G.cliff); m.set(x, 43, G.cliff); } }
  for (let y = 2; y < 44; y++) { m.set(86, y, G.cliff); m.set(87, y, G.cliff); }
  // hills
  for (const [x, y, a, b] of [[8, 44, 5, 3], [36, 80, 4, 2], [70, 40, 6, 2], [30, 20, 6, 3], [70, 16, 5, 3], [96, 84, 4, 3], [118, 60, 4, 6], [96, 26, 3, 4], [120, 26, 3, 5], [48, 84, 4, 2], [12, 8, 6, 3], [110, 92, 5, 2]]) blob(x, y, a, b, G.cliff);
  // water
  blob(74, 66, 9, 7, G.water); blob(74, 66, 3, 2, G.grass); walk([[75, 72], [78, 84], [72, 96], [76, 114]], G.water, 3); blob(110, 74, 5, 4, G.water); blob(16, 80, 5, 3, G.water); blob(60, 20, 5, 3, G.ice); blob(28, 121, 4, 3, G.sand); blob(100, 118, 5, 3, G.sand); m.reg[118 * 128 + 100] = 2;
  // roads
  for (const p of [[[56, 58], [44, 56], [30, 62], [15, 58]], [[56, 58], [58, 46], [58, 34], [54, 24], [42, 14]], [[56, 58], [54, 74], [48, 92], [30, 103]], [[56, 58], [66, 52], [82, 54], [98, 62], [106, 52], [106, 40], [104, 28], [110, 19]], [[54, 74], [70, 88], [92, 90], [98, 62]], [[20, 40], [20, 30], [30, 27], [42, 14]], [[30, 62], [20, 40]]]) walk(p, G.path, 2);
  blob(56, 58, 9, 7, G.plaza);
  for (let y = 40; y < 45; y++) for (const x of [106, 107]) m.set(x, y, G.path);
  // buildings and people
  const big = (kind, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { m.dropDeco(x + i, y - j); m.solid[(y - j) * 128 + x + i]++; } m.deco[y * 128 + x] = { kind, x: (x + w / 2) * TL, y: (y + 1) * TL - 1, tx: x, ty: y, big: 1 }; };
  const clear = (cx, cy, q) => { for (let y = cy - q; y <= cy + q; y++) for (let x = cx - q; x <= cx + q; x++) if ([G.water, G.cliff].includes(m.at(x, y))) m.set(x, y, [G.grass, G.leaves, G.sand, G.snow, G.candy, G.moor][m.reg[y * 128 + x]]); };
  const doors = [['den', 14, 55, 'den', 'f'], ['cave', 28, 101, 'den', 's'], ['ice', 40, 11, 'den', 'n'], ['castle', 108, 16, 'castle', 'c']];
  for (const [to, x, y, kind, s] of doors) { clear(x + 1, y + 1, 4); const w = kind === 'castle' ? 6 : 4; big(kind, x, y, w, 3); m.objs.push({ k: 'warp', to, x: x + (w - 1) / 2, y, w: 1.4 }); m.objs.push({ k: 'sign', x: x + w, y: y + 2, s }); }
  for (const [x, y] of [[47, 54], [51, 51], [60, 51], [63, 56], [47, 62]]) { clear(x + 1, y, 3); big('house', x, y, 4, 2); }
  big('fountain', 55, 57, 3, 1); m.objs.push({ k: 'sign', x: 59, y: 63, s: 'v' });
  for (const [x, y] of [[52, 55], [60, 55], [52, 62], [61, 62], [57, 48], [44, 57], [55, 70], [66, 53]]) if (!m.solid[y * 128 + x]) m.addDeco(x, y, 'lamp');
  for (const [who, x, y] of [['bunny', 56, 60], ['frog', 62, 58], ['sheep', 50, 56], ['duck', 50, 64], ['turtle', 60, 59]]) m.objs.push({ k: 'npc', who, x, y });
  for (const [i, x, y] of [[0, 36, 46], [1, 66, 78], [2, 82, 46]]) { clear(x, y, 1); m.objs.push({ k: 'duckling', i, x, y }); }
  m.objs.push({ k: 'castlegate', x: 106, y: 42 }, { k: 'castlegate', x: 107, y: 42 });
  const chest = (id, x, y, gift) => { m.dropDeco(x, y); m.objs.push({ k: 'chest', id, x, y, gift }); };
  chest('w1', 74, 66, 'cookie'); chest('w2', 28, 121, 'c60'); chest('w3', 100, 118, 'cookie'); chest('w4', 6, 20, 'c50'); chest('w5', 122, 100, 'c40'); chest('w6', 10, 90, 'c30'); chest('w7', 80, 8, 'cookie'); chest('w8', 120, 48, 'c40'); chest('w9', 122, 6, 'c60'); chest('w10', 70, 30, 'c30');
  for (const [x, y] of [[74, 66], [28, 121], [100, 118], [6, 20], [122, 100], [10, 90], [80, 8], [120, 48], [122, 6], [70, 30]]) if (m.at(x, y) === G.cliff || (m.at(x, y) === G.water)) clear(x, y, 1);
  for (let y = 7; y < 10; y++) for (let x = 79; x < 82; x++) if (x !== 80 || y !== 8) { if (y === 9 && x === 80) m.objs.push({ k: 'ice', id: 'wi', x, y }); else m.set(x, y, G.cliff); }
  // trees, bushes and flowers
  const busy = new Set(m.objs.flatMap(o => { const a = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) a.push((o.y + j) * 128 + Math.round(o.x) + i); return a; }));
  const FL = [['oak', 'oak', 'tree', 'tree'], ['autumn', 'autumn', 'pine', 'autumn'], ['palm', 'palm', 'rock', 'palm'], ['pine', 'pine', 'pine', 'rock'], ['lolly', 'lolly', 'cupcake', 'lolly'], ['crystal', 'rock', 'crystal', 'rock']], dens = [.16, .4, .1, .22, .16, .14], cut = ['shrub', 'berrybush', 'shrub', 'shrub', 'shrub', 'shrub'];
  for (let y = 2; y < 126; y++) for (let x = 2; x < 126; x++) {
    const q = y * 128 + x, k = m.t[q], g = m.reg[q], v = n(x * 2 + 40, y * 2), z = r(), z2 = r(); if (![0, 2, 3, 5, 6, 7].includes(k) || busy.has(q) || m.solid[q] || m.solid[q - 128] || m.solid[q + 128] || road[q] || Math.hypot(x - 56, y - 60) < 9) continue;
    const near = road[q + 1] || road[q - 1] || road[q + 128] || road[q - 128];
    if (!near && z < dens[g] * (v > .5 ? 1.7 : .35)) m.addDeco(x, y, FL[g][z2 * 4 | 0], 1, (r() - .5) * 8, (r() - .5) * 5);
    else if (z > .965) m.addDeco(x, y, cut[g] === 'berrybush' && z2 < .55 ? 'shrub' : cut[g], 1);
    else if (z > .9 && k < 6 && k !== 5 && k !== 3) m.addDeco(x, y, z2 < .5 ? 'tulip' : 'daisy', 0, (r() - .5) * 12, (r() - .5) * 12); else if (z > .935 && g === 5) m.addDeco(x, y, 'mushroom', 0);
  }
  // where can the cat walk? Grumps and berries only go there.
  const seen = new Uint8Array(128 * 128), st = [63 * 128 + 56]; seen[st[0]] = 1; while (st.length) { const q = st.pop(); for (const d of [1, -1, 128, -128]) { const p = q + d; if (!seen[p] && !m.blocked(p & 127, p >> 7)) { seen[p] = 1; st.push(p); } } } m.reach = seen;
  const kinds = [['hog', 'slime'], ['shroom', 'owl'], ['crab', 'puffer'], ['penguin', 'yetling'], ['sweet', 'cupcake'], ['cloud', 'ghost']], want = [12, 14, 11, 14, 14, 11], got = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 9000; i++) { const x = 3 + r() * 122 | 0, y = 3 + r() * 122 | 0, q = y * 128 + x, g = m.reg[q]; if (got[g] >= want[g] || !seen[q] || Math.hypot(x - 56, y - 60) < 13 || m.spawns.some(s => Math.hypot(s.x - x, s.y - y) < 6) || m.t[q] === G.plaza || m.t[q] === G.wood) continue; m.spawns.push({ id: `w${g}-${got[g]}`, kind: kinds[g][got[g] & 1], x, y }); got[g]++; }
  return m;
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
function makeDungeon(name) {
  const d = ROOMS[name], gw = 3, gh = d.grid.length, m = new Land(name, gw * 11, gh * 11), ids = Object.keys(d.gifts); m.t.fill(G.wall); m.boss = d.boss; m.rooms = {}; let nC = 0, nE = 0;
  // chests are numbered from the bottom of the map up, left to right
  for (let ry = gh - 1; ry >= 0; ry--) for (let rx = 0; rx < gw; rx++) { const rm = d.grid[ry][rx]; if (!rm) continue; const room = ry * gw + rx; m.rooms[room] = { rx, ry, need: 0 };
    rm.forEach((row, y) => [...row].forEach((ch, x) => { const X = rx * 11 + x, Y = ry * 11 + y; m.set(X, Y, ch === '#' ? G.wall : ch === '~' || (ch === 'b' && rm[y][x - 1] === '~') || (ch === 'a' && rm[y][x - 1] === '~' && rm[y][x + 1] === '~') ? G.water : name === 'ice' ? G.ice : G.floor);
      const o = { x: X, y: Y, room, id: `${name}:${X},${Y}` };
      if (ch === 'o' ) m.set(X, Y, G.floor);
      if (ch === '*') { m.addDeco(X, Y, 'torch'); m.deco[Y * m.w + X].lit = 1; }
      if (ch === 'P') m.addDeco(X, Y, 'pot');
      if (ch === 'D') m.objs.push({ ...o, k: 'door' }); if (ch === 'S') m.objs.push({ ...o, k: 'gate', by: 'fight' }); if (ch === 'G') m.objs.push({ ...o, k: 'gate', by: 'orb' });
      if (ch === 'I') m.objs.push({ ...o, k: 'ice' }); if (ch === 'o') m.objs.push({ ...o, k: 'orb' }); if (ch === 'B') m.objs.push({ ...o, k: 'block' }); if (ch === 'p') m.objs.push({ ...o, k: 'plate' }); if (ch === 't') m.objs.push({ ...o, k: 'torch' });
      if (ch === 'C') { const id = ids[nC++]; m.objs.push({ ...o, k: 'chest', id, gift: d.gifts[id] }); }
      if (ch === 'E') { m.start = { x: X, y: Y - 1 }; m.objs.push({ k: 'warp', to: 'world', x: X, y: Y, w: 1, room }); }
      if (ch === 'K') m.objs.push({ ...o, k: 'boss', kind: d.boss });
      if ('abc'.includes(ch)) { m.spawns.push({ id: `${name}${nE++}`, kind: m.at(X, Y) === G.water ? 'puffer' : d.kinds['abc'.indexOf(ch)], x: X, y: Y, room }); }
    })); }
  return m;
}
