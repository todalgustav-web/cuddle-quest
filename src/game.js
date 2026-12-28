// ---------- the adventure itself ----------
const cv = $('c'), ctx = cv.getContext('2d'), SHORT = 256;
let W = 256, H = 480, land = null, mode = 'title', t = 0, shake = 0, flash = 0, stop = 0, room = -1, region = '', banner = 0, party = 0, bolt = 0;
const lands = {}, cam = { x: 0, y: 0 }, keysDown = {}, pad = { x: 0, y: 0, a: false, b: false };
let grumps = [], shots = [], items = [], trail = [];
const hero = { x: 0, y: 0, dir: 'down', flip: false, step: 0, walk: 0, inv: 0, swing: 0, hit: new Set(), hold: 0, cool: 0, kx: 0, ky: 0, face: 'open', faceT: 0, swim: false, push: 0, bob: 0 };
const has = k => save.items.includes(k), friend = id => save.friends.includes(id), opened = id => save.open.includes(id), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DIRV = { down: [0, 1], up: [0, -1], side: [-1, 0] }, facing = () => hero.dir === 'side' ? [hero.flip ? 1 : -1, 0] : DIRV[hero.dir];
const BOSSES = ['bear', 'octo', 'yeti'], FLOATS = ['puffer'], FLIES = ['owl', 'cloud', 'ghost'], HPS = { cloud: 3, ghost: 3, penguin: 3, yetling: 3, cupcake: 3 };
const moveKind = k => FLIES.includes(k) ? 2 : FLOATS.includes(k) ? 1 : 0;

function fit() {
  const r = $('stage').getBoundingClientRect(), k = Math.min(r.width, r.height) / SHORT || 1; W = cv.width = Math.round(r.width / k); H = cv.height = Math.round(r.height / k); ctx.imageSmoothingEnabled = false; document.documentElement.style.setProperty('--px', (r.height / H).toFixed(2) + 'px');
}
addEventListener('resize', fit);

// ---------- walking and bumping ----------
function bump(x, y, hw, hh, kind) { const x0 = Math.floor((x - hw) / TL), x1 = Math.floor((x + hw) / TL), y0 = Math.floor((y - hh) / TL), y1 = Math.floor((y + hh) / TL); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (land.blocked(i, j, kind)) return true; return false; }
function move(e, dx, dy, kind = 0, hw = 7, hh = 4) {
  if (bump(e.x, e.y, hw, hh, kind)) kind = 3;   // never stay stuck inside something
  let ok = true; const free = (x, y) => kind === 3 ? land.at(Math.floor(x / TL), Math.floor(y / TL)) !== G.wall && x > TL && y > TL && x < (land.w - 1) * TL && y < (land.h - 1) * TL : !bump(x, y, hw, hh, kind);
  if (dx) { if (free(e.x + dx, e.y)) e.x += dx; else { ok = false; if (e === hero && Math.abs(dy) < .4) for (const s of [-1, 1]) if (free(e.x + dx, e.y + s * 9)) { e.y += s * Math.abs(dx); break; } } }
  if (dy) { if (free(e.x, e.y + dy)) e.y += dy; else { ok = false; if (e === hero && Math.abs(dx) < .4) for (const s of [-1, 1]) if (free(e.x + s * 9, e.y + dy)) { e.x += s * Math.abs(dy); break; } } }
  return ok;
}
const setSolid = (o, on) => { if (!!o.solid === on) return; o.solid = on; const q = o.y * land.w + o.x; land.solid[q] += on ? 1 : -1; if (land.tall && ['door', 'ice', 'block', 'gate'].includes(o.k)) land.tall[q] = on && o.k !== 'gate' ? 1 : 0; };

// ---------- entering a place ----------
function enter(name, x, y) {
  if (name !== 'world') delete lands[name]; land = lands[name] ||= name === 'world' ? makeWorld() : makeDungeon(name); save.map = name; shots = []; items = []; grumps = []; parts.length = 0; room = -1; region = ''; bolt = 0;
  if (!land.ready) {
    land.ready = true; land.tall = new Uint8Array(land.w * land.h);
    for (const q in land.deco) { const d = land.deco[q]; if (['oak', 'tree', 'pine', 'autumn', 'palm', 'lolly', 'rock', 'crystal'].includes(d.kind)) land.tall[q] = 1; if (d.big) for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) if (land.solid[(d.ty - j) * land.w + d.tx + i]) land.tall[(d.ty - j) * land.w + d.tx + i] = 1; }
    for (const o of land.objs) {
      if (o.k === 'warp') continue; o.home = [o.x, o.y];
      if (o.k === 'castlegate') o.open = save.bosses.length > 2 && opened('castlegate'); if (o.k === 'door' || o.k === 'ice' || (o.k === 'gate' && o.by === 'orb')) o.open = opened(o.id); if (o.k === 'orb' || o.k === 'torch') { const g = land.objs.find(p => p.k === 'gate' && p.room === o.room && p.by === 'orb'); o.on = !!g && opened(g.id); }
      if (o.k === 'gate' && o.by === 'fight') o.open = true; if (o.k === 'duckling' && save.ducks.includes(o.i)) o.gone = true;
      if (['chest', 'npc', 'sign', 'orb', 'block', 'torch'].includes(o.k) || (['door', 'ice', 'gate', 'castlegate'].includes(o.k) && !o.open)) setSolid(o, true);
    }
  }
  save.team = save.team.filter(friend);
  for (const s of land.spawns) { if (save.team.includes(s.id)) continue; const f = friend(s.id); grumps.push({ ...s, x: (s.x + .5) * TL, y: (s.y + .7) * TL, hx: (s.x + .5) * TL, hy: (s.y + .7) * TL, hp: HPS[s.kind] || 2, max: HPS[s.kind] || 2, happy: f, t: Math.random() * 3, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0, flip: false }); }
  if (name === 'world') { const all = { bear: [49, 60], octo: [47, 66], yeti: [64, 62], king: [56, 54] }; for (const k of save.bosses) grumps.push({ id: k, kind: k, guest: 1, x: all[k][0] * TL, y: all[k][1] * TL, hx: all[k][0] * TL, hy: all[k][1] * TL, happy: true, t: 0, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0 }); }
  const s = x !== undefined ? { x, y } : name === 'world' ? { x: 56.5, y: 63 } : land.start; Object.assign(hero, { x: (s.x + (x !== undefined ? 0 : .5)) * TL, y: (s.y + (x !== undefined ? 0 : .6)) * TL, kx: 0, ky: 0, inv: 0, hold: 0, swing: 0, swim: false }); hero.door = 1;
  trail = save.team.map((id, i) => ({ id, kind: kindOf(id), x: hero.x, y: hero.y, cd: 2 + i, flip: false, z: 0 })); path.length = 0; aim(true); keep(); where();
}
const path = [];
const kindOf = id => { for (const n of ['world', 'den', 'cave', 'ice', 'castle']) { const m = /^w\d/.test(id) ? 'world' : id.replace(/\d+$/, ''); if (m !== n) continue; const l = lands[n] || (lands[n] = n === 'world' ? makeWorld() : makeDungeon(n)); const s = l.spawns.find(q => q.id === id); return s ? s.kind : 'slime'; } return 'slime'; };
let wipe = null;
function travel(name, x, y, then) { if (wipe) return; wipe = { t: 0, go: () => { enter(name, x, y); if (then) then(); } }; sfx.door(); }
function where() { const r = land.dark ? land.name : land.region(hero.x, hero.y), v = !land.dark && Math.hypot(hero.x / TL - 56, hero.y / TL - 59) < 12 ? 'village' : r; if (v !== region) { region = v; say(REG[v]); } songNext = party ? 'party' : land.dark ? 'den' : region; }
function say(a, sec = 2.4) { const b = $('banner'); b.textContent = tr(a); b.classList.add('on'); banner = sec; }
function aim(now) {
  let x = hero.x - W / 2, y = hero.y - 14 - H * (H > W ? .43 : .5);
  if (land.dark) { const rx = Math.floor(hero.x / (11 * TL)), ry = Math.floor(hero.y / (11 * TL)), S = 11 * TL, my = H > W ? 58 : 0; x = W >= S ? rx * S - (W - S) / 2 : Math.max(rx * S, Math.min(rx * S + S - W, x)); y = H >= S + my ? ry * S - Math.min((H - S) / 2, my) : Math.max(ry * S, Math.min(ry * S + S - H, y)); }
  else { x = Math.max(0, Math.min(land.w * TL - W, x)); y = Math.max(0, Math.min(land.h * TL - H, y)); }
  if (now) { cam.fx = x; cam.fy = y; } else { const k = land.dark ? .14 : .2; cam.fx += (x - cam.fx) * k; cam.fy += (y - cam.fy) * k; } cam.x = Math.round(cam.fx); cam.y = Math.round(cam.fy);
}

