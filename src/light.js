// ---------- shadowcasting ----------
// Every light sends out rays. A ray stops a little way inside the first wall, tree or creature it meets,
// and the shape between the rays is what that light can see. All shapes are added up on a small light map.
const RAYS = 180, LQ = 2, rayDir = Array.from({ length: RAYS }, (_, i) => [Math.cos(i / RAYS * TAU), Math.sin(i / RAYS * TAU)]);
const lightMap = canvas(8, 8), lg = lightMap.getContext('2d'), sunMap = canvas(8, 8), sg = sunMap.getContext('2d');
function glow(R, col) {   // a round glow in five dithered steps
  return once('glow' + R + col, () => { const c = canvas(R * 2, R * 2), g = c.getContext('2d'), im = g.createImageData(R * 2, R * 2), p = rgb(col); for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const v = Math.max(0, 1 - Math.hypot(x - R + .5, y - R + .5) / R) * 5.4, k = Math.min(5, v - (v | 0) > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? (v | 0) + 1 : v | 0) / 5, q = (y * R * 2 + x) * 4; im.data[q] = p[0]; im.data[q + 1] = p[1]; im.data[q + 2] = p[2]; im.data[q + 3] = 255 * Math.min(1, k * 1.25); } g.putImageData(im, 0, 0); return c; });
}
function castRays(land, x, y, R, blockers) {
  const out = new Float32Array(RAYS), own = Math.floor(y / TL) * land.w + Math.floor(x / TL);
  for (let i = 0; i < RAYS; i++) {
    const [dx, dy] = rayDir[i]; let d = R;
    // walk from tile to tile along the ray
    let tx = Math.floor(x / TL), ty = Math.floor(y / TL); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = Math.abs(TL / (dx || 1e-6)), iy = Math.abs(TL / (dy || 1e-6)); let ux = ((dx > 0 ? (tx + 1) * TL - x : x - tx * TL)) / Math.abs(dx || 1e-6), uy = ((dy > 0 ? (ty + 1) * TL - y : y - ty * TL)) / Math.abs(dy || 1e-6), at = 0;
    while (at < R) { if (ux < uy) { at = ux; ux += ix; tx += sx; } else { at = uy; uy += iy; ty += sy; } const k = land.at(tx, ty), q = ty * land.w + tx; if (q !== own && (k === G.wall || k === G.cliff)) { d = at + 15; break; } if (q !== own && land.tall && land.tall[q]) { d = at + 13 + Math.max(0, -dy) * 24; break; } }
    for (const b of blockers) { const bx = b.x - x, by = b.y - y, along = bx * dx + by * dy; if (along < 9 || along > d) continue; const off = Math.abs(bx * dy - by * dx); if (off < b.r) d = Math.min(d, along + b.r + Math.max(0, -dy) * (b.h || 26)); }
    out[i] = Math.min(d, R);
  }
  return out;
}
function lightUp(land, cam, W, H, ambient, lights, blockers) {
  const w = Math.ceil(W / LQ), h = Math.ceil(H / LQ); if (lightMap.width !== w || lightMap.height !== h) { lightMap.width = w; lightMap.height = h; }
  lg.globalCompositeOperation = 'source-over'; lg.fillStyle = ambient; lg.fillRect(0, 0, w, h); lg.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const R = l.r, x = l.x - cam.x, y = l.y - cam.y; if (x < -R || y < -R || x > W + R || y > H + R) continue;
    const d = castRays(land, l.x, l.y, R, blockers.filter(b => b !== l.by && Math.hypot(b.x - l.x, b.y - l.y) < R)); lg.save(); lg.beginPath();
    for (let i = 0; i < RAYS; i++) lg.lineTo((x + rayDir[i][0] * d[i]) / LQ, (y + rayDir[i][1] * d[i]) / LQ); lg.closePath(); lg.clip();
    const q = Math.round(R / LQ); lg.globalAlpha = l.a || 1; lg.drawImage(glow(q, l.col), Math.round(x / LQ - q), Math.round(y / LQ - q)); lg.restore();
  }
}

