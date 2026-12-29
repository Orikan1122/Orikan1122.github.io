'use strict';
/* ---------- Bühne: Masse, Kamera, Hintergrund ---------- */
let now = 0, scene = 'title', W = 1, H = 1, s = 1, dpr = 1, VW = 800, VH = 760, TOP = 80, BOT = 130, WW = 800;
const cam = { x: 0, vx: 0 }, cv = $('c'), G = cv.getContext('2d'), SC = {}, rtm = new Map();
let bgC = null, bgQ = 1;
function rt(u) { let r = rtm.get(u.id); if (!r) { const R = seeded(u.id * 77 + 5); r = { x: 120 + R() * 1400, d: R(), dir: R() > .5 ? 1 : -1, st: 'idle', t: R() * 3, ph: 0, hop: 0, w: 0, nk: 0 }; rtm.set(u.id, r); } return r; }
function layout() { TOP = ($('hud').hidden ? 20 : $('hud').getBoundingClientRect().height + 6) / s; BOT = ($('bot').getBoundingClientRect().height || 20) / s; }
function resize() {
  W = innerWidth || 800; H = innerHeight || 600; dpr = Math.min(devicePixelRatio || 1, 2); s = Math.min(W / 560, H / 760); VW = W / s; VH = H / s;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); layout(); makeBg();
}
function makeBg() {
  const S0 = SC[scene]; WW = Math.max(VW, S0.w || 0); cam.x = clamp(cam.x, 0, WW - VW); const z = s * dpr; bgQ = Math.min(1, Math.sqrt(7e6 / (WW * z * VH * z)));
  bgC = bgC || document.createElement('canvas'); bgC.width = Math.ceil(WW * z * bgQ); bgC.height = Math.ceil(VH * z * bgQ); const g = bgC.getContext('2d'); g.setTransform(z * bgQ, 0, 0, z * bgQ, 0, 0); S0.bg(g, WW, VH);
}
function go(n, arg) {
  if (n === scene && n !== 'care' && n !== 'show' && n !== 'story') return; SC[scene]?.leave?.(); closeSheet(); scene = n; parts = []; fxs = []; cam.vx = 0; $('banner').innerHTML = '';
  SC[n].enter?.(arg); hud(); layout(); makeBg(); SC[n].ready?.(); hud(); if (n !== 'title') save();
}
const NAV = [['farm', 'Farm'], ['wald', 'Wald'], ['park', 'Park'], ['show', 'Show'], ['rennen', 'Rennen'], ['maerchen', 'Märchen']];
function navHtml() { const q = quest(), h = q && q[3]() < q[4] && q[1] !== scene ? q[1] : ''; return `<nav class="nav">${NAV.map(n => `<button class="big ${n[0] === scene ? 'on' : ''} ${n[0] === h ? 'hint' : ''} ${n[0] === 'rennen' && !S.cnt.race ? 'neu' : ''}" ${n[0] === 'maerchen' ? 'data-a="tales"' : `data-go="${n[0]}"`}><span class="d">${img(icon(n[0]))}</span><span class="l">${n[1]}</span></button>`).join('')}</nav>`; }
let lastBot = '', lastMid = '';
function hud() { if (scene === 'title') return; $('hud').hidden = scene === 'story' || scene === 'fee'; $('bot').dataset.s = $('hud').dataset.s = scene; const b = SC[scene].bot ? SC[scene].bot() : (scene === 'farm' ? zwKnopf() : '') + navHtml(), m = SC[scene].mid ? SC[scene].mid() : questHtml(); if (b !== lastBot) { const sl = document.querySelector('.tray')?.scrollLeft; $('bot').innerHTML = lastBot = b; const tr = document.querySelector('.tray'); if (tr && sl) tr.scrollLeft = sl; } if (m !== lastMid) $('mid').innerHTML = lastMid = m; hudC(); layout(); }

