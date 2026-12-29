'use strict';
/* ---------- Feen: ab Stufe zehn wird aus dem Einhorn eine Fee ---------- */
const isFee = u => !!(u && u.fee && u.gest !== 'uni'), feen = () => S.uni.filter(u => u.fee).sort((a, b) => a.fee - b.fee);
const FF = {
  ob: P2('M0,2C6,-44 44,-98 88,-88C116,-74 100,-22 60,0C36,13 12,14 0,2Z'), un: P2('M0,2C24,2 62,12 70,44C70,68 38,68 21,46C9,32 1,18 0,2Z'),
  leib: P2('M-14,-116C-17,-104 -15,-96 -12,-88L12,-88C15,-96 17,-104 14,-116Z'), rock: P2('M-12,-92C-24,-78 -36,-62 -42,-44C-34,-36 -28,-38 -22,-44C-17,-34 -7,-34 -2,-42C3,-34 13,-34 18,-44C24,-38 34,-36 42,-44C36,-62 24,-78 12,-92Z'),
  pony: P2('M-33,-142C-37,-170 -18,-184 1,-183C22,-183 37,-169 33,-141C29,-147 27,-155 22,-163C14,-153 -4,-151 -17,-161C-24,-157 -29,-150 -33,-142Z'), ohr: P2('M-7,4C-13,-14 -7,-27 1,-33C9,-25 13,-12 9,4Z'), horn: P2('M-8,0L2,-44L10,0Z')
};
/* o: t, arm 0..1 (Zauberstab hoch), eye, mouth, hop, tilt, noShadow, glow, fluegel 0..1; Fusspunkt x/y, sie schwebt darüber */
function drawFee(g, u, x, y, sc, dir = 1, o = {}) {
  const c = uniPal(u), M = MAG[u.m], t = (o.t ?? now) + (u.seed || 0), arm = o.arm || 0, hv = 20 + sin(t * 2.3) * 7 + (o.hop || 0), skin = u.rar === 2 ? '#ffdcc2' : mix('#ffdcc2', M.coat, .28), k1 = c.mane[0], k2 = c.mane[1], k3 = c.mane[2], out = (w = 6) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
  if (!o.noShadow) el(g, x, y, 34 * sc * (1 - hv / 400), 7 * sc * (1 - hv / 400), 'rgba(50,20,60,.16)');
  g.save(); g.translate(x, y - hv * sc); g.scale(sc * dir, sc); g.rotate((o.tilt || 0) + sin(t * 1.3) * .03);
  ci(g, 0, -100, 128); g.fillStyle = rad(g, 0, -100, 128, rgba(o.glow || M.c, o.glow ? .6 : .26), rgba(o.glow || M.c, 0)); g.fill();
  /* Flügel */
  const fz = o.fluegel ?? 1, fl = (.8 + .2 * sin(t * 11)) * fz; if (fz > .02) for (const s of [-1, 1]) { g.save(); g.translate(s * 6, -104); g.scale(s * fl, fz); g.rotate(sin(t * 11) * .05); for (const q of [[FF.un, mix(k2, '#ffffff', .35)], [FF.ob, mix(k1, '#ffffff', .52)]]) { out(6); g.stroke(q[0]); g.fillStyle = q[1]; g.fill(q[0]); } g.save(); g.clip(FF.ob); ci(g, 74, -62, 21, mix(k3, '#ffffff', .3)); ci(g, 74, -62, 11, '#fffaf0'); ci(g, 42, -26, 9, 'rgba(255,255,255,.75)'); g.restore(); ci(g, 50, 44, 9, '#fffaf0'); quad(g, 'rgba(255,255,255,.8)', 3, 8, -6, 32, -52, 70, -82); g.restore(); }
  /* Haare hinten */
  const w = sin(t * 1.9) * .06; locks(g, [[-18, -148, 1.95 + w, 86, 28, 12, k3], [-24, -156, 2.2 + w, 78, 28, 12, k1], [18, -148, 1.19 + w, 86, 28, -12, k3], [24, -156, .94 + w, 78, 28, -12, k2], [-8, -146, 1.75 + w, 88, 28, 8, k2], [9, -146, 1.4 + w, 86, 28, -8, k1]], 0);
  /* Beine */
  for (const s of [-1, 1]) { const q = sin(t * 2.3 + s) * 3; line(g, INK, 15, s * 8, -50, s * 9 - 3, -18 + q); line(g, skin, 9, s * 8, -50, s * 9 - 3, -20 + q); el(g, s * 9 + 1, -11 + q, 12, 7.5, INK, .2); el(g, s * 9 + 1, -11 + q, 9, 5, c.hoof, .2); }
  /* linker Arm */
  const la = o.jub ? -2.3 : .75 + sin(t * 2) * .08, lx = -13 - sin(la) * 29, ly = -110 + cos(la) * 29; line(g, INK, 15, -13, -110, lx, ly); line(g, skin, 9, -13, -110, lx, ly);
  /* Kleid aus Blütenblättern */
  out(7); g.stroke(FF.rock); g.stroke(FF.leib); g.fillStyle = k1; g.fill(FF.rock); g.save(); g.clip(FF.rock); for (const q of [[-31, .42, k2], [31, -.42, k2], [-15, .2, k1], [15, -.2, k3], [0, 0, mix(k2, '#ffffff', .35)]]) { el(g, q[0], -60, 13, 32, q[2], q[1]); g.strokeStyle = 'rgba(75,42,79,.28)'; g.lineWidth = 2; g.stroke(); } g.restore(); g.fillStyle = mix(k1, '#ffffff', .18); g.fill(FF.leib); line(g, '#ffc93c', 5.5, -12, -90, 12, -90); ci(g, 0, -90, 7.5, INK); ci(g, 0, -90, 5.5, '#fffaf0'); magIcon(g, u.m, 0, -90, 5);
  /* Kopf */
  ci(g, 0, -146, 34, INK); for (const s of [-1, 1]) { g.save(); g.translate(s * 25, -170); g.rotate(s * .5); out(6); g.stroke(FF.ohr); g.fillStyle = c.coat; g.fill(FF.ohr); g.scale(.55, .62); g.fillStyle = '#ffb3c8'; g.fill(FF.ohr); g.restore(); } ci(g, 0, -146, 30.5, skin);
  face(g, 0, -141, 30, { e: o.eye || ((t % 3.9) < .13 ? 'zu' : 'open'), m: o.mouth || 0 });
  out(5); g.stroke(FF.pony); g.fillStyle = k1; g.fill(FF.pony); g.save(); g.clip(FF.pony); el(g, -20, -176, 13, 26, k2, .7); el(g, 24, -172, 9, 24, k3, -.6); g.restore(); quad(g, 'rgba(255,255,255,.45)', 3.5, -13, -176, 0, -181, 13, -177);
  g.save(); g.translate(0, -180); g.rotate(.06); out(6); g.stroke(FF.horn); g.fillStyle = lin(g, 0, 0, 2, -44, c.horn[1], c.horn[0]); g.fill(FF.horn); g.save(); g.clip(FF.horn); for (let i = 0; i < 4; i++) line(g, 'rgba(255,255,255,.75)', 2.6, -10, -5 - i * 10, 12, -11 - i * 10); g.restore(); const q = (t * .9) % 1; star(g, 2, -44, 5 + 5 * sin(q * Math.PI), rgba('#fff3b0', .95), t, 4, .3); g.restore();
  for (const q of [[-19, -176, '#ffffff'], [19, -176, '#ffffff'], [-9, -182, k2], [11, -182, k2]]) { ci(g, q[0], q[1], 8.5, INK); flower(g, q[0], q[1], 8, q[2], '#ffc31f', 5, t * .2); }
  /* rechter Arm mit Zauberstab */
  const ra = lerp(.8, 2.7, arm) + sin(t * 3) * .05, rx = 13 + sin(ra) * 30, ry = -110 + cos(ra) * 30, wa = lerp(1.9, 2.75, arm), wx = rx + sin(wa) * 36, wy = ry + cos(wa) * 36, pul = 12 + 2.5 * sin(t * 5) + arm * 5;
  line(g, INK, 8, rx, ry, wx, wy); line(g, '#ffe58a', 3.6, rx, ry, wx, wy); line(g, INK, 15, 13, -110, rx, ry); line(g, skin, 9, 13, -110, rx, ry); ci(g, wx, wy, pul * 2.3); g.fillStyle = rad(g, wx, wy, pul * 2.3, 'rgba(255,240,150,.95)', 'rgba(255,240,150,0)'); g.fill(); star(g, wx, wy, pul + 3, INK, t); star(g, wx, wy, pul - .5, '#ffd23f', t); star(g, wx, wy, (pul - .5) * .5, '#fff6cf', t);
  g.restore(); return { x: x + wx * sc * dir, y: y - hv * sc + wy * sc };
}
const drawTier = (g, u, x, y, k, dir, o = {}) => isFee(u) ? drawFee(g, u, x, y, k * 1.12, dir, { t: o.t, hop: o.hop, eye: o.eye, glow: o.glow, arm: o.arm ?? (o.hop > 4 ? .9 : .15), mouth: o.hop > 4 ? .5 : 0, noShadow: o.noShadow }) : drawUni(g, u, x, y, k, dir, o);
const feeI = u => mk(['F', u.m, u.rar, u.mane || ''].join(), 220, 260, g => drawFee(g, u, 106, 268, 1.08, 1, { t: 1.2 - (u.seed || 0), noShadow: 1, arm: .85, eye: 'froh', mouth: .3 }));
const feeK = u => mk(['f', u.m, u.rar, u.mane || ''].join(), 150, 150, g => drawFee(g, u, 74, 352, 1.68, 1, { t: 1.2 - (u.seed || 0), noShadow: 1, arm: -.4 }));

