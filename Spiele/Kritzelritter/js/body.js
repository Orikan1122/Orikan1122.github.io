'use strict';
/* Kritzelritter: the paper puppet. Points joined by sticks; springs pull them into a pose. Take the springs away and he collapses.
   x to the right, y downwards, the ground is at y = 0. b.k makes a figure bigger. */
const Body = (() => {
  const NAMES = ['head', 'chest', 'hip', 'ebF', 'haF', 'ebB', 'haB', 'knF', 'ftF', 'knB', 'ftB', 'tip'];
  const RAD = { head: 14, chest: 10, hip: 9, ebF: 4, haF: 4, ebB: 4, haB: 4, knF: 4.5, ftF: 1, knB: 4.5, ftB: 1, tip: 1 };
  const ARM = 11, LEG = 11, SW = 33, NECK = 19, BACK = 25, G = 620, IDLE = { ha: [-25, -47], tip: [-37, -78] };
  const LIMB = { armF: ['ebF', 'haF', 'tip'], armB: ['ebB', 'haB'], legF: ['knF', 'ftF'], legB: ['knB', 'ftB'] };
  /* The defences. sh: shield, ha and tip: sword, hip: how far he sinks, lean: how far the trunk bends forward, up: height above the ground, back: a step away.
     What you see is what stops the stroke. */
  const GUARD = {
    ruhe: { n: '', sh: [21, -44] },
    offen: { n: 'Ohne Deckung', sh: [-20, -28], ha: [-22, -29], tip: [-36, -4] },
    hoch: { n: 'Schild hoch', sh: [8, -63] },
    tief: { n: 'Schild tief', sh: [5, -19] },
    mitte: { n: 'Schild vorn', sh: [21, -44], ha: [-24, -40], tip: [-40, -68] },
    zurueck: { n: 'Weicht zurück', sh: [13, -46], back: 9, lean: -7 },
    quer: { n: 'Klinge über Kopf', sh: [6, -32], ha: [-18, -87], tip: [15, -91], st: 2.3 },
    dach: { n: 'Schild als Dach', sh: [3, -86], ha: [10, -57], tip: [9, -24] },
    lot: { n: 'Klinge vorn', sh: [-21, -26], ha: [17, -34], tip: [24, -68] },
    kreuz: { n: 'Doppelte Deckung', sh: [20, -56], ha: [-19, -30], tip: [13, -13] },
    ducken: { n: 'Duckt sich', sh: [23, -34], ha: [-20, -34], tip: [-46, -48], hip: 9, lean: 9 },
    sprung: { n: 'Springt hoch', sh: [6, -12], ha: [-22, -50], tip: [-40, -78], up: 23 },
    knien: { n: 'Er kniet!', sh: [-22, -20], ha: [-22, -26], tip: [-40, -4], hip: 11, lean: 7 },
    riese: { n: '', sh: [22, -58], ha: [-24, -58], tip: [-36, -88] },
    reiten: { n: '', sh: [15, -37], ha: [-4, -33], tip: [47, -43], ride: 1, up: 31 },
    igel: { n: 'Igelt sich ein', sh: [21, -42], ha: [-18, -87], tip: [15, -91], st: 2.3 },
  };

  // measures and postures of the dragon: he stands on the same points, but his sword arm is a wing and the sword is his tail
  const DRAKE = { neck: 33, back: 27, armF: 23, armB: 12, leg: 12, sw: 46, min: 44, tail: true };
  const DGUARD = {
    ruhe: { n: '', wing: [-34, -78], claw: [16, -30], tail: [-62, -8] },
    fluegel: { n: 'Flügel vorn', wing: [16, -66], claw: [14, -22], tail: [-60, -10], sh: [13, -46], r: 1.35 },
    haube: { n: 'Flügel als Dach', wing: [2, -100], claw: [18, -30], tail: [-58, -30], sh: [16, -84], r: 1.25 },
    schweif: { n: 'Schwanz vorn', wing: [-36, -72], claw: [12, -30], tail: [30, -7], low: 1 },
    peitsche: { n: 'Schwanz hoch', wing: [-20, -40], claw: [18, -34], tail: [-14, -72], head: [20, -58] },
    kauern: { n: 'Kauert sich hin', wing: [-30, -52], claw: [22, -12], tail: [-58, -4], hip: 8, head: [30, -40], sh: [28, -18], r: 1 },
    flattern: { n: 'Fliegt auf', wing: [-30, -100], claw: [14, -26], tail: [-52, 8], up: 20 },
    offen: { n: 'Ohne Deckung', wing: [-40, -50], claw: [18, -20], tail: [-62, -4] },
  };
  // beasts bring their own rig: see beasts.js
  const RIGS = {}, rigOf = b => RIGS[b.dim.rig];
  const guards = b => b.dim.rig ? rigOf(b).GUARD : b.dim.tail ? DGUARD : GUARD;

  function make(x, dir, k = 1, o = {}) { const b = { dim: o.beast ? RIGS[o.beast].DIM : o.dragon ? DRAKE : { neck: NECK, back: BACK, armF: ARM, armB: ARM, leg: LEG, sw: o.sw || SW, min: 34 }, home: x, x, dir, k, y: 0, p: {}, tg: {}, ctl: 1, hold: 'ruhe', st: 1, act: null, mood: 'idle', off: {}, t: Math.random() * 9, armed: true, lift: 0, big: 1 }; pose(b); for (const n of NAMES) { const t = b.tg[n]; b.p[n] = { x: t.x, y: t.y, vx: 0, vy: 0 }; } return b; }
  // shoulders and hip joints ride on the trunk
  function sock(b, n) {
    const c = b.p.chest, h = b.p.hip, dx = h.x - c.x, dy = h.y - c.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, d = b.dir, rx = uy * d, ry = -ux * d, k = b.k;
    if (b.dim.rig) { const [o, a, s] = b.dim.sock[n], q = o === 'c' ? c : h; return { x: q.x + (ux * a + rx * s) * k, y: q.y + (uy * a + ry * s) * k }; }
    if (b.dim.tail) { const [o, a, s] = { ebF: [c, 0, -7], ebB: [c, 9, 6], knF: [h, 2, -7], knB: [c, 12, -2], tl: [h, -3, -9] }[n]; return { x: o.x + (ux * a + rx * s) * k, y: o.y + (uy * a + ry * s) * k }; }
    const [o, a, s] = { ebF: [c, 4, -10], ebB: [c, 4, 9], knF: [h, 0, -5.5], knB: [h, 0, 5.5] }[n]; return { x: o.x + (ux * a + rx * s) * k, y: o.y + (uy * a + ry * s) * k };
  }
  function drakePose(b) {
    const T = b.tg, d = b.dir, k = b.k, U = DGUARD[b.hold] || DGUARD.ruhe, A = b.act, t = b.t, X = b.x, Y = b.lift, set = (n, x, y, ks = 300, c = 17) => { T[n] = { x: X + x * d * k, y: Y + y * k, k: ks, c }; };
    const win = b.mood === 'win', br = Math.sin(t * 2.3) * 1.2, low = (U.hip || 0) + (b.off.legF ? 3 : 0) + (b.off.legB ? 3 : 0), fly = U.up ? Math.sin(t * 13) * 11 : win ? Math.sin(t * 9) * 16 : Math.sin(t * 2.3) * 2.2, H = !A && U.head || [21, -73], roar = A && A.kind === 'fire' ? 5 : 0;
    set('hip', -11, -25 + low * .7); set('chest', 6, -42 + low + br * .4); set('head', H[0] + roar, H[1] + br + (win ? -8 : 0) + low * .4, 260, 13);
    set('ftF', -15, U.up ? -4 : 0, 600, 34); set('knF', -17, -12); set('ftB', 11, U.up ? -5 : 0, 600, 34); set('knB', 10, -12);
    const w = U.wing; set('ebF', (w[0] - 2) / 2 - 7, (w[1] - 46) / 2 + low - fly * .4, 330, 20); set('haF', w[0], w[1] + low - fly, 420, 24); set('ebB', 14, -28 + low, 260); set('haB', U.sh ? U.sh[0] : U.claw[0], (U.sh ? U.sh[1] : U.claw[1]) + low * .4, 420, 26); set('tip', U.tail[0], U.tail[1] + Math.sin(t * 2.9) * 2.4, U.low || b.hold === 'peitsche' ? 640 : 210, U.low ? 34 : 13);
    if (A && A.pt) { const q = A.pt; if (A.kind === 'bite' || A.kind === 'butt') T.head = { x: q.x - 10 * d, y: q.y, k: 1500, c: 66 }; if (A.kind === 'claw') T.haB = { x: q.x, y: q.y, k: 2400, c: 90 }; if (A.kind === 'fire') { const a = Math.atan2(q.y - b.p.head.y, (q.x - b.p.head.x) * d); b.aim = a; } }
  }
  function pose(b) {
    if (b.dim.rig) return rigOf(b).pose(b);
    if (b.dim.tail) return drakePose(b);
    const T = b.tg, d = b.dir, k = b.k, U = GUARD[b.hold] || GUARD.ruhe, A = b.act, t = b.t, X = b.x - (A ? 0 : (U.back || 0) * d), Y = b.lift, set = (n, x, y, ks = 300, c = 17) => { T[n] = { x: X + x * d * k, y: Y + y * k, k: ks, c }; };
    const win = b.mood === 'win', br = Math.sin(t * 3.1) * .9, hop = win ? Math.abs(Math.sin(t * 7)) * 11 : (b.off.legF || b.off.legB) ? Math.abs(Math.sin(t * 5.2)) * 2.5 : 0, le = (A ? 3.5 : U.lean || 0), duck = A ? 0 : U.hip || 0;
    const low = (b.off.legF && b.off.legB ? 9 : 0) + duck - (U.ride ? hop * .4 : hop);
    set('hip', 0, -21.5 + low); set('chest', 1 + le, -46 + br * .6 + low * 1.25); set('head', 2 + le * 1.5 + Math.sin(t * 1.7) * .8, -65 + br + low * 1.4, 210, 11);
    const tuck = U.up && !A && !win; if (U.ride) { set('ftF', 3, -2, 600, 34); set('knF', 6, -13); set('ftB', 6, -3, 600, 34); set('knB', 9, -14); } else { set('ftF', tuck ? -10 : -8, win ? -hop : tuck ? -5 : 0, 600, 34); set('knF', tuck ? -10 : -7.4 - duck * .4, -11 - hop); set('ftB', tuck ? 11 : 8, win ? -hop : tuck ? -8 : 0, 600, 34); set('knB', tuck ? 12 : 8.4 + duck * .5, -11 - hop); }
    if (win) { set('ebF', -15, -52 - hop); set('haF', -14, -64 - hop); set('tip', -8 + Math.sin(t * 9) * 9, -97 - hop); }
    else { const h = !A && U.ha || IDLE.ha, q = !A && U.tip || IDLE.tip, g = !A && U.ha ? .3 : 1; set('ebF', (h[0] - 14) / 2, (h[1] - 42) / 2 + low + 3, g < 1 ? 420 : 300); set('haF', h[0], h[1] + br * g + low * .8, g < 1 ? 700 : 300, g < 1 ? 36 : 17); set('tip', q[0] + Math.sin(t * 2.3) * 1.6 * g, q[1] + br * g + low * .8, g < 1 ? 700 : 260, g < 1 ? 36 : 13); }
    const H = U.sh; set('ebB', (H[0] + 9) / 2, (H[1] - 44) / 2 + br * .5 + low * .5, 260); set('haB', H[0], H[1] + br * .6 + low * .5, 420, 26); if (b.mood === 'sad') set('head', 5, -60 + low);
    if (A && A.pt) {
      const q = A.pt, strong = (n, x, y, ks = 2600, c = 92) => { T[n] = { x, y, k: ks, c }; };
      if (A.kind === 'sword') { const s = sock(b, 'ebF'), dx = q.x - s.x, dy = q.y - s.y, L = Math.hypot(dx, dy) || 1, r = Math.min(ARM * 2 * k, Math.max(8, L - b.dim.sw * k)); strong('tip', q.x, q.y); strong('haF', s.x + dx / L * r, s.y + dy / L * r); strong('ebF', s.x + dx / L * r / 2 - dy / L * 3, s.y + dy / L * r / 2 + 2, 900, 50); }
      if (A.kind === 'fist') { strong('haB', q.x, q.y); const s = sock(b, 'ebB'); strong('ebB', (s.x + q.x) / 2, (s.y + q.y) / 2 + 2, 900, 50); }
      if (A.kind === 'kick') { const n = b.off.legB ? 'F' : 'B', s = sock(b, 'kn' + n); strong('ft' + n, q.x, q.y); strong('kn' + n, (s.x + q.x) / 2, (s.y + q.y) / 2 - 2, 900, 50); T.chest.x -= 7 * d; T.head.x -= 11 * d; }
      if (A.kind === 'butt') { strong('head', q.x - 9 * d, q.y, 1500, 66); T.chest.x += 7 * d; }
    }
  }
  // How far does he have to step to reach the point with sword, fist, foot or head?
  function reachX(b, kind, q) { const d = b.dir, k = b.k; if (b.dim.rig) return q.x - d * b.dim.reach * k; if (b.dim.tail) return kind === 'fire' ? b.home : q.x - d * (kind === 'claw' ? 24 : 34) * k; const R = { sword: 18 + b.dim.sw, fist: 23, kick: 25, butt: 20 }[kind] * k, y0 = { sword: -42, fist: -42, kick: -22, butt: -62 }[kind] * k, dy = Math.min(Math.abs(q.y - y0), R * .96), need = Math.sqrt(R * R - dy * dy), off = { sword: -10, fist: 9, kick: 5, butt: 4 }[kind] * k; return q.x - d * (need + off); }

  function stick(a, b, L, wa, wb, min) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || .01; if (min && l > L) return; const e = (l - L) / l / (wa + wb); a.x += dx * e * wa; a.y += dy * e * wa; b.x -= dx * e * wb; b.y -= dy * e * wb; }
  function step(b, dt, wall = 95) {
    b.t += dt; const M = b.dim, GG = guards(b), U = GG[b.hold] || GG.ruhe, k = b.k, up = b.act && !U.ride || b.ctl < 1 ? 0 : -(U.up || 0) * k; b.lift += (up - b.lift) * (1 - Math.exp(-dt * 9)); b.st += ((!b.act && U.st || 1) - b.st) * (1 - Math.exp(-dt * 12)); if (b.ctl > 0) pose(b);
    const P = b.p, loose = {}; for (const l in b.off) if (b.off[l] && LIMB[l]) for (const n of LIMB[l]) loose[n] = 1;
    for (const n of NAMES) {
      const p = P[n], t = b.tg[n]; p.ox = p.x; p.oy = p.y; let q = b.ctl * b.ctl; if (loose[n] && !(b.act && b.act.kind === 'kick' && n[1] === 't') && !((M.tail || M.rig) && n === 'tip')) q = 0; const c = t.c * q + .8 * (1 - q);
      p.vx += ((t.x - p.x) * t.k * q - p.vx * c) * dt; p.vy += ((t.y - p.y) * t.k * q - p.vy * c + G * (1 - q)) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    const armF = M.armF * k * b.st, shB = M.rig ? 1 : M.tail ? U.sh && !b.act ? 2.6 : 1 : GUARD[b.hold] && !b.act && Math.abs(U.sh[1]) > 62 ? 2 : 1;
    for (let i = 0; i < 7; i++) {
      stick(P.head, P.chest, M.neck * k, .6, .4); stick(P.chest, P.hip, M.back * k, .5, .5); stick(P.head, P.hip, M.min * k, .5, .5, true);
      for (const [a, h, L] of [['ebF', 'haF', armF], ['ebB', 'haB', M.armB * k * shB], ['knF', 'ftF', M.leg * k], ['knB', 'ftB', M.leg * k]]) { const s = sock(b, a), o = M.rig ? M.sock[a][0] === 'c' ? P.chest : P.hip : a[0] === 'e' || M.tail && a === 'knB' ? P.chest : P.hip, bx = s.x, by = s.y, e = P[a]; stick(s, e, L, .16, .84); o.x += s.x - bx; o.y += s.y - by; stick(e, P[h], L, .5, .5); }
      if (M.tail || M.rig) { const s = sock(b, 'tl'), bx = s.x, by = s.y; stick(s, P.tip, M.sw * k, .1, .9); P.hip.x += s.x - bx; P.hip.y += s.y - by; } else if (b.armed) stick(P.haF, P.tip, M.sw * k, .3, .7);
      for (const n of NAMES) { const p = P[n], r = (M.rad && M.rad[n] || RAD[n]) * k; if (p.y > -r) { p.y = -r; p.hit = true; } const w = wall - r * .75; if (p.x < -w) p.x = -w; if (p.x > w) p.x = w; }
    }
    for (const n of NAMES) { const p = P[n]; p.vx = (p.x - p.ox) / dt; p.vy = (p.y - p.oy) / dt; if (p.hit) { p.vx *= b.ctl > .5 ? 1 : .9; p.hit = false; } const v = Math.hypot(p.vx, p.vy); if (v > 900) { p.vx *= 900 / v; p.vy *= 900 / v; } }
  }
  function shove(b, names, vx, vy) { for (const n of names) { b.p[n].vx += vx; b.p[n].vy += vy; } }
  // two puppets bump into each other
  function collide(a, b) { const R = { head: 15, chest: 12, hip: 10 }; let hit = 0; for (const m in R) for (const n in R) { const p = a.p[m], q = b.p[n], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, o = R[m] * a.k + R[n] * b.k - d; if (o > 0) { const ux = dx / d, uy = dy / d; p.x -= ux * o * .5; p.y -= uy * o * .5; q.x += ux * o * .5; q.y += uy * o * .5; const v = (p.vx - q.vx) * ux + (p.vy - q.vy) * uy; if (v > 0) { p.vx -= ux * v * .6; p.vy -= uy * v * .6; q.vx += ux * v * .6; q.vy += uy * v * .6; hit = Math.max(hit, v); } } } return hit; }

  const seg = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a.x - dx * t, y - a.y - dy * t); };
  const shieldR = b => 12.6 * b.k * b.big;
  // what stops a stroke here: the shield, the blade, or nothing
  function block(b, x, y, shield) { const P = b.p; if (b.dim.rig) return rigOf(b).steel(b).some(([p, q, w]) => seg(x, y, p, q) < w * b.k) ? 'blade' : null; if (b.dim.tail) { const U = DGUARD[b.hold] || DGUARD.ruhe; if (U.sh && !b.off.armF && Math.hypot(x - P.haB.x, y - P.haB.y) < 12.6 * b.k * U.r) return 'shield'; if ((b.hold === 'schweif' || b.hold === 'peitsche') && b.armed && tail(b).some((q, i, a) => i && seg(x, y, a[i - 1], q) < 3.4 * b.k)) return 'blade'; return null; } if (shield && Math.hypot(x - P.haB.x, y - P.haB.y) < shieldR(b)) return 'shield'; if (b.armed && !b.off.armF) { const h = P.haF, t = P.tip, q = { x: h.x + (t.x - h.x) * .14, y: h.y + (t.y - h.y) * .14 }; if (seg(x, y, q, t) < 2.1 * b.k) return 'blade'; } return null; }
  // which part lies under a point?
  function at(b, x, y, shield, steel = true) {
    const P = b.p, s = n => sock(b, n), k = b.k; if (steel) { const g = block(b, x, y, shield); if (g) return g; }
    if (b.dim.rig) return rigOf(b).at(b, x, y, seg);
    if (b.dim.tail) { if (Math.hypot(x - P.head.x, y - P.head.y) < 14 * k) return 'head'; if (seg(x, y, P.chest, P.hip) < 15 * k || seg(x, y, P.head, P.chest) < 6.5 * k) return 'torso'; if (Math.min(seg(x, y, s('knF'), P.knF), seg(x, y, P.knF, P.ftF)) < 6 * k) return 'legF'; if (Math.min(seg(x, y, s('knB'), P.knB), seg(x, y, P.knB, P.ftB)) < 6 * k) return 'legB'; if (Math.min(seg(x, y, s('ebF'), P.ebF), seg(x, y, P.ebF, P.haF)) < 7 * k) return 'armF'; if (seg(x, y, P.ebB, P.haB) < 4.5 * k) return 'armB'; return null; }
    if (Math.hypot(x - P.head.x, y - P.head.y + 1) < 17 * k) return 'head';
    if (Math.min(seg(x, y, s('ebF'), P.ebF), seg(x, y, P.ebF, P.haF)) < 5 * k) return 'armF';
    if (Math.min(seg(x, y, s('ebB'), P.ebB), seg(x, y, P.ebB, P.haB)) < 5 * k) return 'armB';
    if (seg(x, y, P.chest, P.hip) < 13 * k) return 'torso';
    if (Math.min(seg(x, y, s('knF'), P.knF), seg(x, y, P.knF, P.ftF)) < 5.5 * k) return 'legF';
    if (Math.min(seg(x, y, s('knB'), P.knB), seg(x, y, P.knB, P.ftB)) < 5.5 * k) return 'legB';
    return null;
  }
  // the tail as a chain of points, from the hip to its tip in a soft curve
  function tail(b) { const a = sock(b, 'tl'), e = b.p.tip, d = b.dir, mx = (a.x + e.x) / 2, my = Math.min(-3, (a.y + e.y) / 2 + (b.hold === 'schweif' ? 14 : 9) * b.k), o = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; o.push({ x: u * u * a.x + 2 * u * t * mx + t * t * e.x, y: u * u * a.y + 2 * u * t * my + t * t * e.y }); } return o; }
  const mid = (a, c, q = .5) => ({ x: a.x + (c.x - a.x) * q, y: a.y + (c.y - a.y) * q });
  const spot = (b, part) => { const P = b.p; if (b.dim.rig) return rigOf(b).spot(b, part); return { head: P.head, torso: mid(P.chest, P.hip), armF: P.ebF, armB: P.ebB, legF: P.knF, legB: P.knB }[part]; };
  // places where a golden gap can open
  function openings(b) { const P = b.p, k = b.k, d = b.dir, o = [], add = (part, p, dx, dy) => o.push({ part, x: p.x + dx * d * k, y: p.y + dy * k }), m = mid(P.chest, P.hip); if (b.dim.rig) { rigOf(b).openings(b, add, m, mid); return o; } if (b.dim.tail) { add('head', P.head, 2, -8); add('head', P.head, -4, 3); add('head', P.head, 11, 5); add('torso', m, 0, 6); add('torso', m, -7, -4); add('torso', P.chest, 2, 0); add('torso', mid(P.head, P.chest, .55), 0, 0); add('torso', P.hip, -4, 2); add('armF', P.ebF, 0, 0); add('armF', mid(P.ebF, P.haF, .6), 0, 0); add('legF', P.knF, 0, 0); add('legF', mid(P.knF, P.ftF), 0, 0); add('legB', P.knB, 0, 0); add('legB', mid(P.knB, P.ftB), 0, 0); return o; } add('head', P.head, 0, -12); add('head', P.head, -10, 1); add('head', P.head, 9, 3); add('head', P.head, 2, -2); add('torso', m, 6, -5); add('torso', m, -6, 2); add('torso', m, 4, 8); add('torso', P.chest, 0, 4); add('armF', P.ebF, 0, 0); add('armB', P.ebB, 0, 0); add('legF', mid(P.knF, P.ftF), 0, 0); add('legB', mid(P.knB, P.ftB), 1, 0); add('legF', P.knF, 0, -3); add('legB', P.knB, 0, -3); return o; }
  // where will he stand once the pose is taken? A copy runs ahead.
  function ahead(b, hold, t = .7) { const c = { ...b, hold, x: b.home, ctl: 1, act: null, mood: 'idle', off: { ...b.off }, tg: {}, p: {} }; for (const n of NAMES) c.p[n] = { ...b.p[n] }; for (let i = 0; i < t * 60; i++) step(c, 1 / 60); return c; }
  return { make, step, pose, sock, shove, collide, at, block, spot, openings, ahead, reachX, shieldR, NAMES, LIMB, ARM, LEG, SW, BACK, NECK, GUARD, DGUARD, RIGS, guards, tail };
})();
if (typeof module !== 'undefined') module.exports = Body;
