// ---------- words on the screen ----------
for (const e of document.querySelectorAll('i[data-icon]')) e.style.backgroundImage = `url(${I[e.dataset.icon].toDataURL()})`;
const urls = {}, url = k => urls[k] ||= `url(${I[k].toDataURL()})`;
function hud() {
  const h = $('hearts'), n = save.max / 2; while (h.children.length < n) h.append(document.createElement('i')); while (h.children.length > n) h.lastChild.remove(); [...h.children].forEach((e, i) => { e.style.backgroundImage = url(save.hp >= i * 2 + 2 ? 'heart' : save.hp > i * 2 ? 'half' : 'empty'); });
  $('coins').textContent = save.coins; const k = save.keys[save.map] || 0; $('keys').textContent = k; $('keyBox').hidden = !(save.map in PLAN || save.map in ROOMS); h.classList.toggle('many', n > 8); $('jarBox').hidden = save.jar < 0; $('jars').textContent = save.jar; $('berries').textContent = Math.min(6, save.berries) + '/6'; $('berryBox').hidden = !save.berries || !!save.quest.sheep;
  $('bItem').hidden = !save.item; if (save.item) $('bItem').firstElementChild.style.backgroundImage = url(itemIcon(save.item));
}
let lines = [], after = null, typed = 0, full = '', lastWho = '';
function talk(list, then) { if (!list || !list.length) return then && then(); lines = list.map(l => [...l]); after = then || null; mode = 'talk'; pad.a = false; hero.hold = 0; $('pads').style.visibility = 'hidden'; nextLine(); }
function nextLine() {
  const l = lines.shift(), box = $('talk'); if (!l) { box.hidden = true; $('pads').style.visibility = ''; mode = 'play'; talked = t; const f = after; after = null; if (f) f(); return; }
  box.hidden = false; const [who, text] = l; full = tr(text); typed = 0; lastWho = who; $('says').textContent = ''; $('who').textContent = tr(N[who] || KIND[who] || ''); $('face').style.display = who ? '' : 'none';
  if (who) { const g = $('face').getContext('2d'); g.clearRect(0, 0, 128, 128); const sad = bossMad(who) && !land.objs.some(o => o.k === 'boss' && o.calm); const f = who === 'voice' ? 'nova' : FACEOF[who] || who; g.drawImage(who === 'cat' ? catSprite(128, 'down', 0, 'happy', save.wear) : creature(f, asleep(who) ? 'happy' : sad ? 'grumpy' : party || save.act > 2 ? 'happy' : 'calm', 2), 0, 0); if (who === 'voice') { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4c4488'; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'source-over'; } }
}
let talked = -9; const BUZZ = { bear: 130, king: 110, yeti: 150, octo: 260, bunny: 520, turtle: 200, frog: 300, sheep: 420, duck: 480, duckling: 900, voice: 620, nova: 600, jack: 640, dough: 160, gloop: 120, sphinx: 330, dragon: 100, whale: 80, golem: 90, gro: 240, nils: 380, mole: 210, kid0: 820, kid1: 860, kid2: 800, kid3: 840 };
function type(dt) { if ((mode !== 'talk' && mode !== 'battle') || typed >= full.length) return; const a = typed | 0; typed += dt * 46; if ((typed | 0) !== a) { $(mode === 'battle' ? 'btext' : 'says').textContent = full.slice(0, typed | 0); if ((typed | 0) % 3 === 0) sfx.talk((BUZZ[lastWho] || 440) * (1 + Math.random() * .2)); } }
const onward = () => { if (typed < full.length) { typed = full.length; $('says').textContent = full; } else { sfx.tap(); nextLine(); } };
$('talk').addEventListener('pointerdown', e => { e.preventDefault(); audio(); onward(); });

// ---------- panels ----------
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const icon = k => { const i = el('i'); i.dataset.icon = k; i.style.backgroundImage = url(k); return i; };
const pic = (im, w = 64) => { const c = canvas(w, w), g = c.getContext('2d'); g.drawImage(im, Math.round((w - im.width) / 2), w - im.height); return c; };
const btn = (text, fn, cls = 'big alt') => el('button', { className: cls, textContent: tr(text), onclick: () => { audio(); sfx.tap(); fn(); } });
function panel(...kids) { mode = 'panel'; pad.x = pad.y = 0; $('card').replaceChildren(...kids); $('panel').hidden = false; }
function shut() { $('panel').hidden = true; mode = 'play'; keep(); hud(); }
let tab = 'map';
function menu(k = tab) {
  tab = k; const tabs = el('div', { className: 'tabs' }, ...['map', 'friends', 'bag', 'wear', 'opts'].map(n => { const b = btn(T[n], () => menu(n), n === k ? 'on' : ''); return b; })), body = el('div', { style: 'width:100%;display:flex;flex-direction:column;align-items:center;gap:10px' });
  if (k === 'map') { body.append(mapPic(), el('p', { textContent: `${tr(T.goal)}: ${tr(goalText())}` }), el('div', { className: 'row' }, ...(save.act > 1 ? NIGHTMARES : CHARMS).map(b => { const i = icon(save.act > 1 ? 'note' : 'charm'); i.style.width = i.style.height = save.act > 1 ? '34px' : '46px'; if (!save.bosses.includes(b)) i.style.filter = 'brightness(0) opacity(.2)'; return i; })), el('div', { className: 'row' }, icon('crumb'), el('span', { textContent: `${tr(T.crumbs)}: ${save.found}/24` }))); }
  if (k === 'bag') body.append(bagList());
  if (k === 'friends') { const met = {}; for (const id of save.friends) { const q = kindOf(id); met[q] = (met[q] || 0) + 1; } for (const b of save.bosses) met[b] = 1; body.append(el('p', { textContent: `${tr(T.fullMap)}: ${save.friends.length + save.bosses.length}/${total()}` }), el('p', { className: 'key', textContent: tr(T.bring) }), ...save.team.map(id => el('p', { className: 'key', textContent: `${tr(KIND[kindOf(id)])}: ${tr(SKILL[kindOf(id)])}` })), el('div', { className: 'grid' }, ...Object.keys(KIND).filter(q => met[q] || q in SKILL || !NIGHTMARES.concat('nova').includes(q)).map(q => { const can = met[q] && q in SKILL, e = el(can ? 'button' : 'div', { className: (met[q] ? '' : 'no') + (helps(q) ? ' on' : '') }, pic(creature(q, met[q] ? 'happy' : 'grumpy', .9)), el('span', { textContent: met[q] ? tr(KIND[q]) : '???' }), el('small', { textContent: met[q] ? '× ' + met[q] : '' })); if (can) e.onclick = () => { audio(); sfx.chirp(); setTeam(q); menu(k); }; return e; }))); }
  if (k === 'wear') body.append(wardrobe(false));
  if (k === 'opts') { const sw = (name, key) => btn([`${T[name][0]}: ${T[opt[key] ? 'on' : 'off'][0]}`, `${T[name][1]}: ${T[opt[key] ? 'on' : 'off'][1]}`], () => { opt[key] = !opt[key]; apply(); menu(k); }); body.append(btn([`${T.diff[0]}: ${diff().name[0]}`, `${T.diff[1]}: ${diff().name[1]}`], () => { save.diff = ((save.diff ?? 0) + 1) % 3; keep(); menu(k); }), el('p', { className: 'key', textContent: tr(diff().text) }), sw('snd', 'snd'), sw('retro', 'retro'), sw('light', 'light'), btn(T.lang, () => { NB = !NB; opt.nb = NB; apply(); menu(k); }), btn(T.home, () => { keep(); $('panel').hidden = true; openTitle(); }), el('p', { className: 'key', textContent: tr(['Hold the item button to choose between your things. Keyboard: arrows to walk, Z paw (hold for a big meow), X item, C change item, Esc menu', 'Hold inne tingknappen for å velge blant tingene dine. Tastatur: piler for å gå, Z pote (hold for stort mjau), X ting, C bytt ting, Esc meny']) }), el('p', { textContent: tr(stored ? T.saved : T.lost) })); }
  panel(el('h2', { textContent: tr(T.paused) }), tabs, body, btn(T.close, shut, 'big'));
}
const total = () => 12 + PLACES.reduce((n, k) => n + (lands[k] ||= makeLand(k)).spawns.length, 0);
function bagList() {
  const row = (k, im, text, on, fn) => { const e = el(fn ? 'button' : 'div', { className: on ? 'on' : '' }, icon(im), el('span', { textContent: tr(text) })); if (fn) e.onclick = () => { audio(); sfx.tap(); fn(); }; return e; }, own = [...USABLE, ...KEPT].filter(has);
  return el('div', { className: 'bag2' }, ...(own.length ? own.map(k => row(k, itemIcon(k), k === 'yarn' && save.quest.gold ? ['Golden yarn ball! It flies twice as far.', 'Gyllent garnnøste! Det flyr dobbelt så langt.'] : TXT[k], save.item === k, USABLE.includes(k) ? () => { save.item = k; shut(); } : null)) : [el('p', { textContent: tr(['Nothing yet. The dungeons hide useful things.', 'Ingenting ennå. Det er gjemt nyttige ting i hulene.']) })]), ...(save.jar >= 0 ? [row('jar', 'jar', [`Firefly jar: ${save.jar} of 4. ${TXT.jar[0].split('! ')[1]}`, `Ildflueglass: ${save.jar} av 4. ${TXT.jar[1].split('! ')[1]}`])] : []));
}
function mapPic() {
  const spot = ['world', 'dream'].includes(save.map) ? save.map : outOf(save.map), dream = spot === 'dream', m = lands[spot] ||= makeLand(spot), S = 512, c = canvas(256, 256), g = c.getContext('2d'), im = g.createImageData(256, 256), px = new Uint32Array(im.data.buffer);
  for (let q = 0; q < px.length; q++) { const d = m.deco[q], r = REGIONS[m.reg[q]], l = lutFor('', isGrey(r, dream), dream), k = m.t[q]; px[q] = l[k * 8 + (d && d.solid ? 0 : k === G.cliff ? 1 : Math.min(5, 2 + ((q ^ q >> 8) & 1) + (m.lev[q] > 1 ? 1 : 0) + (m.lev[q] > 3 ? 1 : 0)))]; } g.putImageData(im, 0, 0);
  const o = el('canvas', { className: 'mapc', width: S, height: S }), G2 = o.getContext('2d'); G2.imageSmoothingEnabled = false; G2.drawImage(c, 0, 0, S, S); const at = (img, x, y) => G2.drawImage(img, Math.round(x * 2 - img.width / 2), Math.round(y * 2 - img.height / 2)), dot = (x, y, col) => { G2.fillStyle = INK; G2.fillRect(x * 2 - 4, y * 2 - 4, 10, 10); G2.fillStyle = col; G2.fillRect(x * 2 - 2, y * 2 - 2, 6, 6); };
  { const h = decoSprite('house', 0); G2.drawImage(h, TOWN[0] * 2 - 20, TOWN[1] * 2 - 24, h.width >> 1, h.height >> 1); }
  for (const e of m.objs) { if (e.k === 'lamp' && save.posts.includes(e.id)) dot(e.x, e.y, '#ffe890'); if (e.k === 'chest' && opened(e.id)) dot(e.x, e.y, '#c08850'); if (e.k === 'npc' && e.who.startsWith('fam')) at(creature(e.kind, save.kids[e.who[3]] ? 'happy' : 'calm', .42), e.x, e.y); }
  for (const [k, w] of dream ? NIGHTMARES.concat('nova').map(b => [b, Object.keys(PLAN).find(n => PLAN[n].boss === b)]) : [['bear', 'den'], ['octo', 'cave'], ['yeti', 'ice'], ['king', 'castle']]) { const e = m.objs.find(q => q.to === w); at(creature(k, save.bosses.includes(k) ? 'happy' : 'grumpy', .62), e.x, e.y); }
  const w = m.objs.find(q => q.to === save.map), x = w ? w.x : hero.x / TL, y = w ? w.y + 4 : hero.y / TL; at(catSprite(CG, 'down', 0, 'happy', save.wear), x, y - 5); return o;
}
function wardrobe(sell) {
  return el('div', { className: 'grid' }, ...Object.keys(OUTFITS).filter(k => sell ? OUTFITS[k].cost > 0 : save.own.includes(k)).map(k => { const own = save.own.includes(k), on = save.wear === k, cost = OUTFITS[k].cost, b = el('button', { className: on ? 'on' : '', onclick: () => { audio(); if (own) { save.wear = on ? 'none' : k; sfx.chirp(); } else if (save.coins >= cost) { save.coins -= cost; save.own.push(k); save.wear = k; sfx.buy(); } else return sfx.no(); keep(); hud(); sell ? shop() : menu('wear'); } }, pic(catSprite(CG, 'down', 0, 'happy', k), 48), el('span', { textContent: tr({ none: ['Nothing', 'Ingenting'], bow: ['Bow', 'Sløyfe'], party: ['Party hat', 'Festhatt'], flowers: ['Flowers', 'Blomster'], scarf: ['Scarf', 'Skjerf'], glasses: ['Glasses', 'Briller'], crown: ['Crown', 'Krone'], nightcap: ['Nightcap', 'Nattlue'], racer: ['Racer', 'Racerbriller'], helmet: ['Digger', 'Gravehjelm'], star: ['Star', 'Stjerne'], chef: ['Chef', 'Kokk'], pirate: ['Pirate', 'Pirat'] }[k]) })), s = el('small', {}, ...(own ? [tr(on ? T.worn : T.use)] : [icon('coin'), String(cost)])); b.append(s); return b; }));
}
function shop() { panel(el('h2', { textContent: tr(T.shop) }), el('div', { className: 'row' }, icon('coin'), el('b', { textContent: String(save.coins) })), wardrobe(true), btn([`Buy a snack: 5 (you have ${save.snacks})`, `Kjøp snacks: 5 (du har ${save.snacks})`], () => { if (save.coins < 5 || save.snacks > 8) return sfx.no(); save.coins -= 5; save.snacks++; sfx.buy(); shop(); }), btn(T.close, shut, 'big')); }
function credits() { party = 1; panel(el('h2', { textContent: tr(['Everyone is friends', 'Alle er venner']) }), pic(catSprite(128, 'down', 0, 'happy', save.wear), 128), el('p', { textContent: tr([`You made ${save.friends.length + save.bosses.length} of ${total()} friends. The land is still open, and every grump deserves a cuddle.`, `Du fikk ${save.friends.length + save.bosses.length} av ${total()} venner. Landet er fortsatt åpent, og alle gretne fortjener en kos.`]) }), el('p', { textContent: tr(['Thank you for playing!', 'Takk for at du spilte!']) }), btn(['Keep exploring', 'Utforsk videre'], () => { shut(); setTimeout(() => { party = 0; grumps = grumps.filter(g => !/^party/.test(g.id)); where(); }, 20000); }, 'big')); }

// ---------- offline ----------
// Only the website sets OFFLINE. "Ready" is shown once the whole page is really in the phone's storage, never before.
let offline = 'offWait';
const showOffline = () => { $('offline').hidden = !window.OFFLINE; $('offline').textContent = tr(T[offline]); };
async function readyOffline() {
  offline = 'offWait'; showOffline();
  if (!('serviceWorker' in navigator) || !window.caches) { offline = 'offNo'; return showOffline(); }
  const kept = async () => (await navigator.serviceWorker.getRegistration())?.active && await caches.match('./');
  let ok = await kept().catch(() => null);
  if (!ok) try {
    const reg = await navigator.serviceWorker.register('sw.js'), w = reg.installing || reg.waiting || reg.active;
    await new Promise((done, fail) => { const look = () => w.state === 'activated' ? done() : w.state === 'redundant' && fail(); w.addEventListener('statechange', look); look(); });
    ok = await kept();
  } catch (e) { ok = null; }
  offline = ok ? 'offOk' : 'offBad'; showOffline();
}
$('offline').onclick = () => { if (offline === 'offBad') readyOffline(); };
if (window.OFFLINE) readyOffline();

// ---------- the start screen ----------
function title() {
  mode = 'title'; onTitle = true; hero.x = hero.y = 0; party = 0; const was = save.map; enter('world', TOWN[0] - .4, TOWN[1] + 4.4); save.map = was; hero.dir = 'down'; save.time = save.time > 24 ? 9 : save.time; $('hud').hidden = true; $('title').hidden = false; document.querySelector('h1').replaceChildren('Cuddle', el('br'), 'Quest'); document.querySelector('.sub').textContent = tr(T.sub); $('bCont').textContent = tr(T.cont); $('bNew').textContent = tr(T.start); $('bCont').hidden = !save.on; $('bNew').className = save.on ? 'big alt' : 'big'; $('bLang').textContent = tr(T.lang); $('saved').textContent = tr(stored ? T.saved : T.lost); showOffline(); $('banner').classList.remove('on'); songNext = 'village';
}

function pickDiff() {
  panel(el('h2', { textContent: tr(T.pick) }), ...DIFF.flatMap((d, i) => [btn(d.name, () => { $('panel').hidden = true; begin(true, i); }, i === 0 ? 'big' : 'big alt'), el('p', { textContent: tr(d.text) })]), el('p', { className: 'key', textContent: tr(T.later) }), btn(T.back, () => { $('panel').hidden = true; mode = 'title'; }, 'small'));
}
function begin(anew, d = 0) {
  audio(); sfx.meow(); let where0 = anew ? null : { map: save.map, x: save.x, y: save.y }; if (anew) { save = fresh(); save.diff = d; save.hp = save.max = DIFF[d].hp; save.snacks = DIFF[d].snacks; for (const k in lands) delete lands[k]; } save.on = true; $('title').hidden = true; onTitle = false; $('hud').hidden = false; if (!anew && titlePos) where0 = titlePos; titlePos = null;
  wipe = { t: 0, go: () => { if (where0 && (where0.map === 'world' || where0.map === 'dream')) enter(where0.map, where0.x, where0.y); else enter(where0 ? where0.map : 'home', ...(where0 ? [] : [5.5, 4.6])); mode = 'play'; hud(); if (anew) { save.quest.dreamed = 1; setTimeout(() => chapter(0, () => talk(TXT.wakeUp, () => say(goalText(), 4))), 500); } else if (save.act === 2 && !has('pillow')) setTimeout(() => talk(TXT.slept, () => gift('pillow')), 900); } };
}
let titlePos = null; const title0 = title; const openTitle = () => { titlePos = { map: save.map, x: save.x, y: save.y }; title0(); save.x = titlePos.x; save.y = titlePos.y; save.map = titlePos.map; keep(); };
$('bCont').onclick = () => begin(false);
$('bNew').onclick = () => { audio(); sfx.tap(); if (!save.on) return pickDiff(); panel(el('h2', { textContent: tr(T.sure) }), el('p', { textContent: tr(T.sureText) }), btn(T.no, () => { $('panel').hidden = true; mode = 'title'; }, 'big'), btn(T.yes, pickDiff)); };
$('bLang').onclick = () => { NB = !NB; opt.nb = NB; apply(); openTitleAgain(); }; const openTitleAgain = () => { const p = titlePos; title0(); titlePos = p; save.map = p.map; save.x = p.x; save.y = p.y; keep(); };
function apply() { document.body.classList.toggle('retro', opt.retro); document.documentElement.lang = NB ? 'nb' : 'en'; keep(); }

// ---------- touch, mouse and keyboard ----------
const stick = $('stick'); let sid = null, s0 = [0, 0];
cv.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (mode === 'battle') { battleTap(); drag.on = [e.pointerId, e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); return; } if (mode !== 'play' || sid !== null) return; sid = e.pointerId; cv.setPointerCapture(sid); const r = $('stage').getBoundingClientRect(); s0 = [e.clientX, e.clientY]; stick.hidden = false; stick.style.left = e.clientX - r.left + 'px'; stick.style.top = e.clientY - r.top + 'px'; stick.firstElementChild.style.transform = ''; });
cv.addEventListener('pointermove', e => { if (drag.on && drag.on[0] === e.pointerId) { const k = W / $('stage').clientWidth * 1.25; drag.x += (e.clientX - drag.on[1]) * k; drag.y += (e.clientY - drag.on[2]) * k; drag.on[1] = e.clientX; drag.on[2] = e.clientY; } if (e.pointerId !== sid) return; let x = (e.clientX - s0[0]) / 44, y = (e.clientY - s0[1]) / 44; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pad.x = l < .22 ? 0 : x; pad.y = l < .22 ? 0 : y; stick.firstElementChild.style.transform = `translate(${x * 36}px,${y * 36}px)`; });
const lift = e => { if (drag.on && drag.on[0] === e.pointerId) drag.on = null; if (e.pointerId === sid) { sid = null; pad.x = pad.y = 0; stick.hidden = true; } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, lift);
function pawDown() { audio(); if (mode === 'talk') return onward(); if (mode === 'battle') { if (B && B.list.length) $('bbtns').children[B.sel].click(); else battleTap(); return; } if (mode !== 'play' || wipe || t - talked < .25) return; if (near && near !== hero) { const o = near; near = null; return act(o); } swipe(); pad.a = true; hero.hold = 0; }
function pawUp() { if (pad.a && hero.hold > .75 && mode === 'play') bigMeow(); pad.a = false; hero.hold = 0; }
const press = (id, down, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); b.setPointerCapture(e.pointerId); down(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { b.classList.remove('down'); if (up) up(); }); };
const nextItem = () => { const a = USABLE.filter(has); if (a.length > 1) { save.item = a[(a.indexOf(save.item) + 1) % a.length]; sfx.tap(); hud(); } };
let itemAt = 0; press('bPaw', pawDown, pawUp); press('bItem', () => { audio(); itemAt = t; }, () => { if (mode !== 'play') return; if (t - itemAt > .4) menu('bag'); else useItem(); });
$('bMenu').onclick = () => { audio(); if (mode === 'play' && !wipe) { sfx.tap(); menu(); } };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keysDown[e.code] = true; audio(); if (mode === 'title' && ['Enter', 'Space', 'KeyZ'].includes(e.code) && $('panel').hidden && document.activeElement.tagName !== 'BUTTON') return save.on ? begin(false) : (e.preventDefault(), pickDiff()); if (['KeyZ', 'Space', 'KeyJ'].includes(e.code) || (e.code === 'Enter' && (mode === 'talk' || (mode === 'battle' && document.activeElement.tagName !== 'BUTTON')))) { if (mode !== 'panel') { if (e.code === 'Space') e.preventDefault(); pawDown(); } } if (mode === 'battle' && B && B.list.length && /^Arrow/.test(e.code)) { const n = B.list.length, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: H > W ? 2 : 1, ArrowUp: H > W ? -2 : -1 }[e.code]; B.sel = (B.sel + d + n * 2) % n; mark(); sfx.tap(); } if (['KeyX', 'KeyK'].includes(e.code) && mode === 'play') useItem(); if (e.code === 'KeyC' && mode === 'play') nextItem(); if (['Escape', 'KeyM'].includes(e.code)) { if (mode === 'play' && !wipe) menu(); else if (mode === 'panel' && !$('hud').hidden) shut(); } });
addEventListener('keyup', e => { keysDown[e.code] = false; if (['KeyZ', 'Space', 'KeyJ'].includes(e.code)) pawUp(); });
addEventListener('pointerup', audio); addEventListener('blur', () => { for (const k in keysDown) keysDown[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') keep(); if (ac) ac.suspend(); } else if (ac) ac.resume(); }); addEventListener('contextmenu', e => e.preventDefault());

// ---------- go ----------
let last = 0, left = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; run(dt);
}
function run(dt) { type(dt); left += dt; while (left >= 1 / 60) { left -= 1 / 60; if (stop > 0) { stop -= 1 / 60; continue; } if (mode === 'battle') stepBattle(1 / 60); else if (mode !== 'panel' && mode !== 'talk') step(1 / 60); else { t += 1 / 60; if (shake > 0) shake -= 1 / 60; if (flash > 0) flash -= .01; stepParts(1 / 60); stepWipe(1 / 60); } } draw(); music(); }
function start() { fit(); apply(); openTitle(); $('fade').style.opacity = 0; /*{{TEST}}*/requestAnimationFrame(tick); }
Promise.all(Object.values(IMG).map(i => i.decode().catch(() => {}))).then(start);
