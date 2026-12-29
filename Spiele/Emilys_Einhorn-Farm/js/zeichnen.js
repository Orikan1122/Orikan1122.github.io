'use strict';
/* ---------- Grundlagen ---------- */
const TAU = Math.PI * 2, INK = '#4b2a4f';
const RB = ['#ff5470', '#ff9a3d', '#ffdf4a', '#57cf86', '#42bdf5', '#9a78ff'];
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const back = t => { t = clamp(t, 0, 1); const c = 1.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const sin = Math.sin, cos = Math.cos;
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mixCache = new Map();
function mix(a, b, t) {
  const k = a + b + t; let r = mixCache.get(k); if (r) return r;
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  r = '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join('');
  mixCache.set(k, r); return r;
}
function rgba(h, a) { return `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`; }
function lin(g, x0, y0, x1, y1, ...c) { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }
function rad(g, x, y, r, ...c) { const q = g.createRadialGradient(x, y, 0, x, y, r); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }

/* ---------- einfache Formen ---------- */
function el(g, x, y, rx, ry, c, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } }
function ci(g, x, y, r, c) { el(g, x, y, r, r, c); }
function rr(g, x, y, w, h, r, c) { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } }
function poly(g, pts, c) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } }
function line(g, c, w, ...p) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function quad(g, c, w, x0, y0, cx, cy, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
function starP(g, x, y, r, rot = 0, n = 5, inn = .5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inn : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); }
function star(g, x, y, r, c, rot = 0, n = 5, inn = .5) { starP(g, x, y, r, rot, n, inn); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = r * .22; g.stroke(); }
function heart(g, x, y, r, c) { g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .8, y - r * 1.1, x, y - r * .4); g.bezierCurveTo(x + r * .8, y - r * 1.1, x + r * 1.5, y - r * .1, x, y + r * .9); g.fillStyle = c; g.fill(); }
function flower(g, x, y, r, c, mid = '#ffd23f', n = 5, rot = 0) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; el(g, x + cos(a) * r * .58, y + sin(a) * r * .58, r * .46, r * 1.75 / n + r * .04, Array.isArray(c) ? c[i % c.length] : c, a); } ci(g, x, y, r * .34, mid); }
function flake(g, x, y, r, c, rot = 0, w = r * .16) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6, X = cos(a), Y = sin(a); g.moveTo(x, y); g.lineTo(x + X * r, y + Y * r); for (const q of [.5, .75]) for (const s of [-1, 1]) { const b = a + s * .75; g.moveTo(x + X * r * q, y + Y * r * q); g.lineTo(x + X * r * q + cos(b) * r * .28, y + Y * r * q + sin(b) * r * .28); } } g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
function note(g, x, y, r, c, two) { g.save(); g.translate(x, y); el(g, -r * .3, r * .55, r * .36, r * .27, c, -.4); if (two) { el(g, r * .55, r * .35, r * .36, r * .27, c, -.4); line(g, c, r * .16, 0, r * .5, 0, -r * .65, r * .85, -r * .85, r * .85, r * .3); line(g, c, r * .3, 0, -r * .55, r * .85, -r * .75); } else { line(g, c, r * .16, 0, r * .5, 0, -r * .8); quad(g, c, r * .2, 0, -r * .8, r * .7, -r * .5, r * .5, r * .05); } g.restore(); }
function bub(g, x, y, r, c = '#bff0ff') { ci(g, x, y, r, rgba(c, .28)); g.strokeStyle = rgba('#ffffff', .85); g.lineWidth = Math.max(1, r * .09); g.stroke(); g.beginPath(); g.arc(x, y, r * .7, 3.5, 4.5); g.lineWidth = Math.max(1.2, r * .16); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.stroke(); ci(g, x + r * .42, y + r * .42, r * .1, 'rgba(255,255,255,.8)'); }
function bfly(g, x, y, r, f, c1, c2 = '#ffffff', rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); const k = .35 + .65 * Math.abs(f); for (const s of [-1, 1]) { g.save(); g.scale(s * k, 1); el(g, r * .55, -r * .32, r * .55, r * .42, c1, -.6); el(g, r * .42, r * .38, r * .38, r * .34, mix(c1, '#ffffff', .3), .6); ci(g, r * .62, -r * .38, r * .18, c2); g.restore(); } el(g, 0, 0, r * .09, r * .5, INK); quad(g, INK, r * .06, 0, -r * .45, -r * .1, -r * .8, -r * .3, -r * .85); quad(g, INK, r * .06, 0, -r * .45, r * .1, -r * .8, r * .3, -r * .85); g.restore(); }
function rainbow(g, x, y, r, w, from = Math.PI, to = TAU, al = 1) { g.save(); g.globalAlpha *= al; g.lineCap = 'butt'; RB.forEach((c, i) => { const q = r - i * w; if (q <= 0) return; g.beginPath(); g.arc(x, y, q, from, to); g.strokeStyle = c; g.lineWidth = w + 1; g.stroke(); }); g.restore(); }
function cloud(g, x, y, s, c = '#ffffff') { g.fillStyle = c; g.beginPath(); g.arc(x - 34 * s, y, 20 * s, 0, TAU); g.arc(x - 10 * s, y - 14 * s, 27 * s, 0, TAU); g.arc(x + 22 * s, y - 6 * s, 23 * s, 0, TAU); g.arc(x + 44 * s, y + 4 * s, 15 * s, 0, TAU); g.rect(x - 34 * s, y, 78 * s, 19 * s); g.fill(); }
function face(g, x, y, r, o = {}) { const c = o.c || INK, e = o.e || 'open', ex = r * .36; for (const s of [-1, 1]) { if (e === 'open') { el(g, x + s * ex, y - r * .05, r * .1, r * .15, c); ci(g, x + s * ex + r * .03, y - r * .1, r * .045, '#fff'); } else { g.beginPath(); g.arc(x + s * ex, y, r * .13, e === 'zu' ? 0 : Math.PI, e === 'zu' ? Math.PI : TAU); g.strokeStyle = c; g.lineWidth = r * .07; g.lineCap = 'round'; g.stroke(); } el(g, x + s * r * .58, y + r * .22, r * .14, r * .09, 'rgba(255,90,130,.45)'); } if (o.m > 0) { el(g, x, y + r * .3, r * .15, r * (.06 + .17 * o.m), '#a82350'); el(g, x, y + r * (.34 + .1 * o.m), r * .09, r * .06 * o.m, '#ff8aa8'); } else { g.beginPath(); g.arc(x, y + r * .14, r * .2, .35, Math.PI - .35); g.strokeStyle = c; g.lineWidth = r * .07; g.lineCap = 'round'; g.stroke(); } }

