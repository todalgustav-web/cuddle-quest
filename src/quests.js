// ---------- things you carry, friends who help, dreams, games and the story ----------
let frozen = 0, frozenRest = 0, flies = [], game = null, kidAt = null;
const helps = k => save.team.some(id => kindOf(id) === k);
const asleep = who => sleeps(who) || (save.act === 2 && (who === 'bear' || who === 'yeti'));
const mid = o => [(o.x + .5) * TL, (o.y + .5) * TL];
const free = (l, x, y, kind = 0) => !l.blocked(x, y, kind) && l.at(x, y) !== G.void;
function nearFree(l, x, y, R, ok) { for (const [i, j] of NUDGE) { if (Math.hypot(i, j) > R) return null; if (ok(x + i, y + j)) return [x + i, y + j]; } return null; }
function newPlace() {   // called whenever the cat arrives somewhere
  hero.box = false; hero.dash = hero.glide = null; frozen = 0; flies = []; if (game) stopGame();
  kidAt = save.kid != null ? { i: save.kid, kind: FAMILIES[save.kid][0], x: hero.x, y: hero.y, z: 0, fresh: 1 } : null;
}

// ---------- items ----------
const USABLE = ['yarn', 'lamp', 'box', 'bell', 'hourglass', 'umbrella', 'socks', 'pillow'], KEPT = ['ring', 'mitts', 'pyjamas', 'collar', 'letter'];
const itemIcon = k => k === 'yarn' && save.quest.gold ? 'yarn2' : k;
function useItem() {
  if (hero.cool > 0 || !save.item || hero.dash || hero.glide) return; const [dx, dy] = facing(), k = save.item; if (k !== 'box') hero.box = false;
  if (k === 'yarn') { if (shots.some(s => s.k === 'yarn')) return; const gold = !!save.quest.gold, v = gold ? 300 : 210; hero.cool = .25; sfx.throw(); face('happy', .3); shots.push({ k: 'yarn', gold, x: hero.x + dx * 12, y: hero.y - 10 + dy * 8, vx: dx * v, vy: dy * v, img: gold ? I.yarn2 : I.yarn, life: 4, out: gold ? .8 : .55, r: gold ? 11 : 9, hit: new Set(), spin: 1 }); }
  if (k === 'lamp') { hero.cool = .55; sfx.warm(); for (let i = 0; i < 3; i++) shots.push({ k: 'flame', x: hero.x + dx * 14, y: hero.y - 8 + dy * 8, vx: dx * (90 + i * 40), vy: dy * (90 + i * 40), life: .42, r: 12, hit: new Set(), light: 46 }); }
  if (hero.swim) return k === 'yarn' || k === 'lamp' ? undefined : sfx.no();
  if (k === 'box') { hero.cool = .3; hero.box = !hero.box; sfx.stomp(); fx.dust(hero.x, hero.y, 8, '#d8a868'); }
  if (k === 'bell') { hero.cool = .5; land.phase ^= 1; [0, 4, 9].forEach((n, i) => play('glass', .55, semi(n + 5), i * .06)); hero.ring = .45; for (const o of land.objs) if (o.k === 'post') { o.open = o.c !== land.phase; setSolid(o, !o.open); if (Math.abs(o.x * TL - hero.x) < 200) fx.dust(...mid(o), 3); } }
  if (k === 'hourglass') { if (frozenRest > 0) return sfx.no(); hero.cool = .4; frozen = 5; frozenRest = 8; tone(880, 0, .5, .06, 'sine', 220); flash = .25; }
  if (k === 'umbrella') { hero.cool = 1.1; hero.glide = { t: .92, dx, dy }; sfx.swipe(); tone(300, 0, .5, .04, 'sine', 700); fx.dust(hero.x, hero.y, 6, '#ffffff'); }
  if (k === 'socks') { hero.cool = .95; hero.dash = { t: .55, dx, dy }; sfx.swipe(); sfx.chirp(); face('happy', .6); }
  if (k === 'pillow') nap();
}
// Running and floating take over the legs for a moment. Returns true while they do.
function rush(dt) {
  const d = hero.dash, g = hero.glide;
  if (d) {
    d.t -= dt; fx.dust(hero.x - d.dx * 10, hero.y, 1); if (Math.random() < .5) P(hero.x - d.dx * 12, hero.y - 8, { life: .3, size: 2, col: '#ffffff', fade: 1 }); hero.walk += dt * 12;
    if (!move(hero, d.dx * 250 * dt, d.dy * 250 * dt, has('ring') ? 1 : 0)) { crash(d); hero.dash = null; } else if (d.t <= 0 || mode !== 'play') hero.dash = null; return true;
  }
  if (g) {
    g.t -= dt; let vx = g.dx * 102, vy = g.dy * 102; if (pad.x || pad.y || hero.vx || hero.vy) { vx += (Math.sign(hero.vx) - g.dx) * 24; vy += (Math.sign(hero.vy) - g.dy) * 24; } move(hero, vx * dt, vy * dt, 2);
    if (g.t <= 0) { hero.glide = null; const x = Math.floor(hero.x / TL), y = Math.floor(hero.y / TL); if (land.blocked(x, y, has('ring') ? 1 : 0)) { sfx.no(); fx.spark(hero.x, hero.y, 12, '#ffffff'); [hero.x, hero.y] = hero.last; fx.spark(hero.x, hero.y, 10, '#ffffff'); } else { sfx.tap(); fx.dust(hero.x, hero.y, 5); } } return true;
  } return false;
}
function crash(d) {
  const x = Math.floor((hero.x + d.dx * 16) / TL), y = Math.floor((hero.y + d.dy * 14) / TL); shake = .2; sfx.stomp(); buzz(30); hero.kx = -d.dx * 90; hero.ky = -d.dy * 90; let any1 = false;
  for (const o of land.objs) if (o.k === 'crack' && !o.open && Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2) { openIt(o); any1 = true; fx.leaves(...mid(o), ['#8c7490', '#b8a0bc', '#54405c']); fx.dust(...mid(o), 12, '#b8a0bc'); } if (any1) { sfx.cut(); return keep(); }
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = land.deco[(y + j) * land.w + x + i]; if (!e || !e.solid || e.big || e.shook !== undefined) continue; e.shook = t + .4; fx.leaves(e.x, e.y - 14, ['#5fae58', '#a0e488', '#ffd060']); const z = Math.random(); if (z < .22) drop(e.x, e.y + 8, 'cookie'); else if (z < .5) drop(e.x, e.y + 8, 'heart'); else if (z < .8) drop(e.x, e.y + 8, 'coin'); return; }
}
const openIt = o => { o.open = true; setSolid(o, false); if (!opened(o.id)) save.open.push(o.id); };