/* ---------- Feenschloss: wächst mit jeder Fee um einen Turm ---------- */
const FSX = 2010, TURM = [[-128, 96, 50], [128, 104, 50], [-74, 172, 44], [76, 182, 44], [-176, 66, 42], [178, 70, 42], [-104, 232, 34], [106, 240, 34]];
function blHut(g, x, y, w, c, c2) { const h = w * 1.25, p = P2(`M${x - w * .78},${y}Q${x - w * .82},${y - h * .55} ${x},${y - h}Q${x + w * .82},${y - h * .55} ${x + w * .78},${y}Z`), n = 5, r = w * 1.56 / n / 2; for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) ci(g, x - w * .78 + r * (1 + i * 2), y, r + (q ? 0 : 3.5), q ? (i % 2 ? c2 : c) : INK); if (!q) { g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(p); } } g.fillStyle = c; g.fill(p); g.save(); g.clip(p); el(g, x - w * .36, y - h * .3, w * .16, h * .7, c2, .35); el(g, x + w * .36, y - h * .3, w * .16, h * .7, c2, -.35); g.restore(); }
function fsTurm(g, x, h, w, u, t, z) {
  if (z <= .01) return; const M = MAG[u.m], a = clamp(z / .65, 0, 1), H = h * ease(a), wall = mix(M.mane[1], '#ffffff', .72); rr(g, x - w / 2 - 3.5, -H - 3, w + 7, H + 5, 5, INK); rr(g, x - w / 2, -H, w, H, 3, wall); rr(g, x - w / 2 + 4, -H, w * .2, H, 2, 'rgba(255,255,255,.6)');
  if (a >= 1) { for (let i = 0; i < (h > 150 ? 3 : h > 90 ? 2 : 1); i++) { const y = -h + 26 + i * 46; rr(g, x - 9, y - 3, 18, 26, 9, INK); rr(g, x - 6, y, 12, 20, 6, '#ffe58a'); } const q = back((z - .65) / .35); if (q > .02) { g.save(); g.translate(x, -h); g.scale(q, q); blHut(g, 0, 2, w * .92, M.mane[0], mix(M.mane[1], '#ffffff', .2)); ci(g, 0, -w * 1.15 - 13, 16, INK); ci(g, 0, -w * 1.15 - 13, 13, '#fffaf0'); magIcon(g, u.m, 0, -w * 1.15 - 13, 10); g.restore(); } }
}
/* L: Feen; z: Baufortschritt der zuletzt dazugekommenen Fee (0..1) */
function feenSchloss(g, t, L, z = 1) {
  if (!L.length) return; const erst = L.length === 1, z0 = erst ? z : 1, u = L[0], M = MAG[u.m], a = clamp(z0 / .4, 0, 1), H = 168 * ease(a), blu = back((z0 - .5) / .5);
  el(g, 0, 6, 236 * Math.min(1, z0 * 4), 26, 'rgba(60,25,60,.18)'); if (blu > .3) rainbow(g, 0, -40, 262 * Math.min(1, blu), 10, Math.PI, TAU, .55);
  TURM.forEach((q, i) => { const f = L[i + 1]; if (f && i > 5) fsTurm(g, q[0], q[1], q[2], f, t, i + 2 === L.length ? z : 1); }); TURM.forEach((q, i) => { const f = L[i + 1]; if (f && (i === 2 || i === 3)) fsTurm(g, q[0], q[1], q[2], f, t, i + 2 === L.length ? z : 1); });
  /* Blütenblätter hinten, Perle, Blütenblätter vorn */
  if (blu > .02) { g.save(); g.translate(0, -166); g.scale(blu, blu); const bl = (r, len, w, c) => { g.save(); g.rotate(r); const p = P2(`M0,8C${-w},-10 ${-w * 1.05},${-len * .75} 0,${-len}C${w * 1.05},${-len * .75} ${w},-10 0,8Z`); g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = c; g.fill(p); g.save(); g.clip(p); el(g, 0, -len * .3, w * .28, len * .5, 'rgba(255,255,255,.28)'); g.restore(); g.restore(); }, s = sin(t * 1.2) * .03;
    for (const r of [-1.15, 1.15, -.62, .62, 0]) bl(r + s, 128 - Math.abs(r) * 10, 40, Math.abs(r) > .9 ? M.mane[0] : Math.abs(r) > .3 ? mix(M.mane[0], '#ffffff', .22) : mix(M.mane[1], '#ffffff', .15)); ci(g, 0, -52, 84); g.fillStyle = rad(g, 0, -52, 84, 'rgba(255,246,190,.95)', 'rgba(255,246,190,0)'); g.fill(); ci(g, 0, -52, 32, INK); ci(g, 0, -52, 28, '#fff3c4'); star(g, 0, -52, 17 + 2 * sin(t * 4), '#ffc31f', t * .6); for (const r of [-.95, .95, -.36, .36]) bl(r - s, 62, 30, Math.abs(r) > .6 ? mix(M.mane[0], '#ffffff', .12) : mix(M.mane[0], '#ffffff', .34)); g.restore(); }
  /* Stamm-Turm */
  const T = (w, x) => { const p = P2(`M${-w},4C${-w * .8},-40 ${-w * .66},${-H * .5} ${-w * .7},${-H}L${w * .7},${-H}C${w * .66},${-H * .5} ${w * .8},-40 ${w},4Z`); return p; }, p = T(66); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = '#fff0f5'; g.fill(p); g.save(); g.clip(p); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-46, -H, 16, H + 10); el(g, 62, -60, 26, 120, mix(M.mane[1], '#ffffff', .6)); for (let i = 0; i < 4; i++) quad(g, '#57b95f', 7, -70, -10 - i * 50, 0, -56 - i * 50, 70, -42 - i * 50); for (let i = 0; i < 9; i++) { const k = (i * .37) % 1, X = lerp(-46, 46, k), Y = -28 - (i / 2 | 0) * 50 - sin(k * Math.PI) * 16 - k * 14; el(g, X, Y, 9, 5, '#8ad97a', k * 5); flower(g, X + 9, Y - 4, 8, ['#ff8fb8', '#ffffff', '#ffd23f'][i % 3], '#ffb01f', 5, i); } g.restore();
  if (a >= 1) { rr(g, -25, -66, 50, 70, [25, 25, 3, 3], INK); rr(g, -20, -61, 40, 64, [20, 20, 2, 2], mix(M.mane[0], INK, .22)); heart(g, 0, -36, 11, '#ffe58a'); ci(g, 12, -20, 3, '#ffc93c'); for (const q of [[0, -112], [0, -152]]) { ci(g, q[0], q[1] + 8, 15, INK); ci(g, q[0], q[1] + 8, 11.5, '#ffe58a'); line(g, INK, 3, q[0] - 11, q[1] + 8, q[0] + 11, q[1] + 8); line(g, INK, 3, q[0], q[1] - 3, q[0], q[1] + 19); } }
  TURM.forEach((q, i) => { const f = L[i + 1]; if (f && (i < 2 || i === 4 || i === 5)) fsTurm(g, q[0], q[1], q[2], f, t, i + 2 === L.length ? z : 1); });
  /* Pilzhäuschen und Blumen */
  const v = clamp((z0 - .3) / .3, 0, 1); if (v > 0) { for (const s of [-1, 1]) { if (L.length > (s < 0 ? 5 : 6)) continue; const X = s * (L.length > (s < 0 ? 1 : 2) ? 190 : 132), k = back(v) * (s < 0 ? 1 : .84); g.save(); g.translate(X, 4); g.scale(k, k); rr(g, -23, -46, 46, 48, 12, INK); rr(g, -19, -42, 38, 42, 9, '#fff3e2'); g.beginPath(); g.moveTo(-46, -38); g.bezierCurveTo(-46, -96, 46, -96, 46, -38); g.quadraticCurveTo(0, -24, -46, -38); g.closePath(); g.fillStyle = s < 0 ? '#e8356d' : '#8a5cf0'; g.fill(); inkS(g, 6); for (const q of [[-22, -54, 8], [4, -66, 9], [26, -50, 7]]) ci(g, ...q, '#fffaf0'); rr(g, -9, -26, 18, 27, 9, '#a85a3a'); ci(g, 4, -12, 2, '#ffd23f'); g.restore(); }
    for (let i = 0; i < 13; i++) { const X = -210 + i * 35, k = back(v * 1.6 - i * .04); if (k > 0 && Math.abs(X) > 34) { line(g, '#3f9f55', 4, X, 12, X, 12 - 20 * k); flower(g, X, 10 - 24 * k, 12 * k, ['#ff8fb8', '#ffffff', '#ffd23f', '#b79bff'][i % 4], i % 4 === 2 ? '#ff8a3d' : '#ffc31f', 6, i); } } }
  if (z0 >= 1) for (let i = 0; i < 5; i++) { const q = t * (.5 + i * .07) + i * 1.3; bfly(g, cos(q) * (150 + i * 16), -190 + sin(q * 1.7) * 90, 14, sin(t * 12 + i), RB[(i * 2 + 1) % 6]); }
}