/* ---------- Landschaft ---------- */
function hill(g, w, y, a, f, p, c, h = VH) { g.beginPath(); g.moveTo(-10, h); for (let x = -10; x <= w + 20; x += 20) g.lineTo(x, y + sin(x * f + p) * a + sin(x * f * 2.3 + p * 2) * a * .35); g.lineTo(w + 20, h); g.closePath(); g.fillStyle = c; g.fill(); }
function tree(g, x, y, k, c, c2) { g.save(); g.translate(x, y); g.scale(k, k); rr(g, -8, -34, 16, 38, 4, '#8a5a3a'); for (const p of [[-24, -52, 26], [24, -52, 26], [0, -78, 30], [0, -50, 30]]) ci(g, p[0], p[1], p[2], c); for (const p of [[-14, -66, 12], [10, -88, 13], [16, -56, 10]]) ci(g, p[0], p[1], p[2], c2); g.restore(); }
function tufts(g, w, y0, y1, n, R, cols, gr) { for (let i = 0; i < n; i++) { const k = R(), y = lerp(y0, y1, k), x = R() * w, z = .5 + k * .7; if (R() < .55) { for (const a of [-.5, 0, .5]) line(g, gr, 3 * z, x, y, x + a * 13 * z, y - 13 * z); } else { line(g, gr, 2.6 * z, x, y, x, y - 9 * z); flower(g, x, y - 12 * z, 8 * z, cols[R() * cols.length | 0], '#ffd23f', 5, R() * 6); } } }
function barn(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); el(g, 0, 4, 170, 16, 'rgba(50,60,20,.2)'); const O = (f, c) => { g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(f); g.fillStyle = c; g.fill(f); };
  O(P2('M-130,0L-130,-118L130,-118L130,0Z'), '#e23f5f'); for (let i = 1; i < 11; i++) line(g, 'rgba(120,10,50,.22)', 3, -130 + i * 23.6, -114, -130 + i * 23.6, -3); O(P2('M-150,-112L-98,-186L0,-228L98,-186L150,-112Z'), '#ffc93c'); O(P2('M-112,-118L-78,-172L0,-204L78,-172L112,-118Z'), '#e23f5f');
  rr(g, -46, -98, 92, 98, [8, 8, 0, 0], INK); rr(g, -40, -92, 80, 92, [5, 5, 0, 0], '#5b2f45'); for (const q of [-1, 1]) { g.save(); g.translate(q * 40, 0); poly(g, [[0, -92], [q * 36, -100], [q * 36, 6], [0, 0]], '#fffaf0'); inkS(g, 5); line(g, '#e23f5f', 5, q * 5, -86, q * 31, -2); line(g, '#e23f5f', 5, q * 31, -92, q * 5, -6); g.restore(); } el(g, 0, -4, 36, 12, '#f2c14e'); for (let i = 0; i < 9; i++) line(g, '#d99e24', 3, -30 + i * 7, -2, -26 + i * 6, -14);
  ci(g, 0, -150, 23, INK); ci(g, 0, -150, 18, '#fffaf0'); heart(g, 0, -151, 10, '#e23f5f'); for (const q of [-1, 1]) { rr(g, q * 98 - 17, -88, 34, 34, 6, INK); rr(g, q * 98 - 13, -84, 26, 26, 4, '#bff0ff'); line(g, INK, 3, q * 98, -84, q * 98, -58); } line(g, INK, 5, 0, -228, 0, -262); star(g, 0, -264, 11, '#ffd23f'); g.restore();
}
function fence(g, x0, x1, y, k = 1) { for (const q of [-15, -30]) line(g, INK, 11 * k, x0, y + q * k, x1, y + q * k); for (const q of [-15, -30]) line(g, '#fffaf0', 6 * k, x0, y + q * k, x1, y + q * k); for (let x = x0; x <= x1; x += 46 * k) { poly(g, [[x - 7 * k, y], [x - 7 * k, y - 40 * k], [x, y - 49 * k], [x + 7 * k, y - 40 * k], [x + 7 * k, y]], '#fffaf0'); inkS(g, 3.5 * k); } }
let clouds = [[100, 70, 1.3], [480, 120, .9], [860, 60, 1.1], [1250, 130, 1.4], [1600, 80, 1]];
function drawClouds(g, w, y0, c) { clouds.forEach((q, i) => cloud(g, ((q[0] + now * (5 + i * 1.5)) % (w + 240)) - 120, y0 + q[1], q[2], c)); }
function arrow(g, x, y) { const b = Math.abs(sin(now * 4)) * 16; g.save(); g.translate(x, y - b); const p = P2('M0,0L-30,-34L-13,-34L-13,-68L13,-68L13,-34L30,-34Z'); g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = '#d92660'; g.fill(p); g.restore(); }
function think(g, x, y, k, d) { g.save(); g.translate(x, y + sin(now * 2.4) * 4); g.scale(k, k); ci(g, -14, 34, 6, '#fff'); ci(g, -22, 46, 3.6, '#fff'); el(g, 0, 0, 33, 30, '#fff'); g.scale(.72, .72); d(g); g.restore(); }

/* ---------- Titelbild ---------- */
SC.title = {
  bg(g, w, h) { SC.farm.bg(g, w, h, 1); }, step() { }, draw(g) {
    drawClouds(g, WW, 10, 'rgba(255,255,255,.9)'); const cx = VW / 2, base = Math.min(VH * .82, VH - ($('title').lastElementChild.offsetHeight + 34) / s) - 26, k = Math.min(1.45, VH * .36 / 190); const L = [[-1.55, 0, 2], [1.55, 0, 3], [-.85, .16, 0], [.85, .16, 1]]; const T = TITL;
    L.forEach((q, i) => { const sp = Math.min(VW * .3, 210 * k); drawUni(g, T[q[2]], cx + q[0] * sp, base - 50 + q[1] * 340, k * (i < 2 ? .74 : .95), q[0] < 0 ? 1 : -1, { hop: Math.max(0, sin(now * 3 + i * 1.7)) * 16 }); });
    const e = drawEmily(g, S.look, cx, base + 28, k * 1.12, { arm: .75 + .25 * sin(now * 2), mouth: .5 }); if (Math.random() < .25) P({ k: 'spark', c: pick(RB), x: e.x, y: e.y, vx: rnd(-90, 90), vy: rnd(-130, 40), g: 130, r: rnd(6, 13), life: 1.3 });
  }
};
const TITL = [{ m: 'r', rar: 0, lv: 3, seed: 1, sty: 0, acc: 'schleife' }, { m: 'e', rar: 0, lv: 3, seed: 5, sty: 2, acc: '' }, { m: 'w', rar: 0, lv: 5, seed: 9, sty: 1, acc: '' }, { m: 'f', rar: 0, lv: 5, seed: 13, sty: 0, acc: 'kranz' }];

