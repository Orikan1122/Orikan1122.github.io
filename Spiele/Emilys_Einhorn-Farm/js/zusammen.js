'use strict';
/* ---------- Zusammenziehen: zwei gleiche Einhörner werden ein starkes ---------- */
const ZW = { a: null, b: null, sel: [], st: '', t: 0, r: 0, rt: 0, n: [0, 0, 0], hz: [], wo: [], U: [], F: {}, tip: null, tx: '', idle: 0, top: 0, bl: 0 };
const zwOk = u => !u.fee && u.lv < 10, zwGl = u => zwOk(u) ? S.uni.filter(v => v !== u && v.m === u.m && zwOk(v)) : [], zwAlle = () => S.uni.filter(u => zwGl(u).length);
/* gesammelte Freundschaft beider Einhörner zusammenzählen; dazu Extra-Stufen für Herzen */
const zwSum = u => { let t = u.xp; for (let l = 1; l < u.lv; l++) t += need(l); return t; }, zwBonus = n => n >= 12 ? 3 : n >= 7 ? 2 : 1;
function zwErg(a, b, bo) { let t = zwSum(a) + zwSum(b), l = 1; while (l < 10 && t >= need(l)) { t -= need(l); l++; } const L = Math.min(10, l + bo); return [L, L >= 10 ? 0 : t]; }
const zwKraft = u => zwSum(u) + u.rar * 5;
/* ---------- Auswahl ---------- */
function zwPaar(u) { const G0 = zwGl(u).sort((x, y) => zwKraft(y) - zwKraft(x)); ZW.sel = [u, zwKraft(u) >= zwKraft(G0[0]) ? G0[G0.length - 1] : G0[0]]; }
function zwOrd() { [ZW.a, ZW.b] = [...ZW.sel].sort((x, y) => zwKraft(y) - zwKraft(x)); }
function zwFuss() {
  zwOrd(); const { a, b } = ZW, rar = Math.max(a.rar, b.rar), v = zwErg(a, b, 1)[0], n = zwErg(a, b, 3)[0], P1 = (u, t, c = '') => `<span class="gl1 ${c}">${img(uniI0(u))}<i>${t}</i></span>`;
  return `<div class="gl">${P1(a, 'Stufe ' + a.lv)}<b>+</b>${P1(b, 'Stufe ' + b.lv)}<b>=</b>${P1({ ...a, rar, lv: n, _p: undefined }, v === n ? 'Stufe ' + n : `Stufe ${v} bis ${n}`, 'neu')}</div><button class="btn" data-a="zwlos">Zusammenziehen!</button>`;
}
function zwWahl(u) {
  const L = zwAlle().sort((x, y) => x.m === y.m ? zwKraft(y) - zwKraft(x) : MK.indexOf(x.m) - MK.indexOf(y.m)); if (!L.length) return; u = u && L.includes(u) ? u : [...L].sort((x, y) => zwKraft(y) - zwKraft(x))[0]; zwPaar(u); if (!Gd.on) say('Welche zwei sollen zusammen?');
  sheet(L.length > 2 ? 'Welche zwei sollen zusammen?' : 'Zwei gleiche Einhörner!', `${L.length > 2 ? `<div class="grid zwg">${L.map(u => `<button class="tile ${ZW.sel.includes(u) ? 'on' : ''}" data-zwei="${u.id}" aria-pressed="${ZW.sel.includes(u)}">${img(uniI0(u))}<img class="mg" src="${magI(u.m)}" alt="${MAG[u.m].n}">${esc(u.name)}</button>`).join('')}</div>` : ''}<div class="${L.length > 2 ? 'unten zwf' : 'zwf'}" id="zwf">${zwFuss()}</div>`, 'zwb');
}
function zwTipp(id) {
  const u = S.uni.find(u => u.id === id); if (!u) return; sfx.tap(); if (!ZW.sel.includes(u)) { if (u.m === ZW.sel[0].m) ZW.sel = [ZW.sel[1], u]; else zwPaar(u); say(MAG[u.m].n + '!'); }
  document.querySelectorAll('[data-zwei]').forEach(x => { const o = ZW.sel.some(u => u.id === +x.dataset.zwei); x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); $('zwf').innerHTML = zwFuss();
}
/* Knopf auf der Farm: nur wenn es zwei gleiche gibt */
function zwKnopf() { if (Gd.on && Gd.tut) return ''; const L = zwAlle(); if (!L.length) return ''; const a = L[0], b = zwGl(a)[0]; return `<button class="zwk ${quest() === QZ && !S.cnt.zwei ? 'hint' : ''}" data-a="zwei" aria-label="Zwei gleiche Einhörner zusammenziehen">${img(headI0(a))}${img(icon('zwei'))}<img class="r" src="${headI0(b)}" alt=""></button>`; }

/* ---------- Spielfeld ---------- */
const ZWP = [[[.13, .84], [.87, .1]], [[.12, .16], [.88, .94]], [[.2, 1], [.8, .04]]], ZWQ = [[[.04, .72], [.96, .72]], [[.03, .22], [.97, .9]], [[.05, 1], [.95, .16]]];
/* im breiten Querformat steht der Zurück-Knopf links neben dem Spielfeld, dann ist unten mehr Platz */
const zwU = () => VW > 1560 ? 26 : BOT;
const zwK = () => VH > VW * 1.1 ? .84 : .92, zwB = () => Math.min(VW, 1240);
function zwHeim(i) { const k = zwK(), hoch = VH > VW * 1.1, q = (hoch ? ZWP : ZWQ)[Math.min(2, ZW.r)][i], x0 = VW / 2 - zwB() / 2 + 84 * k, x1 = VW / 2 + zwB() / 2 - 84 * k, y0 = ZW.top + 232 * k, y1 = VH - zwU() - 34; return { x: lerp(x0, x1, q[0]), y: lerp(y0, Math.max(y0, y1), q[1]) }; }
const zwM = u => ({ x: u.x, y: u.y - 104 * zwK() });
/* Punkt auf dem Weg von einem Einhorn zum anderen: t entlang, o quer dazu */
function zwOrt(t, o) { const k = zwK(), a = zwHeim(0), b = zwHeim(1), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, x = lerp(a.x, b.x, t) - dy / L * o, y = lerp(a.y, b.y, t) - 104 * k + dx / L * o; return { x: clamp(x, 46, VW - 46), y: clamp(y, ZW.top + 40, VH - zwU() - 40) }; }
const zwAmp = () => VH > VW * 1.1 ? 150 : Math.min(170, (VH - zwU() - ZW.top) * .3);
const ZWH = [[[.27, -.35], [.39, -.7], [.5, -.8], [.61, -.7], [.73, -.35]], [[.26, .75], [.38, .8], [.5, 0], [.62, -.8], [.74, -.75]], [[.26, -.85], [.38, .15], [.5, .9], [.62, .15], [.74, -.85]]];
/* Schlafwolken ziehen quer über den Weg; wer zweimal anstösst, dem machen sie Platz */
const ZWW = [[], [{ t: .5, ph: 1.6, v: 1.15 }], [{ t: .32, ph: 0, v: 1.2 }, { t: .68, ph: 3.1, v: 1.2 }]];
function zwRunde(r) { ZW.r = r; ZW.rt = -.75; ZW.n[r] = 0; ZW.auf = 0; ZW.hz = ZWH[r].map(q => ({ t: q[0], o: q[1], da: 1 })); ZW.wo = ZWW[r].map(q => ({ ...q, bum: 0, d: q.ph, m: 0, o: sin(q.ph) })); ZW.idle = 0; }
SC.zwei = {
  bg(g, w, h) {
    const R = seeded(23); g.fillStyle = lin(g, 0, 0, 0, h, '#6b4fcf', '#d67bd0', '#ffb3b8', '#ffe2ad'); g.fillRect(0, 0, w, h); const cx = w / 2, cy = lerp(TOP, h - BOT, .5), q = Math.min(w * .42, h * .36, 420); ci(g, cx, cy, q * 2); g.fillStyle = rad(g, cx, cy, q * 2, 'rgba(255,250,225,.75)', 'rgba(255,240,210,0)'); g.fill();
    g.globalAlpha = .16; for (let i = 3; i > 0; i--) heart(g, cx, cy - q * .05 * i, q * (.45 + i * .27), '#ffffff'); g.globalAlpha = 1;
    for (let i = 0; i < 46; i++) star(g, R() * w, R() * h * .55, 2 + R() * 4, `rgba(255,255,240,${.4 + R() * .5})`, R() * 3, R() > .6 ? 5 : 4, .4); for (let i = 0; i < w / 130 + 2; i++) cloud(g, i * 140 + R() * 60 - 40, h - 96 + R() * 26, 2.3 + R(), 'rgba(255,214,226,.75)'); for (let i = 0; i < w / 120 + 2; i++) cloud(g, i * 126 + R() * 60 - 60, h - 26 + R() * 22, 2.4 + R(), '#fff4ee');
  },
  enter() { zwOrd(); loadBuf('emily5'); loadBuf('musik_wald'); const { a, b } = ZW; ZW.neu = !S.cnt.zwei; ZW.n = [0, 0, 0]; ZW.st = 'spiel'; ZW.t = 0; ZW.F = {}; ZW.tip = null; ZW.bl = 0; ZW.tx = ZW.neu ? 'Zieh sie mit dem Finger zusammen!' : ''; ZW.U = [a, b].map(u => ({ u: { ...u, _p: undefined }, x: 0, y: 0, vx: 0, vy: 0, w: 0, ph: 0, sp: 0, dir: 1 })); ZW.r = -1; },
  leave() { ZW.F = {}; ZW.tip = null; ZW.tx = ''; ZW.st = ''; },
  ready() { ZW.top = TOP; if (ZW.r < 0) { zwRunde(0); ZW.U.forEach((U, i) => { const h = zwHeim(i); U.x = h.x; U.y = h.y; U.dir = i ? -1 : 1; }); if (!Gd.on || Gd.t === 'zwei') say(ZW.neu ? ['Zwei gleiche Einhörner!', 'Zieh sie mit dem Finger zusammen!'] : 'Sammle zuerst die Herzen!', Gd.on); } },
  mid() { if (!ZW.st) return ''; const g = gHtml(); return `${g || (ZW.tx ? sagHtml({ tx: ZW.tx, act: 'zwsay' }) : '')}<div class="zwh" aria-label="${ZW.n[0] + ZW.n[1] + ZW.n[2]} von 15 Herzen">${[0, 1, 2].map(r => `<span class="${r === ZW.r && ZW.st === 'spiel' ? 'an' : r < ZW.r || ZW.st !== 'spiel' ? 'ab' : ''}">${[0, 1, 2, 3, 4].map(i => `<img class="${i < ZW.n[r] ? '' : 'leer'}" src="${heartI()}" alt="">`).join('')}</span>`).join('')}</div>`; },
  bot() { return `<nav class="nav" ${ZW.st === 'eins' ? 'style="visibility:hidden"' : ''}><button class="big" data-go="farm"><span class="d">${img(icon('zurueck'))}</span><span class="l">Farm</span></button></nav>`; },
  /* Finger: jeder Finger fasst das nächste freie Einhorn, darum gehen auch zwei Finger gleichzeitig */
  griff(typ, x, y, id) {
    if (typ === 'u') { delete ZW.F[id]; return; } if (typ === 'm') { const f = ZW.F[id]; if (f) { f.x = x; f.y = y; } return; } if (ZW.st !== 'spiel' || !$('veil').hidden) { sprinkle('s', x, y, 5, .4); return; }
    const frei = [0, 1].filter(i => !Object.values(ZW.F).some(f => f.i === i)); if (!frei.length) return; const d = i => { const m = zwM(ZW.U[i]); return Math.hypot(m.x - x, m.y - y); }, i = frei.sort((p, q) => d(p) - d(q))[0]; if (d(i) > 330) { sprinkle('s', x, y, 5, .4); return; }
    const m = zwM(ZW.U[i]); ZW.F[id] = { i, x, y, ox: m.x - x, oy: m.y - y }; tone(420, .16, { to: 560, v: .16, w: 'triangle' }); if (Math.random() < .35) sfx.neigh(); if (ZW.neu && ZW.r === 0 && !ZW.auf) { ZW.auf = 1; ZW.tx = 'Sammle zuerst die Herzen!'; say(ZW.tx); hud(); }
  },
  step(dt) {
    ZW.t += dt; ZW.bl = Math.max(0, ZW.bl - dt * 1.6); if (ZW.st === 'eins') return zwEinsStep(dt); if (ZW.st !== 'spiel') return; const k = zwK(), A = ZW.U; ZW.rt += dt; const H0 = Object.values(ZW.F); if (H0.length) { Gd.idle = 0; ZW.idle = 0; } else ZW.idle += dt;
    A.forEach((U, i) => {
      const f = H0.find(q => q.i === i), hm = zwHeim(i); if (U.sp > 0) U.sp -= dt; U.halt = !!f && U.sp <= 0 && ZW.rt > 0; const ax = U.x, ay = U.y;
      if (U.halt) { f.ox *= Math.exp(-dt * 5); f.oy *= Math.exp(-dt * 5); const tx = clamp(f.x + f.ox, 60 * k, VW - 60 * k), ty = clamp(f.y + f.oy + 104 * k, ZW.top + 150 * k, VH - 20), dx = tx - U.x, dy = ty - U.y, L = Math.hypot(dx, dy) || 1, v = Math.min(880, L * 12); U.x += dx / L * Math.min(L, v * dt); U.y += dy / L * Math.min(L, v * dt); U.vx = dx / L * v * .4; U.vy = dy / L * v * .4; if (Math.random() < dt * 22) P({ k: 'spark', c: pick(RB), x: U.x + rnd(-40, 40) * k, y: U.y - rnd(20, 130) * k, vy: 40, r: rnd(6, 12), life: .8 }); }
      else { U.vx += ((hm.x - U.x) * 46 - U.vx * 8.5) * dt; U.vy += ((hm.y - U.y) * 46 - U.vy * 8.5) * dt; U.x += U.vx * dt; U.y += U.vy * dt; }
      const v = Math.hypot(U.x - ax, U.y - ay) / (dt || .016); U.ph += v * dt * .035; U.w = lerp(U.w, v > 50 ? 1 : 0, Math.min(1, dt * 9)); U.hoch = lerp(U.hoch || 0, Math.hypot(U.x - hm.x, U.y - hm.y) > 24 ? 1 : 0, Math.min(1, dt * 8));
    });
    const dx = A[1].x - A[0].x; if (Math.abs(dx) > 40) { A[0].dir = dx > 0 ? 1 : -1; A[1].dir = -A[0].dir; } const M = A.map(zwM);
    if (ZW.rt > 0) {
      ZW.hz.forEach((h, j) => { if (!h.da) return; const p = this.hp(h, j); for (let i = 0; i < 2; i++) if (A[i].halt && Math.hypot(M[i].x - p.x, M[i].y - p.y) < 92 * k) { h.da = 0; ZW.n[ZW.r]++; const c = ZW.n[ZW.r]; tone([523, 587, 659, 784, 1047][c - 1], .35, { v: .26, w: 'triangle' }); tone([523, 587, 659, 784, 1047][c - 1] * 2, .3, { v: .12, at: .05 }); hearts(p.x, p.y, 7); star4(p.x, p.y); if (c === 5) { sfx.happy(); say('Alle Herzen! Super!'); confetti(p.x, p.y, 24, 60); } hud(); break; } });
      ZW.wo.forEach(w => { w.d += dt * w.v; w.o = lerp(w.o, w.m > 1 ? 1.1 : sin(w.d), Math.min(1, dt * (w.m > 1 ? 2.2 : 9))); w.bum = Math.max(0, w.bum - dt); const p = this.wp(w); for (let i = 0; i < 2; i++) if (A[i].halt && Math.hypot(M[i].x - p.x, M[i].y - p.y) < 78 * k) { A[i].sp = .95; w.bum = 1; w.m++; const L = Math.hypot(M[i].x - p.x, M[i].y - p.y) || 1; A[i].vx = (M[i].x - p.x) / L * 700; A[i].vy = (M[i].y - p.y) / L * 500; sfx.boing(); for (let j = 0; j < 7; j++) P({ k: 'bub', c: '#d9ecff', x: p.x + rnd(-40, 40), y: p.y + rnd(-10, 30), vx: rnd(-160, 160), vy: rnd(-120, 60), g: 200, r: rnd(7, 14), life: 1 }); if (!ZW.wol) { ZW.wol = 1; say('Hoppla, eine Wolke!'); } } });
      if (Math.hypot(M[0].x - M[1].x, M[0].y - M[1].y) < 138 * k && A.some(U => U.halt)) return zwHerz(M);
    }
    const zeig = ZW.rt > .3 && !H0.length && (ZW.neu && ZW.r === 0 && !ZW.auf || ZW.idle > 4); ZW.tip = zeig ? { tx: ZW.tx, still: 1, art: 'zieh', at: [M[0].x * s, M[0].y * s], to: [M[1].x * s, M[1].y * s], r: 104 * k * s, bild: headI0(ZW.a) } : ZW.tx ? { tx: ZW.tx, still: 1, art: '' } : null;
  },
  hp(h, j) { const p = zwOrt(h.t, h.o * zwAmp()), q = ZW.r; return { x: p.x + (q > 1 ? cos(now * 1.7 + j) * 14 : 0), y: p.y + sin(now * 2.1 + j * 1.3) * (6 + q * 5) }; },
  wp(w) { return zwOrt(w.t, w.o * zwAmp() * 1.12); },
  draw(g) {
    const k = zwK(), A = ZW.U; if (!A.length) return; if (ZW.st === 'eins' || ZW.st === 'fertig') return zwEinsDraw(g); const M = A.map(zwM), d = Math.hypot(M[1].x - M[0].x, M[1].y - M[0].y), H = [zwHeim(0), zwHeim(1)], L0 = Math.hypot(H[1].x - H[0].x, H[1].y - H[0].y), nah = clamp(1 - d / L0, 0, 1);
    H.forEach((h, i) => { const y = h.y + 14 + sin(now * 1.3 + i * 2) * 4; cloud(g, h.x - 8 * k, y + 16 * k, 2 * k, 'rgba(120,80,170,.2)'); cloud(g, h.x - 8 * k, y + 6 * k, 2 * k, '#ffffff'); });
    zwBand(g, M, nah, 1); ZW.hz.forEach((h, j) => { if (!h.da) return; const q = back(ZW.rt * 2.4 - j * .16); if (q <= 0) return; const p = this.hp(h, j), z = q * (1 + .08 * sin(now * 5 + j)); glow(g, p.x, p.y, 46 * z, '#fff6cf', .8); heart(g, p.x, p.y, 31 * z, INK); heart(g, p.x, p.y, 25.5 * z, '#ff4f86'); el(g, p.x - 9 * z, p.y - 9 * z, 5 * z, 3.4 * z, 'rgba(255,255,255,.85)', -.6); });
    [1, 0].sort((p, q) => A[p].y - A[q].y).forEach(i => this.uni(g, i, k, nah));
    ZW.wo.forEach(w => { const q = back(ZW.rt * 2 - .2); if (q <= 0) return; const p = this.wp(w), z = q * 1.02 * (1 + w.bum * .16 * sin(w.bum * 24)); cloud(g, p.x - 5, p.y + 3, z * 1.12, INK); cloud(g, p.x - 5, p.y + 3, z, w.bum > 0 ? '#a9b8ee' : '#c3cdf6'); g.save(); g.translate(p.x - 2, p.y); g.scale(z, z); if (w.bum > 0) { face(g, 0, 0, 27, { e: 'open', m: 1 }); } else { face(g, 0, 0, 27, { e: 'zu', m: .15 }); g.font = '800 17px Grandstander, sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 2; i++) { const t = (now * .5 + i * .5) % 1; g.fillStyle = `rgba(75,42,79,${.75 * (1 - t)})`; g.fillText('z', 40 + t * 16 + i * 4, -28 - t * 26); } } g.restore(); });
    if (ZW.bl > 0) { g.fillStyle = `rgba(255,255,255,${ZW.bl * .55})`; g.fillRect(0, 0, VW, VH); }
  },
  uni(g, i, k, nah) { const U = ZW.U[i], b = U.sp > .3; drawUni(g, U.u, U.x, U.y, k, U.dir, { walk: U.w, gal: 1, ph: U.ph + i, hop: 0, noShadow: U.hoch > .3, tilt: clamp(U.vy * U.dir * .0004, -.25, .25) + (b ? sin(U.sp * 18) * .14 : 0), eye: U.halt || nah > .55 ? 'froh' : null, glow: ZW.r > 0 || nah > .4 ? ['#fff0a8', '#ffd0e4', '#ffffff'][ZW.r] : null }); }
};
/* Regenbogenband: hängt durch, wenn sich die zwei nah sind, und wird mit jeder Runde breiter */
function zwBand(g, M, nah, al) {
  const [a, b] = M, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = 5 + ZW.r * 2.4, sag = 26 + nah * 150, cx = (a.x + b.x) / 2 + sin(now * 2) * 10, cy = (a.y + b.y) / 2 + sag; g.save(); g.globalAlpha = al; g.lineCap = 'round';
  quad(g, 'rgba(255,255,255,.75)', w * 7.6, a.x, a.y, cx, cy, b.x, b.y); RB.forEach((c, i) => { const o = (i - 2.5) * w; quad(g, c, w + .8, a.x + nx * o, a.y + ny * o, cx + nx * o, cy + ny * o, b.x + nx * o, b.y + ny * o); });
  for (let i = 0; i < 5; i++) { const t = (now * .32 + i / 5) % 1, u = 1 - t; star(g, u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y, 9 + ZW.r * 2, 'rgba(255,255,255,.9)', now * 3 + i, 4, .3); } g.restore();
}
/* Die zwei haben sich berührt: weiter zur nächsten Runde oder verschmelzen */
function zwHerz(M) {
  const x = (M[0].x + M[1].x) / 2, y = (M[0].y + M[1].y) / 2, alle = ZW.n[ZW.r] === 5; ZW.bl = 1; hearts(x, y, 16); sprinkle(ZW.a.m, x, y, 26, 1); confetti(x, y, 26, 40); sfx.magic(ZW.a.m); ZW.tip = null; ZW.tx = '';
  if (ZW.r >= 2) return zwEins(x, y); sfx.happy(); zwRunde(ZW.r + 1); ZW.top = TOP; ZW.U.forEach((U, i) => { U.sp = 1; const h = zwHeim(i), m = M[i]; U.vx = (h.x - m.x) * 1.2; U.vy = -260; }); say(ZW.r === 1 ? 'Noch einmal!' : 'Und jetzt ganz fest!', alle); hud(); ZW.top = TOP;
}
/* ---------- Aus zwei wird eins ---------- */
function zwEins(x, y) {
  const { a, b } = ZW, n = ZW.n[0] + ZW.n[1] + ZW.n[2], bo = zwBonus(n), [L, X] = zwErg(a, b, bo); Object.assign(ZW, { st: 'eins', t: 0, F: {}, n0: a.lv, L, bo, sum: n, namen: [a.name, b.name], x0: x, y0: y, ang: Math.atan2(ZW.U[0].y - ZW.U[1].y, ZW.U[0].x - ZW.U[1].x), lz: a.lv, pop: 0, R0: 80 * zwK() });
  a.lv = L; a.xp = X; a.rar = Math.max(a.rar, b.rar); a.joy = a.cln = 100; a.hun = Math.max(a.hun, b.hun, 60); if (!a.acc) a.acc = b.acc && (ACCLV[b.acc] || 1) <= L ? b.acc : a.acc; resetPal(a);
  S.uni.splice(S.uni.indexOf(b), 1); rtm.delete(b.id); Z.team = Z.team.filter(u => u !== b); if (RN.u === b) RN.u = a; if (S.rn.id === b.id) S.rn.id = a.id; if (C.u === b) C.u = a; if (Gd.u === b) Gd.u = null; if (F.cu === b) F.cu = a; for (let i = lvUp.length - 1; i >= 0; i--) if (lvUp[i] === b || lvUp[i] === a) lvUp.splice(i, 1);
  S.cnt.zwei++; const r = rt(a); SC.farm.cx = r.x; ZW.neuU = { ...a, lv: ZW.n0, _p: undefined }; save(); say('Aus zwei wird ein starkes Einhorn!'); hud();
}
const zwMitte = () => ({ x: VW / 2, y: lerp(ZW.top + 230, VH - zwU() - 40, .72) }), ZWT = 2.1;
function zwEinsStep(dt) {
  const t = ZW.t, m = zwMitte(); ZW.pop = Math.max(0, ZW.pop - dt * 2); if (t < ZWT) { if (Math.random() < .7) { const a = rnd(TAU), R = rnd(120, 280); P({ k: 'spark', c: pick(RB), x: m.x + cos(a) * R, y: m.y - 110 + sin(a) * R, vx: -cos(a) * R * 1.1, vy: -sin(a) * R * 1.1, r: rnd(8, 16), life: .85 }); } if (t % .3 < dt) tone(330 + t * 260, .3, { v: .14, w: 'triangle' }); return; }
  if (t - dt < ZWT) { ZW.bl = 1.5; sfx.fang(); confetti(m.x, m.y - 120, 60, 160); sprinkle(ZW.a.m, m.x, m.y - 120, 40, 1.3); }
  const z = Math.min(ZW.L, ZW.n0 + Math.max(0, Math.floor((t - ZWT - .55) / .5))); if (z > ZW.lz) { ZW.lz = z; ZW.neuU.lv = z; resetPal(ZW.neuU); ZW.pop = 1; const f = 440 * Math.pow(1.122, z); [1, 1.25, 1.5].forEach((q, i) => tone(f * q, .4, { at: i * .05, v: .2, w: 'triangle' })); star4(m.x, m.y - 150); sprinkle('s', m.x, m.y - 120, 14, .9); if (z === ZW.L) { sfx.up(); confetti(m.x, m.y - 160, 60, 220); } }
  if (t > ZWT + .55 + (ZW.L - ZW.n0) * .5 + 1.5) { ZW.st = 'fertig'; zwFertig(); }
}
function zwEinsDraw(g) {
  const k = zwK(), t = ZW.t, m = zwMitte(); cloud(g, m.x - 10, m.y + 30, 2.6, 'rgba(120,80,170,.2)'); cloud(g, m.x - 10, m.y + 18, 2.6, '#ffffff');
  if (t < ZWT && ZW.st === 'eins') {
    const q = t / ZWT, a = ZW.ang + t * t * 5.2, R = (ZW.R0 + 70 * sin(q * Math.PI)) * (1 - q * q * .92), cx = lerp(ZW.x0, m.x, ease(q * 1.6)), cy = lerp(ZW.y0, m.y - 110 * k, ease(q * 1.6)); for (let j = 0; j < 6; j++) { g.beginPath(); g.ellipse(cx, cy, R + 74 - j * 10, R + 74 - j * 10, 0, a + j * .2, a + j * .2 + 4.6); g.strokeStyle = rgba(RB[j], .9); g.lineWidth = 9; g.lineCap = 'round'; g.stroke(); }
    [0, 1].map(i => ({ i, x: cx + cos(a + i * Math.PI) * R, y: cy + sin(a + i * Math.PI) * R * .62 })).sort((p, r) => p.y - r.y).forEach(p => drawUni(g, ZW.U[p.i].u, p.x, p.y + 104 * k, k * (1 - q * .12), p.x < cx ? 1 : -1, { walk: 1, gal: 1, ph: t * 13 + p.i, noShadow: 1, eye: 'froh', glow: '#ffffff' })); glow(g, cx, cy, 90 + q * 240, '#ffffff', q * q);
  } else {
    const q = ZW.st === 'fertig' ? 9 : t - ZWT, z = k * 1.34 * (.55 + .45 * back(q * 1.8)) * (1 + ZW.pop * .09); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + now * .25; g.beginPath(); g.moveTo(m.x, m.y - 130 * k); g.arc(m.x, m.y - 130 * k, 330, a, a + .24); g.closePath(); g.fillStyle = rad(g, m.x, m.y - 130 * k, 330, 'rgba(255,250,210,.75)', 'rgba(255,250,210,0)'); g.fill(); }
    drawUni(g, ZW.neuU, m.x, m.y, z, 1, { hop: Math.abs(sin(ZW.pop * Math.PI)) * 34, eye: 'froh', glow: '#fff0a8' });
    if (ZW.st === 'eins') { const y = Math.max(ZW.top + 46, m.y - 322 * k - 46); g.save(); g.translate(m.x, y); const f = 1 + ZW.pop * .3; g.scale(f, f); g.font = '800 62px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 15; const T = 'Stufe ' + ZW.lz; g.strokeText(T, 0, 0); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeText(T, 0, 0); g.fillStyle = '#e8356d'; g.fillText(T, 0, 0); g.restore(); }
  }
  if (ZW.bl > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, ZW.bl)})`; g.fillRect(0, 0, VW, VH); }
}
function zwNamen() { return ZW.namen[0] === ZW.namen[1] ? '' : `<div class="row zwn">${ZW.namen.map(n => `<button class="btn ${ZW.a.name === n ? 'two' : 'pale'}" data-zwn="${esc(n)}" aria-pressed="${ZW.a.name === n}">${esc(n)}</button>`).join('')}</div>`; }
function zwFertig() {
  const a = ZW.a, ms = [[10, 'Gleich passiert ein Wunder!'], [8, 'Die Hufe sind jetzt aus Gold!'], [5, 'Es sind Flügel gewachsen!'], [3, 'Das Horn funkelt jetzt!']].find(q => ZW.L >= q[0] && ZW.n0 < q[0]), w = ZW.L >= 9 ? 'Bald passiert ein Wunder!' : ZW.L >= 5 && ZW.n0 < 5 ? 'Es sind Flügel gewachsen!' : 'Juhu, eine neue Stufe!'; say(w, 1); const mehr = ZW.L < 10 && zwAlle().length;
  sheet(`Stufe ${ZW.L}!`, `<div class="mitte"><img class="por" src="${uniI0(a)}" alt=""><p>${img(heartI()).replace('<img', '<img class="hzk"')}<b>${ZW.sum === 1 ? 'Ein Herz' : ZW.sum + ' Herzen'}${ZW.L > 9 ? ' gesammelt!' : `: ${ZW.bo === 1 ? 'eine Stufe' : ZW.bo === 2 ? 'zwei Stufen' : 'drei Stufen'} geschenkt!`}</b></p>${ms ? `<p>${ms[1]}</p>` : ''}${zwNamen() ? `<p class="zwp">Wie soll es heissen?</p>${zwNamen()}` : ''}<div class="row fuss"><button class="btn" data-a="heim">Zur Farm</button>${mehr ? '<button class="btn pale" data-a="zwnoch">Noch zwei!</button>' : ''}</div></div>`, 's quer', () => { if (scene === 'zwei') go('farm'); }, false);
}