// ---------- the paw button ----------
const TOUCH = ['chest', 'npc', 'sign', 'castlegate', 'moongate', 'duckling', 'door', 'bigdoor', 'heavy', 'crack', 'veil', 'post', 'clam', 'sprout', 'glint', 'fountain', 'kid', 'cushion', 'lamp'], ONCE = ['chest', 'clam', 'sprout', 'glint'];
function interact() {   // what the paw button would do instead of a swipe
  if (hero.box || hero.dash || hero.glide || game) return null; const [dx, dy] = facing(), px = hero.x + dx * 18, py = hero.y - 2 + dy * 16; let best = null, bd = 24;
  for (const o of land.objs) { if (o.gone || o.open || !TOUCH.includes(o.k) || (ONCE.includes(o.k) && opened(o.id)) || (o.k === 'post' && has('bell')) || (o.k === 'crack' && has('socks')) || Math.abs(o.x * TL - hero.x) > 60) continue; const d = Math.hypot((o.x + .5) * TL - px, (o.y + .55) * TL - py); if (d < bd) { bd = d; best = o; } }
  if (!best && !grumps.some(g => !g.happy && dist(g, hero) < 50)) for (const g of grumps) if (g.happy && !g.new) { const d = Math.hypot(g.x - px, g.y - py); if (d < 20) best = g; }
  if (!best && land.open && !has('ring') && !hero.swim && helps('penguin')) { const x = Math.floor((hero.x + dx * 20) / TL), y = Math.floor((hero.y + dy * 18) / TL); if (land.at(x, y) === G.water) best = { k: 'freeze', x, y }; }
  return best;
}
const cat = x => talk([['cat', x]]), helper = (kind, then) => { const f = trail.find(q => q.kind === kind); if (f) { f.x = hero.x + facing()[0] * 20; f.y = hero.y + facing()[1] * 18; fx.love(f.x, f.y, 6); } sfx.chirp(); then(); };
function act(o) {
  const [X, Y] = o.k ? mid(o) : [o.x, o.y], need = (kind, no, then) => helps(kind) ? helper(kind, then) : (sfx.no(), cat(no)), reveal = then => { save.open.push(o.id); fx.spark(X, Y, 16); keep(); setTimeout(() => gift(o.gift), 450); if (then) then(); };
  if (!o.k) { fx.love(o.x, o.y, 6); sfx.chirp(); face('happy', 1); if (asleep(o.kind)) return talk([[o.kind, TXT.asleep]]); const own = TXT.after[o.kind]; return talk([[o.kind, own ? own[0] : HAPPY[(o.id.length * 7 + o.id.charCodeAt(o.id.length - 1)) % HAPPY.length]]]); }
  switch (o.k) {
    case 'chest': save.open.push(o.id); setTimeout(() => gift(o.gift), 250); fx.spark(X, Y, 16); sfx.door(); return keep();
    case 'sign': return talk([['', TXT.signs[o.s]]]);
    case 'door': { const n = save.keys[land.name] || 0; if (!n) { sfx.no(); return cat(T.locked); } save.keys[land.name] = n - 1; openIt(o); sfx.door(); sfx.key(); fx.dust(X, Y + 8, 8); keep(); return hud(); }
    case 'bigdoor': if (!save.big[land.name]) { sfx.no(); return cat(T.bigLocked); } openIt(o); sfx.door(); sfx.charm(); fx.spark(X, Y, 20, '#ff8fa8'); return keep();
    case 'heavy': if (!has('mitts')) { sfx.no(); return cat(T.heavyNo); } openIt(o); sfx.stomp(); fx.dust(X, Y + 8, 12, '#a89cb0'); hero.show = { img: decoSprite('heavy', 0), t: .5 }; return keep();
    case 'crack': sfx.no(); return cat(T.crackNo); case 'post': sfx.no(); return cat(T.postNo);
    case 'veil': return need('ghost', T.veilNo, () => { for (const q of land.objs) if (q.k === 'veil' && Math.hypot(q.x - o.x, q.y - o.y) < 3) { openIt(q); fx.spark(...mid(q), 12, '#f0ecff'); } sfx.door(); keep(); });
    case 'glint': return need('hog', T.digNo, () => reveal(() => { o.gone = true; fx.dust(X, Y, 14, '#a87850'); sfx.cut(); }));
    case 'clam': return need('crab', T.clamNo, () => reveal(() => sfx.door())); case 'sprout': return need('cloud', T.sproutNo, () => reveal(() => { fx.drops(X, Y, 20); sfx.splash(); }));
    case 'freeze': return helper('penguin', () => freeze(o));
    case 'castlegate': if (charms() < 3) { sfx.no(); return cat(TXT.gate); } for (const g of land.objs) if (g.k === 'castlegate') { g.open = true; setSolid(g, false); fx.spark(...mid(g), 16, '#ff8fa8'); } save.open.push('castlegate'); sfx.charm(); keep(); return cat(TXT.gateOpen);
    case 'moongate': sfx.no(); return cat(TXT.moongate);
    case 'duckling': o.gone = true; save.ducks.push(o.i); sfx.friend(); fx.love(X, Y + 8, 10); keep(); return talk([['duckling', TXT.duckling[0]]]);
    case 'kid': if (save.kid != null) return talk([['kid' + o.i, TXT.kidOne]]); return talk([['kid' + o.i, TXT.kid], ['cat', fill(TXT.kidHome, N['fam' + o.i])]], () => { o.gone = true; save.kid = o.i; newPlace(); kidAt.x = X; kidAt.y = Y; sfx.friend(); fx.love(X, Y, 10); keep(); });
    case 'cushion': return ask(['A soft cushion. A little nap?', 'En myk pute. En liten lur?'], T.napHere, () => rest());
    case 'lamp': return helps('owl') ? flyMenu() : cat(T.owlNo);
    case 'fountain': return fountain();
    case 'npc': return meet(o);
  }
}
function ask(text, yes, then) { panel(el('p', { style: 'font-size:25px', textContent: tr(text) }), btn(yes, () => { shut(); then(); }, 'big'), btn(T.stopIt, shut)); }
function rest() { mode = 'cut'; face('blink', 3); for (let i = 0; i < 3; i++) setTimeout(() => P(hero.x + 8, hero.y, { z: 40, vz: 14, vx: 6, life: 1.4, img: I.zz }), i * 350); sfx.purr(); setTimeout(() => { wipe = { t: 0, go: () => { save.hp = save.max; if (save.act !== 2) save.time = save.time > 6 && save.time < 19 ? 21.4 : 7.2; mode = 'play'; hud(); keep(); say(save.act === 2 || save.time > 19 ? ['All hearts are back', 'Alle hjertene er tilbake'] : ['Good morning!', 'God morgen!']); } }; }, 1100); }
function fountain() {
  if (save.quest.gold) return cat(TXT.fountain3); if (!has('yarn')) return cat(TXT.fountain);
  ask(TXT.fountain, ['Drop the yarn ball', 'Slipp garnnøstet'], () => { sfx.splash(); fx.drops(hero.x, hero.y - 20, 24); save.quest.gold = 1; setTimeout(() => { sfx.item(); hero.show = { img: I.yarn2, t: 1.8 }; hud(); keep(); cat(TXT.fountain2); }, 500); });
}
function freeze(o) {
  const [dx, dy] = facing(), side = dx ? [0, 1] : [1, 0]; land.iced ||= {}; let n = 0;
  for (let i = 0; i < 7; i++) for (const s of [0, 1]) { const x = o.x + dx * i + side[0] * s, y = o.y + dy * i + side[1] * s, q = y * land.w + x; if (land.at(x, y) === G.water) { land.t[q] = G.ice; land.iced[q] = t + 9 + i * .3; land.chunks.delete((y >> 3) * 512 + (x >> 3)); fx.spark((x + .5) * TL, (y + .5) * TL, 3, '#ffffff'); n++; } } if (n) play('glass', .6, .8);
}
function thaw() { for (const q in land.iced) if (t > land.iced[q]) { const x = q % land.w, y = q / land.w | 0; if (Math.abs(hero.x / TL - x - .5) < 1.3 && Math.abs(hero.y / TL - y - .5) < 1.3) continue; land.t[q] = G.water; delete land.iced[q]; land.chunks.delete((y >> 3) * 512 + (x >> 3)); } }

