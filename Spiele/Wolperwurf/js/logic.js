'use strict';
/* Wolperwurf: all rules, and the rivals' decisions. Nothing here draws anything.
   A turn runs through `turn(S, io)`. `io` shows what happens and asks for decisions, so the same rules drive the game on screen and the test runs. */
const Logic = (() => {
  let R = Math.random;
  const PER = 10, N = 60, ROUNDS = 3, MULT = [.35, .8, 1.2, 1.7], pick = a => a[Math.floor(R() * a.length)], cap = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- the board: six lands with a gate, five creatures and four events each ---------- */
  const LANDS = ['wald', 'sumpf', 'berge', 'wueste', 'eis', 'vulkan'], LOOK = { wald: 'alp', sumpf: 'moor', berge: 'storm', wueste: 'dune', eis: 'ice', vulkan: 'lava' };
  const PLAN = [
    ['gate', 'k', 'shrine', 'k', 'k', 'tavern', 'k', 'cave', 'k', 'camp'],
    ['gate', 'k', 'hut', 'k', 'shrine', 'k', 'k', 'portal', 'k', 'tavern'],
    ['gate', 'k', 'cave', 'k', 'tavern', 'k', 'k', 'camp', 'k', 'shrine'],
    ['gate', 'k', 'camp', 'k', 'k', 'hut', 'k', 'tavern', 'k', 'cave'],
    ['gate', 'k', 'tavern', 'k', 'portal', 'k', 'k', 'shrine', 'k', 'cave'],
    ['gate', 'k', 'shrine', 'k', 'tavern', 'k', 'k', 'hut', 'k', 'portal'],
  ];
  // sp = body, h = colour of the coat, p = pattern, m = colour of the pattern
  const BEASTS = [
    [{ n: 'Pfeifling', sp: 'whistlet', h: [30, 58, 56] }, { n: 'Moosling', sp: 'mossling', h: [96, 36, 56] }, { n: 'Hakenhase', sp: 'zaghare', h: [32, 44, 62], p: 'socks' }, { n: 'Dornigel', sp: 'thornhog', h: [26, 34, 52] }, { n: 'Glockenkuh', sp: 'bellcow', h: [24, 42, 46], p: 'patches' }],
    [{ n: 'Giftunke', sp: 'bogtoad', h: [88, 40, 46], p: 'speckles', m: [60, 40, 30] }, { n: 'Spuckmolch', sp: 'spitnewt', h: [150, 38, 44], p: 'stripes', m: [90, 50, 70] }, { n: 'Moorkatze', sp: 'firncat', h: [52, 30, 48], p: 'stripes', m: [40, 30, 26] }, { n: 'Zangenkäfer', sp: 'pincer', h: [96, 36, 34] }, { n: 'Brutspinne', sp: 'weaver', h: [268, 26, 40] }],
    [{ n: 'Gratbock', sp: 'cragbuck', h: [18, 26, 58] }, { n: 'Sturmdohle', sp: 'skydaw', h: [244, 34, 40] }, { n: 'Steinbuckel', sp: 'boulderback', h: [210, 14, 52] }, { n: 'Höhlenflatter', sp: 'cavebat', h: [252, 18, 38] }, { n: 'Gipfelkänguru', sp: 'kangaroo', h: [22, 52, 58] }],
    [{ n: 'Dünenhase', sp: 'zaghare', h: [42, 66, 72], p: 'saddle', m: [30, 50, 56] }, { n: 'Sandigel', sp: 'thornhog', h: [40, 56, 62] }, { n: 'Tupfenmolch', sp: 'spitnewt', h: [44, 82, 58], p: 'dots', m: [20, 60, 40] }, { n: 'Glutkäfer', sp: 'pincer', h: [18, 76, 48] }, { n: 'Dünengiraffe', sp: 'giraffe', h: [40, 66, 66], p: 'patches', m: [24, 56, 44] }],
    [{ n: 'Schneehase', sp: 'zaghare', h: [210, 28, 92] }, { n: 'Eisdohle', sp: 'skydaw', h: [206, 44, 80], p: 'hood', m: [214, 40, 50] }, { n: 'Eisbuckel', sp: 'boulderback', h: [198, 46, 70] }, { n: 'Frostbock', sp: 'cragbuck', h: [208, 34, 84], p: 'socks', m: [214, 30, 50] }, { n: 'Firnkatze', sp: 'firncat', h: [200, 48, 82] }],
    [{ n: 'Lavamolch', sp: 'spitnewt', h: [10, 90, 50], p: 'stripes', m: [40, 96, 60] }, { n: 'Glutflatter', sp: 'cavebat', h: [8, 72, 42] }, { n: 'Aschekänguru', sp: 'kangaroo', h: [350, 12, 30], p: 'stripes', m: [18, 90, 54] }, { n: 'Feuerspinne', sp: 'weaver', h: [352, 40, 28], p: 'rings', m: [24, 96, 56] }, { n: 'Tatzelwurm', sp: 'tatzel', h: [356, 64, 42], p: 'dawn', m: [30, 96, 58] }],
  ];
  const CAPS = ['ladina', 'gion', 'mena', 'curdin'], LP = 40, POW = 5, PASS = 15, STAGES = 4, BOSS = { lp: 120, pow: 11, rounds: 5, rest: 4 };
  /* Two lengths. `long` runs until the boss falls. `short` ends after ten rounds with a finale: everybody attacks the boss once, and the most damage wins.
     `wit` = how often a rival answers right when the announcement is clear. `need` = creatures of one land for the small and the big bonus, `xp` = won fights for a new level, `steep` = how much stronger the creatures get from land to land, `rage` = every how many rounds the boss goes for the leader. */
  const MODES = { long: { coins: 40, xp: 3, rage: 6, need: [3, 5], steep: 1 }, short: { coins: 60, xp: 2, rage: 5, need: [2, 4], steep: .45, rounds: 10, final: 160, wit: .66 } }, modeOf = S => MODES[S.mode] || MODES.long;

  function fresh(me = 'ladina', mode = 'long') {
    const F = []; PLAN.forEach((p, r) => { let j = 0; p.forEach((type, k) => F.push({ i: r * PER + k, r, type, ...(type === 'k' ? { j: j++, owner: -1, stage: 1, tired: 0 } : {}) })); });
    const rest = CAPS.filter(c => c !== me).sort(() => R() - .5), P = [me, rest[0], rest[1]].map((c, id) => ({ id, cap: c, human: id === 0, lp: LP, max: LP, pow: POW, coins: MODES[mode].coins, pos: 0, out: false, wins: 0, lvl: 1, frozen: 0, merc: 0 }));
    return { v: 1, mode, round: 1, turn: 0, players: P, fields: F, boss: { lp: MODES[mode].final || BOSS.lp, max: MODES[mode].final || BOSS.lp }, over: null, stats: { beaten: 0, bought: 0, toll: 0 } };
  }

  /* ---------- values ---------- */
  const beast = f => BEASTS[f.r][f.j], owned = (S, id, r) => S.fields.filter(f => f.owner === id && (r === undefined || f.r === r)), setOf = (S, id, r) => { const n = owned(S, id, r).length, [a, b] = modeOf(S).need; return n >= b ? 2 : n >= a ? 1 : 0; }, step = (S, n) => n + 1 === modeOf(S).need[1] ? 2 : n + 1 === modeOf(S).need[0] ? 1 : 0, bonus = (S, id, name, a, b) => id < 0 ? 0 : [0, a, b][setOf(S, id, LANDS.indexOf(name))];
  const far = (S, r) => r * modeOf(S).steep, growth = f => (f.owner < 0 ? 1 : 1.15) + .4 * (f.stage - 1);
  const maxLp = (S, f) => Math.round((11.5 + far(S, f.r) * 5 + f.j * 1.3) * growth(f) * (1 + bonus(S, f.owner, 'berge', .2, .45))), power = (S, f) => Math.round((3.4 + far(S, f.r) * 1.05 + f.j * .28) * growth(f)) + bonus(S, f.owner, 'vulkan', 1, 3), might = (S, p) => p.pow + bonus(S, p.id, 'vulkan', 1, 3);
  const price = f => 12 + f.r * 5 + f.j, toll = (S, f) => Math.round((8 + f.r * 3 + f.j) * (1 + .5 * (f.stage - 1)) * (1 + bonus(S, f.owner, 'wueste', .3, .8))), loot = (S, p, f) => Math.round((6 + f.r * 2) * (1 + bonus(S, p.id, 'wueste', .3, .8))), upCost = f => 8 + f.r * 3 + 6 * f.stage, fleeCost = (S, f) => f.owner < 0 ? 4 + f.r * 2 : toll(S, f), stealCost = f => price(f) * 2 + 8 * (f.stage - 1), catchCost = f => Math.round(price(f) * 1.6);
  // which free creature of a land a hired catcher would bring
  const freeOf = (S, r) => S.fields.filter(f => f.r === r && f.type === 'k' && f.owner < 0).sort((a, b) => price(b) - price(a))[0];
  const worth = (S, p) => p.out ? -1 : p.coins + owned(S, p.id).reduce((a, f) => a + price(f) + 10 * f.stage, 0) + p.pow * 8, leader = S => S.players.filter(p => !p.out).sort((a, b) => worth(S, b) - worth(S, a))[0], alive = S => S.players.filter(p => !p.out);

  /* ---------- fights ----------
     Every round the other side announces what it is about to do. One side (`me`) answers with a blow, a shield or a counter, and times it.
     Each answer beats one announcement: blow breaks a guard, shield stops a special, counter turns a charge around. */
  const INTENT = ['charge', 'guard', 'special'], ACT = ['blow', 'shield', 'counter'], BEST = { charge: 'counter', guard: 'blow', special: 'shield' };
  const OUT = { blow: { charge: 1, guard: 1.25, special: 1 }, shield: { charge: 0, guard: 0, special: .75 }, counter: { charge: 1.6, guard: .35, special: .35 } }, IN = { blow: { charge: 1.7, guard: 0, special: 1.5 }, shield: { charge: .7, guard: 0, special: .5 }, counter: { charge: .7, guard: 0, special: 1.5 } }, SOAK = [1.4, 1.1, .8, .4];
  // what each kind likes to do: charge, guard, special
  const HABIT = { whistlet: [2, 2, 1], mossling: [1, 3, 2], zaghare: [4, 1, 1], thornhog: [1, 4, 2], bellcow: [2, 1, 3], bogtoad: [1, 2, 4], spitnewt: [1, 1, 4], firncat: [3, 1, 2], pincer: [3, 3, 1], weaver: [1, 2, 3], cragbuck: [5, 1, 1], skydaw: [3, 1, 2], boulderback: [1, 5, 1], cavebat: [2, 1, 3], kangaroo: [4, 1, 2], giraffe: [2, 2, 2], tatzel: [3, 1, 4], boss: [3, 2, 4], bandit: [3, 2, 1], captain: [3, 2, 2] };
  function mkFight(S, p, foe, die) {
    const F = { p: p.id, kind: foe.kind, f: foe.f, r: foe.r, round: 1, rounds: foe.rounds || ROUNDS, die, merc: p.merc, A: { lp: p.lp, max: p.max, pow: might(S, p) }, D: { ...foe.stat }, poison: 0, help: [], habit: foe.kind === 'beast' ? HABIT[beast(foe.f).sp] : HABIT[foe.kind], murk: foe.kind === 'boss' ? .4 : foe.kind === 'bandit' ? .1 + foe.r * .06 : Math.min(.45, foe.f.r * .08 + (foe.f.stage - 1) * .07) }; p.merc = 0; if (!p.human) F.wit = modeOf(S).wit;
    if (foe.f && foe.f.owner >= 0) { F.poison = bonus(S, foe.f.owner, 'sumpf', 2, 5); F.A.lp = Math.max(1, F.A.lp - F.poison); }
    if (foe.kind === 'boss') F.help = owned(S, p.id).filter(f => !f.tired).map(f => ({ i: f.i, d: power(S, f) })); return F;
  }
  // the third die, and a hired soldier, hit before the first round
  const toss = F => { const n = F.die + F.merc; F.D.lp = Math.max(0, F.D.lp - n); return n; };
  // what the side against `me` announces: { i } or, when it is hard to read, { i, or }
  function announce(F, me, r = R) { const w = (me === 'A' ? F.habit : HABIT.captain).map((v, k) => INTENT[k] === F.was ? v * (k === 1 ? 0 : .45) : v), sum = w[0] + w[1] + w[2]; let x = r() * sum, k = 0; while (x > w[k] && k < 2) x -= w[k++]; F.was = INTENT[k]; const q = { i: INTENT[k] }; if (r() < (me === 'A' ? F.murk : .25)) { q.or = pick2(INTENT.filter(n => n !== q.i), r); q.flip = r() < .5; } return q; }
  const pick2 = (a, r) => a[Math.floor(r() * a.length)];
  // One round. q = how well the answer was timed, 0 to 3. `out` is what `me` deals, `inn` what it takes, `first` who lands first.
  function exchange(F, me, act, intent, q) {
    const a = F[me], b = F[me === 'A' ? 'D' : 'A'], i = intent.i, o = OUT[act][i], n = IN[act][i], first = act === 'shield' ? 'inn' : 'out', right = BEST[i] === act; let out = o ? Math.max(1, Math.round(a.pow * o * MULT[q])) : 0, inn = n ? Math.max(1, Math.round(b.pow * n * (act === 'blow' ? 1 : right || act === 'shield' ? SOAK[q] : 1))) : 0; const rest = act === 'shield' && i === 'guard' ? 3 : 0;
    if (first === 'out') { b.lp = Math.max(0, b.lp - out); if (!b.lp) inn = 0; a.lp = Math.max(0, a.lp - inn); } else { a.lp = Math.max(0, a.lp - inn); if (!a.lp) out = 0; b.lp = Math.max(0, b.lp - out); } if (rest && a.lp) a.lp = Math.min(a.max, a.lp + rest); return { out, inn, first, right, rest };
  }
  // how the rivals answer and time; `wit` is the share of right answers when the announcement is clear
  const aiHit = (r = R) => { const x = r(); return x < .05 ? 0 : x < .4 ? 1 : x < .84 ? 2 : 3; }, WIT = .9, aiAct = (n, r = R, wit = WIT) => { const i = n.or && r() < .5 ? n.or : n.i; return r() < wit ? BEST[i] : pick2(ACT, r); };
  // a fight without pictures
  function quick(F, me = 'A', act = (n, r) => aiAct(n, r, F.wit), hit = aiHit, r = R) { for (const h of F.help) F.D.lp = Math.max(0, F.D.lp - h.d); toss(F); for (; F.round <= F.rounds; F.round++) { if (F.D.lp <= 0) return true; const n = announce(F, me, r); exchange(F, me, act(n, r), n, hit(r)); if (F.D.lp <= 0) return true; if (F.A.lp <= 0) return false; } return F.D.lp <= 0; }
  const foeOf = (S, f) => ({ kind: 'beast', f, r: f.r, stat: { lp: maxLp(S, f), max: maxLp(S, f), pow: power(S, f) } }), bandit = r => ({ kind: 'bandit', r, stat: { lp: Math.round(11 + r * 4), max: Math.round(11 + r * 4), pow: Math.round(3 + r) } }), bossFoe = S => ({ kind: 'boss', r: -1, rounds: BOSS.rounds, stat: { lp: S.boss.lp, max: S.boss.max, pow: BOSS.pow } });
  // what a fight will probably bring, found by fighting it many times in thought: win chance, life lost, chance of a knock-out
  function odds(S, p, foe, die, n = 40) { let w = 0, l = 0, k = 0; const r = Math.random, m = p.merc; for (let i = 0; i < n; i++) { p.merc = m; const F = mkFight(S, p, foe, die); if (quick(F, 'A', p.human ? (a, q) => aiAct(a, q, .82) : undefined, aiHit, r)) w++; l += p.lp - F.A.lp; if (F.A.lp <= 0) k++; } p.merc = m; return { win: w / n, lose: Math.round(l / n), ko: k / n }; }
  // how far somebody has come on the way to the boss, 0 to 1
  const ready01 = (S, p) => p.out ? 0 : Math.min(1, (owned(S, p.id).filter(f => !f.tired).reduce((a, f) => a + power(S, f), 0) + BOSS.rounds * might(S, p) * 1.05 + 3) / S.boss.lp);

  /* Whoever holds three creatures of a land may give one order there before the throw: strengthen one, or lure a free one. */
  const reign = (S, p) => S.fields.filter(f => f.type === 'k' && setOf(S, p.id, f.r) && (f.owner < 0 || (f.owner === p.id && f.stage < STAGES))).map(f => ({ f, id: f.owner < 0 ? 'catch' : 'up', cost: f.owner < 0 ? catchCost(f) : upCost(f), ok: p.coins >= (f.owner < 0 ? catchCost(f) : upCost(f)) }));
  async function order(S, p, m, io) { const o = reign(S, p).find(q => q.f.i === m.i && q.id === m.id); if (!o || !o.ok) return; pay(p, o.cost); if (o.id === 'catch') return take(S, p, o.f, io); o.f.stage++; await io.show(p, { type: 'stronger', f: o.f }); }

  /* ---------- a turn ---------- */
  const options = dice => { if (dice.length < 3) return [{ a: 0, b: 1, sum: dice[0] + dice[1], left: 0 }]; const o = []; for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) { const q = { a, b, sum: dice[a] + dice[b], left: dice[c] }; if (!o.some(k => k.sum === q.sum && k.left === q.left)) o.push(q); } return o.sort((x, y) => x.sum - y.sum); };
  const gain = async (S, p, n, io, why) => { p.coins += n; await io.show(p, { type: 'coins', n, why }); }, pay = (p, n) => { n = Math.min(p.coins, n); p.coins -= n; return n; }, heal = async (p, n, io) => { n = Math.min(n, p.max - p.lp); if (n > 0) { p.lp += n; await io.show(p, { type: 'heal', n }); } }, hurt = async (p, n, io) => { n = Math.min(n, p.lp - 1); if (n > 0) { p.lp -= n; await io.show(p, { type: 'hurt', n }); } };

  async function turn(S, io) {
    const p = S.players[S.turn]; await io.begin(p);
    const h = bonus(S, p.id, 'wald', 1, 3); if (h) await heal(p, h, io);
    const m = await io.manage(p); if (m) await order(S, p, m, io);
    const cold = p.frozen > 0; if (cold) p.frozen--; const dice = (io.dice && io.dice(p)) || Array.from({ length: cold ? 2 : 3 }, () => 1 + Math.floor(R() * 6)); await io.roll(p, dice, cold);
    if (!cold && dice[0] === dice[1] && dice[1] === dice[2]) await gain(S, p, 20, io, 'triple');
    const opts = options(dice).map(o => ({ ...o, to: (p.pos + o.sum) % N })), o = opts[opts.length > 1 ? await io.choose(p, opts, dice) : 0];
    for (let k = 1; k <= o.sum; k++) { p.pos = (p.pos + 1) % N; await io.step(p, k === o.sum); if (S.fields[p.pos].type === 'gate' && k < o.sum) await gain(S, p, PASS, io, 'gate'); }
    await land(S, p, o.left, io); await end(S, io);
  }
  async function end(S, io) {
    if (!S.over) { const a = alive(S); if (a.length === 1) S.over = { winner: a[0].id, how: 'last' }; else if (S.players[0].out) S.over = { winner: leader(S).id, how: 'out' }; }
    if (S.over) return; do { S.turn++; if (S.turn >= S.players.length) { if (modeOf(S).rounds && S.round >= modeOf(S).rounds) return final(S, io); S.turn = 0; S.round++; for (const f of S.fields) if (f.tired) f.tired--; S.boss.lp = Math.min(S.boss.max, S.boss.lp + BOSS.rest); if (S.round % modeOf(S).rage === 0) await rage(S, io); } } while (S.players[S.turn].out);
  }
  // The end of a short game. Everybody rests first; the player comes last and knows what there is to beat.
  async function final(S, io) {
    const got = {}, all = alive(S), max = modeOf(S).final; for (const p of all) { p.lp = p.max; p.frozen = 0; } for (const f of S.fields) f.tired = 0; S.turn = 0; await io.final('start', null, got);
    for (const p of [...all.filter(q => !q.human), ...all.filter(q => q.human)]) { S.turn = p.id; await io.final('next', p, got); const F = mkFight(S, p, { kind: 'boss', r: -1, rounds: BOSS.rounds, stat: { lp: max, max, pow: BOSS.pow } }, 1 + Math.floor(R() * 6)); F.final = true; await io.fight(p, F); got[p.id] = max - F.D.lp + (F.D.lp ? 0 : Math.max(0, F.rounds - F.round) * 20); await io.final('done', p, got); }
    const top = all.sort((a, b) => got[b.id] - got[a.id] || a.id - b.id)[0]; S.over = { winner: top.id, how: 'final', got };
  }
  // Every few rounds the boss goes for whoever is ahead, so nobody runs away with the game.
  async function rage(S, io) { const p = leader(S), c = owned(S, p.id).filter(f => !f.tired), f = c.length ? c.sort((a, b) => power(S, b) - power(S, a))[0] : null, n = Math.min(8, p.lp - 1); await io.rage(p, f, n); p.lp -= n; if (f) f.tired = 2; }
  async function fight(S, p, foe, die, io) {
    const F = mkFight(S, p, foe, die), win = await io.fight(p, F); p.lp = F.A.lp; if (foe.kind === 'boss') S.boss.lp = F.D.lp;
    if (win) { p.wins++; if (p.id === 0) S.stats.beaten++; if (p.wins % modeOf(S).xp === 0 && foe.kind !== 'boss') { p.lvl++; p.pow++; p.max += 4; p.lp = Math.min(p.max, p.lp + 8); await io.show(p, { type: 'level', n: p.lvl }); } }
    else if (p.lp <= 0 && !p.saved) { p.saved = 1; p.lp = Math.round(p.max / 2); p.coins = Math.ceil(p.coins / 2); await io.show(p, { type: 'saved' }); }   // the first knock-out only costs half the coins
    else if (p.lp <= 0 && io.offer && await io.offer(p, { kind: 'revive' })) { p.lp = Math.round(p.max / 2); await io.show(p, { type: 'back' }); }
    else if (p.lp <= 0) { p.out = true; for (const f of owned(S, p.id)) { f.owner = -1; f.stage = 1; f.tired = 0; } await io.show(p, { type: 'out' }); } return win;
  }
  async function take(S, p, f, io) { const was = setOf(S, p.id, f.r); f.owner = p.id; f.stage = Math.max(1, f.stage); f.tired = 0; if (p.id === 0) S.stats.bought++; await io.show(p, { type: 'took', f }); const now = setOf(S, p.id, f.r); if (now > was) await io.show(p, { type: 'set', r: f.r, n: now }); }

  async function land(S, p, die, io, jumped) {
    const f = S.fields[p.pos], r = f.r;
    if (f.type === 'k') {
      if (f.tired) return io.show(p, { type: 'asleep', f });
      if (f.owner === p.id) {
        const top = f.stage >= STAGES, c = upCost(f), wild = freeOf(S, r), cc = wild ? catchCost(wild) : 0; if (top && !wild) return heal(p, 6, io);
        const a = await io.ask(p, { kind: 'own', f, wild, opts: [...(top ? [] : [{ id: 'up', cost: c, ok: p.coins >= c }]), ...(wild ? [{ id: 'catch', cost: cc, ok: p.coins >= cc }] : []), { id: 'no', ok: true }] });
        if (a === 'catch') { pay(p, cc); return take(S, p, wild, io); } if (a === 'up') { pay(p, c); f.stage++; await io.show(p, { type: 'stronger', f }); } return;
      }
      const foe = foeOf(S, f), c = fleeCost(S, f), a = await io.ask(p, { kind: 'meet', f, foe, die, opts: [{ id: 'fight', ok: true }, { id: 'flee', cost: c, ok: p.coins >= c }] }), own = f.owner >= 0 ? S.players[f.owner] : null;
      if (a === 'flee') { pay(p, c); await io.show(p, { type: 'fled', f, n: c }); if (own) { if (own.id === 0) S.stats.toll += c; await gain(S, own, c, io, 'toll'); } return; }
      const win = await fight(S, p, foe, die, io);
      if (win) {
        await gain(S, p, loot(S, p, f), io, 'loot'); const c2 = own ? stealCost(f) : price(f), b = await io.ask(p, { kind: own ? 'steal' : 'buy', f, opts: [{ id: 'buy', cost: c2, ok: p.coins >= c2 }, { id: 'no', ok: true }] });
        if (b === 'buy') { pay(p, c2); if (own) await gain(S, own, c2, io, 'sold'); await take(S, p, f, io); } else f.tired = own ? 3 : 2; return;
      }
      if (own) { const ice = bonus(S, own.id, 'eis', 1, 2); if (!p.out && ice) { p.frozen = ice; await io.show(p, { type: 'frozen', n: ice }); } const n = pay(p, toll(S, f)); if (n) { if (own.id === 0) S.stats.toll += n; await gain(S, own, n, io, 'toll'); } } return;
    }
    if (f.type === 'gate') {
      if (modeOf(S).rounds) { await io.show(p, { type: 'rested' }); await heal(p, 8, io); return gain(S, p, PASS, io, 'gate'); }   // in a short game nobody goes to the boss early
      const foe = bossFoe(S), a = await io.ask(p, { kind: 'gate', f, foe, die, opts: [{ id: 'boss', ok: true }, { id: 'rest', ok: true }] }); if (a === 'rest') { await heal(p, 8, io); return gain(S, p, PASS, io, 'gate'); }
      if (await fight(S, p, foe, die, io)) S.over = { winner: p.id, how: 'boss' }; return;
    }
    if (f.type === 'tavern') {
      const wild = freeOf(S, r), cc = wild ? catchCost(wild) : 0, a = await io.ask(p, { kind: 'tavern', f, wild, opts: [{ id: 'stew', cost: 10, ok: p.coins >= 10 && p.lp < p.max }, ...(wild ? [{ id: 'catch', cost: cc, ok: p.coins >= cc }] : []), { id: 'merc', cost: 12, ok: p.coins >= 12 && !p.merc }, { id: 'arm', cost: 8, ok: p.coins >= 8 }, { id: 'no', ok: true }] });
      if (a === 'stew') { pay(p, 10); await heal(p, 16, io); } if (a === 'catch') { pay(p, cc); await take(S, p, wild, io); } if (a === 'merc') { pay(p, 12); p.merc = 8; await io.show(p, { type: 'merc' }); } if (a === 'arm') { pay(p, 8); const q = await io.arm(p); if (q > 1) await gain(S, p, q > 2 ? 28 : 18, io, 'arm'); else await io.show(p, { type: 'armlost' }); } return;
    }
    if (f.type === 'camp') {
      const c = 8 + r * 2, b = 14 + r * 2, rival = S.players.filter(q => !q.out && q !== p).sort((x, y) => worth(S, y) - worth(S, x))[0], foe = { ...bandit(far(S, r)), r }, a = await io.ask(p, { kind: 'camp', f, foe, die, rival, opts: [{ id: 'fight', ok: true }, { id: 'pay', cost: c, ok: p.coins >= c }, { id: 'bribe', cost: b, ok: p.coins >= b }] });
      if (a === 'pay') { pay(p, c); return io.show(p, { type: 'paid', n: c }); } if (a === 'bribe') { pay(p, b); const n = pay(rival, 14); await hurt(rival, 7, io); return io.show(rival, { type: 'robbed', n }); }
      if (await fight(S, p, foe, die, io)) return gain(S, p, 20 + r * 4, io, 'loot'); if (!p.out) { const n = pay(p, c + 4); await io.show(p, { type: 'robbed', n }); } return;
    }
    if (f.type === 'cave') {
      let got = 0, d = 0; const GOLD = [6, 8, 11, 15, 20, 30], RISK = [.08, .17, .26, .35, .44, .52];
      while (d < 6) { const a = await io.ask(p, { kind: 'cave', f, got, depth: d, next: GOLD[d], risk: RISK[d], opts: [{ id: 'deep', ok: true }, { id: 'out', ok: true }] }); if (a === 'out') break; if (R() < RISK[d]) { await io.show(p, { type: 'trap', got }); await hurt(p, 6, io); return; } got += GOLD[d++]; await io.show(p, { type: 'dig', n: GOLD[d - 1], got }); }
      if (got) { const two = got >= 14 && io.offer && await io.offer(p, { kind: 'cave', n: got }); await gain(S, p, two ? got * 2 : got, io, 'cave'); } return;
    }
    if (f.type === 'hut') {
      const a = await io.ask(p, { kind: 'hut', f, opts: [{ id: 'p0', ok: true }, { id: 'p1', ok: true }, { id: 'p2', ok: true }, { id: 'no', ok: true }] }); if (a === 'no') return;
      const x = pick(['heal', 'heal', 'pow', 'pow', 'coins', 'coins', 'ouch', 'frog', 'wind']); await io.show(p, { type: 'potion', x, which: +a[1] });
      if (x === 'heal') await heal(p, 14, io); if (x === 'pow') p.pow++; if (x === 'coins') await gain(S, p, 22, io, 'hut'); if (x === 'ouch') await hurt(p, 6, io); if (x === 'frog') p.frozen = 1; if (x === 'wind') { p.pos = (r + 1) % 6 * PER; await io.fly(p); await land(S, p, 0, io); } return;
    }
    if (f.type === 'shrine') {
      const mine = owned(S, p.id).filter(k => k.stage < STAGES).sort((x, y) => power(S, y) - power(S, x))[0], a = await io.ask(p, { kind: 'shrine', f, best: mine, opts: [{ id: 'pow', ok: true }, { id: 'life', ok: true }, { id: 'bless', ok: !!mine }] });
      if (a === 'pow') { p.pow++; await io.show(p, { type: 'pow' }); } if (a === 'life') { p.max += 8; p.lp += 8; await io.show(p, { type: 'life' }); } if (a === 'bless') { mine.stage++; await io.show(p, { type: 'stronger', f: mine }); } return;
    }
    if (f.type === 'portal' && !jumped) { const to = await io.jump(p, S.fields.filter(k => k.r === r && k !== f).map(k => k.i)); p.pos = to; await io.fly(p); return land(S, p, die, io, true); }
  }

  /* ---------- the rivals think ---------- */
  function value(S, p, i, die) {
    const f = S.fields[i], hungry = 1 - p.lp / p.max;
    if (f.type === 'k') {
      if (f.tired) return 0; if (f.owner === p.id) { const n = owned(S, p.id, f.r).length, w = freeOf(S, f.r); return w && p.coins >= catchCost(w) ? [13, 18, 34][step(S, n)] : f.stage < STAGES && p.coins >= upCost(f) ? 9 + f.r : 1; } const o = odds(S, p, foeOf(S, f), die), c = fleeCost(S, f), n = owned(S, p.id, f.r).length, can = p.coins + loot(S, p, f) >= (f.owner < 0 ? price(f) : stealCost(f));
      const win = o.win * (loot(S, p, f) * .5 + (f.owner < 0 ? (can ? 12 + f.r + (step(S, n) === 2 ? 30 : step(S, n) ? 10 : n * 3) : 2) : can ? 15 + (step(S, n) === 2 ? 26 : step(S, n) ? 8 : n * 3) : 8)) - o.lose * (.35 + hungry * .6) - (1 - o.win) * (f.owner < 0 ? 2 : c * .5) - o.ko * 45; return Math.max(win, p.coins >= c ? -c * .5 : -99);
    }
    if (f.type === 'gate') return !modeOf(S).rounds && ready(S, p, die) ? 200 : 6 + hungry * 6; return { tavern: (p.coins >= 10 ? 2 + hungry * 22 : 1) + (p.coins > 45 && freeOf(S, f.r) ? [7, 14, 32][step(S, owned(S, p.id, f.r).length)] : 0), shrine: 14, cave: 8, camp: 2, hut: 5, portal: 11 }[f.type];
  }
  const ready = (S, p, die) => { if (ready01(S, p) < .75) return false; const o = odds(S, p, bossFoe(S), die); return o.win > .55; };
  const ai = {
    choose(S, p, opts) { let b = 0, v = -1e9; opts.forEach((o, i) => { const q = value(S, p, o.to, o.left) + R() * 2; if (q > v) { v = q; b = i; } }); return b; },
    manage(S, p) { const l = reign(S, p).filter(o => o.ok), c = l.filter(o => o.id === 'catch').sort((a, b) => owned(S, p.id, b.f.r).length - owned(S, p.id, a.f.r).length)[0], u = l.filter(o => o.id === 'up' && p.coins > o.cost + 35).sort((a, b) => b.f.r - a.f.r)[0], o = c && p.coins > c.cost + 6 ? c : u; return o ? { i: o.f.i, id: o.id } : null; },
    jump(S, p, list) { return list.map(i => [value(S, p, i, 0) + R(), i]).sort((a, b) => b[0] - a[0])[0][1]; },
    ask(S, p, q) {
      const ok = id => (q.opts.find(o => o.id === id) || {}).ok;
      if (q.kind === 'own') { const n = owned(S, p.id, q.f.r).length; return ok('catch') && (step(S, n) || R() < .4) ? 'catch' : ok('up') ? 'up' : ok('catch') ? 'catch' : 'no'; } if (q.kind === 'meet') { const o = odds(S, p, q.foe, q.die); return !ok('flee') || (o.win > .4 && o.ko < .3) ? 'fight' : 'flee'; }
      if (q.kind === 'buy') return ok('buy') ? 'buy' : 'no'; if (q.kind === 'steal') { const n = owned(S, p.id, q.f.r).length; return ok('buy') && (n >= 1 || p.coins > stealCost(q.f) + 30) ? 'buy' : 'no'; }
      if (q.kind === 'gate') return ready(S, p, q.die) ? 'boss' : 'rest'; if (q.kind === 'tavern') return ok('stew') && p.lp < p.max * .6 ? 'stew' : ok('catch') && p.coins > 30 ? 'catch' : ok('stew') && p.lp < p.max * .8 ? 'stew' : ok('merc') && p.coins > 45 ? 'merc' : ok('arm') && p.coins > 30 && R() < .5 ? 'arm' : 'no';
      if (q.kind === 'camp') { const o = odds(S, p, q.foe, q.die); return ok('bribe') && p.coins > 60 && R() < .5 ? 'bribe' : o.win > .6 && o.ko < .12 ? 'fight' : ok('pay') ? 'pay' : 'fight'; }
      if (q.kind === 'cave') return q.risk * (q.got + 5) < q.next * (1 - q.risk) * .9 && p.lp > 8 ? 'deep' : 'out'; if (q.kind === 'hut') return p.lp < 9 ? 'no' : pick(['p0', 'p1', 'p2']); if (q.kind === 'shrine') return p.max < 50 && R() < .3 ? 'life' : ok('bless') && R() < .3 ? 'bless' : 'pow'; return 'no';
    },
    hit: aiHit,
  };
  return { PER, N, LANDS, LOOK, PLAN, BEASTS, CAPS, BOSS, STAGES, MODES, modeOf, MULT, PASS, fresh, turn, beast, owned, setOf, maxLp, power, might, price, toll, loot, upCost, fleeCost, stealCost, catchCost, freeOf, worth, leader, alive, mkFight, toss, announce, exchange, aiAct, BEST, ACT, INTENT, ready01, foeOf, bandit, bossFoe, odds, options, value, reign, ai, quick, seed(f) { R = f; } };
})();
if (typeof module !== 'undefined') module.exports = Logic;