/* ---------- die acht Zauber ---------- */
const MAG = {
  r: { n: 'Regenbogen', mit: 'im Regenbogenlicht', c: '#ff5470', coat: '#fff6f4', mane: ['#ff5470', '#ffcf3a', '#42bdf5'], no: 523 },
  s: { n: 'Sterne', mit: 'voller Sterne', c: '#ffc31f', coat: '#fff0bd', mane: ['#4e63dc', '#8da2ff', '#ffd23f'], no: 587 },
  b: { n: 'Blumen', mit: 'voller Blumen', c: '#ff6fa3', coat: '#ffdce8', mane: ['#f2558f', '#ffa9c8', '#66c97c'], no: 659 },
  e: { n: 'Schnee', mit: 'im Glitzerschnee', c: '#5cc2f0', coat: '#e6f7ff', mane: ['#4fb4ea', '#a8e2ff', '#7f97f5'], no: 784 },
  w: { n: 'Seifenblasen', mit: 'voller Seifenblasen', c: '#17aaa2', coat: '#cdf5ee', mane: ['#12a19a', '#6fdccb', '#3d8be0'], no: 880 },
  f: { n: 'Feuerwerk', mit: 'mit Feuerwerk', c: '#ff6a2b', coat: '#ffd9c2', mane: ['#f4502c', '#ff9f1c', '#ffe14d'], no: 698 },
  m: { n: 'Musik', mit: 'mit Musik', c: '#8a5cf0', coat: '#e9e0ff', mane: ['#7c4fe6', '#bf97ff', '#ff7ac0'], no: 988 },
  l: { n: 'Schmetterlinge', mit: 'mit Schmetterlingen', c: '#35b88f', coat: '#ecf8cf', mane: ['#ff9440', '#ffd23f', '#35b88f'], no: 1047 }
};
const MK = Object.keys(MAG);
function magIcon(g, m, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r / 30, r / 30);
  if (m === 'r') { rainbow(g, 0, 14, 28, 4.6); cloud(g, -20, 15, .3); cloud(g, 19, 15, .3); }
  if (m === 's') { star(g, 0, 1, 22, '#ffc31f'); star(g, 0, 1, 12, '#ffe98f'); }
  if (m === 'b') flower(g, 0, 0, 28, '#ff6fa3', '#ffd23f', 6, .3);
  if (m === 'e') flake(g, 0, 0, 26, '#3fa9e6', .52, 5);
  if (m === 'w') { ci(g, -6, 4, 19, '#8fe6df'); bub(g, -6, 4, 19); ci(g, 17, -13, 10, '#8fe6df'); bub(g, 17, -13, 10); ci(g, 18, 14, 6, '#8fe6df'); bub(g, 18, 14, 6); }
  if (m === 'f') { for (let i = 0; i < 10; i++) { const a = i * TAU / 10; line(g, RB[i % 3], 4.6, cos(a) * 9, sin(a) * 9, cos(a) * 20, sin(a) * 20); ci(g, cos(a) * 27, sin(a) * 27, 3, RB[(i + 1) % 3]); } }
  if (m === 'm') note(g, -6, 2, 27, '#7c4fe6', 1);
  if (m === 'l') bfly(g, 0, 2, 30, 1, '#ff9440', '#fff3c4');
  g.restore();
}

