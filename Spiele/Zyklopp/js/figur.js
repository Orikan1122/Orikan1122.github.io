'use strict';
/* Zyklopp: the paper people. Heads, trunks and limbs come from Kritzelritter; the metal of the armour can be swapped.
   Figures look to the right. Each picture knows its origin and its scale z. */
const Figur = (() => {
  const { sheet, finish, canvas, rng } = Paint, TAU = Math.PI * 2;
  const SKIN = [24, 62, 82], WOOD = [30, 46, 46], BOOT = [22, 38, 28], LEATHER = [26, 46, 38], RED = [354, 60, 50]; let IRON = [214, 9, 56], STEEL = [208, 24, 76], GOLD = [44, 80, 58];
  const chain = () => { const c = [216, 9, 60]; c.coat = g => { g.strokeStyle = 'rgba(52,50,72,.55)'; g.lineWidth = .8; for (let y = -34, r = 0; y < 44; y += 2.900, r++) for (let x = -34 + (r % 2) * 2; x < 36; x += 4) { g.beginPath(); g.arc(x, y, 2, .15 * Math.PI, .85 * Math.PI); g.stroke(); } }; return c; };
  const rust = () => { const c = [24, 34, 50]; c.coat = g => { const r = rng(4); g.fillStyle = 'rgba(176,84,36,.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(-20 + r() * 40, -44 + r() * 70, .6 + r() * 1.800, 0, TAU); g.fill(); } }; return c; };
  let METAL = [null, LEATHER, null, IRON, STEEL, GOLD];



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
    // bandits wear a mask with bright eye holes
    if (L.mask) { b.wash('M-17.500 -7 Q0 -11 17.500 -7 L17 4 Q8 7 2.500 3 Q-6 8 -17 4 Z', L.mask, { line: 1.200 }); for (const x of eyes) b.wash(oval(x, ey, 4, 3.900), [44, 30, 95], { line: .9, rim: .1 }); }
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
    if (helm === 6) b.wash('M-15 -9 L-30 -17 L-26 -7 L-31 2 L-15 -3 Z', L.scarf, { line: 1.200 }).wash('M-17.500 -4 Q-20 -25 0 -25 Q20 -24 17.500 -5 Q0 -14 -17.500 -4 Z', L.scarf).shade('M-8 -26 Q-19 -18 -18 -3 L-10 -8 Q-13 -18 -8 -26 Z', .26); if (helm === 6) for (const [x, y] of [[-6, -17], [3, -20], [11, -14], [1, -13]]) b.dot(x, y, 1.300, [44, 40, 92], { line: .6, rim: 0 });
    if (helm === 5) b.wash('M-2 -28 Q-4 -46 -22 -45 Q-34 -40 -32 -24 Q-26 -32 -19 -30 Q-10 -31 -2 -28 Z', RED).ln('M-6 -31 Q-14 -42 -26 -37 M-12 -31 Q-18 -36 -28 -31', 1, .6).wash('M-17 8 Q-22 -26 -1 -29 Q21 -27 18 7 Q18 13 13 13 Q15 0 11 -8 Q0 -12.500 -11 -8 Q-13 4 -10 14 Q-16 15 -17 8 Z', GOLD).shade('M-8 -28 Q-22 -20 -18 8 Q-16 14 -11 14 Q-14 2 -11 -8 Q-13 -20 -8 -28 Z', .26).lift('M8 -25 q8 5 8 16 l-3 -2 q-1 -9 -5 -14 Z', .5).wash('M-17 -12 L-19 -24 L-11 -18 L-6 -29 L0 -19 L7 -29 L11 -18 L19 -23 L17 -11 Q0 -17 -17 -12 Z', [46, 88, 62]).dot(0, -16.500, 2.200, [206, 60, 52], { line: 1 }).dot(-10, -15.500, 1.500, RED, { line: .9 }).dot(10, -15.500, 1.500, RED, { line: .9 });
    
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
    b.wash('M-15 17 Q0 22.500 15 17 L15.500 21.500 Q0 27 -15.500 21.500 Z', t === 5 ? RED : [22, 46, 30], { line: 1.100 }).wash('M-3 18.500 h6 v5.500 h-6 Z', GOLD, { line: 1 });
  }
  // ---- limbs: origin at the upper joint, the lower one is 11 further down
  const cap = (w0, w1, l) => `M${-w0} 0 Q${-w0} ${-w0} 0 ${-w0} Q${w0} ${-w0} ${w0} 0 L${w1} ${l} Q${w1} ${l + w1} 0 ${l + w1} Q${-w1} ${l + w1} ${-w1} ${l} Z`;
  function upper(b, L, t) {
    const C = [L.coat[0], L.coat[1], L.coat[2] + 4]; b.wash(cap(5.200, 4.200, 11), t === 2 ? chain() : C).shade('M-6 -6 H-1.500 V17 H-6 Z', .22);
    if (t === 1) b.wash('M-6.500 3 Q-7.500 -7 0 -7 Q7.500 -7 6.500 3 Q0 6 -6.500 3 Z', LEATHER, { line: 1.200 }).ln('M-4 1 q4 2 8 0', .8, .5);
    if (t >= 3) { const M = METAL[t], r = t === 3 ? 0 : 1.200; b.wash(`M${-7 - r} 3 Q${-8.500 - r} ${-8 - r} 0 ${-8 - r} Q${8.500 + r} ${-8 - r} ${7 + r} 3 Q0 7 ${-7 - r} 3 Z`, M, { line: 1.200 }).lift('M1 -6 q4 1 4 7 h-2.500 q0 -5 -1.500 -7 Z', .45).ln('M-6 0 Q0 3.500 6 0', 1, .55); if (t > 3) b.wash('M-5 6 Q0 9 5 6 L4.500 10 Q0 12.500 -4.500 10 Z', M, { line: 1 }); }
    
  }
  function fore(b, L, t) {
    b.wash(cap(4.200, 3.500, 9), t === 2 ? chain() : L.coat).shade('M-5 -5 H-1.500 V15 H-5 Z', .22); const M = METAL[t]; if (M) b.wash(`M-4.800 0 H4.800 L${t > 3 ? 6 : 5} 8.500 H${t > 3 ? -6 : -5} Z`, M, { line: 1.100 }).ln(t === 1 ? 'M-4 3 h8 M-4 5.500 h8' : 'M-4.500 5.500 h9', .9, .55);
    b.dot(0, 11.500, 4.500, t >= 4 ? M : t === 1 || t === 3 ? LEATHER : SKIN, { line: 1.200 });
  }
  function thigh(b, L, t) { const C = [L.coat[0], Math.max(6, L.coat[1] - 26), L.coat[2] + 22]; b.wash(cap(5.600, 4.700, 11), t === 2 ? chain() : t === 1 ? LEATHER : C).shade('M-6 -6 H-1.500 V17 H-6 Z', .22); if (t === 0) b.ln('M-5 1 h10 M-5 5 h9.500 M-4.700 9 h9', 1.500, .28); if (t >= 3) b.wash('M-5.800 -1 H5.800 L5 8 H-5 Z', METAL[t], { line: 1.100 }).dot(0, 11, 4.700, METAL[t], { line: 1.100 }); }
  function shin(b, L, t) {
    const C = [L.coat[0], Math.max(6, L.coat[1] - 26), L.coat[2] + 22], M = METAL[t]; b.wash(cap(4.700, 4.200, 6), t === 2 ? chain() : t === 1 ? LEATHER : C);
    b.wash('M-5.500 4 H5 V7.500 Q12 7.500 12 12.500 H-6 Q-6.500 8 -5.500 4 Z', t >= 4 ? M : BOOT, { line: 1.200 }).shade('M-6 4 H-2 V13 H-7 Z', .24); if (t >= 3) b.wash('M-5.400 -3 Q0 -6 5.400 -3 L5 6 H-5 Z', M, { line: 1.100 }).lift('M1 -3 h2.500 v8 h-2.500 Z', .4);
    
  }

  // Cut out: a rim of bare paper with a soft shadow. Shared by all figures.
  function rim(c, z, R = 1.700) {
    const pad = Math.ceil((R + 2.500) * z), W = c.width + pad * 2, H = c.height + pad * 2, m = canvas(W, H), h = m.getContext('2d'); h.drawImage(c, pad, pad); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fffdf6'; h.fillRect(0, 0, W, H);
    const ring = canvas(W, H), u = ring.getContext('2d'); for (let i = 0; i < 16; i++) u.drawImage(m, Math.cos(i / 16 * TAU) * R * z, Math.sin(i / 16 * TAU) * R * z);
    const e = canvas(W, H), t = e.getContext('2d'); t.shadowColor = 'rgba(70,52,84,.34)'; t.shadowBlur = 1.800 * z; t.shadowOffsetY = 1.100 * z; t.drawImage(ring, 0, 0); return { c: e, ox: c.ox - pad, oy: c.oy - pad };
  }
  function part(z, w, h, ox, oy, seed, f, amp = 1) { const b = sheet(w, h, z, ox, oy).light(-oy, h - oy); f(b); const c = finish(b, { crop: true, amp, seed, halo: 0 }), r = rim(c, z); return { c, x: c.ox / z - ox, y: c.oy / z - oy, w: c.width / z, h: c.height / z, r: r.c, rx: r.ox / z - ox, ry: r.oy / z - oy, rw: r.c.width / z, rh: r.c.height / z }; }
  function flat(...a) { const p = part(...a), z = a[0], c = canvas(p.r.width, p.r.height), q = c.getContext('2d'); q.drawImage(p.r, 0, 0); q.drawImage(p.c, (p.x - p.rx) * z, (p.y - p.ry) * z); return { c, x: p.rx, y: p.ry, w: p.rw, h: p.rh }; }
  const kept = new Map(); const keep = (k, f) => { let v = kept.get(k); if (v) { kept.delete(k); kept.set(k, v); return v; } v = f(); kept.set(k, v); if (kept.size > 400) kept.delete(kept.keys().next().value); return v; };
  function put(g, s, x, y, a, sx, sy, rimOnly) { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(sx, sy); if (rimOnly) g.drawImage(s.r, s.rx, s.ry, s.rw, s.rh); else g.drawImage(s.c, s.x, s.y, s.w, s.h); g.restore(); }

  // paint with another set of metals
  function metal(m, f) { const o = [IRON, STEEL, GOLD, METAL]; IRON = STEEL = m; GOLD = m; METAL = [null, LEATHER, null, m, m, m]; try { f(); } finally { [IRON, STEEL, GOLD, METAL] = o; } }
  // L: looks. a: armour { shape 0, 1, 3, 4, 5, m: metal }, helm: which hat
  function kit(L, a, helm, z) {
    const id = JSON.stringify([L, a, helm, z]), t = a.shape, P = (n, w, h, ox, oy, seed, f, amp) => keep([id, n].join(), () => part(z, w, h, ox, oy, seed, b => a.m ? metal(a.m, () => f(b)) : f(b), amp)), K = { head: {} };
    for (const ex of ['ok', 'au', 'ko']) K.head[ex] = P('head' + ex, 78, 92, 42, 50, 11, b => head(b, L, helm, ex));
    K.torso = P('torso', 46, 56, 23, 14, 12, b => torso(b, L, t)); K.upper = P('upper', 28, 36, 14, 13, 13, b => upper(b, L, t), .8); K.fore = P('fore', 24, 32, 12, 9, 14, b => fore(b, L, t), .8);
    K.thigh = P('thigh', 26, 34, 13, 11, 15, b => thigh(b, L, t), .8); K.shin = P('shin', 34, 30, 13, 10, 16, b => shin(b, L, t), .8); return K;
  }
  // o: { x, y feet, k scale, d side, t time, walk 0..1, arm angle of the weapon arm, lean, ko, ex, tool }
  function draw(g, K, o) {
    const { x, y, k, d = 1, t = 0, walk = 0, arm = .5, lean = 0, ko = 0, ex = 'ok', tool = null, sit = 0, bend = .45 } = o, br = Math.sin(t * 2.4) * .7, w = Math.sin(t * 11) * .6 * walk, hop = Math.abs(Math.cos(t * 11)) * 2 * walk, L = [];
    const add = (s, px, py, a) => L.push([s, px, py, a]), limb = (u, l, px, py, a, b) => { add(u, px, py, a); add(l, px - Math.sin(a) * 11, py + Math.cos(a) * 11, a + b); return [px - Math.sin(a) * 11 - Math.sin(a + b) * 11.5, py + Math.cos(a) * 11 + Math.cos(a + b) * 11.5]; };
    if (!sit) { limb(K.thigh, K.shin, -5, -24 - hop, .1 + w, .1 + Math.max(0, w) * .8); limb(K.thigh, K.shin, 6, -24 - hop, -.16 - w, .1 + Math.max(0, -w) * .8); }
    const cy = -48 - hop + br; limb(K.upper, K.fore, -11, cy + 5, .35 + w * .5, -.5); add(K.torso, 0, cy, lean * .5); add(K.head[ex], 1 + lean * 16, cy - 13 + br * .4, lean * .6 + Math.sin(t * 1.7) * .03);
    // the weapon arm: straight along its angle, a little bent
    const a1 = -arm * .85 - .1, a2 = -arm * bend - .2, sx = 11, sy = cy + 5, ex1 = sx - Math.sin(a1) * 11, ey1 = sy + Math.cos(a1) * 11, hx = ex1 - Math.sin(a1 + a2) * 11.5, hy = ey1 + Math.cos(a1 + a2) * 11.5;
    if (tool) add(tool, hx, hy, o.grip === undefined ? 1.5 - arm * 1.15 : o.grip); add(K.upper, sx, sy, a1); add(K.fore, ex1, ey1, a1 + a2);
    g.save(); g.translate(x, y); g.scale(d * k, k); if (ko) { g.translate(-18 * ko, -8 * ko); g.rotate(-Math.PI / 2 * ko); }
    for (const [s, px, py, a] of L) put(g, s, px, py, a, 1, 1, true); for (const [s, px, py, a] of L) put(g, s, px, py, a, 1, 1); g.restore();
  }
  return { kit, draw, head, part, flat, put, keep, rim, oval, shine, metal, torso, SKIN, WOOD, BOOT, LEATHER, RED, IRON, STEEL, GOLD };
})();