/* ---------- Farm ---------- */
const hyF = () => VH * .4;
const fy = d => lerp(hyF() + 78, VH - BOT - 26, d), fs = d => lerp(.64, 1.08, d);
SC.farm = {
  get w() { return S && S.uni.some(u => u.fee) ? 2340 : 1700; }, pan: 1,
  bg(g, w, h, title) {
    const hy = hyF(), R = seeded(7); g.fillStyle = lin(g, 0, 0, 0, hy + 30, '#5cc6ea', '#a9e4ef', '#ffe3bd'); g.fillRect(0, 0, w, h);
    const sx = title ? w * .5 : 1120; ci(g, sx, hy - 60, 260); g.fillStyle = rad(g, sx, hy - 60, 260, 'rgba(255,244,190,.95)', 'rgba(255,236,170,0)'); g.fill(); ci(g, sx, hy - 60, 62, '#fff3b0');
    if (title) rainbow(g, w / 2, hy + 110, Math.min(w * .46, h * .4), 17, Math.PI, TAU, .8); else rainbow(g, 820, hy + 120, 330, 13, Math.PI, TAU, .4);
    hill(g, w, hy - 38, 26, .0052, 1, '#a5dccb'); hill(g, w, hy - 12, 20, .0074, 3, '#79c99a'); for (let i = 0; i < 26; i++) { const x = R() * w; tree(g, x, hy - 8 + R() * 18, .34 + R() * .24, '#4fb07c', '#7bcf93'); }
    hill(g, w, hy + 14, 9, .004, 2, lin(g, 0, hy, 0, h, '#a9dd5e', '#74c653', '#4da84c')); if (title) { tufts(g, w, hy + 40, h, 120, R, ['#ff8fb8', '#fff', '#ffb347'], '#3f9545'); return; }
    fence(g, 0, w, hy + 34, .8);
    g.beginPath(); g.moveTo(380, hy + 46); g.bezierCurveTo(330, lerp(hy, h, .3), 560, lerp(hy, h, .45), 500, h); g.lineTo(760, h); g.bezierCurveTo(740, lerp(hy, h, .45), 480, lerp(hy, h, .3), 470, hy + 46); g.closePath(); g.fillStyle = '#f3dca4'; g.fill();
    barn(g, 420, hy + 54, .95); el(g, 1190, lerp(hy, h, .27), 170, 40, '#5d9a48'); el(g, 1190, lerp(hy, h, .27) - 3, 160, 34, '#48b9e6'); el(g, 1175, lerp(hy, h, .27) - 9, 120, 18, '#8bdcf5'); for (const q of [[1120, 2], [1256, -4], [1220, 9]]) { el(g, q[0], lerp(hy, h, .27) + q[1], 20, 8, '#3f9f55'); flower(g, q[0], lerp(hy, h, .27) + q[1] - 5, 10, '#ff9cc4', '#ffd23f', 6); }
    g.save(); g.translate(1500, hy + 78); g.scale(2.1, 2.1); el(g, 0, 3, 50, 8, 'rgba(50,60,20,.2)'); g.restore(); tree(g, 1500, hy + 78, 2.1, '#4fb35c', '#7fd06f'); for (const q of [[-40, -110], [28, -130], [52, -92], [-12, -168], [-62, -140], [10, -84]]) { ci(g, 1500 + q[0], hy + 78 + q[1], 11, '#e8354f'); ci(g, 1497 + q[0], hy + 74 + q[1], 3, '#fff'); }
    if (w > 2000) { el(g, FSX, lerp(hy, h, .3), 300, 70, 'rgba(255,214,236,.5)'); for (let i = 0; i < 40; i++) { const a = i * TAU / 40, q = i % 2 ? 1 : .86; flower(g, FSX + cos(a) * 290 * q, lerp(hy, h, .3) + sin(a) * 66 * q, 10, ['#ff8fb8', '#ffffff', '#ffd23f', '#b79bff'][i % 4], '#ffb01f', 5, i); } }
    for (let i = 0; i < 3; i++) { const x = 820 + i * 44, y = hy + 66 + (i % 2) * 6; rr(g, x - 26, y - 34, 52, 34, 12, INK); rr(g, x - 22, y - 30, 44, 26, 9, '#f6cf5b'); el(g, x, y - 17, 9, 9, '#dba52c'); } tufts(g, w, hy + 60, h, 150, R, ['#ff8fb8', '#ffffff', '#ffb347', '#b79bff'], '#3f9545');
  },
  enter() { cam.x = clamp((SC.farm.cx || 600) - VW / 2, 0, Math.max(0, SC.farm.w - VW)); S.uni.slice(0, 2).forEach((u, i) => { if (!rtm.has(u.id)) { const r = rt(u); r.x = i ? 790 : 500; r.d = i ? .55 : .78; r.dir = i ? -1 : 1; r.t = 2; } });  },
  leave() { SC.farm.cx = cam.x + VW / 2; },
  em: () => ({ x: 640, d: .16 }),
  step(dt) {
    for (const u of S.uni) {
      const r = rt(u); r.t -= dt; r.hop = Math.max(0, r.hop - dt * 2.6);
      if (r.st === 'walk') { const dx = r.tx - r.x, dd = r.td - r.d, L = Math.hypot(dx, dd * 380) || 1, v = 78 * fs(r.d); r.x += dx / L * v * dt; r.d += dd * 380 / L * v * dt / 380; r.ph += dt * 8; r.w = Math.min(1, r.w + dt * 5); if (Math.abs(dx) > 4) r.dir = dx > 0 ? 1 : -1; if (L < 6) { r.st = 'idle'; r.t = rnd(1, 4); } }
      else { r.w = Math.max(0, r.w - dt * 5); if (r.t < 0) { const q = Math.random(); if (q < .55) { r.st = 'walk'; r.tx = clamp(r.x + rnd(-330, 330), 70, WW - 70); r.td = clamp(r.d + rnd(-.5, .5), .08, 1); } else if (q < .8) { r.st = 'gras'; r.t = rnd(2, 5); } else { r.st = 'idle'; r.hop = 1; r.t = rnd(1.5, 4); } } }
      r.nk = lerp(r.nk, r.st === 'gras' ? 1.05 : 0, dt * 4);
    }
    if (SC.farm.next && (SC.farm.nt -= dt) < 0) { const u = SC.farm.next; SC.farm.next = null; isFee(u) ? feeSheet(u) : go('care', u); } freiStep(dt);
  },
  draw(g) {
    drawClouds(g, WW, 10, 'rgba(255,255,255,.88)'); const e = SC.farm.em(), L = S.uni.map(u => ({ d: rt(u).d, u })); L.push({ d: e.d }); if (WW > 2000 && cam.x + VW > FSX - 270) L.push({ d: .115, fs: 1 }); L.sort((a, b) => a.d - b.d); let tgt = null; const q = S.quest;
    for (const o of L) {
      if (o.fs) { g.save(); g.translate(FSX, hyF() + 128); g.scale(.98, .98); feenSchloss(g, now, feen()); g.restore(); continue; }
      if (!o.u) { drawEmily(g, S.look, e.x, fy(e.d), .98, { arm: .2 + .2 * sin(now), t: now }); continue; } const u = o.u, r = rt(u), k = fs(r.d), y = fy(r.d); if (r.x < cam.x - 160 || r.x > cam.x + VW + 160) continue;
      const n = Math.round((100 - u.cln) / 14), D = DIRT.map((_, i) => i < n ? .85 : 0); drawTier(g, u, r.x, y, k, r.dir, { walk: r.w, ph: r.ph, hop: sin(r.hop * Math.PI) * 46, neck: r.nk, mouth: r.nk > .8 ? .4 + .4 * sin(now * 9) : 0, dirt: n ? D : null, eye: r.hop > 0 ? 'froh' : null });
      const w = isFee(u) ? null : u.hun < 45 ? u.fav : u.cln < 45 ? 'schwamm' : u.joy < 45 ? 'ball' : null; const tx = r.x + r.dir * 40 * k; if (w) think(g, tx, y - 268 * k, k * 1.05, h => FOOD[w] ? FOOD[w].d(h) : ICON[w](h));
      if ((q === 0 && u.hun < 60) || (q === 1 && u.cln < 60) || (q === 2 && !tgt)) if (!tgt || q === 0 && u.hun < tgt.u.hun) tgt = { u, x: tx, y: y - (w ? 312 : 236) * k };
    }
    freiDraw(g);
  },
  hit(x, y) { let b = null, bd = -1; for (const u of S.uni) { const r = rt(u), k = fs(r.d), Y = fy(r.d); if (Math.abs(x - r.x) < 96 * k && y > Y - 290 * k && y < Y + 24 && r.d > bd) { b = u; bd = r.d; } } return b; },
  tap(x, y) {
    const u = this.hit(x, y); if (u) { const r = rt(u); r.hop = 1; r.st = 'idle'; r.t = 2; sfx.neigh(); hearts(r.x, fy(r.d) - 180 * fs(r.d), 5); this.next = u; this.nt = .42; return; } const e = this.em(); if (Math.abs(x - e.x) < 60 && y < fy(e.d) + 10 && y > fy(e.d) - 220) { sfx.tap(); return lookSheet(); }
    if (WW > 2000 && Math.abs(x - FSX) < 190 && y > hyF() - 210 && y < hyF() + 140) return schlossSheet();
    if (Math.abs(x - 1500) < 130 && y < hyF() + 90 && y > hyF() - 170) { for (let i = 0; i < 4; i++) P({ k: 'heart', c: '#e8354f', x: x + rnd(-40, 40), y, g: 400, life: 1.2, r: 11, rot: 0, vr: 0 }); sfx.pop(); } else if (Math.abs(x - 1190) < 160 && Math.abs(y - lerp(hyF(), VH, .27)) < 40) { sprinkle('w', x, y, 10, .5); sfx.pop(); } else if (y > hyF() + 40) { sprinkle('b', x, y, 5, .4); tone(pick([523, 587, 659, 784, 880]), .3, { v: .12 }); }
  }
};

