'use strict';
/* Kritzelritter: forging by hand. Three short steps, all with the finger: heat it, hammer the seam, engrave a rune.
   The precision decides how good the piece becomes, and the drawn rune stays visible on it. */
const Smith = env => {
  const { L, W, Body, Art, Scene, say, spark, scraps, text, rand, clamp } = env, el = id => document.getElementById(id), lenOf = Strokes.len, CXP = 18, CYP = -64, SIZE = 86;
  // the seams, in a box of 100 units around the middle of the piece. The better it already is, the trickier the line.
  const SEAM = {
    helm: ['M-34 14 Q-34 -30 0 -32 Q34 -30 34 14', 'M-36 12 Q-20 -2 -12 -24 Q0 -40 12 -24 Q20 -2 36 12', 'M-38 12 L-24 -16 L-11 6 L0 -26 L11 6 L24 -16 L38 12'],
    brust: ['M-28 -26 Q-30 24 0 30 Q30 24 28 -26', 'M-26 -30 L0 2 L26 -30 L24 30 L-24 30', 'M-28 -28 L28 -12 L-28 4 L28 18 L-20 34'],
    arme: ['M-6 -36 Q24 -18 0 0 Q-24 18 6 36', 'M-18 -34 L16 -20 L-14 -2 L16 14 L-10 34', 'M-16 -36 Q26 -34 14 -14 Q0 0 -14 -8 Q-24 20 14 14 Q16 34 -14 36'],
    beine: ['M-16 -36 L-14 18 Q0 34 30 26', 'M-18 -36 Q14 -24 -10 -4 Q-24 18 8 14 L32 30', 'M-20 -34 L12 -26 L-16 -8 L14 2 L-14 16 L34 30'],
  };
  // the griffin's pieces are finer work: feather lines, and they heat up faster
  const FEATHER = {
    helm: ['M-34 16 Q-30 -26 6 -28 Q34 -26 36 0', 'M-34 14 Q-36 -30 0 -30 Q20 -30 34 -4 Q14 -14 -4 -8', 'M-36 10 Q-28 -8 -30 -22 Q-14 -18 -8 -32 Q6 -22 18 -30 Q22 -14 36 -10'],
    brust: ['M-26 -26 Q-14 -10 0 -24 Q14 -10 26 -26 Q30 16 0 32', 'M-28 -20 Q-14 -2 0 -18 Q14 -2 28 -18 Q24 10 14 4 Q0 22 -14 6 Q-24 22 -20 30', 'M30 -24 Q-34 -40 -30 4 Q-26 34 6 28 Q26 20 18 0 Q8 -14 -6 0'],
    arme: ['M-16 -34 Q20 -20 -6 4 Q-20 20 14 34', 'M14 -36 L-14 -18 L16 -4 L-12 14 L14 34', 'M0 -36 Q24 -26 10 -8 Q-18 0 -12 18 Q0 34 18 20'],
    beine: ['M14 -36 Q-20 -20 -10 10 Q-4 26 30 28', 'M-14 -36 L12 -18 L-12 0 L10 16 L32 30', 'M-16 -32 Q16 -34 10 -14 Q-20 -6 -12 14 Q4 30 32 22'],
  };
  const sample = (d, n) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const T = e.getTotalLength(); return Array.from({ length: n + 1 }, (_, i) => { const p = e.getPointAtLength(T * i / n); return { x: p.x, y: p.y }; }); };
  const near = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
  let J = null;

  /* o: { set, slot, only } only: just a new rune on a finished piece */
  function start(o) {
    const s = env.s, D = W.TROPHY[o.set].p[o.slot], old = L.pieceOf(s, o.set, o.slot), f = L.hero(s); f.gear = { ...f.gear, waffe: 'hammer' }; f.shield = 0; const b = Body.make(-47, 1); for (let i = 0; i < 40; i++) Body.step(b, 1 / 60);
    J = { ...o, D, old, f, b, t: 0, phase: '', slowmo: 1, heat: 0, hold: false, score: {}, runes: L.runesOpen(s) || o.only, first: !s.forged, hot: 0, spark: 0, pump: 0 }; J.look = { ...f.look, runes: undefined }; phase(o.only ? 'wahl' : 'glut'); return J;
  }
  function phase(p) {
    J.phase = p; J.t = 0; const n = J.runes ? 3 : 2, step = { glut: 1, hammer: 2, wahl: 3, gravur: 3 }[p]; if (step) { const A = el('hudA'), B = el('hudB'); A.q = B.q = null; A.innerHTML = '<div class="jp"><h3></h3></div>'; A.querySelector('h3').textContent = J.D.n; B.innerHTML = J.only ? '' : `<div class="jp steps">${[tr('Glut'), tr('Hämmern'), tr('Gravur')].slice(0, n).map((q, i) => `<i class="${i + 1 < step ? 'done' : i + 1 === step ? 'on' : ''}">${q}</i>`).join('')}</div>`; }
    if (p === 'glut') { const w = .15 - (J.old ? J.old.q : 0) * .014; J.zone = [.8 - w / 2, .8 + w / 2]; env.hint(tr('Halte den Finger gedrückt und lass im goldenen Bereich los!')); }
    if (p === 'hammer') { const list = (J.set === 'greif' ? FEATHER : SEAM)[J.slot], k = J.old ? Math.min(2, Math.ceil(J.old.q / 2)) : 0; J.seam = sample(list[k], 64).map(q => ({ x: CXP + q.x * SIZE / 100, y: CYP + q.y * SIZE / 100, on: false })); J.time = 5.5 + (k ? 1 : 0) + J.score.glut * 1.5 + (J.first ? 2 : 0); J.left = J.time; J.off = []; J.line = null; J.lines = []; env.hint(tr('Fahr die glühende Naht nach, bevor das Stück abkühlt!')); }
    if (p === 'wahl') env.hint(tr('Such dir eine Rune aus. Ihre Form bestimmt, was sie kann.')); if (p === 'gravur') { J.line = null; J.shown = env.T; env.hint(`${tr('{0}: merk dir die Form und zeichne sie aufs Metall!', J.rune === 'herz' ? tr('Herz') : W.TECH[J.rune].n)}`); } ink();
  }
  function ink() {
    const e = el('inks'), p = J.phase; e.k = 'smith'; e.f = J; const back = `<button id="flee" class="quiet">${tr('Zurück')}</button>`, bind = () => { if (el('flee')) el('flee').onclick = () => env.leave(); };
    if (p === 'glut') { e.innerHTML = `<div class="ink on" style="--c:#d0701f">${tr('Glut')}<span><s style="width:0"></s></span></div>${J.touched ? '' : back}`; bind(); } else if (p === 'hammer') e.innerHTML = `<div class="ink on" style="--c:#d0701f">${tr('Hitze')}<span><s></s></span></div>`;
    else if (p === 'wahl' || p === 'gravur') { const ids = ['herz', ...Object.keys(W.TECH).filter(t => t !== 'herz' && L.knows(env.s, t))]; e.innerHTML = `<div class="runes">${ids.map(t => `<button data-r="${t}" class="${t === J.rune ? 'sel' : ''}"><svg class="shape" viewBox="0 0 50 50"><path d="${W.TECH[t].path}" fill="none" stroke="#b0561a" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg><small>${t === 'herz' ? tr('Heilt dich') : W.TECH[t].n}</small></button>`).join('')}</div>${J.old && J.old.rune && !J.only ? `<button id="keep" class="quiet">${tr('Alte Rune behalten')}</button>` : J.only ? back : ''}`; bind(); e.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { Sound.play('tap'); J.rune = b.dataset.r; J.ideal = sample(W.TECH[J.rune].path, 60); phase('gravur'); }; }); if (el('keep')) el('keep').onclick = () => finish(null); const k = e.querySelector('.runes'); if (J.rune) { const q = k.querySelector('.sel'); k.scrollLeft = q.offsetLeft - k.clientWidth / 2 + 30; } }
    else e.innerHTML = '';
  }
  const bar = v => { const q = el('inks').querySelector('s'); if (q) q.style.width = clamp(v, 0, 1) * 100 + '%'; };

  const rate = v => v > .88 ? tr('Meisterhaft!') : v > .7 ? tr('Sehr gut!') : v > .45 ? tr('Ganz ordentlich') : tr('Naja...');
  function release() {
    J.hold = false; if (J.phase !== 'glut' || J.done) return; if (J.heat < .5) { env.hint(tr('Noch zu kalt. Halte länger gedrückt!')); return; } J.done = true; J.doneT = env.T; const [a, c] = J.zone, m = (a + c) / 2, d = Math.abs(J.heat - m), h = (c - a) / 2, v = J.heat >= 1 ? .15 : d < h ? 1 - .12 * d / h : clamp(.85 - (d - h) * 5, .2, .85); J.score.glut = v;
    env.hint(''); say(CXP, -112, J.heat >= 1 ? tr('Überhitzt!') : d < h ? tr('Perfekte Glut!') : J.heat < a ? tr('Etwas zu früh') : tr('Etwas zu heiss'), v > .8 ? '#b8791a' : '#c0392f', 12, 6, 1.2); Sound.play(d < h ? 'coin' : 'no'); J.next = .95;
  }
  const pen = {
    down(p) {
      if (J.phase === 'glut' && !J.done) { J.hold = true; if (!J.touched) { J.touched = true; env.pay(J); ink(); } }
      if (J.phase === 'hammer' && !J.done) { J.line = [p]; J.lines.push(J.line); strike(p, p); } if (J.phase === 'gravur' && !J.done) J.line = [p];
    },
    move(p) {
      if (J.done || !J.line) return; const a = J.line[J.line.length - 1]; if (Math.hypot(p.x - a.x, p.y - a.y) < 1.2) return; J.line.push(p); if (J.phase === 'hammer') strike(a, p); else if (J.phase === 'gravur') { if (J.line.length % 3 === 0) Sound.play('draw'); if (J.line.length % 5 === 0) spark(p.x, p.y, 3.5, '#ffd36a'); if (lenOf(J.line) > 420) pen.up(); }
    },
    up() {
      if (J.phase === 'glut') return release(); if (!J.line) return; if (J.phase === 'hammer') { J.line = null; return; }
      if (J.phase === 'gravur' && !J.done) { const l = J.line; if (l.length < 6 || lenOf(l) < 40) { J.line = null; env.hint(tr('Etwas grösser, bitte!')); return; } const r = Strokes.read(l), v0 = L.runeMatch(l, J.ideal), v = r && r.id === J.rune ? Math.max(.5, v0) : v0; if (v < .3) { J.line = null; J.shown = env.T; Sound.play('no'); env.hint(tr('Das kann keiner lesen. Versuch es nochmals!')); return; } J.score.rune = v; finish(l); }
    },
  };
  // the hammer follows the finger: every bit of the seam that it reaches rings
  function strike(a, p) {
    let best = 99; for (let i = 1; i < J.seam.length; i++) best = Math.min(best, near(p, J.seam[i - 1], J.seam[i])); J.off.push(best); let n = 0; for (const q of J.seam) if (!q.on && near(q, a, p) < 6) { q.on = true; n++; } J.acc = (J.acc || 0) + n;
    J.at = p; if (J.acc >= 4) { J.acc = 0; J.blow = env.T; Sound.play('anvil1'); env.cam.sh = Math.max(env.cam.sh, 2.2); spark(p.x, p.y, 7, '#ffd36a'); scraps(p.x, p.y, '#ff9d2e', 4, 0, -1, 120); }
    if (J.seam.every(q => q.on)) seamDone();
  }
  function seamDone() {
    if (J.done) return; J.done = true; J.line = null; const on = J.seam.filter(q => q.on).length / J.seam.length, avg = J.off.length ? J.off.reduce((a, q) => a + q, 0) / J.off.length : 9, v = clamp(on * clamp(1.12 - avg / 11, .3, 1), .05, 1); J.score.naht = v; env.hint(''); say(CXP, -112, rate(v), v > .45 ? '#b8791a' : '#c0392f', 12, 6, 1.3); Sound.play(v > .45 ? 'combo' : 'no'); Sound.play('sizzle'); J.next = 1.1;
  }
  function finish(l) {
    J.done = true; if (J.only) env.pay(J); if (l) { const xs = l.map(p => p.x), ys = l.map(p => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, m = 100 / Math.max(w, h, 1); J.runeOut = { id: J.rune, v: 4 + Math.round(J.score.rune * 12), pts: Strokes.even(l, Math.min(40, 14 + Math.round(lenOf(l) * m / 22))).map(p => [Math.round((p.x - x0 - w / 2) * m), Math.round((p.y - y0 - h / 2) * m)]) }; J.line = l; say(CXP, -112, rate(J.score.rune), '#b8791a', 12, 6, 1.3); Sound.play('combo'); } else J.runeOut = null;
    env.hint(''); J.glowT = env.T; J.phase = 'end'; J.t = 0; for (let i = 0; i < 10; i++) spark(CXP + (rand() - .5) * 60, CYP + (rand() - .5) * 50, 5, '#ffe27a'); J.b.act = null; J.b.mood = 'win'; el('inks').innerHTML = '';
  }

  function tick(dt) {
    J.t += dt; const b = J.b; if (J.next > 0) { J.next -= dt; if (J.next <= 0) { J.done = false; if (J.phase === 'glut') { J.hot = 1; phase('hammer'); } else if (J.runes) phase('wahl'); else finish(null); } }
    if (J.phase === 'glut') {
      if (J.hold && !J.done) { J.heat = Math.min(1, J.heat + dt * (.24 + .42 * J.heat) * (J.set === 'greif' ? 1.3 : 1)); J.pump += dt * (7 + J.heat * 7); if (Math.sin(J.pump) > 0 && !J.puff) { J.puff = true; Sound.play('bellow'); for (let i = 0; i < 4; i++) env.flame(CXP + (rand() - .5) * 30, -34, 3 + J.heat * 4); } if (Math.sin(J.pump) < 0) J.puff = false; if (J.heat >= 1) release(); } else if (!J.done && J.heat > 0) J.heat = Math.max(0, J.heat - dt * .16);
      bar(J.heat); b.act = J.hold || J.heat > 0 && !J.done ? { kind: 'fist', pt: { x: -26, y: -52 + Math.sin(J.pump) * 9 } } : null; if (rand() < dt * (3 + J.heat * 22)) env.flame(CXP + (rand() - .5) * 34, -33, 2.5 + J.heat * 4);
    }
    if (J.phase === 'hammer') { if (!J.done && J.t > .5) { J.left -= dt; bar(J.left / J.time); if (J.left <= 0) seamDone(); } if (!J.done) J.hot = clamp(J.left / J.time, 0, 1) * .85 + .15; const beat = env.T - (J.blow || -9); b.act = J.line || beat < .2 ? { kind: 'sword', pt: { x: -14, y: beat < .12 ? -34 : -74 } } : null; }
    else b.act = J.phase === 'glut' ? b.act : null; if (J.phase === 'wahl' || J.phase === 'gravur') J.hot = Math.max(.12, J.hot - dt * .5);
    if (J.phase === 'end') { J.hot = Math.max(.1, J.hot - dt * .4); if (J.t > 1.5 && !J.told) { J.told = true; env.result(J); } }
    const n = Math.max(1, Math.ceil(dt / .0085)); for (let i = 0; i < n; i++) if (dt > 1e-5) Body.step(b, dt / n, 90);
  }
  // red to yellow, laid over the painted piece
  function hotOf(p) { return p.hot || (p.hot = (() => { const c = Paint.canvas(p.c.width, p.c.height), q = c.getContext('2d'), G = q.createRadialGradient(c.width / 2, c.height * .5, 0, c.width / 2, c.height * .5, Math.max(c.width, c.height) * .6); q.drawImage(p.c, 0, 0); q.globalCompositeOperation = 'source-atop'; G.addColorStop(0, 'rgba(255,214,96,.86)'); G.addColorStop(.6, 'rgba(255,138,42,.84)'); G.addColorStop(1, 'rgba(214,60,24,.84)'); q.fillStyle = G; q.fillRect(0, 0, c.width, c.height); return c; })()); }
  function piece(g, x, y, size, hot) { const p = Art.pieceOf(J.look, J.slot, J.set, Math.min(8, Math.ceil(env.kz() * 1.7))), m = size / Math.max(p.rw, p.rh); g.save(); g.translate(x, y); g.scale(m, m); g.translate(-p.rx - p.rw / 2, -p.ry - p.rh / 2); if (hot > .05) { g.shadowColor = `rgba(255,140,40,${hot})`; g.shadowBlur = 40 * hot; } g.drawImage(p.r, p.rx, p.ry, p.rw, p.rh); g.shadowColor = 'transparent'; g.drawImage(p.c, p.x, p.y, p.w, p.h); if (hot > 0) { g.globalAlpha = clamp(hot, 0, 1); g.drawImage(hotOf(p), p.x, p.y, p.w, p.h); } g.restore(); }
  const line = (g, P, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke(); };
  const glow = (g, P, k = 1) => { for (const [w, c] of [[8 * k, '#4a2010'], [5.4 * k, '#ff9d2e'], [2.2 * k, '#fff0ae']]) line(g, P, w, c); };
  function draw() {
    const g = env.g, T = env.T, p = J.phase, put = (s, x, y, a = 0, sx = 1, sy = 1) => { Art.put(g, s, x, y, a, sx, sy, true); Art.put(g, s, x, y, a, sx, sy); }; env.world(false, 'schmiede'); env.top();
    g.fillStyle = 'rgba(40,24,28,.26)'; g.beginPath(); g.ellipse(-47, 1.5, 21, 4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(CXP, 2, 44, 5, 0, 0, 7); g.fill();
    if (p === 'glut') {
      put(Scene.tool('esse', env.kz()), CXP, 0); put(Scene.tool('balg', env.kz()), -21, -45, .32 + Math.sin(J.pump) * .1, .86, .86 * (1 + Math.sin(J.pump) * .3)); const h = J.heat, q = g.createRadialGradient(CXP, -38, 2, CXP, -38, 46); q.addColorStop(0, `rgba(255,170,60,${.35 + h * .5})`); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(-60, -110, 160, 130); piece(g, CXP, -52, 40, h); env.effects(); Art.knight(g, env.kitOf(J.f), { ...J.f, shield: 0 }, J.b, { ex: 'ok' });
      // the gauge
      const x = 66, y0 = -104, H2 = 92, Y = v => y0 + H2 * (1 - v), w = 9; g.beginPath(); g.roundRect(x - w / 2 - 2.4, y0 - 2.4, w + 4.8, H2 + 4.8, 6); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#453026'; g.stroke(); g.beginPath(); g.roundRect(x - w / 2, y0, w, H2, 4); g.fillStyle = '#e6dac6'; g.fill(); const G2 = g.createLinearGradient(0, y0 + H2, 0, y0); G2.addColorStop(0, '#8f2f1c'); G2.addColorStop(.55, '#e06a24'); G2.addColorStop(1, '#ffd35a'); g.fillStyle = G2; g.fillRect(x - w / 2, Y(h), w, H2 * h);
      const [a, c] = J.zone; g.beginPath(); g.roundRect(x - w / 2 - 2.6, Y(c), w + 5.2, H2 * (c - a), 2); g.lineWidth = 3.4; g.strokeStyle = '#fffdf6'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#d99a1c'; g.stroke(); g.fillStyle = 'rgba(255,226,120,.45)'; g.fill(); g.beginPath(); g.moveTo(x - w / 2 - 3, Y(h)); g.lineTo(x - w / 2 - 9, Y(h) - 4); g.lineTo(x - w / 2 - 9, Y(h) + 4); g.closePath(); g.lineWidth = 2.4; g.strokeStyle = '#fffdf6'; g.stroke(); g.fillStyle = '#453026'; g.fill(); if (J.first && !J.touched) text(CXP, -88, tr('Drücken und halten'), '#a8500f', 10);
      return;
    }
    put(Scene.tool('amboss', env.kz()), CXP, 0); Art.knight(g, env.kitOf(J.f), { ...J.f, shield: 0 }, J.b, { ex: 'ok' }); piece(g, CXP, CYP, SIZE, J.hot);
    if (p === 'hammer') {
      const S = J.seam; line(g, S, 9, 'rgba(255,253,246,.92)'); line(g, S, 6, '#7a2f14'); for (let i = 1; i < S.length; i++) line(g, [S[i - 1], S[i]], S[i].on ? 4.6 : 2.6, S[i].on ? '#fff0a8' : `hsl(${22 + Math.sin(T * 6 + i) * 8} 96% 56%)`); if (!S.some(q => q.on)) { const q = S[Math.floor((T * 22) % 64)]; g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fillStyle = 'rgba(61,102,173,.32)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fffdf6'; g.stroke(); }
      env.effects(); if (J.line && J.at) { const k = clamp((T - (J.blow || 0)) * 7, 0, 1); put(env.kitOf(J.f).weapon('hammer'), J.at.x + 21, J.at.y - 4, -1.05 + .55 * Math.sin(k * Math.PI), 1, 1); }
    }
    if (p === 'gravur' || p === 'wahl') { if (p === 'gravur' && !J.line) { const a = clamp(2.1 - (T - J.shown), 0, 1); if (a) { g.globalAlpha = a * .9; g.setLineDash([5, 4]); const P = J.ideal.map(q => ({ x: CXP + (q.x - 25) * 1.45, y: CYP + (q.y - 25) * 1.45 })); line(g, P, 5, '#fffdf6'); line(g, P, 2.8, '#c0561a'); g.setLineDash([]); g.globalAlpha = 1; } } if (J.line) glow(g, J.line); env.effects(); }
    if (p === 'end') { if (J.runeOut && J.line) glow(g, J.line, 1 + Math.max(0, .5 - (T - J.glowT)) * 1.2); env.effects(); }
  }
  return { start, tick, draw, pen, get J() { return J; } };
};
