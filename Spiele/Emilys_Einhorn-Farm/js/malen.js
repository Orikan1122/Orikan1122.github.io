'use strict';
/* ---------- Malen: ein Bild besteht aus Strichen, Farbflächen und Gesichtern (Raster 480 × 480) ---------- */
const MF = ['#e8356d', '#ff8a2b', '#ffd23f', '#3cbf7a', '#42bdf5', '#3f5bd8', '#8a5cf0', '#ff8fc7', '#ffcfa8', '#9a6238', '#4b2a4f', '#ffffff', 'rb'], MFN = ['Rot', 'Orange', 'Gelb', 'Grün', 'Hellblau', 'Blau', 'Lila', 'Rosa', 'Haut', 'Braun', 'Dunkel', 'Weiss', 'Regenbogen'];
const MG = [9, 20, 42], RES = 640, MZ = RES / 480, ARTEN = [['flieg', 'Fliegen'], ['tanz', 'Tanzen'], ['huepf', 'Hüpfen'], ['viele', 'Ganz viele']];
const MA = { offen: 0, ops: [], cur: null, col: 0, gr: 1, wz: 'stift', ziel: 'show', alt: [], b: null, sp: null, id: null, vs: 0, n: 0 };
const neuC = (w = RES, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* Speichern als kurzer Text: s = Strich, f = Fläche, a = Gesicht; Koordinaten zweistellig zur Basis 36 */
const z36 = v => clamp(Math.round(v), 0, 1295).toString(36).padStart(2, '0');
const enc = ops => ops.map(o => o.k + (o.c < 0 ? 'z' : o.c.toString(36)) + o.g + o.p.map(z36).join('')).join(';');
const dec = t => t.split(';').filter(Boolean).map(q => { const p = []; for (let i = 3; i + 1 < q.length; i += 2) p.push(parseInt(q.slice(i, i + 2), 36)); return { k: q[0], c: q[1] === 'z' ? -1 : parseInt(q[1], 36), g: +q[2], p }; });
/* zeichnet Teilstück i eines Strichs: von Mitte zu Mitte, damit alles rund wird */
function strich(g, o, i, ende) {
  const p = o.p, n = p.length / 2; g.save(); g.setTransform(MZ, 0, 0, MZ, 0, 0); g.lineCap = g.lineJoin = 'round'; g.lineWidth = MG[o.g]; if (o.c < 0) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; } else if (MF[o.c] === 'rb') { o.l = i ? o.l + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]) : 0; const q = o.l / 34 % 6, a = q | 0; g.strokeStyle = mix(RB[a], RB[(a + 1) % 6], Math.round((q - a) * 8) / 8); } else g.strokeStyle = MF[o.c];
  const X = j => p[j * 2], Y = j => p[j * 2 + 1]; g.beginPath(); if (i === 0) { g.moveTo(X(0), Y(0)); g.lineTo(X(0) + .01, Y(0)); } else if (i === 1) { g.moveTo(X(0), Y(0)); g.lineTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); } else { g.moveTo((X(i - 2) + X(i - 1)) / 2, (Y(i - 2) + Y(i - 1)) / 2); g.quadraticCurveTo(X(i - 1), Y(i - 1), (X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2); } if (ende && n > 1) g.lineTo(X(n - 1), Y(n - 1)); g.stroke(); g.restore();
}
/* Farbeimer: füllt die Fläche um den Punkt; Farbe kommt unter die Ränder der Striche */
function eimer(g, o) {
  const N = RES, d = g.getImageData(0, 0, N, N), D = d.data, sx = clamp(Math.round(o.p[0] * MZ), 0, N - 1), sy = clamp(Math.round(o.p[1] * MZ), 0, N - 1), i0 = (sy * N + sx) * 4, r = D[i0], G1 = D[i0 + 1], B = D[i0 + 2], leer = D[i0 + 3] < 110, m = new Uint8Array(N * N), st = new Int32Array(N * N); let n = 0;
  const same = q => { const i = q * 4; return leer ? D[i + 3] < 110 : D[i + 3] >= 110 && Math.abs(D[i] - r) + Math.abs(D[i + 1] - G1) + Math.abs(D[i + 2] - B) < 80; }; st[n++] = sy * N + sx; m[sy * N + sx] = 1;
  while (n) { const q = st[--n], x = q % N; if (x > 0 && !m[q - 1] && same(q - 1)) { m[q - 1] = 1; st[n++] = q - 1; } if (x < N - 1 && !m[q + 1] && same(q + 1)) { m[q + 1] = 1; st[n++] = q + 1; } if (q >= N && !m[q - N] && same(q - N)) { m[q - N] = 1; st[n++] = q - N; } if (q < N * N - N && !m[q + N] && same(q + N)) { m[q + N] = 1; st[n++] = q + N; } }
  const c = neuC(), h = c.getContext('2d'), e = h.createImageData(N, N); for (let i = 0; i < m.length; i++) if (m[i]) e.data[i * 4 + 3] = 255; h.putImageData(e, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = MF[o.c] === 'rb' ? lin(h, 0, 0, 0, N, ...RB) : MF[Math.max(0, o.c)]; h.fillRect(0, 0, N, N);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = o.c < 0 ? 'destination-out' : leer ? 'destination-over' : 'source-over'; const w = leer ? 2.4 : 1; for (const q of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) g.drawImage(c, q[0], q[1]); g.restore();
}
function maleOp(g, o) { if (o.k === 's') { const n = o.p.length / 2; for (let i = 0; i < n; i++) strich(g, o, i, i === n - 1); } else if (o.k === 'f') eimer(g, o); }
const GR = [30, 52, 84];
function gesicht(g, x, y, r, t = 0, lebt) { const bl = lebt && (t % 3.1) < .14; for (const s of [-1, 1]) { ci(g, x + s * r * .4, y - r * .12, r * .3, INK); ci(g, x + s * r * .4, y - r * .12, r * .25, '#fff'); if (bl) { ci(g, x + s * r * .4, y - r * .12, r * .25, '#ffd9c2'); line(g, INK, r * .07, x + s * r * .4 - r * .2, y - r * .08, x + s * r * .4 + r * .2, y - r * .08); } else { const q = lebt ? sin(t * 1.3) * r * .07 : 0; ci(g, x + s * r * .4 + q, y - r * .09, r * .15, INK); ci(g, x + s * r * .4 + q + r * .05, y - r * .15, r * .055, '#fff'); } el(g, x + s * r * .72, y + r * .26, r * .15, r * .1, 'rgba(255,90,130,.5)'); }
  const m = lebt ? .35 + .65 * Math.abs(sin(t * 5)) : .55; g.beginPath(); g.moveTo(x - r * .3, y + r * .28); g.quadraticCurveTo(x, y + r * .2, x + r * .3, y + r * .28); g.quadraticCurveTo(x + r * .22, y + r * (.32 + .42 * m), x, y + r * (.34 + .42 * m)); g.quadraticCurveTo(x - r * .22, y + r * (.32 + .42 * m), x - r * .3, y + r * .28); g.closePath(); g.fillStyle = '#a82350'; g.fill(); g.strokeStyle = INK; g.lineWidth = r * .07; g.lineJoin = 'round'; g.stroke(); }

/* Aus dem Bild wird eine ausgeschnittene Figur mit weissem Rand; offene Innenflächen werden weiss */
const spC = new Map(), gFein = () => MA.vs ? 26 : 70;
function figur(b) {
  if (spC.has(b.o)) return spC.get(b.o); const ops = dec(b.o), A = neuC(), a = A.getContext('2d', { willReadFrequently: true }); ops.forEach(o => maleOp(a, o)); const pad = 30, N = RES + pad * 2, ge = ops.filter(o => o.k === 'a').map(o => ({ x: o.p[0] * MZ + pad, y: o.p[1] * MZ + pad, r: GR[o.g] * MZ }));
  const D = neuC(N), d = D.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < 20; i++) d.drawImage(A, pad + cos(i * TAU / 20) * 13, pad + sin(i * TAU / 20) * 13); ge.forEach(q => el(d, q.x, q.y + q.r * .08, q.r * .98, q.r * .86, '#fff'));
  const I = d.getImageData(0, 0, N, N), q = I.data, ext = new Uint8Array(N * N), st = new Int32Array(N * N); let n = 0; st[n++] = 0; ext[0] = 1; while (n) { const p = st[--n], x = p % N; if (x > 0 && !ext[p - 1] && q[p * 4 - 1] < 60) { ext[p - 1] = 1; st[n++] = p - 1; } if (x < N - 1 && !ext[p + 1] && q[p * 4 + 7] < 60) { ext[p + 1] = 1; st[n++] = p + 1; } if (p >= N && !ext[p - N] && q[(p - N) * 4 + 3] < 60) { ext[p - N] = 1; st[n++] = p - N; } if (p < N * N - N && !ext[p + N] && q[(p + N) * 4 + 3] < 60) { ext[p + N] = 1; st[n++] = p + N; } }
  let x0 = N, y0 = N, x1 = 0, y1 = 0; const J = d.createImageData(N, N); for (let i = 0; i < ext.length; i++) if (!ext[i]) { const x = i % N, y = i / N | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (q[i * 4 + 3] < 250) { J.data[i * 4 + 3] = 255; } } if (x1 <= x0) return null;
  const L = neuC(N), l = L.getContext('2d'); l.putImageData(J, 0, 0); d.drawImage(L, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#fffdf8'; d.fillRect(0, 0, N, N); const K = neuC(N), k = K.getContext('2d'); k.drawImage(D, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = INK; k.fillRect(0, 0, N, N);
  x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(N, x1 + 9); y1 = Math.min(N, y1 + 9); const C2 = neuC(x1 - x0, y1 - y0), c = C2.getContext('2d'); for (let i = 0; i < 14; i++) c.drawImage(K, -x0 + cos(i * TAU / 14) * 5.5, -y0 + sin(i * TAU / 14) * 5.5); c.drawImage(D, -x0, -y0); c.drawImage(A, pad - x0, pad - y0);
  const w = C2.width, h = C2.height, sp = { c: C2, w, h, m: Math.max(w, h), g: ge.map(q => ({ x: q.x - x0 - w / 2, y: q.y - y0 - h / 2, r: q.r })) }; spC.set(b.o, sp); if (spC.size > 16) spC.delete(spC.keys().next().value); return sp;
}
/* zeichnet die Figur in Streifen, die sich gegeneinander wiegen; gr = längste Seite */
function figMal(g, sp, x, y, gr, o = {}) {
  const z = gr / sp.m, N = o.fein || 22, A = (o.w ?? .03) * gr, t = o.t ?? now, v = q => sin(t * (o.tempo || 3.4) + q * 2.6) * A * (.35 + Math.abs(q - .5)); g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.sx ?? 1, o.sy ?? 1); const W0 = sp.w * z, H0 = sp.h * z; for (let i = 0; i < N; i++) { const q = i / N, sh = Math.min(sp.h / N + Math.max(1, 1.6 / z), sp.h - q * sp.h); g.drawImage(sp.c, 0, q * sp.h, sp.w, sh, -W0 / 2 + v(q), (q - .5) * H0, W0, sh * z); }
  for (const f of sp.g) gesicht(g, f.x * z + v(f.y / sp.h + .5), f.y * z, f.r * z, t + 900 + f.x, 1); g.restore();
}
/* die vier Zauber-Arten; r = verfügbarer Radius */
function lebt(g, sp, art, t, cx, cy, r, u) {
  const M = u ? MAG[u.m].mane : RB; if (art === 'flieg') { const x = cx + sin(t * 1.15) * r * .42, y = cy + sin(t * 2.3) * r * .24, f = .72 + .28 * sin(t * 13), rot = cos(t * 1.15) * .16, gr = r * 1.12; g.save(); g.translate(x, y); g.rotate(rot); for (const s of [-1, 1]) { g.save(); g.translate(s * gr * sp.w / sp.m * .3, 0); g.scale(s * f * gr / 165, gr / 165); for (const q of [[FF.un, mix(M[1], '#ffffff', .35)], [FF.ob, mix(M[0], '#ffffff', .45)]]) { g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(q[0]); g.fillStyle = q[1]; g.fill(q[0]); } ci(g, 74, -60, 15, '#fffaf0'); g.restore(); } g.restore(); figMal(g, sp, x, y, gr, { rot, t, w: .02 }); return [x, y]; }
  if (art === 'tanz') { const b = Math.abs(sin(t * 5)); figMal(g, sp, cx + sin(t * 2.5) * r * .22, cy - b * r * .1, r * 1.35, { t, w: .12, tempo: 5, fein: gFein(), rot: sin(t * 2.5) * .14, sx: 1 + .07 * (1 - b), sy: 1 - .07 * (1 - b) }); return [cx, cy]; }
  if (art === 'huepf') { const q = t * 1.35, h = Math.abs(sin(q * Math.PI)), d = clamp((.24 - h) / .24, 0, 1), x = cx + sin(t * .9) * r * .5, gr = r * 1.1; el(g, x, cy + r * .72, gr * .34 * (1 - h * .35), gr * .06, 'rgba(20,10,40,.25)'); figMal(g, sp, x, cy + r * .68 - gr * sp.h / sp.m * .5 * (1 - d * .22) - h * r * .75, gr, { t, w: .025, sx: 1 + d * .2, sy: 1 - d * .22, rot: sin(q * Math.PI) * .07 }); return [x, cy]; }
  const k = back(t * .8), n = 9; for (let i = 0; i < n; i++) { const a = t * .55 + i * TAU / n, R = r * (1.02 + .1 * sin(t * 2 + i * 1.7)) * k; figMal(g, sp, cx + cos(a) * R, cy + sin(a) * R * .82, r * .42, { t: t + i, w: .05, rot: sin(t * 3 + i) * .3, fein: 7 }); } figMal(g, sp, cx, cy, r * .98 * (1 + .06 * sin(t * 5)), { t, w: .04 }); return [cx, cy];
}