/* ---------- Einhorn ---------- */
const P2 = s => new Path2D(s);
const UP = {
  body: P2('M-62,-74C-64,-104-34,-109-8,-105C18,-102 48,-102 48,-70C48,-44 24,-35-6,-35C-40,-35-60,-45-62,-74Z'),
  neck: P2('M0,-98C13,-112 18,-128 22,-148L74,-120C62,-104 60,-86 47,-60C34,-50 6,-68 0,-98Z'),
  head: P2('M15,-150C15,-177 34,-184 52,-183C75,-182 87,-166 90,-151C103,-147 109,-134 104,-123C98,-111 79,-109 64,-111C40,-109 15,-121 15,-150Z'),
  muz: P2('M86,-152C104,-149 110,-134 104,-123C98,-110 78,-108 70,-114C66,-128 72,-146 86,-152Z'),
  ear: P2('M27,-172C22,-190 27,-203 36,-210C47,-201 51,-187 46,-174Z'),
  earI: P2('M32,-176C29,-188 32,-196 37,-201C42,-194 44,-185 41,-177Z'),
  horn: P2('M53,-178L82,-236L72,-172Z'),
  leg: P2('M-11,-10C-12,8-10,24-10,36L10,36C10,24 13,6 12,-10Z'),
  hoof: P2('M-11,30L11,30L12,44Q0,48-12,44Z')
};
const DIRT = [[-34, -88, 11], [-8, -60, 13], [22, -80, 10], [-46, -62, 9], [36, -128, 9], [4, -92, 9], [-22, -46, 9], [48, -166, 8]];
function uniPal(u) {
  if (u._p) return u._p; const M = MAG[u.m]; let coat = M.coat, mane = u.mane || M.mane, horn = ['#ffe58a', '#f3a712'];
  if (u.rar === 1) { coat = mix(M.mane[1], '#ffffff', .5); horn = ['#ffffff', M.mane[1]]; }
  if (u.rar === 2) { coat = mix(M.mane[0], '#34224f', .38); mane = u.mane || [mix(M.mane[1], '#ffffff', .55), '#ffe58a', mix(M.mane[2], '#ffffff', .4)]; horn = ['#fff6cf', '#ffc31f']; }
  const p = { coat, sh: mix(coat, INK, u.rar === 2 ? .3 : .16), hi: mix(coat, '#ffffff', .55), muz: u.rar === 2 ? mix(coat, '#ff9db8', .35) : mix(mix(coat, '#ffffff', .55), '#ffb3c8', .5), mane, horn, hoof: u.lv >= 8 ? '#ffc93c' : mix(mane[0], '#ffffff', .12) };
  Object.defineProperty(u, '_p', { value: p, configurable: true, enumerable: false }); return p;
}
function resetPal(u) { delete u._p; }
function lockP(len, w, curl) { const p = new Path2D(); p.moveTo(0, -w / 2); p.bezierCurveTo(len * .4, -w * .95, len * .85, -w * .45, len, curl); p.bezierCurveTo(len * .72, w * .55, len * .3, w * .8, 0, w / 2); p.closePath(); return p; }
function locks(g, arr, sty) {
  for (let pass = 0; pass < 2; pass++) for (const q of arr) {
    g.save(); g.translate(q[0], q[1]); g.rotate(q[2]);
    if (sty === 1) { let d = 0, r = q[4] * .56; for (let i = 0; i < 4; i++) { ci(g, d, sin(i * 1.4) * 3, r); if (pass) { g.fillStyle = q[6]; g.fill(); } else { g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); } d += q[3] * .27; r *= .84; } if (pass) { g.beginPath(); g.arc(0, 0, q[4] * .3, 2, 5); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.4; g.stroke(); } }
    else { const p = lockP(q[3], q[4], q[5]); if (pass) { g.fillStyle = q[6]; g.fill(p); g.beginPath(); g.moveTo(q[3] * .12, -q[4] * .16); g.quadraticCurveTo(q[3] * .5, -q[4] * .5, q[3] * .8, q[5] * .55 - 2); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.stroke(); } else { g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(p); } }
    g.restore();
  }
}
function wing(g, a, c, c2) { g.save(); g.translate(-4, -96); g.rotate(a); const f = [[-2.05, 74, 26], [-2.4, 66, 25], [-2.78, 54, 23]]; for (let p = 0; p < 2; p++) f.forEach((q, i) => { g.save(); g.rotate(q[0]); const L = lockP(q[1], q[2], 4); if (p) { g.fillStyle = i % 2 ? c2 : c; g.fill(L); } else { g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(L); } g.restore(); }); ci(g, 0, 0, 10, c); g.restore(); }
/* o: t, ph (Schrittphase), walk 0..1, hop, neck (Hals senken), head, mouth, eye, dirt[], tilt, noShadow, glow */
function drawUni(g, u, x, y, sc, dir = 1, o = {}) {
  const c = uniPal(u), t = (o.t ?? now) + (u.seed || 0), w = o.walk || 0, ph = o.ph || 0, hop = o.hop || 0;
  if (!o.noShadow) el(g, x, y, 60 * sc * (1 - hop / 500), 11 * sc * (1 - hop / 500), 'rgba(50,20,60,.18)');
  g.save(); g.translate(x, y - hop * sc); g.scale(sc * dir, sc); g.rotate(o.tilt || 0);
  const bob = Math.abs(sin(ph)) * 4 * w + sin(t * 2.1) * 1.3, sw = sin(t * 1.8) * .09 + w * .18;
  if (o.glow) { ci(g, 6, -100, 130); g.fillStyle = rad(g, 6, -100, 130, rgba(o.glow, .55), rgba(o.glow, 0)); g.fill(); }
  g.translate(0, -bob);
  const S = u.sty || 0, L = S === 2 ? 1.2 : 1;
  if (u.lv >= 5) wing(g, .3 + sin(t * (hop > 2 ? 16 : 3)) * (hop > 2 ? .5 : .13), mix(c.hi, INK, .12), mix(c.mane[1], INK, .1));
  locks(g, [[-57, -86, 2.75 + sw, 74 * L, 27, 16, c.mane[1]], [-58, -84, 2.3 + sw * 1.2, 82 * L, 28, 18, c.mane[0]], [-56, -80, 1.95 + sw * 1.4, 66 * L, 24, 12, c.mane[2]]], S);
  const legA = [[-36, 0, 0], [30, Math.PI, 0], [-22, Math.PI, 1], [16, 0, 1]];
  const leg = (q, pass, far) => { g.save(); g.translate(q[0] + (far ? 6 : 0), -42 + bob * .7); g.rotate(sin(ph + (o.gal ? { '-36': .3, '-22': .95, 30: 3.3, 16: 3.95 }[q[0]] : q[1])) * .42 * w - (hop > 4 ? (q[0] < 0 ? -.35 : .35) : 0)); if (pass) { g.fillStyle = far ? c.sh : c.coat; g.fill(UP.leg); g.fillStyle = far ? mix(c.hoof, INK, .25) : c.hoof; g.fill(UP.hoof); } else { g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(UP.leg); g.stroke(UP.hoof); } g.restore(); };
  for (let p = 0; p < 2; p++) legA.forEach(q => q[2] && leg(q, p, 1));
  const nk = o.neck || 0, hd = (o.head || 0) + sin(t * 1.6) * .025;
  const neckT = () => { g.translate(20, -80); g.rotate(nk); g.translate(-20, 80); };
  const headT = () => { g.translate(44, -128); g.rotate(hd - nk * .45); g.translate(-44, 128); };
  // Kontur
  g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round';
  legA.forEach(q => q[2] || leg(q, 0)); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(UP.body);
  g.save(); neckT(); g.stroke(UP.neck); headT(); g.stroke(UP.head); g.stroke(UP.ear); g.restore();
  // Körper
  legA.forEach(q => q[2] || leg(q, 1));
  g.fillStyle = c.coat; g.fill(UP.body);
  g.save(); g.clip(UP.body); el(g, -4, -26, 74, 26, c.sh); el(g, -20, -102, 34, 9, c.hi, -.05);
  if (u.rar === 2) for (let i = 0; i < 9; i++) star(g, -52 + i * 11, -88 + (i * 37 % 44), 2.4 + (i % 3), `rgba(255,240,190,${.5 + .5 * sin(t * 3 + i * 2)})`);
  if (u.rar === 1) for (let i = 0; i < 6; i++) ci(g, -48 + i * 16, -90 + (i * 29 % 40), 3.6, 'rgba(255,255,255,.75)');
  if (u.acc === 'decke') { rr(g, -46, -112, 44, 50, 10, '#e8356d'); for (let i = 0; i < 4; i++) ci(g, -41 + i * 11.4, -62, 5, '#ffc93c'); star(g, -24, -82, 9, '#ffe58a'); }
  g.restore();
  g.save(); neckT(); g.fillStyle = c.coat; g.fill(UP.neck);
  g.save(); g.clip(UP.neck); el(g, 62, -92, 14, 34, c.sh, .3); g.restore();
  if (u.acc === 'schal') { quad(g, INK, 21, 6, -100, 30, -76, 58, -94); quad(g, '#e8356d', 15, 6, -100, 30, -76, 58, -94); for (let i = 0; i < 4; i++) { const k = .14 + i * .24; ci(g, lerp(lerp(6, 30, k), lerp(30, 58, k), k), lerp(lerp(-100, -76, k), lerp(-76, -94, k), k), 3.6, '#fff'); } }
  else { quad(g, INK, 11, 5, -99, 30, -76, 58, -93); quad(g, c.mane[0], 6, 5, -99, 30, -76, 58, -93); }
  ci(g, 42, -78, 14.5, INK); ci(g, 42, -78, 11.5, '#fffaf0'); magIcon(g, u.m, 42, -78, 9.5);
  g.save(); headT();
  // Horn
  g.lineWidth = 6; g.strokeStyle = INK; g.stroke(UP.horn); g.fillStyle = lin(g, 60, -176, 82, -236, c.horn[1], c.horn[0]); g.fill(UP.horn);
  g.save(); g.clip(UP.horn); for (let i = 0; i < 5; i++) line(g, 'rgba(255,255,255,.75)', 3, 50 + i * 5, -182 - i * 11, 80 + i * 4, -188 - i * 11); g.restore();
  if (u.lv >= 3) { const q = (t * .9) % 1; star(g, 82, -236, 5 + 5 * sin(q * Math.PI), rgba('#fff3b0', .9), t, 4, .3); }
  g.fillStyle = c.coat; g.fill(UP.ear); g.fillStyle = c.muz; g.fill(UP.earI);
  g.fillStyle = c.coat; g.fill(UP.head); g.save(); g.clip(UP.head); g.fillStyle = c.muz; g.fill(UP.muz); el(g, 40, -108, 40, 9, c.sh); g.restore();
  g.restore();
  // Mähne
  const mw = sin(t * 1.9) * .07 + w * .16;
  const M = [[4, -100, 2.2 + mw, 40 * L, 22, 10, c.mane[2]], [8, -120, 2.35 + mw, 46 * L, 25, 12, c.mane[0]], [12, -140, 2.5 + mw, 46 * L, 26, 12, c.mane[1]]];
  locks(g, M, S); g.save(); headT();
  locks(g, [[18, -158, 2.62 + mw, 44 * L, 26, 12, c.mane[2]], [28, -174, 2.75 + mw, 42 * L, 26, 12, c.mane[0]], [48, -183, 2.95, 34, 20, 8, c.mane[1]], [45, -181, .5 - mw * .5, 31, 19, 10, c.mane[0]]], S);
  // Gesicht
  const e = o.eye || ((t % 4.3) < .13 ? 'zu' : 'open');
  if (e === 'open') { el(g, 67, -147, 8.6, 11.8, INK); el(g, 67, -143, 6, 6.6, mix(c.mane[0], INK, .25)); ci(g, 70, -152, 3.7, '#fff'); ci(g, 64.6, -143, 1.9, '#fff'); line(g, INK, 2.6, 60, -154, 54, -158); line(g, INK, 2.6, 59, -149, 53, -151); }
  else { g.beginPath(); if (e === 'zu') g.arc(67, -150, 8, .15, Math.PI - .15); else g.arc(67, -143, 8, Math.PI + .1, TAU - .1); g.strokeStyle = INK; g.lineWidth = 3.6; g.lineCap = 'round'; g.stroke(); }
  el(g, 60, -128, 8, 5, 'rgba(255,80,130,.38)'); el(g, 97, -135, 1.9, 2.8, mix(c.muz, INK, .6));
  const mo = o.mouth || 0; if (mo > .05) { el(g, 90, -119, 7, 2 + 7 * mo, '#8f1f47'); el(g, 90, -116 + 3 * mo, 4.5, 3 * mo, '#ff8aa8'); } else quad(g, INK, 2.8, 79, -121, 88, -113, 98, -121);
  accHead(g, u.acc, t);
  if (o.dirt) o.dirt.forEach((a, i) => { if ((i === 4 || i === 7) && a > 0) mud(g, DIRT[i], a); });
  g.restore(); g.restore();
  if (o.dirt) o.dirt.forEach((a, i) => { if (i !== 4 && i !== 7 && a > 0) mud(g, DIRT[i], a); });
  if (u.lv >= 5) wing(g, sin(t * (hop > 2 ? 16 : 3)) * (hop > 2 ? .5 : .13), '#ffffff', mix(c.mane[1], '#ffffff', .45));
  g.restore();
}
function mud(g, d, a) { g.save(); g.globalAlpha *= a; el(g, d[0], d[1], d[2] * 1.15, d[2] * .85, '#8d6240'); ci(g, d[0] + d[2], d[1] + d[2] * .5, d[2] * .35, '#8d6240'); ci(g, d[0] - d[2] * .3, d[1] - d[2] * .25, d[2] * .3, '#ab7d56'); g.restore(); }
function accHead(g, a, t) {
  if (a === 'schleife') { g.save(); g.translate(26, -180); g.rotate(-.35); for (let p = 0; p < 2; p++) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 10, -16, s * 26, -16, s * 25, 0); g.bezierCurveTo(s * 26, 16, s * 10, 14, 0, 0); if (p) { g.fillStyle = '#ff4f86'; g.fill(); } else { g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); } } } ci(g, 0, 0, 6.5, '#ffc93c'); g.restore(); }
  if (a === 'kranz') [[20, -172, '#ff6fa3'], [33, -181, '#ffd23f'], [47, -185, '#fff'], [60, -182, '#9a78ff'], [73, -175, '#ff6fa3']].forEach((q, i) => { ci(g, q[0], q[1], 11, INK); flower(g, q[0], q[1], 10.5, q[2], q[2] === '#ffd23f' ? '#ff8a3d' : '#ffc31f', 5, t * .2 + i); });
  if (a === 'krone') { g.save(); g.translate(34, -181); g.rotate(-.3); poly(g, [[-18, 2], [-20, -20], [-9, -9], [0, -26], [9, -9], [20, -20], [18, 2]]); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#ffc93c'; g.fill(); ci(g, 0, -5, 3.6, '#e8356d'); ci(g, -11, -4, 2.6, '#42bdf5'); ci(g, 11, -4, 2.6, '#42bdf5'); g.restore(); }
  if (a === 'brille') { line(g, INK, 4, 46, -148, 32, -152); star(g, 68, -146, 18, INK, .1, 5, .58); star(g, 68, -146, 13.5, '#ff4f86', .1, 5, .58); el(g, 65, -150, 4, 2.4, 'rgba(255,255,255,.8)', -.5); }
}