// ---------- particles ----------
const parts = [];
const P = (x, y, o) => { if (parts.length < 420) parts.push(Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: .7, age: 0, size: 2, col: '#ffffff' }, o)); };
const rnd = (a, b) => a + Math.random() * (b - a);
const fx = {
  love: (x, y, n = 6) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(20, 70); P(x, y, { z: 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: rnd(20, 60), g: 60, life: rnd(.5, 1), img: I.love }); } },
  dust: (x, y, n = 2, col = '#e8d4b0') => { for (let i = 0; i < n; i++) P(x + rnd(-5, 5), y + rnd(-2, 2), { vx: rnd(-14, 14), vy: rnd(-6, 4), vz: rnd(6, 20), life: rnd(.25, .5), size: rnd(2, 4), col, fade: 1 }); },
  leaves: (x, y, cols) => { for (let i = 0; i < 9; i++) P(x + rnd(-8, 8), y, { z: rnd(4, 18), vx: rnd(-50, 50), vy: rnd(-24, 24), vz: rnd(20, 70), g: 170, life: rnd(.5, .9), size: 3, col: any(cols), spin: 1 }); },
  spark: (x, y, n = 6, col = '#fff0b0') => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(20, 80); P(x, y, { z: 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.25, .55), size: 2, col, fade: 1 }); } },
  drops: (x, y, n = 5) => { for (let i = 0; i < n; i++) P(x + rnd(-6, 6), y, { vx: rnd(-30, 30), vy: rnd(-10, 10), vz: rnd(30, 70), g: 200, life: .5, size: 2, col: any(['#c4ecff', '#ffffff', '#7cc8e8']) }); },
  grump: (x, y) => { for (let i = 0; i < 10; i++) P(x + rnd(-8, 8), y + rnd(-3, 3), { z: rnd(10, 26), vx: rnd(-26, 26), vz: rnd(14, 46), life: rnd(.4, .8), size: rnd(3, 6), col: any(['#6a6288', '#9a92b8', '#48406a']), fade: 1 }); },
  confetti: (x, y) => { P(x, y, { z: rnd(100, 160), vx: rnd(-16, 16), vz: rnd(-34, -20), life: 5, size: 3, col: any(['#ff8fa8', '#ffc94d', '#7fd0d8', '#b79bf0', '#a4dc88', '#ffffff']), spin: 1, floor: 1 }); },
  fire: (x, y) => P(x + rnd(-3, 3), y, { z: 24, vx: rnd(-4, 4), vz: rnd(16, 34), life: rnd(.25, .55), size: rnd(2, 4), col: any(['#ffe890', '#ffb040', '#ff7a3c']), fade: 1, hot: 1 })
};
function stepParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.spin) p.x += Math.sin(p.age * 9 + p.life * 9) * 14 * dt; if (p.z < 0) { p.z = 0; p.vx = p.vy = p.vz = 0; if (p.floor) p.floor = 0; } if (p.age > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); } } }
function drawParts(g, cam, hot) { for (const p of parts) { if (!!p.hot !== hot) continue; const x = Math.round(p.x - cam.x), y = Math.round(p.y - p.z - cam.y); if (p.img) { g.globalAlpha = p.age > p.life - .25 && (p.age * 20 & 1) ? .3 : 1; g.drawImage(p.img, x - (p.img.width >> 1), y - (p.img.height >> 1)); g.globalAlpha = 1; } else { const s = Math.max(1, Math.round(p.fade ? p.size * (1 - p.age / p.life) + .5 : p.size)); g.fillStyle = p.col; g.fillRect(x - (s >> 1), y - (s >> 1), p.spin && (p.age * 8 & 1) ? Math.max(1, s - 2) : s, s); } } }