// ---------- the people in the village ----------
function meet(o) {
  const who = o.who, L = TXT[who], q = save.quest, line = i => talk([[who, L[i][0]]]);
  if (asleep(who)) return talk([[who, who === 'frog' ? TXT.shopSleep : TXT.asleep]], who === 'frog' ? shop : null);
  if (who === 'bunny') { if (!save.met) return firstMeet(); return line(save.act === 3 ? 2 : save.act === 2 ? 3 : charms() > 2 ? 1 : 0); }
  if (who === 'turtle') { q.tip = q.tip === undefined ? 0 : (q.tip + 1) % L.length; return talk([['turtle', L[q.tip]]]); }
  if (who === 'frog') return shop();
  if (who === 'duck') { if (q.duck) return line(3); if (save.ducks.length > 2) { q.duck = 1; return talk([['duck', L[2][0]]], () => gift('crumb')); } return line(save.ducks.length ? 1 : 0); }
  if (who === 'sheep') { if (q.sheep) return line(2); if (save.berries > 5) { q.sheep = 1; save.berries = 0; hud(); return talk([['sheep', L[1][0]]], () => gift('crumb')); } return line(0); }
  if (who.startsWith('fam')) { const i = +who[3], F = TXT.fam; if (save.kids[i]) return talk([[who, F[2][0]]]); if (save.kid === i) { save.kids[i] = 1; save.kid = null; fx.love(...mid(o), 16); kidAt = null; sfx.friend(); keep(); return talk([['kid' + i, ['Home!', 'Hjemme!']], [who, F[1][0]]], () => gift('crumb')); } return talk([[who, F[0][0]], [who, TXT.famWhere[i]]]); }
  if (who === 'gro') return talk([['gro', TXT.race]], () => has('socks') && ask([`${T.best[0]}: ${save.best.race ? save.best.race + ' s' : '-'}`, `${T.best[1]}: ${save.best.race ? save.best.race + ' s' : '-'}`], T.play, () => startGame('race', o)));
  if (who === 'nils') return talk([['nils', has('yarn') ? TXT.yarnGame : TXT.needYarn]], () => has('yarn') && ask([`${T.best[0]}: ${save.best.yarn || '-'}`, `${T.best[1]}: ${save.best.yarn || '-'}`], T.play, () => startGame('yarn', o)));
  if (who === 'mole') return talk([['mole', TXT.dig]], () => ask(['Dig for 10 coins?', 'Grave for 10 mynter?'], T.play, () => { if (save.coins < 10) { sfx.no(); return talk([['mole', TXT.needCoins]]); } save.coins -= 10; hud(); startGame('dig', o); }));
}
const firstMeet = () => talk(TXT.intro, () => { save.met = true; keep(); say(goalText(), 4); });
function gift(k) {
  if (k in OUTFITS) { face('happy', 1.5); if (!save.own.includes(k)) save.own.push(k); save.wear = k; sfx.item(); keep(); return say(['A new outfit!', 'Et nytt antrekk!']); }
  const num = /^([cs])(\d+)$/.exec(k); face('happy', 1.5); hero.show = { img: num ? num[1] === 'c' ? I.coin : I.cookie : I[k] || I.coin, t: 1.6 };
  if (k === 'key') { save.keys[land.name] = (save.keys[land.name] || 0) + 1; sfx.key(); say(T.key); }
  else if (k === 'bigkey') { save.big[land.name] = 1; sfx.item(); say(['The heart key!', 'Hjertenøkkelen!']); }
  else if (num && num[1] === 'c') { save.coins += +num[2]; sfx.item(); say([`${num[2]} coins!`, `${num[2]} mynter!`]); }
  else if (num) { save.snacks = Math.min(9, save.snacks + +num[2]); sfx.item(); say([`${num[2]} snacks!`, `${num[2]} snacks!`]); }
  else if (k === 'crumb') { save.crumbs++; save.found++; sfx.item(); if (save.crumbs > 3) { save.crumbs = 0; save.max = Math.min(40, save.max + 2); save.hp = save.max; hero.show.img = I.cookie; fx.love(hero.x, hero.y, 20); cat(TXT.cookie); } else if (save.found === 1) cat(TXT.crumb); else say([`Cookie crumb ${save.crumbs} of 4`, `Kakesmule ${save.crumbs} av 4`]); }
  else if (k === 'jar') { save.jar = Math.max(0, save.jar); sfx.item(); cat(TXT.jar); }
  else { save.items.push(k); if (USABLE.includes(k)) save.item = k; sfx.item(); cat(TXT[k]); }
  keep(); hud();
}