/* ---------- Emily ---------- */
const HAIR = ['#6b3a22', '#f2c14e', '#2f1f2b', '#c4532d', '#ff7ab0', '#7fd0f2'];
const SKIN = ['#ffdcc2', '#f3bf98', '#c98a5e', '#8c5a3a'];
const COAT = ['#e8356d', '#7c4fe6', '#0f9d97', '#ff8a2b', '#3d7be0'];
const HATS = ['zylinder', 'krone', 'kranz', 'horn'];
/* o: arm 0..1 (Zauberstab hoch), cheer, t, mouth, eye */
function drawEmily(g, look, x, y, sc, o = {}) {
  const t = o.t ?? now, H = HAIR[look.hair] || HAIR[0], K = SKIN[look.skin] || SKIN[0], C = COAT[look.coat] || COAT[0], D = mix(C, INK, .35), arm = o.arm || 0, bob = sin(t * 2.4) * 1.6 + (o.cheer ? Math.abs(sin(t * 7)) * 9 : 0), out = (f, w = 7) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; f && g.stroke(f); };
  if (!o.noShadow) el(g, x, y, 34 * sc, 8 * sc, 'rgba(50,20,60,.18)');
  g.save(); g.translate(x, y); g.scale(sc, sc);
  // Beine
  for (const s of [-1, 1]) { line(g, INK, 19, s * 10, -34, s * 11, -8); line(g, '#fffaf0', 13, s * 10, -34, s * 11, -10); line(g, C, 4, s * 10 - 5, -26, s * 10 + 5, -26); rr(g, s * 12 - 12, -14, 25, 15, 7, INK); rr(g, s * 12 - 9.5, -12, 20, 10, 5, '#ffc93c'); }
  g.translate(0, -bob);
  // Umhang
  const wv = sin(t * 2) * 5, cape = P2(`M-20,-88C-44,-70 ${-54 + wv},-34 ${-50 + wv},-18C-20,-6 20,-6 ${50 + wv},-18C${54 + wv},-34 44,-70 20,-88Z`); out(cape); g.fillStyle = D; g.fill(cape);
  // Haare hinten
  const hb = P2(`M-36,-124C-46,-90 ${-48 + wv * .5},-74 -40,-60C-26,-58 -22,-70 -18,-84L18,-84C22,-70 26,-58 40,-60C${48 + wv * .5},-74 46,-90 36,-124Z`); out(hb); g.fillStyle = mix(H, INK, .18); g.fill(hb);
  // Arm links
  const la = o.cheer ? -2.4 : .55 + sin(t * 2) * .05; const lx = -20 - sin(la) * 30, ly = -76 + cos(la) * 30; line(g, INK, 20, -20, -76, lx, ly); line(g, C, 13, -20, -76, lx, ly); ci(g, lx, ly, 9.5, INK); ci(g, lx, ly, 7, K);
  // Mantel
  const coat = P2('M-20,-88C-26,-62 -32,-46 -38,-32C-18,-24 18,-24 38,-32C32,-46 26,-62 20,-88Z'); out(coat); g.fillStyle = C; g.fill(coat); g.save(); g.clip(coat); poly(g, [[-8, -90], [8, -90], [13, -20], [-13, -20]], '#fffaf0'); g.fillStyle = '#ffc93c'; g.fillRect(-60, -36, 120, 5); g.restore(); for (let i = 0; i < 3; i++) heart(g, 0, -74 + i * 13, 3.8, C);
  // Kopf
  ci(g, 0, -118, 37, INK); ci(g, 0, -118, 33.5, K);
  face(g, 0, -113, 32, { e: o.eye || ((t % 3.7) < .12 ? 'zu' : o.cheer ? 'froh' : 'open'), m: o.mouth ?? (o.cheer ? .8 : 0) });
  const fr = P2('M-36,-116C-38,-146 -18,-156 2,-155C24,-154 38,-140 36,-114C30,-120 27,-130 22,-137C10,-128 -8,-128 -18,-134C-26,-130 -31,-122 -36,-116Z'); out(fr, 5); g.fillStyle = H; g.fill(fr); quad(g, 'rgba(255,255,255,.35)', 4, -22, -142, -8, -149, 8, -147);
  // Kopfschmuck
  const h = HATS[look.hat] || HATS[0]; g.save(); g.translate(0, -148);
  if (h === 'zylinder') { g.rotate(-.13); el(g, 0, 0, 40, 10, INK); el(g, 0, -1.5, 35, 6.5, D); const z = P2('M-23,-3L-27,-45Q0,-53 27,-45L23,-3Q0,5 -23,-3Z'); out(z); g.fillStyle = C; g.fill(z); g.save(); g.clip(z); g.fillStyle = '#ffc93c'; g.fillRect(-40, -17, 80, 11); g.restore(); star(g, 0, -13, 9, '#fff'); el(g, 0, -46, 26, 5, mix(C, '#ffffff', .25)); }
  if (h === 'krone') { poly(g, [[-26, 4], [-30, -26], [-14, -11], [0, -34], [14, -11], [30, -26], [26, 4]]); out(null); g.stroke(); g.fillStyle = '#ffc93c'; g.fill(); ci(g, 0, -7, 5, C); ci(g, -15, -5, 3.6, '#42bdf5'); ci(g, 15, -5, 3.6, '#42bdf5'); }
  if (h === 'kranz') [-30, -16, 0, 16, 30].forEach((q, i) => { const yy = q * q / 60 - 3; ci(g, q, yy, 11.5, INK); flower(g, q, yy, 11, ['#ff6fa3', '#fff', '#ffd23f', '#fff', '#9a78ff'][i], i === 2 ? '#ff8a3d' : '#ffc31f', 5, i); });
  if (h === 'horn') { quad(g, INK, 9, -32, 12, 0, -18, 32, 12); quad(g, C, 5, -32, 12, 0, -18, 32, 12); poly(g, [[-9, -4], [2, -46], [11, -4]]); out(null, 6); g.stroke(); g.fillStyle = lin(g, 0, 0, 0, -46, '#f3a712', '#fff0a8'); g.fill(); for (const s of [-1, 1]) { poly(g, [[s * 17, 0], [s * 26, -20], [s * 31, 8]]); out(null, 5); g.stroke(); g.fillStyle = '#fffaf0'; g.fill(); } }
  g.restore();
  // Arm rechts mit Zauberstab
  const ra = lerp(.75, 2.75, arm) + sin(t * 3) * .05 * (1 + arm), rx = 20 + sin(ra) * 32, ry = -76 + cos(ra) * 32; const wa = lerp(1.9, 2.9, arm), wx = rx + sin(wa) * 38, wy = ry + cos(wa) * 38;
  if (!o.ohneStab) { line(g, INK, 9, rx, ry, wx, wy); line(g, '#fffaf0', 4.5, rx, ry, wx, wy); } line(g, INK, 20, 20, -76, rx, ry); line(g, C, 13, 20, -76, rx, ry); ci(g, rx, ry, 9.5, INK); ci(g, rx, ry, 7, K);
  const pul = o.ohneStab ? 0 : 13 + 2.5 * sin(t * 5) + arm * 5; if (pul) { ci(g, wx, wy, pul * 2.2); g.fillStyle = rad(g, wx, wy, pul * 2.2, 'rgba(255,240,150,.9)', 'rgba(255,240,150,0)'); g.fill(); star(g, wx, wy, pul + 2.5, INK, t); star(g, wx, wy, pul - 1, '#ffd23f', t); }
  g.restore(); return { x: x + wx * sc, y: y + (wy - bob) * sc };
}

