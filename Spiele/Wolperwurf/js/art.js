'use strict';
/* Wolperwurf: the board as a painted island, the houses on it, dice, and the backdrop for a fight. */
const Art = (() => {
  const { sheet, finish, hsl, rng } = Paint, { pineOn, peakOn, tuft, deco, bloom, rnd, jit, near2, prop, keep, PROPS, MARKS, LAND } = Draw, TAU = Math.PI * 2, { LANDS, LOOK, PER, N } = Logic;
  const TEAM = ['#3d66ad', '#c2456a', '#b07d16'], INK = '#3a2a30', PAPER = '#fffaf0', LIT = [46, 94, 66];
  LAND.storm = { ...LAND.storm, floor: [196, 12, 68], lane: [[44, 26, 74], [40, 24, 76]], tuft: [96, 24, 40], trees: .4 };

  /* ---------- where the fields lie: one closed line that runs out into every land and back to the middle ---------- */
  const SIZE = 1860, MID = SIZE / 2, A0 = Math.PI / 2, rad = a => 545 - 205 * Math.cos(6 * (a - A0)), at = (a, r = rad(a)) => [MID + Math.cos(a) * r, MID + Math.sin(a) * r];
  const POS = (() => {
    const M = 7200, L = [0]; let p = at(A0); for (let i = 1; i <= M; i++) { const q = at(A0 + i / M * TAU); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
    const out = []; let j = 0; for (let i = 0; i < N; i++) { const d = L[M] * i / N; while (L[j] < d) j++; const a = A0 + j / M * TAU, q = at(a); out.push({ x: q[0], y: q[1], a }); } return out;
  })();
  const heart = r => at(A0 + (r + .5) * TAU / 6, 612), GAP = 58;
  const line = (() => { let d = ''; for (let i = 0; i <= 480; i++) { const p = at(A0 + i / 480 * TAU); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d + 'Z'; })();
  const shore = (a, k = 0) => rad(a) + 118 - k + Math.sin(a * 17 + 1) * 9 + Math.sin(a * 31) * 6 + (1 - Math.cos(6 * (a - A0))) * -6;
  function wedge(r, k) { const a0 = A0 + r * TAU / 6, a1 = a0 + TAU / 6, wob = (a, q, s) => at(a + Math.sin(q * .021 + s) * .034, q); let d = ''; for (let q = 0; q <= 1; q += .05) { const R = 150 + q * (shore(a0, k) - 150), p = wob(a0, R, r); d += (d ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } for (let i = 0; i <= 70; i++) { const a = a0 + (a1 - a0) * i / 70, p = at(a + (i === 0 ? Math.sin(shore(a0, k) * .021 + r) * .034 : i === 70 ? Math.sin(shore(a1, k) * .021 + r + 1) * .034 : 0), shore(a, k)); d += 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } for (let q = 1; q >= 0; q -= .05) { const R = 150 + q * (shore(a1, k) - 150), p = wob(a1, R, (r + 1) % 6 === 0 && r === 5 ? 0 : r + 1); d += 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d + 'Z'; }
  const clear = (x, y, pad) => { for (const p of POS) if (Math.hypot(p.x - x, (p.y - y) * 1.1) < pad) return false; return Math.hypot(x - MID, y - MID) > 262; };

  function world(z) {
    const b = sheet(SIZE, SIZE, z), g = b.g; b.light(0, SIZE); g.fillStyle = 'hsl(200 46% 74%)'; g.fillRect(0, 0, SIZE, SIZE);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 150; i++) { const x = rnd(i * 3) * SIZE, y = rnd(i * 7 + 2) * SIZE; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 8, x + 18, y); g.quadraticCurveTo(x + 27, y - 8, x + 36, y); g.stroke(); }
    const ring = k => { let d = ''; for (let i = 0; i <= 360; i++) { const a = i / 360 * TAU, p = at(a, shore(a, k)); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d + 'Z'; };
    g.fillStyle = 'hsl(192 56% 84%)'; g.fill(new Path2D(ring(-46))); g.fillStyle = 'hsl(190 60% 90%)'; g.fill(new Path2D(ring(-24)));
    b.wash(ring(0), [40, 52, 80], { line: 2.4 });
    for (let r = 0; r < 6; r++) {
      Draw.use(LOOK[LANDS[r]]); const K = Draw.K, [hx, hy] = heart(r); b.light(hy - 420, hy + 420).wash(wedge(r, 16), K.floor, { line: 1.6 });
      b.into(() => { for (let i = 0; i < 26; i++) { const a = A0 + (r + rnd(i * 3 + r)) * TAU / 6, q = 240 + rnd(i * 7 + r * 5) * 560, p = at(a, q); g.fillStyle = hsl(K.floor, rnd(i) * 12 - 7, 0, rnd(i + 4) * 14 - 7, .35); g.beginPath(); g.ellipse(p[0], p[1], 50 + rnd(i) * 60, 26 + rnd(i * 2) * 30, rnd(i) * 3, 0, TAU); g.fill(); } });
    }
    // the road
    for (const [w, c] of [[66, 'rgba(98,72,60,.42)'], [58, 'hsl(38 46% 78%)'], [40, 'hsl(40 56% 84%)']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(new Path2D(line)); }
    // six stone paths into the lair
    for (let r = 0; r < 6; r++) { const a = A0 + r * TAU / 6; for (let i = 0; i < 5; i++) { const p = at(a + jit(i + r * 5, .03), 215 + i * 21); b.dot(p[0], p[1], 9 + rnd(i + r) * 3, [30, 14, 66], { line: 1.4, ry: 7 }); } }
    b.light(MID - 215, MID + 215); let d = ''; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = 205 + jit(i, 11); d += (i ? 'L' : 'M') + (MID + Math.cos(a) * q) + ' ' + (MID + Math.sin(a) * q); }
    b.wash(d + 'Z', [278, 20, 38], { line: 2.4 }); b.into(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, r0 = 90, x = MID + Math.cos(a) * r0, y = MID + Math.sin(a) * r0; let D = `M${x} ${y}`, q = r0; for (let k = 0; k < 4; k++) { q += 30; const e = a + jit(i * 7 + k, .16); D += `L${MID + Math.cos(e) * q} ${MID + Math.sin(e) * q}`; } g.strokeStyle = 'hsl(284 70% 66%)'; g.lineWidth = 7; g.stroke(new Path2D(D)); g.strokeStyle = 'hsl(300 90% 84%)'; g.lineWidth = 2.6; g.stroke(new Path2D(D)); } });
    b.dot(MID, MID + 22, 128, [280, 20, 50], { line: 2, ry: 100 }).dot(MID, MID + 22, 104, [282, 24, 58], { line: 1.4, ry: 80 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + .09; if (Math.abs(((a - A0) / (TAU / 6) + 60) % 1 - .5) > .36) continue; const x = MID + Math.cos(a) * 212, y = MID + Math.sin(a) * 212, h = 34 + rnd(i) * 26; b.light(y - h, y).wash(`M${x - 15} ${y} L${x - 9} ${y - h * .7} L${x + jit(i, 5)} ${y - h} L${x + 10} ${y - h * .6} L${x + 16} ${y} Q${x} ${y + 6} ${x - 15} ${y} Z`, [276, 18, 34], { line: 1.6 }).shade(`M${x} ${y - h} L${x + 18} ${y} H${x + 2} Z`, .34); }

    // what stands about in the lands, from back to front
    const T = []; for (let r = 0; r < 6; r++) { const [hx, hy] = heart(r), q = rng(r * 91 + 7), want = [92, 80, 74, 64, 76, 76][r]; for (let i = 0, n = 0; i < 1500 && n < want; i++) { const a = A0 + (r + .02 + q() * .96) * TAU / 6, R = 270 + Math.sqrt(q()) * 600, big = n < want * .5; if (R > shore(a, big ? 46 : 30)) continue; const [x, y] = at(a, R); if (!clear(x, y, big ? 78 : 54) || Math.hypot(x - hx, (y - hy + 14) * 1.05) < (big ? 118 : 84)) continue; if (T.some(o => Math.hypot(o.x - x, (o.y - y) * 1.5) < (big ? 40 : 22))) continue; T.push({ x, y, r, big, i: n++ + r * 100 }); } }
    T.sort((p, q) => p.y - q.y).forEach(({ x, y, r, big, i }) => {
      Draw.use(LOOK[LANDS[r]]); const K = Draw.K, v = rnd(i * 5), s = LANDS[r]; b.light(y - 70, y);
      if (!big) { if (i % 3 === 0) return deco(b, x, y, s === 'wald' ? 5.5 : 6.5, i, i % 2); return s === 'vulkan' && i % 2 ? deco(b, x, y, 7, i) : tuft(b, x, y, 13, hsl(K.tuft, 0, 0, 0, .75)); }
      if (s === 'wald') return pineOn(b, x, y, 58 + v * 34, near2(K.pine, i), i);
      if (s === 'sumpf') { if (i % 3 === 0) return pineOn(b, x, y, 46 + v * 26, near2(K.pine, i), i); if (i % 3 === 1) { b.dot(x, y - 8, 26 + v * 14, [104, 26, 40], { line: 1.2, ry: 12 + v * 5 }).lift(`M${x - 16} ${y - 9} q8 -4 16 0 q-8 3 -16 0`, .45); for (const k of [-18, 20]) { b.ln(`M${x + k} ${y} Q${x + k - 2} ${y - 16} ${x + k + 1} ${y - 30}`, 1.6, .85); b.dot(x + k + 1, y - 33, 2.6, [24, 46, 32], { line: 1, ry: 7 }); } return; } return deco(b, x, y, 10, i | 1); }
      if (s === 'berge') return i % 4 ? peakOn(b, x, y, 34 + v * 16, 56 + v * 34, [214, 12, 58 + v * 8], i, true) : pineOn(b, x, y, 48 + v * 18, near2([160, 22, 34], i), i);
      if (s === 'wueste') { if (i % 3 === 0) return cactus(b, x, y, .8 + v * .5); if (i % 3 === 1) { const w = 40 + v * 26; b.wash(`M${x - w} ${y} Q${x - w * .3} ${y - 30 - v * 12} ${x + w * .1} ${y - 26 - v * 10} Q${x + w * .4} ${y - 8} ${x + w} ${y} Q${x} ${y + 7} ${x - w} ${y} Z`, [38, 60, 72], { line: 1.2 }).shade(`M${x + w * .1} ${y - 40} Q${x - w * .1} ${y - 12} ${x + w * .2} ${y + 6} H${x + w} V${y - 40} Z`, .22, '170,96,60'); return; } return deco(b, x, y, 13, i); }
      if (s === 'eis') return i % 3 === 0 ? pineOn(b, x, y, 50 + v * 26, near2([188, 24, 62], i), i) : i % 3 === 1 ? peakOn(b, x, y, 30 + v * 16, 48 + v * 30, [208, 32, 80], i, true) : deco(b, x, y, 12 + v * 5, i);
      if (i % 3 === 0) return peakOn(b, x, y, 34 + v * 14, 50 + v * 26, [348, 14, 32 + v * 6], i, false);
      if (i % 3 === 1) { const w = 26 + v * 16; b.dot(x, y - 6, w, [8, 20, 26], { line: 1.4, ry: w * .46 }); b.into(() => { g.fillStyle = 'hsl(18 96% 54%)'; g.beginPath(); g.ellipse(x, y - 6, w * .8, w * .32, 0, 0, TAU); g.fill(); g.fillStyle = 'hsl(44 98% 66%)'; g.beginPath(); g.ellipse(x - w * .1, y - 7, w * .46, w * .15, 0, 0, TAU); g.fill(); }); return; } return pineOn(b, x, y, 40 + v * 20, [16, 14, 22 + v * 6], i);
    });
    // small life at sea
    for (const [a, q] of [[.52, 830], [2.62, 836], [4.7, 850]]) { const [x, y] = at(a, q); b.light(y - 60, y + 14).wash(`M${x - 30} ${y - 6} H${x + 32} Q${x + 24} ${y + 12} ${x - 18} ${y + 12} Q${x - 28} ${y + 6} ${x - 30} ${y - 6} Z`, [26, 46, 42]).ln(`M${x} ${y - 6} V${y - 58}`, 2).wash(`M${x + 3} ${y - 56} Q${x + 32} ${y - 34} ${x + 26} ${y - 12} H${x + 3} Z`, [40, 40, 90]).wash(`M${x - 3} ${y - 48} Q${x - 24} ${y - 28} ${x - 22} ${y - 12} H${x - 3} Z`, [352, 54, 58]); }
    const c = finish(b, { amp: 1.7, seed: 5, wet: 1.15 }), h = c.getContext('2d'), m = 70 * z, w = c.width; h.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 4; i++) { h.save(); h.translate(w / 2, w / 2); h.rotate(i * Math.PI / 2); const q = h.createLinearGradient(0, -w / 2 + 6, 0, -w / 2 + m); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = q; h.fillRect(-w / 2, -w / 2, w, m); h.restore(); } h.globalCompositeOperation = 'source-over'; return c;
  }
  // a piece of sea, mirrored so that it joins on every side; TILE units wide
  const TILE = 760; function sea() {
    const n = TILE / 2 + 12, b = sheet(n, n, 1), g = b.g; g.fillStyle = 'hsl(200 46% 74%)'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = 30 + rnd(i * 3 + 50) * (n - 100), y = 30 + rnd(i * 7 + 52) * (n - 60); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 8, x + 18, y); g.quadraticCurveTo(x + 27, y - 8, x + 36, y); g.stroke(); }
    const f = finish(b, { amp: 1.7, seed: 5, wet: 1.15 }), c = Paint.canvas(TILE, TILE), h = c.getContext('2d'); for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { h.setTransform(sx, 0, 0, sy, sx < 0 ? TILE : 0, 0); if (sy < 0) h.setTransform(sx, 0, 0, -1, sx < 0 ? TILE : 0, TILE); h.drawImage(f, 6, 6, TILE / 2, TILE / 2, 0, 0, TILE / 2, TILE / 2); } return c;
  }
  function cactus(b, x, y, k) { b.tf(x, y, 0, k, k, () => { const G = [128, 34, 44]; b.wash('M-7 -26 H-16 V-40 Q-20 -45 -24 -40 V-24 Q-24 -16 -16 -16 H-7 Z', G, { line: 1.3 }).wash('M7 -34 H14 V-48 Q18 -53 22 -48 V-32 Q22 -24 14 -24 H7 Z', G, { line: 1.3 }).wash('M-8 0 V-58 Q0 -68 8 -58 V0 Q0 4 -8 0 Z', G, { line: 1.4 }).shade('M2 -66 H12 V4 H2 Z', .28).strokes('M-3 -56 V-4 M3 -56 V-4', hsl(G, -16), 1, .6); b.dot(0, -63, 4, [340, 66, 66], { line: 1 }); }); }

  /* ---------- the houses on the fields ---------- */
  Object.assign(PROPS, {
    tavern(b) {
      const W = [36, 46, 80], B = [24, 44, 36], D = [10, 54, 46]; b.wash('M-20 18 V-4 H17 V18 Q-2 21 -20 18 Z', W).shade('M2 -6 H20 V22 H2 Z', .22).ln('M-20 6 H17 M-8 -4 V18 M6 -4 V18 M-20 -4 L-8 6 M17 -4 L6 6', 1.8, .75).wash('M-5 19 V9 Q-1 4 3 9 V19 Z', B, { line: 1.1 }).wash('M-17 -1 h6 v5 h-6 Z', LIT, { line: 1.1 }).wash('M9 -1 h5 v5 h-5 Z', LIT, { line: 1.1 });
      b.wash('M-27 -2 L-13 -25 H11 L24 -2 Q-2 3 -27 -2 Z', D).shade('M4 -27 H13 L27 0 L8 3 Z', .3).strokes('M-20 -7 q3 3 6 0 t6 0 t6 0 t6 0 t6 0 t6 0 M-16 -14 q3 3 6 0 t6 0 t6 0 t6 0 t4 0 M-12 -20 q3 3 6 0 t6 0 t6 0', hsl(D, -18), 1.1, .6).wash('M4 -24 V-34 H11 V-24 Z', [24, 12, 62], { line: 1.1 });
      b.ln('M24 -6 H36 M31 -6 V-2', 1.8, .95).wash('M25 -2 H35 V11 H25 Z', [42, 80, 60], { line: 1.2 }).wash('M24 -3 Q25 -7 28 -5 Q30 -8 32 -5 Q36 -7 36 -2 Q30 1 24 -3 Z', '#fffdf6', { line: 1 }).ln('M35 1 q5 0 5 4 t-5 4', 1.6, .95).strokes('M28 2 V9 M32 2 V9', hsl([36, 80, 46]), 1.2, .6);
    },
    camp(b) {
      const T = [268, 18, 40], R = [352, 54, 48]; b.ln('M22 14 V-32', 2.2, .95).wash('M22 -32 Q32 -35 40 -30 L36 -25 L40 -19 Q31 -23 22 -20 Z', [240, 14, 24], { line: 1.1 }).ink('M29 -28 a2.6 2.6 0 1 0 .1 0 Z', 0); b.g.fillStyle = '#fffdf6'; b.g.beginPath(); b.g.arc(29.5, -26.5, 3, 0, TAU); b.g.fill(); b.ink('M28 -27.500 h1 v1.300 h-1 Z M30.300 -27.500 h1 v1.300 h-1 Z');
      b.wash('M-30 15 L-8 -24 L16 15 Q-6 20 -30 15 Z', T).shade('M-8 -25 L18 16 H-2 Z', .3); for (const [a, c] of [[-22, -16], [2, 8]]) b.glaze(`M-8 -26 L${a} 18 H${c} Z`, hsl(R), .82); b.wash('M-14 17 L-8 -10 L-1 17 Q-8 19 -14 17 Z', [260, 20, 20], { line: 1.2 }).ln('M-12 -29 L-8 -22 L-3 -30', 1.8, .95);
      b.wash('M14 19 L28 13 L30 16 L17 22 Z M13 14 L29 20 L27 23 L12 17 Z', [26, 46, 36], { line: 1 }).wash('M15 15 Q12 6 19 2 Q18 7 21 8 Q22 1 26 -1 Q25 5 29 9 Q31 14 26 16 Q20 18 15 15 Z', [20, 94, 56], { line: 1.1 }).glaze('M18 15 Q17 9 21 9 Q22 6 24 6 Q24 10 26 11 Q27 15 23 16 Z', '#ffe27a', .95); b.wash('M-34 20 Q-36 9 -30 7 L-31 3 H-25 L-26 7 Q-19 10 -21 20 Q-28 22 -34 20 Z', [38, 34, 60], { line: 1.2 }).ln('M-31 7 H-25', 1.4);
    },
    cave(b) {
      const S = [30, 12, 56]; b.wash('M-32 18 Q-36 -2 -24 -12 L-14 -26 L2 -30 L18 -22 L28 -8 Q34 6 30 18 Q0 23 -32 18 Z', S).shade('M8 -32 L22 -22 Q38 0 32 22 H10 Q22 0 8 -32 Z', .32).strokes('M-24 -8 l-4 14 M-14 -22 l-3 9 M20 -16 l5 12 M4 -27 l4 7', hsl(S, -20), 1.4, .55).glaze('M-24 -12 L-14 -26 L2 -30 L14 -24 Q-2 -22 -10 -16 Q-18 -12 -24 -4 Z', hsl([96, 34, 48]), .85);
      b.wash('M-17 19 Q-20 -10 0 -12 Q19 -10 17 19 Q0 22 -17 19 Z', [260, 26, 18]); b.g.fillStyle = 'rgba(255,206,90,.42)'; b.g.beginPath(); b.g.ellipse(0, 14, 13, 9, 0, 0, TAU); b.g.fill(); b.wash('M-11 19 Q-8 11 -1 11 Q8 10 12 19 Q0 22 -11 19 Z', [44, 88, 60], { line: 1.1 }); for (const [x, y] of [[-5, 15], [2, 14], [7, 17], [-2, 18], [21, 18], [-22, 19]]) b.dot(x, y, 2.8, [46, 94, 64], { line: .9, ry: 2.2 }); b.wash('M-2 9 l3 -5 l3 5 l-3 4 Z', [190, 70, 66], { line: .9 }); for (const x of [-9, -2, 6]) b.wash(`M${x - 2.4} ${-10 + Math.abs(x) * .3} l2.400 8 l2.400 -8 Z`, S, { line: .9 });
    },
    portal(b) {
      const S = [220, 14, 58]; b.wash('M-24 18 Q-26 14 0 13 Q26 14 24 18 Q0 25 -24 18 Z', S).wash('M-23 16 Q-30 -28 0 -31 Q30 -28 23 16 L12 16 Q17 -18 0 -20 Q-17 -18 -12 16 Z', S).shade('M4 -33 Q32 -28 25 18 H14 Q20 -20 4 -22 Z', .3); for (const a of [-2.7, -2.2, -1.57, -.95, -.44]) b.ln(`M${Math.cos(a) * 17} ${-2 + Math.sin(a) * 20} L${Math.cos(a) * 25} ${-2 + Math.sin(a) * 28}`, 1.1, .6);
      b.wash('M-12 16 Q-17 -18 0 -20 Q17 -18 12 16 Q0 18 -12 16 Z', [276, 62, 56], { line: 1.2 }).glaze('M-8 12 Q-10 -12 0 -14 Q10 -12 8 12 Q0 14 -8 12 Z', hsl([290, 80, 74]), .8); b.into(() => { const g = b.g; g.strokeStyle = '#fff4ff'; g.lineWidth = 2; for (const k of [0, 2.1, 4.2]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = k + i * .22, r = 1 + i * .72; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .8, -2 + Math.sin(a) * r); } g.stroke(); } }); b.wash('M0 -37 l3.400 5 l-3.400 5 l-3.400 -5 Z', [286, 74, 70], { line: 1.1 }); for (const x of [-20, 20]) b.dot(x, 1, 2.200, [286, 74, 74], { line: .9 });
    },
    hut(b) { PROPS.hermit(b); b.wash('M-28 20 Q-33 10 -26 8 H-13 Q-7 10 -12 20 Q-20 24 -28 20 Z', [250, 14, 26], { line: 1.3 }).wash('M-29 9 Q-20 4 -10 9 Q-20 14 -29 9 Z', [104, 62, 52], { line: 1.1 }); b.dot(-22, 2, 2.800, [104, 62, 62], { line: .9 }).dot(-16, -3, 2, [104, 62, 68], { line: .8 }); },
  });
  const gateOf = r => b => {
    const S = [[34, 22, 78], [40, 26, 50], [214, 12, 66], [36, 56, 70], [202, 42, 86], [350, 14, 36]][r], F = [[118, 40, 42], [276, 26, 44], [214, 34, 48], [24, 78, 56], [206, 62, 58], [10, 84, 48]][r]; b.wash('M-10 -8 H10 V-16 H-10 Z', S, { line: 1.2 });
    for (const x of [-20, 20]) b.wash(`M${x - 8} 18 V-20 H${x + 8} V18 Q${x} 21 ${x - 8} 18 Z`, S).shade(`M${x + 1} -21 H${x + 9} V21 H${x + 1} Z`, .28).ln(`M${x - 5} -8 h4 M${x + 1} -1 h4 M${x - 4} 7 h4 M${x + 1} 12 h3`, .9, .5).wash(`M${x - 11} -19 L${x} -42 L${x + 11} -19 Q${x} -15 ${x - 11} -19 Z`, F).shade(`M${x + 1} -43 L${x + 13} -17 H${x + 2} Z`, .3).wash(`M${x - 2.500} -9 q2.500 -4 5 0 v6 h-5 Z`, [230, 26, 34], { line: 1 });
    b.wash('M-13 -20 H13 V-12 Q0 -17 -13 -12 Z', S, { line: 1.3 }).wash('M-9 -13 H9 V6 L4.500 1 L0 7 L-4.500 1 L-9 6 Z', F, { line: 1.2 }).wash('M0 -10 L1.800 -6.600 L5.500 -6.200 L2.800 -3.600 L3.500 0 L0 -1.800 L-3.500 0 L-2.800 -3.600 L-5.500 -6.200 L-1.800 -6.600 Z', [46, 90, 68], { line: .9 });
  };
  MARKS.dune = MARKS.scree;
  MARKS.lava = b => {
    const S = [346, 16, 32]; b.wash('M-52 22 Q-34 -6 -18 -46 L-10 -54 L10 -55 L19 -46 Q34 -8 52 22 Q0 32 -52 22 Z', S).shade('M6 -58 L20 -47 Q36 -6 56 26 H12 Q18 -20 6 -58 Z', .34).strokes('M-26 -18 l-8 22 M-16 -34 l-5 16 M26 -20 l8 20 M-36 6 l-6 10', hsl(S, -16), 1.500, .6).wash('M-18 -46 Q0 -38 19 -46 L10 -55 Q0 -58 -10 -54 Z', [18, 94, 54], { line: 1.300 }).wash('M-9 -46 Q-12 -28 -4 -18 Q-10 -4 -2 6 Q2 12 0 20 Q8 20 10 10 Q4 0 8 -12 Q2 -24 6 -45 Z', [18, 96, 54], { line: 1.200 }).glaze('M-4 -46 Q-6 -28 1 -18 Q-4 -4 4 8 Q2 -4 3 -14 Q-2 -26 2 -46 Z', '#ffe27a', .85); for (const [x, y, w] of [[-40, 24, 9], [40, 25, 8], [24, 28, 6]]) b.wash(`M${x - w} ${y} L${x - w * .6} ${y - w} L${x + w * .3} ${y - w * 1.200} L${x + w} ${y} Z`, [350, 12, 26], { line: 1.200 });
  };
  function landmark(g, r, t, z) {
    const land = LOOK[LANDS[r]], [x, y] = heart(r), R = 50; Draw.use(land); Draw.mark(R, z)(g, x, y + 10); if (land === 'lava') { for (let i = 0; i < 5; i++) { const q = (t * .16 + i / 5) % 1; g.globalAlpha = (1 - q) * .55 * Math.min(1, q * 6); g.fillStyle = i % 2 ? '#7d6470' : '#a58c90'; g.beginPath(); g.arc(x + Math.sin(q * 4 + i * 2) * 14 * q + q * 16, y - 84 - q * 84, 8 + q * 20, 0, TAU); g.fill(); } g.globalAlpha = 1; } else { if (land === 'dune') return; Draw.lively(g, x, y + 10, R, t); }
  }

  /* ---------- fields ---------- */
  const plate = (f, z) => {
    const s = LANDS[f.r], gate = f.type === 'gate', ev = f.type !== 'k'; return keep(['plate', s, gate, ev, z].join(), () => {
      Draw.use(LOOK[s]); const b = sheet(116, 100, z, 58, 46).light(-36, 40), R = gate ? 48 : 41, r = R * .78, K = Draw.K, H = ev ? [40, 50, 88] : [K.lane[0][0], K.lane[0][1], Math.min(84, K.lane[0][2] + 8)], S = [K.floor[0], K.floor[1] * .8, Math.max(24, K.floor[2] - 24)], p = (dy, q) => { let d = ''; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, w = q * (1 + jit(i * 3 + f.r, .018)); d += (i ? 'L' : 'M') + (Math.cos(a) * w).toFixed(1) + ' ' + (dy + Math.sin(a) * w * .78).toFixed(1); } return d + 'Z'; };
      b.wash(p(9, R), S, { line: 1.8 }).wash(p(0, R), H, { line: 1.8 }); b.strokes(p(0, R * .8), hsl(ev ? [K.floor[0], Math.max(30, K.floor[1] + 10), 50] : S), 2.2, .5); if (!ev) for (let i = 0; i < 5; i++) { const a = rnd(i + f.r * 7) * TAU, q = 16 + rnd(i * 3) * 14; tuft(b, Math.cos(a) * q, Math.sin(a) * q * .7, 8, hsl(K.tuft, 0, 0, 0, .5)); } return finish(b, { halo: 1.6, amp: 1, seed: f.r + (ev ? 9 : 0) });
    });
  };
  // a creature as the painter's library knows it; a stronger one wears a ribbon, a bell, then grows
  const TRAIT = { whistlet: 'burrow', boulderback: 'shell', skydaw: 'fly', mossling: 'heal', cragbuck: 'charge', spitnewt: 'spit', firncat: 'chill', tatzel: 'sweep', zaghare: 'zigzag', bogtoad: 'venom', thornhog: 'thorns', pincer: 'fling', bellcow: 'rally', weaver: 'brood', giraffe: 'reach', cavebat: 'drain', kangaroo: 'leap' };
  const made = new Map(); function model(r, j, stage = 1) { const k = r * 100 + j * 10 + stage; if (!made.has(k)) { const c = Logic.BEASTS[r][j]; made.set(k, { id: k * 1.7, sp: c.sp, traits: [TRAIT[c.sp]], hue: c.h, rare: stage - 1, evo: stage >= 4 ? 'body' : null, look: { h: c.sp, p: c.p || 'plain', m: c.m || [40, 40, 88], w: 1, z: 1 } }); } return made.get(k); }
  const BOSS = { id: 3, sp: 'zaghare', traits: ['fling', 'fly'], hue: [270, 34, 44], rare: 4, evo: 'both', look: { h: 'zaghare', p: 'runes', m: [46, 90, 66], w: 1, z: 1 } }, BANDIT = { id: 5, sp: 'whistlet', traits: ['burrow', 'leap'], hue: [32, 18, 44], rare: 0, evo: null, look: { h: 'whistlet', p: 'hood', m: [250, 14, 18], w: 1, z: 1 } };
  const PIC = { gate: r => gateOf(r), tavern: () => PROPS.tavern, camp: () => PROPS.camp, cave: () => PROPS.cave, portal: () => PROPS.portal, hut: () => PROPS.hut, shrine: () => PROPS.shrine };
  const house = (f, r, z) => prop('h-' + f.type + (f.type === 'gate' ? f.r : ''), r, z, 116, 100, 56, 64, PIC[f.type](f.r));

  /* ---------- dice and small things ---------- */
  const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  const dieArt = (n, sword) => b => { b.wash('M-17 -21 Q0 -23 17 -21 Q21 -20 21 -16 Q23 0 21 16 Q20 21 16 21 Q0 23 -16 21 Q-21 20 -21 16 Q-23 0 -21 -16 Q-21 -20 -17 -21 Z', sword ? [44, 84, 70] : [40, 44, 93], { line: 2 }).shade('M-24 12 Q0 22 24 8 V26 H-24 Z', .24).lift('M-15 -17 Q-4 -19 6 -18 Q-6 -14 -14 -8 Z', .8); for (const [x, y] of PIPS[n]) b.dot(x * 11, y * 11, n === 1 ? 6 : 4.6, n === 1 ? [354, 66, 50] : [330, 16, 24], { line: 0, rim: 0 }); };
  const die = (g, n, x, y, s, a = 0, z = 2) => { const P = prop('die' + n, 30, z, 56, 56, 28, 28, dieArt(n), 1.4); g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 46, s / 46); P(g, 0, 0); g.restore(); };
  const POT = [[352, 74, 54], [128, 52, 46], [214, 70, 58]], bottle = i => b => b.wash('M-5 -22 H5 V-12 Q18 -6 17 8 Q15 22 0 22 Q-15 22 -17 8 Q-18 -6 -5 -12 Z', [200, 30, 90]).glaze('M-20 0 Q-8 -4 0 0 T20 0 V26 H-20 Z', hsl(POT[i]), .9).lift('M-11 -2 Q-13 8 -8 14 L-5 12 Q-9 6 -7 -3 Z', .7).wash('M-5 -28 H5 V-20 H-5 Z', [28, 46, 48], { line: 1.2 }).dot(4, 10, 2, hsl(POT[i], 24), { line: 0 }).dot(-1, 5, 1.400, hsl(POT[i], 24), { line: 0 });
  const coin = b => b.dot(0, 0, 18, [44, 90, 60], { line: 2 }).dot(0, 0, 12.500, [44, 88, 68], { line: 1.2 }).shade('M-20 6 Q0 16 20 2 V22 H-20 Z', .2).lift('M-9 -9 Q-2 -14 5 -12 Q-4 -8 -8 -2 Z', .8), sword = b => b.tf(0, 0, .78, 1, 1, () => b.wash('M-4 10 V-22 L0 -30 L4 -22 V10 Z', [208, 22, 80], { line: 1.6 }).ln('M0 -22 V8', 1, .5).wash('M-12 8 H12 V13 H-12 Z', [44, 80, 56], { line: 1.4 }).wash('M-3 13 H3 V24 H-3 Z', [24, 46, 36], { line: 1.3 }).dot(0, 26, 3.600, [44, 80, 56], { line: 1.2 })), herz = b => b.wash('M0 18 C-30 -2 -18 -24 0 -9 C18 -24 30 -2 0 18 Z', [352, 70, 56], { line: 1.8 }).lift('M-12 -9 q3 -5 7 -4 q-5 3 -6 8 Z', .8), paw = b => b.wash('M-12 14 Q-14 4 -5 1 Q0 -2 5 1 Q14 4 12 14 Q6 19 0 15 Q-6 19 -12 14 Z', [28, 46, 44], { line: 1.6 }).dot(-14, -2, 4.600, [28, 46, 44], { line: 1.3, ry: 5.600 }).dot(-5, -11, 4.600, [28, 46, 44], { line: 1.3, ry: 6 }).dot(6, -11, 4.600, [28, 46, 44], { line: 1.3, ry: 6 }).dot(15, -2, 4.600, [28, 46, 44], { line: 1.3, ry: 5.600 });
  const shield = b => b.wash('M0 -30 Q14 -22 27 -24 Q30 10 0 31 Q-30 10 -27 -24 Q-14 -22 0 -30 Z', [26, 46, 44], { line: 2.2 }).shade('M4 -34 L30 -26 Q34 12 2 34 Z', .26).strokes('M-13 -24 Q-14 4 -8 20 M13 -24 Q14 4 8 20', hsl([26, 46, 28]), 1.4, .6).wash('M0 -21 Q9 -16 18 -17 Q20 7 0 21 Q-20 7 -18 -17 Q-9 -16 0 -21 Z', [212, 52, 56], { line: 1.4 }).wash('M0 -11 L3.4 -3.6 L11 -3 L5 2 L7 9.500 L0 5.500 L-7 9.500 L-5 2 L-11 -3 L-3.400 -3.600 Z', [46, 90, 66], { line: 1.2 });
  const blow = b => b.tf(2, 2, .72, 1.12, 1.12, () => sword0(b))  .ln('M-24 -8 Q-20 -22 -7 -27 M-17 -4 Q-14 -13 -5 -18', 2.4, .9), counter = b => { b.wash('M-27 6 Q-26 -24 4 -25 L3 -32 L24 -17 L5 -4 L4 -12 Q-11 -12 -13 7 Z', [36, 88, 60], { line: 2 }).shade('M-28 2 Q-16 -14 4 -13 L4 -4 L24 -17 Q10 4 -14 8 Z', .2).wash('M27 -4 Q26 25 -3 26 L-3 32 L-23 19 L-5 5 L-4 13 Q11 13 13 -5 Z', [20, 84, 56], { line: 2 }).shade('M28 0 Q24 28 -4 27 L-22 19 Q8 24 22 -2 Z', .2); };
  const sword0 = b => b.wash('M-4 10 V-22 L0 -30 L4 -22 V10 Z', [208, 22, 80], { line: 1.6 }).ln('M0 -22 V8', 1, .5).wash('M-12 8 H12 V13 H-12 Z', [44, 80, 56], { line: 1.4 }).wash('M-3 13 H3 V24 H-3 Z', [24, 46, 36], { line: 1.3 }).dot(0, 26, 3.600, [44, 80, 56], { line: 1.2 });
  // the three announcements: horns that charge, a closed shell, a burst of magic
  const charge = b => b.tf(0, 0, 0, -1, 1, () => b.wash('M30 0 L8 -19 L10 -8 H-8 Q-20 -8 -20 0 Q-20 8 -8 8 H10 L8 19 Z', [26, 86, 56], { line: 2.2 }).shade('M-22 2 H30 L8 21 V8 H-22 Z', .22).ln('M-31 -13 H-15 M-33 0 H-25 M-31 13 H-15', 3, .95)), guard = b => b.wash('M-28 16 Q-30 -24 0 -25 Q30 -24 28 16 Q0 24 -28 16 Z', [208, 42, 54], { line: 2.2 }).shade('M6 -28 Q32 -20 30 19 Q14 24 4 22 Q22 -4 6 -28 Z', .28).ln('M-9 -23 L-13 -5 L-25 0 M-13 -5 L0 6 L13 -5 M9 -23 L13 -5 L25 0 M0 6 V20', 1.8, .85).lift('M-20 -8 Q-16 -18 -8 -20 L-12 -8 Z', .5), special = b => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? 13 : i % 4 ? 24 : 32; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); } b.wash(d + 'Z', [282, 58, 58], { line: 2.2 }).dot(0, 0, 9, [48, 94, 72], { line: 1.4 }); };
  const ICON = { shield, blow, counter, charge, guard, special, coin, sword, heart: herz, paw, bottle0: bottle(0), bottle1: bottle(1), bottle2: bottle(2) }; for (let i = 1; i < 7; i++) { ICON['die' + i] = dieArt(i); ICON['left' + i] = dieArt(i, true); }

  // pictures for the page itself
  const urls = new Map();
  function url(key, w, h, f) { if (urls.has(key)) return urls.get(key); const c = Paint.canvas(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2); f(g); const u = c.toDataURL(); urls.set(key, u); return u; }
  const icon = k => { const r = k === 'coin' ? 42 : k === 'paw' || k === 'heart' ? 38 : ['shield', 'counter', 'charge', 'guard', 'special'].includes(k) ? 26 : 31; return url('i' + k, 56, 60, g => prop('ic-' + k, r, 2, 68, 68, 34, 34, ICON[k], 1.4)(g, 28, 30)); };
  const pic = f => f.type === 'k' ? url(['b', f.r, f.j, f.stage].join(), 104, 96, g => Draw.portrait2(g, model(f.r, f.j, f.stage), 104, 96)) : url('h' + f.type + f.r, 104, 96, g => house(f, 38, 2.5)(g, 52, 62));
  const bust = (k, team) => url('c' + k + team, 80, 80, g => { Draw.bust(g, k, 80); if (team >= 0) { g.beginPath(); g.arc(40, 40, 36.500, 0, TAU); g.strokeStyle = TEAM[team]; g.lineWidth = 6; g.stroke(); } }), figure = k => url('f' + k, 104, 108, g => Draw.captain(g, k, 53, 104, 88, 2.500)), beastUrl = c => url('x' + c.id, 128, 118, g => Draw.portrait2(g, c, 128, 118));

  /* ---------- the backdrop of a fight ---------- */
  const clamp1 = v => Math.max(1, Math.min(2, v));
  function arena(g, W, H, land, ground, d = 2) {   // d = pixels per unit of the screen; it must not follow the zoom, or the backdrop would be painted anew in every frame
    Draw.use(land); const z = Draw.zfit(W, H, clamp1(d * 1.1)), p = keep(['arena', land, W, H, ground | 0, z].join(), () => {
      const b = sheet(W + 12, H + 12, z, 6, 6), K = Draw.K, y = ground - Math.min(H * .1, 74), S = Math.min(H * .62, Math.max(W * .9, 330)); Draw.vista(b, W, y, S); const n = Math.max(6, Math.round(W / 64)); for (let i = 0; i <= n; i++) if (rnd(i * 7 + 1) < K.trees) pineOn(b, W * (i + jit(i, .3)) / n, y + 5 + rnd(i) * 7, S * (.22 + rnd(i * 5) * .12), near2(K.pine, i), i);
      b.light(y, H).wash(`M-9 ${H + 9} V${y + 4} Q${W * .4} ${y - 5} ${W + 9} ${y + 6} V${H + 9} Z`, K.lane[0], { line: 1.4 }).wash(`M${W * .5 - Math.min(W * .47, 330)} ${ground + 6} Q${W * .5} ${ground - 34} ${W * .5 + Math.min(W * .47, 330)} ${ground + 6} Q${W * .5} ${ground + 52} ${W * .5 - Math.min(W * .47, 330)} ${ground + 6} Z`, hsl(K.lane[1], 6), { line: 0, rim: .3 });
      for (let i = 0; i < W * (H - y) / 2600; i++) { const a = rnd(i * 3.3) * W, c = y + 14 + rnd(i * 5.1) * (H - y - 8); if (Math.abs(c - ground) < 26 && a > W * .1 && a < W * .9) continue; if (i % 3) tuft(b, a, c, 10, hsl(K.tuft, 0, 0, 0, .7)); else deco(b, a, c, 7, i, i % 2); } return finish(b, { amp: 1.6, seed: 6 });
    }); g.drawImage(p, -6, -6, W + 12, H + 12);
  }
  // Boss lair: the night palette with violet ground
  LAND.lair = { ...LAND.night, sky: [['#2a1d4a', 0], ['#5a3f86', .5], ['#b57aa8', 1]], far: [276, 26, 40], near: [280, 28, 28], hill: [278, 22, 30], pine: [276, 18, 20], trees: .5, floor: [278, 20, 44], lane: [[280, 20, 48], [282, 24, 56]], tuft: [290, 50, 66] };
  return { SIZE, MID, POS, TEAM, INK, PAPER, heart, world, sea, TILE, landmark, plate, model, BOSS, BANDIT, house, die, icon, pic, bust, figure, beastUrl, arena, prop: (k, r, z) => prop('ic-' + k, r, z, 68, 68, 34, 34, ICON[k], 1.4) };
})();