// ---------- which friends come along, and flying with the owl ----------
function setTeam(kind) {
  const old = save.team.find(id => kindOf(id) === kind); let out = [];
  if (old) { save.team = save.team.filter(id => id !== old); out = [old]; } else { const id = save.friends.find(q => kindOf(q) === kind); if (!id) return; save.team.unshift(id); out = save.team.splice(2); grumps = grumps.filter(g => g.id !== id); }
  for (const id of out) { const s = land.spawns.find(q => q.id === id), o = trail.find(q => q.id === id); if (s) grumps.push({ ...s, x: o ? o.x : hero.x, y: o ? o.y : hero.y, hx: (s.x + .5) * TL, hy: (s.y + .7) * TL, happy: true, t: 0, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0 }); }
  trail = save.team.map((id, i) => trail.find(q => q.id === id) || { id, kind: kindOf(id), x: hero.x, y: hero.y, cd: 2 + i, flip: false, z: 0 }); keep();
}
function flyMenu() {
  panel(el('h2', { textContent: tr(T.fly) }), ...POSTS.filter(p => save.posts.includes(p[0])).map(([id]) => btn(POSTN[id], () => { shut(); const o = land.objs.find(q => q.k === 'lamp' && q.id === id), s = nearFree(land, o.x, o.y + 1, 5, (x, y) => land.reach[y * land.w + x] && free(land, x, y)) || [o.x, o.y + 1]; sfx.chirp(); mode = 'cut'; for (let i = 0; i < 20; i++) P(hero.x + rnd(-14, 14), hero.y, { z: rnd(0, 30), vz: rnd(20, 70), life: 1, size: 3, col: '#e8c898', spin: 1 }); travel(land.name, s[0] + .5, s[1] + .6, () => { mode = 'play'; }); })), btn(T.stopIt, shut));
}

