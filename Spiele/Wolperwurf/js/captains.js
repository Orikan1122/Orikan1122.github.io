'use strict';
/* Wolperwurf: the captains, taken from Wolperlings. Four people from the valleys, painted like everything else. Feet stand at y 20, the figure is about 70 high. */
const Captains = (() => {
  const SKIN = [24, 62, 82], BOOT = [22, 38, 28], TAU = Math.PI * 2;
  const COLOR = { ladina: [142, 36, 42], gion: [218, 52, 50], mena: [22, 74, 58], curdin: [32, 34, 48] };
  const boots = (b, H = BOOT, x = 6) => { for (const k of [-1, 1]) b.wash(`M${k * x - 4} 8 H${k * x + 4} V15 Q${k * x + 8 * (k > 0 ? 1 : .55)} 16 ${k * x + 7 * (k > 0 ? 1 : .6)} 20 H${k * x - 7 * (k < 0 ? 1 : .6)} Q${k * x - 8 * (k < 0 ? 1 : .55)} 16 ${k * x - 4} 15 Z`, H, { line: 1.2 }); };
  const hand = (b, x, y, r = 3.4) => b.dot(x, y, r, SKIN, { line: 1.1 });
  // the round head with its face; `o.old` gives small wrinkles, `o.wink` a merry eye
  function head(b, y, o = {}) {
    b.wash(`M-13 ${y} Q-14 ${y - 14} 0 ${y - 15} Q14 ${y - 14} 13 ${y} Q12 ${y + 12} 0 ${y + 13} Q-12 ${y + 12} -13 ${y} Z`, o.skin || SKIN).shade(`M6 ${y - 16} Q17 ${y - 6} 13 ${y + 6} Q9 ${y + 13} 0 ${y + 14} Q12 ${y} 6 ${y - 16} Z`, .16);
    for (const x of [-8, 8]) b.glaze(`M${x - 3.4} ${y + 4.500} a3.400 2.300 0 1 0 6.800 0 a3.400 2.300 0 1 0 -6.800 0 Z`, 'rgba(236,104,96,.5)');
    if (o.spots) b.ink(`M-7 ${y + 2.800} h.9 v.8 h-.9 Z M-4.800 ${y + 3.900} h.9 v.8 h-.9 Z M5 ${y + 2.800} h.9 v.8 h-.9 Z M7.400 ${y + 3.900} h.9 v.8 h-.9 Z`, .55);
    for (const x of [-5, 5]) if (o.wink && x > 0) b.ln(`M${x - 2.600} ${y + .4} q2.600 -3 5.200 0`, 1.700, 1); else { b.ink(`M${x - 1.900} ${y - .2} a1.900 2.700 0 1 0 3.800 0 a1.900 2.700 0 1 0 -3.800 0 Z`); b.l.save(); b.l.globalCompositeOperation = 'destination-out'; b.l.beginPath(); b.l.arc(x + .7, y - 1.200, .85, 0, TAU); b.l.fill(); b.l.restore(); b.g.fillStyle = '#fffdf6'; b.g.beginPath(); b.g.arc(x + .7, y - 1.200, .95, 0, TAU); b.g.fill(); }
    b.ln(`M-7.400 ${y - 4.800 - (o.brow || 0)} q2.400 -1.600 4.800 -.4 M7.400 ${y - 4.800 - (o.brow || 0)} q-2.400 -1.600 -4.800 -.4`, 1.300, .8).ln(`M-.8 ${y + 2.600} q1.200 1.400 2.200 0`, 1.100, .7); if (!o.mouthless) b.ln(`M-3.200 ${y + 6} q3.200 3 6.600 0`, 1.400, .95);
  }
  const WHO = {
    // The scout: a green hooded cape, a long braid, a staff and a spyglass
    ladina(b) {
      const G = COLOR.ladina, H = [20, 46, 30]; b.wash('M17 20 L15 -46 h2.800 L20 20 Z', [30, 40, 46], { line: 1.100 }).wash('M12 -46 Q16 -54 21 -46 Q17 -42 12 -46 Z', [46, 80, 62], { line: 1 });
      boots(b); b.wash('M-10 -14 Q0 -19 10 -14 L13 10 Q0 14 -13 10 Z', [38, 40, 82]).strokes('M-11 4 Q0 8 12 4', 'hsl(22 46% 34%)', 3, .9);
      b.wash('M-12 -18 Q-22 -4 -21 11 Q-14 15 -9 11 Q-9 -4 -3 -15 Z', G).shade('M-9 -14 Q-12 0 -10 14 L-6 12 V-14 Z', .3).wash('M12 -18 Q21 -5 20 9 Q14 13 9 10 Q9 -4 3 -15 Z', G).shade('M14 -14 Q22 0 21 12 L14 13 Q16 0 14 -14 Z', .3).wash('M-13 -18 Q0 -9 13 -18 L10 -11 Q0 -4 -10 -11 Z', G, { line: 1.200 }).dot(0, -9.500, 2.300, [46, 84, 60], { line: .9 }); hand(b, 17, -5);
      b.wash('M-15 -20 Q-20 -8 -16 3 Q-13 6 -11 2 Q-14 -8 -9 -18 Z', H).ln('M-17 -14 q3 2 6 0 M-18 -8 q3 2 5 0 M-17 -2 q2 2 5 0', 1, .6).wash('M-16 2 h4.600 v3 h-4.600 Z', [352, 62, 56], { line: .9 });
      b.wash('M-17 -26 Q-20 -50 0 -51 Q20 -50 17 -26 Q14 -14 0 -15 Q-14 -14 -17 -26 Z', G).shade('M6 -52 Q22 -46 18 -24 Q14 -16 8 -16 Q16 -30 6 -52 Z', .28); head(b, -30, { brow: .3 });
      b.wash('M-13.500 -31 Q-14 -46 0 -46 Q14 -46 13.500 -31 Q9 -40 2 -41 Q-4 -34 -13.500 -31 Z', H, { line: 1.200 }).wash('M-16 -27 Q-18 -48 0 -49 Q18 -48 16 -27 Q15 -43 0 -45 Q-15 -43 -16 -27 Z', G, { line: 1.200 });
      b.tf(-15, 4, -.5, 1, 1, () => b.wash('M-3 -5 H3 V7 H-3 Z', [40, 60, 46], { line: 1.100 }).wash('M-4 6 H4 V9 H-4 Z', [46, 84, 62], { line: 1 })); hand(b, -14, 5, 3.200);
    },
    // The field commander: blue coat with golden braid, a grand moustache and a plumed hat
    gion(b) {
      const C = COLOR.gion, Y = [44, 86, 60], H = [16, 52, 38]; b.wash('M-21 -52 L-19 20 h-2.600 L-23.500 -52 Z', [28, 40, 42], { line: 1.100 }).wash('M-22 -52 Q-38 -58 -44 -48 Q-38 -46 -42 -36 Q-34 -40 -22 -34 Z', Y, { line: 1.200 }).strokes('M-40 -46 Q-32 -50 -22 -44', 'hsl(218 52% 44%)', 2.200, .9);
      boots(b, [230, 20, 22], 7); b.wash('M-13 0 H13 L12 11 H1 L0 5 L-1 11 H-12 Z', [38, 30, 86], { line: 1.200 });
      b.wash('M-14 -18 Q0 -23 14 -18 Q19 -6 17 6 Q0 11 -17 6 Q-19 -6 -14 -18 Z', C).shade('M5 -20 H20 V10 H4 Q10 -6 5 -20 Z', .3).wash('M-5 -19 H5 L4 7 Q0 9 -4 7 Z', [38, 40, 90], { line: 1 }).strokes('M-5 -13 H5 M-5 -7 H5 M-5 -1 H5', 'hsl(44 86% 50%)', 1.900, 1).wash('M-18 0 Q0 5 18 0 L17.500 4.500 Q0 9.500 -17.500 4.500 Z', [22, 46, 30], { line: 1 }).wash('M-3 1.600 h6 v5 h-6 Z', Y, { line: 1 });
      for (const k of [-1, 1]) b.wash(`M${k * 11} -20 Q${k * 21} -21 ${k * 21} -13 Q${k * 16} -11 ${k * 10} -14 Z`, Y, { line: 1.100 }).ln(`M${k * 13} -13 v3 M${k * 16} -12.500 v3 M${k * 19} -13 v3`, 1.100, .7);
      b.wash('M-19 -13 Q-26 -9 -23 -2 L-18 -3 Q-19 -8 -14 -11 Z', C, { line: 1.200 }); hand(b, -20.500, -1); b.wash('M19 -13 Q25 -4 19 3 L14.500 0 Q18 -5 14 -11 Z', C, { line: 1.200 }); hand(b, 16.500, 2.600);
      head(b, -31, { mouthless: true, brow: 0 }); b.wash('M0 -26 Q-6 -31 -11 -25 Q-16 -21 -19 -26 Q-18 -17 -9 -19 Q-3 -20 0 -23 Q3 -20 9 -19 Q18 -17 19 -26 Q16 -21 11 -25 Q6 -31 0 -26 Z', H, { line: 1.200 }).wash('M-13.500 -31 Q-15 -38 -12 -42 L-9 -37 Z', H, { line: 1 }).wash('M13.500 -31 Q15 -38 12 -42 L9 -37 Z', H, { line: 1 });
      b.wash('M9 -52 Q14 -72 30 -68 Q34 -60 24 -54 Q17 -50 11 -47 Z', [352, 66, 58]).strokes('M12 -50 Q19 -62 29 -65 M16 -53 l2 -9 M21 -56 l5 -6', 'hsl(352 60% 40%)', 1, .7).wash('M-22 -39 Q-26 -45 -14 -46 Q-13 -59 0 -59 Q13 -59 14 -46 Q26 -45 22 -39 Q0 -45 -22 -39 Z', [222, 44, 32]).shade('M4 -60 Q15 -56 15 -45 L24 -44 L22 -38 Q12 -43 4 -43 Z', .3).strokes('M-14 -47 Q0 -51 14 -47', 'hsl(44 86% 56%)', 2.800, 1).dot(9, -49, 2.600, Y, { line: 1 });
    },
    // The catcher: orange headscarf, freckles, a big net over the shoulder
    mena(b) {
      const T = [176, 44, 44], O = COLOR.mena, H = [12, 60, 36]; b.wash('M22 18 L-16 -46 l2.600 -1.600 L25 16 Z', [32, 46, 50], { line: 1.100 }).wash('M-14 -46 Q-20 -64 -36 -58 Q-46 -50 -38 -40 Q-26 -30 -14 -46 Z', 'rgba(255,252,240,.72)', { line: 1.700, rim: .1 }).ln('M-18 -56 L-34 -38 M-25 -60 L-39 -45 M-13 -50 L-27 -36 M-42 -50 L-24 -36 M-37 -57 L-17 -42 M-29 -60 L-14 -49', .9, .7);
      boots(b, [26, 46, 34]); b.wash('M-12 0 Q0 -3 12 0 L12 11 H2 L0 6 L-2 11 H-12 Z', [34, 34, 46], { line: 1.200 }).wash('M-12 -18 Q0 -22 12 -18 Q16 -8 14 3 Q0 7 -14 3 Q-16 -8 -12 -18 Z', T).shade('M4 -20 H17 V6 H4 Q9 -8 4 -20 Z', .28).strokes('M-10 -19 L11 2', 'hsl(26 50% 34%)', 3.600, .95).wash('M9 -2 h10 v9 q-5 2.500 -10 0 Z', [28, 52, 44], { line: 1.200 }).ln('M9 1.500 h10', 1, .8).dot(14, 2.600, 1.200, [46, 84, 62], { line: .8 });
      b.wash('M-13 -17 Q-22 -13 -20 -4 L-15 -4 Q-16 -10 -10 -12 Z', T, { line: 1.200 }); hand(b, -17, -2.500); b.wash('M13 -17 Q21 -13 19 -5 Q15 -3 13 -6 Q14 -10 9 -13 Z', T, { line: 1.200 }); hand(b, 13.500, 1.500, 0.1); hand(b, 15, -4.500);
      b.wash('M-15 -30 Q-20 -18 -15 -12 Q-9 -14 -10 -24 Z', H, { line: 1.200 }).wash('M15 -30 Q20 -18 15 -12 Q9 -14 10 -24 Z', H, { line: 1.200 }); head(b, -31, { spots: true, wink: true, brow: .5 });
      b.wash('M-13.500 -30 Q-14 -40 -8 -43 Q4 -45 13.500 -30 Q12 -42 4 -44 H-6 Q-13 -42 -13.500 -30 Z', H, { line: 1.100 }).wash('M-15 -36 Q-15 -52 1 -52 Q16 -51 15 -35 Q0 -46 -15 -36 Z', O).shade('M6 -53 Q18 -48 16 -34 Q12 -40 6 -42 Z', .28); for (const [x, y] of [[-8, -45], [-1, -48], [6, -46], [-11, -40], [11, -41]]) b.dot(x, y, 1.250, [44, 60, 92], { line: 0, rim: 0 }); b.wash('M13 -41 Q22 -48 24 -41 Q21 -38 25 -33 Q18 -32 13 -38 Z', O, { line: 1.100 });
    },
    // The herdsman: white beard, felt hat, a loden cape and his crook, and a lamb that never leaves him
    curdin(b) {
      const L = COLOR.curdin, W = [36, 14, 94]; b.ln('M20 20 V-44 Q20 -55 11 -54 Q4 -52 7 -45', 4.200, 1); b.g.strokeStyle = 'hsl(30 46% 46%)'; b.g.lineWidth = 2.800; b.g.stroke(new Path2D('M20 20 V-44 Q20 -55 11 -54 Q4 -52 7 -45')); b.l.save(); b.l.globalCompositeOperation = 'destination-out'; b.l.lineWidth = 2; b.l.stroke(new Path2D('M20 20 V-44 Q20 -55 11 -54 Q4 -52 7 -45')); b.l.restore();
      boots(b, [24, 40, 30], 6.500); b.wash('M-11 -19 Q0 -23 11 -19 Q20 -4 19 11 Q0 17 -19 11 Q-20 -4 -11 -19 Z', L).shade('M5 -21 H14 Q23 0 21 16 H5 Q12 -4 5 -21 Z', .3).ln('M0 -10 V14', 1.200, .7).strokes('M-18 7 Q0 13 18 7', 'hsl(352 50% 50%)', 2.200, .85); for (const y of [-3, 3]) b.wash(`M-3 ${y} h6 v2.200 h-6 Z`, [34, 20, 80], { line: .9 }); hand(b, 18.500, -7);
      head(b, -31, { mouthless: true, brow: .6 }); b.wash('M-14 -30 Q-16 -15 -7 -9 Q0 -3 7 -9 Q16 -15 14 -30 Q11 -22 5 -24 Q0 -26 -5 -24 Q-11 -22 -14 -30 Z', W).shade('M4 -24 Q12 -22 14 -30 Q17 -14 7 -8 Q2 -4 0 -5 Q8 -12 4 -24 Z', .2).strokes('M-9 -19 q1 5 4 8 M-2 -19 q0 6 2 10 M6 -20 q0 5 -2 9', 'hsl(230 14% 72%)', 1.100, .9).ln('M-2.800 -21.500 q2.800 2.400 5.600 0', 1.400, .9).wash('M0 -25.500 Q-5 -28 -9 -23 Q-4 -21.500 0 -24 Q4 -21.500 9 -23 Q5 -28 0 -25.500 Z', W, { line: 1 });
      b.wash('M-22 -37 Q-24 -42 -13 -43 Q-13 -57 -1 -56 Q12 -57 13 -43 Q24 -42 22 -37 Q0 -43 -22 -37 Z', [36, 22, 42]).shade('M4 -58 Q14 -54 14 -43 L25 -42 L22 -36 Q12 -40 4 -41 Z', .3).strokes('M-13 -44 Q0 -48 13 -44', 'hsl(352 56% 48%)', 2.600, .95).wash('M-12 -44 Q-20 -52 -17 -60 Q-9 -55 -9 -46 Z', [150, 34, 46], { line: 1 });
      // the lamb
      b.ln('M-24 12 V20 M-13 12 V20 M-20 13 V20 M-16 13 V20', 2, .95).wash('M-29 6 Q-31 -1 -25 -2 Q-22 -6 -18 -3 Q-13 -6 -11 -1 Q-6 1 -8 7 Q-9 13 -15 12 Q-20 15 -24 12 Q-29 12 -29 6 Z', W).ln('M-24 3 q2 2 4 0 M-17 6 q2 2 4 0 M-19 0 q2 2 4 0', 1, .55).wash('M-35 0 Q-36 -8 -30 -8 Q-24 -8 -24 -1 Q-25 5 -30 5 Q-34 5 -35 0 Z', [26, 30, 34], { line: 1.100 }).wash('M-25 -6 Q-19 -8 -18 -4 Q-21 -2 -25 -3 Z', [26, 30, 34], { line: 1 }); b.g.fillStyle = '#fffdf6'; for (const x of [-32, -28.500]) { b.g.beginPath(); b.g.arc(x, -2, 1, 0, TAU); b.g.fill(); }
    },
  };
  return { WHO, COLOR, draw: (b, k) => WHO[k](b) };
})();
if (typeof module !== 'undefined') module.exports = Captains;