// ---------- volumetric light ----------
// Sunbeams, moonbeams, light from windows and lantern haze. On a small grid of 4 x 4 pixels every cell
// walks towards the sun and counts how much of the way is free of trees and walls; drifting mist decides
// how much of that light you can see. The result is drawn in a few dithered steps, like everything else.
const VQ = 4, vol = canvas(8, 8), vg = vol.getContext('2d'), halo = canvas(8, 8), hg = halo.getContext('2d'); let volPx = null, volIm = null;
const MIST = { forest: .95, marsh: .9, peaks: .7, snow: .6, beach: .35, desert: .4, candy: .4, moor: .55, meadow: .45, village: .4 };
function haze(land, cam, W, H, dim, shafts) {
  const w = Math.ceil(W / VQ), h = Math.ceil(H / VQ); if (vol.width !== w || vol.height !== h) { vol.width = halo.width = w; vol.height = halo.height = h; volIm = vg.createImageData(w, h); volPx = new Uint32Array(volIm.data.buffer); }
  const n1 = fbm(41, 16), n2 = fbm(57, 32), dream = land.name === 'dream', hour = save.time; let k = 0, slope = 0, col = '#fff0c0';
  if (dream) { k = .5; slope = -.55; col = '#d8d0ff'; }
  else if (!land.dark) {
    const m = MIST[region] ?? .4, rise = hour > 5.4 && hour < 11 ? Math.min(1, (hour - 5.4) / 1.4) * Math.min(1, (11 - hour) / 2.5) : 0, set = hour > 15 && hour < 20 ? Math.min(1, (hour - 15) / 2) * Math.min(1, (20 - hour) / 1.2) : 0, moon = hour > 20.6 || hour < 4.6;
    k = Math.max(rise, set, moon ? .42 : .22) * m; slope = moon ? -.5 : Math.max(-1.1, Math.min(1.1, (13 - hour) / 5.5)); col = moon ? '#b8c8ff' : rise ? '#fff0b8' : set ? '#ffcc88' : '#fff8e0'; if (region === 'moor' && isGrey('moor')) k *= .3;
  }
  const c = rgb(col), lit = [0, .06, .12, .19, .27].map(a => a ? ((255 * a | 0) << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0 : 0), drift = t * 5, tall = land.tall, LW = land.w; volPx.fill(0);
  if (k > .04) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = cam.x + x * VQ, Y = cam.y + y * VQ, u = X - Y * -slope * .8, a = n1[(u * .2 + 1280 & 127) + (((t * .5) & 127) << 7)], b = n1[((u * .55 + 2560) & 127) + (((t * .8 + 40) & 127) << 7)]; let v = Math.max(0, a * .75 + b * .45 - .62) * 4.6; if (v <= .02) continue;
    let open = 1; for (let i = 1; i < 6; i++) { const tx = (X + slope * i * 9) / TL | 0, ty = (Y + i * 9) / TL | 0; if (tall[ty * LW + tx]) open -= .24; }   // a crown between here and the sun
    v *= Math.max(0, open) * (.55 + n2[((X + drift) * .22 & 127) + ((Y * .22 & 127) << 7)] * .9) * k * 4.4; const s = v | 0, z = Math.min(4, v - s > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? s + 1 : s); if (z) volPx[y * w + x] = lit[z];
  }
  if (shafts.length) {   // light that falls in through the windows
    const q = rgb({ toy: '#ffd0e8', oven: '#ffb878', mire: '#c8f0a8', sand: '#ffe0a0', wreck: '#a8e0ff', cave: '#a8f0ec', den: '#ffe0a8', house: '#fff0c0' }[themeOf(land.name)] || '#c8d0ff'), wl = [0, .13, .25, .37, .5].map(a => a ? ((255 * a | 0) << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0 : 0);
    for (const s of shafts) { const x0 = (s.x - cam.x) / VQ, y0 = (s.y - cam.y - 14) / VQ, L = 27; for (let j = 0; j < L; j++) { const y = Math.round(y0 + j), half = 2 + j * .17, cx = x0 + j * .42; if (y < 0 || y >= h) continue; const X = cam.x + cx * VQ, Y = cam.y + y * VQ; if (j > 8 && (tall[(Y / TL | 0) * LW + (X / TL | 0)] || land.at(Math.floor(X / TL), Math.floor(Y / TL)) === G.wall)) break; for (let x = Math.round(cx - half); x <= cx + half; x++) { if (x < 0 || x >= w) continue; const dust = n2[((cam.x + x * VQ + drift * 2) * .3 & 127) + (((Y - drift) * .3 & 127) << 7)], v = (1 - j / L) * (1.1 - Math.abs(x - cx) / (half + 1)) * (.6 + dust) * 3.4, e = v | 0, z = Math.min(4, v - e > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? e + 1 : e); if (z) volPx[y * w + x] = wl[z]; } } }
  }
  vg.putImageData(volIm, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .8; ctx.drawImage(vol, 0, 0, w * VQ, h * VQ);
  if (dim) {   // lanterns make the mist around them glow, with the same shadows as on the ground
    hg.globalCompositeOperation = 'source-over'; hg.drawImage(lightMap, 0, 0, w, h); hg.globalCompositeOperation = 'multiply'; const m = mistTile(), ox = -((cam.x + drift) / VQ & 127), oy = -((cam.y - drift * .4) / VQ & 127); for (let y = oy; y < h; y += 128) for (let x = ox; x < w; x += 128) hg.drawImage(m, x, y);
    ctx.globalAlpha = land.dark ? .2 : .16; ctx.drawImage(halo, 0, 0, w * VQ, h * VQ);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const mistTile = () => once('mist', () => { const c = canvas(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128), f = fbm(57, 32); for (let q = 0; q < f.length; q++) { const v = Math.max(0, Math.min(4, Math.round((f[q] - .28) * 8 + BAYER[(q >> 7 & 3) * 4 + (q & 3)] / 16 - .5))) * 63; im.data[q * 4] = im.data[q * 4 + 1] = im.data[q * 4 + 2] = v; im.data[q * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; });