// ---------- naps: the same spot in the other world ----------
function nap() {
  if (!land.open) { sfx.no(); return cat(TXT.noNap); } const to = land.name === 'world' ? 'dream' : 'world', l = lands[to] ||= makeLand(to), ok = to === 'world' && has('ring') ? l.reachWet : l.reach;
  const s = nearFree(l, Math.floor(hero.x / TL), Math.floor(hero.y / TL), 4, (x, y) => ok[y * l.w + x] && !l.solid[y * l.w + x]); if (!s) { sfx.no(); return cat(TXT.noNap2); }
  mode = 'cut'; hero.nap = 1; face('blink', 9); sfx.purr(); hero.dir = 'down'; for (let i = 0; i < 4; i++) setTimeout(() => P(hero.x + 8, hero.y, { z: 40, vz: 14, vx: 6, life: 1.4, img: I.zz }), i * 260);
  setTimeout(() => travel(to, s[0] + .5, s[1] + .6, () => { mode = 'play'; hero.nap = 0; hero.faceT = 0; flash = .8; fx.spark(hero.x, hero.y, 24, '#e0d0ff'); if (to === 'dream' && !save.quest.dreamt) { save.quest.dreamt = 1; keep(); setTimeout(() => talk(TXT.firstDream), 900); } }), 1000);
}
const goOut = () => { const to = outOf(land.name), w = (lands[to] ||= makeLand(to)).objs.find(q => q.k === 'warp' && q.to === land.name); travel(to, w.x + .5, w.y + 1.9); };
function restAt() { let best = [TOWN[0], TOWN[1] + 5], bd = 1e9; for (const o of land.objs) if (o.k === 'lamp' && save.posts.includes(o.id)) { const d = Math.hypot(o.x - hero.x / TL, o.y - hero.y / TL), s = d < bd && nearFree(land, o.x, o.y + 1, 5, (x, y) => land.reach[y * land.w + x] && free(land, x, y)); if (s) { bd = d; best = s; } } return { x: best[0] + .5, y: best[1] + .6 }; }
function kidLost() { if (save.kid == null) return; const o = lands.world && lands.world.objs.find(q => q.k === 'kid' && q.i === save.kid); if (o) o.gone = false; save.kid = null; kidAt = null; setTimeout(() => say(TXT.kidBack, 4), 1500); }

// ---------- every step: posts, owls that watch, clocks, fireflies, little ones ----------
function stepQuests(dt) {
  if (frozen > 0) frozen -= dt; if (frozenRest > 0) frozenRest -= dt; if (hero.grace > 0) hero.grace -= dt; if (land.iced) thaw(); if (mode !== 'play' || wipe) return;
  const tx = Math.floor(hero.x / TL), ty = Math.floor(hero.y / TL), moving = Math.hypot(hero.vx || 0, hero.vy || 0) > 8 || hero.dash;
  if (!hero.glide && free(land, tx, ty, 0)) hero.last = [hero.x, hero.y];
  if (land.dark) {
    const rm = land.rooms[room]; land.eyes = frozen > 0 ? land.eyes : ((land.eyes || 0) + dt) % 3.7;
    if (rm && rm.watch && land.eyes > 1.95 && !(hero.grace > 0) && frozen <= 0 && Math.hypot(hero.x - hero.entry[0], hero.y - hero.entry[1]) > 46 && !(hero.box && !moving)) { const lx = hero.x / 264 % 1, ly = hero.y / 264 % 1; if (lx > .1 && lx < .9 && ly > .1 && ly < .9) { sfx.shoot(); shake = .2; fx.spark(hero.x, hero.y, 16, '#ffe070'); const e = hero.entry; say(TXT.caught, 3.4); wipe = { t: .4, go: () => { [hero.x, hero.y] = e; hero.box = false; hero.grace = 1.6; aim(true); } }; } }
    if (land.timer > 0) { if (frozen <= 0) land.timer -= dt; if ((t * 6 | 0) !== ((t - dt) * 6 | 0)) sfx.tap(); } for (const o of land.objs) if (o.k === 'gate' && o.by === 'timer' && !opened(o.id)) { const on = land.timer > 0 && land.timerRoom === o.room; if (on && !o.open) { o.open = true; setSolid(o, false); } else if (!on && o.open && (Math.abs(tx - o.x) > 0 || Math.abs(ty - o.y) > 0)) { o.open = false; setSolid(o, true); sfx.door(); } }
  } else {
    if (!save.met && land.name === 'world') { const m = land.objs.find(q => q.who === 'bunny'); if (Math.hypot(m.x - tx, m.y - ty) < 3.6) return firstMeet(); }
    for (const o of land.objs) { if (Math.abs(o.x - tx) > 2 || Math.abs(o.y - ty) > 2) continue;
      if (o.k === 'lamp' && !save.posts.includes(o.id)) { save.posts.push(o.id); sfx.key(); fx.spark(...mid(o), 20, '#ffe890'); say([`Lamp post: ${POSTN[o.id][0]}`, `Lykt: ${POSTN[o.id][1]}`]); keep(); }
      if (o.k === 'wish' && !o.gone && Math.hypot((o.x + .5) * TL - hero.x, (o.y + .5) * TL - hero.y) < 30) { o.gone = true; save.wish[o.kind] = 1; sfx.friend(); fx.love(...mid(o), 14); keep(); const a = MEET[o.kind].acts[0][0], K = KIND[o.kind]; talk([[o.kind, [`${K[0]} is dreaming: "${a[0]}." Now you know what it wishes for.`, `${K[1]} drømmer: «${a[1]}.» Nå vet du hva den ønsker seg.`]]]); }
    }
    const night = land.name === 'world' && save.jar >= 0 && (save.time > 20 || save.time < 5 || helps('midge')) && !inTown(); if (night && flies.length < 3 && Math.random() < dt * .5) flies.push({ x: hero.x + rnd(-120, 120), y: hero.y + rnd(-140, 140), p: rnd(0, 9), a: rnd(0, 6) });
    for (const f of flies) { f.a += rnd(-2, 2) * dt * 3; f.x += Math.cos(f.a) * 22 * dt; f.y += Math.sin(f.a) * 18 * dt; if (Math.hypot(f.x - hero.x, f.y - hero.y) < (hero.swing > 0 ? 34 : 13)) { f.got = 1; if (save.jar < 4) { save.jar++; sfx.coin(); sfx.friend(); fx.spark(f.x, f.y, 12, '#e8ff90'); say([`Fireflies: ${save.jar} of 4`, `Ildfluer: ${save.jar} av 4`]); hud(); keep(); } else if (!save.quest.jarFull) { save.quest.jarFull = 1; say(TXT.jarFull); } } } flies = flies.filter(f => !f.got && Math.hypot(f.x - hero.x, f.y - hero.y) < 260 && night);
  }
  if (kidAt) { if (kidAt.fresh) { kidAt.x = hero.x; kidAt.y = hero.y; kidAt.fresh = 0; } const p = path[Math.max(0, path.length - 14)] || [hero.x, hero.y], dx = p[0] - kidAt.x, dy = p[1] - kidAt.y, d = Math.hypot(dx, dy); if (d > 3) { const v = Math.min(d, (d > 60 ? 260 : 118) * dt); kidAt.x += dx / d * v; kidAt.y += dy / d * v; if (Math.abs(dx) > 2) kidAt.flip = dx > 0; kidAt.z = Math.abs(Math.sin(t * 11)) * 5; } else kidAt.z = 0; }
  hero.bake = (hero.bake || 0) + dt; if (hero.bake > 90) { hero.bake = 0; if (helps('cupcake') && save.snacks < 4) { save.snacks++; sfx.item(); hero.show = { img: I.cookie, t: 1.4 }; say(['Your cupcake friend baked you a snack!', 'Muffinsvennen din bakte en snack til deg!']); } if (helps('moth') && land.name === 'dream' && save.hp < save.max) { save.hp = Math.min(save.max, save.hp + 2); sfx.heart(); hud(); } }
  if (game) stepGame(dt);
}

