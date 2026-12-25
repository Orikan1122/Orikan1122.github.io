'use strict';
/* Mining Smasher: rock, ore, tools, monsters and scenery. Painted once with the watercolour engine, afterwards only moved.
   A block is 40 units wide. Monsters look to the left, their origin is on the ground (the bat's in its middle). */
const Art = (() => {
  const { sheet, finish, canvas, rng } = Paint, { flat, part, keep, put, oval, shine, WOOD, LEATHER, RED } = Figur, TAU = Math.PI * 2;
  const METAL = [[19, 64, 53], [214, 12, 54], [205, 26, 84], [252, 56, 72], [46, 94, 60], [186, 78, 50], [232, 42, 34]], GOLD = [44, 80, 58], STEEL = [208, 24, 76], IRON = [214, 9, 50], CREAM = [44, 40, 93], GEM = [326, 62, 62];
  // rock: earth, stone, the dark behind it
  const THEME = [{ e: [27, 40, 47], s: [24, 14, 55], d: [24, 26, 24] }, { e: [20, 24, 41], s: [212, 13, 55], d: [226, 18, 24] }, { e: [172, 18, 40], s: [184, 16, 60], d: [190, 26, 22] }, { e: [262, 22, 42], s: [246, 18, 60], d: [256, 30, 22] },
    // glowing, stormy, starry
    { e: [12, 44, 38], s: [16, 22, 50], d: [6, 42, 20] }, { e: [206, 34, 33], s: [214, 12, 48], d: [212, 40, 18] }, { e: [300, 20, 32], s: [318, 15, 50], d: [280, 34, 14] }];
  // the starry metal carries little stars
  const STARRY = METAL[6], twinkle = (b, M, L) => { if (M === STARRY) for (const [x, y, q] of L) b.lift(`M${x} ${y - q} L${x + q * .3} ${y - q * .3} L${x + q} ${y} L${x + q * .3} ${y + q * .3} L${x} ${y + q} L${x - q * .3} ${y + q * .3} L${x - q} ${y} L${x - q * .3} ${y - q * .3} Z`, .95); };

  // ---- blocks: origin in the middle
  const EDGE = ['M-19 -15 Q-18 -19.5 -13 -19 L12 -19.6 Q19 -19.500 19.400 -13 L19 13 Q19.500 19 13 19.200 L-12 19.500 Q-19 19 -19.300 13 Z', 'M-19.400 -12 Q-19 -19 -12 -19.300 L14 -19 Q19.500 -18.500 19 -12 L19.500 14 Q18.500 19.600 12 19 L-14 19.300 Q-19.500 18.500 -19 12 Z', 'M-19 -14 Q-19.500 -18.500 -14 -19.500 L13 -19 Q18.500 -19.500 19.300 -14 L18.800 12 Q19.600 18.500 14 19.500 L-13 19 Q-18.500 19.500 -19.500 14 Z'];
  const nugget = (b, x, y, r, H, a = 0) => { b.tf(x, y, a, 1, 1, () => { b.light(-r, r).wash(`M${-r} ${r * .3} L${-r * .7} ${-r * .7} L${r * .1} ${-r} L${r * .9} ${-r * .5} L${r} ${r * .4} L${r * .2} ${r} Z`, H, { line: 1.500 }).lift(`M${-r * .5} ${-r * .45} L${r * .1} ${-r * .75} L${r * .3} ${-r * .3} L${-r * .3} ${-r * .05} Z`, .6).ln(`M${-r * .3} ${-r * .05} L${r * .2} ${r} M${r * .3} ${-r * .3} L${r} ${r * .4}`, 1, .4); twinkle(b, H, [[-r * .35, r * .1, r * .34], [r * .45, r * .1, r * .26], [r * .1, -r * .6, r * .22]]); }); };
  const crystal = (b, x, y, h, w, a, H) => b.tf(x, y, a, 1, 1, () => b.light(-h, 0).wash(`M${-w} 0 L${-w} ${-h * .66} L0 ${-h} L${w} ${-h * .66} L${w} 0 Z`, H, { line: 1.500 }).lift(`M${-w * .7} ${-h * .1} V${-h * .62} L${-w * .1} ${-h * .84} V${-h * .1} Z`, .5).ln(`M0 ${-h} V0`, 1, .35));
  const block = (k, t, v, th, z) => keep(['block', k, t, v, th, z].join(), () => flat0(z, 46, 46, 23, 23, 5 + v * 7 + (t || 0), b => {
    const T = THEME[th], r = rng(17 + v * 31), hard = k === 'stein' || k === 'erz' || k === 'gem', H = hard ? T.s : T.e; b.light(-22, 22).wash(EDGE[v], k === 'erz' || k === 'gem' ? [H[0], H[1], H[2] - 9] : H, { line: 1.900 }).shade('M-20 12 Q0 16 20 10 V20 H-20 Z', .3).lift('M-16 -16.500 H13 V-14 H-16 Z', .16);
    if (k === 'erde') { for (let i = 0; i < 5; i++) { const x = -13 + r() * 26, y = -11 + r() * 24, q = 1.400 + r() * 2; b.dot(x, y, q, [H[0], H[1] - 16, H[2] + (i % 2 ? 16 : -10)], { line: 1, ry: q * .75 }); } if (v === 0) b.ln('M-15 4 q5 -3 8 1 q4 4 9 1 M-6 5 q1 5 5 6', 1.200, .5); if (v === 1) b.wash('M4 2 q4 -4 9 -2 q3 4 0 6 q-5 3 -9 0 q-2 -2 0 -4 Z', CREAM, { line: 1.200 }).ln('M6 4 l2 1 M10 3 l1 2', 1, .6); if (v === 2) b.wash('M-12 -4 q0 -6 6 -6 q6 0 6 6 q0 5 -5 5 q-4 0 -4 -4 q0 -3 3 -3 q2 0 2 2', [H[0], H[1] - 18, H[2] + 20], { line: 1.300 }).ln('M-12 -4 l3 0 M-9.500 -8.500 l2 2.300 M-6 -10 v3 M-2 -8 l-2 2 M0 -4 h-3 M-1.500 0 l-2 -2', 1, .5); }
    if (k === 'stein') { b.ln(['M-19 -3 L-6 -6 L2 3 L19 0 M-6 -6 L-2 -19 M2 3 L-2 19', 'M-19 5 L-4 2 L4 -7 L19 -8 M-4 2 L-1 19 M4 -7 L1 -19', 'M-7 -19 L-5 -3 L-19 2 M-5 -3 L8 5 L19 2 M8 5 L6 19'][v], 1.500, .55).lift(['M-15 -14 L-5 -15 L-9 -9 L-15 -7 Z', 'M7 -4 L15 -5 L15 2 L8 0 Z', 'M-1 -14 L13 -15 L11 -6 L0 -4 Z'][v], .22); }
    if (k === 'erz') { const M = METAL[t]; for (const [x, y, q, a] of [[[-7, -6, 7.500, .2], [8, 5, 8.500, 1], [-8, 10, 4.500, 2]], [[7, -8, 7.500, .6], [-7, 3, 8.500, 0], [9, 10, 4.600, 1.500]], [[-9, -9, 5, 1], [2, 0, 9.500, .3], [-10, 9, 5, 2.200], [12, 10, 4, .4]]][v]) nugget(b, x, y, q, M, a); }
    if (k === 'gem') { crystal(b, -7, 13, 18, 4, -.35, GEM); crystal(b, 8, 13, 17, 4, .4, [GEM[0], GEM[1], GEM[2] + 6]); crystal(b, 0, 14, 27, 5.500, .02, GEM); b.light(4, 18).wash('M-14 16 Q-12 8 -4 11 Q3 6 9 11 Q15 10 15 16 Q0 20 -14 16 Z', H, { line: 1.400 }); }
    if (k === 'fass') { b.light(-15, 16).wash('M-10 -14 H10 Q15 0 10 15 H-10 Q-15 0 -10 -14 Z', [18, 58, 46]).shade('M-10 -14 H-3 Q-8 0 -3 15 H-10 Q-15 0 -10 -14 Z', .28).ln('M-4 -14 Q-6 0 -4 15 M4 -14 Q6 0 4 15', 1.100, .5).wash('M-12 -9 H12 L13 -5 H-13 Z', IRON, { line: 1.300 }).wash('M-13 6 H13 L12 10 H-12 Z', IRON, { line: 1.300 }).wash('M1 -5 L-6 2 H-1.500 L-3 7 L5 -.500 H.8 L3.500 -5 Z', [48, 92, 62], { line: 1.200 }).ln('M0 -14 Q1 -19 6 -19', 1.800, .95).dot(7, -19, 1.900, [24, 94, 58], { line: 1 }); }
  }, 1.1));
  // blocks carry no paper rim, they are the ground itself
  function flat0(z, w, h, ox, oy, seed, f, amp) { const b = sheet(w, h, z, ox, oy); f(b); const c = finish(b, { crop: true, amp, seed }); return { c, x: c.ox / z - ox, y: c.oy / z - oy, w: c.width / z, h: c.height / z }; }

  // the piece of vein that joins two neighbours, lies across the gap
  const vein = (t, v, z) => keep(['vein', t, v, z].join(), () => flat0(z, 40, 26, 20, 13, 90 + v, b => { const M = METAL[t]; b.light(-8, 8).wash(v ? 'M-15 -3 L-8 -6.500 L1 -4.500 L9 -6 L15 -1.500 L12 4 L4 5.500 L-4 3.500 L-11 5 Z' : 'M-14 -1 L-9 -5.500 L-1 -6 L6 -3.500 L14 -4 L13 3 L6 6 L-2 4.500 L-10 5.500 Z', M, { line: 1.500 }).lift(v ? 'M-10 -4 L-7 -5 L0 -3 L-1 -1 L-8 -1.500 Z' : 'M-9 -4 L-2 -4.700 L2 -2.500 L-4 -1 L-10 -1.500 Z', .55).ln(v ? 'M1 -4.500 L4 5.500 M9 -6 L8 0' : 'M-1 -6 L-2 4.500 M6 -3.500 L6 6', 1, .4); }));

  // ---- small things
  const ore = (t, z) => keep(['ore', t, z].join(), () => flat(z, 34, 34, 17, 17, 40 + t, b => { nugget(b, 0, 0, 11, METAL[t], .3); }));
  const gem = z => keep('gem' + z, () => flat(z, 34, 40, 17, 28, 45, b => { crystal(b, -5, 4, 15, 3.600, -.3, GEM); crystal(b, 5, 4, 14, 3.600, .35, GEM); crystal(b, 0, 5, 24, 5, 0, GEM); }));
  const coin = z => keep('coin' + z, () => flat(z, 34, 34, 17, 17, 46, b => { b.light(-12, 12).dot(0, 0, 11, GOLD).dot(0, 0, 7.500, [46, 86, 66], { line: 1.100 }).ln('M-2.500 -3.500 L0 -5 V5 M-3 5 H3', 1.900, .85).lift('M-8 -5 Q-5 -9 -1 -9.500 L-1 -8 Q-5 -7 -7 -4 Z', .7); }));
  const pick = z => keep('pick' + z, () => flat(z, 74, 84, 37, 74, 47, b => { b.light(-66, 4).wash('M-3 2 L-2.500 -58 H2.500 L3 2 Q0 5 -3 2 Z', WOOD).ln('M-.500 -50 V-8', 1, .4).wash('M-31 -44 Q-18 -64 0 -65 Q18 -64 31 -44 Q14 -54 0 -54 Q-14 -54 -31 -44 Z', STEEL).shade('M-31 -44 Q-14 -54 0 -54 Q14 -54 31 -44 Q14 -58 0 -58 Q-14 -58 -31 -44 Z', .3).wash('M-5 -67 H5 V-51 H-5 Z', IRON, { line: 1.500 }); }));
  const hammer = z => keep('hammer' + z, () => part(z, 60, 70, 30, 48, 48, b => { b.light(-40, 6).wash('M-2.300 9 V-24 H2.300 V9 Z', WOOD, { line: 1.300 }).wash('M-13 -38 H11 L15 -34 V-26 L11 -22 H-13 Z', IRON).shade('M-13 -30 H15 V-22 H-13 Z', .3).lift('M-10 -36 H9 V-34 H-10 Z', .5); }));
  const drop = (n, z) => keep(['drop', n % 3, z].join(), () => flat(z, 60, 92, 30, 8, 50 + n % 3, b => { const w = [17, 15, 19][n % 3], h = [70, 62, 66][n % 3]; b.light(0, h).wash(`M${-w} 0 Q${-w * .8} ${h * .25} ${-w * .45} ${h * .55} L0 ${h} L${w * .5} ${h * .5} Q${w * .9} ${h * .2} ${w} 0 Q0 -7 ${-w} 0 Z`, [30, 14, 64]).shade(`M${w * .2} -4 H${w} L0 ${h} Z`, .28).ln(`M${-w * .6} ${h * .22} Q0 ${h * .3} ${w * .72} ${h * .2} M${-w * .42} ${h * .44} Q0 ${h * .52} ${w * .5} ${h * .42} M${-w * .2} ${h * .68} Q0 ${h * .74} ${w * .26} ${h * .66}`, 1.200, .5).lift(`M${-w * .7} 4 L${-w * .35} 4 L${-w * .15} ${h * .5} L${-w * .3} ${h * .45} Z`, .45); }));
  const lamp = z => keep('lamp' + z, () => flat(z, 34, 52, 17, 10, 53, b => { b.light(0, 34).ln('M0 -8 V4 M-6 8 Q0 -2 6 8', 1.800, .95).wash('M-7 8 H7 L5 12 H-5 Z', IRON, { line: 1.300 }).wash('M-6 12 H6 L8 27 H-8 Z', [46, 92, 74], { line: 1.400 }).wash('M0 16 Q5 22 0 26 Q-5 22 0 16 Z', [26, 92, 58], { line: 1 }).wash('M-9 27 H9 V31 H-9 Z', IRON, { line: 1.300 }); }));
  const cart = (n, t, z) => keep(['cart', n, t, z].join(), () => flat(z, 88, 76, 44, 66, 54, b => { const r = rng(6); for (let i = 0; i < n; i++) nugget(b, -22 + (i * 13) % 46, -41 - (i > 3 ? 8 : 0) - r() * 3, 8.500, METAL[t], i); b.light(-42, -6).wash('M-34 -40 H34 L27 -10 H-27 Z', [214, 12, 46]).shade('M-34 -40 H-18 L-15 -10 H-27 Z', .28).wash('M-37 -43 H37 V-37 H-37 Z', IRON, { line: 1.500 }).ln('M-12 -37 L-10 -10 M12 -37 L10 -10', 1.200, .5); for (const x of [-16, 16]) b.light(-14, 2).dot(x, -7, 7.500, [214, 8, 34]).dot(x, -7, 2.800, STEEL, { line: 1 }); }));

  // a pointing hand, origin at the fingertip
  const hand = z => keep('hand' + z, () => flat(z, 74, 84, 26, 8, 58, b => { const S = Figur.SKIN; b.tf(0, 0, -.42, 1, 1, () => { b.light(0, 62).wash('M-11 46 H17 L19 66 H-13 Z', [212, 52, 50], { line: 2 }).wash('M-13 43 H19 V50 H-13 Z', [212, 44, 66], { line: 1.700 }).wash('M-5 6 Q-5 -1 1 -1 Q7 -1 7 6 V22 Q13 20 15 25 Q20 25 20 31 V40 Q18 46 12 46 H-7 Q-12 42 -13 36 L-18 28 Q-17 22 -11 24 L-5 30 Z', S, { line: 2.200 }).shade('M7 22 Q13 20 15 25 Q20 25 20 31 V40 Q18 46 12 46 H4 Q12 38 7 22 Z', .16).ln('M7 23 V31 M13.500 25 V32 M-5 30 V34', 1.700, .7).lift('M-2.500 2 Q0 .5 2 1.500 V5 H-2.500 Z', .6); }); }));

  // ---- swords, origin in the fist, blade up. c: 0 crooked, 1 plain, 2 good, 3 masterpiece
  function sword(b, t, c) {
    const M = METAL[t], w = [3.200, 3.200, 4, 4.800][c], l = [33, 35, 38, 42][c]; b.light(-l, 8);
    if (c === 0) b.wash('M-3 -6 L-5.500 -14 L1 -19 L-4 -26 L3 -35 L4.500 -26 L6 -18 L.5 -13 L3.200 -6 Z', M).ln('M-1 -8 L-2 -14 L3.500 -19 L0 -26 L3 -32', 1, .5);
    else b.wash(`M${-w} -6 L${-w * .85} ${-l + 6} L0 ${-l} L${w * .85} ${-l + 6} L${w} -6 Z`, M).shade(`M0 -6 V${-l} L${w * .85} ${-l + 6} L${w} -6 Z`, .24).ln(`M0 -8 V${-l + 7}`, 1, .5).lift(`M${-w * .7} -8 L${-w * .6} ${-l + 7} h1.200 L${-w * .25} -8 Z`, .6);
    if (c) twinkle(b, M, [[0, -l * .34, 2.200], [-.6, -l * .58, 1.700], [.5, -l * .8, 1.500]]);
    const G = c > 2 ? GOLD : c > 1 ? IRON : WOOD, g = [7, 7.500, 8.500, 10][c]; b.wash('M-1.800 -6 H1.800 V7 H-1.800 Z', LEATHER, { line: 1.100 }).wash(c > 2 ? `M${-g} -11 Q-4 -6 0 -8 Q4 -6 ${g} -11 L${g} -6 Q0 -1 ${-g} -6 Z` : `M${-g} -8.500 H${g} V-4.500 H${-g} Z`, G, { line: 1.200 }).dot(0, 8.500, c > 2 ? 3 : 2.300, c > 2 ? GEM : G, { line: 1.100 });
  }
  const blade = (t, c, z) => keep(['sw', t, c, z].join(), () => part(z, 48, 76, 24, 54, 60 + t, b => sword(b, t, c), c ? .7 : 1));
  // a breastplate on its own
  function plate(b, t, c) {
    const M = METAL[t]; b.light(-24, 24); if (c === 0) b.wash('M-19 -17 Q-9 -10 -2 -14 Q9 -9 17 -19 Q24 -2 15 14 Q4 23 -9 17 Q-24 12 -20 -3 Z', M).shade('M-19 -17 Q-26 0 -9 17 L-4 12 Q-15 0 -10 -13 Z', .3).ln('M-6 -8 q5 4 2 9 q-4 5 2 10 M8 -6 l4 5 l-5 4', 1.400, .6);
    else b.wash('M-17 -21 Q-9 -15 0 -15 Q9 -15 17 -21 Q25 -14 20 -3 Q20 12 12 21 Q0 26 -12 21 Q-20 12 -20 -3 Q-25 -14 -17 -21 Z', M).shade('M-17 -21 Q-25 -14 -20 -3 Q-20 12 -12 21 L-5 23 Q-14 4 -10 -17 Z', .28).lift('M8 -12 q6 8 4 22 h-4 q2 -12 -1 -21 Z', .45).ln('M0 -15 V23 M-19 8 Q0 15 19 8', 1.200, .5);
    twinkle(b, M, [[-9, -4, 3], [8, 4, 3.400], [-4, 12, 2.400], [11, -9, 2.200]]);
    if (c > 1) for (const [x, y] of [[-14, -14], [14, -14], [-15, 5], [15, 5], [-8, 18], [8, 18]]) b.dot(x, y, 1.500, STEEL, { line: 1 }); if (c > 2) b.wash('M0 -10 L6 -3 L0 7 L-6 -3 Z', GEM, { line: 1.400 }).ln('M-17 -21 Q-9 -13 0 -13 Q9 -13 17 -21', 2.200, .9);
  }
  const item = (it, z) => it.k === 'schwert' ? keep(['isw', it.t, it.c, z].join(), () => flat(z, 48, 76, 24, 54, 60 + it.t, b => sword(b, it.t, it.c), it.c ? .7 : 1)) : keep(['iar', it.t, it.c, z].join(), () => flat(z, 64, 64, 32, 32, 70 + it.t, b => plate(b, it.t, it.c)));

  // ---- monsters
  const eye = (b, x, y, r, px, big) => { b.dot(x, y, r, CREAM, { line: 1.500 }); b.ink(oval(x + (px || -1), y + .4, big ? r * .3 : r * .45)); shine(b, x + (px || -1) + r * .16, y - r * .2, r * .16); };
  const cross = (b, x, y, r) => b.ln(`M${x - r} ${y - r} l${2 * r} ${2 * r} M${x + r} ${y - r} l${-2 * r} ${2 * r}`, 2, 1);
  const SHELL = [[272, 20, 46], [350, 34, 46], [170, 34, 38], [230, 38, 48], [8, 56, 44], [200, 50, 40], [290, 34, 38]];
  const assel = (t, ex, leg, z) => keep(['assel', t, ex, leg, z].join(), () => flat(z, 88, 60, 46, 50, 80 + t, b => {
    const C = SHELL[t]; for (let i = 0; i < 6; i++) { const x = -20 + i * 8.500, q = (i + leg) % 2 ? 3 : -3; b.ln(`M${x} -6 l${q} 6`, 2.600, .95); }
    b.light(-34, -4).wash('M-26 -5 Q-31 -20 -16 -29 Q2 -38 20 -28 Q34 -18 30 -5 Q2 0 -26 -5 Z', C).shade('M-26 -5 Q2 0 30 -5 L31 -13 Q4 -8 -27 -13 Z', .28).ln('M-13 -31 Q-19 -16 -13 -4 M-2 -34 Q-7 -17 -2 -2.500 M10 -33 Q7 -16 9 -3 M20 -28 Q19 -14 20 -4', 1.500, .7).lift('M-10 -28 q3 -2 6 -2 l-2 7 q-4 0 -5 1 Z M2 -31 q4 0 6 1 l-1 6 q-4 -1 -6 0 Z M13 -29 q3 1 5 3 l-1 5 q-2 -2 -5 -2 Z', .4);
    b.ln('M-28 -23 Q-34 -36 -41 -35 M-22 -26 Q-24 -40 -31 -43', 1.900, .95).ink(oval(-41, -35, 2)).ink(oval(-31, -43, 2)); b.light(-28, -2).wash('M-17 -6 Q-18 -26 -30 -25 Q-42 -23 -40 -11 Q-38 -3 -28 -3 Q-19 -3 -17 -6 Z', [C[0], C[1], C[2] + 18]);
    if (ex === 'ko') { cross(b, -34, -16, 2.600); cross(b, -25, -17, 2.600); b.ln('M-34 -7 q3 -3 6 0 q2 2 4 0', 1.700, 1); } else { eye(b, -34, -16, 4.600, -1, ex === 'oh'); eye(b, -25, -17, 4.600, -1, ex === 'oh'); if (ex === 'oh') b.wash(oval(-31, -7, 3, 2.800), [350, 46, 30], { line: 1.300 }); else b.ln('M-39 -22 l6 2 M-21 -23 l-5 2.500', 1.900, .95).ln('M-35 -8.500 q4 3 9 0', 1.700, 1).wash('M-34 -8 l1.500 3.500 l1.700 -3 Z', CREAM, { line: 1 }); }
  }));
  const bat = (t, ex, up, z) => keep(['bat', t, ex, up, z].join(), () => flat(z, 100, 70, 50, 36, 90 + t, b => {
    const C = [[286, 26, 40], [214, 26, 38], [340, 32, 40], [190, 34, 36], [16, 48, 36], [44, 60, 42], [318, 40, 38]][t], M = [C[0], C[1] + 4, C[2] + 14]; for (const s of [-1, 1]) b.light(-28, 14).wash(up ? `M${s * 8} -4 Q${s * 20} -32 ${s * 44} -28 Q${s * 38} -20 ${s * 40} -10 Q${s * 31} -14 ${s * 27} -2 Q${s * 19} -5 ${s * 9} 8 Z` : `M${s * 8} -6 Q${s * 26} -18 ${s * 45} 4 Q${s * 38} 4 ${s * 36} 16 Q${s * 28} 8 ${s * 22} 16 Q${s * 16} 8 ${s * 8} 8 Z`, M).ln(up ? `M${s * 9} 0 Q${s * 24} -18 ${s * 44} -28 M${s * 27} -2 L${s * 25} -19` : `M${s * 9} -1 Q${s * 26} -8 ${s * 45} 4 M${s * 22} 16 L${s * 24} -7`, 1.400, .6);
    b.light(-16, 16).wash('M-13 -8 L-14 -23 L-5 -14 Q0 -16 5 -14 L14 -23 L13 -8 Q17 6 9 13 Q0 18 -9 13 Q-17 6 -13 -8 Z', C).shade('M-13 -8 Q-17 6 -9 13 L-3 15 Q-11 4 -8 -12 Z', .28).wash('M-6 4 Q0 0 6 4 Q7 12 0 14 Q-7 12 -6 4 Z', [C[0], C[1] - 10, C[2] + 26], { line: 1 }).ln('M-4 14 l-1 4 M4 14 l1 4', 1.900, .95);
    if (ex === 'ko') { cross(b, -5, -4, 2.800); cross(b, 6, -4, 2.800); } else { eye(b, -5.500, -4, 4.800, -1.200, ex === 'oh'); eye(b, 5.500, -4, 4.800, -1.200, ex === 'oh'); } if (ex === 'ok') b.ln('M-11 -10 l7 2.500 M11 -10 l-7 2.500', 1.800, .95).ln('M-4 4 q4 2 8 0', 1.500, 1).wash('M-3.500 4.500 l1.300 3.400 l1.500 -3 Z M1.500 5 l1.300 3 l1.400 -3.500 Z', CREAM, { line: .9 }); else b.wash(oval(0, 6, 2.800, 3), [350, 46, 30], { line: 1.200 });
  }));
  const stone = (t, ex, shell, z) => keep(['stone', t, ex, shell, z].join(), () => flat(z, 96, 94, 48, 82, 100 + t, b => {
    const S = THEME[Math.max(1, t)].s, H = shell ? [S[0], S[1], S[2] - 4] : [22, 46, 58]; for (const s of [-1, 1]) b.light(-16, 2).wash(`M${s * 8 - 8} -14 H${s * 8 + 9} L${s * 8 + 11} 0 H${s * 8 - 12} Z`, [H[0], H[1], H[2] - 14]);
    b.light(-70, -8).wash('M-33 -14 L-38 -38 L-26 -60 L-4 -70 L22 -64 L37 -42 L34 -16 L18 -8 H-18 Z', H).shade('M12 -68 L22 -64 L37 -42 L34 -16 L18 -8 H4 Q22 -30 12 -68 Z', .28);
    if (shell) { b.ln('M-26 -60 L-14 -52 L-4 -70 M-14 -52 L-20 -42 M22 -64 L18 -50 L37 -42 M18 -50 L26 -34 L34 -16', 1.700, .6).wash('M-30 -59 Q-22 -72 -6 -74 Q2 -78 10 -71 Q2 -66 -4 -67 Q-14 -66 -20 -56 Z', [96, 34, 44], { line: 1.500 }).lift('M-24 -56 L-14 -60 L-15 -54 L-23 -47 Z', .3); } else b.ln('M-20 -56 l5 5 M-8 -62 l3 6 M10 -60 l-1 6 M22 -52 l-6 3 M28 -34 l-6 0 M-32 -30 l6 1', 1.500, .5);
    for (const s of [-1, 1]) b.light(-40, -12).wash(`M${s * 34 - 6} -38 Q${s * 34 + s * 14} -36 ${s * 34 + s * 11} -18 L${s * 34 - s * 3} -14 Q${s * 34 - s * 9} -26 ${s * 34 - 6} -38 Z`, [H[0], H[1], H[2] - 6]);
    b.light(-34, -12).wash('M-29 -32 Q-10 -26 14 -32 Q18 -14 0 -12 Q-24 -11 -29 -32 Z', [350, 40, 24]).wash('M-26 -30.500 l4 9 l5 -7.500 l5 8 l5 -7.500 l5 7.500 l5 -8 l4 7 l4 -10 Q-8 -25 -26 -30.500 Z', CREAM, { line: 1.300 }).wash('M-18 -13.500 l3 -7 l4 6 Z M-8 -12 l3 -7 l4 6.500 Z M3 -12.500 l4 -6 l2 4 Z', CREAM, { line: 1.200 });
    if (ex === 'ko') { cross(b, -19, -43, 4); cross(b, 1, -44, 4); } else { eye(b, -19, -43, 6, -1.600, ex === 'oh'); eye(b, 1, -44, 6, -1.600, ex === 'oh'); if (ex === 'ok') b.ln('M-28 -53 l13 5 M10 -54 l-13 5', 3, 1); }
  }));
  // the mole king
  const king = (ex, z) => keep(['king', ex, z].join(), () => flat(z, 150, 150, 76, 138, 110, b => {
    const F = [262, 14, 34]; b.light(-100, 0).wash('M-10 -92 Q44 -100 56 -40 Q62 -8 54 0 H16 Z', RED).shade('M30 -92 Q58 -70 56 0 H44 Q50 -50 20 -90 Z', .3).strokes('M16 0 H56', 'hsl(44 40% 92%)', 12, 1);
    for (const x of [-20, 18]) b.light(-10, 2).wash(`M${x - 15} 0 Q${x - 16} -11 ${x} -11 Q${x + 14} -11 ${x + 14} 0 Z`, [350, 40, 74]).ln(`M${x - 8} 0 v-5 M${x - 2} 0 v-6 M${x + 4} 0 v-5`, 1.400, .7);
    b.light(-108, -4).wash('M-38 -8 Q-52 -50 -34 -84 Q-18 -108 8 -102 Q38 -94 42 -50 Q44 -20 36 -6 Q0 2 -38 -8 Z', F).shade('M14 -102 Q38 -94 42 -50 Q44 -20 36 -6 L22 -3 Q36 -50 14 -102 Z', .34).wash('M-34 -14 Q-42 -44 -26 -52 Q-6 -56 0 -40 Q4 -16 -4 -6 Q-22 -4 -34 -14 Z', [262, 10, 52], { line: 1.300 }).ln('M-30 -100 l-3 -4 M20 -96 l4 -4 M34 -70 l5 -2 M-6 -30 l3 3 M-20 -26 l3 3 M-12 -16 l3 2', 1.300, .5);
    // snout with whiskers
    b.light(-86, -54).wash('M-26 -86 Q-48 -88 -62 -76 Q-68 -68 -60 -62 Q-42 -54 -24 -60 Z', [262, 12, 46]).light(-84, -66).wash('M-58 -82 Q-72 -84 -71 -73 Q-70 -64 -60 -66 Q-53 -70 -58 -82 Z', [350, 66, 70]).lift(oval(-66, -78, 2.600, 1.800), .8).ln('M-46 -68 l-14 8 M-42 -65 l-9 11 M-48 -72 l-17 1', 1.400, .7);
    if (ex === 'ko') b.wash('M-46 -60 Q-34 -50 -26 -59 Q-28 -48 -38 -49 Q-45 -51 -46 -60 Z', [350, 46, 30], { line: 1.400 }); else b.wash('M-50 -61 Q-36 -52 -24 -60 L-27 -54 Q-38 -49 -50 -61 Z', [350, 46, 30], { line: 1.400 }).wash('M-46 -59 l2 5 l3.500 -3.500 Z M-38 -56.500 l2.500 4.500 l3 -4.500 Z', CREAM, { line: 1 });
    // little round spectacles
    for (const x of [-30, -8]) { b.light(-98, -78).dot(x, -85, 9.500, GOLD).dot(x, -85, 7.200, [196, 44, 88], { line: 1.100 }); if (ex === 'ko') cross(b, x, -85, 3.400); else { b.ink(oval(x - 1.500, -84, ex === 'oh' ? 1.500 : 2.600)); shine(b, x - .6, -85.500, .8); } } b.ln('M-20.500 -85 h3 M1.500 -86 L16 -90', 2, .95); if (ex === 'ok') b.ln('M-41 -98 L-25 -93 M3 -98 L-12 -94', 3, 1);
    // crown and claws
    b.light(-132, -104).wash('M-24 -100 L-32 -124 L-18 -114 L-10 -132 L0 -116 L14 -128 L14 -101 Q-6 -108 -24 -100 Z', GOLD).shade('M4 -118 L14 -128 L14 -101 L2 -103 Z', .24, '190,110,40').dot(-10, -110, 3, RED, { line: 1.200 }).dot(3, -110, 2.300, GEM, { line: 1.100 }).dot(-21, -107, 2.300, GEM, { line: 1.100 });
    for (const [x, y, q] of [[-42, -36, .3], [36, -34, -.3]]) b.tf(x, y, q, 1, 1, () => { b.light(-14, 20).wash('M-12 -10 Q0 -18 12 -10 Q17 4 8 11 H-9 Q-17 4 -12 -10 Z', [350, 44, 74]); for (const k of [-9, -3, 3, 9]) b.wash(`M${k - 3} 8 L${k - 1} 21 L${k + 3} 8 Z`, CREAM, { line: 1.300 }); });
  }));
  const beast = (u, ex, t, z) => u.k === 'assel' ? assel(u.th, ex, Math.floor(t * 9) % 2 && u.go ? 1 : 0, z) : u.k === 'fledermaus' ? bat(u.th, ex, Math.floor(t * 9 + u.p) % 2, z) : u.k === 'steinbeisser' ? stone(u.th, ex, u.shell, z) : king(ex, z);

  // ---- the people. Helmets: 3 is the round one with a brim, like a miner's
  const LOOK = [{ coat: [212, 52, 50], hair: [26, 46, 28], style: 'short', brow: 0 }, { coat: [354, 50, 50], hair: [44, 74, 58], style: 'braid', brow: 0 }, { coat: [140, 34, 42], hair: [16, 62, 40], style: 'wild', beard: 'full', brow: 1 }, { coat: [284, 30, 50], hair: [24, 20, 82], style: 'long', brow: 0 }];
  const SHAPE = [{ shape: 3 }, { shape: 3 }, { shape: 4 }, { shape: 5 }, { shape: 4 }, { shape: 5 }, { shape: 5 }], HELM = [3, 3, 4, 4, 5, 5, 5];
  const man = (m, z) => Figur.kit(LOOK[m.i], m.a ? { ...SHAPE[m.a.t], m: METAL[m.a.t] } : { shape: 0 }, m.a ? HELM[m.a.t] : 0, z);
  const SMITH = { coat: [24, 34, 60], hair: [14, 66, 42], style: 'short', beard: 'long', brow: 1 }, smith = z => Figur.kit(SMITH, { shape: 1 }, -1, z);
  const DEALER = { coat: [44, 60, 52], hair: [28, 30, 36], style: 'short', beard: 'stache', brow: 0 }, dealer = z => Figur.kit(DEALER, { shape: 0 }, 1, z);
  // a head for the lists
  const face = (m, z) => keep(['face', m.i, m.a ? m.a.t : -1, z].join(), () => flat(z, 78, 82, 42, 46, 11, b => { const f = () => Figur.head(b, LOOK[m.i], m.a ? HELM[m.a.t] : 0, 'ok'); m.a ? Figur.metal(METAL[m.a.t], f) : f(); }));

  // ---- scenery
  const cache = new Map(), once = (k, f) => { let v = cache.get(k); if (!v) { if (cache.size > 14) cache.delete(cache.keys().next().value); cache.set(k, v = f()); } return v; };
  // the world above: meadow, mountains, smithy and market stall. The lower edge is torn paper.
  function top(W, H, k, z) {
    return once(['top', W, H, k.toFixed(2), z].join(), () => {
      const b = sheet(W, H, z), r = rng(12), g = b.g, G = H - 16 * k, L = W * .27, R = W * .76, u = k; b.light(0, H); let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'hsl(200 54% 70%)'); q.addColorStop(.7, 'hsl(176 40% 86%)'); g.fillStyle = q; g.fillRect(0, 0, W, H); const p = new Path2D(); p.rect(0, 0, W, H); b.dot(W * .53, H * .27, 15 * u, [46, 86, 76], { line: 1.200 });
      const ridge = (y, a, s, H2, o) => { let d = `M-10 ${H + 10} L-10 ${y}`; for (let x = -10; x < W + 60; x += s) d += ` Q${x + s * .3} ${y - a * (1 + r() * .5)} ${x + s * .55} ${y - a * .9} Q${x + s * .8} ${y - a * .1} ${x + s} ${y + a * .1}`; b.light(y - a * 1.4, H).wash(d + ` V${H + 10} Z`, H2, o); };
      ridge(H * .56, 48 * u, 100 * u, [202, 28, 74], { line: 1.100, rim: .2 }); ridge(H * .72, 24 * u, 82 * u, [168, 26, 64], { line: 1.200, rim: .25 }); for (const [x, y, s] of [[W * .12, H * .16, 1], [W * .88, H * .13, .8]]) b.light(y - 14 * u, y + 6 * u).wash(`M${x - 24 * s * u} ${y} Q${x - 27 * s * u} ${y - 9 * s * u} ${x - 13 * s * u} ${y - 9 * s * u} Q${x - 7 * s * u} ${y - 18 * s * u} ${x + 4 * s * u} ${y - 11 * s * u} Q${x + 19 * s * u} ${y - 14 * s * u} ${x + 24 * s * u} ${y} Z`, [44, 20, 97], { line: 1.100, rim: .1 });
      b.light(G - 20 * u, H).wash(`M-10 ${G - 13 * u} Q${W * .3} ${G - 20 * u} ${W * .55} ${G - 12 * u} Q${W * .8} ${G - 19 * u} ${W + 10} ${G - 11 * u} V${H + 10} H-10 Z`, [98, 42, 56], { line: 1.400 }); for (let i = 0; i < W / 16; i++) { const x = r() * W, y = G - 8 * u + r() * 12 * u; b.ln(`M${x} ${y} l-2 -5 M${x} ${y} l2.500 -5`, 1.100, .5); }
      // smithy
      const hx = L - 6 * u; b.light(G - 96 * u, G).wash(`M${hx - 50 * u} ${G - 4 * u} V${G - 104 * u} H${hx - 34 * u} V${G - 4 * u} Z`, [18, 14, 58]).ln(`M${hx - 50 * u} ${G - 88 * u} h${16 * u} M${hx - 50 * u} ${G - 72 * u} h${16 * u} M${hx - 42 * u} ${G - 88 * u} v${16 * u} M${hx - 45 * u} ${G - 104 * u} v${16 * u}`, 1.200, .5).wash(`M${hx - 53 * u} ${G - 104 * u} h${22 * u} v${-6 * u} h${-22 * u} Z`, [18, 12, 46], { line: 1.400 });
      b.light(G - 60 * u, G).wash(`M${hx - 36 * u} ${G - 58 * u} H${hx + 50 * u} V${G} H${hx - 36 * u} Z`, [20, 26, 27], { line: 1.400 }); q = g.createRadialGradient(hx - 16 * u, G - 24 * u, 3, hx - 16 * u, G - 24 * u, 46 * u); q.addColorStop(0, 'rgba(255,190,90,.95)'); q.addColorStop(.4, 'rgba(236,120,50,.55)'); q.addColorStop(1, 'rgba(236,120,50,0)'); b.into(() => { g.fillStyle = q; g.fillRect(hx - 60 * u, G - 80 * u, 120 * u, 90 * u); });
      b.light(G - 32 * u, G).wash(`M${hx - 34 * u} ${G} V${G - 24 * u} H${hx - 4 * u} V${G} Z`, [16, 16, 48], { line: 1.400 }).wash(`M${hx - 29 * u} ${G - 6 * u} V${G - 13 * u} Q${hx - 19 * u} ${G - 24 * u} ${hx - 9 * u} ${G - 13 * u} V${G - 6 * u} Z`, [28, 94, 58], { line: 1.300 });
      b.light(G - 62 * u, G); for (const x of [hx - 38 * u, hx + 47 * u]) b.wash(`M${x} ${G + 1 * u} V${G - 60 * u} h${6 * u} V${G + 1 * u} Z`, WOOD, { line: 1.400 }); b.light(G - 92 * u, G - 52 * u).wash(`M${hx - 50 * u} ${G - 52 * u} L${hx - 34 * u} ${G - 88 * u} H${hx + 46 * u} L${hx + 64 * u} ${G - 52 * u} Z`, [10, 50, 48]).shade(`M${hx - 50 * u} ${G - 60 * u} H${hx + 62 * u} V${G - 50 * u} H${hx - 50 * u} Z`, .26); for (let j = 0; j < 3; j++) b.ln(`M${hx - (39 + j * 4) * u} ${G - (78 - j * 9) * u} H${hx + (51 + j * 4) * u}`, 1.200, .5); for (let j = 0; j < 3; j++) for (let x = -34 + j * 5; x < 48; x += 14) b.ln(`M${hx + x * u} ${G - (87 - j * 9) * u} v${9 * u}`, 1.100, .4);
      // anvil on its block
      const ax = hx + 28 * u; b.light(G - 28 * u, G).wash(`M${ax - 11 * u} ${G + 2 * u} L${ax - 9 * u} ${G - 13 * u} H${ax + 9 * u} L${ax + 11 * u} ${G + 2 * u} Z`, WOOD, { line: 1.400 }).wash(`M${ax - 7 * u} ${G - 13 * u} Q${ax - 4 * u} ${G - 18 * u} ${ax - 8 * u} ${G - 21 * u} Q${ax - 18 * u} ${G - 22 * u} ${ax - 21 * u} ${G - 28 * u} H${ax + 17 * u} Q${ax + 16 * u} ${G - 22 * u} ${ax + 7 * u} ${G - 21 * u} Q${ax + 4 * u} ${G - 18 * u} ${ax + 8 * u} ${G - 13 * u} Z`, [214, 10, 46], { line: 1.500 }).lift(`M${ax - 17 * u} ${G - 27 * u} H${ax + 14 * u} v${2 * u} H${ax - 15 * u} Z`, .5);
      // stall: posts and awning
      b.light(G - 74 * u, G); for (const x of [R - 40 * u, R + 35 * u]) b.wash(`M${x} ${G + 1 * u} V${G - 64 * u} h${5 * u} V${G + 1 * u} Z`, WOOD, { line: 1.400 });
      const S = finish(b, { amp: 1.100, seed: 4, wet: 1 }); return { c: tear(S, W, H, z), G, L, R, ax, hx, k };
    });
  }
  const awning = (k, z) => keep(['awning', z].join(), () => flat(z, 118, 40, 59, 34, 55, b => { b.light(-30, 0).wash('M-44 -26 H44 L52 -6 H-52 Z', CREAM); for (let i = 0; i < 4; i++) { const a = -44 + i * 22, c = -52 + i * 26; b.wash(`M${a} -26 h11 L${c + 13} -6 h-13 Z`, [354, 58, 54], { line: 1.200 }); } for (let i = 0; i < 8; i++) b.wash(`M${-52 + i * 13} -7 h13 q0 8 -6.500 8 q-6.500 0 -6.500 -8 Z`, i % 2 ? CREAM : [354, 58, 54], { line: 1.300 }); }));
  const counter = z => keep('counter' + z, () => flat(z, 96, 46, 48, 38, 56, b => { b.light(-30, 0).wash('M-40 0 V-24 H40 V0 Z', [30, 46, 54]).ln('M-24 -24 V0 M-8 -24 V0 M8 -24 V0 M24 -24 V0', 1.200, .5).wash('M-44 -30 H44 V-23 H-44 Z', [32, 46, 62], { line: 1.500 }); }));
  // a torn lower edge with a strip of bare paper
  function tear(S, W, H, z) {
    const c = canvas(S.width, S.height + 14 * z), g = c.getContext('2d'), r = rng(8), P = [], Q = []; for (let x = -4; x <= W + 6; x += 5) { const y = H - 6 + Math.sin(x * .021) * 2.500 + r() * 2.600; P.push([x, y]); Q.push([x, y + 3 + r() * 3]); }
    const path = L => { g.beginPath(); g.moveTo(-10, -10); g.lineTo(W + 10, -10); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i][0], L[i][1]); g.closePath(); }; g.scale(z, z); g.save(); g.shadowColor = 'rgba(40,24,40,.55)'; g.shadowBlur = 7 * z; g.shadowOffsetY = 3 * z; g.fillStyle = '#fffdf4'; path(Q); g.fill(); g.restore(); path(P); g.clip(); g.drawImage(S, -3, -3, W + 6, H + 5); return c;
  }
  /* the mine: tunnel above, the hollow for the blocks below. B: { x, w } of the block field */
  function mine(W, tun, H, B, k, th, z) {
    return once(['mine', W, tun, H, k.toFixed(2), th, z].join(), () => {
      const b = sheet(W, H, z), T = THEME[th], r = rng(30 + th), g = b.g, u = k; b.light(0, H).wash(`M-10 -10 H${W + 10} V${H + 10} H-10 Z`, [T.e[0], T.e[1], T.e[2] - 6], { line: 0 });
      // stones in the back wall and beside the field
      const pebble = (x, y, a, H2) => { const w = a * (1 + r() * .7), h = a * (.6 + r() * .4); b.light(y - h, y + h).wash(`M${x - w} ${y + h * .2} Q${x - w} ${y - h} ${x - w * .1} ${y - h} Q${x + w} ${y - h * .9} ${x + w} ${y} Q${x + w * .8} ${y + h} ${x} ${y + h} Q${x - w * .9} ${y + h} ${x - w} ${y + h * .2} Z`, H2, { line: 1.200, rim: .25 }); };
      for (let i = 0; i < W * H / 2100; i++) { const x = r() * W, y = r() * H; if (y > tun - 6 && x > B.x - 12 && x < B.x + B.w + 12) continue; pebble(x, y, (5 + r() * 9) * u, r() < .6 ? [T.e[0], T.e[1] - 4, T.e[2] + (r() < .5 ? 5 : -10)] : [T.s[0], T.s[1], T.s[2] - 4]); }
      // the tunnel is a hollow, lighter in the middle
      const f = tun - 14 * u, c = 20 * u; let d = `M-10 ${c}`; for (let x = 0; x < W + 40; x += 34 * u) d += ` q${17 * u} ${(r() - .5) * 13 * u} ${34 * u} ${(r() - .5) * 5 * u}`; d += ` V${f} H-10 Z`; b.light(0, tun).wash(d, [T.d[0], T.d[1], T.d[2] + 11], { line: 1.600 }); let q = g.createRadialGradient(W * .42, tun * .5, 10, W * .42, tun * .5, Math.max(W * .5, 160)); q.addColorStop(0, `hsl(${T.d[0] + 10} ${T.d[1] + 14}% ${T.d[2] + 34}% / .95)`); q.addColorStop(.6, `hsl(${T.d[0] + 6} ${T.d[1] + 8}% ${T.d[2] + 20}% / .55)`); q.addColorStop(1, `hsl(${T.d[0]} ${T.d[1]}% ${T.d[2]}% / .25)`); b.into(() => { g.fillStyle = q; g.fillRect(0, 0, W, tun); });
      for (let i = 0; i < W / 22; i++) { const x = r() * W, y = c + 14 * u + r() * (f - c - 24 * u); b.ln(`M${x} ${y} q${8 * u} ${-4 * u} ${15 * u} ${2 * u}`, 1.200, .3); }
      // where they come from
      b.light(f - 104 * u, f).wash(`M${W + 10} ${f} H${W - 40 * u} Q${W - 58 * u} ${f - 40 * u} ${W - 44 * u} ${f - 80 * u} Q${W - 22 * u} ${f - 108 * u} ${W + 10} ${f - 102 * u} Z`, [T.d[0], T.d[1], 11], { line: 1.800 }); for (const [x, y, a] of [[-43, -8, 9], [-53, -26, 8], [-55, -46, 7], [-49, -66, 9], [-38, -84, 8], [-22, -98, 8]]) pebble(W + x * u, f + y * u, a * u, [T.s[0], T.s[1], T.s[2] + 4]);
      // props
      for (const x of [W * .3]) { b.light(c, f).wash(`M${x - 5 * u} ${c + 2 * u} h${10 * u} V${f} h${-10 * u} Z`, WOOD).ln(`M${x - 1 * u} ${c + 16 * u} V${f - 12 * u}`, 1.100, .4).light(c - 6 * u, c + 8 * u).wash(`M${x - 58 * u} ${c - 6 * u} H${x + 58 * u} V${c + 6 * u} H${x - 58 * u} Z`, [28, 44, 50]).ln(`M${x - 50 * u} ${c} H${x + 40 * u}`, 1.100, .4).wash(`M${x + 5 * u} ${c + 30 * u} L${x + 28 * u} ${c + 6 * u} h${-9 * u} L${x + 5 * u} ${c + 20 * u} Z M${x - 5 * u} ${c + 30 * u} L${x - 28 * u} ${c + 6 * u} h${9 * u} L${x - 5 * u} ${c + 20 * u} Z`, WOOD, { line: 1.300 }); }
      // floor and rails
      b.light(f, tun).wash(`M-10 ${f} Q${W * .3} ${f - 3 * u} ${W * .6} ${f + 1 * u} T${W + 10} ${f} V${tun} H-10 Z`, [T.e[0], T.e[1], T.e[2] + 8], { line: 1.700 }); for (let x = 6; x < W; x += 19 * u) b.wash(`M${x} ${f + 4 * u} h${11 * u} v${4 * u} h${-11 * u} Z`, WOOD, { line: 1 }); b.wash(`M-10 ${f + 2.200 * u} H${W + 10} v${2.800 * u} H-10 Z`, IRON, { line: 1.200 });
      // the hollow behind the blocks
      b.light(tun, H).wash(`M${B.x - 7} ${tun - 1} H${B.x + B.w + 7} V${H - 7} Q${B.x + B.w / 2} ${H - 3} ${B.x - 7} ${H - 7} Z`, [T.d[0], T.d[1], T.d[2] - 6], { line: 2, rim: .5 }); b.into(() => { for (let i = 0; i < 60; i++) { g.fillStyle = `hsl(${T.d[0]} ${T.d[1]}% ${T.d[2] + 7}% / .5)`; g.beginPath(); g.ellipse(B.x + r() * B.w, tun + r() * (H - tun), 3 + r() * 9, 2 + r() * 5, r() * 3, 0, TAU); g.fill(); } });
      return { c: finish(b, { amp: 1.200, seed: 6 + th, wet: 1.100 }), f, ceil: c };
    });
  }
  // inside the smithy: anvil from close by. Origin of the anvil: middle of its face
  const anvil = z => keep('anvil' + z, () => part(z, 250, 150, 130, 14, 57, b => { b.light(60, 130).wash('M-52 134 L-44 66 H44 L52 134 Z', WOOD, { line: 2.400 }).shade('M14 66 H44 L52 134 H24 Z', .28).ln('M-22 68 L-26 132 M2 68 V132 M24 68 L28 132', 1.500, .5).wash('M-49 82 H49 L51 94 H-51 Z', IRON, { line: 2 }).light(0, 70).wash('M-34 70 Q-20 52 -34 36 Q-78 34 -118 6 Q-120 0 -112 0 H98 Q104 0 102 8 Q92 32 42 36 Q26 52 38 70 Z', [214, 10, 48], { line: 2.600 }).shade('M-118 6 Q-78 34 -34 36 Q-20 52 -34 70 H38 Q26 52 42 36 Q92 32 102 8 Q40 26 -118 6 Z', .3).lift('M-104 2.500 H94 V6.500 H-98 Z', .5); }));
  function room(W, H, y, k, z) {
    return once(['room', W, H, z].join(), () => { const b = sheet(W, H, z), r = rng(7), g = b.g, fl = y + 116 * k, bw = 46, bh = 25; b.light(0, H).wash(`M-10 -10 H${W + 10} V${fl + 6} H-10 Z`, [24, 16, 48], { line: 0 });
      for (let yy = fl - bh, j = 0; yy > -bh; yy -= bh, j++) for (let x = -bw * (j % 2 ? .5 : 0) - 4; x < W + bw; x += bw) { const w = bw * (.9 + r() * .06), h = bh * .86; b.wash(`M${x + 4} ${yy} H${x + w - 4} Q${x + w} ${yy + h * .5} ${x + w - 4} ${yy + h} H${x + 4} Q${x} ${yy + h * .5} ${x + 4} ${yy} Z`, [22 + r() * 14, 12 + r() * 8, 46 + r() * 12], { line: 1.100, rim: .24 }); }
      const q = g.createRadialGradient(W * .5, y - 20, 20, W * .5, y - 20, Math.max(W, H * .6) * .62); q.addColorStop(0, 'rgba(255,186,96,.68)'); q.addColorStop(.45, 'rgba(226,120,60,.26)'); q.addColorStop(1, 'rgba(44,22,44,.58)'); g.fillStyle = q; g.fillRect(0, 0, W, fl + 6);
      b.light(fl, H).wash(`M-10 ${fl} H${W + 10} V${H + 10} H-10 Z`, [26, 30, 38], { line: 1.800 }); for (let yy = fl + 20, j = 0; yy < H; yy += 24 + j * 5, j++) b.ln(`M-5 ${yy} H${W + 5}`, 1.500, .5); return finish(b, { amp: 1.300, seed: 4, wet: 1 }); });
  }
  // for buttons and lists
  const urls = new Map(); function url(s, w = 0) { let u = urls.get(s); if (!u) { u = s.c.toDataURL(); urls.set(s, u); } return u; }
  return { THEME, METAL, hand, block, vein, ore, gem, coin, pick, hammer, drop, lamp, cart, blade, item, beast, assel, bat, stone, king, man, smith, dealer, face, top, awning, counter, mine, anvil, room, url, put };
})();