/* ---------- Verwandlung ---------- */
const FE = { u: null, t: 0, i: 0, tx: '' };
const FT = [[0, 'Oh! Was passiert denn jetzt?'], [3.1, 'Stufe zehn! Ein Wunder geschieht!'], [7.2, 'Dein Einhorn ist jetzt eine zauberhafte Fee!'], [11.6, '']];
const feG = () => { const gy = VH - BOT - Math.min(90, VH * .07), k = Math.min(1.45, VW / 470, (gy - 30) / 345); return { gy, k, cx: VW / 2, uk: Math.min(1.5, k * 1.05) }; };
SC.fee = {
  bg(g, w, h) {
    const m = feG(), hy = m.gy - 70 * m.k, R = seeded(29); g.fillStyle = lin(g, 0, 0, 0, hy, '#2f3f94', '#8a5cc8', '#ff9fb8', '#ffe0b0'); g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) star(g, R() * w, R() * hy * .75, 1.5 + R() * 4, 'rgba(255,255,235,.9)', 0, 4, .32); ci(g, w * .5, hy, 330); g.fillStyle = rad(g, w * .5, hy, 330, 'rgba(255,240,190,.8)', 'rgba(255,220,180,0)'); g.fill();
    hill(g, w, hy - 26, 22, .006, 2, '#8f7fd0', h); hill(g, w, hy - 4, 14, .009, 4, '#6fa8b8', h); for (let i = 0; i < 12; i++) tree(g, (i + R() * .7) * w / 12, hy + 12, .4 + R() * .3, '#4f9c9c', '#7fc9b4'); hill(g, w, hy + 14, 6, .008, 1, lin(g, 0, hy, 0, h, '#a8dd84', '#62bd68', '#3f9f62'), h); tufts(g, w, hy + 40, h, 70, R, ['#ff8fb8', '#ffffff', '#ffd23f', '#b79bff'], '#2f8f55');
  },
  enter(u) { Object.assign(FE, { u, t: 0, i: -1, tx: FT[0][1], zu: 0, L: [...feen().filter(q => q !== u), u], tip: null, bo: 0 }); loadBuf('emily4'); },
  leave() { feeFest(FE.u); }, ready() { }, mid() { return ''; },
  bot() { return `<div class="cap" aria-live="off">${esc(FE.tx)}</div><nav class="nav st"><button class="big" data-a="feeweiter" aria-label="Weiter"><span class="d">${img(icon('danach'))}</span></button></nav>`; },
  step(dt) {
    if (!$('veil').hidden) return; const m = feG(), u = FE.u, t0 = FE.t, t = FE.t += dt, bei = x => t0 < x && t >= x, uy = m.gy - 110 * m.uk;
    const n = FT.findLastIndex(q => t >= q[0]); if (n !== FE.i) { FE.i = n; FE.tx = n === 3 ? (FE.L.length > 1 ? 'Schau! Das Feenschloss bekommt einen neuen Turm!' : 'Schau! Sie zaubert ein Feenschloss!') : FT[n][1]; say(FE.tx, 1); $('bot').querySelector('.cap').textContent = FE.tx; }
    if (bei(.2)) sfx.neigh(); if (t < 6.8 && Math.random() < dt * (6 + t * 9)) { const a = rnd(TAU), r = rnd(150, 330), q = MP[u.m]; P({ k: q[0], c: pick(q[1]), x: m.cx + cos(a) * r, y: uy + sin(a) * r, vx: -cos(a) * r * .9, vy: -sin(a) * r * .9, r: rnd(7, 14), life: 1.05 }); }
    if (bei(1.6)) sfx.magic(u.m); if (bei(3.2)) sfx.fee(0); if (bei(4.6)) sfx.fee(1); if (bei(5.7)) sfx.combo(u.m, u.m === 'r' ? 's' : 'r');
    if (bei(6.8)) { sfx.crowd(); sfx.up(); banner(`Fee ${u.name}!`); for (let i = 0; i < 3; i++) sprinkle(['r', u.m, 's'][i], m.cx, uy, 30, 1.5); confetti(m.cx, uy, 50, 120); }
    if (bei(9.2)) sfx.fee(0); if (t > 11.8 && t < 16.4) { FE.bo -= dt; if (FE.bo < 0) { FE.bo = .42; tone(523 * Math.pow(1.122, ((t - 11.8) * 2.2 | 0) * 2 % 12), .4, { v: .2, w: 'triangle' }); sfx.pop(); const X = m.cx + rnd(-170, 170) * m.k, Y = m.gy - rnd(0, 260) * m.k; sprinkle(pick(['r', 's', u.m]), X, Y, 7, .5); if (FE.tip) for (let i = 0; i < 5; i++) P({ k: 'spark', c: pick(['#ffd23f', '#fff', MAG[u.m].c]), x: lerp(FE.tip.x, X, i / 5), y: lerp(FE.tip.y, Y, i / 5), vy: 20, r: rnd(6, 12), life: .8 }); } }
    if (bei(16.5)) { sfx.crowd(); sfx.happy(); sample('feuerwerk', .45); confetti(m.cx, m.gy - 200 * m.k, 70, 220); } if (t > 18.6 && !FE.zu) { FE.zu = 1; feeSchluss(); }
  },
  draw(g) {
    const m = feG(), u = FE.u, t = FE.t, M = MAG[u.m], uy = m.gy - 110 * m.uk, z = clamp((t - 11.8) / 4.6, 0, 1); drawClouds(g, VW, 20, 'rgba(255,235,250,.6)');
    if (FE.L.length > 1 || z > 0) { g.save(); g.translate(m.cx, m.gy - 34 * m.k); g.scale(m.k, m.k); const al = t < 7 && FE.L.length > 1 ? .9 : 1; g.globalAlpha = al; feenSchloss(g, now, FE.L, z); g.restore(); }
    if (t < 6.8) { const h = ease((t - 2.6) / 3.4), q = clamp((t - 3) / 3.6, 0, 1), sh = q * q; if (q > 0) { g.save(); g.translate(m.cx, uy - h * 60); g.rotate(now * .7); for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); poly(g, [[0, 0], [-26, -520 * q], [26, -520 * q]], `rgba(255,244,180,${(i % 2 ? .3 : .15) * q})`); } g.restore(); }
      drawUni(g, u, m.cx, m.gy + 6, m.uk * (1 - sh * .35), 1, { hop: h * 60 / m.uk + Math.abs(sin(t * 4)) * 8, glow: '#fff3b0', eye: t > 1.2 ? 'froh' : 'open', tilt: sin(t * (3 + q * 14)) * .05 * (1 + q * 2), head: t < 2.6 ? sin(t * 2.4) * .2 : -.15 });
      if (q > 0) { const cy = uy - h * 60; for (let i = 0; i < 6; i++) { const a = now * (3.4 + q * 5) + i * TAU / 6; g.beginPath(); g.ellipse(m.cx, cy, (190 - 60 * q) * m.uk, (60 + i * 14) * m.uk * (.5 + q * .6), i * TAU / 12 + now * .6, a, a + 2.2); g.strokeStyle = RB[i]; g.lineWidth = 10 * m.uk; g.lineCap = 'round'; g.stroke(); } const r = 175 * m.uk * sh; ci(g, m.cx, cy, r * 1.5); g.fillStyle = rad(g, m.cx, cy, Math.max(1, r * 1.5), `rgba(255,255,255,${q})`, `rgba(255,246,200,${q * .85})`, 'rgba(255,240,180,0)'); g.fill(); ci(g, m.cx, cy, r * .85, `rgba(255,255,255,${clamp(sh * 1.5, 0, 1)})`); } }
    else { const q = t - 6.8, e = back(q * 1.1), f = clamp((t - 10.8) / 1.4, 0, 1), F2 = f * f * (3 - 2 * f), k = m.uk * lerp(1.12, .72, F2), a = (t - 11.4) * 1.15, seite = Math.min(VW * .36, 235 * m.k), X = lerp(m.cx, m.cx - cos(a) * seite, F2), Y = lerp(m.gy - 6, m.gy - 34 * m.k - 34 * sin(a * 2) * m.k, F2), dr = q < 2.2 ? (cos(q * 9) > 0 ? 1 : -1) : F2 > .3 ? (X > m.cx ? -1 : 1) : 1;
      if (q < 3.4) { g.save(); g.translate(m.cx, uy); g.rotate(now * .5); for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); poly(g, [[0, 0], [-24, -520], [24, -520]], `rgba(255,244,180,${(i % 2 ? .3 : .15) * (1 - q / 3.4)})`); } g.restore(); }
      FE.tip = drawFee(g, u, X, Y, k * Math.max(.05, e), dr, { arm: z > 0 && z < 1 ? .55 + .45 * sin(now * 6) : q < 3.5 ? .9 : .4, eye: q > .5 && q < 3.6 || z >= 1 ? 'froh' : null, mouth: q < 3.6 || z >= 1 ? .7 : .2, fluegel: clamp((q - .25) * 1.6, 0, 1), jub: q < 3 || z >= 1, glow: q < 4 ? '#fff3b0' : null }); if (q < .7) { g.fillStyle = `rgba(255,255,255,${1 - q / .7})`; g.fillRect(0, 0, VW, VH); } }
  },
  tap() { const m = feG(); sfx.pop(); sprinkle('s', ptr.x, ptr.y, 8, .5); }
};
sfx.fee = n => { [0, 2, 4, 7, 9, 12, 14, 16].forEach((q, i) => tone((n ? 659 : 523) * Math.pow(2, q / 12), .5, { at: i * .07, v: .16, w: i % 2 ? 'sine' : 'triangle' })); sample('zauber', .35); };
/* die Verwandlung gilt ab hier, auch wenn man die Szene überspringt */
function feeFest(u) { if (!u || u.fee) return; u.fee = Math.max(0, ...S.uni.map(q => q.fee || 0)) + 1; u.gest = 'fee'; u.hun = u.cln = u.joy = 100; const r = rt(u); Object.assign(r, { x: FSX - 150, d: .6, st: 'idle', t: 3, dir: 1 }); SC.farm.cx = FSX - 60; save(); }
function feeSchluss() { const u = FE.u; if (u.fee && FE.zu > 1) return; FE.zu = 2; feeFest(u); sheet(`Fee ${esc(u.name)}`, `<div class="mitte"><img class="por" src="${feeI(u)}" alt=""><p>In der Zaubershow kannst du jetzt malen. Die Fee macht dein Bild lebendig!</p><div class="row"><button class="btn" data-a="feeshow">Zur Zaubershow</button><button class="btn two" data-a="heim">Zur Farm</button></div></div>`, 's', () => { if (scene === 'fee') go('farm'); }); say('In der Zaubershow kannst du jetzt malen. Die Fee macht dein Bild lebendig!', 1); }
/* wird jede Sekunde geprüft */
function wunder() { if (Gd.on || MA.offen || C.eat || C.food || scene !== 'farm' && scene !== 'care') return; const u = S.uni.find(u => u.lv >= 10 && !u.fee); if (u) { for (let i = lvUp.length - 1; i >= 0; i--) if (lvUp[i] === u) lvUp.splice(i, 1); go('fee', u); } }
function feeSheet(u) { sfx.fee(0); sheet(`Fee ${esc(u.name)}`, `<div class="mitte"><img class="por" src="${feeI(u)}" alt=""><div class="row"><button class="btn" data-a="feemal">${img(icon('pinsel'))}Malen</button><button class="btn two" data-a="feewandel">${img(uniI0(u))}Wieder Einhorn sein</button></div><button class="btn pale" data-a="zu">Zurück</button></div>`, 's'); FE.wer = u; }
function wandeln(u) { u.gest = isFee(u) ? 'uni' : 'fee'; closeSheet0(); const r = rt(u); if (scene !== 'farm') { SC.farm.cx = r.x; go('farm'); } sfx.fee(1); say('Simsalabim!'); r.st = 'idle'; r.t = 3; r.hop = 1; const y = fy(r.d) - 90 * fs(r.d); sprinkle(u.m, r.x, y, 34, 1); sprinkle('s', r.x, y, 20, .8); save(); hud(); }