// ---------- three games in Purrville ----------
function startGame(k, o) {
  const [x, y] = mid(o); game = { k, t: { race: 26, dig: 20, yarn: 25 }[k], all: 0, who: o.who, list: [], n: 0, back: [x, y + 26] }; sfx.item(); hero.box = false;
  if (k === 'race') { const ring = [[8, 10], [-3, 14], [-15, 8], [-16, -3], [-6, -11], [8, -10], [14, 0]]; for (const [i, j] of ring) { const s = nearFree(land, TOWN[0] + i, TOWN[1] + j, 7, (a, b) => land.reach[b * land.w + a] && free(land, a, b)); if (s) game.list.push({ x: (s[0] + .5) * TL, y: (s[1] + .8) * TL }); } save.item = 'socks'; }
  if (k === 'dig') { const d = land.dig, r = () => Math.random(); hero.x = (d.x + d.w / 2) * TL; hero.y = (d.y + d.h / 2) * TL; const cells = []; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) cells.push([d.x + i, d.y + j]); cells.sort(() => r() - .5); game.prize = cells[0]; game.coins = cells.slice(1, 17); }
  if (k === 'yarn') { save.item = 'yarn'; nextTarget(); } hud(); say(['Go!', 'Kjør!'], 1); showClock();
}
function nextTarget() { for (let k = 0; k < 60; k++) { const a = Math.random() * 4 | 0, d = rnd(48, 92), [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][a], x = hero.x + dx * d + rnd(-26, 26) * Math.abs(dy), y = hero.y + dy * d + rnd(-26, 26) * Math.abs(dx); if (free(land, Math.floor(x / TL), Math.floor(y / TL)) || k > 58) { game.list = [{ x, y, t: 0 }]; fx.dust(x, y, 6); return; } } }
function hitTarget(o) { o.hit = 1; game.n++; sfx.friend(); fx.spark(o.x, o.y, 16, '#ff8fa8'); if (game.n > 7) return endGame(true); game.wait = .16; }
function digHere() { const d = land.dig, [dx, dy] = facing(), x = Math.floor((hero.x + dx * 12) / TL), y = Math.floor((hero.y + dy * 12) / TL); if (x < d.x || y < d.y || x >= d.x + d.w || y >= d.y + d.h || game.list.some(q => q.tx === x && q.ty === y)) return; const c = [(x + .5) * TL, (y + .5) * TL]; game.list.push({ tx: x, ty: y }); fx.dust(...c, 8, '#8a5a38'); sfx.cut(); if (game.prize[0] === x && game.prize[1] === y) { game.won = true; fx.spark(...c, 24, '#ffe890'); sfx.friend(); return endGame(true); } if (game.coins.some(q => q[0] === x && q[1] === y)) { save.coins++; sfx.coin(); fx.spark(...c, 6); hud(); } }
function stepGame(dt) {
  const g = game; g.t -= dt; g.all += dt; showClock();
  if (g.k === 'race') { const f = g.list[g.n]; if (Math.hypot(f.x - hero.x, f.y - hero.y) < 30) { g.n++; sfx.key(); fx.spark(f.x, f.y, 14, '#ff8fa8'); if (g.n >= g.list.length) return endGame(true); } }
  if (g.k === 'dig') { const d = land.dig; hero.x = Math.max(d.x * TL + 4, Math.min((d.x + d.w) * TL - 4, hero.x)); hero.y = Math.max(d.y * TL + 6, Math.min((d.y + d.h) * TL - 2, hero.y)); }
  if (g.wait > 0 && (g.wait -= dt) <= 0) nextTarget();
  if (g.k === 'yarn' && Math.hypot(hero.x - g.back[0], hero.y - g.back[1]) > 90) { const a = Math.atan2(g.back[1] - hero.y, g.back[0] - hero.x); hero.kx = Math.cos(a) * 120; hero.ky = Math.sin(a) * 120; }
  if (g.t <= 0) endGame(false);
}
function stopGame() { game = null; $('clock').hidden = true; }
const showClock = () => { const g = game, c = $('clock'); c.hidden = false; c.textContent = `${Math.max(0, Math.ceil(g.t))} s` + (g.k === 'dig' ? '' : `   ${g.n}/${g.k === 'race' ? g.list.length : 8}`); };
function endGame(won) {
  const g = game, first = !save.quest['won' + g.k], sec = Math.round(g.all * 10) / 10; stopGame(); hero.dash = null; if (won && (!save.best[g.k] || sec < save.best[g.k])) save.best[g.k] = sec; keep();
  if (!won) { sfx.sad(); return talk([[g.who, TXT.gameLost]]); } sfx.charm(); for (let i = 0; i < 30; i++) fx.confetti(hero.x + rnd(-60, 60), hero.y + rnd(-40, 40));
  if (!first) return talk([[g.who, TXT.gameWon2]], () => gift('c20')); save.quest['won' + g.k] = 1; talk([[g.who, TXT.gameWon]], () => { gift({ race: 'racer', dig: 'helmet', yarn: 'star' }[g.k]); setTimeout(() => gift('crumb'), 1500); });
}
function drawGame(put, X, Y) {
  if (!game) return; if (game.k === 'race') game.list.forEach((f, i) => { if (i >= game.n) put(decoSprite('flag', 0), f.x, f.y, { sq: i === game.n ? Math.sin(t * 8) * .08 : 0, alpha: i === game.n ? 1 : .55 }); });
  if (game.k === 'race' && game.list[game.n]) { const f = game.list[game.n], a = Math.atan2(f.y - hero.y, f.x - hero.x), d = Math.hypot(f.y - hero.y, f.x - hero.x); if (d > 80) for (let i = 0; i < 3; i++) put(I.love, hero.x + Math.cos(a) * (34 + i * 9 + t * 20 % 9), hero.y + Math.sin(a) * (34 + i * 9 + t * 20 % 9), { flat: 1 }); }
  if (game.k === 'dig') for (const q of game.list) { ctx.fillStyle = '#6a4028'; ctx.fillRect(X(q.tx * TL + 4), Y(q.ty * TL + 6), 16, 13); ctx.fillStyle = '#4e2a1c'; ctx.fillRect(X(q.tx * TL + 6), Y(q.ty * TL + 6), 12, 6); }
  if (game.k === 'yarn') for (const o of game.list) if (!o.hit) put(decoSprite('target', 0), o.x, o.y + 12, { sq: Math.sin(t * 6) * .04 });
}