/* ---------- Malblatt ---------- */
const mcv = $('mc'), mfv = $('mf'), mg1 = mcv.getContext('2d', { willReadFrequently: true }), mg2 = mfv.getContext('2d'); mcv.width = mcv.height = mfv.width = mfv.height = RES;
ICON.pinsel = g => { g.save(); g.rotate(.62); rr(g, -7, -34, 14, 38, 6, INK); rr(g, -4, -31, 8, 34, 4, '#ffc93c'); rr(g, -9, 0, 18, 13, 3, INK); rr(g, -6, 2, 12, 9, 2, '#dfe6ef'); g.beginPath(); g.moveTo(-9, 12); g.quadraticCurveTo(-14, 26, 1, 37); g.quadraticCurveTo(13, 26, 9, 12); g.closePath(); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#e8356d'; g.fill(); g.restore(); for (const q of [[-23, -17, 6, '#42bdf5'], [21, 14, 7, '#57cf86'], [-26, 8, 4.5, '#ffb01f'], [12, 27, 4.5, '#9a78ff']]) ci(g, ...q); };
ICON.eimer = g => { g.save(); g.rotate(-.32); g.beginPath(); g.arc(0, -8, 17, Math.PI, TAU); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); poly(g, [[-20, -8], [20, -8], [15, 24], [-15, 24]]); g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#dfe6ef'; g.fill(); el(g, 0, -8, 20, 6, INK); el(g, 0, -8, 17, 4, '#e8356d'); g.restore(); g.beginPath(); g.moveTo(16, -14); g.quadraticCurveTo(34, -10, 30, 16); g.quadraticCurveTo(24, 22, 22, 12); g.quadraticCurveTo(24, 0, 12, -6); g.closePath(); g.fillStyle = '#e8356d'; g.fill(); };
ICON.gesicht = g => { ci(g, 0, 0, 30, INK); ci(g, 0, 0, 26.5, '#ffe27a'); gesicht(g, 0, 1, 26, 0, 0); };
ICON.radier = g => { g.save(); g.rotate(-.5); rr(g, -27, -13, 54, 28, 8, INK); rr(g, -23, -9, 46, 20, 5, '#ff8fc7'); rr(g, 2, -9, 21, 20, 4, '#fffaf0'); g.restore(); };
ICON.rueck = g => { g.beginPath(); g.arc(2, 4, 18, -2.5, 1.9); g.strokeStyle = '#7a5a80'; g.lineWidth = 8; g.lineCap = 'round'; g.stroke(); poly(g, [[-26, -9], [-2, -16], [-12, 7]]); g.fillStyle = g.strokeStyle = '#7a5a80'; g.lineWidth = 4; g.lineJoin = 'round'; g.fill(); g.stroke(); };
const punktI = i => mk('pt' + i, 80, 80, g => { ci(g, 40, 40, [9, 17, 28][i], '#4b2a4f'); });
function malWerk() {
  const w = (k, i, n, on) => `<button class="mt ${on ? 'on' : ''}" ${k} aria-label="${n}" aria-pressed="${!!on}">${img(i)}</button>`;
  $('mW').innerHTML = [0, 1, 2].map(i => w(`data-mg="${i}"`, punktI(i), ['Dünn', 'Mittel', 'Dick'][i], MA.gr === i)).join('') + '<i class="tr"></i>' + [['stift', 'pinsel', 'Pinsel'], ['eimer', 'eimer', 'Farbeimer'], ['gesicht', 'gesicht', 'Gesicht'], ['radier', 'radier', 'Radierer']].map(q => w(`data-mw="${q[0]}"`, icon(q[1]), q[2], MA.wz === q[0])).join('') + w('data-a="malrueck"', icon('rueck'), 'Rückgängig', 0);
  $('mF').innerHTML = MF.map((c, i) => `<button class="fa ${MA.col === i ? 'on' : ''}" data-mf="${i}" aria-label="${MFN[i]}" aria-pressed="${MA.col === i}" style="background:${c === 'rb' ? `conic-gradient(${RB.join()},${RB[0]})` : c}"></button>`).join('');
}
function malAuf(ziel) {
  if (MA.offen) return; Object.assign(MA, { offen: 1, ops: [], cur: null, ziel, alt: [], id: null, wz: 'stift', b: null }); if (MA.gr === undefined) MA.gr = 1; closeSheet0(); mg1.clearRect(0, 0, RES, RES); mg2.clearRect(0, 0, RES, RES); $('mE').src = emB(0); malWerk(); $('mal').hidden = false; ptr.down = false; ptr.id = null; say('Male etwas Schönes! Die Fee macht es lebendig.'); S.seen.mal = 1;
}
function malZu() { $('mal').hidden = true; MA.offen = 0; MA.vs = 0; closeSheet0(); if (scene === 'show') hud(); }
const mxy = e => { const r = mcv.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 480, 0, 479), clamp((e.clientY - r.top) / r.height * 480, 0, 479)]; };
function merk() { if (MA.alt.length > 9) MA.alt.shift(); const c = neuC(); c.getContext('2d').drawImage(mcv, 0, 0); MA.alt.push({ c, n: MA.ops.length }); }
function gesichter() { mg2.clearRect(0, 0, RES, RES); MA.ops.forEach(o => { if (o.k === 'a') gesicht(mg2, o.p[0] * MZ, o.p[1] * MZ, GR[o.g] * MZ); }); }
mfv.addEventListener('pointerdown', e => {
  if (MA.id !== null || !MA.offen) return; e.preventDefault(); audio(); const p = mxy(e).map(Math.round); merk();
  if (MA.wz === 'eimer') { const o = { k: 'f', c: MA.col, g: 0, p }; MA.ops.push(o); eimer(mg1, o); sfx.pop(); tone(420, .3, { to: 760, v: .14 }); return; }
  if (MA.wz === 'gesicht') { MA.ops.push({ k: 'a', c: 0, g: MA.gr, p }); gesichter(); sfx.happy(); return; }
  MA.id = e.pointerId; try { mfv.setPointerCapture(e.pointerId); } catch (_) { } MA.cur = { k: 's', c: MA.wz === 'radier' ? -1 : MA.col, g: MA.gr, p }; MA.ops.push(MA.cur); strich(mg1, MA.cur, 0);
});
mfv.addEventListener('pointermove', e => { const o = MA.cur; if (!o || e.pointerId !== MA.id) return; const L = e.getCoalescedEvents?.() || []; for (const q of L.length ? L : [e]) { const [x, y] = mxy(q).map(Math.round), n = o.p.length, d = Math.hypot(x - o.p[n - 2], y - o.p[n - 1]); if (d < [4, 5, 7][o.g] || MA.ops.reduce((a, b) => a + b.p.length, 0) > 5600) continue; o.p.push(x, y); strich(mg1, o, n / 2); if (Math.random() < .12) tone(500 + (479 - y) * 1.4, .12, { v: .05 }); } });
const mEnde = e => { const o = MA.cur; if (!o || e.pointerId !== MA.id) return; if (o.p.length > 2) strich(mg1, o, o.p.length / 2 - 1, 1); MA.cur = null; MA.id = null; }; mfv.addEventListener('pointerup', mEnde); mfv.addEventListener('pointercancel', mEnde);
function malRueck() { if (!MA.ops.length) return sfx.no(); sfx.tap(); const a = MA.alt.pop(); mg1.clearRect(0, 0, RES, RES); if (a) { MA.ops.length = a.n; mg1.drawImage(a.c, 0, 0); } else { MA.ops.pop(); MA.ops.forEach(o => maleOp(mg1, o)); } gesichter(); }
function malFertig() {
  const sicht = MA.ops.some(o => o.c >= 0), b = { id: Date.now(), o: enc(MA.ops), art: 'flieg' }, sp = sicht ? figur(b) : null; if (!sp) { sfx.no(); say('Male zuerst etwas!'); const p = $('mal').querySelector('.mp'); p.classList.remove('wack'); void p.offsetWidth; p.classList.add('wack'); return; } sfx.happy(); MA.b = b; MA.sp = sp; $('mal').hidden = true; MA.vs = 1;
  sheet('Was soll dein Bild machen?', `<div class="grid arten">${ARTEN.map(a => `<button class="tile" data-art="${a[0]}"><canvas width="240" height="210"></canvas>${a[1]}</button>`).join('')}</div>`, 'art', () => { MA.vs = 0; if (MA.offen) $('mal').hidden = false; }); say('Was soll dein Bild machen?');
}
/* Vorschau auf den vier Knöpfen */
function malTick() { if (!MA.vs || !MA.sp) return; document.querySelectorAll('[data-art]').forEach(b => { const c = b.querySelector('canvas'), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17466b'; g.fillRect(0, 0, 240, 210); lebt(g, MA.sp, b.dataset.art, now, 120, b.dataset.art === 'huepf' ? 122 : 105, b.dataset.art === 'viele' ? 74 : b.dataset.art === 'huepf' ? 96 : 100, feeDa()); }); }
const feeDa = () => S.uni.find(u => isFee(u)) || S.uni.find(u => u.fee) || null;
function malArt(a) {
  const b = MA.b; if (!b) return; b.art = a; S.bilder = [b, ...S.bilder].slice(0, 12); S.cnt.mal++; bilderNeu = true; MA.offen = 0; MA.vs = 0; closeSheet0(); $('mal').hidden = true; say(ARTEN.find(q => q[0] === a)[1] + '!'); save();
  if (MA.ziel === 'show' && scene === 'show' && Z.on) feenZauber(b); else frei(b);
}

/* ---------- Feen-Zauber in der Show ---------- */
function feenZauber(b) { const u = Z.team.find(isFee) || feeDa(), i = Z.team.indexOf(u), sp = figur(b); if (!sp || !u) return; const c = neuC(), ops = dec(b.o), ges = ops.reduce((a, o) => a + (o.k === 's' ? o.p.length / 2 : 6), 0); Z.co = null; Z.orb = null; Z.nb = (Z.nb || 0) + 1; Z.bild = { b, sp, u, i, t: 0, life: 14.2, c, g: c.getContext('2d', { willReadFrequently: true }), ops, ges, oi: 0, pi: 0, da: 0, ax: 240, ay: 240, fx: null, fy: null }; sfx.fee(0); banner('Feen-Zauber!'); hud(); }
const ZT = 2.9;
/* Platz für das Bild: auf breiten Handys rechts neben der Bühne, sonst über Emily */
const bm = () => { const m = MS(); return VW > 1450 ? { cx: VW * .5 + Math.min(VW * .5 - 330, 600), cy: TOP + 196, R: 188 } : { cx: m.cx, cy: m.cy - 12, R: m.R }; };
function bildStep(dt) {
  const B = Z.bild, t0 = B.t, t = B.t += dt, m = bm(), bei = x => t0 < x && t >= x; Z.exc = t > ZT + .9 ? 1 : Math.max(Z.exc, .3);
  if (t > .9 && B.oi < B.ops.length) { const soll = clamp((t - .9) / ZT, 0, 1) * B.ges; while (B.da < soll && B.oi < B.ops.length) { const o = B.ops[B.oi], n = o.p.length / 2; if (o.k === 's') { strich(B.g, o, B.pi, B.pi === n - 1); if (o.c >= 0) { B.ax = o.p[B.pi * 2]; B.ay = o.p[B.pi * 2 + 1]; } B.da++; if (++B.pi >= n) { B.oi++; B.pi = 0; } } else { if (o.k === 'f') eimer(B.g, o); else gesicht(B.g, o.p[0] * MZ, o.p[1] * MZ, GR[o.g] * MZ); B.ax = o.p[0]; B.ay = o.p[1]; B.da += 6; B.oi++; } } const [x, y] = bildXY(m, B.ax, B.ay); P({ k: pick(['spark', 'star']), c: pick(['#ffd23f', '#fff0a8', '#ffffff', MAG[B.u.m].c]), x, y, vx: rnd(-90, 90), vy: rnd(-90, 60), g: 90, r: rnd(7, 14), life: rnd(.6, 1.2) }); if (Math.random() < dt * 9) tone(700 + (480 - B.ay) * 1.6, .25, { v: .09, w: 'triangle' }); }
  if (bei(ZT + 1)) { sfx.magic(B.u.m); sfx.fee(1); sfx.crowd(); banner('Dein Bild lebt!', 'Feen-Zauber'); say('Feen-Zauber! Dein Bild lebt!'); sprinkle('r', m.cx, m.cy, 34, 1.3, m.R * .4); sprinkle(B.u.m, m.cx, m.cy, 26, 1.2, m.R * .3); coins(8); }
  if (t > ZT + 1 && Math.random() < dt * (CALM ? 3 : 8)) rain(pick([B.u.m, 'r', 's']), VW * .06, VW * .94, TOP - 20); if (bei(7.6) || bei(10.4)) sfx.crowd(); if (t > ZT + 1 && B.b.art === 'huepf' && Math.floor(t * 1.35) !== Math.floor(t0 * 1.35)) sfx.boing(); if (t > ZT + 1 && B.b.art === 'tanz' && Math.random() < dt * 4) P({ k: 'note', c: pick(RB), x: m.cx + rnd(-m.R, m.R), y: m.cy + rnd(-30, 60), vy: -90, r: rnd(12, 20), life: 1.4, rot: 0, vr: 0 });
  if (bei(B.life - 2.8)) wowAdd(60 * Math.pow(.72, Z.nb - 1)); if (t > B.life) { sprinkle('s', m.cx, m.cy, 24, 1, m.R * .3); Z.letzt = B.sp; Z.bild = null; if (!Z.wish && !Z.fin) newWish(); hud(); }
}
const bildXY = (m, x, y) => [m.cx + (x - 240) / 240 * m.R * .86, m.cy + (y - 240) / 240 * m.R * .86];
function bildDraw(g, m) {
  const B = Z.bild, t = B.t, k = clamp((t - ZT - 1) * 1.4, 0, 1), aus = clamp((B.life - t) / .7, 0, 1); ci(g, m.cx, m.cy, m.R * 1.35); g.fillStyle = rad(g, m.cx, m.cy, m.R * 1.35, rgba(MAG[B.u.m].c, .34 * aus), rgba(MAG[B.u.m].c, 0)); g.fill();
  if (t < ZT + 1.1) { const q = m.R * .86, p = 1 + .02 * sin(now * 14); g.save(); g.globalAlpha = Math.min(1, t * 2); rr(g, m.cx - q - 12, m.cy - q - 12, q * 2 + 24, q * 2 + 24, 30, 'rgba(255,253,245,.9)'); g.globalAlpha = 1; g.drawImage(B.c, m.cx - q * p, m.cy - q * p, q * 2 * p, q * 2 * p); g.restore(); }
  else { const e = back(k) * aus; g.save(); g.translate(m.cx, m.cy); g.scale(Math.max(.01, e), Math.max(.01, e)); g.translate(-m.cx, -m.cy); for (let i = 0; i < 12; i++) { const a = now * .5 + i * TAU / 12; star(g, m.cx + cos(a) * m.R * 1.22, m.cy + sin(a) * m.R * 1.05, 9 + 4 * sin(now * 5 + i), i % 2 ? '#ffd23f' : '#ffffff', a, 4, .3); } lebt(g, B.sp, B.b.art, t - ZT - 1.1, m.cx, m.cy, m.R * (B.b.art === 'viele' ? .84 : 1), B.u); g.restore(); if (k < .35) { ci(g, m.cx, m.cy, m.R * 1.5 * k / .35); g.fillStyle = `rgba(255,255,255,${.85 * (1 - k / .35)})`; g.fill(); } }
}
/* die Fee fliegt zur Leinwand, zeichnet nach und schwebt dann daneben */
function bildFee(g, m) {
  const B = Z.bild, t = B.t, k = clamp(VW / 900, .56, .82), P0 = B.i >= 0 ? SC.show.pos(B.i) : { x: -80, y: m.cy }, rand = m.cx - Math.min(m.R * 1.12, VW * .37); let zx, zy, tip = 0; if (t > .5 && t < ZT + 1) { [zx, zy] = bildXY(m, B.ax, B.ay); tip = 1; } else if (t >= ZT + 1 && t < B.life - .9) { zx = rand; zy = m.cy + m.R * .62 + sin(now * 2) * 14; } else { zx = P0.x; zy = P0.y; }
  if (B.fx === null) { B.fx = P0.x; B.fy = P0.y; B.off = [60 * k, -170 * k]; } if (tip) { zx -= B.off[0]; zy -= B.off[1]; } const q = 1 - Math.exp(-(tip ? 11 : 4.5) / 60); B.fx = lerp(B.fx, zx, q); B.fy = lerp(B.fy, zy, q); const T = drawFee(g, B.u, B.fx, B.fy, k * 1.12, 1, { arm: tip ? .55 : t > ZT + 1 ? .95 : .4, eye: t > ZT + 1.3 && t < ZT + 4 ? 'froh' : null, mouth: t > ZT + 1 ? .6 : 0, jub: t > ZT + 1 && t < B.life - .9, noShadow: 1, glow: '#fff3b0' }); B.off = [T.x - B.fx, T.y - B.fy];
}

/* ---------- Bilder auf der Farm und im Feenschloss ---------- */
const FR = { b: null, sp: null, t: 0 };
function frei(b) { const sp = figur(b); if (!sp) return; Object.assign(FR, { b, sp, t: 0 }); if (scene !== 'farm') go('farm'); const u = feeDa(); if (u && isFee(u)) { const r = rt(u); r.hop = 1; } sfx.fee(1); sfx.magic(u ? u.m : 'r'); banner('Dein Bild lebt!'); hud(); banPos(1); }
function freiStep(dt) { if (!FR.b) return; const t0 = FR.t; FR.t += dt; if (t0 === 0) sprinkle('r', cam.x + VW / 2, VH * .42, 40, 1.3); if (Math.random() < dt * 6) P({ k: 'spark', c: pick(RB), x: cam.x + VW / 2 + rnd(-150, 150), y: VH * .42 + rnd(-120, 120), vy: 30, r: rnd(6, 13), life: 1.1 }); if (FR.t > 17) { sprinkle('s', cam.x + VW / 2, VH * .42, 26, 1); FR.b = null; hud(); } }
function freiDraw(g) { if (!FR.b) return; const e = back(FR.t * 1.4) * clamp((17 - FR.t) / .6, 0, 1), x = cam.x + VW / 2, y = VH * .43, r = Math.min(VW * .4, VH * .2); if (e < .02) return; g.save(); g.translate(x, y); g.scale(e, e); lebt(g, FR.sp, FR.b.art, FR.t, 0, 0, r, feeDa()); g.restore(); }
const bildI = b => { const sp = figur(b); if (!sp) return ''; const k = 'bi' + b.id; if (!urls[k]) mk(k, 200, 200, g => { rr(g, 0, 0, 200, 200, 20, '#17466b'); const z = 172 / sp.m; g.translate(100, 100); g.drawImage(sp.c, -sp.w * z / 2, -sp.h * z / 2, sp.w * z, sp.h * z); sp.g.forEach(f => gesicht(g, f.x * z, f.y * z, f.r * z)); }); return urls[k]; };
function schlossSheet() { sfx.fee(0); say('Willkommen im Feenschloss!'); sheet('Das Feenschloss', `<div class="row" style="justify-content:flex-start;margin:0 0 14px"><button class="btn" data-a="feemal">${img(icon('pinsel'))}Neues Bild malen</button></div>${S.bilder.length ? `<p class="sml" style="margin:0 0 10px">Tippe auf ein Bild, dann wird es lebendig.</p><div class="grid">${S.bilder.map((b, i) => `<button class="tile" data-bild="${i}" aria-label="Bild ${i + 1}"><img src="${bildI(b)}" alt=""></button>`).join('')}</div>` : '<p>Hier hängen bald deine Bilder.</p>'}`); }