// ---------- love, the only weapon ----------
function face(f, sec) { hero.face = f; hero.faceT = sec; }
function swipe() {
  if (hero.swing > 0 || hero.cool > 0) return; hero.swing = .26; hero.cool = .32; hero.hit.clear(); sfx.swipe(); face('happy', .3);
}
function bigMeow() { hero.cool = .5; face('meow', .6); sfx.meow(); buzz(30); hero.ring = .45; fx.love(hero.x, hero.y, 16); warmth(hero.x, hero.y - 8, 66, 2, () => true, new Set(), false, true); }
// Everything soft that touches the world goes through here.
function warmth(x, y, r, dmg, inside, hit, hot, wide) {   // wide: a big meow or a friend's heart, which do not wake orbs
  const near = (o, extra = 0) => Math.hypot(o.x - x, o.y - y) < r + extra && inside(o);
  for (const g of grumps) if (!g.happy && !hit.has(g) && near({ x: g.x, y: g.y - 8 - g.z }, 10) && !g.hide) { hit.add(g); soften(g, dmg, x, y); }
  for (const o of land.objs) { const p = { x: (o.x + .5) * TL, y: (o.y + .5) * TL }; if (hit.has(o) || !near(p, 8)) continue; if (o.k === 'orb' && !o.on && !wide) { hit.add(o); o.on = true; fx.spark(p.x, p.y, 14, '#ff8fa8'); solve(o.room); } if (hot && o.k === 'ice' && !o.open) { o.open = true; setSolid(o, false); save.open.push(o.id); fx.drops(p.x, p.y, 16); sfx.splash(); keep(); } if (hot && o.k === 'torch' && !o.on) { o.on = true; sfx.warm(); fx.spark(p.x, p.y, 10, '#ffb040'); if (land.objs.filter(q => q.k === 'torch' && q.room === o.room).every(q => q.on)) solve(o.room); } }
  const R = Math.ceil((r + 14) / TL), tx = Math.floor(x / TL), ty = Math.floor(y / TL);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = land.deco[(ty + j) * land.w + tx + i]; if (d && ['shrub', 'berrybush', 'pot'].includes(d.kind) && near({ x: d.x, y: d.y - 8 }, 9)) cut(d); }
}
function cut(d) {
  land.dropDeco(d.tx, d.ty); sfx.cut(); fx.leaves(d.x, d.y, d.kind === 'pot' ? ['#d88858', '#f8b888', '#a85c38'] : ['#5fae58', '#a0e488', '#3f8848']); const z = Math.random();
  if (d.kind === 'berrybush' && !save.quest.sheep) drop(d.x, d.y, 'berry'); else if (z < .24 || (d.kind === 'pot' && z < .45)) drop(d.x, d.y, 'heart'); else if (z < .6) drop(d.x, d.y, 'coin');
}
function drop(x, y, k, o = {}) { items.push({ x, y, z: 4, vz: 70, vx: rnd(-22, 22), vy: rnd(-6, 14), k, t: 0, ...o }); }
function soften(g, dmg) { fx.love(g.x, g.y, 5); sfx.hit(); encounter(g, dmg); }   // a kind first touch gives a head start
function befriend(g) {
  g.happy = true; g.stun = .7; g.z = 0; g.new = 1; sfx.friend(); sfx.chirp(); fx.love(g.x, g.y, 14); fx.grump(g.x, g.y); fx.spark(g.x, g.y - 8, 12, '#ffd9e0'); if (Math.random() < .5) drop(g.x, g.y, 'heart');
  if (!friend(g.id)) save.friends.push(g.id); const old = save.team.length > 1 ? save.team.pop() : null; save.team.unshift(g.id);
  setTimeout(() => { if (!grumps.includes(g) || !save.team.includes(g.id)) return; grumps.splice(grumps.indexOf(g), 1); trail.unshift({ id: g.id, kind: g.kind, x: g.x, y: g.y, cd: 1.5, z: 0, flip: g.flip }); }, 900);
  if (old) { const o = trail.find(q => q.id === old), s = land.spawns.find(q => q.id === old); trail = trail.filter(q => q.id !== old); if (o && s) grumps.push({ ...s, x: o.x, y: o.y, hx: o.x, hy: o.y, happy: true, t: 0, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0 }); }
  if (save.friends.length % 10 === 0) say([`${save.friends.length} friends!`, `${save.friends.length} venner!`]); keep(); hud();
}
function solve(rm) { for (const g of land.objs) if (g.k === 'gate' && g.by === 'orb' && g.room === rm && !g.open) { g.open = true; setSolid(g, false); save.open.push(g.id); sfx.key(); shake = .15; fx.dust((g.x + .5) * TL, (g.y + .9) * TL, 10); } keep(); }