// ---------- the big grumps and the story ----------
function meetBoss(o) { if (mode !== 'play' || wipe || hero.calm > 0) return; o.met = true; sfx.thunder(); shake = .4; hero.box = false; hero.dir = 'up'; talk(TXT[o.kind + 'In'], () => encounter({ kind: o.kind, x: (o.x + .5) * TL, y: (o.y + 1) * TL, o })); }
function bossFriend(k) {
  mode = 'cut'; hero.dir = 'up'; const o = land.objs.find(q => q.k === 'boss'), from = land.name; o.calm = true; fx.love((o.x + .5) * TL, (o.y + 1) * TL, 24); songNext = k === 'nova' ? 'lullaby' : 'village';
  setTimeout(() => { mode = 'play'; talk(TXT[k + 'Out'], () => {
    if (!save.bosses.includes(k)) { save.bosses.push(k); if (k !== 'nova') save.max = Math.min(40, save.max + 2); } save.hp = save.max; keep(); hud(); NIGHTMARES.includes(k) ? lullaby(notes()) : sfx.charm(); hero.show = { img: k === 'king' ? I.letter : NIGHTMARES.includes(k) ? I.note : k === 'nova' ? I.love : I.charm, t: 2.4 }; fx.spark(hero.x, hero.y - 20, 24, '#ffd9e0'); mode = 'cut';
    setTimeout(() => { mode = 'play'; for (const n of ['world', 'dream']) if (lands[n]) lands[n].chunks.clear(); if (k === 'king') return startParty(); if (k === 'nova') return morning();
      const to = outOf(from), l = lands[to] ||= makeLand(to), w = l.objs.find(q => q.k === 'warp' && q.to === from); if (notes() > 6) for (const g of l.objs) if (g.k === 'moongate' && !g.open) { g.open = true; if (l.ready) setSolid2(l, g); }
      travel(to, w.x + .5, w.y + 1.9, () => { flash = 1; hero.calm = 6; say(['The colours are back!', 'Fargene er tilbake!'], 4); if (notes() > 6) setTimeout(() => talk(TXT.allNotes, () => chapter(2)), 1600); }); }, 2300);
  }); }, 1100);
}
const setSolid2 = (l, o) => { const was = land; land = l; setSolid(o, false); land = was; };
const SONG = [67, 72, 76, 74, 72, 69, 67], lullaby = n => SONG.slice(0, n).forEach((m, i) => { tone(hz(m), i * .32, .6, .07, 'triangle'); tone(hz(m + 12), i * .32, .5, .025, 'sine'); });
function dancers() {
  party = 1; flash = 1; const [cx, cy] = [TOWN[0] + .5, TOWN[1] + 4]; Object.keys(KIND).slice(0, 12).forEach((k, i) => { const a = i / 12 * TAU, x = (cx + Math.cos(a) * 4.2) * TL, y = (cy + Math.sin(a) * 3.4) * TL; grumps.push({ id: 'party' + i, kind: k, x, y, hx: x, hy: y, happy: true, dance: i, t: 0, st: 'idle', vx: 0, vy: 0, z: 0, stun: 0, kx: 0, ky: 0 }); });
  for (const [k, dx] of [['king', 1.6], ['nova', -1.6]]) { const g = grumps.find(q => q.id === k); if (g) { g.x = g.hx = (cx + dx) * TL; g.y = g.hy = (cy + .3) * TL; g.dance = 3; } } where();
}
function startParty() {
  save.won = true; if (save.act < 2) save.time = 21; keep(); travel('world', TOWN[0] + .5, TOWN[1] + 4.6, () => { dancers(); talk(TXT.party, () => { mode = 'cut'; songNext = 'lullaby'; setTimeout(() => { wipe = { t: 0, go: () => { save.act = 2; party = 0; keep(); enter('world', TOWN[0] + .5, TOWN[1] + 4.6); for (const g of grumps) if (g.guest) g.st = 'nap'; mode = 'cut'; hud(); setTimeout(() => { mode = 'play'; chapter(1, () => talk(TXT.slept, () => gift('pillow'))); }, 900); } }; }, 1600); }); });
}
function morning() {
  save.act = 3; save.time = 7; keep(); travel('world', TOWN[0] + .5, TOWN[1] + 4.6, () => { dancers(); gift('nightcap'); setTimeout(() => talk(TXT.party2, () => setTimeout(credits, 2500)), 1200); });
}
function chapter(i, then) { const c = $('chapter'), [a, b] = tr(TXT.chapter[i]).split('\n'); c.replaceChildren(el('small', { textContent: a }), el('b', { textContent: b })); c.hidden = false; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); mode = 'cut'; lullaby(2 + i * 2); setTimeout(() => { c.hidden = true; mode = 'play'; if (then) then(); }, 3300); }

