'use strict';
/* Kritzelritter: wild creatures. Each brings its own rig (posture, defence, where it can be hit), its pictures,
   the pieces that come off, and the armour that is forged from them. The first one is the giant boar.
   He stands on the same points as a knight: knB and ebF are his front legs, knF and ebB the hind legs, tip is his tail. */
const Beasts = (() => {
  const B2 = typeof Body !== 'undefined' ? Body : require('./body.js'), TAU = Math.PI * 2;
  // ---------- the rig. In sock: along the back (towards the tail), then downwards
  const DIM = { rig: 'keiler', neck: 21.5, back: 27, armF: 10.8, armB: 10.8, leg: 10.8, sw: 13, min: 34, reach: 40, rad: { head: 12, chest: 15, hip: 14 }, sock: { knB: ['c', -2, 11], ebF: ['c', -8, 10], knF: ['h', 1, 10], ebB: ['h', -6, 10], tl: ['h', 14, -6] } };
  const GUARD = { ruhe: { n: '' }, offen: { n: 'Ohne Deckung' }, senken: { n: 'Hauer voran', low: 1, ly: -72 }, borsten: { n: 'Borsten hoch', mane: 1, ly: -86 }, baeumen: { n: 'Bäumt sich auf', rear: 1, ly: -100 }, bocken: { n: 'Schlägt aus', buck: 1, ly: -72 } };
  function pose(b) {
    const T = b.tg, d = b.dir, k = b.k, U = GUARD[b.hold] || GUARD.ruhe, A = b.act, t = b.t, X = b.x, lost = b.lost || {}, run = A || b.trot, win = b.mood === 'win', br = Math.sin(t * 2.6) * .8;
    const jump = A && A.pt ? Math.max(-34, Math.min(0, (A.pt.y / k + 36) * .72)) : win ? -Math.abs(Math.sin(t * 7)) * 9 : 0, Y = b.lift + jump * k, set = (n, x, y, ks = 300, c = 17) => { T[n] = { x: X + x * d * k, y: Y + y * k, k: ks, c }; };
    const rear = U.rear && !A, buck = U.buck && !A, low = U.low && !A, bob = run ? Math.sin(t * 22) * 1.5 : 0, sink = (lost.legF ? 2 : 0) + (lost.legB ? 2 : 0);
    if (rear) { set('chest', 2, -49 + br, 380, 20); set('hip', -14, -27, 380, 20); set('head', 16, -66 + br * 1.5, 330, 16); }
    else if (buck) { set('chest', 10, -26, 380, 20); set('hip', -12, -42 + br, 380, 20); set('head', 30, -18 + br, 330, 16); }
    else { set('chest', 10, -33 + br + bob + (low ? 4 : 0) + (lost.legB ? 2.5 : 0), 340, 19); set('hip', -17, -31 + br * .6 - bob + (lost.legF ? 2.5 : 0), 340, 19); const up = b.trot ? -9 : low ? 11 : U.mane ? 2 : 0; set('head', low ? 30 : 31, -35 + up + br * 1.3 + sink * .4, 260, 14); }
    const foot = (kn, ft, x, ph, front) => { const a = t * (b.trot ? 13 : 17) + ph, sc = !run && ft === 'ftB' && t % 4.4 < 1.1 ? Math.sin(t * 13) * 5 : 0, sx = run ? Math.sin(a) * 9 : sc, sy = run ? -Math.max(0, Math.cos(a)) * 7 : sc ? -Math.max(0, Math.cos(t * 13)) * 4 : 0; set(kn, x + (front ? 2 : -2.5) + sx * .5, -11 + sy * .6); set(ft, x + sx, sy, 600, 34); };
    foot('knB', 'ftB', 12, 0, true); foot('ebF', 'haF', 5, 2.6, true); foot('knF', 'ftF', -17, 3.4, false); foot('ebB', 'haB', -10, .7, false);
    if (rear) { const w = Math.sin(t * 8) * 3; set('knB', 13, -45 + w, 420, 26); set('ftB', 22, -47 + w, 700, 36); set('ebF', 10, -53 - w, 420, 26); set('haF', 19, -58 - w, 700, 36); set('knF', -17, -12); set('ftF', -14, 0, 600, 34); }
    if (buck) { const w = Math.sin(t * 9) * 3; set('knF', -22, -39 + w, 420, 26); set('ftF', -32, -44 + w, 700, 36); set('ebB', -20, -46 - w, 420, 26); set('haB', -30, -54 - w, 700, 36); }
    set('tip', -40, (buck ? -58 : -44) + Math.sin(t * 5) * 4, 210, 13);
    if (A && A.pt) T.head = { x: A.pt.x - 9 * d * k, y: A.pt.y, k: 1500, c: 66 };
  }
  // along the back and upwards from it, whatever way he stands or lies
  const frame = b => { const c = b.p.chest, h = b.p.hip, L = Math.hypot(c.x - h.x, c.y - h.y) || 1, ux = (c.x - h.x) / L, uy = (c.y - h.y) / L, d = b.dir, k = b.k; return (p, a, s) => ({ x: p.x + (ux * a + uy * d * s) * k, y: p.y + (uy * a - ux * d * s) * k }); };
  const ridge = b => { const f = frame(b); return [f(b.p.chest, 4, 19), f(b.p.hip, -3, 17)]; };
  function steel(b) {
    const P = b.p, d = b.dir, k = b.k, lost = b.lost || {}, H = b.hold, o = []; if (H === 'senken' && !lost.head) o.push([{ x: P.head.x + 15 * d * k, y: P.head.y - 15 * k }, { x: P.head.x + 24 * d * k, y: P.head.y + 9 * k }, 5.5]);
    if (H === 'borsten' && !lost.armF) { const r = ridge(b), f = frame(b); o.push([f(r[0], 4, 5), f(r[1], -5, 5), 6]); } if (H === 'baeumen' && !lost.legB) o.push([P.ftB, P.haF, 8]); if (H === 'bocken' && !lost.legF) o.push([P.ftF, P.haB, 8]); return o;
  }
  function at(b, x, y, seg) {
    const P = b.p, k = b.k, S = n => B2.sock(b, n), lost = b.lost || {}, f = frame(b); if (Math.hypot(x - P.head.x, y - P.head.y) < 14 * k || seg(x, y, P.head, { x: P.head.x + 17 * b.dir * k, y: P.head.y + 2 * k }) < 7 * k) return 'head';
    const r = ridge(b); if (!lost.armF && seg(x, y, f(r[0], 0, 2), f(r[1], 0, 2)) < 6 * k) return 'armF'; if (seg(x, y, P.chest, P.hip) < 17 * k) return 'torso';
    for (const [a, h, n] of [['knB', 'ftB', 'legB'], ['ebF', 'haF', 'legB'], ['knF', 'ftF', 'legF'], ['ebB', 'haB', 'legF']]) if (Math.min(seg(x, y, S(a), P[a]), seg(x, y, P[a], P[h])) < 5.5 * k) return n; return null;
  }
  const mid = (a, c, q = .5) => ({ x: a.x + (c.x - a.x) * q, y: a.y + (c.y - a.y) * q });
  function openings(b, add, m) { const P = b.p, r = ridge(b), up = frame(b), lost = b.lost || {}; add('head', P.head, 1, -7); add('head', P.head, -6, 4); add('head', P.head, 13, 4); add('torso', m, 0, 5); add('torso', m, 7, -4); add('torso', P.hip, -5, 2); add('torso', P.chest, 0, 6); if (!lost.armF) for (const q of [.12, .5, .88]) add('armF', up(mid(r[0], r[1], q), 0, 1), 0, 0); add('legB', mid(P.knB, P.ftB, .4), 0, 0); add('legF', mid(P.knF, P.ftF, .4), 0, 0); add('legB', P.knB, 0, 0); add('legF', P.knF, 0, 0); }
  const spot = (b, part) => { const P = b.p, r = ridge(b); return { head: P.head, torso: mid(P.chest, P.hip), armF: mid(r[0], r[1]), armB: P.chest, legF: mid(P.knF, P.ftF), legB: mid(P.knB, P.ftB) }[part]; };
  B2.RIGS.keiler = { DIM, GUARD, pose, steel, at, openings, spot, ridge, frame };

  // ---------- pictures
  const SNOUT = [12, 44, 64], IVORY = [44, 44, 88], HOOF = [26, 22, 24], PINK = [14, 56, 78], MANE = [18, 34, 20], RED = [354, 60, 52];
  const fur = (l = 34, s = 36, h = 24) => { const c = [h, s, l]; c.coat = g => { const r = Paint.rng(8); g.lineWidth = .9; for (let i = 0; i < 210; i++) { const x = -36 + r() * 72, y = -36 + r() * 72, q = 2.4 + r() * 2.6; g.strokeStyle = i % 3 ? 'rgba(44,24,18,.42)' : 'rgba(214,160,104,.4)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - q * .5, y + q * .5, x - q, y + q * .4); g.stroke(); } }; return c; };
  const cap = (w0, w1, l) => `M${-w0} 0 Q${-w0} ${-w0} 0 ${-w0} Q${w0} ${-w0} ${w0} 0 L${w1} ${l} Q${w1} ${l + w1} 0 ${l + w1} Q${-w1} ${l + w1} ${-w1} ${l} Z`;
  const BODY = 'M-31 -3 Q-31 -19 -13 -19 Q3 -25 18 -22 Q32 -17 31 -1 Q31 14 17 17 Q-4 21 -19 16 Q-31 12 -31 -3 Z';
  function body(b, bare) {
    if (!bare) return void b.wash(BODY, fur()).shade('M-32 2 Q-8 14 32 1 V24 H-32 Z', .3).glaze('M-20 17 Q0 9 18 14 L16 19 Q-4 23 -20 17 Z', 'rgba(206,160,112,.55)').ln('M-14 -10 q5 -2 9 0 M6 -13 q5 -2 9 1 M-22 0 q4 -1 7 1 M14 -2 q4 0 7 2', 1.1, .4);
    // without his pelt he turns out to wear long johns
    b.wash(BODY, PINK).shade('M-32 2 Q-8 14 32 1 V24 H-32 Z', .18).ln('M16 -12 q5 2 6 7', 1, .4).wash('M-31 -3 Q-31 -19 -13 -19 Q-3 -23 7 -23 Q12 -2 8 18.500 Q-6 20 -19 16 Q-31 12 -31 -3 Z', [44, 24, 92], { line: 1.200 }).strokes('M-26 -20 V20 M-18.500 -22 V20 M-11 -22 V22 M-3.500 -24 V22 M4 -26 V22', 'hsl(354 62% 58%)', 3.200, .9).wash('M6 -23 Q13 -2 7 18.500 L10 18.200 Q17 -2 10 -23.500 Z', RED, { line: 1 }); b.wash(Art.EMBLEM.herz(-17, -2, 5.500), RED, { line: 1.100 });
  }
  function mane(b) { let d = 'M-30 -9'; for (let i = 0; i < 10; i++) { const x = -30 + i * 6.200, h = 23 + Math.sin(i / 9 * Math.PI) * 7 + (i % 2) * 2.500; d += ` L${(x - 1.500).toFixed(1)} ${(-h).toFixed(1)} L${(x + 5).toFixed(1)} -15`; } b.wash(d + ' L31 -9 Z', MANE).ln('M-25 -21 l3 7 M-13 -26 l3 9 M0 -29 l3 10 M12 -29 l3 10 M24 -24 l2 7', 1, .5); }
  function head(b, ex, tusks) {
    const C = fur(38); b.wash('M-3 -13 L1 -25 L8 -13 Z', [24, 34, 28], { line: 1.200 });
    b.wash('M-16 -2 Q-16 -16 -3 -16 Q8 -16 13 -8 L23 -5 Q28 -4 28 2 Q28 9 22 9.500 L13 11.500 Q2 15.500 -8 12 Q-16 8 -16 -2 Z', C).shade('M-16 0 Q-2 12 14 9 V18 H-16 Z', .26).glaze(Art.oval(-2, 5, 4, 2.800), 'rgba(232,110,90,.45)');
    b.wash('M-13 -11 L-17 -25 L-4 -16 Z', C, { line: 1.200 }).glaze('M-13 -14 L-15 -21 L-8 -16 Z', 'rgba(230,150,130,.75)').wash('M-6 -14 L-7 -21 L-2 -17 L0 -23 L3 -16 L8 -19 L7 -12 Q0 -16 -6 -14 Z', MANE, { line: 1 });
    b.wash(Art.oval(26, 2, 4, 6.800), SNOUT, { line: 1.200 }).ink(Art.oval(26, -.600, 1.200, 1.700), .9).ink(Art.oval(26, 4.700, 1.200, 1.700), .9).ln('M17 -5 q1.500 5 0 10 M20.500 -4.500 q1 4 0 8', .9, .4);
    const x = 7, y = -5; if (ex === 'ko') b.ln(`M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6`, 2, 1); else if (ex === 'au') b.ln(`M${x - 3} ${y - 3} l5.500 3 l-5.500 3`, 2, 1); else { b.dot(x, y, 3.300, [48, 40, 94], { line: 1.100 }); b.ink(Art.oval(x + .9, y + .3, 1.600, 2.200)); b.ln(`M${x - 5.500} ${y - 6} L${x + 4.500} ${y - 2.800}`, 2.600, 1); }
    if (ex !== 'ok') b.wash('M11 10 Q17 9 22 9.500 Q21 15 16 15 Q12 14.500 11 10 Z', [350, 46, 34], { line: 1.100 }); else b.ln(tusks ? 'M9 10.500 Q15 8.500 21 9.500' : 'M10 12 Q14 8.500 20 10.500', 1.300, .8);
    if (ex === 'ko') b.wash('M14 13 q3 8 6 4 q0 -3 -2 -5 Z', [354, 62, 70], { line: 1 });
    if (tusks) b.wash('M10 9.500 Q24 12 22.500 -8 Q18.500 1 9.500 2.500 Q7 6 10 9.500 Z', IVORY).shade('M10 9.500 Q18 10 21 2 L22.500 -8 Q24 12 10 9.500 Z', .2).ln('M11 5.500 q3 0 5 -1.500', .9, .4); else b.tf(14, 5, -.4, .75, .75, () => b.wash('M-7 -2.800 Q-8.500 0 -7 2.800 H7 Q8.500 0 7 -2.800 Z', [28, 54, 74], { line: 1.100 }).wash('M-2.600 -2.800 h5.200 v5.600 h-5.200 Z', [32, 40, 86], { line: .8 }));
  }
  const thigh = (b, front) => b.wash(front ? cap(7, 4.800, 10) : 'M-9 -2 Q-9 -10 1 -9 Q9 -8 8 1 Q8 7 4.500 13 Q0 16 -4.500 13 Q-9 6 -9 -2 Z', fur()).shade('M-10 -11 H-2 V17 H-10 Z', .24);
  function shank(b, hoof) { b.wash(cap(4.600, 3.700, 6), hoof ? fur(30) : PINK); if (hoof) b.wash('M-4.800 4.500 H4.800 L6.800 11 H-6.200 Z', HOOF, { line: 1.200 }).ln('M1.200 5.500 L1.800 11', 1.200, .9).lift('M2.500 5.500 h1.500 l1 4 h-1.500 Z', .3); else b.wash('M-5 1 H5 V6.500 Q10 7 10.500 11 H-5.500 Z', [44, 26, 92], { line: 1.200 }).strokes('M-6 3.600 H8 M-6 7.400 H12', 'hsl(212 54% 54%)', 1.900, .95); }
  const tail = b => b.ln('M0 0 Q5 5 3 9 Q-1 12 -2 8.500 Q0 4.500 4 8.500 Q6 12 2 15', 2.700, .95).wash('M2 14 L-2 20 L3 18.500 L6 21 L5 14.500 Z', MANE, { line: 1 });

  // the four pieces, alone: lying in the grass, in the bag and on the workbench
  const MAT = {
    hauer: b => b.wash('M-10 13 Q-19 -8 11 -16 Q1 -5 1 8 Q-3 17 -10 13 Z', IVORY).shade('M-10 13 Q-19 -8 11 -16 Q-8 -8 -5 14 Z', .24).ln('M-9 5 q4 1 8 -1 M-9 9 q4 1 8 -1', .9, .4).wash('M-12 9 Q-5 13 2 8 L0 14 Q-6 18 -11 14 Z', [18, 44, 44], { line: 1.100 }),
    schwarte: b => b.wash('M-15 -14 L-6 -9 Q0 -12 6 -9 L15 -14 L12 -2 Q16 5 14 15 L5 10 Q0 13 -5 10 L-14 15 Q-16 5 -12 -2 Z', fur()).shade('M-15 -14 L-6 -9 L-6 11 L-14 15 Q-16 5 -12 -2 Z', .24).ln('M-3 -4 q3 -1 6 0 M-6 3 q3 -1 5 0 M3 4 q3 -1 5 1', 1, .5),
    borsten: b => b.wash('M-3 13 L-14 -8 L-8 -4 L-9 -15 L-3 -6 L0 -18 L3 -6 L10 -15 L8 -4 L15 -7 L4 13 Z', MANE).ln('M-1 10 L-7 -5 M0 10 V-9 M1 10 L7 -5', 1, .5).wash('M-6.500 6 H6.500 L5 11 H-5 Z', RED, { line: 1.100 }),
    huf: b => b.wash('M-9 -11 Q0 -15 9 -11 L13.500 11 Q0 15 -13.500 11 Z', HOOF).lift('M3 -9 L7 -9 L10 8 L5 9 Z', .28).ln('M0 -12 L.800 13', 1.500, .9).wash('M-10 -14 Q0 -19 10 -14 L10 -9 Q0 -13 -10 -9 Z', fur(), { line: 1.100 }),
  };

  function kit(L, z) {
    const P = (n, w, h, ox, oy, seed, f, amp) => Art.keep(['keiler', n, z].join(), () => Art.part(z, w, h, ox, oy, seed, f, amp)), K = { L, z, beast: L.beast };
    K.head = (ex, tusks) => P('h' + ex + tusks, 60, 60, 24, 34, 41, b => head(b, ex, tusks)); for (const ex of ['ok', 'au', 'ko']) K.head(ex, true); K.body = bare => P('b' + bare, 76, 56, 38, 30, 42, b => body(b, bare)); K.body(false); K.mane = P('m', 80, 40, 40, 36, 43, mane);
    K.fore = P('tf', 26, 34, 13, 13, 44, b => thigh(b, true), .8); K.hind = P('th', 28, 36, 14, 14, 45, b => thigh(b, false), .8); K.shank = hoof => P('s' + hoof, 32, 28, 14, 9, 46, b => shank(b, hoof), .8); K.shank(true); K.tail = P('t', 24, 34, 11, 6, 47, tail, .7);
    K.plaster = Art.keep(['plb', z].join(), () => Art.part(z, 26, 20, 13, 10, 19, b => b.tf(0, 0, -.5, 1, 1, () => b.wash('M-7 -2.800 Q-8.500 0 -7 2.800 H7 Q8.500 0 7 -2.800 Z', [28, 54, 74], { line: 1 }).wash('M-2.600 -2.800 h5.200 v5.600 h-5.200 Z', [32, 40, 86], { line: .7 })), .6)); K.shield = () => K.plaster; K.weapon = () => K.tail; return K;
  }
  function draw(g, K, f, b, o) {
    const P = b.p, d = b.dir, k = b.k, S = n => B2.sock(b, n), lost = b.lost || {}, down = (a, c) => Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2, list = [], add = (s, p, a = 0, sx = 1, sy = 1) => list.push([s, p, a, sx, sy]), st = (a, c) => Math.max(.85, Math.min(1.8, Math.hypot(c.x - a.x, c.y - a.y) / 10.8 / k)), fr = frame(b);
    const leg = (n, ft, up, hoof) => { const s = S(n), j = P[n], e = P[ft]; add(up, s, down(s, j), 1, st(s, j)); add(K.shank(hoof), j, down(j, e), 1, st(j, e)); }, dx = P.chest.x - P.hip.x, dy = P.chest.y - P.hip.y, a = Math.atan2(d * dy, d * dx), m = mid(P.chest, P.hip), raised = b.hold === 'borsten' && !b.act && !f.down;
    leg('ebF', 'haF', K.fore, !lost.legB); leg('ebB', 'haB', K.hind, !lost.legF); add(K.tail, S('tl'), down(S('tl'), P.tip)); if (!lost.armF) add(K.mane, raised ? fr(m, 0, 1) : fr(m, 0, -3), a, 1, raised ? 1.28 + Math.sin(b.t * 30) * .03 : .92); add(K.body(!!lost.torso), m, a); leg('knF', 'ftF', K.hind, !lost.legF); leg('knB', 'ftB', K.fore, !lost.legB);
    const hx = P.head.x - P.chest.x, hy = P.head.y - P.chest.y; add(K.head(o.ex || 'ok', !lost.head), P.head, b.ctl < .5 ? Math.atan2(d * hy, d * hx) * .8 : (hy + (b.hold === 'baeumen' ? 13 : b.trot ? 9 : 0)) * .012 * d + a * .35);
    for (const [s, p, r, sx, sy] of list) Art.put(g, s, p.x, p.y, r, d * k * sx, k * sy, true); for (const [s, p, r, sx, sy] of list) Art.put(g, s, p.x, p.y, r, d * k * sx, k * sy);
    if (lost.armF) { const r = ridge(b), q = fr(mid(r[0], r[1], .4), 0, -3); Art.put(g, K.plaster, q.x, q.y, .2 + a, k, k); }
  }

  // ---------- the armour forged from him. A rune sits where everybody can see it.
  const mark = (b, L, slot, x, y, r) => { const q = L.runes && L.runes[slot]; if (!q) return; const p = new Path2D(); q.pts.forEach(([u, v], i) => i ? p.lineTo(x + u / 50 * r, y + v / 50 * r) : p.moveTo(x + u / 50 * r, y + v / 50 * r)); const { g, l } = b; l.save(); l.globalCompositeOperation = 'destination-out'; l.lineWidth = r * .3 + 1.500; l.stroke(p); l.restore(); g.save(); for (const [w, c] of [[r * .3 + 1.300, '#4a2010'], [r * .22 + .5, '#ff9d2e'], [r * .1 + .2, '#fff0ae']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } g.restore(); };
  const STRAP = [20, 46, 34], PATCH = [28, 44, 56], WEAR = {
    head(b, L) {
      b.wash('M-13 -22 L-20 -36 L-4 -28 Z', fur(), { line: 1.200 }).glaze('M-13 -25 L-17 -32 L-8 -27 Z', 'rgba(230,150,130,.75)').wash('M6 -28 L15 -37 L15 -22 Z', fur(), { line: 1.200 }).glaze('M9 -28 L13 -33 L13 -24 Z', 'rgba(230,150,130,.75)');
      b.wash('M-18 3 Q-23 -31 0 -32 Q23 -31 18 1 L14 1 Q15 -8 12 -10 Q0 -14 -12 -9 Q-14 -4 -13 3 Z', fur()).shade('M-8 -32 Q-22 -26 -18 3 H-13 Q-15 -8 -11 -10 Q-15 -22 -8 -32 Z', .28).wash('M-9 -13 Q-11 -27 0 -28 Q12 -27 11 -13 Q1 -17 -9 -13 Z', PATCH, { line: 1.100 }).ln('M-8 -15 l1.500 2 M-9 -20 l2.500 1 M-7 -25 l2 2 M8 -26 l-2 2 M11 -20 l-2.500 1 M10.500 -15 l-2 1.500', 1.200, .7);
      b.wash('M-3 -30 L-6 -39 L-1 -34 L2 -42 L5 -34 L10 -38 L8 -29 Q2 -32 -3 -30 Z', MANE, { line: 1.100 }); mark(b, L, 'helm', 1, -20.500, 9);
      b.wash('M-13 7 Q-31 7 -28 -13 Q-23 -3 -14 -2 Z', IVORY, { line: 1.200 }).wash('M13 7 Q31 7 29 -13 Q23 -3 14 -2 Z', IVORY, { line: 1.200 }).wash('M-18 -2 L-12 -3 L-11 8 L-17 9 Z', STRAP, { line: 1 }).wash('M18 -3 L12.500 -4 L12 8 L17 8 Z', STRAP, { line: 1 });
    },
    torso(b, L) {
      const d = 'M-11 -5 Q0 -8.500 11 -5 Q16.500 7 14 21 Q0 26 -14 21 Q-16.500 7 -11 -5 Z'; b.wash('M-13 17 L-15 31 L-10 27 L-7 34 L-3 28 L0 35 L4 28 L8 34 L10 27 L15 31 L13 17 Z', fur(30)).wash(d, fur()).shade('M-6 -8 L-12 -6 Q-17.500 7 -15 22 L-6 24 Q-10 8 -6 -8 Z', .26).wash('M-9 0 Q0 -3 9 0 Q11 9 8 17 Q0 20 -8 17 Q-11 9 -9 0 Z', PATCH, { line: 1.200 }).ln('M-9.500 3 l3 .6 M-10 8 l3 0 M-9 13.500 l3 -.6 M9.500 3 l-3 .6 M10 8 l-3 0 M9 13.500 l-3 -.6', 1.300, .75);
      mark(b, L, 'brust', 0, 8.500, 14); b.wash('M-13 -7 Q0 -13 13 -7 L15 -1 L9 -3 L6 1 L2 -2 L-2 1 L-6 -2 L-10 1 L-15 -1 Z', MANE, { line: 1.200 }).wash('M-6 -5 Q0 -1 6 -5 L4 -1 Q0 2 -4 -1 Z', IVORY, { line: 1 });
    },
    upper(b, L) { b.wash('M-7.500 3 L-12 0 L-8.500 -3 L-11 -8 L-6 -7 L-5 -13 L0 -8.500 L5 -13 L6 -7 L11 -8 L8.500 -3 L12 0 L7.500 4 Q0 8 -7.500 3 Z', MANE, { line: 1.200 }).wash('M-5.500 1 Q-6 -6.500 0 -6.500 Q6 -6.500 5.500 1 Q5 9 0 10 Q-5 9 -5.500 1 Z', PATCH, { line: 1.100 }); mark(b, L, 'arme', 0, 1.500, 8); },
    fore(b) { b.wash('M-5.600 -1 L5.600 -1 L7.500 9 L3 7 L0 10 L-3 7 L-7.500 9 Z', fur(), { line: 1.100 }).wash('M-5 2 H5 V5 H-5 Z', STRAP, { line: .9 }); },
    thigh(b, L) { b.wash('M-7 -3 Q0 -7 7 -3 L6.800 10 L3 8.500 L0 12 L-3 8.500 L-6.800 10 Z', fur(), { line: 1.200 }).wash('M-4.600 -2.500 Q0 -4.500 4.600 -2.500 L4.200 6 Q0 8.500 -4.200 6 Z', PATCH, { line: 1 }); },
    shin(b, L) { b.wash('M-7 -6 Q0 -9 7 -6 L6 5 L2 3.500 L0 6 L-2 3.500 L-6 5 Z', PATCH, { line: 1.200 }); mark(b, L, 'beine', 0, 0, 6.500); b.wash('M-5.500 4.500 H6 L11.500 12.500 H-7.500 Z', HOOF, { line: 1.200 }).ln('M2 5 L4 12', 1.300, .9).lift('M4.500 6 h1.500 l3 5 h-2 Z', .35); },
  };
  if (typeof Art !== 'undefined') Art.WEAR.keiler = WEAR;
  const KIND = { keiler: { kit, draw, MAT, DOLL: '<svg viewBox="0 0 46 40" aria-hidden="true"><g stroke-linecap="round"><path data-p="legF" d="M33 27V35"/><path data-p="legB" d="M19 27V35"/><path data-p="armF" d="M17 9L36 11"/><rect data-p="torso" x="13" y="13" width="28" height="16" rx="8"/><circle data-p="head" cx="10" cy="21" r="8"/></g></svg>' } };
  return { KIND, frame, mid, cap, fur, mark, kit: (L, z) => KIND[L.beast].kit(L, z), draw: (g, K, f, b, o) => KIND[K.beast].draw(g, K, f, b, o), doll: k => KIND[k].DOLL, mat(k, z) { const M = Object.values(KIND).find(q => q.MAT[k]).MAT; return Art.keep(['mat', k, z].join(), () => Art.part(z, 42, 48, 21, 24, 70 + k.length, M[k], .8)); } };
})();
if (typeof module !== 'undefined') module.exports = Beasts;