// ---------- things you carry ----------
function useItem() {
  if (hero.cool > 0 || !save.item) return; const [dx, dy] = facing();
  if (save.item === 'yarn') { if (shots.some(s => s.k === 'yarn')) return; hero.cool = .25; sfx.throw(); face('happy', .3); shots.push({ k: 'yarn', x: hero.x + dx * 12, y: hero.y - 10 + dy * 8, vx: dx * 210, vy: dy * 210, img: I.yarn, life: 3, out: .55, r: 9, hit: new Set(), spin: 1 }); }
  if (save.item === 'lamp') { hero.cool = .55; sfx.warm(); for (let i = 0; i < 3; i++) shots.push({ k: 'flame', x: hero.x + dx * 14, y: hero.y - 8 + dy * 8, vx: dx * (90 + i * 40), vy: dy * (90 + i * 40), life: .42, r: 12, hit: new Set(), light: 46 }); }
}
function interact() {   // what the paw button would do instead of a swipe
  const [dx, dy] = facing(), px = hero.x + dx * 18, py = hero.y - 2 + dy * 16; let best = null, bd = 24;
  for (const o of land.objs) { if (o.gone || !['chest', 'npc', 'sign', 'castlegate', 'duckling', 'door'].includes(o.k) || (o.k === 'chest' && opened(o.id)) || (['castlegate', 'door'].includes(o.k) && o.open)) continue; const d = Math.hypot((o.x + .5) * TL - px, (o.y + .55) * TL - py); if (d < bd) { bd = d; best = o; } }
  if (!best && !grumps.some(g => !g.happy && dist(g, hero) < 50)) for (const g of grumps) if (g.happy && !g.new) { const d = Math.hypot(g.x - px, g.y - py); if (d < 20) best = g; }
  return best;
}
function act(o) {
  if (o.k === 'chest') { save.open.push(o.id); setTimeout(() => gift(o.gift), 250); fx.spark((o.x + .5) * TL, (o.y + .3) * TL, 16); sfx.door(); keep(); return; }
  if (o.k === 'sign') return talk([['', TXT.signs[o.s]]]);
  if (o.k === 'door') { const n = save.keys[land.name] || 0; if (!n) { sfx.no(); return talk([['cat', T.locked]]); } save.keys[land.name] = n - 1; o.open = true; setSolid(o, false); save.open.push(o.id); sfx.door(); sfx.key(); fx.dust((o.x + .5) * TL, (o.y + .8) * TL, 8); keep(); return hud(); }
  if (o.k === 'castlegate') { if (save.bosses.length < 3) { sfx.no(); return talk([['cat', TXT.gate]]); } for (const g of land.objs) if (g.k === 'castlegate') { g.open = true; setSolid(g, false); fx.spark((g.x + .5) * TL, (g.y + .5) * TL, 16, '#ff8fa8'); } save.open.push('castlegate'); sfx.charm(); keep(); return talk([['cat', TXT.gateOpen]]); }
  if (o.k === 'duckling') { o.gone = true; save.ducks.push(o.i); sfx.friend(); fx.love((o.x + .5) * TL, (o.y + .8) * TL, 10); keep(); return talk([['duckling', TXT.duckling[0]]]); }
  if (o.kind) { fx.love(o.x, o.y, 6); sfx.chirp(); face('happy', 1); return talk([[o.kind, o.id === 'king' && save.won ? TXT.party[1][1] : HAPPY[(o.id.length * 7 + o.id.charCodeAt(o.id.length - 1)) % HAPPY.length]]]); }
  const who = o.who, L = TXT[who];
  if (who === 'bunny') return talk([['bunny', L[save.won ? 2 : save.bosses.length > 2 ? 1 : 0][0]]]);
  if (who === 'turtle') { save.quest.tip = ((save.quest.tip || 0) + 1) % L.length; return talk([['turtle', L[save.quest.tip]]]); }
  if (who === 'frog') return shop();
  if (who === 'duck') { if (save.quest.duck) return talk([['duck', L[3][0]]]); if (save.ducks.length > 2) { save.quest.duck = 1; return talk([['duck', L[2][0]]], () => gift('cookie')); } return talk([['duck', L[save.ducks.length ? 1 : 0][0]]]); }
  if (who === 'sheep') { if (save.quest.sheep) return talk([['sheep', L[2][0]]]); if (save.berries > 5) { save.quest.sheep = 1; save.berries = 0; hud(); return talk([['sheep', L[1][0]]], () => gift('cookie')); } return talk([['sheep', L[0][0]]]); }
}
function gift(k) {
  face('happy', 1.5); hero.show = { img: k === 'cookie' ? I.cookie : I[k] || I.coin, t: 1.6 };
  if (k === 'key') { save.keys[land.name] = (save.keys[land.name] || 0) + 1; sfx.key(); say(T.key); }
  else if (/^c\d/.test(k)) { save.coins += +k.slice(1); sfx.item(); say([`${k.slice(1)} coins!`, `${k.slice(1)} mynter!`]); }
  else if (k === 'cookie') { save.max = Math.min(20, save.max + 2); save.hp = save.max; sfx.item(); talk([['cat', TXT.cookie]]); }
  else { save.items.push(k); if (k === 'yarn' || k === 'lamp') save.item = k; sfx.item(); talk([['cat', TXT[k]]]); }
  keep(); hud();
}

// ---------- the big grumps ----------
function meetBoss(o) { if (mode !== 'play' || wipe || hero.calm > 0) return; o.met = true; sfx.thunder(); shake = .4; hero.dir = 'up'; talk(TXT[o.kind + 'In'], () => encounter({ kind: o.kind, x: (o.x + .5) * TL, y: (o.y + 1) * TL, o })); }
function bossFriend(k) {
  mode = 'cut'; hero.dir = 'up'; const o = land.objs.find(q => q.k === 'boss'); o.calm = true; fx.love((o.x + .5) * TL, (o.y + 1) * TL, 24); songNext = 'village';
  setTimeout(() => { mode = 'play'; talk(TXT[k + 'Out'], () => { if (!save.bosses.includes(k)) { save.bosses.push(k); save.max = Math.min(20, save.max + 2); } save.hp = save.max; keep(); hud(); sfx.charm(); hero.show = { img: k === 'king' ? I.letter : I.charm, t: 2.4 }; fx.spark(hero.x, hero.y - 20, 24, '#ffd9e0'); mode = 'cut'; setTimeout(() => { mode = 'play'; lands.world && lands.world.chunks.clear(); if (k === 'king') startParty(); else { const w = (lands.world ||= makeWorld()).objs.find(q => q.k === 'warp' && q.to === land.name); travel('world', w.x + .5, w.y + 1.9, () => { flash = 1; hero.calm = 6; say(['The colours are back!', 'Fargene er tilbake!'], 4); }); } }, 2300); }); }, 1100);
}
function startParty() {
  save.won = true; save.time = 21; keep(); travel('world', 56.5, 62.5, () => {
    party = 1; flash = 1; const ks = Object.keys(C).filter(k => !['bunny', 'frog', 'sheep', 'duck', 'turtle', ...BOSSES, 'king'].includes(k)); ks.forEach((k, i) => { const a = i / ks.length * TAU, x = (56.5 + Math.cos(a) * 4.2) * TL, y = (62 + Math.sin(a) * 3.6) * TL; grumps.push({ id: 'party' + i, kind: k, x, y, hx: x, hy: y, happy: true, dance: i, t: 0, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0 }); });
    const g = grumps.find(q => q.id === 'king'); if (g) { g.x = g.hx = 57.9 * TL; g.y = g.hy = 62.4 * TL; g.dance = 3; } where(); talk(TXT.party, () => setTimeout(credits, 2500));
  });
}