// ---------- how the new things look ----------
function drawThing(o, x, y, put, lights, blockers, X, Y) {
  const s = (k, dy = 0, e) => put(decoSprite(k, 0), x, y + dy, e), glowy = (col, r = 44) => lights.push({ x, y: y - 12, r, col });
  switch (o.k) {
    case 'heavy': case 'crack': case 'bigdoor': case 'veil': if (!o.open) s(o.k); break;
    case 'post': s((o.open ? 'low' : 'post') + o.c, 0, o.open ? { flat: 1 } : {}); break;
    case 'timer': { const on = land.timer > 0 && land.timerRoom === o.room; s('timer' + +on, -1); glowy(on ? '#f0c060' : '#706090', 40); break; }
    case 'watch': { const on = land.eyes > 1.85; s('watch' + +on, -1, land.eyes > 1.45 && !on ? { shake: 1 } : {}); if (on) glowy('#f0d060', 96); break; }
    case 'cushion': s('cushion', -14, { flat: 1, z: -16 }); break;
    case 'glint': s('glint', -4, { flat: 1, alpha: .5 + Math.sin(t * 4) * .4 }); if (Math.random() < .03) fx.spark(x, y - 6, 1, '#ffe890'); break;
    case 'clam': s('clam', 0, { alpha: opened(o.id) ? .6 : 1 }); break; case 'sprout': s(opened(o.id) ? 'bloom' : 'sprout'); break;
    case 'lamp': { const on = save.posts.includes(o.id); s('lamp'); if (on) { lights.push({ x, y: y - 26, r: 92, col: '#f0c078' }); if (Math.random() < .03) P(x, y, { z: 36, vz: 10, life: 1, size: 1, col: '#ffe890', hot: 1 }); } break; }
    case 'wish': { const b = Math.sin(t * 2 + o.x) * 3; put(bubbleOf(o.kind), x, y, { z: 12 + b, alpha: .92 }); glowy('#c8a0f0', 60); break; }
    case 'kid': put(creature(o.kind, 'calm', .4), x, y - 4, { z: Math.abs(Math.sin(t * 5)) * 3 }); if (Math.random() < .012) P(x, y, { z: 24, vz: 12, life: .8, img: I.bang }); break;
    case 'moongate': if (!o.open && Math.random() < .05) P(x, y, { z: 4, vz: 20, life: 1.4, size: 2, col: '#fff8d8', hot: 1 }); break;
  }
}
const bubbleOf = kind => once('wish' + kind, () => { const c = canvas(48, 50), g = c.getContext('2d'); g.drawImage(art(48, 50, ['#f4ecff', '#c8b8ff', '#ffffff'], d => { d.c(8, 46, 2, '#f4ecff', 3); d.c(14, 41, 3, '#f4ecff', 3); d.p('M8 34C-1 28 3 14 12 14C14 3 32 2 35 11C46 11 49 26 41 32C36 40 14 40 8 34Z', '#f4ecff', 4.4); }), 0, 0); const m = creature(kind, 'happy', .42); g.drawImage(m, 24 - (m.width >> 1), 34 - m.height); g.drawImage(I.love, 33, 8); return c; });
function drawFall(tx, ty, X, Y) {
  for (let i = 0; i < 6; i++) { const h = Math.floor(t * (54 + i * 9) + i * 17 + tx * 31 + ty * 24) % 24; ctx.fillStyle = i & 1 ? '#ffffff' : '#a8dcf4'; ctx.fillRect(X(tx * TL + 2 + i * 4), Y(ty * TL + h), 2, Math.min(7, 24 - h)); }
  if (land.at(tx, ty + 1) !== G.fall) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) ctx.fillRect(X(tx * TL + i * 4), Y((ty + 1) * TL + Math.round(Math.sin(t * 8 + i * 2 + tx) * 2)), 4, 3); if (Math.random() < .12) P((tx + Math.random()) * TL, (ty + 1) * TL + 4, { z: 2, vz: rnd(14, 30), vx: rnd(-10, 10), life: rnd(.6, 1.2), size: 3, col: '#e8f8ff', fade: 1 }); }
}
