'use strict';
/* Zyklopp: the rules. Nothing here draws, so a whole day can also be played by a test.
   The field is flat: x to the side, d is the distance from the city wall. The ball hangs on a rubber band,
   so it is a weight on a spring: thrown out it slows down, turns round and comes back faster and faster. */
const Logic = (() => {
  const D = 900, PD = .5, C = (1 / PD - 1) / D, TAU = Math.PI * 2;
  // fu: height of the field on the screen, hw: half its width, both in units of the front edge
  const view = { fu: 430, hw: 180 };
  const size = d => 1 / (1 + C * Math.max(-200, d)), up = d => (1 - size(d)) / (1 - PD) * view.fu, slope = () => C / (1 - PD) * view.fu;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

  // ---- what can be bought
  const UPS = {
    reach: { max: 6, cost: 20, grow: 1.6 }, power: { max: 6, cost: 25, grow: 1.65 }, size: { max: 5, cost: 30, grow: 1.75 },
    weight: { max: 10, cost: 28, grow: 1.6 }, wall: { max: 10, cost: 22, grow: 1.5 }, aim: { max: 3, cost: 25, grow: 1.7 },
  };
  // Balls. dmg and fx have one value for each of three steps. hurt: how much a hit on your own people costs.
  // t: the karma step that is needed (above 0 good, below 0 evil). vs: what the ball is made for.
  const BALLS = {
    stein: { cost: 0, up: 50, dmg: [1, 1.300, 1.600], hurt: 1, vs: ['bandit'] },
    stachel: { cost: 100, day: 3, dmg: [1.400, 1.700, 2], hurt: 1.500, vs: ['schild'] },
    eis: { cost: 130, day: 5, dmg: [.8, 1, 1.200], fx: [2.600, 3.400, 4.200], hurt: 1, vs: ['wolf', 'faenger'] },
    blitz: { cost: 160, day: 7, dmg: [.9, 1.100, 1.300], fx: [2, 3, 4], hurt: 1, vs: ['bandit', 'bandit', 'bandit'] },
    amboss: { cost: 190, day: 9, dmg: [1.200, 1.400, 1.600], fx: [2, 2.500, 3], hurt: 1.500, vs: ['troll', 'koenig'] },
    wolle: { cost: 90, t: 1, dmg: [.85, 1.050, 1.250], fx: [1.400, 2, 2.600], hurt: 0, vs: ['magd', 'bauer'] },
    sonne: { cost: 170, t: 3, dmg: [1.200, 1.450, 1.700], fx: [1, 1.500, 2], hurt: 0, vs: ['drache'] },
    glut: { cost: 90, t: -1, dmg: [1.100, 1.350, 1.600], fx: [95, 115, 135], hurt: 1.300, vs: ['bandit', 'bandit'] },
    schatten: { cost: 170, t: -3, dmg: [1.300, 1.600, 1.900], hurt: 1.500, vs: ['schild', 'troll'] },
  };
  // Improvements that belong to one side of karma. t: the step they need. Bought ones rest while the karma does not fit.
  const KUPS = {
    topf: { t: 1, max: 3, cost: 35, grow: 1.600, fx: [2, 4, 6] }, glocke: { t: 1, max: 2, cost: 50, grow: 1.800, fx: [1, 2] }, bogen: { t: 2, max: 3, cost: 45, grow: 1.600, fx: [1.500, 2, 2.500] },
    stiefel: { t: -1, max: 3, cost: 45, grow: 1.600, fx: [20, 40, 60] }, geld: { t: -1, max: 3, cost: 40, grow: 1.700, fx: [12, 26, 42] }, suppe: { t: -2, max: 3, cost: 35, grow: 1.600, fx: [12, 18, 25] },
  }, HIRE = 2;
  // Karma goes from -500 to 500, with four steps on either side. The first is quick to reach, each later one takes longer. Every step adds something, see the texts.
  const KMAX = 500, STEP = [40, 120, 250, 420];
  // Saves from before had shorter steps: everybody stays on the step he has reached.
  const OLD = [0, 40, 100, 180, 260, 300], stretch = k => { const a = Math.min(300, Math.abs(k)), N = [0, ...STEP, KMAX]; let i = 0; while (i < 4 && a >= OLD[i + 1]) i++; return Math.sign(k) * Math.round(N[i] + (a - OLD[i]) / (OLD[i + 1] - OLD[i]) * (N[i + 1] - N[i])); };
  const tier = k => { let n = 0; while (n < 4 && Math.abs(k) >= STEP[n]) n++; return n && (k < 0 ? -n : n); };
  const RAGE = [1, 1.200, 1.350, 1.500, 1.700], CREW = [0, 2, 3, 4, 6];
  const reach = (S, t) => { const now = tier(S.karma); return !t || (t > 0 ? now >= t : now <= t); }, kfits = (S, k) => reach(S, KUPS[k].t), klevel = (S, k) => S.kup[k] || 0, kup = (S, k) => klevel(S, k) && kfits(S, k) ? KUPS[k].fx[klevel(S, k) - 1] : 0;
  const fits = (S, b) => { const t = BALLS[b].t || 0, now = tier(S.karma); return !t || (t > 0 ? now >= t : now <= t); };
  const level = (S, b) => S.lv[b] || 1, gun = (S, b) => { const B = BALLS[b], i = level(S, b) - 1; return { dmg: B.dmg[i], fx: B.fx ? B.fx[i] : 0, hurt: B.hurt }; };
  const cut = S => S.boost.rabatt ? .75 : 1, price = (S, u) => Math.round(UPS[u].cost * UPS[u].grow ** S.up[u] * cut(S)), kprice = (S, k) => k === 'soeldner' ? Math.round((18 + 4 * S.day) * cut(S)) : Math.round(KUPS[k].cost * KUPS[k].grow ** klevel(S, k) * cut(S)), ballPrice = (S, b) => { const B = BALLS[b]; return Math.round((S.balls.includes(b) ? (B.up || B.cost) * (level(S, b) < 2 ? .9 : 1.600) : B.cost) * cut(S)); };
  const stats = S => ({ reach: 610 + 55 * S.up.reach, om: 2.3 + .17 * S.up.power, r: 13 + 2.300 * S.up.size, dmg: 1 + .5 * S.up.weight, wall: 12 + 4 * S.up.wall, aim: [.45, .65, .85, 1][S.up.aim] });
  const fresh = () => ({ v: 3, day: 1, best: 1, gold: 0, karma: 0, up: { reach: 0, power: 0, size: 0, weight: 0, wall: 0, aim: 0 }, balls: ['stein'], lv: {}, kup: {}, ball: 'stein', seen: {}, told: [], boost: {}, ends: {}, sum: { throws: 0, saved: 0, down: 0 } });
  const openBall = (S, b) => S.best >= (BALLS[b].day || 1) && fits(S, b);
  const canBall = (S, b) => openBall(S, b) && S.gold >= ballPrice(S, b) && !(S.balls.includes(b) && level(S, b) > 2);
  function buy(S, u) { if (UPS[u]) { const c = price(S, u); if (S.up[u] >= UPS[u].max || S.gold < c) return false; S.gold -= c; S.up[u]++; return true; } if (!BALLS[u] || !canBall(S, u)) return false; S.gold -= ballPrice(S, u); if (S.balls.includes(u)) S.lv[u] = level(S, u) + 1; else { S.balls.push(u); S.ball = u; } return true; }
  // a hired sword stays for one day and only works for somebody who is neither loved nor feared
  const canK = (S, k) => S.gold >= kprice(S, k) && (k === 'soeldner' ? tier(S.karma) === 0 && (S.boost.soeldner || 0) < HIRE : kfits(S, k) && klevel(S, k) < KUPS[k].max);
  function buyK(S, k) { if (!canK(S, k)) return false; S.gold -= kprice(S, k); if (k === 'soeldner') S.boost.soeldner = (S.boost.soeldner || 0) + 1; else S.kup[k] = klevel(S, k) + 1; return true; }
  const belt = S => Object.keys(BALLS).filter(b => S.balls.includes(b) && fits(S, b));
  const usable = S => fits(S, S.ball) ? S.ball : 'stein';

  // ---- who comes. h: height of the middle of the body, r: its radius
  const FOE = {
    bandit: { hp: 1, v: 47, h: 34, r: 19, gold: 3, bite: 1, pt: 1 }, wolf: { hp: 1, v: 98, h: 19, r: 19, gold: 4, bite: 1, pt: 1.5, from: 4 },
    schild: { hp: 1, v: 40, h: 34, r: 20, gold: 6, bite: 1, pt: 2, from: 3, shield: 3 }, faenger: { hp: 1.5, v: 64, h: 34, r: 19, gold: 7, bite: 1, pt: 2, from: 6 },
    troll: { hp: 7, v: 27, h: 46, r: 37, gold: 14, bite: 3, pt: 4.5, from: 7, heavy: 1 }, drache: { hp: 4, v: 95, h: 88, r: 31, gold: 13, bite: 0, pt: 4, from: 8, fly: 1 },
    drachin: { hp: 14, v: 120, h: 104, r: 50, gold: 60, bite: 0, boss: 1, fly: 1, heavy: 1 }, koenig: { hp: 15, v: 17, h: 56, r: 38, gold: 90, bite: 4, boss: 1, shield: 6, heavy: 1 }, bruder: { hp: 26, v: 9, h: 88, r: 50, gold: 130, bite: 5, boss: 1, heavy: 1 },
    uropa: { hp: 46, v: 0, h: 112, r: 78, gold: 300, bite: 0, boss: 1, heavy: 1 },
  };
  const PLAN = {
    1: { bandit: 7, folk: 2 }, 2: { bandit: 11, folk: 3 }, 3: { bandit: 9, schild: 3, folk: 4 }, 4: { bandit: 9, wolf: 5, folk: 4 }, 5: { drachin: 1, bandit: 8, folk: 3 },
    6: { bandit: 9, faenger: 4, schild: 2, folk: 7 }, 7: { bandit: 9, wolf: 5, troll: 1, folk: 5 }, 8: { bandit: 9, drache: 2, schild: 3, folk: 5 }, 9: { bandit: 9, faenger: 3, wolf: 5, troll: 2, folk: 7 }, 10: { koenig: 1, bandit: 11, schild: 3, folk: 5 },
  };
  // Every fifth day bosses. The story has five of these days and ends on day 25. Afterwards the days go on without an end, with other groups of bosses.
  // Saves that were already further get the last day of the story on their next boss day (S.fin).
  const TALE = 25, SETS = { drachin: ['drachin'], koenig: ['koenig'], bruder: ['bruder'], paar: ['koenig', 'drachin'], uropa: ['uropa'], duo: ['bruder', 'drachin'], bande: ['koenig', 'bruder'], alle: ['koenig', 'bruder', 'drachin'] }, STORY = ['drachin', 'koenig', 'bruder', 'paar', 'uropa'];
  const fin = S => S.fin || TALE, bossOf = (day, end = TALE) => day % 5 ? null : day === end ? 'uropa' : day < TALE ? STORY[day / 5 - 1] : ['uropa', 'duo', 'bande', 'paar', 'alle'][day / 5 % 5];
  // life of the bosses, so that every one of these days is a fair fight
  const EASE = { drachin: .85, koenig: .65, bruder: .55, paar: .85, uropa: 1.900, duo: .7, bande: .7, alle: .6 }, CROWD = { paar: .4, uropa: .3, alle: .35 };
  // the next bosses within two days, with the weight of the ball that makes it a fair fight
  const ahead = S => { const day = Math.ceil(S.day / 5) * 5; return day - S.day > 2 ? null : { k: bossOf(day, fin(S)), day, left: day - S.day, need: Math.min(UPS.weight.max, day / 5 + 1) }; };
  function plan(day, end = TALE) {
    if (PLAN[day]) return { ...PLAN[day] }; const o = { folk: 5 + day % 3 }, B = bossOf(day, end); let pts = 3 + day * HARD.pts; if (B) { for (const k of SETS[B]) o[k] = 1; pts *= CROWD[B] || .55; }
    const all = ['bandit', 'bandit', 'wolf', 'schild', 'faenger', 'troll', 'drache'].slice(0, B === 'uropa' ? 5 : 7); while (pts > 0) { const k = pick(all); if (FOE[k].pt > pts + 1) { o.bandit = (o.bandit || 0) + 1; pts -= 1; continue; } o[k] = (o[k] || 0) + 1; pts -= FOE[k].pt; } return o;
  }
  // How the days get harder: life of the enemies per day after 5 and after 10, damage to the wall per day after 6, number of enemies,
  // seconds between them, their speed. crowd: never more at once, so that the field can still be read.
  const HARD = { hp: .22, hp2: .8, bite: .42, pts: 3.800, gap: .45, rush: .025, speed: .028, crowd: 28, tired: .1 };
  // after a lost day the same day gets a little easier, up to five times, until it is won
  // the last fight of the tale is the longest one: whoever keeps losing it gets more help there
  const tired = (S, B) => 1 - Math.min(5, S.lost || 0) * (B === 'uropa' ? .14 : HARD.tired);
  const FOLK = ['bauer', 'magd', 'mueller', 'schaf'];
  function start(S) {
    const s = stats(S), day = S.day, B = bossOf(day, fin(S)), P = plan(day, fin(S)), q = [], L = []; for (const k in P) if (k !== 'folk') for (let i = 0; i < P[k]; i++) if (!FOE[k].boss) L.push(k);
    if (S.boost.ei) { const i = L.indexOf('drache'); if (i >= 0) L.splice(i, 1); } if (S.boost.weniger) for (let i = 0; i < 3; i++) { const j = L.indexOf('bandit'); if (j >= 0 && L.length > 3) L.splice(j, 1); }
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    if (day === 3) { L.splice(L.indexOf('schild'), 1); L.splice(1, 0, 'schild'); } if (day === 4) { L.splice(L.indexOf('wolf'), 1); L.splice(1, 0, 'wolf'); } if (day === 6) { L.splice(L.indexOf('faenger'), 1); L.splice(1, 0, 'faenger'); }
    const gap = Math.max(HARD.gap, Math.max(.950, 3.300 - day * .16) - Math.max(0, day - 14) * HARD.rush); let t = day === 1 ? .4 : 1.200, x = 0, row = 0;
    L.forEach((k, i) => { if (row > 0 && k === 'bandit') { row--; t += .6; } else { t += i ? gap * rnd(.75, 1.300) : 0; x = day === 1 && i < 2 ? i * 70 : rnd(-300, 300); row = k === 'bandit' && day > 1 && Math.random() < .4 ? (day > 6 ? 2 : 1) : 0; } q.push({ t, k, x: x + (row ? 0 : rnd(-12, 12)) }); });
    const boss = B ? SETS[B] : []; boss.forEach((k, i) => q.push({ t: B === 'uropa' ? 1.200 : 2.500 + i * 4, k, x: 0 })); const end = Math.max(t, 16), n = Math.round(P.folk * [1, .85, .75, .65, .55][Math.max(0, -tier(S.karma))]);
    for (let i = 0; i < n; i++) q.push({ t: day === 1 ? 9 + i * 7 : 1.500 + (i + rnd(.1, .8)) * end / n, k: 'folk', w: day === 1 ? ['bauer', 'magd'][i] : pick(FOLK) }); q.sort((a, b) => a.t - b.t);
    const F = { day, t: 0, st: s, hp: s.wall + (S.boost.mauer ? 5 : 0), max: s.wall + (S.boost.mauer ? 5 : 0), q, foes: [], folk: [], shots: [], arrows: [], toss: [], crew: [], ev: [], why: {}, call: 0, fixT: 5, n: L.length + boss.length, left: L.length + boss.length, boss: B, gold: 0, k0: S.karma, ouch: 0, saved: 0, throws: 0, rest: 0, over: 0, arch: 2, splat: 6,
      ball: { st: 'home', x: 0, d: 0, vx: 0, vd: 0, ax: 0, aim: 0, hits: 0, yank: false }, eye: S.boost.auge ? 100 : 0, S, mul: (1 + Math.max(0, day - 5) * HARD.hp + Math.max(0, day - 10) * HARD.hp2) * tired(S, B), bite: (1 + Math.max(0, day - 6) * HARD.bite) * tired(S, B), ease: EASE[B] || 1 }; F.bells = kup(S, 'glocke'); F.quiet = 0; while (F.crew.length < want(F)) recruit(F, true);
    // protection money comes once every morning, not again when a day is repeated
    const pay = kup(S, 'geld'); if (pay && S.paid !== day) { S.paid = day; S.gold += pay; F.ev.push({ t: 'geld', n: pay }); } return F;
  }
  const karma = (F, v, why) => { const S = F.S, a = S.karma; S.karma = clamp(a + v, -KMAX, KMAX); if (S.karma !== a) F.why[why] = (F.why[why] || 0) + S.karma - a; if (S.karma !== a) F.ev.push({ t: 'karma', v: S.karma - a, why, turn: tier(a) !== tier(S.karma) }); };
  const gold = (F, n) => { F.gold += n; F.S.gold += n; };

  // ---- throwing. x and d: direction, a: how far the band is pulled, 0 to 1
  function shoot(F, x, d, a) { const b = F.ball, n = Math.hypot(x, d) || 1; if (b.st !== 'home' || F.over) return false; const kind = usable(F.S), om = F.st.om * (kind === 'amboss' ? .86 : 1), v = F.st.reach * a * om; Object.assign(b, { st: 'out', x: 0, d: 0, vx: x / n * v, vd: Math.max(.12, d / n) * v, ax: 0, aim: 0, hits: 0, backs: 0, yank: false, kind, om, r: F.st.r + (kind === 'amboss' ? 4 : 0), t: 0, met: new Map() }); F.throws++; F.ev.push({ t: 'shoot', a }); return true; }
  function yank(F) { const b = F.ball; if (b.st !== 'out' || b.yank || b.vd < 0) return false; b.yank = true; b.vx *= .12; b.vd *= .08; F.ev.push({ t: 'yank', x: b.x, d: b.d }); return true; }
  const steer = (F, x) => { F.ball.aim = clamp(x, -190, 190); };
  function fly(F, dt) {
    const b = F.ball; if (b.st !== 'out') return; const w = b.om * (b.yank ? 1.500 : 1), k = w * w; b.ax += (b.aim - b.ax) * Math.min(1, dt * 9); b.t += dt;
    b.vx -= k * (b.x - b.ax) * dt; b.vd -= k * b.d * dt; b.x += b.vx * dt; b.d += b.vd * dt; touch(F);
    if (b.vd < 0 && b.d < 6 || b.t > 6) { b.st = 'home'; if (b.hits > 1) { const n = b.hits * (b.hits - 1); gold(F, n); F.ev.push({ t: 'combo', n: b.hits, gold: n }); } F.ev.push({ t: 'catch', x: b.x, v: Math.hypot(b.vx, b.vd) }); if (tier(F.S.karma) <= -3 || kup(F.S, 'stiefel')) stomp(F); }
  }
  // Contact is judged as the eye sees it: on the picture, not on the ground.
  const at = (x, d, h) => { const s = size(d); return [x * s, up(d) + h * s, s]; };
  const near = (F, x, d, h, r, extra = 0) => { const b = F.ball, A = at(b.x, b.d, 18), B = at(x, d, h), s = B[2]; return Math.hypot(A[0] - B[0], A[1] - B[1]) < (r + extra) * s + b.r * A[2] * 1.050; };
  const apart = (a, b) => Math.hypot(a.x - b.x, (a.d - b.d) * .7), alive = F => F.foes.filter(e => e.st !== 'gone');
  function burn(F, e, R, n) { F.ev.push({ t: 'blast', x: e.x, d: e.d, r: R }); for (const o of alive(F)) if (o !== e && apart(o, e) < R && damage(F, o, n, { vx: (o.x - e.x) * 4, vd: 200 })) F.ball.hits++; for (const f of F.folk) if (f.st === 'walk' && apart(f, e) < R * .7) ouch(F, f, .7, (f.x - e.x) * 4, 120); }
  function chain(F, e, k, n) { const L = [e]; let c = e; while (L.length <= k) { const o = alive(F).filter(o => !L.includes(o) && apart(o, c) < 210).sort((a, b) => apart(a, c) - apart(b, c))[0]; if (!o) break; L.push(c = o); } if (L.length < 2) return; F.ev.push({ t: 'zap', L: L.map(o => [o.x, o.d, high(o)]) }); for (const o of L.slice(1)) if (damage(F, o, n, { vx: rnd(-200, 200), vd: 260 })) F.ball.hits++; }
  // the monster catches his ball and stamps so hard that everybody near the wall flies back
  function stomp(F) { const q = 1 + kup(F.S, 'stiefel') / 100, R = (tier(F.S.karma) <= -3 ? 230 : 180) * q, L = alive(F).filter(e => !e.fly && e.d < R); if (!L.length || F.t - (F.stT || -9) < .8) return; F.stT = F.t; F.ev.push({ t: 'stomp', r: R }); for (const e of L) { damage(F, e, F.st.dmg * .5 * q, { vx: e.x * 2, vd: 260 }); if (!FOE[e.k].boss) e.kv = 240; } }
  const mend = (F, n, x) => { if (F.hp >= F.max || F.over) return; F.hp = Math.min(F.max, F.hp + n); F.ev.push({ t: 'fix', n, x }); };
  function touch(F) {
    const b = F.ball, B = gun(F.S, b.kind), k = b.kind, T = tier(F.S.karma), rage = RAGE[Math.max(0, -T)], met = (e, wait = .4) => { const t = b.met.get(e); if (t !== undefined && b.t - t < wait) return true; b.met.set(e, b.t); return false; };
    for (const e of F.foes) {
      if (e.st === 'gone' || e.born > 0 || !near(F, e.x, e.d, high(e), e.r) || met(e)) continue; const back = b.vd < 0, K = FOE[e.k];
      if (e.shield && !back && !(e.stun > 0) && k !== 'schatten') { if (k !== 'stachel' || K.boss) { b.vd = -Math.abs(b.vd) * .45; b.vx += Math.sign(b.x - e.x || 1) * 90; e.kv = K.boss ? 30 : 90; e.shield = Math.max(0, e.shield - (k === 'stachel' ? 2 : 1)); e.flash = .1; F.ev.push({ t: e.shield ? 'block' : 'break', x: e.x, d: e.d, e }); if (!e.shield && K.boss) e.v *= 2.300; continue; } e.shield = 0; F.ev.push({ t: 'break', x: e.x, d: e.d, e }); }
      const v = Math.hypot(b.vx, b.vd), n = F.st.dmg * rage * B.dmg * (k === 'amboss' && K.heavy ? B.fx : 1) * (back && e.shield && K.boss ? 1.500 : 1), dead = damage(F, e, n, { back, vx: b.vx, vd: b.vd, ball: 1 }); b.hits += dead ? 1 : 0; if (back) b.backs++; if (e.k === 'uropa' && !dead) poke(F, e);
      if ((k === 'eis' || k === 'wolle') && !dead) { e.stun = Math.max(e.stun, K.boss ? B.fx * .35 : B.fx); e.wool = k === 'wolle'; } if (k === 'blitz') chain(F, e, B.fx, F.st.dmg * .65); if (k === 'sonne') mend(F, B.fx, e.x * .5);
      if (k === 'glut') burn(F, e, B.fx, F.st.dmg * rage * .6); else if (T < -3) burn(F, e, 74, F.st.dmg * .5);
      if (dead && T < -1) for (const o of alive(F)) if (!FOE[o.k].boss && !o.fly && apart(o, e) < 150) { o.fear = 1.100; }
      if (k === 'schatten') continue; if (K.heavy && !dead && k !== 'amboss') { if (back) { b.vd *= .8; b.vx += Math.sign(b.x - e.x || 1) * v * .12; } else { b.vd = -Math.abs(b.vd) * .4; b.vx += Math.sign(b.x - e.x || rnd(-1, 1)) * v * .3; } } else { const q = dead ? .95 : .75; b.vx *= q; b.vd *= q; }
    }
    for (const s of F.shots) if (!s.dead && near(F, s.x, s.d, s.h, s.r, 5)) { s.dead = true; gold(F, 1); F.ev.push({ t: 'pop', x: s.x, d: s.d, h: s.h, k: s.k }); }
    // those who fight along see the ball coming
    for (const c of F.crew) if (!(c.hop > 0) && ['post', 'run', 'fight'].includes(c.st) && near(F, c.x, c.d, 30, 14)) c.hop = .5;
    for (const f of F.folk) {
      if (f.st !== 'walk' || f.safe > F.t || !near(F, f.x, f.d, f.k === 'schaf' ? 17 : 32, f.k === 'schaf' ? 14 : 12) || met(f, 9)) continue;
      if (T > 0 && Math.random() < .35 + T * .1) { f.hop = .55; f.safe = F.t + .9; F.ev.push({ t: 'dodge', x: f.x, d: f.d }); continue; } if (!B.hurt) { f.hop = .5; F.ev.push({ t: 'tickle', x: f.x, d: f.d, k: f.k }); continue; } ouch(F, f, B.hurt, b.vx, b.vd); b.vx *= .8; b.vd *= .8;
    }
  }
  function ouch(F, f, q, vx, vd) { f.st = 'air'; f.at = 0; f.vx = clamp(vx * .16, -120, 120); f.vd = clamp(vd * .1, -60, 90); F.ouch++; F.ev.push({ t: 'ouch', x: f.x, d: f.d, k: f.k }); karma(F, -Math.round((f.k === 'schaf' ? 3 : 6) * q), 'ouch'); f.hurt = true; }
  const high = e => e.fly ? FOE[e.k].h + Math.sin(e.t * 2.200) * 6 : FOE[e.k].h;
  // twice in the eye while he is staring: he has to blink and the look is wasted
  function poke(F, e) { if (e.mode !== 'starr' || !e.open) return; e.cool += .5; if (++e.poked < 2) return; e.mode = ''; e.open = false; e.stun = 1; e.cool = 3.600; F.ev.push({ t: 'blink', x: e.x, d: e.d, h: high(e) }); }
  // he falls asleep again. Everybody else runs away.
  function nap(F, e) { F.nap = 4.600; F.q = []; F.shots = []; for (const o of alive(F)) if (o !== e) { if (o.carry) { const f = o.carry; o.carry = null; f.st = 'walk'; f.home = true; f.x = o.x; f.d = o.d; F.saved++; } o.st = 'gone'; o.gt = -rnd(0, .8); o.gvx = (o.x < 0 ? -1 : 1) * rnd(60, 300); gold(F, FOE[o.k].gold); } F.left = 0; F.ev.push({ t: 'nap', x: e.x, d: e.d, h: high(e) }); }
  function damage(F, e, n, o = {}) {
    if (e.st === 'gone' || e.born > 0) return false; const K = FOE[e.k]; if (e.k === 'uropa') { n *= e.open ? 1.500 : .5; o.dull = !e.open; } e.hp -= n; e.flash = .16; F.eye = Math.min(100, F.eye + (o.ball ? 5 : 1));
    if (e.hp > .001) { if (!K.heavy && !o.crew) e.kv = (o.back ? -30 : 150); if (e.k === 'koenig' && e.hp < e.max * .45 && e.shield) { e.shield = 0; e.v *= 2.300; F.ev.push({ t: 'break', x: e.x, d: e.d, e }); } F.ev.push({ t: 'hurt', x: e.x, d: e.d, h: high(e), e, n, back: o.back, crew: o.crew, dull: o.dull }); return false; }
    e.st = 'gone'; e.gt = 0; e.gvx = clamp((o.vx || 0) * .5 + rnd(-60, 60), -420, 420); e.back = o.back; F.left--; const g = Math.round(K.gold * (tier(F.S.karma) < 0 ? 1.250 : 1)) + (o.back ? 2 : 0); gold(F, g); F.eye = Math.min(100, F.eye + (K.boss ? 40 : 7)); F.ev.push({ t: 'kill', x: e.x, d: e.d, h: high(e), e, gold: g, back: o.back, crew: o.crew, boss: K.boss });
    if (e.carry) { const f = e.carry; e.carry = null; f.st = 'walk'; f.x = e.x; f.d = e.d; f.safe = F.t + 1.200; f.home = true; F.saved++; F.ev.push({ t: 'freed', x: e.x, d: e.d }); karma(F, 10, 'freed'); } if (e.k === 'uropa') nap(F, e); return true;
  }

  function ring(F) {
    if (!(F.bells > 0) || F.over || !kup(F.S, 'glocke')) return false; F.bells--; F.quiet = F.t + 9; for (const f of F.folk) if (['walk', 'dizzy'].includes(f.st)) { f.st = 'walk'; f.home = f.flee = true; f.safe = F.t + 60; f.hop = .3; }
    for (const e of F.foes) if (e.prey && !e.carry) e.prey = null; F.ev.push({ t: 'ring' }); return true;
  }

  // ---- the look of the eye. Kind: turns bandits into helpers. Evil: burns a stripe through the field. In between: everyone freezes.
  function look(F) {
    if (F.eye < 100 || F.over) return null; F.eye = 0; const t = tier(F.S.karma), foes = alive(F); let kind = t > 0 ? 'gut' : t < 0 ? 'boese' : 'starr';
    if (kind === 'starr') for (const e of foes) e.stun = Math.max(e.stun, FOE[e.k].boss ? 2 : 3.500);
    if (kind === 'gut') { const L = foes.filter(e => ['bandit', 'schild', 'faenger'].includes(e.k)).sort((a, b) => a.d - b.d).slice(0, 3 + t); for (const e of foes) e.stun = Math.max(e.stun, FOE[e.k].boss ? 1.500 : 2.200); for (const e of L) { if (e.carry) { const f = e.carry; e.carry = null; f.st = 'walk'; f.home = true; f.x = e.x + 14; f.d = e.d; F.saved++; } e.st = 'gone'; e.gt = 9; F.left--; gold(F, FOE[e.k].gold); F.folk.push({ k: 'neu', x: e.x, d: e.d, st: 'walk', home: true, vx: 0, t: 0, v: 52, safe: F.t + 1.200, hop: .5 }); F.ev.push({ t: 'turn', x: e.x, d: e.d }); } if (L.length) karma(F, L.length * 3, 'turn'); }
    if (kind === 'boese') { for (const e of foes) damage(F, e, F.st.dmg * (2 + .5 * -t), { vd: 300, vx: e.x }); for (const f of F.folk) if (f.st === 'walk') f.scare = 3; karma(F, -6, 'look'); }
    F.ev.push({ t: 'look', kind }); return kind;
  }

  // ---- everybody walks
  let id = 0;
  function spawn(F, o) {
    if (o.k !== 'folk') { const K = FOE[o.k], hp = K.hp * (K.boss ? F.mul ** .85 * F.ease : F.mul); F.foes.push({ id: ++id, k: o.k, x: o.x, x0: o.x, d: K.fly ? D + 60 : D + 25, hp, max: hp, v: K.v * (1 + Math.min(.4, F.day * .012) + clamp((F.day - 10) * HARD.speed, 0, .6)), r: K.r, fly: K.fly, shield: K.shield || 0, st: 'walk', t: rnd(0, 6), stun: 0, kv: 0, flash: 0, cool: K.boss ? 3.500 : 2, side: 0 }); if (o.k === 'uropa') Object.assign(F.foes[F.foes.length - 1], { d: 520, goal: 520, born: 3, act: 1, poked: 0, mode: '', open: false, t: 0 }); if (K.boss) F.ev.push({ t: 'boss', k: o.k }); return; }
    const home = Math.random() < .3, s = Math.random() < .5 ? -1 : 1, d = home ? D + 20 : F.day === 1 ? 330 : rnd(170, 620), hw = Math.min(view.hw, 330) + 26; F.folk.push({ k: o.w, x: home ? rnd(-220, 220) : -s * hw / size(d), d, st: 'walk', home, vx: s, v: rnd(30, 42), t: rnd(0, 6), safe: 0, hop: 0, edge: hw / size(d) + 8 }); F.ev.push({ t: 'folk' });
  }
  // The last boss: he sits in the ground up to his chest and dozes with his eye shut. Only an open eye can really be hurt.
  // First act: single rocks. Second: three at once. Third: he stares until the wall crumbles.
  const LEAD = [0, 1.800, 1.700, 2.700], TUNE = { rock: .75, stare: 4.500, pause: 1.150 };
  function elder(F, e, dt) {
    if (e.born > 0) { e.born -= dt; return; } const q = e.hp / e.max, act = q > .66 ? 1 : q > .33 ? 2 : 3;
    if (act > e.act) { e.act = act; e.mode = ''; e.open = false; e.cool = LEAD[act] + 1.400; e.goal = [0, 520, 465, 405][act]; climb(F, e, 1 + act * 2); if (act > 2) { F.eye = 100; if (tier(F.S.karma) > 0) F.rise = 1; } F.ev.push({ t: 'act', n: act, x: e.x, d: e.d, h: high(e) }); }
    e.d += clamp(e.goal - e.d, -46 * dt, 46 * dt); const px = e.x; e.x = Math.sin(e.t * .4) * 46; e.dir = Math.sign(e.x - px) || 1; e.lift = clamp(1 - e.cool / 1.100, 0, 1);
    if (!e.open && e.cool < LEAD[act]) { e.open = true; e.poked = 0; e.mode = act > 2 && e.turn ? 'starr' : 'wurf'; F.ev.push({ t: 'wide', x: e.x, d: e.d, h: high(e), beam: e.mode === 'starr' }); }
    if (e.cool > 0) return; if (e.mode === 'starr') { hitWall(F, TUNE.stare * F.bite ** .6, e.x); F.ev.push({ t: 'stare', x: e.x, d: e.d, h: high(e) }); } else { const m = act > 1 ? 3 : 1; for (let i = 0; i < m; i++) bolt(F, e, 'fels', 150, m > 1 ? (i - 1) * 120 + rnd(-25, 25) : rnd(-110, 110), TUNE.rock); }
    e.turn = !e.turn; e.mode = ''; e.open = false; e.cool = LEAD[act] + TUNE.pause + (act > 1 ? 0 : .5);
  }
  // bandits have been sleeping in his beard
  function climb(F, e, n) { for (let i = 0; i < n; i++) { const k = i % 3 === 2 ? 'schild' : 'bandit', K = FOE[k], hp = K.hp * F.mul, d = e.d - 26 - i * 9; F.foes.push({ id: ++id, k, x: 0, x0: (e.x + (i - (n - 1) / 2) * 44) / (.5 + .5 * d / D), d, hp, max: hp, v: K.v * 1.350, r: K.r, shield: K.shield || 0, st: 'walk', t: rnd(0, 6), stun: .5 + i * .1, kv: 0, flash: 0, cool: 2, side: 0 }); F.left++; F.n++; } }
  function foe(F, e, dt) {
    const K = FOE[e.k]; e.t += dt; e.flash = Math.max(0, e.flash - dt); e.mess = Math.max(0, (e.mess || 0) - dt); if (e.st === 'gone') { e.gt += dt; return; } if (e.stun > 0) { e.stun -= dt; return; } if (e.fear > 0) { e.fear -= dt; return; } let slow = 1; if (e.held > 0) { e.held -= dt; slow = K.heavy ? .35 : 0; } if (e.kv) { e.d = Math.min(D + 10, e.d + e.kv * dt); e.kv *= Math.exp(-5 * dt); if (Math.abs(e.kv) < 6) e.kv = 0; } e.cool -= dt;
    if (K.fly) {
      const goal = e.k === 'drachin' ? 470 - 130 * (1 - e.hp / e.max) : 430 - (e.n || 0) * 35, w = (e.k === 'drachin' ? .75 + .55 * (1 - e.hp / e.max) : .8); e.d += clamp(goal - e.d, -K.v, K.v) * Math.min(1, dt * 1.600); const px = e.x; { const m = Math.min(300, view.hw / size(e.d) - (e.k === 'drachin' ? 105 : 78)); e.x = clamp(Math.sin(e.t * w) * m * .9 + (e.k === 'drachin' ? 0 : e.x0 * .25), -m, m); } e.dir = Math.sign(e.x - px) || 1;
      if (e.cool <= 0 && e.d < 700) { e.cool = e.k === 'drachin' ? F.day < 6 ? 3.600 : 3 : 3.600; e.n = Math.min(5, (e.n || 0) + 1); e.spit = .5; const n = e.k === 'drachin' && e.hp < e.max * (F.day < 6 ? .3 : .6) ? 2 : 1; for (let i = 0; i < n; i++) bolt(F, e, 'feuer', K.h - 14, n > 1 ? i * 160 - 80 : rnd(-90, 90)); } e.spit = Math.max(0, (e.spit || 0) - dt); return;
    }
    if (e.k === 'uropa') return elder(F, e, dt);
    if (e.k === 'bruder') { e.d = Math.max(330, e.d - (e.d > 600 ? 110 : e.v) * dt * slow); const px = e.x; e.x = Math.sin(e.t * .5) * 130; e.dir = Math.sign(e.x - px) || 1; e.lift = clamp(1 - e.cool / 1.200, 0, 1); if (e.cool <= 0) { e.cool = e.hp < e.max * .5 ? 2.100 : 2.900; bolt(F, e, 'fels', 175, rnd(-120, 120)); } return; }
    if (e.k === 'faenger') {
      if (e.carry) { e.d += e.v * .8 * dt * slow; e.dir = Math.sign(e.x) || 1; if (e.d > D + 22) { e.st = 'gone'; e.gt = 9; e.carry.st = 'away'; F.left--; F.ev.push({ t: 'lost', x: e.x }); karma(F, -8, 'lost'); } return; }
      const f = e.prey && e.prey.st === 'walk' && e.prey.d < D ? e.prey : e.prey = F.folk.filter(f => f.st === 'walk' && !f.flee && f.d < D - 40 && f.d > 60 && Math.abs(f.x) < view.hw / size(f.d) && !F.foes.some(o => o !== e && o.prey === f)).sort((a, b) => Math.hypot(a.x - e.x, a.d - e.d) - Math.hypot(b.x - e.x, b.d - e.d))[0];
      if (f) { const dx = f.x - e.x, dd = f.d - e.d, n = Math.hypot(dx, dd) || 1; e.dir = Math.sign(dx) || 1; if (n < 16) { f.st = 'held'; e.carry = f; F.ev.push({ t: 'grab', x: e.x, d: e.d }); return; } e.x += dx / n * e.v * dt * slow; e.d += dd / n * e.v * dt * slow; e.x0 = e.x / (.5 + .5 * e.d / D); return; }
    }
    if (e.d <= 14) { e.d = 14; e.st = 'wall'; if (!slow) return; if (e.cool <= 0) { e.cool = 1.250; e.bash = .25; hitWall(F, K.bite * F.bite, e.x); } e.bash = Math.max(0, (e.bash || 0) - dt); return; }
    e.st = 'walk'; e.d -= e.v * dt * slow; e.x = e.x0 * (.5 + .5 * e.d / D) + Math.sin(e.t * 1.300) * (e.k === 'wolf' ? 16 : 4); e.dir = e.x0 > 0 ? -1 : 1; if (e.cool > .5) e.cool = Math.max(.5, e.cool - dt);
  }
  function bolt(F, e, k, h, x1, q = 1) { const d = e.d, T = k === 'fels' ? 2.300 + d / 900 : 1.900 + d / 700; F.shots.push({ k, x: e.x, d, h, h0: h, d0: d, vx: (x1 - e.x) / T, vd: -d / T, r: k === 'fels' ? 17 : 13, dmg: (k === 'fels' ? 3 : 2) * q, t: 0 }); F.ev.push({ t: 'bolt', k, x: e.x, d, h }); }
  function hitWall(F, n, x) { if (F.over) return; n = Math.max(1, Math.round(n)); F.hp = Math.max(0, F.hp - n); F.ev.push({ t: 'wall', n, x }); if (F.hp <= 0) { F.over = -1; F.rest = 0; F.ev.push({ t: 'fall' }); } }
  function person(F, f, dt) {
    f.t += dt; f.hop = Math.max(0, f.hop - dt); if (f.st === 'held' || f.st === 'away') return; if (f.st === 'air') { f.at += dt; f.x += f.vx * dt; f.d = clamp(f.d + f.vd * dt, 20, D); if (f.at > .75) { f.st = 'dizzy'; f.at = 0; } return; } if (f.st === 'dizzy') { f.at += dt; if (f.at > 2.200) { f.st = 'walk'; f.scare = 9; f.safe = F.t + 9; f.home = false; f.vx = f.x < 0 ? -1 : 1; } return; }
    const T = tier(F.S.karma), evil = T < 0; if (T > 1) { f.arm = (f.arm === undefined ? rnd(.5, 2) : f.arm) - dt; if (f.arm <= 0) { const e = alive(F).filter(e => !FOE[e.k].boss && e.d < 860 && apart(e, f) < 230).sort((a, b) => apart(a, f) - apart(b, f))[0]; f.arm = e ? 3 : .5; if (e && f.k !== 'schaf') { f.throwT = .3; F.toss.push({ x: f.x, d: f.d, e, t: 0 }); F.ev.push({ t: 'toss' }); } } } f.throwT = Math.max(0, (f.throwT || 0) - dt); const v = f.v * (f.flee ? 4.200 : f.scare > 0 ? 2.200 : evil ? 1.450 : 1); f.scare = Math.max(0, (f.scare || 0) - dt); if (f.home) { f.d -= v * dt; f.x -= f.x * dt * (f.flee ? .9 : .1); if (f.d < 16) { f.st = 'away'; if (!f.hurt) karma(F, tier(F.S.karma) < 0 ? 1 : 2, 'safe'); gold(F, 1); F.ev.push({ t: 'safe', x: f.x }); } } else { f.x += f.vx * v * dt; if (Math.abs(f.x) > (f.edge || 260 / size(f.d)) && Math.sign(f.x) === Math.sign(f.vx)) { f.st = 'away'; if (!f.hurt) karma(F, tier(F.S.karma) < 0 ? 1 : 2, 'safe'); } }
  }
  // ---- the people of the town fight along when they like him. They knock bandits out in front of the wall.
  const POST = [-78, 78, -132, 132, -46, 46, -160, 160, -105, 105, -60, 60, 0], want = F => CREW[Math.max(0, tier(F.S.karma))] + (F.S.boost.helfer ? 2 : 0) + (F.S.boost.soeldner || 0) + (F.rise ? 5 : 0);
  function recruit(F, there) { const used = F.crew.map(c => c.n); let n = 0; while (used.includes(n)) n++; const hx = POST[n % POST.length], hd = 62 + (n % 3) * 20, hired = F.crew.filter(c => c.k === 'ksoeld').length < (F.S.boost.soeldner || 0), hp = hired ? 9 : 4 + Math.max(0, tier(F.S.karma)) + kup(F.S, 'topf'); F.crew.push({ n, k: hired ? 'ksoeld' : ['kbauer', 'kmagd', 'kmueller'][n % 3], hard: hired ? 1.700 : 1, hx, hd, x: there ? hx : hx * .4, d: there ? hd : 4, hp, max: hp, st: 'post', t: rnd(0, 6), cool: .3, side: n % 2 ? 1 : -1, hop: 0, swing: 0, dir: 1 }); }
  function muster(F, dt) { F.call -= dt; const L = F.crew.filter(c => c.st !== 'leave'), w = want(F); if (L.length < w && F.call <= 0 && !F.over) { F.call = .3; recruit(F); } if (L.length > w) { const c = L.filter(c => c.k !== 'ksoeld').pop() || L[L.length - 1]; c.st = 'leave'; c.foe = null; } }
  function walk(c, x, d, v, dt) { const dx = x - c.x, dd = d - c.d, n = Math.hypot(dx, dd); if (n < 5) return true; const q = Math.min(1, v * dt / n); c.x += dx * q; c.d += dd * q; if (Math.abs(dx) > 3) c.dir = Math.sign(dx); c.go = .1; return false; }
  function fighter(F, c, dt) {
    c.t += dt; c.hop = Math.max(0, c.hop - dt); c.swing = Math.max(0, c.swing - dt); c.go = Math.max(0, (c.go || 0) - dt); if (c.st === 'dizzy') { c.at += dt; if (c.at > 1.500) { c.st = 'rest'; c.rest = 8; } return; }
    if (c.st === 'rest' || c.st === 'leave') { if (walk(c, c.x * .8, 2, 60, dt)) { if (c.st === 'leave') c.st = 'off'; else if ((c.rest -= dt) <= 0) { c.st = 'post'; c.hp = c.max; } } return; }
    const zone = 270 + 30 * Math.max(0, tier(F.S.karma)), ok = e => e && e.st !== 'gone' && !e.fly && e.d < zone; if (!ok(c.foe)) c.foe = F.over ? null : F.foes.filter(e => ok(e) && F.crew.filter(o => o !== c && o.foe === e).length < (FOE[e.k].heavy ? 4 : 2)).sort((a, b) => Math.hypot(a.x - c.x, a.d - c.d) - Math.hypot(b.x - c.x, b.d - c.d))[0] || null;
    const e = c.foe; if (!e) { c.st = 'post'; if (walk(c, c.hx, c.hd, 66, dt)) c.dir = c.hx < 0 ? 1 : -1; return; }
    if (!walk(c, e.x + c.side * (e.r + 9), Math.max(8, e.d - 3), 100, dt) && Math.hypot(c.x - e.x, c.d - e.d) > e.r + 24) { c.st = 'run'; return; }
    c.st = 'fight'; c.dir = -c.side; e.held = .2; c.cool -= dt; if (c.cool <= 0) { c.cool = .8; c.swing = .26; F.ev.push({ t: 'whack', x: e.x, d: e.d }); damage(F, e, .45 * c.hard * F.mul ** .92 * (1 + .1 * Math.max(0, tier(F.S.karma))), { vx: -c.side * 260, vd: 160, crew: 1 }); if (e.st === 'gone') return; }
    if (!(e.stun > 0) && !(e.fear > 0)) { e.hitc = (e.hitc === undefined ? 1 : e.hitc) - dt; if (e.hitc <= 0) { e.hitc = 1.500; e.bash = .25; c.hp -= FOE[e.k].bite * Math.sqrt(F.bite); F.ev.push({ t: 'crewhit', x: c.x, d: c.d }); if (c.hp <= 0) { c.st = 'dizzy'; c.at = 0; c.foe = null; } } }
  }
  function step(F, dt) {
    F.t += dt; if (F.quiet > F.t) { for (const o of F.q) if (o.k === 'folk' && o.t < F.quiet) o.t = F.quiet + rnd(.5, 5); F.q.sort((a, b) => a.t - b.t); } if (!F.over) while (F.q.length && F.q[0].t <= F.t) { if (alive(F).length >= HARD.crowd && F.q[0].k !== 'folk') { for (const o of F.q) o.t += .3; break; } spawn(F, F.q.shift()); }
    // nobody should wait for long: with an empty field the next one comes at once
    if (!F.over && F.q.length && !alive(F).length) { const n = F.q.find(o => o.k !== 'folk'); if (n && n.t - F.t > 1.200 && F.day > 1) { const w = n.t - F.t - 1.200; for (const o of F.q) o.t -= w; } }
    for (const e of F.foes) foe(F, e, dt); for (const f of F.folk) person(F, f, dt); for (let i = 0; i < 3; i++) fly(F, dt / 3);
    for (const s of F.shots) { s.t += dt; s.x += s.vx * dt; s.d += s.vd * dt; const q = 1 - s.d / s.d0; s.h = s.k === 'fels' ? s.h0 * (1 - q) + 22 * q + Math.sin(q * Math.PI) * 60 : s.h0 * (1 - q) + 24 * q; if (s.d <= 8 && !s.dead) { s.dead = true; hitWall(F, s.dmg * F.bite ** .6, s.x); F.ev.push({ t: 'burst', x: s.x, k: s.k }); } }
    const T = tier(F.S.karma); if (T > 1 && !F.over) { F.arch -= dt; if (F.arch <= 0) { const e = alive(F).filter(e => !e.shield && e.d < 800).sort((a, b) => a.d - b.d)[0]; if (e) { F.arch = [3.200, 2.200, 1.600][T - 2]; F.arrows.push({ e, s: T > 2 && e.x > 0 ? 1 : -1, t: 0, fire: klevel(F.S, 'bogen') > 2 }); F.ev.push({ t: 'arrow' }); } } }
    for (const a of F.arrows) { a.t += dt / .45; if (a.t >= 1 && !a.dead) { a.dead = true; const n = kup(F.S, 'bogen') || 1, e = a.e; damage(F, e, F.mul ** .92 * n, { vd: 200, crew: 1 }); if (a.fire) { F.ev.push({ t: 'blast', x: e.x, d: e.d, r: 70 }); for (const o of alive(F)) if (o !== e && apart(o, e) < 80) damage(F, o, F.mul ** .92 * .8, { vd: 200, crew: 1 }); } } }
    for (const o of F.toss) { o.t += dt / .5; if (o.t >= 1) { o.dead = true; if (o.e.st !== 'gone') { o.e.fear = Math.max(o.e.fear || 0, 1); o.e.mess = 1.600; F.ev.push({ t: 'splash', x: o.e.x, d: o.e.d, h: high(o.e) }); damage(F, o.e, .3 * F.mul ** .92, { vd: 150, crew: 1 }); } } }
    if (T > 2 && !F.over) { F.fixT -= dt; if (F.fixT <= 0) { F.fixT = T > 3 ? 3.500 : 5; mend(F, Math.round(Math.sqrt(F.bite)), rnd(-120, 120)); } } if (T > 3 && !F.rise && F.hp <= F.max * .45) { F.rise = 1; F.ev.push({ t: 'rise' }); }
    muster(F, dt); for (const c of F.crew) fighter(F, c, dt); F.crew = F.crew.filter(c => c.st !== 'off'); F.toss = F.toss.filter(o => !o.dead);
    if (T < -1 && !F.over && !F.nap && F.folk.some(f => f.st === 'walk')) { F.splat -= dt; if (F.splat <= 0) { F.splat = [13, 10, 7][-T - 2]; const n = kup(F.S, 'suppe'); F.eye = Math.min(100, F.eye + n); F.ev.push({ t: 'tomato', eye: n }); } }
    F.foes = F.foes.filter(e => e.st !== 'gone' || e.gt < 1.500 || e.k === 'uropa'); F.folk = F.folk.filter(f => f.st !== 'away'); F.shots = F.shots.filter(s => !s.dead); F.arrows = F.arrows.filter(a => !a.dead);
    if (!F.over && !F.q.some(o => o.k !== 'folk') && F.left <= 0 && !F.shots.length) { F.rest += dt; if (F.rest > (F.nap || 1.100) && F.ball.st === 'home') { F.over = 1; F.rest = 0; F.ev.push({ t: 'done' }); } } if (F.over) F.rest += dt;
  }
  const count = (S, F) => { if (!S.sum) return; S.sum.throws += F.throws; S.sum.saved += F.saved; S.sum.down += F.n - Math.max(0, F.left); };
  const lose = (S, F) => { S.lost = (S.lost || 0) + 1; delete S.boost.rabatt; if (F) count(S, F); };
  // after the day
  function win(S, F) { const clean = !F.ouch; if (clean) { const a = S.karma; S.karma = clamp(a + 10, -KMAX, KMAX); F.why.clean = S.karma - a; } count(S, F); const t = tier(S.karma), end = F.boss === 'uropa' ? t > 0 ? 'gut' : t < 0 ? 'boese' : 'null' : null, first = end && !S.ends[end]; if (end) { S.ends[end] = 1; S.done = 1; } S.boost = {}; S.lost = 0; S.day++; S.best = Math.max(S.best, S.day); S.top = Math.max(S.top || 0, S.day - 1); return { end: first ? end : null, boss: F.boss, clean, gold: F.gold, k: S.karma - F.k0, saved: F.saved, why: F.why }; }

  // a new story: the endings that were found stay, each one is worth some coins at the start
  const GIFT = 60, renew = S => { const n = fresh(), k = Object.keys(S.ends || {}).length; return Object.assign(n, { lang: S.lang, ends: { ...S.ends }, top: Math.max(S.top || 0, S.best - 1), gold: k * GIFT, seen: k ? { ...S.seen } : {} }); };

  // ---- questions in the evening. a: the kind way, b: the rough one, both with something to gain. c: keep out of it.
  // [gold, karma, extra]. Extras: helfer two fighters, weniger three bandits less, ei one dragon less, auge glare charged, mauer wall +5, reach longer band, rabatt cheaper workshop
  const CARDS = {
    mehl: { a: [-10, 20, 'helfer'], b: [30, -20] }, gnade: { a: [0, 18, 'weniger'], b: [35, -18] }, schaukel: { a: [0, 16, 'mauer'], b: [0, -16, 'auge'] }, statue: { a: [0, 20, 'helfer'], b: [35, -20] },
    kloss: { a: [20, 15], b: [30, -15] }, gummi: { a: [35, 18], b: [0, -20, 'reach'] }, ei: { a: [0, 20, 'ei'], b: [0, -18, 'mauer'] }, steuer: { a: [0, 22, 'helfer'], b: [40, -22] },
    schafe: { a: [0, 15, 'auge'], b: [0, -15, 'mauer'] }, brunnen: { a: [-15, 25, 'mauer'], b: [40, -20] }, fest: { a: [-15, 24, 'helfer'], b: [30, -18] }, brief: { a: [20, 15], b: [30, -16] },
    schmied: { a: [0, 18, 'rabatt'], b: [0, -18, 'rabatt'] }, ziege: { a: [25, 16], b: [35, -16] },
  }, PASS = 10;
  function card(S) { let L = Object.keys(CARDS).filter(c => !S.told.includes(c)); if (!L.length) { S.told = []; L = Object.keys(CARDS); } if (S.day <= 3) { const E = L.filter(c => ['mehl', 'gnade', 'kloss', 'steuer'].includes(c)); if (E.length) L = E; } return pick(L); }
  function choose(S, c, w) { const [g, k, x] = w === 'c' ? [PASS, 0] : CARDS[c][w]; if (S.gold + g < 0) return false; S.gold += g; S.karma = clamp(S.karma + k, -KMAX, KMAX); S.told.push(c); if (x === 'reach') S.up.reach = Math.min(UPS.reach.max, S.up.reach + 1); else if (x) S.boost[x] = 1; return true; }
  // which ball suits best right now
  function advice(F) {
    const S = F.S, L = alive(F).filter(e => e.d < 800), has = b => S.balls.includes(b) && fits(S, b); if (has('amboss') && L.some(e => FOE[e.k].heavy)) return 'amboss'; const sh = L.some(e => e.shield && !FOE[e.k].boss); if (sh && has('schatten')) return 'schatten'; if (sh && has('stachel')) return 'stachel';
    if (has('sonne') && F.hp < F.max * .6) return 'sonne'; if (has('eis') && L.some(e => e.k === 'wolf' || e.k === 'faenger')) return 'eis'; const group = L.some(e => L.filter(o => o !== e && apart(o, e) < 150).length > 1); if (group) for (const b of ['glut', 'blitz']) if (has(b)) return b; if (has('wolle') && F.folk.filter(f => f.st === 'walk' && !f.flee).length > 2) return 'wolle'; return null;
  }
  return { HARD, TUNE, TALE, SETS, STORY, EASE, GIFT, fin, renew, tired, ahead, bossOf, KUPS, HIRE, kfits, klevel, kup, kprice, canK, buyK, ring, D, C, view, size, up, slope, clamp, UPS, BALLS, FOE, CARDS, PASS, FOLK, KMAX, STEP, stretch, RAGE, CREW, tier, fits, level, gun, price, ballPrice, openBall, canBall, stats, fresh, buy, belt, usable, plan, start, shoot, yank, steer, step, look, damage, karma, high, alive, advice, win, lose, card, choose };
})();
if (typeof module !== 'undefined') module.exports = Logic;