// ---------- how grumps behave ----------
function think(g, dt) {
  g.t += dt; g.anim = (g.anim || 0) + dt; const kind = moveKind(g.kind), go = (vx, vy) => { if (Math.abs(vx) > 3) g.flip = vx > 0; const r = g.room !== undefined ? land.rooms[g.room] : null, ox = g.x, oy = g.y; const ok = move(g, vx * dt, vy * dt, kind, 8, 5); if (r && (g.x < r.rx * 264 + 30 || g.x > r.rx * 264 + 234 || g.y < r.ry * 264 + 34 || g.y > r.ry * 264 + 236)) { g.x = ox; g.y = oy; return false; } if (g.kind === 'puffer' && land.dark && land.at(Math.floor(g.x / TL), Math.floor(g.y / TL)) !== G.water && land.at(Math.floor(ox / TL), Math.floor(oy / TL)) === G.water) { g.x = ox; g.y = oy; return false; } return ok; };
  if (g.kx || g.ky) { go(g.kx, g.ky); g.kx *= .84; g.ky *= .84; if (Math.abs(g.kx) + Math.abs(g.ky) < 8) g.kx = g.ky = 0; }
  if (g.dance !== undefined) { g.z = Math.abs(Math.sin(t * 5 + g.dance)) * 9; g.x = g.hx + Math.sin(t * 2.4 + g.dance) * 5; g.flip = Math.sin(t * 2.4 + g.dance) > 0; return; }
  if (g.stun > 0) { g.stun -= dt; return; }
  const D = dist(g, hero), a = Math.atan2(hero.y - g.y, hero.x - g.x), sees = !g.happy && !party && D < (land.dark ? 400 : 128) && (g.room === undefined || g.room === room);
  if (g.happy || !sees) { g.z = kind === 2 ? 8 + Math.sin(g.anim * 3) * 2 : 0; if (g.st !== 'stroll') { g.st = 'stroll'; g.t = 0; g.w = rnd(1, 3); const far = Math.hypot(g.x - g.hx, g.y - g.hy) > 50, b = far ? Math.atan2(g.hy - g.y, g.hx - g.x) : rnd(0, TAU), v = g.guest || Math.random() < .4 ? 0 : 20; g.vx = Math.cos(b) * v; g.vy = Math.sin(b) * v; } if (!go(g.vx, g.vy) || g.t > g.w) g.st = 'x'; if (g.happy && g.guest && g.t < dt * 2) g.z = 4; g.seen = false; return; }
  if (!g.seen) { g.seen = true; g.bang = .6; g.t = 0; g.st = 'x'; sfx.shoot(); } if (g.st === 'stroll') { g.st = 'x'; g.t = 0; }
  const K = g.kind;
  if (K === 'hog' || K === 'penguin') { if (g.st === 'x') { go(Math.cos(a) * 26, Math.sin(a) * 26); if (g.t > 1 && D < 120) { g.st = 'wind'; g.t = 0; } } else if (g.st === 'wind') { g.shiver = 1; if (g.t > .5) { g.shiver = 0; g.st = 'dash'; g.t = 0; g.vx = Math.cos(a) * 165; g.vy = Math.sin(a) * 165; } } else { if (Math.random() < .4) fx.dust(g.x, g.y, 1); if (!go(g.vx, g.vy) || g.t > .8) { g.st = 'x'; g.t = -.5; } } }
  else if (K === 'slime' || K === 'yetling') { if (g.st === 'x') { if (g.t > .7) { g.st = 'hop'; g.t = 0; g.n = (g.n || 0) + 1; const b = a + rnd(-.35, .35); g.vx = Math.cos(b) * 92; g.vy = Math.sin(b) * 92; } } else { g.z = Math.sin(Math.min(1, g.t / .5) * Math.PI) * 17; go(g.vx, g.vy); if (g.t > .5) { g.st = 'x'; g.t = 0; g.z = 0; fx.dust(g.x, g.y, 2); } } }
  else if (K === 'shroom' || K === 'cupcake' || K === 'puffer') { go(Math.cos(a) * 34, Math.sin(a) * 34); if (K !== 'puffer') g.z = Math.abs(Math.sin(g.anim * 7)) * 5; }
  else if (K === 'crab') { const s = Math.sin(g.anim * 1.7) > 0 ? 1 : -1; go(s * 74 + Math.cos(a) * 16, Math.sin(a) * 40); }
  else if (K === 'owl' || K === 'cloud') { g.z = 18 + Math.sin(g.anim * 4) * 3; if (g.st === 'x') { const o = g.anim * 1.2, tx = hero.x + Math.cos(o) * 74, ty = hero.y + Math.sin(o) * 58, b = Math.atan2(ty - g.y, tx - g.x); go(Math.cos(b) * 62, Math.sin(b) * 62); if (g.t > 2.2) { g.st = 'wind'; g.t = 0; } } else if (g.st === 'wind') { g.shiver = 1; if (g.t > .45) { g.shiver = 0; g.st = 'swoop'; g.t = 0; g.vx = Math.cos(a) * 170; g.vy = Math.sin(a) * 170; } } else { g.z = 6; go(g.vx, g.vy); if (g.t > .7) { g.st = 'x'; g.t = 0; } } }
  else if (K === 'sweet') { if (!g.vx || g.st === 'x') { g.st = 'roll'; g.vx = (Math.cos(a) > 0 ? 1 : -1) * 78; g.vy = (Math.sin(a) > 0 ? 1 : -1) * 78; g.t = 0; } const ox = g.x, oy = g.y; if (!go(g.vx, g.vy)) { if (Math.abs(g.x - ox) < .1) g.vx *= -1; if (Math.abs(g.y - oy) < .1) g.vy *= -1; } g.z = Math.abs(Math.sin(g.anim * 8)) * 6; if (g.t > 4) { g.st = 'x'; } }
  else if (K === 'ghost') { const [dx, dy] = facing(), looking = dx * (g.x - hero.x) + dy * (g.y - hero.y) > 12; g.shy = looking; g.z = 8 + Math.sin(g.anim * 3) * 3; const v = looking ? 14 : 58; go(Math.cos(a) * v, Math.sin(a) * v); }
  if (D < 16 && g.z < 16) encounter(g);
}