/* ---------- Pflegen, Füttern, Spielen, Schmücken ---------- */
const C = { tab: 'futter' }; let FEET = '';
const MANES = [['#ff5470', '#ffcf3a', '#42bdf5'], ['#ff4f86', '#ffa9c8', '#ffffff'], ['#3d7be0', '#8fdcff', '#c9b0ff'], ['#0f9d97', '#8be8c4', '#ffe14d'], ['#f4502c', '#ff9f1c', '#ffe14d'], ['#4b2a4f', '#9a78ff', '#ff7ac0'], ['#ffc31f', '#fff0a8', '#ff8fb8']];
const TABS = [['futter', 'Füttern', 'apfel'], ['pflege', 'Pflegen', 'schwamm'], ['spiel', 'Spielen', 'ball'], ['schmuck', 'Schmücken', 'schmuck']];
SC.care = {
  bg(g, w, h) {
    const f = VH - BOT - 78; g.fillStyle = '#f2b36b'; g.fillRect(0, 0, w, h); for (let x = 0, i = 0; x < w; x += 62, i++) { g.fillStyle = ['#efa95c', '#f4b972', '#eca253'][i % 3]; g.fillRect(x, 0, 60, f); line(g, 'rgba(140,70,20,.35)', 3, x, 0, x, f); }
    g.fillStyle = '#c97a3a'; g.fillRect(0, f - 18, w, 20); const wx = w * .5, wr = Math.min(w * .3, 190, f * .4), wy = Math.max(TOP + wr * .7, f * .42); ci(g, wx, wy, wr + 16, INK); ci(g, wx, wy, wr + 11, '#fffaf0'); g.save(); ci(g, wx, wy, wr); g.clip(); g.fillStyle = lin(g, 0, wy - wr, 0, wy + wr, '#6ccbec', '#d8f3ee'); g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2); rainbow(g, wx, wy + wr * .7, wr * .95, wr * .07, Math.PI, TAU, .8); hill(g, w, wy + wr * .5, 14, .02, 1, '#8fd36b', wy + wr + 5); cloud(g, wx - wr * .4, wy - wr * .45, .9); g.restore();
    for (const q of [w * .5 - Math.min(w * .43, 420), w * .5 + Math.min(w * .43, 420)]) { line(g, INK, 5, q, 0, q, TOP + 26); ci(g, q, TOP + 56, 90); g.fillStyle = rad(g, q, TOP + 56, 90, 'rgba(255,240,170,.8)', 'rgba(255,240,170,0)'); g.fill(); rr(g, q - 20, TOP + 26, 40, 56, 14, INK); rr(g, q - 14, TOP + 33, 28, 42, 10, '#ffe58a'); }
    g.fillStyle = lin(g, 0, f, 0, h, '#f8d774', '#e9b844'); g.fillRect(0, f, w, h - f); const R = seeded(3); for (let i = 0; i < 160; i++) { const x = R() * w, y = f + R() * (h - f), a = R() * .8 - .4; line(g, R() > .5 ? '#d99e24' : '#ffe9a0', 4, x, y, x + cos(a) * 26, y + sin(a) * 26); }
  },
  enter(u) { u = u || C.u || S.uni[0]; C.u = u; C.tab = C.tab || 'futter'; C.food = C.eat = C.ball = null; C.tool = null; C.bubs = []; C.hop = 0; C.shake = 0; C.br = 0; C.pet = 0; C.dir = 1; const n = Math.round((100 - u.cln) / 12.5), idx = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5); C.sp = Array(8).fill(0); idx.slice(0, n).forEach(i => C.sp[i] = 1); C.had = n; const q = quest(); if (q && S.quest < 3 && q[3]() < q[4]) C.tab = ['futter', 'pflege', 'spiel'][S.quest]; setTab(C.tab); },
  ready() { const top = TOP + 24; C.y = VH - BOT - 34; C.sc = Math.max(.5, Math.min((C.y - top) / 262, VW / 265, 2.7)); C.x = VW * .5 + 8 * C.sc; if (C.tab === 'spiel') C.sc *= .74; C.sc = Math.max(.5, C.sc); if (C.ball) C.ball = null; if (C.tab === 'spiel' && C.tool !== 'blasen') C.ball = { st: 'rest', x: C.x + 1 * Math.min(VW * .36, 330), y: C.y - 26, r: 0 }; if (!S.seen['c' + C.tab]) { S.seen['c' + C.tab] = 1; if (!Gd.on) say({ futter: 'Zieh den Apfel zum Maul!', pflege: 'Rubbel die braunen Flecken weg!', spiel: 'Tippe den grossen Ball an. Immer wieder!', schmuck: 'Mach dein Einhorn hübsch!' }[C.tab]); } },
  mid() { const Q0 = quest(), gh = gHtml(), sg = gh || (Q0 && Q0[3]() >= Q0[4] && !C.eat && !Gd.on ? questHtml() : ''); const u = C.u, B = (i, v, c) => `<div>${img(i)}<span class="bar"><i style="width:${Math.round(v)}%;background:${c}"></i></span></div>`; return `${sg}<div class="card ${sg ? 'nur' : ''}"><b>${esc(u.name)}</b><span class="lv">${img(magI(u.m)).replace('<img', '<img width="26" height="26"')} Stufe ${u.lv}</span><div class="bars">${B(foodI('apfel'), u.hun, '#e8354f')}${B(icon('schwamm'), u.cln, '#22a7dc')}${B(icon('ball'), u.joy, '#ffb01f')}${B(icon('stab'), u.lv >= 10 ? 100 : u.xp / need(u.lv) * 100, '#8a5cf0')}</div></div>`; },
  bot() {
    const u = C.u; let t = '';
    if (C.tab === 'futter') t = Object.entries(FOOD).map(([k, f]) => `<button class="it ${u.fav === k ? 'fav' : ''}" data-f="${k}" aria-label="${f.n}${f.p ? ', ' + f.p + ' Sterntaler' : ''}">${img(foodI(k))}${f.p ? preis(f.p) : f.n}</button>`).join('');
    if (C.tab === 'pflege') t = [['schwamm', 'Schwamm'], ['buerste', 'Bürste']].map(q => `<button class="it ${C.tool === q[0] ? 'on' : ''}" data-t="${q[0]}">${img(icon(q[0]))}${q[1]}</button>`).join('');
    if (C.tab === 'spiel') t = [['ball', 'Ball'], ['blasen', 'Seifenblasen']].map(q => `<button class="it ${(C.tool || 'ball') === q[0] ? 'on' : ''}" data-t="${q[0]}">${img(icon(q[0]))}${q[1]}</button>`).join('');
    if (u.fee && (C.tab === 'spiel' || C.tab === 'schmuck')) FEET = `<button class="it fe" data-a="feewandel">${img(feeI(u))}Fee sein</button>`; else FEET = C.tab === 'spiel' && zwGl(u).length && !(Gd.on && Gd.tut) ? `<button class="it fe zw" data-a="zwei">${img(icon('zwei'))}Zusammen</button>` : '';
    if (C.tab === 'schmuck') t = Object.entries(ACC).map(([k, n]) => { const l = ACCLV[k] || 1, o = u.lv >= l; return `<button class="it ${u.acc === k ? 'on' : ''}" data-acc="${k}" ${o ? '' : 'disabled'}>${img((k === 'decke' ? uniI : headI)({ ...u, lv: Math.min(u.lv, 4), acc: k }))}${o ? n : 'Stufe ' + l}</button>`; }).join('') + MANES.map((c, i) => `<button class="it sw" data-mane="${i}" aria-label="Mähnenfarbe ${i + 1}"><i style="background:linear-gradient(160deg,${c[0]} 34%,${c[1]} 34% 67%,${c[2]} 67%)"></i></button>`).join('');
    return `<div class="tray t-${C.tab}" style="--fav:url(${heartI()})">${FEET}${t}</div><div class="tabs"><button class="tab" data-go="farm" aria-label="Zurück zur Farm">${img(icon('zurueck'))}</button>${TABS.map(q => `<button class="tab ${C.tab === q[0] ? 'on' : ''}" data-tab="${q[0]}" aria-label="${q[1]}">${img(q[2] === 'apfel' ? foodI('apfel') : icon(q[2]))}<span>${q[1]}</span></button>`).join('')}</div>`;
  },
  mouth() { return { x: C.x + C.dir * 92 * C.sc, y: C.y - 120 * C.sc }; },
  step(dt) {
    C.hop = Math.max(0, C.hop - dt * 1.7); C.shake = Math.max(0, C.shake - dt); C.pet = Math.max(0, C.pet - dt); const u = C.u, M = this.mouth(), f = C.food;
    if (f && f.fly) { f.x = lerp(f.x, M.x, dt * 9); f.y = lerp(f.y, M.y, dt * 9); if (Math.hypot(f.x - M.x, f.y - M.y) < 16) eat(f.k); }
    if (C.eat) { C.eat.t += dt; if (C.eat.t > 1.15) { const F = FOOD[C.eat.k], fav = C.eat.k === u.fav; u.hun = Math.min(100, u.hun + F.v); u.joy = Math.min(100, u.joy + (fav ? 14 : 4)); S.cnt.feed++; xp(u, (fav ? 7 : 4) + (F.p ? 3 : 0)); C.eat = null; C.pet = 1.2; if (fav) C.hop = 1; hearts(M.x - 40 * C.sc, M.y - 60 * C.sc, fav ? 14 : 6); sfx.happy(); say(fav ? 'Mmmh, mein Lieblingsessen!' : 'Mmmh, lecker!'); hud(); save(); } }
    const b = C.ball; if (b) { b.r += dt * (b.st === 'rest' ? 0 : 9); if (b.st !== 'rest') { b.t += dt / .72; const k = Math.min(1, b.t); b.x = lerp(b.x0, b.x1, k); b.y = lerp(b.y0, b.y1, k) - sin(k * Math.PI) * 190 * C.sc / 1.4; if (k >= 1) { if (b.st === 'hin') { C.hop = 1; sfx.boing(); const sd = Math.random() < .5 ? -1 : 1; Object.assign(b, { st: 'her', t: 0, x0: b.x, y0: b.y, x1: C.x + sd * Math.min(VW * .36, 330), y1: C.y - 26 }); b.sd = sd; S.cnt.play++; C.n = (C.n || 0) + 1; u.joy = Math.min(100, u.joy + 8); u.hun = Math.max(5, u.hun - 1); xp(u, 2); star4(b.x, b.y); hearts(C.x, C.y - 230 * C.sc, 4); if (C.n % 5 === 0) { confetti(C.x, C.y - 200, 40, 120); sfx.crowd(); banner(`${C.n} Mal!`); say('Super gespielt!'); } hud(); } else { b.st = 'rest'; b.x = b.x1; b.y = b.y1; C.dir = b.sd; } } } }
    if (C.tab === 'spiel' && C.tool === 'blasen') { if (C.bubs.length < 9 && Math.random() < dt * 2.6) C.bubs.push({ x: rnd(50, VW - 50), y: VH - BOT, r: rnd(24, 46), v: rnd(45, 95), o: rnd(9), c: pick(['#bff0ff', '#ffd0e4', '#d6ffd9', '#fff0a8']) }); for (let i = C.bubs.length - 1; i >= 0; i--) { const q = C.bubs[i]; q.y -= q.v * dt; q.x += sin(now * 1.6 + q.o) * 26 * dt; if (q.y < TOP - 30) C.bubs.splice(i, 1); else if (C.hop <= 0 && Math.random() < dt * .5 && Math.hypot(q.x - (C.x + C.dir * 80 * C.sc), q.y - (C.y - 235 * C.sc)) < 70) { C.hop = 1; popB(i); } } }
  },
  draw(g) {
    const u = C.u, M = this.mouth(), f = C.food, near = f && Math.hypot(f.x - M.x, f.y - M.y) < 200 * C.sc / 1.4, sat = C.eat ? .5 + .5 * sin(C.eat.t * 17) : near ? .9 : 0; let hd = 0; if (f) hd = clamp((f.y - M.y) / 700, -.2, .3); if (C.shake) hd = sin(C.shake * 18) * .16; if (C.ball && C.ball.st !== 'rest') hd = -.12;
    drawUni(g, u, C.x, C.y, C.sc, C.dir, { hop: sin(C.hop * Math.PI) * 42, mouth: sat, head: hd, dirt: C.sp, eye: C.pet > 0 || C.hop > .2 ? 'froh' : null, glow: u.lv >= 8 ? '#fff0a8' : null });
    if (C.eat) { const k = 1 - Math.min(1, C.eat.t); if (k > .05) { g.save(); g.translate(M.x + C.dir * 14 * C.sc, M.y); const z = C.sc * .95 * (.35 + .65 * k); g.scale(z, z); FOOD[C.eat.k].d(g); g.restore(); if (Math.random() < .3) P({ x: M.x, y: M.y, c: pick(['#ffd98a', '#ff8a5c', '#fff']), r: rnd(3, 7), vx: rnd(-90, 90), vy: rnd(-90, 30), g: 500, life: .8 }); } }
    if (C.ball) { g.save(); el(g, C.ball.x, C.y - 2, 32, 7, 'rgba(80,40,20,.2)'); g.translate(C.ball.x, C.ball.y); ballD(g, 30, C.ball.r); g.restore(); }
    C.bubs.forEach(q => { ci(g, q.x, q.y, q.r, rgba(q.c, .3)); bub(g, q.x, q.y, q.r, q.c); });
    if (f) { g.save(); g.translate(f.x, f.y); const z = Math.max(1.1, C.sc * .8); g.scale(z, z); FOOD[f.k].d(g); g.restore(); }
    if (ptr.down && C.tab === 'pflege' && C.tool) { g.save(); g.translate(ptr.x, ptr.y); const z = Math.max(1.2, C.sc * .85); g.scale(z, z); ICON[C.tool](g); g.restore(); }
    else if (0) { const i = C.sp.findIndex(a => a > 0), d = DIRT[i], x = C.x + d[0] * C.sc + sin(now * 5) * 24, y = C.y + d[1] * C.sc; g.save(); g.globalAlpha = .9; g.translate(x, y); g.scale(1.4, 1.4); ICON.schwamm(g); g.restore(); }
  },
  on(x, y) { const X = (x - C.x) / C.sc * C.dir, Y = (y - C.y) / C.sc; return X > -76 && X < 108 && Y > -200 && Y < 0 ? [X, Y] : null; },
  tap(x, y) { const b = C.ball; if (b && b.st === 'rest') { C.dir = b.x > C.x ? 1 : -1; const M = { x: C.x + C.dir * 84 * C.sc, y: C.y - 238 * C.sc }; Object.assign(b, { st: 'hin', t: 0, x0: b.x, y0: b.y, x1: M.x, y1: M.y }); sfx.tap(); return; } for (let i = C.bubs.length - 1; i >= 0; i--) if (Math.hypot(x - C.bubs[i].x, y - C.bubs[i].y) < C.bubs[i].r + 16) return popB(i); if (this.on(x, y) && C.hop <= 0) { C.hop = 1; sfx.neigh(); hearts(x, y, 5); } },
  move(x, y, dx, dy) {
    const p = this.on(x, y), L = Math.hypot(dx, dy); if (!p || L < 1) return; C.pet = .5; C.br += L;
    if (C.tab === 'pflege' && C.tool === 'schwamm') { let hit = 0; DIRT.forEach((d, i) => { if (C.sp[i] > 0 && Math.hypot(p[0] - d[0], p[1] - d[1]) < 34) { C.sp[i] = Math.max(0, C.sp[i] - .018 * Math.min(L, 14)); hit = 1; } }); if (C.br > 16) { C.br = 0; sfx.scrub(); for (let i = 0; i < 3; i++) P({ k: 'foam', x: x + rnd(-26, 26), y: y + rnd(-20, 20), vy: rnd(-20, 20), g: 40, r: rnd(6, 15), life: rnd(.8, 1.7) }); } if (hit) { C.u.cln = 100 - C.sp.reduce((a, b) => a + b, 0) * 12.5; if (!C.sp.some(a => a > 0)) { C.u.cln = 100; S.cnt.wash++; xp(C.u, 10); C.hop = 1; sfx.happy(); sprinkle('r', C.x, C.y - 120 * C.sc, 34); hearts(C.x, C.y - 200 * C.sc, 8); say('Blitzblank! Vielen Dank!'); save(); } hud(); } }
    else if (C.br > (C.tool === 'buerste' ? 26 : 60)) { C.br = 0; if (C.tool === 'buerste') { P({ k: 'spark', c: pick(RB), x, y, vx: rnd(-60, 60), vy: rnd(-90, 0), r: rnd(8, 15), life: 1 }); sfx.scrub(); } else hearts(x, y, 1); if (C.u.joy < 100) { C.u.joy = Math.min(100, C.u.joy + .8); C.xpb = (C.xpb || 0) + 1; if (C.xpb % 12 === 0) xp(C.u, 1); } if (Math.random() < .2) hud(); }
  }
};
let _hi; const heartI = () => _hi || (_hi = mk('heart', 60, 60, g => heart(g, 30, 30, 22, '#e8356d')));
function star4(x, y) { for (let i = 0; i < 8; i++) P({ k: 'star', c: '#ffd23f', x, y, vx: rnd(-200, 200), vy: rnd(-200, 80), g: 260, r: rnd(7, 13), life: .9 }); }
function popB(i) { const q = C.bubs[i]; C.bubs.splice(i, 1); sprinkle('w', q.x, q.y, 6, .4); star4(q.x, q.y); sfx.pop(); C.u.joy = Math.min(100, C.u.joy + 3); C.pn = (C.pn || 0) + 1; if (C.pn % 3 === 0) xp(C.u, 1); hud(); }
function setTab(t) { C.tab = t; C.tool = t === 'pflege' ? 'schwamm' : null; C.ball = null; C.bubs = []; C.food = null; C.dir = 1; }
function eat(k) { const u = C.u; C.food = null; if (C.eat) return; if (u.hun >= 97) { C.shake = .9; sfx.no(); say('Ich bin satt. Danke!'); toast('Satt und zufrieden!'); return; } if (FOOD[k].p && !pay(FOOD[k].p)) return; C.eat = { k, t: 0 }; sfx.bite(); hud(); }
function lookSheet() {
  const L = S.look, sw = (k, a) => `<div class="opt">${a.map((c, i) => `<button class="${L[k] === i ? 'on' : ''}" style="background:${c}" data-look="${k}" data-i="${i}" aria-label="${{ hair: 'Haarfarbe', skin: 'Hautfarbe', coat: 'Mantelfarbe' }[k]} ${i + 1}"></button>`).join('')}</div>`;
  sheet('Emilys Garderobe', `<div class="row" style="align-items:flex-start;gap:20px"><img class="por" style="width:210px" src="${mk('E' + Object.values(L).join(), 300, 400, g => drawEmily(g, L, 142, 380, 1.72, { t: 1, arm: .8, mouth: .4 }))}" alt="Emily"><div><h3>Haare</h3>${sw('hair', HAIR)}<h3>Haut</h3>${sw('skin', SKIN)}<h3>Mantel</h3>${sw('coat', COAT)}<h3>Hut</h3><div class="opt">${HATS.map((h, i) => `<button class="${L.hat === i ? 'on' : ''}" style="background:#ffe3ec" data-look="hat" data-i="${i}" aria-label="${h}">${img(mk('hat' + i + L.hair + L.coat + L.skin, 100, 100, g => drawEmily(g, { ...L, hat: i }, 50, 158, .82, { t: 1, noShadow: 1 })))}</button>`).join('')}</div></div></div>`);
}
