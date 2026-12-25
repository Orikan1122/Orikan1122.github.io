'use strict';
/* Mining Smasher: rules and numbers only, no drawing. Every value that decides how hard or generous the game is stands here. */
const Logic = (() => {
  const COLS = 6, ROWS = 5, W = 360;
  // the four metals. sw: strength of a sword, ar: life of an armour, v: price
  const TIER = [{ sw: 3.4, ar: 12, v: 11 }, { sw: 6, ar: 22, v: 21 }, { sw: 10.5, ar: 39, v: 40 }, { sw: 18.5, ar: 70, v: 76 }, { sw: 32, ar: 122, v: 140 }, { sw: 55, ar: 211, v: 255 }, { sw: 94, ar: 362, v: 460 }], LAST = TIER.length - 1;
  const KIND = { schwert: { cost: 3, v: 1, blows: 3, from: 1 }, ruestung: { cost: 5, v: 1.8, blows: 4, from: 3 } };
  // how fast the monsters grow from level to level: life, bite. With the veins there is more ore, so from there on they are a bit tougher
  const GROW = [1.28, 1.222];
  // from here on they grow more slowly, in step with what better metal and the smithy can give
  const EASE = 13, SLOW = [1.23, 1.185], KING = 1.35;
  const grow = (i, d) => GROW[i] ** (Math.min(d, EASE) - 1) * SLOW[i] ** Math.max(0, d - EASE);
  // the last metal gets purer with every level below this one, so there is always something better to forge
  const PURE = 25, pure = (S, t) => t === LAST ? Math.max(0, S.depth - PURE) : 0;
  const HIRE = [0, 32, 95, 240];
  // from this level on the ore lies in veins that are pulled out with one stroke of the finger
  const VEIN = 4;
  const UPS = {
    pick: { from: 1, max: 30, cost: l => 14 * 1.5 ** l }, men: { from: 2, max: 3, cost: l => HIRE[l + 1] }, forge: { from: 3, max: 30, cost: l => 26 * 1.55 ** l },
    drop: { from: 4, max: 12, cost: l => 30 * 1.65 ** l }, kumpel: { from: 6, max: 8, cost: l => 60 * 1.7 ** l },
  };
  const dmgAt = l => 1.2 ** l, scale = d => 1.13 ** (d - 1);
  const theme = d => d < 4 ? 0 : d < 7 ? 1 : d < 11 ? 2 : d < 15 ? 3 : d < 19 ? 4 : d < 23 ? 5 : 6;
  // which metal lies here. The new one shows up a little before the rock changes.
  function oreAt(d, r) { const [a, b, p] = d < 3 ? [0, 0, 0] : d < 4 ? [0, 1, .35] : d < 6 ? [0, 1, .7] : d < 7 ? [1, 2, .25] : d < 10 ? [1, 2, .6] : d < 11 ? [2, 3, .3] : d < 14 ? [2, 3, .65] : d < 15 ? [3, 4, .3] : d < 18 ? [3, 4, .65] : d < 19 ? [4, 5, .3] : d < 22 ? [4, 5, .65] : d < 23 ? [5, 6, .3] : d < 26 ? [5, 6, .65] : [6, 6, 0]; return r() < p ? b : a; }
  // the best metal that can lie on this level
  const topOre = d => [3, 6, 10, 14, 18, 22].filter(n => d >= n).length;
  const boss = d => d % 5 === 0;

  // tut: 1 the guided first level, 2 hire somebody, 3 the noise is explained, 0 done
  function fresh(tut = 1) { const S = { tut, v: 1, depth: 1, best: 1, gold: 0, ore: TIER.map(() => 0), up: { pick: 0, forge: 0, drop: 0, kumpel: 0 }, men: [{ i: 0, lvl: 1, xp: 0, w: null, a: null }], sold: {}, wish: 'schwert', made: 0, wins: 0, seen: {} }; dig(S); return S; }
  // a new block of rock below the tunnel
  function dig(S, r = Math.random) {
    if (S.tut === 1) return lesson(S, r); const d = S.depth, n = COLS * ROWS, list = [], put = (k, c, f) => { for (let i = 0; i < c; i++) list.push(f ? f() : { k }); };
    const vein = d < VEIN ? null : veins(S, d, r); if (!vein) put('erz', 9 + (boss(d) ? 2 : 0), () => ({ k: 'erz', t: oreAt(d, r) })); put('gem', d < 2 ? 1 : 2); if (d > 1) put('fass', d < 4 ? 1 : 2); put('stein', Math.min(11, 4 + d)); while (list.length < n - (vein ? vein.size : 0)) list.push({ k: 'erde' });
    // ore likes it a bit deeper, barrels sit in the middle
    const seat = list.map(b => ({ b, w: r() * 1.6 + (b.k === 'erz' ? .28 : b.k === 'gem' ? .75 : b.k === 'fass' ? .45 : b.k === 'erde' ? -.1 : .2) })).sort((a, b) => a.w - b.w).map(e => e.b);
    if (d === 1 && !S.wins) { const e = seat.filter(b => b.k === 'erz'), o = seat.filter(b => b.k !== 'erz'); for (const i of [1, 3, 4]) o.splice(i, 0, e.pop()); for (const b of e) o.splice(7 + Math.floor(r() * (o.length - 6)), 0, b); seat.length = 0; seat.push(...o); }
    if (vein) { const rest = seat.splice(0); for (let i = 0; i < n; i++) seat.push(vein.has(i) ? { k: 'erz', t: vein.get(i) } : rest.shift()); }
    S.field = seat.map((b, i) => { const hp = { erde: 1.8, stein: 4.2, erz: 3, gem: 3.4, fass: 1 }[b.k] * scale(d) * (1 + Math.floor(i / COLS) * .06); return { ...b, hp, max: hp, v: Math.floor(r() * 3), x: .5, y: .5 }; }); S.field.forEach(b => aim(b, r));
    S.noise = 0; S.loud = d === 1 ? 30 : d < VEIN ? 32 : 20; S.sold = {}; S.wish = d < 3 ? 'schwert' : r() < .5 ? 'schwert' : 'ruestung';
    if (S.up.kumpel && S.wins) for (let i = 0; i < S.up.kumpel * 2; i++) S.ore[oreAt(d, r)]++;
  }
  /* Two veins, each drawn as a walk from cell to cell, so there is always a stroke that takes it whole. Never in the top row,
     except for the very first one: it starts right at the surface and shows how it is done. Returns cell -> metal. */
  function veins(S, d, r) {
    const all = new Map(), first = !S.seen.vein, pickOf = L => L[Math.floor(r() * L.length)]; S.lesson = null;
    if (first) { const c = 1 + Math.floor(r() * 4), to = c > 2 ? -1 : 1, path = [c, c + COLS, c + COLS + to, c + COLS + to * 2], t = oreAt(d, r); path.forEach(i => all.set(i, t)); S.lesson = path; }
    for (const len of first ? [5] : boss(d) ? [6, 5] : [5, 4]) {
      const t = oreAt(d, r), row = i => Math.floor(i / COLS), deep = first || all.size ? 2 : 1, free = i => row(i) >= deep && !all.has(i) && !near(i).some(j => all.get(j) === t); let best = [], top = -1;
      for (let k = 0; k < 90; k++) { const p = [COLS + Math.floor(r() * COLS * (ROWS - 1))]; if (!free(p[0])) continue; while (p.length < len) { const o = near(p[p.length - 1]).filter(j => free(j) && !p.includes(j)); if (!o.length) break; p.push(pickOf(o)); } /* the ends lie deeper than the middle, so finding one takes a bit of digging */ const q = p.length * 10 + (row(p[0]) + row(p[p.length - 1]) - 2 * Math.min(...p.map(row))) + r() * 1.500; if (q > top) { top = q; best = p; } }
      best.forEach(i => all.set(i, t));
    }
    return all;
  }
  // everything that hangs together with i and is made of the same metal
  function lode(S, i) { const b = S.field[i], o = b && b.k === 'erz' ? [i] : []; for (const j of o) for (const n of near(j)) { const e = S.field[n]; if (e && e.k === 'erz' && e.t === b.t && !o.includes(n)) o.push(n); } return o; }
  /* One stroke along a vein: starts where air is, goes from neighbour to neighbour. However long, it makes noise only once.
     A whole vein of three or more gives one piece extra. */
  function haul(S, path) {
    const a = S.field[path[0]]; if (path.length < 2 || !a || a.k !== 'erz' || !open(S, path[0]) || new Set(path).size !== path.length || path.some((i, n) => { const b = S.field[i]; return !b || b.k !== 'erz' || b.t !== a.t || (n && !near(path[n - 1]).includes(i)); })) return null;
    const whole = path.length > 2 && lode(S, path[0]).length === path.length, ev = path.map(i => ({ t: 'break', i, b: S.field[i], crit: true })); for (const i of path) S.field[i] = null; S.ore[a.t] += path.length + (whole ? 1 : 0); S.noise = Math.min(S.loud, S.noise + 1); S.seen.vein = 1; S.lesson = null; return { ev, whole, t: a.t, n: path.length };
  }
  // the first rock: three pieces of copper right on top, one clean blow each
  function lesson(S, r) { const at = { 1: 1, 3: 1, 4: 0, 5: 1 }; S.field = Array.from({ length: COLS * ROWS }, (_, i) => { const k = at[i] ? 'erz' : i > 17 && i % 5 === 1 ? 'erz' : i % 7 === 3 ? 'stein' : 'erde', b = { k, t: k === 'erz' ? 0 : undefined, hp: 3, max: 3, v: Math.floor(r() * 3), x: .5, y: .5 }; aim(b, r); return b; }); S.noise = 0; S.loud = 30; S.sold = {}; S.wish = 'schwert'; }
  const aim = (b, r = Math.random) => { const a = r() * 6.28, q = .12 + r() * .15; b.x = .5 + Math.cos(a) * q; b.y = .5 + Math.sin(a) * q; };
  const at = (S, c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : S.field[r * COLS + c];
  const near = i => { const c = i % COLS, r = (i - c) / COLS, o = []; if (r > 0) o.push(i - COLS); if (r < ROWS - 1) o.push(i + COLS); if (c > 0) o.push(i - 1); if (c < COLS - 1) o.push(i + 1); return o; };
  // only what touches air can be hit
  const open = (S, i) => !!S.field[i] && (i < COLS || near(i).some(j => !S.field[j]));
  /* One blow. Returns what happened, in order: { t: hit | break | boom, i, b, crit } */
  function smash(S, i, crit) {
    const ev = [], dmg = dmgAt(S.up.pick), queue = [[i, dmg * (crit ? 3.2 : 1), crit]]; S.noise = Math.min(S.loud, S.noise + 1);
    while (queue.length) {
      const [j, q, c] = queue.shift(), b = S.field[j]; if (!b) continue; b.hp -= q; if (b.hp > .001) { aim(b); ev.push({ t: 'hit', i: j, b, crit: c }); continue; }
      S.field[j] = null; ev.push({ t: 'break', i: j, b, crit: c }); if (b.k === 'erz') S.ore[b.t]++; if (b.k === 'gem') { b.gold = Math.round(5 + S.depth * 2.2); S.gold += b.gold; }
      if (b.k === 'fass') { ev.push({ t: 'boom', i: j }); S.noise = Math.min(S.loud, S.noise + 1); const cc = j % COLS, rr = (j - cc) / COLS; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && at(S, cc + x, rr + y)) queue.push([(rr + y) * COLS + cc + x, dmg * 5, false]); }
      // a clean blow on ore runs on along the vein
      else if (b.k === 'erz' && c) for (const n of near(j)) { const o = S.field[n]; if (o && o.k === 'erz') queue.push([n, dmg * 1.3, false]); }
    }
    if (S.tut === 1) S.noise = Math.round(S.loud * Math.min(1, S.ore[0] / 3)); return ev;
  }
  const full = S => S.noise >= S.loud || S.field.every(b => !b);

  // ---- forging. blows: 0..1 each
  const cls = q => q < .36 ? 0 : q < .62 ? 1 : q < .88 ? 2 : 3;
  const can = (S, k, t) => S.best >= KIND[k].from && S.ore[t] >= KIND[k].cost;
  // three kinds of metal are enough to choose from. What is older can only be sold off,
  // counted from the best metal you really have: an old save far down must never be left without anything to forge.
  const oldest = S => Math.max(0, Math.min(topOre(S.best), S.ore.reduce((a, n, t) => n >= KIND.schwert.cost ? t : a, 0)) - 2), options = S => Object.keys(KIND).flatMap(k => TIER.map((_, t) => ({ k, t })).filter(o => o.t >= oldest(S) && can(S, o.k, o.t)));
  const scrap = S => Math.round(S.ore.reduce((a, n, t) => a + (t < oldest(S) ? n * TIER[t].v * .3 : 0), 0));
  function sellScrap(S) { const g = scrap(S); S.gold += g; S.ore = S.ore.map((n, t) => t < oldest(S) ? 0 : n); return g; }
  function forge(S, k, t, blows) { const q = blows.reduce((a, b) => a + b, 0) / blows.length, u = pure(S, t), m = 1.11 ** S.up.forge * 1.15 ** u, T = TIER[t]; S.ore[t] -= KIND[k].cost; S.made++; return { k, t, u, q, c: cls(q), p: Math.round((k === 'schwert' ? T.sw : T.ar) * (.65 + .75 * q) * m * 10) / 10, v: T.v * KIND[k].v * (.45 + 1.05 * q) * 1.07 ** S.up.forge * 1.15 ** u }; }
  const price = (S, it) => Math.max(1, Math.round(it.v * (S.wish === it.k ? 1.5 : 1) * .8 ** (S.sold[it.k] || 0)));
  function sell(S, it) { const g = price(S, it); S.gold += g; S.sold[it.k] = (S.sold[it.k] || 0) + 1; return g; }
  const slot = k => k === 'schwert' ? 'w' : 'a';
  function equip(S, m, it) { const s = slot(it.k), old = m[s]; m[s] = { k: it.k, t: it.t, u: it.u || 0, c: it.c, q: it.q, p: it.p, v: it.v }; const g = old ? Math.max(1, Math.round(old.v * .5)) : 0; S.gold += g; return g; }
  const life = m => Math.round(28 + 7 * (m.lvl - 1) + (m.a ? m.a.p : 0)), power = m => 1.6 + .8 * (m.lvl - 1) + (m.w ? m.w.p : 0);

  // ---- shop
  const level = (S, u) => u === 'men' ? S.men.length - 1 : S.up[u];
  const cost = (S, u) => { const l = level(S, u); return l >= UPS[u].max ? Infinity : Math.round(UPS[u].cost(l)); };
  const buyable = (S, u) => S.best >= UPS[u].from && S.gold >= cost(S, u);
  function buy(S, u) { if (!buyable(S, u)) return false; S.gold -= cost(S, u); if (u === 'men') S.men.push({ i: S.men.length, lvl: Math.max(1, Math.floor(S.men[0].lvl / 2)), xp: 0, w: null, a: null }); else S.up[u]++; return true; }

  // ---- the fight. Monsters come from the right, x runs from 0 to W
  const BEAST = {
    assel: { hp: 14, atk: 3.4, cd: 1.2, v: 36, w: 27 }, fledermaus: { hp: 7, atk: 2.4, cd: 1, v: 62, w: 20, air: true },
    steinbeisser: { hp: 19, atk: 5.6, cd: 1.7, v: 21, w: 34, shell: true }, koenig: { hp: 105, atk: 8.5, cd: 1.7, v: 17, w: 52, boss: true },
  };
  const drops = S => 3 + Math.min(2, Math.ceil(Math.min(4, S.up.drop) / 2)), dropDmg = S => 8 * 1.21 ** (Math.min(S.depth, EASE) - 1) * (SLOW[0] - .02) ** Math.max(0, S.depth - EASE) * (1 + .22 * Math.floor(S.up.drop / 2) + .1 * Math.max(0, S.up.drop - 4));
  // two that walk into the stalactite together, one for the soldier
  const FIRST = [{ k: 'assel', t: .3, v: 62 }, { k: 'assel', t: .75, v: 62 }, { k: 'assel', t: 2.7, v: 62 }];
  function wave(d, r) {
    const n = Math.min(12, 2 + Math.floor(d * .9)), o = []; let t = .6; if (boss(d)) { for (let i = 0; i < Math.floor(n * .7); i++) { o.push({ k: d > 5 && i % 3 === 1 ? 'fledermaus' : 'assel', t }); t += 1.1; } o.splice(1, 0, { k: 'koenig', t: 1 }); return o; }
    for (let i = 0; i < n; i++) { const k = d > 3 && i % 4 === 2 ? 'steinbeisser' : d > 1 && i % 3 === 1 ? 'fledermaus' : 'assel'; o.push({ k, t }); t += Math.max(.75, 1.9 - d * .08) * (.75 + r() * .5); } return o;
  }
  // whoever was overrun meets weaker monsters next time: 7 % per defeat on the same level, at most 35 %
  const tired = S => 1 - .07 * Math.min(5, S.fails || 0);
  function fight(S, r = Math.random) {
    const d = S.depth, v = (d < VEIN ? 1 : 1.06) * tired(S), h = v * grow(0, d), a = v * grow(1, d), n = drops(S), men = S.men.map(m => ({ m, side: 1, max: life(m), hp: life(m), atk: power(m), cd: .85, t: .3 + r() * .4, w: 18 })).sort((p, q) => q.max - p.max); men.forEach((u, i) => { u.x = u.home = 134 - i * 33; u.reach = 46 + i * 33; });
    return { d, t: 0, men, foes: [], queue: (S.tut === 1 ? FIRST : wave(d, r)).map(q => { const B = q.v ? { ...BEAST[q.k], v: q.v } : BEAST[q.k]; return { ...q, B, side: -1, max: B.hp * h * (B.boss && d > EASE ? KING : 1), hp: B.hp * h * (B.boss && d > EASE ? KING : 1), atk: B.atk * a, cd: B.cd, x: W + 6, t0: q.t, t: .5, shell: !!B.shell, y: B.air ? 62 : 0, p: r() * 6 }; }), drops: Array.from({ length: n }, (_, i) => ({ x: 176 + i * (150 / (n - 1)), s: 'hang', y: 0, v: 0 })), over: '', ev: [], pick: 0, gold: 0, tap: 2 * dmgAt(S.up.pick) * 1.1 ** (d - 1), dd: S.tut === 1 ? 18 : dropDmg(S) };
  }
  const alive = L => L.filter(u => u.hp > 0);
  function hurt(F, u, q, why) { if (u.hp <= 0) return; if (u.shell && why !== 'drop') q *= .35; u.hp -= q; u.hitT = F.t; F.ev.push({ t: 'hurt', u, q, why }); if (u.hp <= 0) { u.hp = 0; u.dead = F.t; F.ev.push({ t: u.side > 0 ? 'ko' : 'die', u, why }); if (u.side < 0) { const g = Math.round((u.B.boss ? 14 : 1) * (1 + F.d * .35)); F.gold += g; u.gold = g; } } }
  function step(F, dt) {
    if (F.over) return; F.t += dt; F.pick = Math.max(0, F.pick - dt);
    while (F.queue.length && F.queue[0].t0 <= F.t) { const u = F.queue.shift(); F.foes.push(u); F.ev.push({ t: 'spawn', u }); } F.queue.sort((a, b) => a.t0 - b.t0);
    const men = alive(F.men), foes = alive(F.foes), front = men.reduce((a, u) => !a || u.x > a.x ? u : a, null), last = men.reduce((a, u) => !a || u.x < a.x ? u : a, null);
    // those behind move up when somebody falls
    men.forEach((u, i) => { const to = 134 - i * 33; u.x += Math.sign(to - u.x) * Math.min(Math.abs(to - u.x), 60 * dt); u.reach = 46 + i * 33; });
    for (const u of men) { if (u.stun > 0) { u.stun -= dt; continue; } u.t -= dt; const e = foes.filter(f => f.x - f.B.w * .6 - u.x < u.reach).sort((a, b) => a.x - b.x)[0]; if (e && u.t <= 0) { u.t = u.cd; u.swing = F.t; F.ev.push({ t: 'swing', u }); u.aim = e; u.blow = .12; } if (u.blow > 0) { u.blow -= dt; if (u.blow <= 0 && u.aim) { hurt(F, u.aim, u.atk * (.85 + Math.random() * .3), 'sword'); u.aim = null; } } }
    const walkers = foes.filter(f => !f.B.air).sort((a, b) => a.x - b.x);
    for (const f of foes) {
      if (f.stun > 0) { f.stun -= dt; continue; } f.t -= dt; if (!front) { f.x -= f.B.v * 2.2 * dt; f.go = true; if (f.x < -20) { F.over = 'lose'; F.ev.push({ t: 'lose' }); return; } continue; }
      const goal = f.B.air ? last : front, i = walkers.indexOf(f), want = f.B.air ? goal.x + 14 : i ? Math.max(front.x + 22 + f.B.w, walkers[i - 1].x + (walkers[i - 1].B.w + f.B.w) * .56) : front.x + 20 + f.B.w * .8; f.go = f.x > want + 1; if (f.go) f.x -= Math.min(f.x - want, f.B.v * dt); if (f.x < want) f.x += Math.min(want - f.x, 40 * dt);
      const hits = f.B.air ? Math.abs(f.x - goal.x) < 26 : f.x - front.x < 26 + f.B.w; if (hits && f.t <= 0) { f.t = f.cd; f.swing = F.t; f.aim = goal; f.blow = .16; } if (f.blow > 0) { f.blow -= dt; if (f.blow <= 0 && f.aim) { hurt(F, f.aim, f.atk * (.85 + Math.random() * .3), 'bite'); if (f.B.boss) for (const m of men) if (m !== f.aim && m.x > f.aim.x - 40) hurt(F, m, f.atk * .35, 'bite'); f.aim = null; } }
    }
    for (const s of F.drops) if (s.s === 'fall') { s.v += 1500 * dt; s.y += s.v * dt; if (s.y > 118) { s.s = 'gone'; s.goneT = F.t; F.ev.push({ t: 'crash', s }); let n = 0; for (const f of alive(F.foes)) { const q = Math.abs(f.x - s.x); if (q < 34 + f.B.w * .5) { n++; if (f.shell) { f.shell = false; F.ev.push({ t: 'shell', u: f }); } hurt(F, f, F.dd * (q < 24 ? 1.25 : .85), 'drop'); f.stun = .8; if (!f.B.boss) f.x += 10; } } for (const m of men) if (Math.abs(m.x - s.x) < 26) { m.stun = 1.2; F.ev.push({ t: 'bonk', u: m }); } if (n > 1) F.ev.push({ t: 'multi', n, s }); } }
    if (!F.queue.length && !alive(F.foes).length) { F.over = 'win'; F.ev.push({ t: 'win' }); }
  }
  const pull = (F, s) => { if (s.s !== 'hang' || F.over) return false; s.s = 'fall'; F.ev.push({ t: 'pull', s }); return true; };
  // the pickaxe of the player, straight onto a monster
  function poke(F, u) { if (F.pick > 0 || F.over || u.hp <= 0) return false; F.pick = .5; hurt(F, u, F.tap * (u.B.air ? 2.2 : 1), 'pick'); if (!u.B.boss) u.x += 5; return true; }
  const need = l => 2 + l * 2;
  function win(S, F) { const d = S.depth, gold = 5 + 3 * d + F.gold + (S.tut === 1 ? 24 : 0), up = []; if (S.tut === 1) S.tut = 2; S.gold += gold; S.wins++; S.fails = 0; for (const u of F.men) { const m = u.m; m.xp += u.hp > 0 ? 2 + (boss(d) ? 2 : 0) : 1; while (m.xp >= need(m.lvl)) { m.xp -= need(m.lvl); m.lvl++; up.push(m); } } S.depth++; const news = Object.keys(UPS).filter(u => UPS[u].from === S.depth && S.best < S.depth), kinds = Object.keys(KIND).filter(k => KIND[k].from === S.depth && S.best < S.depth); S.best = Math.max(S.best, S.depth); dig(S); return { gold, up: [...new Set(up)], news, kinds }; }
  function lose(S, F) { S.fails = (S.fails || 0) + 1; const g = Math.floor(S.gold * .2), o = S.ore.map(n => Math.floor(n / 3)); S.gold += F.gold - g; o.forEach((n, i) => S.ore[i] -= n); for (const u of F.men) { u.m.xp++; if (u.m.xp >= need(u.m.lvl)) { u.m.xp = 0; u.m.lvl++; } } dig(S); return { gold: g, ore: o.reduce((a, b) => a + b, 0), list: o, got: F.gold }; }
  return { LAST, scrap, sellScrap, topOre, PURE, pure, tired, VEIN, lode, haul, near, COLS, ROWS, W, TIER, KIND, UPS, BEAST, theme, boss, fresh, dig, at, open, smash, full, dmgAt, cls, can, options, forge, price, sell, equip, slot, life, power, level, cost, buyable, buy, fight, step, pull, poke, alive, win, lose, need };
})();
if (typeof module !== 'undefined') module.exports = Logic;