function stepWipe(dt) {   // fades out, changes place, fades in; true while the old place is still fading
  if (!wipe) return false; const was = wipe.t; wipe.t += dt * 2.6; if (was < 1 && wipe.t >= 1) wipe.go(); if (wipe && wipe.t >= 2) wipe = null; $('fade').style.opacity = wipe ? Math.round((1 - Math.abs(1 - wipe.t)) * 6) / 6 : 0; return !!wipe && wipe.t < 1;
}
// ---------- one step of the world ----------
function step(dt) {
  t += dt; if (banner > 0 && (banner -= dt) <= 0) $('banner').classList.remove('on'); if (shake > 0) shake -= dt; if (flash > 0) flash -= dt * .6; stepParts(dt);
  if (stepWipe(dt)) return; if (!land) return;
  save.time = (save.time > 24 ? 9 : save.time + dt / 13) % 24;
  let ix = pad.x, iy = pad.y; if (keysDown.ArrowLeft || keysDown.KeyA) ix = -1; if (keysDown.ArrowRight || keysDown.KeyD) ix = 1; if (keysDown.ArrowUp || keysDown.KeyW) iy = -1; if (keysDown.ArrowDown || keysDown.KeyS) iy = 1; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  if (mode !== 'play') { ix = iy = 0; hero.hold = 0; }
  // the cat
  const water = land.at(Math.floor(hero.x / TL), Math.floor(hero.y / TL)) === G.water; if (water !== hero.swim) { hero.swim = water; fx.drops(hero.x, hero.y, 12); sfx.splash(); }
  const sp = (hero.swim ? 74 : 96) * (hero.swing > 0 ? .45 : hero.hold > .3 ? .6 : 1); hero.vx = ix * sp; hero.vy = iy * sp; const ox = hero.x, oy = hero.y;
  if (l > .15 && mode === 'play') { if (hero.swing <= 0 && hero.hold < .2) { if (Math.abs(ix) > Math.abs(iy) * 1.1) { hero.dir = 'side'; hero.flip = ix > 0; } else if (Math.abs(iy) > Math.abs(ix) * 1.1) hero.dir = iy > 0 ? 'down' : 'up'; } hero.walk += dt * (hero.swim ? 5 : 9); if (!hero.swim && Math.random() < .1) fx.dust(hero.x, hero.y, 1); if (hero.swim && Math.random() < .25) fx.drops(hero.x, hero.y + 2, 1); } else hero.walk = 0;
  move(hero, hero.vx * dt + hero.kx * dt, hero.vy * dt + hero.ky * dt, has('ring') ? 1 : 0); hero.kx *= .85; hero.ky *= .85; for (const k of ['swing', 'cool', 'inv', 'faceT', 'ring', 'calm', 'door']) if (hero[k] > 0) hero[k] -= dt; if (hero.faceT <= 0) hero.face = t % 3.6 > 3.45 ? 'blink' : 'open'; if (hero.show && (hero.show.t -= dt) <= 0) hero.show = null;
  if (l > .5 && mode === 'play') pushBlock(ix, iy, dt, Math.hypot(hero.x - ox, hero.y - oy) < sp * dt * .4);
  if (hero.swing > 0) { const [dx, dy] = facing(); warmth(hero.x, hero.y - 8, 33, 1, p => { const px = p.x - hero.x, py = p.y - hero.y + 8, d = Math.hypot(px, py); return d < 13 || (px * dx + py * dy) / d > .3; }, hero.hit); }
  if (mode === 'play' && pad.a) { hero.hold += dt; if (hero.hold > .75 && Math.random() < .3) fx.spark(hero.x + rnd(-14, 14), hero.y - rnd(0, 20), 1, '#ff8fa8'); }
  $('bPaw').classList.toggle('hot', hero.hold > .75);
  if (Math.hypot(hero.x - ox, hero.y - oy) > .2) path.push([hero.x, hero.y]); if (path.length > 90) path.shift();
  // friends who walk with you
  trail.forEach((f, i) => { const p = path[Math.max(0, path.length - 20 - i * 16)] || [hero.x, hero.y], dx = p[0] - f.x, dy = p[1] - f.y, d = Math.hypot(dx, dy), v = Math.min(d, (d > 60 ? 180 : 100) * dt); if (d > 3) { f.x += dx / d * v; f.y += dy / d * v; if (Math.abs(dx) > 2) f.flip = dx > 0; f.z = Math.abs(Math.sin(t * 9 + i)) * 4; } else f.z = moveKind(f.kind) === 2 ? 6 : 0; if (d > 260) { f.x = hero.x; f.y = hero.y; } });
  if (mode === 'cut') return aim();
  // rooms, places and doors
  if (land.dark) {
    const rm = Math.floor(hero.y / 264) * 3 + Math.floor(hero.x / 264); if (rm !== room) { room = rm; for (const o of land.objs) if (o.k === 'block' && (o.x !== o.home[0] || o.y !== o.home[1])) { setSolid(o, false); [o.x, o.y] = o.home; o.sx = 0; setSolid(o, true); } }
    const foes = grumps.some(g => g.room === room && !g.happy), lx = hero.x / 264 % 1, ly = hero.y / 264 % 1, inside = lx > .13 && lx < .87 && ly > .13 && ly < .87;
    for (const o of land.objs) { if (o.k === 'gate' && o.by === 'fight' && o.room === room) { const shut = foes && inside; if (shut && o.open) { o.open = false; setSolid(o, true); sfx.door(); } else if (!foes && !o.open) { o.open = true; setSolid(o, false); sfx.key(); fx.dust((o.x + .5) * TL, (o.y + .9) * TL, 8); } } if (o.k === 'boss' && o.room === room && !save.bosses.includes(o.kind) && !o.calm && ly < .78) meetBoss(o); }
  } else if ((t * 4 | 0) !== ((t - dt) * 4 | 0)) { where(); if (!hero.swim) { save.x = +(hero.x / TL).toFixed(2); save.y = +(hero.y / TL).toFixed(2); } if ((t | 0) % 6 === 0) keep(); }
  for (const o of land.objs) if (o.k === 'warp' && !(hero.door > 0) && Math.abs(hero.x - (o.x + .5) * TL) < 13 * (o.w || 1) && (land.dark ? hero.y > (o.y + .55) * TL : hero.y < (o.y + 1.4) * TL && hero.y > o.y * TL && hero.dir === 'up' && l > .3) && !wipe) { if (o.to === 'world') { const w = (lands.world ||= makeWorld()).objs.find(q => q.k === 'warp' && q.to === land.name); travel('world', w.x + .5, w.y + 1.9); } else travel(o.to); }
  for (const g of [...grumps]) { if (g.bang > 0) g.bang -= dt; if (Math.abs(g.x - cam.x - W / 2) < W && Math.abs(g.y - cam.y - H / 2) < H) think(g, dt); }
  stepShots(dt); stepItems(dt); weather(dt); aim();
}
function pushBlock(ix, iy, dt, stuck) {
  const dx = Math.abs(ix) > Math.abs(iy) ? Math.sign(ix) : 0, dy = dx ? 0 : Math.sign(iy), tx = Math.floor((hero.x + dx * 14) / TL), ty = Math.floor((hero.y + dy * 12) / TL), b = land.objs.find(o => o.k === 'block' && o.x === tx && o.y === ty); if (!b || !stuck) { hero.push = 0; return; }
  hero.push += dt; if (hero.push < .35) return; hero.push = 0; const nx = tx + dx, ny = ty + dy; if (land.blocked(nx, ny) || land.objs.some(o => ['gate', 'door'].includes(o.k) && o.x === nx && o.y === ny) || nx % 11 < 1 || nx % 11 > 9 || ny % 11 < 1 || ny % 11 > 9) return sfx.no();
  setSolid(b, false); b.x = nx; b.y = ny; b.sx = -dx * TL; b.sy = -dy * TL; setSolid(b, true); sfx.stomp(); fx.dust((tx + .5) * TL, (ty + .9) * TL, 6); if (land.objs.some(o => o.k === 'plate' && o.x === nx && o.y === ny)) solve(b.room);
}
function stepShots(dt) {
  for (const s of shots) {
    s.life -= dt; if (s.k === 'yarn') { s.out -= dt; if (s.out <= 0) { const a = Math.atan2(hero.y - 10 - s.y, hero.x - s.x); s.vx = Math.cos(a) * 250; s.vy = Math.sin(a) * 250; if (Math.hypot(hero.x - s.x, hero.y - 10 - s.y) < 12) s.life = 0; } for (const i of items) if (Math.hypot(i.x - s.x, i.y - s.y) < 16) { i.x = s.x; i.y = s.y; } }
    s.x += s.vx * dt; s.y += s.vy * dt; const k = land.at(Math.floor(s.x / TL), Math.floor((s.y + 6) / TL)); if (k === G.wall) { if (s.k === 'yarn') s.out = 0; else { s.life = 0; fx.spark(s.x, s.y, 3, '#c0b8e0'); } }
    { warmth(s.x, s.y, s.r, 1, () => true, s.hit, s.k === 'flame'); if (s.k === 'flame') { s.vx *= .95; s.vy *= .95; fx.fire(s.x + rnd(-5, 5), s.y + 18); } }
  } shots = shots.filter(s => s.life > 0);
}
function stepItems(dt) {
  for (const i of items) { i.t += dt; if (i.z > 0 || i.vz > 0) { i.z += i.vz * dt; i.vz -= 260 * dt; i.x += i.vx * dt; i.y += i.vy * dt; if (i.z <= 0) { i.z = 0; i.vz = i.vz < -40 ? -i.vz * .4 : 0; } } const d = Math.hypot(hero.x - i.x, hero.y - i.y); if (i.t > .35 && d < 40) { i.x += (hero.x - i.x) * dt * 5; i.y += (hero.y - i.y) * dt * 5; } if (i.t > .3 && d < 14) { i.got = true; if (i.k === 'heart') { save.hp = Math.min(save.max, save.hp + 2); sfx.heart(); fx.love(hero.x, hero.y, 3); } else if (i.k === 'coin') { save.coins++; sfx.coin(); } else if (i.k === 'berry') { save.berries++; sfx.coin(); } fx.spark(i.x, i.y, 4); hud(); } } items = items.filter(i => !i.got && i.t < 14);
}
function weather() {
  if (land.dark) { if (Math.random() < .12) P(cam.x + rnd(0, W), cam.y + rnd(0, H), { z: 0, vz: rnd(4, 10), vx: rnd(-5, 5), life: 2.4, size: 1, col: land.name === 'ice' ? '#ffffff' : land.name === 'cave' ? '#a8ecec' : '#e8d0b0' }); if (land.name === 'castle' && Math.random() < .0016) { bolt = .3; sfx.thunder(); } }
  else { const r = land.region(hero.x, hero.y), x = cam.x + rnd(-20, W + 20), y = cam.y + rnd(0, H + 60);
    if (party) { if (Math.random() < .6) fx.confetti(x, y); }
    else if (r === 'snow') { if (Math.random() < .5) P(x, y, { z: 110, vz: rnd(-44, -26), vx: rnd(-16, 4), life: 4, size: any([1, 2, 2, 3]), col: '#ffffff', spin: 1 }); }
    else if (r === 'moor' && isGrey('moor')) { for (let i = 0; i < 2; i++) P(x + rnd(-80, 80), y, { z: 120, vz: -330, vx: -50, life: .36, size: 2, col: '#a8b0e0' }); if (Math.random() < .0025) { bolt = .35; sfx.thunder(); } }
    else if (r === 'forest') { if (Math.random() < .07) P(x, y, { z: 90, vz: -20, vx: rnd(-16, 2), life: 4.6, size: 3, col: any(isGrey(r) ? ['#8a8290', '#a49aa6'] : ['#ef7f45', '#ffc050', '#c05830']), spin: 1, floor: 1 }); }
    else if (r === 'candy') { if (Math.random() < .07) P(x, y, { z: 80, vz: -22, life: 3.6, size: 2, col: any(['#ff8fa8', '#ffc94d', '#7fd0d8']), spin: 1 }); }
    else if (Math.random() < .05) P(x, y, { z: 80, vz: -16, vx: 10, life: 5, size: 2, col: '#ffc3cf', spin: 1, floor: 1 });
    if (save.time > 20.5 || save.time < 5) if (Math.random() < .06 && r !== 'snow') P(x, y, { z: rnd(6, 24), vx: rnd(-8, 8), vz: rnd(-3, 4), life: 2.4, size: 2, col: '#e8ff90', spin: 1, hot: 1 }); }
  for (const o of lightsNear) if (o.fire && Math.random() < .3) fx.fire(o.x, o.fy);
}

