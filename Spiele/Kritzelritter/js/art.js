'use strict';
/* Kritzelritter: the paper parts. Everything is painted once with the watercolour engine and then only moved.
   Each picture knows its origin (ox, oy) and its scale z. Figures look to the right; the rival is mirrored. */
const Art = (() => {
  const { sheet, finish, canvas, rng } = Paint, TAU = Math.PI * 2;
  const SKIN = [24, 62, 82], WOOD = [30, 46, 46], BOOT = [22, 38, 28], IRON = [214, 9, 56], STEEL = [208, 24, 76], GOLD = [44, 80, 58], LEATHER = [26, 46, 38], RED = [354, 60, 50];
  const chain = () => { const c = [216, 9, 60]; c.coat = g => { g.strokeStyle = 'rgba(52,50,72,.55)'; g.lineWidth = .8; for (let y = -34, r = 0; y < 44; y += 2.900, r++) for (let x = -34 + (r % 2) * 2; x < 36; x += 4) { g.beginPath(); g.arc(x, y, 2, .15 * Math.PI, .85 * Math.PI); g.stroke(); } }; return c; };
  const rust = () => { const c = [24, 34, 50]; c.coat = g => { const r = rng(4); g.fillStyle = 'rgba(176,84,36,.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(-20 + r() * 40, -44 + r() * 70, .6 + r() * 1.800, 0, TAU); g.fill(); } }; return c; };
  const METAL = [null, LEATHER, null, IRON, STEEL, GOLD];

  // armour made from wild creatures, filled in by beasts.js
  const WEAR = {}, wear = (b, L, what, t) => WEAR[t] && WEAR[t][what](b, L);

  const EMBLEM = {
    stern: (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); } return d + 'Z'; },
    herz: (x, y, r) => `M${x} ${y + r} C${x - r * 1.700} ${y - r * .1} ${x - r * .8} ${y - r * 1.300} ${x} ${y - r * .35} C${x + r * .8} ${y - r * 1.300} ${x + r * 1.700} ${y - r * .1} ${x} ${y + r} Z`,
    blitz: (x, y, r) => `M${x + r * .3} ${y - r} L${x - r * .7} ${y + r * .15} H${x - r * .05} L${x - r * .3} ${y + r} L${x + r * .7} ${y - r * .2} H${x + r * .05} Z`,
    krone: (x, y, r) => `M${x - r} ${y + r * .7} L${x - r} ${y - r * .6} L${x - r * .45} ${y} L${x} ${y - r * .9} L${x + r * .45} ${y} L${x + r} ${y - r * .6} L${x + r} ${y + r * .7} Z`,
  };
  const emblem = (b, L, x, y, r, H = GOLD) => b.wash(EMBLEM[L.emblem || 'stern'](x, y, r), H, { line: .9 });
  const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
  function shine(b, x, y, r) { b.l.save(); b.l.globalCompositeOperation = 'destination-out'; b.l.beginPath(); b.l.arc(x, y, r, 0, TAU); b.l.fill(); b.l.restore(); b.g.fillStyle = '#fffdf6'; b.g.beginPath(); b.g.arc(x, y, r * 1.100, 0, TAU); b.g.fill(); }

  // ---- head: origin in its middle, 17 units in radius
  function head(b, L, helm, ex) {
    const H = L.hair, S = L.style, wide = ex === 'au' ? .8 : 0;
    if (S === 'long') b.wash('M-15 -8 Q-24 8 -19 22 Q-9 25 -5 13 Z', H).wash('M13 -6 Q21 6 17 20 Q10 22 8 12 Z', H).ln('M-17 6 q1 8 0 13 M-13 8 q1 7 0 11', 1, .5);
    if (S === 'braid') b.wash('M-13 2 Q-23 8 -20 26 Q-15 30 -12 25 Q-12 14 -8 9 Z', H).ln('M-20 12 q4 2 7 -1 M-20 18 q4 2 7 -1', 1.100, .7).wash('M-20 24 h7.500 v3.500 h-7.500 Z', RED, { line: .9 });
    b.wash('M-16.500 0 Q-17.500 -17 0 -18 Q17.500 -17 16.500 0 Q15.500 15.500 0 16.500 Q-15.500 15.500 -16.500 0 Z', S === 'x' ? SKIN : (L.skin || SKIN)).shade('M-7 -20 Q-20 -8 -17 7 Q-12 17 0 18 Q-14 4 -7 -20 Z', .16);
    if (helm < 2) b.wash('M-15 -1 Q-20 -3 -18.500 3 Q-17 7 -13.500 5 Z', L.skin || SKIN, { line: 1.100 });
    for (const x of [-7, 12.500]) b.glaze(oval(x, 6, 3.600, 2.500), 'rgba(236,104,96,.5)');
    // the face looks a little to the side
    const ey = -1.500, eyes = [-3.500, 8.500];
    if (ex === 'ko') for (const x of eyes) b.ln(`M${x - 2.600} ${ey - 2.600} l5.200 5.200 M${x + 2.600} ${ey - 2.600} l-5.200 5.200`, 1.900, 1);
    else if (ex === 'au') b.ln(`M${eyes[0] - 2.600} ${ey - 3} l5 3 l-5 3 M${eyes[1] + 2.600} ${ey - 3} l-5 3 l5 3`, 1.900, 1);
    else for (const x of eyes) { b.ink(oval(x, ey, 2.200, 3.200)); shine(b, x + .9, ey - 1.300, 1); }
    const w = L.brow || 0; b.ln(`M${eyes[0] - 3.500} ${ey - 5.500 - w * .5} l6.200 ${w * 1.200 - .8} M${eyes[1] + 3.500} ${ey - 5.500 - w * .5} l-6.200 ${w * 1.200 - .8}`, 1.300 + w * .35, .9);
    b.ln('M4 3 q2.600 .4 1.200 3', 1.200, .75);
    const B = L.beard; if (B === 'full' || B === 'long') { const d = B === 'long' ? 'M-15 2 Q-17 16 -8 24 Q0 36 7 24 Q17 15 15.500 2 Q12 7 6 6.500 Q2 6 -3 7 Q-10 8 -15 2 Z' : 'M-15.500 2 Q-16 14 -8 18 Q1 23 9 18 Q16 13 15.500 2 Q12 7 6 6.500 Q2 6 -3 7 Q-10 8 -15.500 2 Z'; b.wash(d, H).ln(B === 'long' ? 'M-7 14 q1 6 5 11 M2 15 q0 6 0 12 M9 13 q0 5 -3 10' : 'M-8 13 q1 2 3 3 M2 15 v3 M9 13 q-1 2 -2 3', 1, .45); }
    if (B === 'stache') b.wash('M4 6 Q-2 3.500 -7 8 Q-11 11 -13.500 7.500 Q-13 15 -5 13.500 Q1 12.500 4 9.500 Q7 12.500 11 12.500 Q17 12.500 17 6.500 Q14.500 10 12 7.500 Q8 3.500 4 6 Z', H, { line: 1.200 });
    else if (ex === 'ok') { b.ln(w > 1 ? 'M0 11 q4 -2.400 8 -.6' : 'M-1 9.500 q4.500 4 9 .4', 1.500, .95); if (L.tooth) b.wash('M3 10.500 h2.600 v3 h-2.600 Z', [48, 30, 92], { line: .9 }); }
    if (ex !== 'ok') { const my = B ? 11.500 : 11; b.wash(oval(4, my, 3.600 + wide, 2.600 + wide), [350, 46, 34], { line: 1.200 }); if (ex === 'ko') b.wash('M3 12 q4 7 7 3 q0 -3 -3 -3.500 Z', [354, 62, 70], { line: 1 }); }
    // hair at the front
    if (helm < 0) {
      if (S === 'wild') b.wash('M-17 3 Q-23 2 -22 -4 Q-26 -9 -20 -13 Q-22 -21 -13 -20 Q-10 -28 -3 -23 Q4 -29 9 -22 Q17 -23 17 -15 Q23 -11 18 -5 Q12 -13 7 -8 Q3 -15 -3 -9 Q-9 -14 -13 -5 Q-14 0 -17 3 Z', H).ln('M-12 -16 q3 -3 6 -3 M2 -19 q4 -1 7 1 M-18 -8 q1 -3 3 -4', 1, .5);
      else b.wash('M-17 0 Q-20 -20 0 -21 Q19 -20 17 -2 Q13 -10 5 -13 Q-4 -6 -17 0 Z', H).ln('M-10 -14 q5 -3 9 -3', 1, .5);
    } else if (helm < 2 || helm === 3) { if (S === 'short' || S === 'wild' || S === 'braid' || S === 'long') b.wash('M-16.500 2 Q-19 -8 -14 -11 L-9 -10 Q-13 -5 -12.500 2 Z', H, { line: 1.100 }); if (helm < 2 && S !== 'x' && !B) b.wash('M-6 -11 Q4 -4 16 -7 L15 -13 H-6 Z', H, { line: 1.100 }); }
    const C = L.coat;
    if (helm === 0) b.wash('M-17.500 -7 Q-20 -23 -3 -24 Q-22 -34 -26 -19 Q-29 -14 -24 -13 Q-22 -17 -18 -16 Q-15 -27 2 -24 Q18 -23 17.500 -8 Q0 -15 -17.500 -7 Z', C).shade('M-9 -25 Q-19 -16 -18 -6 L-10 -10 Q-13 -18 -9 -25 Z', .28).wash('M-18 -6 Q0 -14.500 18 -7 L17.500 -11.500 Q0 -19 -18 -10.500 Z', [C[0], C[1] - 8, C[2] + 18], { line: 1.100 }).dot(-25, -13, 3, GOLD, { line: 1 });
    if (helm === 1) b.wash('M-17 -21 L-35 -24 L-35 -20 L-17 -15.500 Z', [214, 8, 34], { line: 1.200 }).wash('M-18 -5.500 L-16 -28 Q0 -31.500 16 -28 L18 -5.500 Q0 -10.500 -18 -5.500 Z', [214, 9, 46]).shade('M-9 -31 L-16 -28 L-18 -5 L-9 -8 Z', .3).lift('M6 -28 l4 .4 l1.200 18 l-4 -.4 Z', .28).ln('M-17 -11 Q0 -16 17.500 -11', 1.100, .6).dot(-32, -22, 1, [30, 10, 90], { line: 0 });
    if (helm === 2) b.wash('M-19 6 Q-23 -24 0 -25 Q23 -24 19 6 Q22 16 17 21 Q0 27 -17 21 Q-22 16 -19 6 Z M-12.500 0 Q-12 13 2 14 Q15 13 15 0 Q15 -11.500 2 -12 Q-12 -11.500 -12.500 0 Z', chain(), { line: 0 });
    if (helm === 3) b.wash('M-15 -13 Q-16 -30 0 -30 Q16 -30 15 -13 Z', IRON).shade('M-6 -31 Q-17 -28 -15.500 -12 H-7 Q-11 -22 -6 -31 Z', .3).lift('M5 -28 q6 3 6 14 h-4 q1 -9 -2 -14 Z', .4).wash('M-25 -7 Q-23 -13 -14 -14 Q0 -17 14 -14 Q23 -13 25 -7 Q0 -14 -25 -7 Z', IRON).ln('M0 -30 V-16', 1.200, .6); if (helm === 3) for (const x of [-10, 0, 10]) b.dot(x, -13, 1, STEEL, { line: .8 });
    if (helm === 4) b.wash('M-17 8 Q-22 -26 -1 -29 Q21 -27 18 7 Q18 13 13 13 Q15 0 11 -8 Q0 -12.500 -11 -8 Q-13 4 -10 14 Q-16 15 -17 8 Z', STEEL).shade('M-8 -28 Q-22 -20 -18 8 Q-16 14 -11 14 Q-14 2 -11 -8 Q-13 -20 -8 -28 Z', .3).wash('M-13 -12 Q-8 -25 5 -26 Q21 -27 27 -15 Q19 -13 14 -9.500 Q0 -14.500 -13 -12 Z', STEEL).ln('M2 -20 l9 -.6 M3 -16.500 l12 .2', 1.700, .9).dot(-13, -9, 2.300, GOLD, { line: 1 }).wash('M-4 -27 Q-12 -42 -26 -34 Q-24 -28 -14 -26 Q-9 -25 -4 -27 Z', C, { line: 1.100 });
    if (helm === 5) b.wash('M-2 -28 Q-4 -46 -22 -45 Q-34 -40 -32 -24 Q-26 -32 -19 -30 Q-10 -31 -2 -28 Z', RED).ln('M-6 -31 Q-14 -42 -26 -37 M-12 -31 Q-18 -36 -28 -31', 1, .6).wash('M-17 8 Q-22 -26 -1 -29 Q21 -27 18 7 Q18 13 13 13 Q15 0 11 -8 Q0 -12.500 -11 -8 Q-13 4 -10 14 Q-16 15 -17 8 Z', GOLD).shade('M-8 -28 Q-22 -20 -18 8 Q-16 14 -11 14 Q-14 2 -11 -8 Q-13 -20 -8 -28 Z', .26).lift('M8 -25 q8 5 8 16 l-3 -2 q-1 -9 -5 -14 Z', .5).wash('M-17 -12 L-19 -24 L-11 -18 L-6 -29 L0 -19 L7 -29 L11 -18 L19 -23 L17 -11 Q0 -17 -17 -12 Z', [46, 88, 62]).dot(0, -16.500, 2.200, [206, 60, 52], { line: 1 }).dot(-10, -15.500, 1.500, RED, { line: .9 }).dot(10, -15.500, 1.500, RED, { line: .9 });
    wear(b, L, 'head', helm);
  }

  // ---- trunk: origin at the neck, the hip is 25 further down
  function torso(b, L, t) {
    const C = L.coat, skirt = 'M-13 17 H13 Q17 25 17 32 Q9 35 3 31 Q-6 36 -17 32 Q-17 25 -13 17 Z', body = 'M-11 -5 Q0 -8.500 11 -5 Q16.500 7 14 21 Q0 26 -14 21 Q-16.500 7 -11 -5 Z', dark = 'M-6 -8 L-12 -6 Q-17.500 7 -15 22 L-6 24 Q-10 8 -6 -8 Z';
    b.wash(skirt, t === 2 ? chain() : C).shade('M-17 18 H-7 V34 H-18 Z', .22).ln('M-6 24 v8 M6 24 v7', 1, .5);
    if (t <= 0) b.wash(body, C).shade(dark, .26).wash('M-5 -7 L0 4 L5 -7 Q0 -9 -5 -7 Z', [40, 34, 90], { line: 1 }).wash('M5 8 l6 -1 l1 6 l-6 1 Z', [C[0] + 30, 40, 66], { line: .9 }).ln('M4 9.500 l-1.500 .4 M5 12 l-1.500 .4 M12 8 l1.500 -.3 M13 11.500 l1 -.3', 1, .8);
    if (t === 1) b.wash(body, C).shade(dark, .26).wash('M-12 -5 L-4 -6.500 L-2 21 Q-9 23 -14 21 Q-16.500 7 -12 -5 Z', LEATHER).wash('M12 -5 L4 -6.500 L4 21 Q9 23 14 21 Q16.500 7 12 -5 Z', LEATHER).ln('M-3 0 L4 3 M4 0 L-3 3 M-3 6 L4 9 M4 6 L-3 9 M-3 12 L4 15 M4 12 L-3 15', 1.100, .8).ln('M-11 -1 q-3 9 -1 19 M11 -1 q3 9 1 19', .8, .4);
    if (t === 2) { b.wash(body, chain()).shade(dark, .24).wash('M-8 -7 L8 -7 L9 22 Q0 25 -9 22 Z', C, { line: 1.200 }); emblem(b, L, 0, 6, 5.500); }
    if (t === 3) b.wash(body, C).shade(dark, .26).wash('M-11 -5 Q-6 -2 0 -2 Q6 -2 11 -5 Q17 5 13 15 Q0 20 -13 15 Q-17 5 -11 -5 Z', IRON).shade('M-7 -4 L-12 -5 Q-17 5 -13 15 L-6 17 Q-10 6 -7 -4 Z', .3).lift('M5 0 q5 5 3 14 h-3 q2 -8 0 -14 Z', .4).ln('M0 -2 V17', 1, .55); if (t === 3) for (const [x, y] of [[-9, 0], [9, 0], [-10, 12], [10, 12]]) b.dot(x, y, 1.100, STEEL, { line: .8 });
    if (t === 4) { b.wash(body, STEEL).shade(dark, .3).wash('M-16 19 Q0 25 16 19 L18 27 Q0 33 -18 27 Z', STEEL).ln('M-9 22 v7 M0 23 v8 M9 22 v7', 1, .6).wash('M-9 -7 L9 -7 L8 27 L0 32 L-8 27 Z', C, { line: 1.200 }); emblem(b, L, 0, 6, 6); }
    if (t === 5) { b.wash(body, GOLD).shade(dark, .24).wash('M-16 19 Q0 25 16 19 L18 27 Q0 33 -18 27 Z', GOLD).ln('M-9 22 v7 M0 23 v8 M9 22 v7', 1, .6).lift('M6 -4 q7 8 4 20 h-3 q2 -12 -1 -20 Z', .5).ln('M-11 0 Q0 7 11 0', 1.200, .6).dot(0, 8, 5.500, C, { line: 1.200 }); emblem(b, L, 0, 8, 3.200, [48, 40, 92]); }
    wear(b, L, 'torso', t); b.wash('M-15 17 Q0 22.500 15 17 L15.500 21.500 Q0 27 -15.500 21.500 Z', t === 5 ? RED : [22, 46, 30], { line: 1.100 }).wash('M-3 18.500 h6 v5.500 h-6 Z', GOLD, { line: 1 });
  }
  // ---- limbs: origin at the upper joint, the lower one is 11 further down
  const cap = (w0, w1, l) => `M${-w0} 0 Q${-w0} ${-w0} 0 ${-w0} Q${w0} ${-w0} ${w0} 0 L${w1} ${l} Q${w1} ${l + w1} 0 ${l + w1} Q${-w1} ${l + w1} ${-w1} ${l} Z`;
  function upper(b, L, t) {
    const C = [L.coat[0], L.coat[1], L.coat[2] + 4]; b.wash(cap(5.200, 4.200, 11), t === 2 ? chain() : C).shade('M-6 -6 H-1.500 V17 H-6 Z', .22);
    if (t === 1) b.wash('M-6.500 3 Q-7.500 -7 0 -7 Q7.500 -7 6.500 3 Q0 6 -6.500 3 Z', LEATHER, { line: 1.200 }).ln('M-4 1 q4 2 8 0', .8, .5);
    if (t >= 3) { const M = METAL[t], r = t === 3 ? 0 : 1.200; b.wash(`M${-7 - r} 3 Q${-8.500 - r} ${-8 - r} 0 ${-8 - r} Q${8.500 + r} ${-8 - r} ${7 + r} 3 Q0 7 ${-7 - r} 3 Z`, M, { line: 1.200 }).lift('M1 -6 q4 1 4 7 h-2.500 q0 -5 -1.500 -7 Z', .45).ln('M-6 0 Q0 3.500 6 0', 1, .55); if (t > 3) b.wash('M-5 6 Q0 9 5 6 L4.500 10 Q0 12.500 -4.500 10 Z', M, { line: 1 }); }
    wear(b, L, 'upper', t);
  }
  function fore(b, L, t) {
    b.wash(cap(4.200, 3.500, 9), t === 2 ? chain() : L.coat).shade('M-5 -5 H-1.500 V15 H-5 Z', .22); const M = METAL[t]; if (M) b.wash(`M-4.800 0 H4.800 L${t > 3 ? 6 : 5} 8.500 H${t > 3 ? -6 : -5} Z`, M, { line: 1.100 }).ln(t === 1 ? 'M-4 3 h8 M-4 5.500 h8' : 'M-4.500 5.500 h9', .9, .55);
    wear(b, L, 'fore', t); b.dot(0, 11.500, 4.500, t >= 4 ? M : t === 1 || t === 3 ? LEATHER : SKIN, { line: 1.200 });
  }
  function thigh(b, L, t) { const C = [L.coat[0], Math.max(6, L.coat[1] - 26), L.coat[2] + 22]; b.wash(cap(5.600, 4.700, 11), t === 2 ? chain() : t === 1 ? LEATHER : C).shade('M-6 -6 H-1.500 V17 H-6 Z', .22); if (t === 0) b.ln('M-5 1 h10 M-5 5 h9.500 M-4.700 9 h9', 1.500, .28); if (t >= 3) b.wash('M-5.800 -1 H5.800 L5 8 H-5 Z', METAL[t], { line: 1.100 }).dot(0, 11, 4.700, METAL[t], { line: 1.100 }); wear(b, L, 'thigh', t); }
  function shin(b, L, t) {
    const C = [L.coat[0], Math.max(6, L.coat[1] - 26), L.coat[2] + 22], M = METAL[t]; b.wash(cap(4.700, 4.200, 6), t === 2 ? chain() : t === 1 ? LEATHER : C);
    b.wash('M-5.500 4 H5 V7.500 Q12 7.500 12 12.500 H-6 Q-6.500 8 -5.500 4 Z', t >= 4 ? M : BOOT, { line: 1.200 }).shade('M-6 4 H-2 V13 H-7 Z', .24); if (t >= 3) b.wash('M-5.400 -3 Q0 -6 5.400 -3 L5 6 H-5 Z', M, { line: 1.100 }).lift('M1 -3 h2.500 v8 h-2.500 Z', .4);
    wear(b, L, 'shin', t);
  }
  // ---- weapons: origin in the fist, the blade points up, the tip is 33 away
  const blade = (w, l, H, b) => b.wash(`M${-w} -6 L${-w * .8} ${-l + 5} L0 ${-l} L${w * .8} ${-l + 5} L${w} -6 Z`, H).shade(`M${-w} -6 L${-w * .8} ${-l + 5} L0 ${-l} V-6 Z`, .2).ln(`M0 -8 V${-l + 7}`, .9, .45);
  function weapon(b, k) {
    const grip = (g, p, w) => { b.wash('M-1.700 -6 H1.700 V7 H-1.700 Z', LEATHER, { line: 1 }).wash(`M${-w} -8 H${w} V-4.500 H${-w} Z`, g, { line: 1.100 }).dot(0, 8.500, 2.300, p, { line: 1 }); };
    if (k === 0) { b.wash('M-3 -5 L-3 -29 Q0 -36 3 -29 L3 -5 Z', [34, 52, 60]).ln('M-1 -26 q1 6 0 11 M1.200 -12 v6', .9, .5); b.wash('M-1.800 -5 H1.800 V8 H-1.800 Z', WOOD, { line: 1 }).wash('M-8 -8 L8 -7 V-4 L-8 -5 Z', WOOD, { line: 1.100 }).ln('M-3 -8 l6 4 M3 -8 l-6 4', 1, .8); }
    if (k === 1) { blade(2.900, 34, rust(), b); grip(WOOD, IRON, 7); }
    if (k === 2) { blade(3, 36, STEEL, b); grip(IRON, IRON, 8); }
    if (k === 3) { blade(4.600, 35, STEEL, b); grip(GOLD, GOLD, 9); }
    if (k === 4) { b.wash('M-3.500 -6 Q-6 -11 -3 -15 Q-.500 -19 -3.500 -23 Q-5 -28 0 -37 Q5 -29 3 -24 Q0 -20 3.500 -15 Q6 -11 3.500 -6 Z', [18, 70, 66]).ln('M0 -9 q-2 -5 0 -9 q2 -5 0 -11', 1, .5); grip([354, 50, 38], GOLD, 9); }
    if (k === 5) { blade(4.800, 38, [50, 54, 82], b); b.wash('M-10 -10 Q-5 -5 0 -7 Q5 -5 10 -10 L10 -5 Q0 0 -10 -5 Z', GOLD).wash('M-1.700 -5 H1.700 V7 H-1.700 Z', RED, { line: 1 }).dot(0, 9, 3, [206, 64, 54], { line: 1.100 }).dot(0, -6, 1.800, RED, { line: .9 }); }
    // the player's other weapons come in the same six materials as his swords
    const q = /^(speer|axt|stern)(\d)$/.exec(k); if (q) {
      const t = +q[2], M = [[34, 52, 60], rust(), STEEL, STEEL, [18, 72, 60], [48, 74, 66]][t], shaft = t > 4 ? RED : t === 3 ? [354, 40, 34] : WOOD, G = t > 2 ? GOLD : IRON;
      if (q[1] === 'speer') { b.wash('M-1.700 16 V-34 H1.700 V16 Z', shaft, { line: 1.100 }).wash(t === 0 ? 'M-2.200 -33 L0 -48 L2.200 -33 Z' : t === 4 ? 'M-4 -33 Q-6 -38 -2.500 -41 Q-3 -45 0 -51 Q4 -45 2.500 -41 Q6 -38 4 -33 Z' : `M${-3 - t * .5} -36 Q${-4 - t * .4} -40 0 -50 Q${4 + t * .4} -40 ${3 + t * .5} -36 L1.500 -32 H-1.500 Z`, M).wash('M-3 -33 H3 V-30 H-3 Z', G, { line: 1 }); if (t === 3 || t === 5) b.wash('M-3 -34 L-9 -39 L-7 -31 Z M3 -34 L9 -39 L7 -31 Z', M, { line: 1 }); if (t > 3) b.wash('M-2 -29 L-10 -24 L-7 -19 L-11 -14 L-2 -20 Z', RED, { line: 1 }); }
      if (q[1] === 'axt') { b.wash('M-1.900 12 V-33 H1.900 V12 Z', shaft, { line: 1.100 }).wash('M1.500 -31 Q9 -37 15 -37 Q20 -25 14 -13 Q8 -16 1.500 -19 Z', M).shade('M1.500 -31 H7 V-18 H1.500 Z', .22); if (t > 2) b.wash('M-1.500 -31 Q-9 -37 -14 -36 Q-18 -25 -13 -14 Q-8 -16 -1.500 -19 Z', M).shade('M-1.500 -31 H-7 V-18 H-1.500 Z', .22); else b.wash('M-1.500 -29 L-8 -31 V-20 L-1.500 -21 Z', M, { line: 1.200 }); b.wash('M-3 -34 H3 V-37 Q0 -40 -3 -37 Z', G, { line: 1 }); if (t > 3) b.dot(0, -25, 2.400, t > 4 ? [206, 64, 54] : RED, { line: .9 }); }
      if (q[1] === 'stern') { b.wash('M-2 11 V-14 H2 V11 Z', shaft, { line: 1.100 }).wash('M-3.200 -13 H3.200 V-9.500 H-3.200 Z', G, { line: 1 }); for (const y of [-16, -19.500]) b.ln(oval(0, y, 1.700, 2.200), 1.200, .95); const R = 6.200 + t * .35, sp = 8 + (t > 2 ? 2 : 0); let d = ''; for (let i = 0; i < sp; i++) { const a = i / sp * TAU, e = R + (t ? 5 : 2.600); d += `M${(Math.cos(a - .24) * R).toFixed(1)} ${(-28 + Math.sin(a - .24) * R).toFixed(1)} L${(Math.cos(a) * e).toFixed(1)} ${(-28 + Math.sin(a) * e).toFixed(1)} L${(Math.cos(a + .24) * R).toFixed(1)} ${(-28 + Math.sin(a + .24) * R).toFixed(1)} Z `; } b.wash(d, t ? M : [96, 40, 44], { line: 1.100 }).dot(0, -28, R, t ? M : [22, 52, 34]).lift(oval(-2, -30.500, 2.200, 1.700), .6); if (t > 3) b.dot(0, -28, 2.300, t > 4 ? RED : [44, 92, 66], { line: .9 }); }
    }
    if (k === 'lanze') { b.wash('M-2.300 12 L-1.200 -52 H1.200 L2.300 12 Z', [44, 30, 92], { line: 1.100 }); for (let i = 0; i < 5; i++) b.strokes(`M-3 ${6 - i * 11} L3 ${1 - i * 11}`, 'hsl(354 60% 50%)', 3.600, 1); b.wash('M-7 1 Q0 -9 7 1 Q0 4 -7 1 Z', STEEL).wash('M-1.800 -52 L0 -60 L1.800 -52 Z', STEEL, { line: 1 }); }
    if (k === 'hammer') b.wash('M-2 9 V-24 H2 V9 Z', WOOD, { line: 1.100 }).wash('M-11 -34 H9 L12 -31 V-24 L9 -21 H-11 Z', STEEL).shade('M-11 -34 H-4 V-21 H-11 Z', .25).lift('M2 -32 h5 v3 h-5 Z', .5);
    if (k === 'pfanne') b.wash('M-1.800 9 V-14 H1.800 V9 Z', [214, 8, 30], { line: 1.100 }).dot(0, -25, 11, [214, 8, 36]).dot(0, -25, 8, [214, 8, 48], { line: 1 }).wash('M-4 -26 q-1 -5 4 -4 q6 0 4 5 q-3 4 -7 2 Z', [46, 20, 96], { line: .9 }).dot(0, -26, 2, [42, 90, 60], { line: 0 });
    if (k === 'gabel') b.wash('M-1.600 14 V-20 H1.600 V14 Z', WOOD, { line: 1.100 }).ln('M-7 -34 V-25 Q-7 -20 0 -20 Q7 -20 7 -25 V-34 M0 -20 V-36', 3, .95);
    if (k === 'axt') b.wash('M-1.900 12 V-33 H1.900 V12 Z', WOOD, { line: 1.100 }).wash('M1.500 -31 Q9 -36 15 -36 Q19 -25 14 -14 Q8 -17 1.500 -19 Z', STEEL).shade('M1.500 -31 H7 V-18 H1.500 Z', .25).wash('M-1.500 -29 L-9 -32 V-19 L-1.500 -21 Z', STEEL, { line: 1.200 });
    if (k === 'keule') b.wash('M-2 9 L-3 -8 Q-8 -20 -6 -31 Q0 -38 6 -31 Q8 -20 3 -8 L2 9 Z', WOOD).shade('M-3 9 L-3 -8 Q-8 -20 -6 -31 L-1 -34 V9 Z', .22).ink('M-6 -28 l-5 -2 l4 -2 Z M6 -28 l5 -2 l-4 -2 Z M-6.500 -20 l-5 1 l5 2.500 Z M6.500 -20 l5 1 l-5 2.500 Z M-1.500 -34 l1.500 -5 l1.500 5 Z', .9);
  }
  // ---- shields: origin in the middle, 14 units in radius
  function shield(b, L, t) {
    const heater = 'M-13 -14 Q0 -18 13 -14 Q15 2 0 18 Q-15 2 -13 -14 Z', C = L.coat;
    if (t === 0) b.dot(0, 0, 14, [208, 14, 62]).dot(0, 0, 10, [208, 14, 70], { line: .9 }).shade(oval(-6, 3, 9, 11), .16).dot(0, 0, 3.200, [214, 8, 28], { line: 1.100 }).lift('M4 -11 q6 2 7 8 l-2.500 .5 q-1 -5 -5 -6.500 Z', .6);
    if (t === 1) b.dot(0, 0, 14.500, WOOD).ln('M-5 -14 V14 M5 -14 V14', 1.200, .7).ln('M-10 -4 q1 4 0 8 M0 -8 q1 5 0 9 M9 -5 q1 4 0 8', .9, .4).wash('M-14 -2.500 H14 V2.500 H-14 Z', [28, 40, 34], { line: 1.100 }).dot(-10, 0, 1.100, IRON, { line: .8 }).dot(10, 0, 1.100, IRON, { line: .8 });
    if (t === 2) { b.dot(0, 0, 15, IRON).dot(0, 0, 11.500, C, { line: 1.100 }).wash('M0 0 L0 -11.500 A11.500 11.500 0 0 1 11.500 0 Z M0 0 L0 11.500 A11.500 11.500 0 0 1 -11.500 0 Z', [44, 34, 90], { line: 1 }).dot(0, 0, 4, IRON, { line: 1.200 }); }
    if (t >= 3) { const M = [0, 0, 0, [28, 44, 36], STEEL, GOLD][t]; b.wash(heater, M).wash('M-10 -11.500 Q0 -14.500 10 -11.500 Q11.500 2 0 14 Q-11.500 2 -10 -11.500 Z', C, { line: 1.100 }).shade('M-11 -13 H-3 V12 Q-12 2 -11 -13 Z', .24); emblem(b, L, 0, -1, t === 5 ? 6.500 : 6, t === 5 ? [48, 60, 86] : GOLD); }
  }
  // ---- the dragon: head, neck, trunk, wing, legs, claw and tail are separate pieces of paper
  const HORN = [44, 28, 86];
  function dHead(b, L, ex) {
    const C = L.coat, B = L.hair, open = ex !== 'ok';
    b.wash('M-7 -8 Q-15 -13 -24 -23 Q-13 -21 -3 -13 Z', HORN, { line: 1.200 }).wash('M0 -11 Q-6 -18 -11 -29 Q-1 -23 5 -13 Z', HORN, { line: 1.200 }).wash('M-9 -2 L-21 -5 L-14 2 L-22 7 L-10 8 Z', C, { line: 1.200 });
    if (open) b.wash('M-2 6 Q8 12 21 13 Q23 17 18 18.500 Q4 19 -5 12 Z', C).wash('M0 6 Q12 9 22 8 L20 13 Q8 13 0 9 Z', [350, 46, 34], { line: 1 }).wash('M7 9 l1.500 4 l2 -3.500 Z M13 9.500 l1.500 3.600 l2 -3.400 Z', [48, 20, 96], { line: .8 });
    b.wash('M-11 8 Q-15 -6 -5 -12 Q5 -16 11 -8 Q17 -7 24 -4 Q29 0 26 6 Q20 10 8 9 Q-2 14 -11 8 Z', C).shade('M-11 8 Q-15 -6 -5 -12 Q-10 0 -2 12 Q-8 13 -11 8 Z', .26).ln('M3 7.500 Q14 8.500 25 5', 1.200, .7); if (!open) b.wash('M12 8 l1.500 3.600 l2 -3.700 Z M19 7.500 l1.300 3 l2 -3.400 Z', [48, 20, 96], { line: .8 });
    b.ink(oval(22.500, -.500, 1.300, 1), .9).wash('M6 -14 L9 -18 L11 -11 Z', B, { line: 1 }); const x = 3, y = -4.500;
    if (ex === 'ko') b.ln(`M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6`, 2, 1); else if (ex === 'au') b.ln(`M${x - 3} ${y - 3} l5.500 3 l-5.500 3`, 2, 1); else { b.dot(x, y, 4, [48, 90, 72], { line: 1.200 }); b.ink(oval(x + 1, y, 1.200, 3)); b.ln(`M${x - 5.500} ${y - 5.500} L${x + 4.500} ${y - 3.200}`, 2.200, 1); } b.glaze(oval(-4, 4, 3.600, 2.400), 'rgba(255,190,110,.5)');
  }
  function dBody(b, L) { const C = L.coat, B = L.hair; b.wash('M-9 -9 Q4 -15 14 -7 Q21 8 17 25 Q12 38 -2 38 Q-17 36 -18 20 Q-19 2 -9 -9 Z', C).shade('M-9 -9 Q-19 2 -18 20 Q-17 36 -2 38 Q-12 22 -9 -9 Z', .26).wash('M8 -9 Q20 4 16.500 25 Q12 35 4 34 Q9 14 3 -9 Z', [B[0], B[1] - 14, B[2] + 18], { line: 1 }).ln('M5 -1 Q12 0 17 -2 M7 7 Q13 8.500 18.500 7 M7.500 15 Q13 17 18.500 16 M7 23 Q12 25.500 17 25', 1.100, .55); for (const [x, y] of [[-8, 4], [-3, 14], [-10, 20], [-2, 27]]) b.ln(`M${x} ${y} q2.600 2.600 5 0`, 1.200, .45); }
  const dSeg = (b, L, back) => { b.dot(0, 0, 8, L.coat).shade(oval(-3.500, 1, 5, 8), .2).wash('M3 -7 Q9 0 3 7 Q6 0 3 -7 Z', [L.hair[0], L.hair[1] - 14, L.hair[2] + 18], { line: .9 }); if (back) b.wash('M-6 -5 L-12.500 -1 L-7 4 Z', L.hair, { line: 1 }); };
  // wing along +y, 46 long, the skin hangs to the back
  function dWing(b, L) { const C = L.coat, M = [L.hair[0] - 14, L.hair[1] - 6, L.hair[2] - 2]; b.wash('M-2 0 Q4 22 0 46 Q-8 42 -13 47 Q-15 36 -24 36 Q-22 26 -31 21 Q-25 14 -28 4 Q-14 8 -2 0 Z', M).shade('M-2 0 Q-14 8 -28 4 L-31 21 Q-16 16 -2 8 Z', .18).ln('M0 6 Q-14 14 -30 21 M1 16 Q-10 26 -24 36 M1 26 Q-6 36 -13 46', 1.300, .7).wash('M-4 -3 Q5 -4 5 4 Q7 24 2.500 46 Q0 50 -2 45 Q2 24 -4 5 Z', C).wash('M0 45 L5 53 L4 44 Z', HORN, { line: 1 }); }
  // the same wing folded in front of him: his shield
  function dFold(b, L) { const C = L.coat, M = [L.hair[0] - 14, L.hair[1] - 6, L.hair[2] - 2]; b.wash('M-9 -17 Q8 -20 13 -7 Q17 8 7 19 Q3 14 -1 19 Q-5 13 -9 15 Q-15 0 -9 -17 Z', M).ln('M-7 -14 Q4 0 6 18 M-9 -8 Q-2 4 -1 18 M-10 -1 Q-7 7 -8 14', 1.300, .7).wash('M-11 -14 Q-4 -23 7 -18 Q15 -14 15 0 L11.500 3 Q12 -9 4 -13 Q-4 -15 -9 -10 Z', C).wash('M12 -14 L19 -20 L15 -9 Z', HORN, { line: 1 }); }
  function dThigh(b, L) { b.wash('M-8 -5 Q0 -11 8 -4 Q10 6 5 14 H-5 Q-11 5 -8 -5 Z', L.coat).shade('M-8 -5 Q-11 5 -5 14 H-1 Q-6 4 -3 -8 Z', .24).ln('M-1 1 q2.600 2.600 5 0', 1.200, .45); }
  function dFoot(b, L) { b.wash('M-4.600 -3 H4.600 L5 6 Q12 7 12.500 12.500 H-6.500 Q-7 6 -4.600 -3 Z', L.coat).wash('M4 12.500 l2 -4 l2.400 4 Z M9 12.500 l1.600 -4 l3 4 Z M-1.500 12.500 l1.800 -3.600 l2.400 3.600 Z', HORN, { line: .9 }); }
  function dClaw(b, L) { b.wash(cap(4, 3.200, 12), L.coat, { line: 1.200 }).wash('M-3 13 L-5.500 19 L-1.200 15 L0 20 L1.600 15 L5.500 18.500 L3 12 Z', HORN, { line: .9 }); }
  function dTip(b, L) { b.wash('M-3 -4 Q0 -7 3 -4 L4 2 Q14 6 0 22 Q-14 6 -4 2 Z', L.hair).ln('M0 0 V14', 1.100, .6); }
  function drake(L, z) {
    const id = JSON.stringify([L, z]), P = (n, w, h, ox, oy, seed, f, amp) => keep([id, n].join(), () => part(z, w, h, ox, oy, seed, f, amp)), K = { L, z, drake: true, head: {} }; for (const ex of ['ok', 'au', 'ko']) K.head[ex] = P('dh' + ex, 62, 60, 28, 34, 21, b => dHead(b, L, ex));
    K.body = P('db', 50, 64, 24, 19, 22, b => dBody(b, L)); K.neck = P('dn', 30, 24, 16, 12, 23, b => dSeg(b, L, true), .7); K.seg = P('ds', 30, 24, 16, 12, 24, b => dSeg(b, L, true), .7); K.wing = P('dw', 52, 66, 38, 8, 25, b => dWing(b, L)); K.fold = P('df', 46, 52, 21, 26, 26, b => dFold(b, L)); K.thigh = P('dt', 28, 34, 14, 14, 27, b => dThigh(b, L), .8); K.foot = P('dfo', 30, 26, 11, 8, 28, b => dFoot(b, L), .8); K.claw = P('dc', 20, 32, 10, 8, 29, b => dClaw(b, L), .8); K.tip = P('dtp', 34, 36, 17, 10, 30, b => dTip(b, L), .8);
    K.plaster = keep(['pl', z].join(), () => part(z, 26, 20, 13, 10, 19, plaster, .6)); K.shield = () => K.fold; K.weapon = () => K.tip; return K;
  }
  function dragon(g, K, f, b, o) {
    const P = b.p, d = b.dir, k = b.k, S = n => Body.sock(b, n), down = (a, c) => Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2, ex = o.ex || 'ok', U = Body.DGUARD[b.hold] || {}, list = [], add = (s, p, a = 0, sx = 1, sy = 1) => list.push([s, p, a, sx, sy]), dist = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
    const wing = (a, c, dim) => add(K.wing, a, down(a, c), dim, Math.max(.5, dist(a, c) / 46 / k)), sh = S('ebF'), fold = U.sh && !b.off.armF && !f.down && !b.act;
    wing({ x: sh.x + 7 * d * k, y: sh.y + 1 }, { x: P.haF.x + 13 * d * k, y: P.haF.y + 5 }, .94);
    const T = Body.tail(b), front = !b.act && (b.hold === 'schweif' || b.hold === 'peitsche'), rail = () => { if (b.armed) add(K.tip, T[8], down(T[7], T[8])); for (let i = 7; i > 0; i--) { const e = .42 + (8 - i) * .075; add(K.seg, T[i], Math.atan2((T[i].y - T[i - 1].y), (T[i].x - T[i - 1].x)) + Math.PI, e, e); } }; if (!front) rail();
    const leg = (n, h, ft) => { add(K.thigh, S(n), down(S(n), h)); add(K.foot, h, down(h, ft)); }; leg('knB', P.knB, P.ftB); add(K.claw, S('ebB'), down(S('ebB'), fold ? P.ebB : P.haB), 1, .9);
    const nk = 4; for (let i = 1; i <= nk; i++) { const q = i / (nk + 1), u = 1 - q, cx = P.chest.x + 7 * d * k, cy = P.chest.y - 17 * k, x = u * u * P.chest.x + 2 * u * q * cx + q * q * P.head.x, y = u * u * P.chest.y + 2 * u * q * cy + q * q * P.head.y, e = 1.1 - i * .07; add(K.neck, { x, y }, Math.atan2(P.head.y - P.chest.y, P.head.x - P.chest.x) + (d > 0 ? 1.25 : 1.9), e, e); }
    add(K.body, P.chest, down(P.chest, P.hip)); leg('knF', P.knF, P.ftF); add(K.head[ex], P.head, (b.act && b.act.kind === 'fire' ? (b.aim || 0) * .7 * d : (P.head.y - P.chest.y + 31) * .006 * d)); if (fold) add(K.fold, P.haB, Math.sin(b.t * 2) * .05, U.r, U.r); else wing(sh, P.haF, 1); if (front) rail();
    for (const [s, p, a, sx, sy] of list) put(g, s, p.x, p.y, a, d * k * sx, k * sy, true); for (const [s, p, a, sx, sy] of list) put(g, s, p.x, p.y, a, d * k * sx, k * sy);
    const pl = []; if (f.broken.head) pl.push([{ x: P.head.x - 4 * d, y: P.head.y - 9 }, .4]); for (const [p, a] of [['armF', 'ebF'], ['armB', 'haB'], ['legF', 'knF'], ['legB', 'knB']]) if (f.broken[p]) pl.push([P[a], .3]); for (const [p, a] of pl) put(g, K.plaster, p.x, p.y, a, k, k);
  }
  // ---- the horse for the joust: origin between the hooves, the back is 33 high
  function hBody(b, C) { b.wash('M-27 -31 Q-14 -38 6 -34 Q20 -36 27 -30 Q29 -20 24 -15 Q0 -9 -23 -15 Q-31 -20 -27 -31 Z', [28, 40, 40]).wash('M-26 -32 Q0 -38 26 -32 L25 -9 Q20 -5 16 -9 Q11 -4 6 -8 Q0 -3 -5 -8 Q-11 -4 -16 -8 Q-21 -4 -26 -9 Z', C).shade('M-26 -32 L-14 -35 L-16 -8 Q-21 -4 -26 -9 Z', .22).strokes('M-26 -13 Q0 -8 26 -13', 'hsl(44 80% 58%)', 2.600, 1); for (const x of [-15, 0, 15]) b.wash(EMBLEM.stern(x, -20, 3.800), GOLD, { line: .9 }); b.wash('M-9 -36 Q0 -31 10 -36 L12 -30 Q0 -26 -11 -30 Z', LEATHER, { line: 1.200 }); }
  function hHead(b, C) { b.wash('M-9 13 Q-8 -8 4 -21 L6 -29 L11 -23 Q21 -17 27 -5 Q28 2 21 2 Q13 -1 9 -4 Q8 8 10 16 Z', [28, 40, 40]).wash('M-9 14 Q-9 -5 2 -17 L10 -5 Q7 6 10 16 Z', C, { line: 1.200 }).wash('M-9 8 Q-18 -8 -2 -24 L5 -27 Q0 -18 -4 -10 Q-7 0 -9 8 Z', [24, 44, 24]).strokes('M9 -19 L13 -3 M13 -9 Q20 -7 25 -9', 'hsl(354 56% 46%)', 2.200, 1).ink(oval(14, -13.500, 1.700, 2.300)).ink(oval(23.500, -3, 1.100, .9), .8); shine(b, 14.700, -14.500, .8); b.ln('M18 .5 q3 1 6 -.8', 1.200, .7); }
  function hLeg(b) { b.wash('M-5 -3 Q0 -6 5 -3 Q5 6 3.400 12 L3.600 21 H-3 L-3.400 12 Q-6 5 -5 -3 Z', [28, 40, 38]).wash('M-3.800 20 H4.500 L5.500 26 H-4.500 Z', [24, 24, 22], { line: 1.100 }); }
  function hTail(b) { b.wash('M0 0 Q-13 -2 -16 12 Q-17 24 -23 28 Q-8 29 -5 14 Q-4 6 2 4 Z', [24, 44, 24]).ln('M-3 3 Q-10 8 -11 20', 1.100, .5); }
  function horse(g, C, z, x, y, d, t, k = 1, gallop = 1) {
    const id = [C, z].join(), P = (n, w, h, ox, oy, f) => keep(['horse', n, id].join(), () => part(z, w, h, ox, oy, 60, f)), B = P('b', 66, 44, 33, 42, b => hBody(b, C)), H = P('h', 54, 56, 22, 34, b => hHead(b, C)), G2 = P('l', 18, 38, 9, 8, hLeg), T = P('t', 36, 40, 26, 6, hTail), list = [], a = t * 11, bob = Math.sin(a * 2) * 1.6 * gallop;
    const leg = (lx, ph) => list.push([G2, lx, -25 + bob, Math.sin(a + ph) * .62 * gallop]); leg(-15, 2.6); leg(19, .5); list.push([T, -27, -28 + bob, .25 + Math.sin(a) * .22 * gallop], [H, 24, -34 + bob, .12 + Math.sin(a * 2 + .6) * .07 * gallop], [B, 0, bob, Math.sin(a) * .035 * gallop]); const near = [[G2, -21, -24 + bob, Math.sin(a + 3.5) * .62 * gallop], [G2, 14, -24 + bob, Math.sin(a + 1.3) * .62 * gallop]];
    g.save(); g.translate(x, y); g.scale(d * k, k); for (const w of [true, false]) for (const [s, lx, ly, r] of [...near, ...list]) put(g, s, lx, ly, r, 1, 1, w); g.restore(); return bob * k;
  }

  function plaster(b) { b.tf(0, 0, -.5, 1, 1, () => b.wash('M-7 -2.800 Q-8.500 0 -7 2.800 H7 Q8.500 0 7 -2.800 Z', [28, 54, 74], { line: 1 }).wash('M-2.600 -2.800 h5.200 v5.600 h-5.200 Z', [32, 40, 86], { line: .7 }).ink('M-5.500 -.4 h.9 v.9 h-.9 Z M4.600 -.4 h.9 v.9 h-.9 Z', .6)); }

  // Cut out: a rim of bare paper with a soft shadow. Shared by all figures.
  function rim(c, z, R = 1.700) {
    const pad = Math.ceil((R + 2.500) * z), W = c.width + pad * 2, H = c.height + pad * 2, m = canvas(W, H), h = m.getContext('2d'); h.drawImage(c, pad, pad); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fffdf6'; h.fillRect(0, 0, W, H);
    const ring = canvas(W, H), u = ring.getContext('2d'); for (let i = 0; i < 16; i++) u.drawImage(m, Math.cos(i / 16 * TAU) * R * z, Math.sin(i / 16 * TAU) * R * z);
    const e = canvas(W, H), t = e.getContext('2d'); t.shadowColor = 'rgba(70,52,84,.34)'; t.shadowBlur = 1.800 * z; t.shadowOffsetY = 1.100 * z; t.drawImage(ring, 0, 0); return { c: e, ox: c.ox - pad, oy: c.oy - pad };
  }
  // paint one part: returns the picture and its rim, both with the origin in units
  function part(z, w, h, ox, oy, seed, f, amp = 1) { const b = sheet(w, h, z, ox, oy).light(-oy, h - oy); f(b); const c = finish(b, { crop: true, amp, seed, halo: 0 }), r = rim(c, z); return { c, x: c.ox / z - ox, y: c.oy / z - oy, w: c.width / z, h: c.height / z, r: r.c, rx: r.ox / z - ox, ry: r.oy / z - oy, rw: r.c.width / z, rh: r.c.height / z }; }

  // picture and rim in one, for things that never overlap their own parts
  function flat(...a) { const p = part(...a), z = a[0], c = canvas(p.r.width, p.r.height), q = c.getContext('2d'); q.drawImage(p.r, 0, 0); q.drawImage(p.c, (p.x - p.rx) * z, (p.y - p.ry) * z); return { c, x: p.rx, y: p.ry, w: p.rw, h: p.rh }; }

  // the whole kit of one knight. key says what he wears, so a part is painted again only when it changes.
  const kept = new Map(); const keep = (k, f) => { let v = kept.get(k); if (v) { kept.delete(k); kept.set(k, v); return v; } v = f(); kept.set(k, v); if (kept.size > 260) kept.delete(kept.keys().next().value); return v; };
  function kit(L, g, z) {
    if (L.dragon) return drake(L, z); if (L.beast) return Beasts.kit(L, z);
    const id = JSON.stringify([L, z]), P = (n, t, w, h, ox, oy, seed, f, amp) => keep([id, n, t].join(), () => part(z, w, h, ox, oy, seed, f, amp));
    const K = { L, z, head: {}, bare: {}, get faces() { return 1; } };
    const hd = (helm, ex) => P('head' + ex, helm, 78, 92, 42, 50, 11, b => head(b, L, helm, ex));
    K.hd = (helm, ex) => hd(helm, ex); for (const ex of ['ok', 'au', 'ko']) K.head[ex] = hd(g.helm, ex);
    K.torso = t => P('torso', t, 46, 56, 23, 14, 12, b => torso(b, L, t)); K.upper = t => P('upper', t, 28, 36, 14, 13, 13, b => upper(b, L, t), .8); K.fore = t => P('fore', t, 24, 32, 12, 9, 14, b => fore(b, L, t), .8);
    K.thigh = t => P('thigh', t, 26, 34, 13, 11, 15, b => thigh(b, L, t), .8); K.shin = t => P('shin', t, 34, 30, 13, 10, 16, b => shin(b, L, t), .8);
    K.shield = t => P('shield', t, 44, 48, 22, 23, 17, b => shield(b, L, t)); K.weapon = t => keep(['w', t, z].join(), () => part(z, 48, 86, 24, 64, 18, b => weapon(b, t), .8)); K.plaster = keep(['pl', z].join(), () => part(z, 26, 20, 13, 10, 19, plaster, .6));
    K.torso(g.brust); K.upper(g.arme); K.fore(g.arme); K.thigh(g.beine); K.shin(g.beine); if (g.schild >= 0) K.shield(g.schild); K.weapon(g.waffe); return K;
  }
  // the armour piece alone, as it flies off
  const HELMLESS = new Set([0, -1]);
  function pieceOf(L, slot, t, z) {
    return keep(['piece', JSON.stringify(L), slot, t, z].join(), () => part(z, 78, 80, 42, 50, 5, b => {
      if (slot === 'helm') { b.g.save(); b.l.save(); head(b, { ...L, hair: [0, 0, 0], style: 'x', beard: null }, t, 'ok'); for (const c of [b.g, b.l]) { c.globalCompositeOperation = 'destination-out'; c.fill(new Path2D(WEAR[t] ? 'M-13 -7 Q0 -13 12.500 -8 L12 9 H21 V24 H-21 V9 H-11.500 Z' : t === 1 ? 'M-18 -4 Q0 -9.500 18 -4 V20 H-18 Z' : t === 3 ? 'M-26 -6 Q0 -13 26 -6 V20 H-26 Z' : 'M-10.500 -7 Q0 -12 10.500 -7 Q14 0 12 14 Q1 18 -10 14 Q-13 4 -10.500 -7 Z')); c.restore(); } }
      if (slot === 'brust') b.tf(0, WEAR[t] ? -8 : 0, 0, 1, 1, () => torso(b, L, t));
      if (WEAR[t] && slot === 'arme') { upper(b, L, t); b.tf(0, 11, 0, 1, 1, () => { b.wash(cap(4.200, 3.500, 9), L.coat); WEAR[t].fore(b, L); }); } else if (slot === 'arme') upper(b, L, t);
      if (slot === 'beine') { thigh(b, L, t); if (WEAR[t]) b.tf(0, 12, 0, 1, 1, () => shin(b, L, t)); }
    }));
  }

  // ---- drawing a puppet
  function put(g, s, x, y, a, sx, sy, rimOnly) { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(sx, sy); if (rimOnly) g.drawImage(s.r, s.rx, s.ry, s.rw, s.rh); else g.drawImage(s.c, s.x, s.y, s.w, s.h); g.restore(); }
  /* f: fighter (gear, broken, lostGear, shield), b: body, o: {ex, flash} */
  function knight(g, K, f, b, o = {}) {
    if (K.drake) return dragon(g, K, f, b, o); if (K.beast) return Beasts.draw(g, K, f, b, o);
    const P = b.p, d = b.dir, G = f.gear, t = p => f.lostGear[p] ? 0 : G[Logic.SLOT_OF[p]], down = (a, c) => Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2, up = (a, c) => Math.atan2(c.x - a.x, a.y - c.y);
    const k = b.k, st = (a, c) => Math.max(.85, Math.min(2.6, Math.hypot(c.x - a.x, c.y - a.y) / 11 / k)); const list = []; const limb = (u, l, a, j, e) => { list.push([u, a, down(a, j), 1, st(a, j)]); list.push([l, j, down(j, e), 1, st(j, e)]); };
    const S = n => Body.sock(b, n), ex = o.ex || 'ok';
    limb(K.thigh(t('legB')), K.shin(t('legB')), S('knB'), P.knB, P.ftB);
    limb(K.thigh(t('legF')), K.shin(t('legF')), S('knF'), P.knF, P.ftF);
    const back = () => limb(K.upper(t('armB')), K.fore(t('armB')), S('ebB'), P.ebB, P.haB); back();
    list.push([K.torso(t('torso')), P.chest, down(P.chest, P.hip)]);
    list.push([f.lostGear.head ? K.hd(-1, ex) : K.head[ex], P.head, up(P.chest, P.head) * .85]);
    const behind = (P.haB.x - P.chest.x) * d < -7 * k; if (f.shield > 0 && !f.down) list.splice(behind ? 0 : list.length, 0, [K.shield(G.schild), P.haB, Math.sin(b.t * 2) * .04 + (o.shieldTilt || 0), b.big, b.big]);
    if (b.armed) list.push([K.weapon(G.waffe), P.haF, up(P.haF, P.tip)]);
    limb(K.upper(t('armF')), K.fore(t('armF')), S('ebF'), P.ebF, P.haF);
    // plasters on whatever is broken
    const pl = []; if (f.broken.head) pl.push([K.plaster, { x: P.head.x - 9 * d, y: P.head.y - 8 }, .4]); for (const [p, a] of [['armF', 'ebF'], ['armB', 'ebB'], ['legF', 'knF'], ['legB', 'knB']]) if (f.broken[p]) pl.push([K.plaster, P[a], .3]);
    for (const [s, p, a, sx = 1, sy = 1] of list) put(g, s, p.x, p.y, a, d * k * sx, k * sy, true); for (const [s, p, a, sx = 1, sy = 1] of list) put(g, s, p.x, p.y, a, d * k * sx, k * sy);
    for (const [s, p, a] of pl) put(g, s, p.x, p.y, a, .85 * k, .85 * k);
  }
  const loose = (g, q) => { put(g, q.s, q.x, q.y, q.a, q.d, 1, true); put(g, q.s, q.x, q.y, q.a, q.d, 1); };

  return { WEAR, horse, kit, knight, loose, pieceOf, part, flat, put, keep, GOLD, STEEL, IRON, WOOD, LEATHER, RED, SKIN, EMBLEM, oval, head, chain, rim };
})();
