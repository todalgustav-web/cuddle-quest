// ---------- sound ----------
let ac, master, tuneAt = 0, tuneN = 0;
const audio = () => { if (!opt.snd) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12; master.connect(lim); lim.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); unpack(); } catch (e) {} };
// Recorded sounds (see sounds/CREDITS.md), unpacked once the first touch allows audio.
const SND = {}; let unpacked = false;
function unpack() {
  if (unpacked || !ac) return; unpacked = true;
  for (const k in SOUNDS) { const b = atob(SOUNDS[k].split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, d => { SND[k] = d; }, () => {}); }
}
function play(name, vol = 1, rate = 1, t = 0) {
  if (!ac || !opt.snd || ac.state !== 'running' || !SND[name]) return false; const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = SND[name]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(master); s.start(ac.currentTime + t); return true;
}
const semi = n => 2 ** (n / 12), any = a => a[Math.random() * a.length | 0];
function tone(f, t = 0, len = .1, vol = .12, type = 'square', to = 0) {
  if (!ac || !opt.snd || ac.state !== 'running') return; const s = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
  g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0008, s + len); o.connect(g); g.connect(master); o.start(s); o.stop(s + len);
}
// Real cats, played a little fast so the voice is small and kitten-like.
const takes = (vol, rate, ...a) => Object.assign(a, { vol, rate });
const TAKES = { happy: takes(.85, 1.2, 'meow1', 'meow2', 'meow3', 'meow4'), chirp: takes(.85, 1.3, 'chirp1', 'chirp2'), beg: takes(.78, 1.22, 'beg1'), sad: takes(.85, 1.12, 'sad1') };
let meowAt = 0;
function meow(kind, pitch = 1) {
  if (!ac || !opt.snd || ac.state !== 'running' || ac.currentTime < meowAt) return;
  const take = any(TAKES[kind]), rate = TAKES[kind].rate * pitch * (.95 + Math.random() * .12);
  if (play(take, TAKES[kind].vol, rate)) { meowAt = ac.currentTime + SND[take].duration / rate * .85; return; }
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
const sfx = {
  swipe: () => { tone(500, 0, .09, .03, 'sine', 900); play('tap', .3, 1.5); }, hit: () => { play('glass', .5, .9 + Math.random() * .3); play('bite', .3, 1.4); }, clink: () => play('no', .35, 1.3), hurt: () => play('bonk', .8, .9),
  friend: () => { play('power', .5); [0, 4, 7, 12].forEach((n, i) => play('glass', .4, semi(n), .05 + i * .07)); }, coin: () => play('glass', .35, 1.6), heart: () => { play('glass', .4, 1.2); play('glass', .4, 1.5, .07); }, key: () => [0, 5, 9].forEach((n, i) => play('glass', .5, semi(n), i * .09)),
  cut: () => play('crunch', .5, 1.1 + Math.random() * .3), door: () => { play('bonk', .5, .6); play('crunch', .4, .6, .08); }, splash: () => play('splash2', .5, 1.1), throw: () => tone(300, 0, .16, .05, 'triangle', 700), warm: () => tone(220, 0, .25, .05, 'sawtooth', 440), shoot: () => tone(420, 0, .1, .025, 'square', 180), stomp: () => { play('bonk', .9, .5); tone(90, 0, .2, .2, 'triangle', 40); },
  tap: () => play('tap', .45), no: () => play('no', .5), buy: () => play('buy', .7), talk: k => tone(k, 0, .035, .018, 'triangle'), meow: () => meow('happy'), chirp: () => meow('chirp'), sad: () => meow('sad'), beg: () => meow('beg'), purr: () => play('purr', .6),
  item: () => [67, 72, 76, 79, 84].forEach((n, i) => { tone(hz(n), i * .11, .24, .05); tone(hz(n - 12), i * .11, .24, .07, 'triangle'); }), charm: () => [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => { tone(hz(n), i * .13, .5, .05); tone(hz(n - 12), i * .13, .5, .07, 'triangle'); }), thunder: () => { play('bonk', .9, .35); play('crunch', .5, .35); }
};
// ---------- music: every tune is a melody over chords, played live ----------
const CH = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Dm: [50, 53, 57], Em: [40, 43, 47], D: [50, 54, 57], Bb: [46, 50, 53], A: [45, 49, 52], E: [40, 44, 47], Gm: [43, 46, 50], Eb: [51, 55, 58], Cm: [48, 51, 55], Ab: [44, 48, 51] };
const TUNES = {
  village: [.17, 'C Am F G C Am F G', [76, 0, 79, 76, 72, 0, 74, 0, 76, 0, 72, 0, 69, 0, 0, 0, 77, 0, 76, 74, 72, 0, 69, 0, 71, 0, 74, 0, 79, 0, 0, 0, 84, 0, 83, 79, 76, 0, 79, 0, 81, 0, 76, 0, 72, 0, 0, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0]],
  meadow: [.14, 'C G Am F C G F G', [67, 0, 72, 0, 76, 0, 79, 76, 74, 0, 79, 0, 0, 0, 74, 0, 76, 0, 81, 0, 79, 76, 72, 0, 77, 0, 76, 74, 72, 0, 0, 0, 67, 0, 72, 0, 76, 0, 84, 0, 83, 0, 79, 0, 74, 0, 79, 0, 81, 0, 77, 0, 72, 74, 76, 0, 74, 0, 0, 71, 74, 0, 0, 0], 1],
  forest: [.17, 'Am F G Em Am F Dm E', [69, 0, 0, 72, 76, 0, 0, 0, 77, 76, 72, 0, 69, 0, 0, 0, 71, 0, 0, 74, 79, 0, 0, 0, 76, 0, 71, 0, 67, 0, 0, 0, 69, 0, 0, 72, 81, 0, 0, 0, 79, 77, 76, 0, 72, 0, 0, 0, 74, 0, 77, 0, 74, 0, 69, 0, 71, 0, 0, 68, 64, 0, 0, 0]],
  beach: [.16, 'F C G C F C G C', [72, 0, 0, 77, 0, 0, 81, 0, 79, 0, 76, 0, 72, 0, 0, 0, 71, 0, 0, 74, 0, 0, 79, 0, 76, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 77, 0, 0, 72, 0, 76, 0, 79, 0, 84, 0, 0, 0, 83, 0, 79, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0], 1],
  snow: [.18, 'C Em F C Am Em F G', [84, 0, 79, 0, 76, 0, 79, 0, 83, 0, 79, 0, 76, 0, 0, 0, 81, 0, 77, 0, 72, 0, 77, 0, 79, 0, 76, 0, 72, 0, 0, 0, 84, 0, 81, 0, 76, 0, 81, 0, 83, 0, 79, 0, 71, 0, 0, 0, 77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 0, 0, 74, 0, 0, 0]],
  candy: [.12, 'F Dm Bb C F Dm Bb C', [77, 77, 0, 81, 0, 84, 0, 81, 74, 74, 0, 77, 0, 81, 0, 0, 82, 0, 81, 0, 79, 0, 77, 0, 79, 0, 76, 0, 72, 0, 0, 0, 77, 0, 81, 81, 0, 84, 0, 0, 86, 0, 84, 0, 81, 0, 77, 0, 74, 0, 77, 0, 82, 0, 81, 0, 79, 0, 76, 0, 77, 0, 0, 0], 1],
  moor: [.17, 'Am G F E Am G F E', [81, 0, 0, 0, 76, 0, 72, 0, 74, 0, 0, 0, 71, 0, 67, 0, 69, 0, 72, 0, 77, 0, 76, 0, 71, 0, 0, 0, 68, 0, 0, 0, 81, 0, 83, 0, 84, 0, 81, 0, 79, 0, 74, 0, 71, 0, 0, 0, 77, 0, 76, 0, 72, 0, 69, 0, 68, 0, 71, 0, 76, 0, 0, 0], 1],
  marsh: [.19, 'Dm Am Dm Gm Dm Am E Am', [62, 0, 0, 69, 0, 0, 65, 0, 64, 0, 0, 0, 57, 0, 0, 0, 62, 0, 65, 0, 69, 0, 0, 74, 70, 0, 0, 0, 67, 0, 0, 0, 62, 0, 0, 69, 0, 0, 74, 0, 72, 0, 69, 0, 64, 0, 0, 0, 68, 0, 0, 71, 0, 0, 76, 0, 69, 0, 0, 0, 0, 0, 0, 0]],
  desert: [.15, 'E F E F E Am F E', [76, 0, 77, 76, 0, 74, 72, 0, 77, 0, 0, 0, 72, 0, 69, 0, 71, 0, 72, 71, 0, 68, 64, 0, 69, 0, 0, 0, 0, 0, 0, 0, 76, 0, 77, 76, 0, 80, 83, 0, 84, 0, 81, 0, 76, 0, 0, 0, 77, 76, 74, 72, 0, 71, 0, 72, 71, 0, 0, 0, 68, 0, 0, 0], 1],
  peaks: [.16, 'C G Am Em F C Dm G', [72, 0, 0, 79, 0, 0, 76, 0, 74, 0, 0, 0, 0, 0, 67, 0, 72, 0, 0, 76, 0, 0, 81, 0, 79, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 81, 0, 0, 84, 0, 83, 0, 79, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 69, 0, 74, 0, 0, 0, 67, 0, 0, 0], 1],
  dream: [.21, 'C Am F G C Em F G', [67, 0, 72, 0, 76, 0, 0, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0, 0, 0, 77, 0, 81, 0, 79, 0, 0, 0, 74, 0, 0, 0, 67, 0, 72, 0, 76, 0, 84, 0, 83, 0, 79, 0, 76, 0, 0, 0, 81, 0, 77, 0, 72, 0, 69, 0, 71, 0, 0, 0, 74, 0, 0, 0]],
  lullaby: [.27, 'C C F C Am F G C', [67, 0, 72, 0, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0, 69, 0, 72, 0, 77, 0, 76, 0, 74, 0, 72, 0, 67, 0, 0, 0, 67, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0, 74, 0, 71, 0, 67, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0]],
  nightmare: [.18, 'Am Dm Am E Am Dm E Am', [69, 0, 0, 0, 72, 0, 76, 0, 74, 0, 0, 0, 0, 0, 69, 0, 72, 0, 0, 0, 0, 0, 64, 0, 68, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 0, 76, 0, 72, 0, 77, 0, 0, 0, 74, 0, 0, 0, 71, 0, 68, 0, 64, 0, 71, 0, 69, 0, 0, 0, 0, 0, 0, 0]],
  tower: [.15, 'Am F Dm E Am F G E', [69, 0, 72, 0, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0, 74, 0, 77, 0, 81, 0, 77, 0, 80, 0, 76, 0, 71, 0, 0, 0, 81, 0, 84, 0, 88, 0, 86, 0, 84, 0, 81, 0, 79, 0, 0, 0, 79, 0, 74, 0, 71, 0, 74, 0, 76, 0, 80, 0, 83, 0, 0, 0], 1],
  den: [.2, 'Am Am F E Dm Am E Am', [0, 0, 76, 0, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 0, 72, 0, 0, 0, 71, 0, 68, 0, 0, 0, 0, 0, 74, 0, 0, 0, 77, 0, 0, 0, 76, 0, 72, 0, 0, 0, 0, 0, 71, 0, 0, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0]],
  fight: [.125, 'C C F F Dm Dm G G', [72, 0, 76, 0, 79, 0, 76, 79, 0, 81, 0, 79, 76, 0, 72, 0, 77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 77, 0, 76, 0, 77, 0, 74, 0, 77, 0, 81, 0, 77, 81, 0, 82, 0, 81, 77, 0, 74, 0, 79, 0, 83, 0, 86, 0, 83, 0, 84, 83, 81, 79, 77, 76, 74, 71], 1],
  boss: [.115, 'Am Am F G Am Am F E', [69, 0, 69, 72, 0, 69, 76, 0, 75, 0, 76, 0, 72, 0, 69, 0, 77, 0, 77, 76, 0, 72, 77, 0, 79, 0, 77, 0, 74, 0, 71, 0, 69, 0, 69, 72, 0, 69, 81, 0, 80, 0, 81, 0, 76, 0, 72, 0, 77, 0, 76, 0, 72, 0, 77, 0, 76, 0, 74, 0, 71, 0, 68, 0], 1],
  party: [.115, 'C F G C Am F G C', [84, 0, 79, 0, 76, 79, 84, 0, 81, 0, 77, 0, 72, 77, 81, 0, 79, 0, 74, 0, 71, 74, 79, 0, 76, 79, 84, 0, 84, 0, 0, 0, 81, 0, 84, 0, 88, 0, 84, 0, 81, 0, 77, 0, 84, 0, 81, 0, 79, 0, 83, 0, 86, 0, 83, 0, 84, 0, 84, 84, 84, 0, 0, 0], 1]
};
let song = '', songNext = 'village';
function music() {
  if (!ac || !opt.snd || ac.state !== 'running') { tuneAt = 0; return; }
  if (song !== songNext) { song = songNext; tuneN = 0; tuneAt = 0; }
  const [step, prog, lead, beat] = TUNES[song], ch = prog.split(' '); if (!tuneAt || tuneAt < ac.currentTime) tuneAt = ac.currentTime + .1;
  while (tuneAt < ac.currentTime + .18) {
    const i = tuneN++ % 64, t = tuneAt - ac.currentTime, c = CH[ch[i >> 3]]; if (lead[i]) { tone(hz(lead[i]), t, step * 1.7, .02); tone(hz(lead[i]) * 1.004, t, step * 1.7, .01, 'triangle'); }
    if (i % 4 === 0) tone(hz(c[i % 8 ? 2 : 0] - 12), t, step * 3, .06, 'triangle'); if (i % 2) tone(hz(c[(i >> 1) % 3] + 12), t, step, .009); if (beat && i % 4 === 2) tone(6500, t, .03, .006, 'square', 3000); if (beat && i % 8 === 0) tone(120, t, .09, .07, 'sine', 45); tuneAt += step;
  }
}
const buzz = p => { try { if (opt.snd && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