// ---------- drawing ----------
const decoSprite = (k, grey) => once('deco' + k + grey, () => { const d = DECOR[k], c = fur(art(d[0], d[1], d[2], d[3], k === 'castle' || k === 'house' || k === 'den' ? 1.06 : .95)); return grey ? greyed(c) : c; });
let lightsNear = [], darkness = 0;
const flipIt = (im, on) => on ? once2(im) : im, flips = new Map(), once2 = im => { let f = flips.get(im); if (!f) { f = canvas(im.width, im.height); const g = f.getContext('2d'); g.translate(im.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); flips.set(im, f); } return f; };
const shads = new Map(), shadeOf = im => { let s = shads.get(im); if (!s) shads.set(im, s = shadowOf(im)); return s; };
function ambientNow() {
  if (land.dark) return { den: '#4a3a58', cave: '#38507c', ice: '#6478b4', castle: '#5c5290' }[land.name];
  const h = save.time, keys = [[0, '#4c5494'], [4.6, '#4c5494'], [6.2, '#e8a8b0'], [7.6, '#fff4e8'], [9, '#ffffff'], [16.5, '#ffffff'], [18.6, '#ffc898'], [20, '#9878b0'], [21.2, '#4c5494'], [24, '#4c5494']]; let i = 0; while (keys[i + 1][0] <= h) i++; let c = mix(keys[i][1], keys[i + 1][1], (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); const r = land.region(hero.x, hero.y); if (r === 'moor' && isGrey(r)) c = mix(c, '#7078a8', .55); return c;
}
function draw() {
  if (!land) return; if (mode === 'battle' && B) return drawBattle(); const sx = shake > 0 ? Math.round(rnd(-3, 3) * Math.min(1, shake * 5)) : 0, C0 = { x: cam.x + sx, y: cam.y + (shake > 0 ? Math.round(rnd(-2, 2)) : 0) }, X = v => Math.round(v - C0.x), Y = v => Math.round(v - C0.y);
  ctx.fillStyle = '#1c1226'; ctx.fillRect(0, 0, W, H);
  const cx0 = Math.floor(C0.x / 192), cy0 = Math.floor(C0.y / 192); for (let y = cy0; y * 192 < C0.y + H; y++) for (let x = cx0; x * 192 < C0.x + W; x++) if (x >= 0 && y >= 0 && x * 8 < land.w && y * 8 < land.h) ctx.drawImage(land.chunk(x, y), x * 192 - C0.x, y * 192 - C0.y);
  const list = [], lights = [], blockers = [], amb = ambientNow(), lum = rgb(amb).reduce((a, b) => a + b) / 765, needLight = opt.light && lum < .93, x0 = Math.floor(C0.x / TL) - 3, x1 = Math.floor((C0.x + W) / TL) + 3, y0 = Math.floor(C0.y / TL) - 1, y1 = Math.floor((C0.y + H) / TL) + 4; darkness = 1 - lum;
  const put = (im, x, y, o = {}) => list.push({ im, x, y, z: 0, ...o });
  // glints on the water, and what stands on each tile
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 0 || ty < 0 || tx >= land.w || ty >= land.h) continue; const q = ty * land.w + tx; if (land.t[q] === G.water && (tx * 7 + ty * 13) % 5 === 0) { const p = (t * .7 + (tx * 3 + ty * 5) * .13) % 2; if (p < 1) { ctx.fillStyle = 'rgba(255,255,255,.75)'; const w = Math.round(Math.sin(p * Math.PI) * 9); ctx.fillRect(X(tx * TL + 12 - w / 2), Y(ty * TL + 8 + (tx % 3) * 4), w, 1); } }
    const d = land.deco[q]; if (!d) continue; const grey = !land.dark && isGrey(REGIONS[land.reg[q]]); put(decoSprite(d.kind, grey), d.x, d.y, { sway: d.solid && !d.big && !land.dark && hero.x - d.x < 16 && Math.abs(hero.y - d.y) < 10 && Math.abs(hero.x - d.x) < 18 && d.kind === 'shrub', flat: !d.solid && !d.big });
    if (d.lit) lights.push({ x: d.x, y: d.y - 14, r: 74 + Math.sin(t * 9 + tx) * 3, col: '#e8a060', fire: 1, fy: d.y }); if (d.kind === 'lamp' && needLight) lights.push({ x: d.x, y: d.y - 4, r: 88, col: '#f0c078' }); if (d.kind === 'house' && needLight) for (const s of [-20, 20]) lights.push({ x: d.x + s, y: d.y + 6, r: 44, col: '#d89850' });
  }
  for (const o of land.objs) {
    if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1 || o.gone) continue; const x = (o.x + .5) * TL, y = (o.y + 1) * TL - 1, dk = land.dark ? 0 : +isGrey(REGIONS[land.reg[o.y * land.w + Math.round(o.x)]]);
    if (o.k === 'plate') { ctx.fillStyle = INK; ctx.fillRect(X(x - 9), Y(y - 18), 18, 14); ctx.fillStyle = '#ff8fa8'; ctx.fillRect(X(x - 7), Y(y - 16), 14, 10); ctx.fillStyle = '#ffd9e0'; ctx.fillRect(X(x - 7), Y(y - 16), 14, 2); }
    if (o.k === 'chest') { put(decoSprite(opened(o.id) ? 'open' : 'chest', 0), x, y); if (!opened(o.id) && Math.random() < .02) fx.spark(x, y - 6, 1); } if (o.k === 'sign') put(decoSprite('sign', 0), x, y - 2); if (o.k === 'npc' && !(onTitle && o.who === 'bunny')) { put(creature(o.who, party || t % 5 > 4 ? 'happy' : 'calm'), x, y - 2, { z: party ? Math.abs(Math.sin(t * 5 + o.x)) * 8 : 0, sq: Math.sin(t * 3 + o.x) * .03 }); blockers.push({ x, y: y - 6, r: 8 }); }
    if (o.k === 'duckling') { put(creature('duckling', 'calm', .4), x, y - 4, { z: Math.abs(Math.sin(t * 6)) * 4 }); if (Math.random() < .01) P(x, y, { z: 22, vz: 12, life: .8, img: I.bang }); }
    if (o.k === 'orb') { put(decoSprite(o.on ? 'orb1' : 'orb0', 0), x, y - 1); lights.push({ x, y: y - 10, r: 46, col: o.on ? '#e87890' : '#5070b0' }); }
    if (o.k === 'block') { if (o.sx) o.sx -= Math.sign(o.sx) * 2; if (o.sy) o.sy -= Math.sign(o.sy) * 2; put(decoSprite('block', 0), x + (o.sx || 0), y + (o.sy || 0)); }
    if (o.k === 'ice' && !o.open) put(decoSprite('ice', 0), x, y); if (o.k === 'torch') { put(decoSprite('torch', 0), x, y - 2); if (o.on) lights.push({ x, y: y - 14, r: 78 + Math.sin(t * 9 + o.x) * 3, col: '#e8a060', fire: 1, fy: y }); }
    if ((o.k === 'door' || o.k === 'gate' || o.k === 'castlegate') && !o.open) put(decoSprite(o.k === 'door' ? 'door' : 'gate', dk), x, y);
  }
  const grumpy = (g, z = .62) => creature(g.kind, g.happy ? (g.stun > 0 || g.guest || g.dance !== undefined || (t + g.x) % 6 > 4 ? 'happy' : 'calm') : g.stun > 0 ? 'dizzy' : 'grumpy', z);
  for (const g of grumps) { if (g.x < C0.x - 40 || g.x > C0.x + W + 40 || g.y < C0.y - 40 || g.y > C0.y + H + 70) continue; const im = grumpy(g, g.guest ? 1 : .62); put(im, g.x + (g.shiver ? Math.sin(t * 60) * 1.5 : 0), g.y, { z: g.z, flip: g.flip, sq: g.st === 'hop' ? -.12 : Math.sin(t * 4 + g.x) * .035, alpha: g.shy ? .55 : 1, wet: land.at(Math.floor(g.x / TL), Math.floor(g.y / TL)) === G.water && g.z < 5, top: g.bang > 0 ? I.bang : !g.happy && !g.seen ? I.grump : null, hit: g.stun > .3 && !g.happy, bar: !g.happy && g.hp < g.max ? g.hp / g.max : 0 }); blockers.push({ x: g.x, y: g.y - 5, r: 7 }); }
  for (const f of trail) put(creature(f.kind, t % 4 > 3 ? 'happy' : 'calm', .52), f.x, f.y, { z: f.z, flip: f.flip, wet: land.at(Math.floor(f.x / TL), Math.floor(f.y / TL)) === G.water });
  for (const o of land.objs) if (o.k === 'boss' && !save.bosses.includes(o.kind)) { const x = (o.x + .5) * TL, y = (o.y + 1) * TL; put(creature(o.kind, o.calm ? 'happy' : 'grumpy', 1.25), x, y, { sq: Math.sin(t * 3) * .035, big: 1 }); blockers.push({ x, y: y - 8, r: 20, h: 70 }); }
  // the cat
  const st = hero.walk ? 1 + (Math.floor(hero.walk) & 1) : 0, him = catSprite(CG, hero.dir, st, hero.face, save.wear), sw = hero.swing > 0 ? 1 - hero.swing / .26 : 0, [fx0, fy0] = facing(), lunge = hero.swing > 0 ? Math.sin(sw * Math.PI) * 6 : 0;
  if (!onTitle) put(him, hero.x + fx0 * lunge + (hero.dir === 'side' ? (hero.flip ? -4 : 4) : 0), hero.y + 3 + fy0 * lunge, { flip: hero.dir === 'side' && hero.flip, z: hero.walk && !hero.swim ? (Math.floor(hero.walk) & 1) * 2 : 0, sq: hero.hold > .3 ? .1 + Math.sin(t * 30) * .02 : hero.walk ? 0 : Math.sin(t * 2.4) * .025, wet: hero.swim, hero: 1 });
  lights.push({ x: hero.x, y: hero.y - 8, r: has('lamp') ? 128 : 104, col: '#e8b888', by: null }); for (const s of shots) if (s.light) lights.push({ x: s.x, y: s.y, r: s.light, col: '#e89040' });
  for (const f of trail) blockers.push({ x: f.x, y: f.y - 5, r: 6 }); lightsNear = lights;
  // sun shadows, or a soft spot under everyone when it is dark
  if (sunMap.width !== W || sunMap.height !== H) { sunMap.width = W; sunMap.height = H; } sg.clearRect(0, 0, W, H); sg.imageSmoothingEnabled = false; const sun = !land.dark && opt.light && save.time > 6 && save.time < 19.5, slope = sun ? Math.max(-1, Math.min(1, (13 - save.time) / 6)) : 0;
  for (const e of list) { if (e.flat) continue; const x = X(e.x), y = Y(e.y) - 2; if (sun && !e.wet) { sg.setTransform(1, 0, slope * .9 + .12, -.42 - Math.abs(slope) * .16, x, y - Math.round(e.z * .3)); const s = shadeOf(flipIt(e.im, e.flip)); sg.drawImage(s, -Math.round(s.width / 2), -s.height); sg.setTransform(1, 0, 0, 1, 0, 0); } if (e.big || !e.wet) { const w = e.im.width * (e.z > 12 ? .24 : .34); sg.fillStyle = '#28123c'; for (let j = -3; j <= 3; j++) { const q = Math.round(w * Math.sqrt(1 - j * j / 13)); sg.fillRect(x - q, y + 1 + j, q * 2, 1); } } }
  ctx.globalAlpha = .27; ctx.drawImage(sunMap, 0, 0); ctx.globalAlpha = 1;
  list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    let im = flipIt(e.im, e.flip); const sq = e.sq || 0, w = Math.round(im.width * (1 + sq * .6)), h = Math.round(im.height * (1 - sq)), x = X(e.x) - (w >> 1) + (e.sway ? Math.round(Math.sin(t * 20)) : 0), y = Y(e.y) - h - Math.round(e.z); if (e.alpha) ctx.globalAlpha = e.alpha;
    if (e.hit) im = once('white' + (im.wid ||= ++uid), () => { const c = canvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,190,205,.75)'; g.fillRect(0, 0, c.width, c.height); return c; });
    if (e.wet) { const cutPx = Math.round(im.height * .2); ctx.drawImage(im, 0, 0, im.width, im.height - cutPx, x, y + cutPx, w, h - cutPx); if (e.hero) { const r = I.ring; ctx.drawImage(r, X(e.x) - 21, Y(e.y) - 17, 42, 24); ctx.drawImage(im, 0, 0, im.width, im.height - cutPx - 8, x, y + cutPx, w, h - cutPx - 8); } ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 5, Y(e.y) + 3 + (t * 3 & 1), w - 10, 1); }
    else ctx.drawImage(im, x, y, w, h); ctx.globalAlpha = 1;
    if (e.top) ctx.drawImage(e.top, X(e.x) - (e.top.width >> 1), y - 8 + (t * 3 & 1)); if (e.bar) { ctx.fillStyle = INK; ctx.fillRect(X(e.x) - 11, y - 5, 22, 4); ctx.fillStyle = '#ff8fa8'; ctx.fillRect(X(e.x) - 10, y - 4, Math.round(20 * (1 - e.bar)), 2); }
    if (e.stars) for (let i = 0; i < 4; i++) { const a = t * 4 + i * TAU / 4; ctx.fillStyle = '#ffe070'; ctx.fillRect(X(e.x) + Math.round(Math.cos(a) * 26) - 1, y + 4 + Math.round(Math.sin(a) * 6), 4, 4); }
  }
  if (hero.swing > 0) { const base = Math.atan2(fy0, fx0), a0 = base - 1.25, a1 = a0 + sw * 2.7; for (let k = 0; k < 16; k++) { const a = a1 - k * .1; if (a < a0) break; ctx.fillStyle = k < 4 ? '#ffffff' : k < 9 ? '#ffc3cf' : '#ff8fa8'; for (const r of [26, 29, 32]) { const s = k < 9 ? 3 : 2; ctx.fillRect(X(hero.x + Math.cos(a) * r) - 1, Y(hero.y - 9 + Math.sin(a) * r * .85) - 1, s, s); } } ctx.drawImage(I.love, X(hero.x + Math.cos(a1) * 33) - 3, Y(hero.y - 9 + Math.sin(a1) * 28) - 3); }
  if (hero.ring > 0) { const r = (1 - hero.ring / .45) * 70; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; ctx.fillStyle = i & 1 ? '#ff8fa8' : '#ffffff'; ctx.fillRect(X(hero.x + Math.cos(a) * r) - 1, Y(hero.y - 8 + Math.sin(a) * r * .85) - 1, 3, 3); } }
  if (hero.show) { const im = hero.show.img, y = Y(hero.y) - 52 - Math.round(Math.sin(Math.min(1, (1.6 - hero.show.t) * 4)) * 4); ctx.drawImage(im, X(hero.x) - (im.width >> 1), y); }
  for (const i of items) { if (i.t > 11 && (t * 8 & 1)) continue; const im = I[i.k]; ctx.drawImage(im, X(i.x) - (im.width >> 1), Y(i.y - i.z) - im.height); }
  for (const s of shots) if (s.img) { const im = s.spin && (t * 14 & 1) ? once2(s.img) : s.img; ctx.drawImage(im, X(s.x) - (im.width >> 1), Y(s.y) - (im.height >> 1)); if (s.k === 'yarn') { ctx.fillStyle = '#ff8fa8'; for (let k = .1; k < 1; k += .1) ctx.fillRect(X(hero.x + (s.x - hero.x) * k), Y(hero.y - 10 + (s.y - hero.y + 10) * k + Math.sin(k * 9 + t * 9) * 2), 1, 1); } }
  drawParts(ctx, C0, false);
  if (needLight) { lightUp(land, C0, W, H, bolt > 0 && (t * 20 & 1) ? '#c0c8f0' : amb, lights, blockers); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lightMap, 0, 0, lightMap.width * LQ, lightMap.height * LQ); ctx.globalCompositeOperation = 'source-over'; }
  drawParts(ctx, C0, true); if (bolt > 0) bolt -= 1 / 60;
  if (mode === 'play' && !wipe) { const o = interact(); near = o; if (o) { const x = o.kind ? o.x : (o.x + .5) * TL, y = o.kind ? o.y - 40 : (o.y + .1) * TL - (o.k === 'npc' ? 20 : 8); ctx.drawImage(I.talk, X(x) - 14, Y(y) - 22 + (t * 2 & 1)); } const ic = o ? 'talk' : 'paw'; if (ic !== pawIcon) { pawIcon = ic; $('bPaw').firstElementChild.style.backgroundImage = `url(${I[ic].toDataURL()})`; } }
  if (onTitle) { const im = catSprite(128, 'down', 0, t % 7 > 5.6 ? 'happy' : t % 3.6 > 3.45 ? 'blink' : 'open', save.wear), y = Math.round(H * (H > W ? .66 : .8)), h = Math.round(128 * (1 + Math.sin(t * 2.4) * .012)); ctx.globalAlpha = .27; ctx.fillStyle = '#28123c'; for (let j = -6; j <= 6; j++) { const q = Math.round(46 * Math.sqrt(1 - j * j / 40)); ctx.fillRect((W >> 1) - q, y - 1 + j, q * 2, 1); } ctx.globalAlpha = 1; ctx.drawImage(im, (W >> 1) - 64, y - h, 128, h); }
  if (flash > 0) { ctx.fillStyle = `rgba(255,248,236,${Math.min(1, flash)})`; ctx.fillRect(0, 0, W, H); }
}
let near = null, pawIcon = '', uid = 0, onTitle = false;
