// ---------- rooms for houses and small caves, drawn with the same letters, and a few more ----------
// H shelf  T table  O oven  Z bed  U cushion  W window  h heavy stone  w watching owl  Q timer  v nothing at all  0 1 coloured posts
const SMALL = {
  home: ['###W###W###', '#H.......H#', '#..Z....P.#', '#.........#', '#....U....#', '#.........#', '#..T......#', '#.........#', '#P.......P#', '#*.......*#', '#####E#####'],
  hall: ['###W###W###', '#H..HHH..H#', '#.........#', '#..T...T..#', '#.........#', '#.........#', '#..T...T..#', '#.........#', '#.........#', '#*.......*#', '#####E#####'],
  shop: ['##W#####W##', '#HHH...HHH#', '#.........#', '#..T.T.T..#', '#.........#', '#PP.....PP#', '#P.......P#', '#.........#', '#.........#', '#*.......*#', '#####E#####'],
  bakery: ['###W###W###', '#OO.HHH.OO#', '#.........#', '#.........#', '#..T.T.T..#', '#.........#', '#.........#', '#..T...T..#', '#.........#', '#*.......*#', '#####E#####'],
  treg: ['###W###W###', '#HHHHHHHHH#', '#..Z......#', '#.........#', '#......U..#', '#..T......#', '#.........#', '#HH.....HH#', '#.........#', '#*.......*#', '#####E#####'],
  kvakk: ['###W###W###', '#H..ZZZ..H#', '#.........#', '#.........#', '#.....T...#', '#.........#', '#.P.......#', '#.........#', '#........P#', '#*.......*#', '#####E#####'],
  g1: ['###########', '#*...C...*#', '#.........#', '#..a...a..#', '#.#.....#.#', '#.#..b..#.#', '#.#.....#.#', '#.........#', '#P.......P#', '#PP.....PP#', '#####E#####'],
  g2: ['###########', '#*..PCP..*#', '#.........#', '#~~~~.~~~~#', '#~~~~.~~~~#', '#.........#', '#..b...b..#', '#.........#', '#P.......P#', '#*.......*#', '#####E#####'],
  g3: ['###########', '#*...C...*#', '#.........#', '#.#######.#', '#....b....#', '#.........#', '#.#######.#', '#.........#', '#.a.....a.#', '#*.......*#', '#####E#####'],
  g4: ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '#.B.....p.#', '#.........#', '#.a.....a.#', '#.........#', '#*.......*#', '#####E#####'],
  g5: ['###########', '#*.P.C.P.*#', '#.........#', '#..a.b.a..#', '#.........#', '#..#...#..#', '#.........#', '#..#...#..#', '#.........#', '#*.......*#', '#####E#####'],
  g6: ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '#..t...t..#', '#.........#', '#..t.b.t..#', '#.........#', '#*.......*#', '#####E#####'],
  g7: ['###########', '#*...C...*#', '#~~.....~~#', '#~~~...~~~#', '#~~.....~~#', '#...b.a...#', '#~~.....~~#', '#~~~...~~~#', '#~~.....~~#', '#*.......*#', '#####E#####'],
  g8: ['###########', '#*...C...*#', '#.a.....a.#', '#..#####..#', '#..#PPP#..#', '#..#P.P#..#', '#..##.##..#', '#.........#', '#.b.....b.#', '#*.......*#', '#####E#####'],
  g9: ['###########', '#*...C...*#', '#.........#', '#####G#####', '#.........#', '#~~~~~~~~~#', '#~~~~o~~~~#', '#~~~~~~~~~#', '#..a...b..#', '#*.......*#', '#####E#####'],
  g10: ['###########', '#*...C...*#', '#.........#', '#.#.....#.#', '#.........#', '#.#..a..#.#', '#.........#', '#.#.....#.#', '#.........#', '#*.......*#', '#####E#####'],
  g11: ['###########', '#*...C...*#', '#...PPP...#', '#.........#', '#.a.....a.#', '#..##.##..#', '#..#...#..#', '#....b....#', '#.........#', '#*.......*#', '#####E#####'],
  g12: ['###########', '#*..PCP..*#', '#.........#', '#~~~~~~~~.#', '#.........#', '#.~~~~~~~~#', '#.........#', '#~~~~~~~~.#', '#..b...a..#', '#*.......*#', '#####E#####'],
  g13: ['###########', '#*...C...*#', '#.........#', '#..P.P.P..#', '#.........#', '#..P.a.P..#', '#.........#', '#..P.P.P..#', '#.........#', '#*.......*#', '#####E#####'],
  g14: ['###########', '#*...C...*#', '#..a...a..#', '#.........#', '#.b.....b.#', '#....a....#', '#.........#', '#P.P...P.P#', '#.........#', '#*.......*#', '#####E#####']
};
const HOLE = { g1: ['c50', 'shroom', 'hog'], g2: ['crumb', 'shroom', 'owl'], g3: ['crumb', 'penguin', 'yetling'], g4: ['crumb', 'slime', 'sweet'], g5: ['c100', 'sweet', 'cupcake'], g6: ['c80', 'cactus', 'beetle'], g7: ['jar', 'newt', 'midge'], g8: ['c90', 'beetle', 'cactus'], g9: ['c120', 'bat', 'goat'], g10: ['socks', 'hog', 'slime'], g11: ['crumb', 'owl', 'ghost'], g12: ['c100', 'cloud', 'ghost'], g13: ['s3', 'slime', 'hog'], g14: ['c150', 'crab', 'newt'] };

