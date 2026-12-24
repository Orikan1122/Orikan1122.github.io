'use strict';
/* Kritzelritter: the griffin, the second wild creature. He nests on the windmill of Pfannental and can fly.
   Same points as the boar: knB and ebF carry the eagle's feet, knF and ebB the lion's paws, tip is the tail. His wings are moved by the clock. */
(() => {
  const B2 = typeof Body !== 'undefined' ? Body : require('./body.js'), Be = typeof Beasts !== 'undefined' ? Beasts : require('./beasts.js'), { frame, mid } = Be, WL = 44;
  const DIM = { rig: 'greif', neck: 24.5, back: 24.6, armF: 12.2, armB: 11, leg: 11.6, sw: 21, min: 36, reach: 38, rad: { head: 12, chest: 14, hip: 13 }, sock: { knB: ['c', -3, 12], ebF: ['c', -8, 11], knF: ['h', 1, 9], ebB: ['h', -5, 9], tl: ['h', 13, -5] } };
  const GUARD = { ruhe: { n: '' }, offen: { n: 'Ohne Deckung' }, schirm: { n: 'Flügel vorn', ly: -96 }, haube: { n: 'Flügel als Dach', ly: -100 }, flug: { n: 'Er fliegt! Lücken wandern', ly: -118, up: 25, drift: 1 }, hacken: { n: 'Schnabel voran', ly: -86 }, krallen: { n: 'Krallen voran', ly: -104 } };
  const flying = b => b.hold === 'flug' && !b.act || b.act || b.trot;
  function pose(b) {
    const T = b.tg, d = b.dir, k = b.k, A = b.act, t = b.t, X = b.x, H = A ? '' : b.hold, lost = b.lost || {}, win = b.mood === 'win', air = flying(b), br = Math.sin(t * 2.4) * .8, beat = air ? Math.sin(t * 11 + .6) * 2.4 : 0;
    const jump = A && A.pt ? Math.max(-34, Math.min(0, (A.pt.y / k + 60) * .8)) : win ? -8 - Math.abs(Math.sin(t * 5)) * 12 : 0, dip = A && A.pt ? Math.max(0, Math.min(16, (A.pt.y / k + 44) * .5)) : 0, Y = b.lift + (jump + beat - (b.rise || 0)) * k, set = (n, x, y, ks = 300, c = 17) => { T[n] = { x: X + x * d * k, y: Y + y * k, k: ks, c }; };
    const sink = (lost.legF ? 1.5 : 0) + (lost.legB ? 1.5 : 0), P = H === 'krallen' ? [0, -47, -14, -27, 10, -69] : H === 'hacken' ? [9, -33, -15, -31, 31, -43] : H === 'haube' ? [8, -33, -16, -30, 28, -47] : [7, -37 + dip, -17, -31 + dip * .4, 19 + dip * .5, -60 + dip * 1.4];
    set('chest', P[0], P[1] + br + sink, 380, 20); set('hip', P[2], P[3] + br * .5 + sink, 380, 20); set('head', P[4] + Math.sin(t * 1.3) * .8, P[5] + br * 1.4 + sink, 290, 15);
    const foot = (kn, ft, x, ph, front) => { if (air) { const w = Math.sin(t * 7 + ph) * 2; set(kn, x + (front ? 6 : -4), -13 + w * .4); set(ft, x + (front ? 9 : -8), -3 + w, 420, 26); } else { set(kn, x + (front ? 2.5 : -2.5), -12); set(ft, x, 0, 600, 34); } };
    foot('knB', 'ftB', 12, 0, true); foot('ebF', 'haF', 4, 1.6, true); foot('knF', 'ftF', -17, 2.4, false); foot('ebB', 'haB', -10, .8, false);
    if (H === 'krallen') { const w = Math.sin(t * 9) * 3; set('knB', 13, -44 + w, 420, 26); set('ftB', 24, -50 + w, 700, 36); set('ebF', 10, -52 - w, 420, 26); set('haF', 22, -62 - w, 700, 36); }
    set('tip', -37, -42 + Math.sin(t * 3.1) * 5, 190, 12); if (A && A.pt) T.head = { x: A.pt.x - 14 * d * k, y: A.pt.y - 2 * k, k: 1500, c: 66 };
  }
  // where the wings point: angle from upright (forwards is positive), and whether the feathers hang in front
  function wings(b) { const t = b.t, H = b.act ? '' : b.hold; if (b.ctl < .5) return { near: [-1.75, -.8], far: -1.5, fs: -1 }; const f = flying(b) || b.mood === 'win' ? -.45 + Math.sin(t * 11) * .62 : -.8 + Math.sin(t * 2.2) * .06; return { near: H === 'schirm' ? [.42 + Math.sin(t * 3) * .03, -1] : H === 'haube' ? [1.08, 1] : [f - .12, 1], far: f }; }
  const shoulder = (b, far) => frame(b)(b.p.chest, far ? 1 : -3, far ? 11 : 9), along = (b, s, a, l) => ({ x: s.x + Math.sin(a) * l * b.dir * b.k, y: s.y - Math.cos(a) * l * b.k });
  const spread = b => { const a = wings(b).far, s = shoulder(b, true), o = a - 1.57; return [along(b, along(b, s, a, 6), o, 9), along(b, along(b, s, a, 36), o, 10)]; };
  function steel(b) {
    const P = b.p, d = b.dir, k = b.k, lost = b.lost || {}, H = b.hold, o = []; if (H === 'schirm' && !lost.armF) { const s = shoulder(b), a = wings(b).near[0]; o.push([along(b, along(b, s, a, 6), a + 1.57, 11), along(b, along(b, s, a, 34), a + 1.57, 11), 11.5]); }
    if (H === 'haube' && !lost.armF) { const s = shoulder(b), a = wings(b).near[0]; o.push([along(b, along(b, s, a, 4), a - 1.57, 7), along(b, along(b, s, a, 40), a - 1.57, 7), 9]); } if (H === 'hacken' && !lost.head) o.push([{ x: P.head.x + 17 * d * k, y: P.head.y - 5 * k }, { x: P.head.x + 25 * d * k, y: P.head.y + 11 * k }, 5.5]); if ((H === 'krallen' || H === 'flug') && !lost.legB) o.push([P.ftB, P.haF, 7.5]); return o;
  }
  function at(b, x, y, seg) {
    const P = b.p, k = b.k, S = n => B2.sock(b, n), lost = b.lost || {}; if (Math.hypot(x - P.head.x, y - P.head.y) < 13.5 * k || seg(x, y, P.head, { x: P.head.x + 20 * b.dir * k, y: P.head.y + 2 * k }) < 6 * k) return 'head'; if (seg(x, y, P.chest, P.hip) < 15 * k || seg(x, y, P.chest, P.head) < 8 * k) return 'torso';
    const w = spread(b); if (!lost.armF && seg(x, y, w[0], w[1]) < 11 * k) return 'armF'; for (const [a, h, n] of [['knB', 'ftB', 'legB'], ['ebF', 'haF', 'legB'], ['knF', 'ftF', 'legF'], ['ebB', 'haB', 'legF']]) if (Math.min(seg(x, y, S(a), P[a]), seg(x, y, P[a], P[h])) < 5.5 * k) return n; return null;
  }
  function openings(b, add, m) { const P = b.p, w = spread(b), lost = b.lost || {}; add('head', P.head, 0, -6); add('head', P.head, -6, 4); add('head', P.head, 15, 1); add('torso', m, 0, 4); add('torso', m, 6, -4); add('torso', P.hip, -5, 1); add('torso', mid(P.chest, P.head, .45), 0, 0); if (!lost.armF) for (const q of [.1, .55, 1]) add('armF', mid(w[0], w[1], q), 0, 0); add('legB', mid(P.knB, P.ftB, .3), 0, 0); add('legF', mid(P.knF, P.ftF, .3), 0, 0); add('legF', P.knF, 0, 0); }
  const spot = (b, part) => { const P = b.p, w = spread(b); return { head: P.head, torso: mid(P.chest, P.hip), armF: mid(w[0], w[1]), armB: P.chest, legF: mid(P.knF, P.ftF), legB: mid(P.knB, P.ftB) }[part]; };
  B2.RIGS.greif = { DIM, GUARD, pose, steel, at, openings, spot, frame, wings };

  // ---------- pictures
  const GOLD = [42, 84, 57], TALON = [40, 26, 24], PINK = [12, 56, 80], WING = [28, 48, 42], TIP = [22, 42, 26], RED = [354, 60, 52], TEAL = [186, 44, 42];
  // rows of small feathers
  const down = (h = 42, s = 46, l = 80, step = 5) => { const c = [h, s, l]; c.coat = g => { g.lineWidth = .85; g.strokeStyle = 'rgba(120,78,40,.5)'; for (let y = -50, r = 0; y < 50; y += step * .8, r++) for (let x = -50 + (r % 2) * step * .5; x < 50; x += step) { g.beginPath(); g.arc(x, y, step * .5, .1 * Math.PI, .9 * Math.PI); g.stroke(); } }; return c; };
  const fur = l => Be.fur(l || 58, 50, 34), cap = Be.cap;
  const BODY = 'M-29 -3 Q-29 -17 -13 -17 Q2 -18 13 -21 Q27 -21 28 -4 Q28 13 14 16 Q-4 16 -16 15 Q-29 11 -29 -3 Z';
  function body(b, bare) {
    b.wash(BODY, fur()).shade('M-30 2 Q-6 12 30 0 V22 H-30 Z', .24).ln('M-22 -4 q4 -2 7 0 M-16 4 q4 -2 7 0', 1.100, .4);
    if (!bare) return void b.wash('M2 -19 Q14 -26 25 -19 Q34 -8 29 8 Q23 20 12 18 L8 12 L5 16 L2 8 L-3 11 L-3 2 L-9 2 L-5 -5 L-9 -9 L-3 -12 Z', down()).shade('M2 -19 L-9 -9 L-5 -5 L-9 2 L-3 2 L-3 11 L2 8 L5 16 L8 12 L12 18 Q4 0 8 -20 Z', .16);
    // plucked, he wears a hand-knitted jumper
    b.wash('M0 -18.500 Q14 -24 25 -18 Q31 -8 28.500 6 Q23 17 10 17 L-3 16 Q-7 0 0 -18.500 Z', TEAL, { line: 1.200 }).strokes('M-5 -7 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 M-6 5 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4', 'hsl(44 60% 88%)', 2.200, 1).wash('M-3.500 12 Q10 18 25 12 L23 17 Q10 22 -4 17 Z', RED, { line: 1 }).wash(Art.EMBLEM.herz(12, 1, 4), RED, { line: 1 });
  }
  const neck = (b, bare) => bare ? b.wash('M-7 5 Q-6 -12 -5 -26 H6 Q9 -12 9 5 Z', PINK).wash('M-8 4 Q-9 -4 -7 -7 H9 Q11 -3 10 4 Z', TEAL, { line: 1.100 }).ln('M-3 -14 q3 2 6 0 M-2 -19 q3 2 6 0', 1, .5) : b.wash('M-10 7 L-13 -1 L-9 -3 L-12 -10 L-8 -12 L-10 -19 L-6 -27 H7 Q12 -12 12 6 Q2 13 -10 7 Z', down()).shade('M-13 8 L-13 -20 L-4 -27 Q-7 -8 -2 10 Z', .16);
  function head(b, ex, beak) {
    b.wash('M-3 -12 L-4 -25 L6 -14 Z', WING, { line: 1.200 }).wash('M-8 -10 L-20 -19 L-15 -9 L-25 -7 L-15 -1 L-23 7 L-9 8 Z', down(42, 40, 84, 4), { line: 1.200 }).wash('M-13 1 Q-15 -15 1 -15.500 Q13 -15.500 15 -4 Q16 8 6 12 Q-9 15 -13 1 Z', down(44, 36, 90, 4)).shade('M-13 1 Q-15 -15 1 -15.500 Q-9 -6 -4 13 Q-12 10 -13 1 Z', .14).wash('M-8 -12 L-13 -24 L1 -15 Z', WING, { line: 1.200 });
    if (ex !== 'ok') b.wash('M11 5 Q17 5 21 8 Q19 13 14 13 Q10 11 11 5 Z', [350, 46, 34], { line: 1.100 }); else b.wash('M11 6 L21 7 Q18 11.500 11 10.500 Z', GOLD, { line: 1.100 }); if (ex === 'ko') b.wash('M14 10 q3 8 6 4 q0 -3 -2 -5 Z', [354, 62, 70], { line: 1 });
    if (beak) b.wash('M11 -7 Q27 -10 29.500 3 Q30 11 25.500 15 Q25 7 18 6.500 L11 6 Q8.500 0 11 -7 Z', GOLD).shade('M11 0 Q22 0 26 14 Q25 7 18 6.500 L11 6 Z', .24).lift('M15 -6 Q23 -6 26 0 L23 -1 Q20 -4 15 -3.500 Z', .6).ink(Art.oval(17, -2, 1.300, .9), .8); else b.wash('M11 -6 Q19 -7 20 0 Q20 5 11 5.500 Q9 0 11 -6 Z', [30, 60, 74], { line: 1.200 }).tf(17, -1, .5, .62, .62, () => b.wash('M-7 -2.800 Q-8.500 0 -7 2.800 H7 Q8.500 0 7 -2.800 Z', [28, 54, 74], { line: 1.100 }).wash('M-2.600 -2.800 h5.200 v5.600 h-5.200 Z', [32, 40, 86], { line: .8 }));
    const x = 4, y = -3; if (ex === 'ko') b.ln(`M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6`, 2, 1); else if (ex === 'au') b.ln(`M${x - 3} ${y - 3} l5.500 3 l-5.500 3`, 2, 1); else { b.dot(x, y, 3.600, [46, 92, 62], { line: 1.100 }); b.ink(Art.oval(x + .8, y + .2, 1.500, 2.200)); b.ln(`M${x - 6.500} ${y - 5.500} L${x + 5} ${y - 2.600}`, 2.700, 1); } b.glaze(Art.oval(-2, 5, 3.600, 2.400), 'rgba(236,120,96,.4)');
  }
  // the wing stands upright, its feathers hang to the back
  function wing(b, bare) {
    if (bare) return void b.wash('M-4 5 Q6 5 5.500 -6 Q7 -24 1 -42 Q-5 -41 -4 -31 Q-2 -15 -7 -3 Z', PINK).wash('M-3 -38 L-14 -42 L-13 -36 L-4 -33 Z', WING, { line: 1.100 }).wash('M-3 -22 L-13 -21 L-10 -17 L-4 -16 Z', WING, { line: 1.100 }).tf(1, -28, .3, .8, .8, () => b.wash('M-7 -2.800 Q-8.500 0 -7 2.800 H7 Q8.500 0 7 -2.800 Z', [28, 54, 74], { line: 1 }).wash('M-2.600 -2.800 h5.200 v5.600 h-5.200 Z', [32, 40, 86], { line: .7 }));
    b.wash('M-2 5 Q7 1 6.500 -12 Q6.500 -32 -1 -48 Q-6 -44 -9 -36 Q-11 -45 -17 -43 Q-17 -35 -18 -30 Q-23 -37 -28 -33 Q-26 -26 -25 -21 Q-31 -26 -35 -20 Q-31 -14 -28 -11 Q-34 -13 -36 -6 Q-24 5 -2 5 Z', TIP).ln('M-9 -36 L-4 -14 M-18 -30 L-7 -10 M-25 -21 L-10 -6 M-28 -11 L-12 -2', 1.100, .55).wash('M-1 5 Q7 1 6.500 -12 Q6.500 -27 1 -39 Q-5 -33 -6 -27 Q-10 -31 -13 -27 Q-12 -21 -13 -17 Q-18 -20 -20 -14 Q-17 -9 -16 -6 Q-20 -6 -20 -1 Q-12 5 -1 5 Z', WING, { line: 1.200 }).ln('M-6 -27 L-2 -12 M-13 -17 L-5 -6', 1, .5).wash('M0 5 Q7 1 6.500 -12 Q6 -22 3 -29 Q-3 -22 -3 -15 Q-8 -14 -8 -7 Q-9 2 0 5 Z', down(40, 50, 72, 4), { line: 1.100 });
  }
  const thigh = (b, front) => front ? b.wash('M-7 -3 Q0 -9 7 -3 L7 6 L4 5 L3 12 L0 8 L-3 12 L-4 5 L-7 6 Z', down(42, 46, 78, 4)).shade('M-8 -8 H-2 V12 H-8 Z', .16) : b.wash('M-8.500 -2 Q-8.500 -9 1 -8.500 Q9 -7.500 7.500 1 Q7.500 7 4 13 Q0 16 -4 13 Q-8.500 6 -8.500 -2 Z', fur()).shade('M-10 -11 H-2 V17 H-10 Z', .2);
  function shank(b, front, claw) { if (front) b.wash('M-2.600 -3 H2.600 L2.600 7 H-2.600 Z', GOLD, { line: 1.200 }).ln('M-2.400 0 h5 M-2.400 3 h5', .9, .5); else b.wash(cap(4.400, 3.800, 7), fur()); if (!claw) return void b.wash('M-5.500 3 Q0 1 5 3 Q12 5 12 12 H-6.500 Q-7.500 7 -5.500 3 Z', RED, { line: 1.200 }).dot(9, 5.500, 2.900, [44, 30, 94], { line: 1 }).wash('M-6 2 Q0 -1 5 2 L5 5 Q0 3 -6 5 Z', [44, 30, 94], { line: 1 }); if (front) b.wash('M-3 5 L-8 11 L-3 10 L0 12.500 L4 10 L12 12 L8 7 L3 5 Z', GOLD, { line: 1.200 }).ink('M-8 11 l-1.500 2 l4 -1 Z M0 11.500 l.5 2.500 l1.500 -2.500 Z M12 12 l2.500 1 l-3 -3 Z', .95); else b.wash('M-5 5 H4 Q10.500 5.500 11 12 H-6 Z', fur(), { line: 1.200 }).ink('M4 12 l1.500 -3 l1.500 3 Z M8 12 l1.300 -3 l1.600 3 Z', .9); }
  const tail = b => b.ln('M0 0 Q8 6 4 13 Q0 18 3 23', 3.600, .95).wash('M1 20 Q-6 26 0 33 Q3 30 6 33 Q10 26 5 20 Z', WING, { line: 1.200 });
  const MAT = {
    schnabel: b => b.wash('M-13 -10 Q8 -17 13 2 Q14 11 8 16 Q7 6 -2 5 L-13 5 Q-17 -2 -13 -10 Z', GOLD).shade('M-13 0 Q2 -1 8 16 Q7 6 -2 5 L-13 5 Z', .24).lift('M-8 -9 Q3 -11 8 -3 L4 -4 Q-1 -7 -8 -6 Z', .6).ink(Art.oval(-5, -3, 1.500, 1.100), .8),
    flaum: b => b.wash('M-14 4 Q-17 -6 -8 -8 Q-5 -17 3 -12 Q13 -14 13 -4 Q18 5 9 9 Q3 16 -4 11 Q-13 13 -14 4 Z', down(42, 44, 86, 5)).ln('M-7 -1 q3 -3 6 0 M2 3 q3 -3 6 0 M-4 6 q2 -2 5 0', 1.100, .45),
    feder: b => b.tf(0, 0, .5, 1, 1, () => b.wash('M0 17 Q-10 6 -7 -7 Q-4 -16 2 -19 Q9 -9 7 3 Q5 12 0 17 Z', WING).wash('M-1 -2 Q-6 -8 2 -19 Q8 -10 7 -3 Z', TIP, { line: 0 }).ln('M0 21 Q1 0 2 -17 M-1 9 L-6 4 M1 6 L6 1 M0 1 L-6 -4 M1 -3 L6 -8', 1.200, .75)),
    kralle: b => b.wash('M-9 -12 Q2 -17 9 -8 Q15 3 5 17 Q6 5 -2 2 Q-11 0 -9 -12 Z', TALON).lift('M-1 -11 Q7 -8 8 2 L5 2 Q4 -5 -2 -8 Z', .35).wash('M-12 -10 Q-7 -19 3 -16 L4 -10 Q-3 -9 -5 -1 Q-12 -3 -12 -10 Z', GOLD, { line: 1.200 }),
  };
  function kit(L, z) {
    const P = (n, w, h, ox, oy, seed, f, amp) => Art.keep(['greif', n, z].join(), () => Art.part(z, w, h, ox, oy, seed, f, amp)), K = { L, z, beast: 'greif' };
    K.head = (ex, beak) => P('h' + ex + beak, 66, 56, 30, 31, 51, b => head(b, ex, beak)); for (const ex of ['ok', 'au', 'ko']) K.head(ex, true); K.body = bare => P('b' + bare, 72, 56, 36, 30, 52, b => body(b, bare)); K.body(false); K.neck = bare => P('n' + bare, 36, 50, 18, 33, 53, b => neck(b, bare), .8); K.neck(false); K.wing = bare => P('w' + bare, 58, 68, 44, 54, 54, b => wing(b, bare)); K.wing(false);
    K.fore = P('tf', 24, 32, 12, 13, 55, b => thigh(b, true), .8); K.hind = P('th', 28, 36, 14, 13, 56, b => thigh(b, false), .8); K.shank = (f, c) => P('s' + f + c, 36, 28, 14, 9, 57, b => shank(b, f, c), .8); K.shank(true, true); K.shank(false, true); K.tail = P('t', 30, 46, 14, 6, 58, tail, .7); K.shield = () => K.tail; K.weapon = () => K.tail; return K;
  }
  function draw(g, K, f, b, o) {
    const P = b.p, d = b.dir, k = b.k, S = n => B2.sock(b, n), lost = b.lost || {}, dn = (a, c) => Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2, list = [], add = (s, p, a = 0, sx = 1, sy = 1) => list.push([s, p, a, sx, sy]), dist = (a, c) => Math.hypot(c.x - a.x, c.y - a.y), st = (a, c, l) => Math.max(.85, Math.min(1.8, dist(a, c) / l / k)), W = wings(b), bald = !!lost.armF;
    const leg = (n, ft, up, front, claw, l) => { const s = S(n), j = P[n], e = P[ft]; add(up, s, dn(s, j), 1, st(s, j, l)); add(K.shank(front, claw), j, dn(j, e), 1, st(j, e, l)); }, dx = P.chest.x - P.hip.x, dy = P.chest.y - P.hip.y, a = Math.atan2(d * dy, d * dx), m = mid(P.chest, P.hip), hx = P.head.x - P.chest.x, hy = P.head.y - P.chest.y, na = Math.atan2(hx, -hy);
    add(K.wing(bald), shoulder(b, true), W.far * d, .94 * (W.fs || 1), .94); leg('ebF', 'haF', K.fore, true, !lost.legB, 12.2); leg('ebB', 'haB', K.hind, false, !lost.legF, 11); add(K.tail, S('tl'), dn(S('tl'), P.tip)); leg('knF', 'ftF', K.hind, false, !lost.legF, 11.6); leg('knB', 'ftB', K.fore, true, !lost.legB, 11.6);
    add(K.body(!!lost.torso), m, a + .24 * d); add(K.neck(!!lost.torso), P.chest, na, 1, Math.max(.8, dist(P.chest, P.head) / 24.5 / k)); add(K.head(o.ex || 'ok', !lost.head), P.head, b.ctl < .5 ? na * .7 : b.act ? .35 * d : b.hold === 'hacken' ? .28 * d : (na * d - .45) * .5 * d); add(K.wing(bald), shoulder(b), W.near[0] * d, W.near[1], 1);
    for (const [s, p, r, sx, sy] of list) Art.put(g, s, p.x, p.y, r, d * k * sx, k * sy, true); for (const [s, p, r, sx, sy] of list) Art.put(g, s, p.x, p.y, r, d * k * sx, k * sy);
  }

  // ---------- the armour made from him
  const mark = Be.mark, PATCH = [32, 48, 50], WEAR = {
    head(b, L) {
      b.wash('M-12 -26 L-26 -38 L-21 -26 L-33 -24 L-23 -16 L-31 -7 L-16 -8 Z', down(42, 40, 84, 4), { line: 1.200 }).wash('M-6 -30 L-10 -43 L4 -31 Z', WING, { line: 1.200 }).wash('M7 -30 L11 -42 L16 -26 Z', WING, { line: 1.200 });
      b.wash('M-18 3 Q-23 -31 0 -32 Q23 -31 18 1 L14 1 Q15 -8 12 -10 Q0 -14 -12 -9 Q-14 -4 -13 3 Z', down(44, 36, 90, 5)).shade('M-8 -32 Q-22 -26 -18 3 H-13 Q-15 -8 -11 -10 Q-15 -22 -8 -32 Z', .22).wash('M-13 -12 Q-15 -27 -4 -29 Q6 -28 6 -14 Q-4 -17 -13 -12 Z', PATCH, { line: 1.100 }); mark(b, L, 'helm', -3.800, -20.500, 8);
      b.wash('M5 -25 Q26 -30 32 -13 Q34 -3 29 3 Q27 -7 17 -9 Q9 -11 4 -13 Q2 -19 5 -25 Z', GOLD).shade('M6 -16 Q22 -17 29 3 Q27 -7 17 -9 Q9 -11 4 -13 Z', .24).lift('M11 -24 Q22 -25 27 -16 L23 -17 Q18 -21 11 -21 Z', .6).ink(Art.oval(13, -18, 1.500, 1.100), .8).wash('M-18 -2 L-12 -3 L-11 9 L-17 10 Z', GOLD, { line: 1 }).wash('M18 -3 L12.500 -4 L12 9 L17 9 Z', GOLD, { line: 1 });
    },
    torso(b, L) {
      b.wash('M-13 17 L-16 30 L-11 28 L-9 35 L-4 30 L0 36 L4 30 L9 35 L11 28 L16 30 L13 17 Z', WING).ln('M-10 20 L-10 31 M0 20 V32 M10 20 L10 31', 1, .5).wash('M-11 -5 Q0 -8.500 11 -5 Q16.500 7 14 21 Q0 26 -14 21 Q-16.500 7 -11 -5 Z', down(42, 44, 84, 5)).shade('M-6 -8 L-12 -6 Q-17.500 7 -15 22 L-6 24 Q-10 8 -6 -8 Z', .22);
      b.wash('M-8.500 0 Q0 -3 8.500 0 Q10.500 9 7.500 17 Q0 20 -7.500 17 Q-10.500 9 -8.500 0 Z', PATCH, { line: 1.200 }); mark(b, L, 'brust', 0, 8.500, 14); b.wash('M-15 -4 Q-14 -11 -8 -10 Q-4 -14 0 -11 Q4 -14 8 -10 Q14 -11 15 -4 Q12 1 7 -1 Q4 3 0 0 Q-4 3 -7 -1 Q-12 1 -15 -4 Z', down(44, 30, 93, 4), { line: 1.200 }).dot(0, -4, 2.600, GOLD, { line: 1 });
    },
    upper(b, L) { b.wash('M-7 -4 L-14 4 L-8 4 L-13 13 L-6 9 L-6 18 L0 11 L5 17 L6 8 L12 11 L8 3 L13 2 L7 -4 Z', TIP, { line: 1.200 }).wash('M-7 -4 L-10 5 L-5 3 L-4 10 L0 5 L4 10 L5 3 L10 5 L7 -4 Z', WING, { line: 1.100 }).wash('M-7 0 Q-8 -8.500 0 -8.500 Q8 -8.500 7 0 Q0 6 -7 0 Z', PATCH, { line: 1.200 }); mark(b, L, 'arme', 0, -2.500, 7.500); },
    fore(b) { b.wash('M-5.600 -1 H5.600 L8 9 L3.500 6.500 L0 10.500 L-3.500 6.500 L-8 9 Z', down(42, 44, 84, 4), { line: 1.100 }).wash('M-5 0 H5 V3 H-5 Z', GOLD, { line: .9 }); },
    thigh(b) { b.wash('M-7 -3 Q0 -7 7 -3 L7 9 L3.500 7.500 L0 12 L-3.500 7.500 L-7 9 Z', down(42, 44, 82, 4), { line: 1.200 }); },
    shin(b, L) { b.wash('M-7 -6 Q0 -9 7 -6 L6 5 L2 3.500 L0 6 L-2 3.500 L-6 5 Z', PATCH, { line: 1.200 }); mark(b, L, 'beine', 0, 0, 6.500); b.wash('M-4.500 4.500 H5.500 L9 8 L15 12.500 L8 11.500 L4 13.500 L1 11 L-3 13.500 L-4 11 L-9 12.500 L-6 8 Z', GOLD, { line: 1.200 }).ink('M15 12.500 l2 .8 l-3 -2.800 Z M4 13 l.8 1.500 l1.400 -2 Z M-3 13 l-.8 1.500 l2 -1.200 Z', .9); },
  };
  if (typeof Art !== 'undefined') Art.WEAR.greif = WEAR;
  Be.KIND.greif = { kit, draw, MAT, DOLL: '<svg viewBox="0 0 46 44" aria-hidden="true"><g stroke-linecap="round"><path data-p="armF" d="M22 20L36 7"/><path data-p="legF" d="M35 31V39"/><path data-p="legB" d="M20 31V39"/><rect data-p="torso" x="15" y="19" width="26" height="14" rx="7"/><circle data-p="head" cx="11" cy="13" r="8"/></g></svg>' };
})();