/* ---------- Publikum und Parkgäste ---------- */
const FANC = ['#ff6fa3', '#42bdf5', '#ffc31f', '#57cf86', '#9a78ff', '#ff8a3d', '#17aaa2'];
function newFan(R = Math.random) { const p = a => a[R() * a.length | 0]; return { k: R() * 7 | 0, c: p(FANC), s: p(SKIN), h: p(['#6b3a22', '#f2c14e', '#2f1f2b', '#c4532d', '#8a4b2a']), o: R() * 9, z: .85 + R() * .3 }; }
function drawFan(g, f, x, y, sc, o = {}) {
  const t = (o.t ?? now) + f.o, up = o.up || 0, w = o.walk || 0, jump = o.nj ? 0 : up * Math.abs(sin(t * 6)) * 12 + w * Math.abs(sin(t * 7)) * 4, fur = f.k === 1 ? '#fff3f0' : f.k === 2 ? '#b9794a' : f.k === 3 ? '#f7b267' : f.k === 6 ? '#ef7b45' : f.s;
  g.save(); g.translate(x, y - jump * sc * f.z); g.scale(sc * f.z * (o.dir || 1), sc * f.z);
  if (w) for (const s of [-1, 1]) line(g, INK, 9, s * 8, -12, s * 8 + sin(t * 7 + s) * 8, -3 + jump);
  for (const s of [-1, 1]) { const a = lerp(.5, 2.7 + sin(t * 9 + s) * .25, up); line(g, INK, 11, s * 14, -30, s * (14 + sin(a) * 18), -30 + cos(a) * 18); line(g, fur, 6.5, s * 14, -30, s * (14 + sin(a) * 18), -30 + cos(a) * 18); }
  g.beginPath(); g.moveTo(-19, -4); g.bezierCurveTo(-20, -40, -8, -44, 0, -44); g.bezierCurveTo(8, -44, 20, -40, 19, -4); g.closePath(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = f.c; g.fill();
  if (f.k === 1) for (const s of [-1, 1]) { el(g, s * 9, -92, 8, 21, INK, s * .15); el(g, s * 9, -92, 5.4, 18, fur, s * .15); el(g, s * 9, -92, 2.6, 13, '#ffb3c7', s * .15); }
  if (f.k === 2) for (const s of [-1, 1]) { ci(g, s * 17, -77, 10, INK); ci(g, s * 17, -77, 7, fur); }
  if (f.k === 3 || f.k === 6) for (const s of [-1, 1]) { poly(g, [[s * 5, -76], [s * 21, -94], [s * 23, -66]]); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fur; g.fill(); }
  if (f.k === 4) for (const s of [-1, 1]) { ci(g, s * 27, -62, 11, INK); ci(g, s * 27, -62, 8.4, f.h); }
  ci(g, 0, -62, 25.5, INK); ci(g, 0, -62, 23, fur); if (f.k === 2 || f.k === 6) el(g, 0, -53, 12, 9, '#fff3e2');
  if (f.k === 0 || f.k === 4 || f.k === 5) { g.beginPath(); g.arc(0, -62, 23.5, Math.PI * .98, TAU + .06); g.quadraticCurveTo(6, -80, -10, -73); g.quadraticCurveTo(-20, -70, -23, -60); g.fillStyle = f.k === 5 ? '#e9e4ec' : f.h; g.fill(); }
  face(g, 0, -60, 21, { m: up > .3 ? .5 + up * .5 : 0, e: up > .75 ? 'froh' : 'open' });
  if (f.k === 5) { g.strokeStyle = INK; g.lineWidth = 2; for (const s of [-1, 1]) { ci(g, s * 7.6, -61, 6); g.stroke(); } }
  g.restore();
}

/* ---------- Futter und Werkzeug ---------- */
const FOOD = {
  apfel: { n: 'Apfel', p: 0, v: 22, d(g) { ci(g, -9, 3, 18, '#e8354f'); ci(g, 9, 3, 18, '#e8354f'); ci(g, -10, -3, 5, 'rgba(255,255,255,.6)'); line(g, '#7a4a2a', 4, 0, -12, 3, -24); el(g, 13, -20, 10, 5, '#57b95f', -.4); } },
  karotte: { n: 'Karotte', p: 0, v: 20, d(g) { g.save(); g.rotate(.6); for (const a of [-.5, 0, .5]) { g.save(); g.translate(0, -16); g.rotate(a); el(g, 0, -10, 4, 12, '#57b95f'); g.restore(); } g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(0, -24, 12, -16); g.quadraticCurveTo(9, 12, 0, 30); g.quadraticCurveTo(-9, 12, -12, -16); g.fillStyle = '#ff8a2b'; g.fill(); line(g, '#e06d12', 2.4, -8, -6, -1, -6); line(g, '#e06d12', 2.4, 1, 5, 6, 5); g.restore(); } },
  beere: { n: 'Erdbeere', p: 0, v: 18, d(g) { g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-30, 8, -26, -16, 0, -13); g.bezierCurveTo(26, -16, 30, 8, 0, 28); g.fillStyle = '#ff3d63'; g.fill(); for (const p of [[-9, 0], [8, -1], [0, 9], [-6, 16], [8, 13]]) el(g, p[0], p[1], 1.8, 3, '#ffe58a'); star(g, 0, -14, 13, '#4fae58', 0, 6, .42); } },
  keks: { n: 'Sternenkeks', p: 3, v: 30, d(g) { star(g, 0, 1, 23, '#d98f45'); star(g, 0, 1, 16, '#ffd9ec'); for (const p of [[-5, -5, '#42bdf5'], [6, -3, '#ffc31f'], [0, 7, '#57cf86'], [-8, 6, '#e8356d'], [8, 7, '#9a78ff']]) ci(g, p[0], p[1], 2.6, p[2]); } },
  watte: { n: 'Zuckerwatte', p: 5, v: 34, d(g) { line(g, '#fff', 5, 0, 8, 0, 31); for (const p of [[-11, 0, '#ff9cc4'], [11, 0, '#8fdcff'], [0, -14, '#ffc2dc'], [0, 5, '#ffb0d2'], [-9, -10, '#ffc9e0'], [9, -11, '#b8eaff']]) ci(g, p[0], p[1], 12.5, p[2]); } },
  torte: { n: 'Regenbogentorte', p: 9, v: 48, d(g) { RB.slice(0, 5).forEach((c, i) => { rr(g, -25, 21 - i * 8, 50, 8.6, 2, c); }); rr(g, -27, -20, 54, 12, 6, '#fffaf0'); ci(g, 0, -23, 6.5, '#e8354f'); for (let i = 0; i < 4; i++) ci(g, -20 + i * 13, -8, 4.6, '#fffaf0'); } }
};
const ACC = { '': 'Ohne', schleife: 'Schleife', kranz: 'Blumenkranz', schal: 'Schal', brille: 'Sternenbrille', decke: 'Zauberdecke', krone: 'Krone' };
const ACCLV = { schleife: 1, kranz: 1, schal: 2, brille: 3, decke: 4, krone: 6 };
function ballD(g, r, rot) { g.save(); g.rotate(rot); ci(g, 0, 0, r + 3, INK); ci(g, 0, 0, r, '#fffaf0'); g.save(); ci(g, 0, 0, r); g.clip(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, i * TAU / 3, i * TAU / 3 + TAU / 6); g.fillStyle = ['#e8356d', '#ffc31f', '#42bdf5'][i]; g.fill(); } g.restore(); star(g, 0, 0, r * .3, '#fffaf0'); g.restore(); }
const ICON = {
  farm(g) { poly(g, [[-29, -6], [0, -31], [29, -6]], INK); rr(g, -23, -8, 46, 38, 4, '#e8356d'); poly(g, [[-27, -6], [0, -28], [27, -6]], '#ffc93c'); rr(g, -11, 5, 22, 25, 3, '#fffaf0'); line(g, '#e8356d', 3, -9, 7, 9, 28); line(g, '#e8356d', 3, 9, 7, -9, 28); heart(g, 0, -11, 5.5, '#e8356d'); },
  wald(g) { ci(g, 17, -17, 11, '#ffe58a'); for (const q of [[-14, 0, 1], [11, 6, .8]]) { g.save(); g.translate(q[0], q[1]); g.scale(q[2], q[2]); rr(g, -4, 14, 8, 16, 2, '#8a5a3a'); poly(g, [[0, -32], [-15, -8], [15, -8]], '#1fae92'); poly(g, [[0, -20], [-19, 6], [19, 6]], '#149079'); poly(g, [[0, -6], [-22, 20], [22, 20]], '#0f7a68'); g.restore(); } star(g, -14, -31, 5, '#ffc31f'); },
  park(g) { line(g, INK, 5, 0, 0, -15, 30); line(g, INK, 5, 0, 0, 15, 30); g.strokeStyle = '#e8356d'; g.lineWidth = 5; ci(g, 0, -4, 22); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; line(g, '#ffb3cb', 2.6, 0, -4, cos(a) * 22, -4 + sin(a) * 22); } for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; ci(g, cos(a) * 22, -4 + sin(a) * 22, 6.5, RB[i]); } ci(g, 0, -4, 5, '#ffc31f'); },
  show(g) { for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(-30 + i * 10 + (i < 3 ? 6 : -6) * .4, 0, -30 + i * 10, 28); g.lineTo(-20 + i * 10, 28); g.quadraticCurveTo(-20 + i * 10, 0, 0, -26); g.fillStyle = i % 2 ? '#fffaf0' : '#e8356d'; g.fill(); } poly(g, [[-8, 28], [0, 4], [8, 28]], INK); line(g, INK, 3, 0, -26, 0, -34); star(g, 0, -29, 7, '#ffc31f'); },
  buch(g) { rr(g, -31, -24, 62, 51, 7, '#0b7d78'); rr(g, -26, -25, 25, 44, 4, '#ffeccb'); rr(g, 1, -25, 25, 44, 4, '#ffeccb'); star(g, -12.5, -3, 8, '#ffc31f'); heart(g, 12.5, -3, 7, '#e8356d'); },
  rad(g) { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); rr(g, -5, -29, 10, 14, 3, '#7a5a80'); g.restore(); } ci(g, 0, 0, 20, '#7a5a80'); ci(g, 0, 0, 9, '#fffaf0'); },
  schwamm(g) { rr(g, -25, -14, 50, 32, 11, '#ffcf3a'); for (const p of [[-13, 2], [2, 8], [14, -1], [-3, -5]]) ci(g, p[0], p[1], 3.8, '#e5a50f'); bub(g, -15, -19, 9); bub(g, 3, -23, 11); bub(g, 18, -16, 7); },
  buerste(g) { g.save(); g.rotate(-.5); rr(g, -29, -10, 40, 15, 7, '#e8356d'); rr(g, 6, -7, 25, 9, 4, '#b81f52'); for (let i = 0; i < 6; i++) line(g, '#ffe0c0', 3.6, -24 + i * 6, 7, -24 + i * 6, 18); g.restore(); },
  ball(g) { ballD(g, 24, .4); },
  blasen(g) { g.save(); rr(g, -8, 0, 22, 28, 5, '#42bdf5'); rr(g, -6, -6, 18, 8, 3, '#e8356d'); star(g, 3, 14, 6, '#fff'); g.restore(); for (const p of [[-17, -13, 11], [6, -21, 9], [21, -10, 6]]) { ci(g, p[0], p[1], p[2], '#bfeffd'); bub(g, p[0], p[1], p[2]); } },
  schmuck(g) { g.save(); g.scale(1.15, 1.15); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 10, -18, s * 27, -18, s * 25, 0); g.bezierCurveTo(s * 27, 18, s * 10, 16, 0, 0); g.fillStyle = '#ff4f86'; g.fill(); } ci(g, 0, 0, 7, '#ffc93c'); g.restore(); },
  zurueck(g) { line(g, '#e8356d', 9, 20, 0, -18, 0); line(g, '#e8356d', 9, -4, -16, -20, 0, -4, 16); },
  stab(g) { line(g, INK, 8, -18, 26, 4, -4); line(g, '#fffaf0', 4, -18, 26, 4, -4); star(g, 9, -10, 17, '#ffc31f'); star(g, 9, -10, 9, '#fff0a8'); star(g, -16, -17, 5, '#ff7ab0'); star(g, 24, 15, 5, '#42bdf5'); },
  taler(g) { ci(g, 0, 0, 27, '#d98a08'); ci(g, 0, -2, 25, '#ffc93c'); ci(g, 0, -2, 19, '#ffdf7a'); star(g, 0, -1, 11, '#f09a0c'); },
  leckerli(g) { FOOD.keks.d(g); },
  lasso(g) { rainbow(g, 0, -4, 27, 3.4, 0, TAU); line(g, RB[0], 5, 14, 15, 26, 30); },
  tonan(g) { poly(g, [[-26, -9], [-14, -9], [0, -22], [0, 22], [-14, 9], [-26, 9]], '#7a5a80'); g.beginPath(); g.arc(2, 0, 12, -.8, .8); g.strokeStyle = '#7a5a80'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.arc(2, 0, 23, -.8, .8); g.stroke(); },
  davor(g) { poly(g, [[14, -22], [-16, 0], [14, 22]]); g.fillStyle = g.strokeStyle = '#0b7d78'; g.lineWidth = 9; g.lineJoin = 'round'; g.fill(); g.stroke(); },
  danach(g) { poly(g, [[-14, -22], [16, 0], [-14, 22]]); g.fillStyle = g.strokeStyle = '#0b7d78'; g.lineWidth = 9; g.lineJoin = 'round'; g.fill(); g.stroke(); },
  los(g) { poly(g, [[-13, -22], [20, 0], [-13, 22]]); g.fillStyle = g.strokeStyle = '#d92660'; g.lineWidth = 10; g.lineJoin = 'round'; g.fill(); g.stroke(); },
  pause(g) { rr(g, -19, -23, 13, 46, 6, '#d92660'); rr(g, 6, -23, 13, 46, 6, '#d92660'); },
  maerchen(g) { rr(g, -31, -14, 62, 41, 7, '#d92660'); g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(-14, -20, -27, -13); g.lineTo(-27, 21); g.quadraticCurveTo(-13, 15, 0, 25); g.quadraticCurveTo(13, 15, 27, 21); g.lineTo(27, -13); g.quadraticCurveTo(14, -20, 0, -8); g.fillStyle = '#fff3dc'; g.fill(); line(g, '#e5cfa5', 3, 0, -7, 0, 23); for (let i = 0; i < 3; i++) { quad(g, '#c9a9b8', 2.6, -22, -4 + i * 8, -13, -8 + i * 8, -5, -2 + i * 8); quad(g, '#c9a9b8', 2.6, 22, -4 + i * 8, 13, -8 + i * 8, 5, -2 + i * 8); } star(g, 0, -23, 8, '#ffc31f'); star(g, -19, -26, 4.5, '#42bdf5'); star(g, 19, -26, 4.5, '#ff7ab0'); },
  zwei(g) { for (const q of [-1, 1]) { g.save(); g.scale(q, 1); line(g, INK, 12, -30, 0, -24, 0); poly(g, [[-25, -13], [-12, 0], [-25, 13]], INK); inkS(g, 6); line(g, '#0b9d95', 6.5, -31, 0, -23, 0); poly(g, [[-24, -10], [-14, 0], [-24, 10]], '#0b9d95'); g.restore(); } heart(g, 0, 0, 14.5, '#fff'); heart(g, 0, 0, 11.5, '#e8356d'); },
  frage(g) { g.font = '800 48px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9a9b8'; g.fillText('?', 0, 4); }
};