// ---------- the dream dungeons grow from a plan: areas behind each other, each with what you need for the next ----------
// pre: puzzles you can meet from the start, post: puzzles for the tool that is hidden here
const PLAN = {
  toy: { seed: 3, item: 'box', boss: 'jack', kinds: ['sock', 'teddy', 'clock'], pre: ['orb', 'torch', 'block'], post: ['watch', 'orb', 'block'], key: 'watch' },
  oven: { seed: 5, item: 'mitts', boss: 'dough', kinds: ['sweet', 'cupcake', 'sock'], pre: ['torch', 'block', 'orb'], post: ['heavy', 'torch', 'block'], key: 'heavy' },
  mire: { seed: 8, item: 'bell', boss: 'gloop', kinds: ['newt', 'midge', 'moth'], pre: ['ring', 'heavy', 'orb'], post: ['post', 'ring', 'orb'], key: 'post' },
  sand: { seed: 12, item: 'hourglass', boss: 'sphinx', kinds: ['cactus', 'beetle', 'clock'], pre: ['heavy', 'torch', 'block'], post: ['timer', 'heavy', 'torch'], key: 'timer' },
  nest: { seed: 15, item: 'umbrella', boss: 'dragon', kinds: ['bat', 'cloud', 'moth'], pre: ['post', 'orb', 'block'], post: ['void', 'post', 'orb'], key: 'void' },
  wreck: { seed: 21, item: 'pyjamas', boss: 'whale', kinds: ['crab', 'puffer', 'newt'], pre: ['ring', 'void', 'orb'], post: ['ring', 'post', 'void'], key: 'void' },
  mine: { seed: 27, item: 'collar', boss: 'golem', kinds: ['goat', 'bat', 'beetle'], pre: ['crack', 'block', 'orb'], post: ['crack', 'torch', 'orb'], key: 'crack' },
  moon: { seed: 33, item: 's5', boss: 'nova', kinds: ['moth', 'teddy', 'ghost'], pre: ['post', 'timer', 'void', 'watch', 'crack'], post: ['heavy', 'void', 'timer', 'post', 'torch', 'watch'], key: 'timer', sizes: [3, 4, 4, 4] }
};
// what fills the 9 x 9 floor of a room; the outer edge stays free so every door can be reached
const FILL = [
  ['.........', '.P.....P.', '.........', '...#.#...', '.........', '...#.#...', '.........', '.P.....P.', '.........'],
  ['.........', '.##...##.', '.#.....#.', '.........', '....P....', '.........', '.#.....#.', '.##...##.', '.........'],
  ['.........', '..#...#..', '.........', '.#.....#.', '.........', '.#.....#.', '.........', '..#...#..', '.........'],
  ['.........', '.P.###.P.', '.........', '.#.....#.', '.#.....#.', '.#.....#.', '.........', '.P.###.P.', '.........'],
  ['.........', '.~~...~~.', '.~~...~~.', '.........', '.........', '.........', '.~~...~~.', '.~~...~~.', '.........'],
  ['.........', '..PPP....', '.........', '....##...', '...##....', '.........', '.........', '....PPP..', '.........'],
  ['.........', '.vv...vv.', '.v.....v.', '.........', '....#....', '.........', '.v.....v.', '.vv...vv.', '.........'],
  ['.........', '...~~~...', '..~~~~~..', '.~~...~~.', '.........', '.~~...~~.', '..~~~~~..', '...~~~...', '.........'],
  ['.........', '.#.#.#.#.', '.........', '.#.P.P.#.', '.........', '.#.P.P.#.', '.........', '.#.#.#.#.', '.........'],
  ['.........', '.####.##.', '.........', '.##.####.', '.........', '.####.##.', '.........', '.##.####.', '.........'],
  ['P.......P', '.........', '..##.##..', '..#...#..', '.........', '..#...#..', '..##.##..', '.........', 'P.......P'],
  ['.........', '.vvv.vvv.', '.v.....v.', '.v.....v.', '.........', '.v.....v.', '.v.....v.', '.vvv.vvv.', '.........']
];
const PUZ = {
  orb: [['.........', '.........', '...~~~...', '..~~~~~..', '..~~o~~..', '..~~~~~..', '...~~~...', '.........', '.........'], ['.........', '.vvv.vvv.', '.vov.vov.', '.vvv.vvv.', '.........', '....P....', '.P.....P.', '.........', '.........']],
  torch: [['.........', '.t.....t.', '.........', '....#....', '...#.#...', '....#....', '.........', '.t.....t.', '.........'], ['.........', '..t...t..', '.#.....#.', '.........', '....t....', '.........', '.#.....#.', '.P.....P.', '.........']],
  block: [['.........', '.........', '..B...p..', '.........', '.........', '.#.....#.', '.........', '.P.....P.', '.........'], ['.........', '.#.......', '.......B.', '.#.......', '.........', '.#.......', '.......p.', '.#.....#.', '.........'], ['.........', '.P.....P.', '.........', '.........', '....#....', '.........', '..p...B..', '.........', '.........']],
  timer: [['.........', '.##...##.', '.#.....#.', '.........', '....Q....', '.........', '.#.....#.', '.##...##.', '.........'], ['.........', '.vv...vv.', '.vv...vv.', '.........', '....Q....', '.........', '.vv...vv.', '.vv...vv.', '.........']],
  watch: [['.........', '.w.....w.', '.........', '....#....', '...###...', '....#....', '.........', '.w.....w.', '.........'], ['.........', '.w.....w.', '...#.#...', '..#...#..', '.........', '..#...#..', '...#.#...', '.w.....w.', '.........']]
};
const SIDE = { N: [0, -1, 5, 0], S: [0, 1, 5, 10], W: [-1, 0, 0, 5], E: [1, 0, 10, 5] }, BACK = { N: 'S', S: 'N', W: 'E', E: 'W' };
const GRID = {};
function planRooms(name) {   // grows areas until the big door ends up at the top with a room in front of it
  return GRID[name] ||= (() => {
    const p = PLAN[name], gw = 4, gh = 5, sizes = p.sizes || [3, 3, 3, 3];
    for (let tryN = 0; tryN < 4000; tryN++) {
      const r = dice(p.seed * 1000 + tryN), used = {}, list = [], at = (x, y) => used[y * gw + x], pick = a => a[r() * a.length | 0], add = (x, y, z, from, side, type) => { const o = { x, y, z, from, side, type, kids: 0, id: y * gw + x }; used[o.id] = o; list.push(o); if (from) from.kids++; return o; };
      const free = o => Object.keys(SIDE).filter(s => { const x = o.x + SIDE[s][0], y = o.y + SIDE[s][1]; return x >= 0 && x < gw && y >= 1 && y < gh && !at(x, y) && !(o === list[0] && s === 'S'); }); let ok = true;
      add(1 + (r() * 2 | 0), gh - 1, 0);
      for (let z = 0; z < sizes.length && ok; z++) for (let i = z ? 0 : 1; i < sizes[z]; i++) {
        const from = list.filter(o => (i === 0 ? o.z === z - 1 : o.z === z) && free(o).length && o.kids < 3); if (!from.length) { ok = false; break; } const f = pick(from), s = pick(free(f)); let type = 'open';
        if (i === 0) type = z === 2 ? p.key : 'door'; else { const bag = z < 2 ? p.pre : p.post; type = r() < .28 ? 'fight' : r() < .8 ? pick(bag) : 'open'; }
        add(f.x + SIDE[s][0], f.y + SIDE[s][1], z, f, s, type);
      }
      if (!ok) continue; const front = list.filter(o => o.z === sizes.length - 1 && o.y === 1); if (!front.length) continue; const f = pick(front);
      const boss = { x: f.x, y: 0, z: 9, from: f, side: 'N', type: 'big', kids: 0, id: f.x }; f.kids++; used[boss.id] = boss; list.push(boss);
      // one puzzle for each room, and what they hide
      const puz = {}; for (const o of list) if (o.from && ['orb', 'torch', 'block', 'timer'].includes(o.type)) { if (puz[o.from.id]) o.type = 'fight'; else puz[o.from.id] = o.type; }
      const strips = {}; for (const o of list) if (['void', 'ring'].includes(o.type)) { if (strips[o.from.id] || puz[o.from.id] || (o.from.type === 'watch')) o.type = o.type === p.key && o.z === 2 ? 'x' : 'fight'; else strips[o.from.id] = [o.side, o.type]; }
      if (list.some(o => o.type === 'x') || list.some(o => o.type === 'watch' && (puz[o.id] || strips[o.id])) || !list.some(o => o.z === 2 && o.type === p.key)) continue;
      const leaf = z => list.filter(o => o.z === z && !o.kids && o !== list[0]), last = z => leaf(z)[0] || list.filter(o => o.z === z).pop(), holds = {}; ok = true;
      ['key', p.item, 'key', 'bigkey'].forEach((g, z) => { const o = last(z); if (!o || o === list[0] || puz[o.id] || strips[o.id]) ok = false; else holds[o.id] = g; }); if (!ok) continue; let extra = 0; for (const o of list) if (!o.kids && !holds[o.id] && o !== boss && !puz[o.id]) holds[o.id] = ['c40', 's2', 'c60', 'c50'][extra++ % 4];
      const doors = {}; for (const o of list) if (o.from) { (doors[o.from.id] ||= []).push(o.side); (doors[o.id] ||= []).push(BACK[o.side]); }
      return { gw, gh, list, boss, puz, strips, holds, doors, tryN };
    }
    throw new Error('no plan for ' + name);
  })();
}
function makePlanned(name) {
  const p = PLAN[name], g = planRooms(name), m = new Land(name, g.gw * 11, g.gh * 11), r = dice(p.seed + 77); m.t.fill(G.wall); m.gw = g.gw; m.boss = p.boss; m.rooms = {}; let nE = 0, nF = r() * 12 | 0; const inner = name === 'wreck' ? G.wood : name === 'nest' ? G.cloud : G.floor, rows = {};
  g.list.forEach((o, idx) => {
    const X0 = o.x * 11, Y0 = o.y * 11, first = idx === 0, isBoss = o === g.boss, puz = g.puz[o.id], strip = g.strips[o.id]; let fill = isBoss ? ['*.......*', '.........', '.........', '....K....', '.........', '.........', '.........', '.........', '*.......*'] : o.type === 'watch' ? PUZ.watch[r() * PUZ.watch.length | 0] : puz ? PUZ[puz][r() * PUZ[puz].length | 0] : first ? FILL[0] : strip ? FILL[[0, 2, 5][r() * 3 | 0]] : FILL[nF++ % FILL.length];
    fill = fill.map(q => [...q]); if (r() < .5 && !isBoss && !puz) fill.forEach(q => q.reverse()); if (['toy', 'oven', 'sand', 'mine'].includes(name)) fill = fill.map(q => q.map(c => c === '~' ? 'v' : c)); if (['mire', 'wreck'].includes(name)) fill = fill.map(q => q.map(c => c === 'v' ? '~' : c));
    m.rooms[o.id] = { rx: o.x, ry: o.y, watch: o.type === 'watch', zone: o.z };
    if (strip) { const c = strip[1] === 'ring' ? '~' : 'v'; for (let i = 0; i < 9; i++) for (let d = 0; d < 2; d++) { const [x, y] = { N: [i, d], S: [i, 8 - d], W: [d, i], E: [8 - d, i] }[strip[0]]; fill[y][x] = c; } }
    if (g.holds[o.id]) { for (let y = 3; y < 6; y++) for (let x = 3; x < 6; x++) fill[y][x] = '.'; fill[4][4] = 'C'; }
    if (!isBoss) for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) if (fill[y][x] === '.' && r() < .6) fill[y][x] = '*';
    if (!isBoss && !first && o.type !== 'watch') { const want = o.kids && r() < .25 && !g.list.some(q => q.from === o && q.type === 'fight') ? 0 : 1 + (r() * (o.z > 1 ? 3 : 2) | 0) + (g.list.some(q => q.from === o && q.type === 'fight') ? 1 : 0); let n = 0; for (let k = 0; k < 80 && n < want; k++) { const x = 1 + r() * 7 | 0, y = 1 + r() * 7 | 0, c = fill[y][x]; if (c === '.' && Math.abs(x - 4) + Math.abs(y - 4) > 1 || (c === '~' && name === 'wreck')) { fill[y][x] = c === '~' ? 'f' : 'abc'[(n + (r() * 3 | 0)) % 3]; n++; } } }
    const put = (ch, X, Y) => {
      const q = { x: X, y: Y, room: o.id, id: `${name}:${X},${Y}` }; m.set(X, Y, ch === '~' || ch === 'f' ? G.water : ch === 'v' ? G.void : ch === '#' ? G.wall : inner);
      if (ch === 'o' || ch === 'Q') m.set(X, Y, inner); if (ch === '*') { m.addDeco(X, Y, 'torch'); m.deco[Y * m.w + X].lit = 1; } if (ch === 'P') m.addDeco(X, Y, 'pot');
      const K = { o: 'orb', B: 'block', p: 'plate', t: 'torch', Q: 'timer', w: 'watch' }[ch]; if (K) m.objs.push({ ...q, k: K }); if (ch === 'C') m.objs.push({ ...q, k: 'chest', gift: g.holds[o.id] }); if (ch === 'K') m.objs.push({ ...q, k: 'boss', kind: p.boss });
      if ('abcf'.includes(ch)) m.spawns.push({ id: `${name}/${nE++}`, kind: ch === 'f' ? 'puffer' : p.kinds['abc'.indexOf(ch)] === 'puffer' ? 'crab' : p.kinds['abc'.indexOf(ch)], x: X, y: Y, room: o.id });
    };
    fill.forEach((q, y) => q.forEach((c, x) => put(c, X0 + 1 + x, Y0 + 1 + y)));
    for (const s of g.doors[o.id] || []) m.set(X0 + SIDE[s][2], Y0 + SIDE[s][3], inner);
    for (const x of [2, 8]) if (!isBoss || name !== 'mine') if (r() < .6) { m.deco[Y0 * m.w + X0 + x] = { kind: 'window', x: (X0 + x + .5) * TL, y: (Y0 + 1) * TL - 2, tx: X0 + x, ty: Y0, solid: 0, win: 1, big: 0 }; }
    if (first) { m.set(X0 + 5, Y0 + 10, inner); m.start = { x: X0 + 5, y: Y0 + 9 }; m.objs.push({ k: 'warp', to: 'out', x: X0 + 5, y: Y0 + 10, w: 1, room: o.id }); }
  });
  for (const o of g.list) if (o.from) {   // what stands in the doorway
    const [, , dx, dy] = SIDE[o.side], X = o.from.x * 11 + dx, Y = o.from.y * 11 + dy, q = { x: X, y: Y, room: o.from.id, id: `${name}:${X},${Y}` };
    if (o.type === 'door') m.objs.push({ ...q, k: 'door' }); else if (o.type === 'big') m.objs.push({ ...q, k: 'bigdoor' }); else if (o.type === 'fight') m.objs.push({ ...q, k: 'gate', by: 'fight' }); else if (['orb', 'torch', 'block'].includes(o.type)) m.objs.push({ ...q, k: 'gate', by: 'orb' }); else if (o.type === 'timer') m.objs.push({ ...q, k: 'gate', by: 'timer' }); else if (o.type === 'heavy' || o.type === 'crack') m.objs.push({ ...q, k: o.type }); else if (o.type === 'post') m.objs.push({ ...q, k: 'post', c: o.id & 1 });
  }
  return m;
}
function makeSmall(name) {
  const grid = SMALL[name], m = new Land(name, 11, 11), H = HOLE[name], cosy = name in HOUSES; m.gw = 1; m.rooms = { 0: { rx: 0, ry: 0 } }; m.small = 1; let n = 0;
  grid.forEach((row, y) => [...row].forEach((ch, x) => {
    m.set(x, y, '#W'.includes(ch) ? G.wall : ch === '~' ? G.water : cosy ? G.wood : G.floor); const o = { x, y, room: 0, id: `${name}:${x},${y}` };
    if (ch === '*') { m.addDeco(x, y, 'torch'); m.deco[y * 11 + x].lit = 1; } const F = { P: 'pot', H: 'shelf', T: 'table', O: 'oven', Z: 'bed' }[ch]; if (F) m.addDeco(x, y, F); if (ch === 'W') m.deco[y * 11 + x] = { kind: 'window', x: (x + .5) * TL, y: (y + 1) * TL - 2, tx: x, ty: y, solid: 0, win: 1 };
    const K = { o: 'orb', B: 'block', p: 'plate', t: 'torch', U: 'cushion' }[ch]; if (K) m.objs.push({ ...o, k: K }); if (ch === 'G') m.objs.push({ ...o, k: 'gate', by: 'orb' }); if (ch === 'C') m.objs.push({ ...o, k: 'chest', gift: H[0] });
    if (ch === 'E') { m.start = { x, y: y - 1 }; m.objs.push({ k: 'warp', to: 'out', x, y, w: 1, room: 0 }); } if ('abc'.includes(ch)) m.spawns.push({ id: `${name}/${n++}`, kind: H['abc'.indexOf(ch) + 1] || H[1], x, y, room: 0 });
  })); return m;
}
function makeRooms(name) {   // the four first dungeons, drawn by hand
  const d = ROOMS[name], gw = 3, gh = d.grid.length, m = new Land(name, gw * 11, gh * 11), ids = Object.keys(d.gifts); m.t.fill(G.wall); m.gw = gw; m.boss = d.boss; m.rooms = {}; let nC = 0, nE = 0;
  // chests are numbered from the bottom of the map up, left to right
  for (let ry = gh - 1; ry >= 0; ry--) for (let rx = 0; rx < gw; rx++) { const rm = d.grid[ry][rx]; if (!rm) continue; const room = ry * gw + rx; m.rooms[room] = { rx, ry };
    rm.forEach((row, y) => [...row].forEach((ch, x) => { const X = rx * 11 + x, Y = ry * 11 + y; m.set(X, Y, ch === '#' ? G.wall : ch === '~' || (ch === 'b' && rm[y][x - 1] === '~') || (ch === 'a' && rm[y][x - 1] === '~' && rm[y][x + 1] === '~') ? G.water : name === 'ice' ? G.ice : G.floor);
      const o = { x: X, y: Y, room, id: `${name}:${X},${Y}` }; if (ch === 'o') m.set(X, Y, G.floor);
      if (ch === '*') { m.addDeco(X, Y, 'torch'); m.deco[Y * m.w + X].lit = 1; } if (ch === 'P') m.addDeco(X, Y, 'pot');
      if (y === 0 && ch === '#' && (x === 2 || x === 8) && (rx + ry + x) % 3) m.deco[Y * m.w + X] = { kind: 'window', x: (X + .5) * TL, y: (Y + 1) * TL - 2, tx: X, ty: Y, solid: 0, win: 1 };
      if (ch === 'D') m.objs.push({ ...o, k: 'door' }); if (ch === 'S') m.objs.push({ ...o, k: 'gate', by: 'fight' }); if (ch === 'G') m.objs.push({ ...o, k: 'gate', by: 'orb' });
      const K = { I: 'ice', o: 'orb', B: 'block', p: 'plate', t: 'torch' }[ch]; if (K) m.objs.push({ ...o, k: K });
      if (ch === 'C') { const id = ids[nC++]; m.objs.push({ ...o, k: 'chest', id, gift: d.gifts[id] }); }
      if (ch === 'E') { m.start = { x: X, y: Y - 1 }; m.objs.push({ k: 'warp', to: 'out', x: X, y: Y, w: 1, room }); } if (ch === 'K') m.objs.push({ ...o, k: 'boss', kind: d.boss });
      if ('abc'.includes(ch)) m.spawns.push({ id: `${name}/${nE++}`, kind: m.at(X, Y) === G.water ? 'puffer' : d.kinds['abc'.indexOf(ch)], x: X, y: Y, room });
    })); }
  return m;
}
const makeLand = name => name === 'world' ? makeWorld() : name === 'dream' ? makeWorld(true) : name in SMALL ? makeSmall(name) : name in PLAN ? makePlanned(name) : makeRooms(name);
const outOf = name => name in PLAN ? 'dream' : 'world', PLACES = ['world', 'den', 'cave', 'ice', 'castle', ...Object.keys(HOLE), 'dream', ...Object.keys(PLAN)];
