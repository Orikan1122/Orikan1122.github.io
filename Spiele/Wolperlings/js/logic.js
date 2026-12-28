'use strict';
/* Wolperlings: rules only. No drawing, no DOM, so it can be tested on its own. */
const Logic = (() => {
  const LANES = 4, CELLS = 6, SQUAD = 6, MAXEGGS = 2;
  const BREED_COST = 40, SNARE_COST = 15, STEPS = 5, RANGE = 2, DUSK = 6;
  const GIFT = { spit: 2, root: 2 };          // energy an inherited ability adds; 1 unless named here

  // hue = [h, s, l] of the coat
  const SPECIES = {
    whistlet:    { cost: 1, hp: 4,  atk: 2, spd: 2, trait: 'burrow', hue: [30, 58, 56] },
    boulderback: { cost: 2, hp: 10, atk: 2, spd: 1, trait: 'shell',  hue: [172, 26, 46] },
    skydaw:      { cost: 3, hp: 3,  atk: 2, spd: 2, trait: 'fly',    hue: [244, 34, 40] },
    mossling:    { cost: 2, hp: 7,  atk: 2, spd: 1, trait: 'heal',   hue: [286, 34, 70] },
    cragbuck:    { cost: 3, hp: 7,  atk: 3, spd: 2, trait: 'charge', hue: [18, 26, 58] },
    spitnewt:    { cost: 3, hp: 6,  atk: 3, spd: 1, trait: 'spit',   hue: [16, 88, 56] },
    firncat:     { cost: 4, hp: 8,  atk: 3, spd: 2, trait: 'chill',  hue: [200, 48, 82] },
    tatzel:      { cost: 5, hp: 12, atk: 4, spd: 1, trait: 'sweep',  hue: [348, 54, 44] },
    zaghare:     { cost: 2, hp: 5,  atk: 2, spd: 2, trait: 'zigzag', hue: [32, 34, 66] },
    bogtoad:     { cost: 3, hp: 8,  atk: 2, spd: 1, trait: 'venom',  hue: [88, 40, 46] },
    thornhog:    { cost: 2, hp: 8,  atk: 2, spd: 1, trait: 'thorns', hue: [26, 34, 52] },
    pincer:      { cost: 4, hp: 9, atk: 3, spd: 2, trait: 'fling',  hue: [12, 46, 34] },
    bellcow:     { cost: 3, hp: 10, atk: 2, spd: 1, trait: 'rally',  hue: [24, 42, 46] },
    weaver:      { cost: 3, hp: 6,  atk: 2, spd: 2, trait: 'brood',  hue: [268, 26, 40] },
    giraffe:     { cost: 4, hp: 11, atk: 3, spd: 1, trait: 'reach',  hue: [40, 66, 66] },
    cavebat:     { cost: 3, hp: 6,  atk: 3, spd: 2, trait: 'drain',  hue: [352, 24, 42] },
    kangaroo:    { cost: 3, hp: 9,  atk: 3, spd: 2, trait: 'leap',   hue: [22, 52, 58] },
    mandrake:    { cost: 3, hp: 12, atk: 2, spd: 1, trait: 'root',   hue: [32, 40, 58] },
    badger:      { cost: 3, hp: 10, atk: 3, spd: 1, trait: 'scent',  hue: [214, 10, 46] },
  };
  const FAST = 2;      // nobody is faster by nature; only bells and ice add to it
  const TRAITS = ['burrow', 'charge', 'shell', 'fly', 'spit', 'heal', 'chill', 'sweep', 'zigzag', 'venom', 'thorns', 'fling', 'rally', 'brood', 'reach', 'drain', 'leap', 'root', 'scent'];

  let nextId = 1;
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const ri = (lo, hi, r) => lo + Math.floor(r() * (hi - lo + 1));
  const has = (c, t) => c.traits.includes(t);

  /* Two abilities that belong together wake up as something new once their bearer is epic. Every ability has four to seven partners.
     The two abilities themselves stay; this comes on top. */
  const COMBOS = {
    cloud:     ['fly', 'venom'],      // poisons everyone it flies over
    blizzard:  ['chill', 'sweep'],    // a hit freezes every enemy on three lanes
    fortress:  ['shell', 'thorns'],   // gives back twice what the shell held off
    eruption:  ['burrow', 'charge'],  // comes up behind the enemy, rams it and is ready to ram again
    leech:     ['heal', 'venom'],     // a stronger poison, and all it takes heals the own team
    avalanche: ['fling', 'charge'],   // whoever is thrown sweeps along those behind
    icemail:   ['shell', 'chill'],    // whoever hits it up close freezes
    talon:     ['fly', 'fling'],      // carries the enemy back to its own edge
    volley:    ['spit', 'thorns'],    // the shot goes down the whole lane, through everybody
    rain:      ['spit', 'heal'],      // every shot heals the two weakest of the team
    whirl:     ['zigzag', 'sweep'],   // one sidestep more, and each strikes all around with double force
    maze:      ['zigzag', 'burrow'],  // digs and dodges as often as it likes
    stampede:  ['rally', 'charge'],   // whoever it spurs on gets one field further
    swarm:     ['brood', 'venom'],    // its young are poisonous
    nursery:   ['brood', 'rally'],    // sends out another young one every round
    watch:     ['reach', 'shell'],    // no flyer gets past it
    canopy:    ['reach', 'heal'],     // heals everybody on three lanes, however far away
    scythe:    ['reach', 'sweep'],    // two fields far, over three lanes, flyers too
    nightfly:  ['drain', 'fly'],      // bites everyone it flies over
    nightcall: ['drain', 'rally'],    // whoever hears its bells takes life too
    skykick:   ['leap', 'fling'],     // throws a flyer back to its own edge
    pouch:     ['leap', 'brood'],     // when it falls, a young one jumps out and fights on
    strangle:  ['root', 'venom'],     // poison takes twice as much from whoever is rooted
    whip:      ['root', 'fling'],     // pulls the enemy close and strikes again
    hedge:     ['root', 'thorns'],    // whoever it roots pricks everybody beside
    chase:     ['scent', 'charge'],   // rams the wounded with full force every time
    alarm:     ['scent', 'rally'],    // nobody digs through on three lanes, and whoever hears it scents the wounded
    iceshot:   ['spit', 'chill'],     // hits the frozen twice as hard
    shadow:    ['zigzag', 'drain'],   // one sidestep more, and each one bites
    quill:     ['leap', 'thorns'],    // its kick hurts everybody around
    fumes:     ['burrow', 'venom'],   // whoever stands above its tunnel is badly poisoned
    litter:    ['burrow', 'brood'],   // a young one jumps out of the hole with it
    trail:     ['scent', 'drain'],    // bites the wounded: all it takes heals itself and the weakest of the team
    dive:      ['scent', 'fly'],      // hits the wounded twice as hard from above
    roundup:   ['scent', 'sweep'],    // its sweep finds the wounded beside, however far, and hits them hard
    phalanx:   ['shell', 'rally'],    // whoever hears the bells takes less damage
    bumper:    ['shell', 'fling'],    // whoever hits it up close bounces off and gets hurt
    frostwing: ['fly', 'chill'],      // freezes everyone it flies over
    permafrost: ['chill', 'root'],    // holds on for two rounds, and those beside for one
    skybells:  ['fly', 'rally'],      // its bells are heard on all lanes
    airmail:   ['fly', 'brood'],      // drops one more young one behind the enemy
    sniper:    ['spit', 'reach'],     // shoots down the whole lane at the weakest
    acid:      ['spit', 'venom'],     // the shot splashes and eats armour, for the rest of the battle
    revel:     ['heal', 'rally'],     // whoever hears the bells heals a little every round
    nanny:     ['heal', 'brood'],     // its young have twice the life
    slalom:    ['zigzag', 'charge'],  // rams with double force after each sidestep
    boxer:     ['zigzag', 'leap'],    // dodges the first blow up close and hits back
    offshoot:  ['root', 'brood'],     // where a rooted one falls, a young one grows
    tentacle:  ['root', 'reach'],     // its roots reach everybody on the whole lane
  }, WAKE = 3, comboFor = (a, b) => Object.keys(COMBOS).find(k => COMBOS[k].includes(a) && COMBOS[k].includes(b) && a !== b) || null;
  const comboOf = c => c.traits[1] ? comboFor(c.traits[0], c.traits[1]) : null, awake = (c, k) => c.rare >= WAKE && !!c.traits[1] && (k ? comboOf(c) === k : !!comboOf(c));

  /* ---------- creatures ---------- */
  /* Looks are inherited, not bought. Every game has its own world: a seed decides which coat and pattern each species wears there.
     Regions and rivals bring other coats along, and breeding mixes head, colour and pattern of both parents. */
  const WOOL = [[22, 62, 52], [38, 56, 68], [42, 46, 86], [252, 12, 34], [214, 20, 56], [210, 28, 90], [96, 36, 48], [176, 42, 44], [204, 56, 64], [268, 40, 66], [300, 30, 46], [346, 58, 72], [10, 74, 60], [44, 82, 60], [18, 42, 34], [150, 38, 70]];
  const FURS = ['plain', 'patches', 'dots', 'stripes', 'rings', 'saddle', 'neck', 'socks', 'hood', 'speckles', 'dawn', 'stars', 'runes'], KINDS = Object.keys(SPECIES), MUTATE = .12;
  const rnd = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mixed = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const markFor = (hue, r) => pick(WOOL.filter(w => Math.abs(w[2] - hue[2]) >= 20), r).slice(), folks = new Map();
  function folk(seed) {
    if (!folks.has(seed)) { const r = rnd(seed), w = mixed(WOOL, r), f = mixed(FURS.slice(0, 11), r); if (folks.size > 40) folks.clear(); folks.set(seed, Object.fromEntries(KINDS.map((k, i) => [k, { hue: w[i % w.length], p: f[i % f.length], m: markFor(w[i % w.length], r) }]))); } return folks.get(seed);
  }
  function dress(c, seed, r = Math.random) {
    const k = folk(seed)[c.sp]; c.hue = [(k.hue[0] + ri(-7, 7, r) + 360) % 360, k.hue[1], k.hue[2] + ri(-3, 3, r)]; c.look = { h: c.sp, p: k.p, m: k.m.slice(), w: ri(95, 106, r) / 100, z: ri(93, 107, r) / 100 }; return c;
  }
  const wildSeed = (s, r) => r() < .6 ? s.world : s.world + s.region * 101, rivalSeed = s => s.world + s.region * 101 + 57;
  // a surprise in the cradle: another pattern, another colour or a head nobody expected
  function mutate(c, r) {
    const x = r(), k = c.look; if (x < .45) { k.p = pick(FURS.filter(f => f !== k.p && f !== 'plain' && f !== 'runes'), r); k.m = markFor(c.hue, r); return 'fur'; }
    if (x < .75) { c.hue = pick(WOOL.filter(w => Math.abs(w[0] - c.hue[0]) > 25), r).slice(); k.m = markFor(c.hue, r); return 'hue'; } k.h = pick(KINDS.filter(h => h !== k.h), r); return 'head';
  }
  function blend(c, a, b, r) {
    const A = a.look, B = b.look, q = r() < .5 ? a : b, f = r() < .5 ? A : B; c.hue = q.hue.slice(); c.look = { h: r() < .5 ? A.h : B.h, p: f.p, m: f.m.slice(), w: Math.min(1.1, Math.max(.9, Math.round((A.w + B.w) * 50 + ri(-3, 3, r)) / 100)), z: Math.min(1.14, Math.max(.86, Math.round((A.z + B.z) * 50 + ri(-4, 4, r)) / 100)) };
    if (Math.abs(c.look.m[2] - c.hue[2]) < 12) c.look.m = markFor(c.hue, r); c.mut = r() < MUTATE ? mutate(c, r) : null;
  }

  /* Three roads, one resource each: hay buys levels, stardust buys stars, others of the same species raise the rarity.
     Every star and every rarity lifts all values by a tenth. */
  const GROW = .1, CAPS = [5, 10, 15, 20, 27, 34, 42, 50, 58, 67, 77, 88, 100], MAXSTAR = CAPS.length - 1, cap = n => CAPS[Math.min(MAXSTAR, n)];
  /* Eight rarities: common, uncommon, rare, epic, legendary, mythic, ancient, divine. Everything below names them by their place in this row. */
  const RANKS = 8, RISE = [{ lvl: 8, kin: 1 }, { lvl: 15, kin: 2 }, { lvl: 25, kin: 4 }, { lvl: 40, kin: 7 }, { lvl: 60, kin: 11 }, { lvl: 80, kin: 16 }, { lvl: 100, kin: 25 }];
  // rivals and wild creatures have what a creature of the player would need at that level
  const starFor = lvl => { const n = CAPS.findIndex(c => c >= lvl); return n < 0 ? MAXSTAR : n; }, rareFor = lvl => RISE.filter(q => q.lvl + 9 < lvl).length, stepsAt = lvl => starFor(lvl) + rareFor(lvl);
  // Values always follow from birth, food, evolution and steps. Lost life stays lost.
  function fit(c) {
    const m = (1 + GROW * (c.star + c.rare + (c.wild || 0)) + (c.rare >= 5 && !c.traits[1] ? .3 : 0) + (c.rare >= 7 ? .3 : 0)) * (c.evo && c.evo !== 'skill' ? 1 + BULK : 1) * (1 + (c.bond || 0)), was = c.max || 0;
    const [fa, fh] = c.flag || [0, 0]; c.max = Math.round((c.gene.hp + c.up.hp * GAIN.hp) * m * (1 + fh)); c.atk = Math.round((c.gene.atk + c.up.atk * GAIN.atk) * m * (1 + fa)); c.hp = Math.max(0, Math.min(c.max, c.hp + c.max - was)); return c;
  }
  const costOf = c => Math.max(1, Math.min(6, c.base + (c.traits[1] ? GIFT[c.traits[1]] || 1 : 0)) - (c.rare >= 4 ? 1 : 0));
  function make(sp, r = Math.random, lvl = 1, wild = false) {
    const s = SPECIES[sp], c = {
      id: nextId++, sp, traits: [s.trait], cost: s.cost, base: s.cost, spd: s.spd, atk: 0, max: 0, hp: 0,
      gene: { hp: s.hp, atk: s.atk, spd: s.spd }, lvl, up: { hp: Math.ceil((lvl - 1) / 2), atk: Math.floor((lvl - 1) / 2) }, born: 0, rare: 0, star: 0, kin: 0, paid: { hay: 0, dust: 0 }, evo: null, gen: 0, cool: 0, ko: false,
      hue: s.hue.slice(), look: { h: sp, p: 'plain', m: [40, 40, 88], w: 1, z: 1 },
    };
    if (wild) c.wild = stepsAt(lvl); else { c.star = starFor(lvl); setTier(c, rareFor(lvl)); }
    fit(c); if (lvl >= EVO) { c.evo = lvl > 30 || c.rare >= 3 ? 'both' : pick(['skill', 'body'], r); fit(c); }      // strong rivals come evolved
    return c;
  }
  function setTier(c, n) { c.rare = n; c.cost = costOf(c); if (n >= 3 && c.evo) c.evo = 'both'; return fit(c); }
  function setStar(c, n) { c.star = n; return fit(c); }
  // One level is one choice: more life or more attack.
  const GAIN = { hp: 4, atk: 1 }, PRICE = { hp: [20, 12], atk: [30, 30] };
  // From level 5 a creature evolves: a stronger own ability, or a stronger body. Epic ones get both. Not passed on.
  const EVO = 5, BULK = .25;
  const canEvolve = c => !c.evo && c.lvl >= EVO;
  function evolve(c, way) { if (!canEvolve(c)) return false; c.evo = c.rare >= 3 ? 'both' : way; fit(c); return true; }
  // What the rarities bring: 1 recovers faster on the map, 2 heals after breaking through, 3 both evolutions, 4 costs 1 energy less, 5 second ability grows too, 6 rises once per battle, 7 blesses the whole team
  const mighty = (c, t) => c.evo && c.evo !== 'body' && (c.traits[0] === t || (c.rare >= 5 && c.traits[1] === t));
  // Rarity at birth, 0 to 4.
  function setRare(c, n) { c.born = n; if (c.wild !== undefined) c.wild = Math.max(0, stepsAt(c.lvl) - n); return setTier(c, Math.max(c.rare, n)); }
  const ODDS = [[68, 27, 5, 0, 0], [53, 32, 13, 2, 0], [39, 35, 20, 5.6, .4], [29, 34, 26, 9.5, 1.5]], LUCK = [.25, .15, .08, .03, 0];
  /* Rarities come one after the other: uncommon in the first region, rare from the second, epic from the fourth, legendary from the eighth.
     Each is a surprise at first and reaches its full share a few regions later. Mythic and above only ever come from raising. */
  const DAWN = [0, 1, 2, 4, 8], NOON = [1, 3, 6, 9, 13], FAINT = [1, .55, .3, .3, .35], peak = region => DAWN.filter(n => region >= n).length - 1;
  const ramp = (n, region) => region < DAWN[n] ? 0 : FAINT[n] + (1 - FAINT[n]) * Math.min(1, (region - DAWN[n]) / (NOON[n] - DAWN[n]));
  // The further away, the rarer: from the fourth region on common ones give way step by step.
  const oddsAt = (tier, region = 1) => { const o = ODDS[tier], m = o[0] * .6 * Math.min(1, Math.max(0, region - 3) / 14), q = [0, o[1] + m * .2, o[2] + m * .42, o[3] + m * .31, o[4] + m * .07].map((v, n) => v * ramp(n, region)); q[0] = 100 - q[1] - q[2] - q[3] - q[4]; return q; };
  function rollRare(tier, r, region) { let x = r() * 100; const o = oddsAt(tier, region); for (let n = 0; n < 5; n++) if ((x -= o[n]) < 0) return n; return 0; }
  // Hay buys levels. Each value gets dearer the more often it was fed, so mixing pays.
  const feedCost = (c, k, n = 1) => n * PRICE[k][0] + PRICE[k][1] * (n * c.up[k] + n * (n - 1) / 2);
  const canFeed = (s, c, k, n = 1) => n > 0 && c.lvl + n <= cap(c.star) && s.hay >= feedCost(c, k, n);
  function feedMax(s, c, k, most = 99) { let n = 0; while (n < most && canFeed(s, c, k, n + 1)) n++; return n; }
  function feed(s, c, k, n = 1) { if (!canFeed(s, c, k, n)) return false; const p = feedCost(c, k, n); s.hay -= p; c.paid.hay += p; c.lvl += n; c.up[k] += n; fit(c); tally(s, 'feed', n); return true; }
  // Stardust buys the next star once the highest level is reached.
  const DUST = n => 10 + 12 * n + 7 * n * n, needStar = c => c.star >= MAXSTAR ? null : { lvl: cap(c.star), dust: DUST(c.star) };
  const canStar = (s, c) => { const n = needStar(c); return !!n && c.lvl >= n.lvl && s.dust >= n.dust; };
  function addStar(s, c) { if (!canStar(s, c)) return false; const n = needStar(c); s.dust -= n.dust; c.paid.dust += n.dust; setStar(c, c.star + 1); return true; }
  // Others of the same species raise the rarity.
  const needRise = c => RISE[c.rare] || null, canRise = c => { const n = needRise(c); return !!n && c.lvl >= n.lvl && c.kin >= n.kin; };
  function rise(s, c) { if (!canRise(c)) return false; c.kin -= needRise(c).kin; setTier(c, c.rare + 1); return { note: note(s, c) }; }
  const kinOf = (s, c) => s.roster.filter(k => k !== c && k.sp === c.sp), worth = c => c.rare + 1;
  const freeValue = c => ({ hay: 6 * (c.born + 1) + 2 + Math.floor(c.paid.hay / 2), dust: 2 + Math.round(1.6 * c.born) + Math.floor(c.paid.dust / 2) });
  function release(s, c) { const v = freeValue(c); s.roster.splice(s.roster.indexOf(c), 1); if (s.decks) sync(s); s.hay += v.hay; s.dust += v.dust; return v; }
  function offer(s, c, k) { if (k === c || k.sp !== c.sp || !s.roster.includes(k)) return false; c.kin += worth(k) + k.kin; release(s, k); return true; }
  /* The book: every body with every ability is one entry, 19 pages of 19. An entry keeps the best rarity seen.
     Well filled pages make their species stronger, a well filled book makes life in the hatchery and on the map easier. */
  const PAGE = [3, 5, 8, 12], BOND = .05, PRIZES = [12, 24, 40, 64, 100, 144], ALL = .1, ENTRIES = KINDS.length ** 2;
  const slotOf = c => c.traits[1] || '-', slots = sp => ['-', ...TRAITS.filter(t => t !== SPECIES[sp].trait)];
  const paged = (s, sp) => Object.keys(s.book[sp] || {}).length, found = s => Object.keys(s.book).reduce((n, sp) => n + paged(s, sp), 0), prize = (s, n) => found(s) >= PRIZES[n];
  const bonus = (s, sp) => PAGE.filter(n => paged(s, sp) >= n).length, bondOf = (s, sp) => bonus(s, sp) * BOND + (prize(s, 3) ? ALL : 0) + (prize(s, 5) ? ALL : 0);
  const eggSlots = s => MAXEGGS + (prize(s, 0) ? 1 : 0), hatchTime = s => prize(s, 1) ? 2 : 3, stepsOf = (s, c = chief(s)) => STEPS + (prize(s, 2) ? 1 : 0) + rank(c, 'way');
  const isNew = (s, c) => !s.book[c.sp] || s.book[c.sp][slotOf(c)] === undefined;
  const bind = s => { s.roster.forEach(c => { const b = bondOf(s, c.sp); if ((c.bond || 0) !== b) { c.bond = b; fit(c); } }); };
  // The first creature in which a pair wakes up: known is 1 when only seen in battle, 2 when owned.
  const FIND = 15;
  function wake(s, c, paid) { const k = awake(c) && comboOf(c); if (!k || s.combos[k] === 2) return null; s.combos[k] = 2; if (paid) s.dust += FIND; return k; }
  function note(s, c, paid = true) {
    s.combos ||= {}; const woke = wake(s, c, paid);
    const p = s.book[c.sp] ||= {}, k = slotOf(c), was = p[k], fur = !(c.look.p in s.furs); if (fur) s.furs[c.look.p] = 1; const extra = fur && paid ? 10 : 0; s.dust += extra;
    if (was !== undefined && was.r >= c.rare) { bind(s); return fur || woke ? { id: c.id, sp: c.sp, only: true, fur: fur ? c.look.p : null, extra, dust: 0, page: 0, prize: -1, combo: woke } : null; }
    const b = bonus(s, c.sp), z = PRIZES.filter(n => found(s) >= n).length; p[k] = { r: c.rare, hue: c.hue.map(Math.round), look: { ...c.look, m: c.look.m.slice() } }; const dust = paid ? (was === undefined ? 5 : 0) + Math.round(2.4 * c.rare) : 0; s.dust += dust; bind(s);
    const won = PRIZES.filter(n => found(s) >= n).length; return { id: c.id, sp: c.sp, rare: c.rare, fresh: was === undefined, combo: woke, fur: fur ? c.look.p : null, extra, dust, page: bonus(s, c.sp) > b ? bonus(s, c.sp) : 0, prize: won > z ? won - 1 : -1 };
  }
  // Which two could breed a missing entry right now? The first gives the body.
  function matchFor(s, sp, k) {
    const ok = c => !c.ko && !c.cool, own = SPECIES[sp].trait, A = s.roster.filter(c => c.sp === sp && ok(c)).sort((a, b) => b.born - a.born);
    for (const a of A) { const b = s.roster.filter(c => c !== a && ok(c) && (k === '-' ? c.traits.every(t => t === own) : c.traits.includes(k))).sort((p, q) => p.traits.filter(t => t !== own).length - q.traits.filter(t => t !== own).length || q.born - p.born)[0]; if (b) return [a, b]; } return null;
  }
  const homeOf = sp => BIOMES.find(b => NATIVE[b].includes(sp)), rooted = sp => !POOLS.some(p => p.includes(sp));      // rooted: lives nowhere else

  // A wild creature that joins keeps half of its stars, and the level these allow. An alpha loses one star, a beast none.
  function tame(c) {
    const k = c.hp / c.max, was = Math.max(1, c.lvl - 1), a = c.up.atk / was; const full = starFor(c.lvl), top = c.alpha, den = c.den; delete c.wild; delete c.alpha; delete c.den; c.star = den ? full : Math.max(Math.floor(full / 2), top ? full - 1 : 0); c.lvl = Math.min(c.lvl, cap(c.star)); c.up.atk = Math.round((c.lvl - 1) * a); c.up.hp = c.lvl - 1 - c.up.atk;
    if (c.evo === 'both' && c.rare < 3) c.evo = null; fit(c); c.hp = Math.max(1, Math.round(c.max * k)); return c;
  }
  // What a pairing can give, before any luck. a gives the body, b passes on an ability.
  function forecast(a, b, top = 4) {
    const pool = b.traits.filter(t => t !== a.traits[0]);
    const mix = (k) => a.gene[k] * .65 + b.gene[k] * .35;
    const second = pool.length > 0;
    const base = Math.max(1, Math.round(a.base * .65 + b.base * .35)), low = Math.min(a.born, b.born);
    const cost = Math.max(1, Math.min(6, base + (second ? Math.max(...pool.map(t => GIFT[t] || 1)) : 0)) - (low >= 3 ? 1 : 0));
    const grown = a.up.hp + a.up.atk + b.up.hp + b.up.atk, star = Math.floor((a.star + b.star) / 4), lvl = Math.min(cap(star), Math.floor((a.lvl + b.lvl) / 2)), up = Math.round((lvl - 1) * (grown ? (a.up.atk + b.up.atk) / grown : .5));
    return {
      sp: a.sp, first: a.traits[0], pool, base, cost, lvl, star, up: { hp: lvl - 1 - up, atk: up }, rare: low, luck: low < top ? LUCK[low] : 0, wait: low >= top && LUCK[low] ? DAWN[low + 1] : 0,
      hp: [Math.round(mix('hp')) + (second ? 0 : 2), Math.round(mix('hp')) + (second ? 2 : 4)],
      atk: Math.round(mix('atk')) + (second ? 0 : 1),
      spd: pool.includes('fly') ? Math.max(2, Math.round(mix('spd'))) : Math.max(1, Math.round(mix('spd'))),
    };
  }
  function offspring(a, b, r = Math.random, rare = null, top = 4, lift = 1) {
    const f = forecast(a, b, top), c = make(a.sp, r), t = f.pool.length ? pick(f.pool, r) : null;
    c.traits = t ? [f.first, t] : [f.first]; c.base = f.base; c.gen = Math.max(a.gen, b.gen) + 1; blend(c, a, b, r);
    c.gene = { hp: ri(f.hp[0], f.hp[1], r), atk: f.atk, spd: t === 'fly' ? Math.max(2, f.spd) : f.spd }; c.spd = Math.min(FAST, c.gene.spd);
    c.lvl = f.lvl; c.star = f.star; c.up = { ...f.up };      // young start with half of their parents' stars, their level and their leaning
    let n = f.rare; if (r() < f.luck * lift) n++; setRare(c, rare ?? n); c.hp = c.max;
    return c;
  }
  function squadFor(budget, pool, lvl, r, wild = false, most = SQUAD) {
    const out = []; let left = budget, guard = 40;
    while (left > 0 && out.length < most && guard--) {
      const fit = pool.filter(p => SPECIES[p].cost <= left);
      if (!fit.length) break;
      const sp = pick(fit, r); out.push(make(sp, r, lvl, wild)); left -= SPECIES[sp].cost;
    }
    if (!out.length) out.push(make('whistlet', r, lvl, wild));
    return out;
  }

  /* ---------- captains ----------
     From the third region on a captain leads the team, from the twelfth on there are two. Each has a gift of his own, gathers experience in battles
     and chooses one of three improvements whenever he rises. `s.pos`, `s.steps` and `s.deck` always belong to the one who is in charge right now;
     the other one keeps his in his own entry. */
  const CAPTAINS = ['ladina', 'gion', 'mena', 'curdin'], UPS = { way: 3, troop: 2, might: 3, life: 3, gather: 3, start: 2, net: 2, medic: 2, scout: 2 }, TOPS = Object.values(UPS).reduce((a, b) => a + b, 0), FLAG = .08;
  const chief = s => (s.caps && s.caps[s.cap || 0]) || null, mate = s => s.caps && s.caps.length > 1 ? s.caps[1 - (s.cap || 0)] : null, rank = (c, k) => c ? c.ups[k] || 0 : 0, gifted = (c, k) => !!c && c.k === k, needXp = c => 14 + 7 * c.lvl;
  function stow(s) { const c = chief(s); if (c) { c.pos = s.pos; c.steps = s.steps; c.deck = s.deck; } }
  function turnTo(s, n) { if (!s.caps || !s.caps[n] || n === (s.cap || 0)) return false; stow(s); s.cap = n; const c = s.caps[n]; s.pos = c.pos; s.steps = c.steps; s.deck = c.deck; sync(s); return true; }
  // Whoever joins later in the game has already learned something: nobody starts from nothing in region twenty.
  function hire(s, k) {
    const first = chief(s); if (!CAPTAINS.includes(k) || (s.caps || []).some(c => c.k === k) || (s.caps || []).length > 1) return null; const l = Math.min(6, first ? Math.floor(first.lvl / 2) : Math.floor(Math.max(0, top(s) - 3) * .6));
    const c = { k, xp: 0, lvl: l, pts: l, ups: {}, offer: null, pos: s.pos, steps: s.steps, deck: s.deck }; if (!first) { s.caps = [c]; s.cap = 0; sync(s); return c; }
    // The second one waits in the castle. He gets the team that shares least with the first, filled up with whoever is free.
    stow(s); const own = new Set(s.decks[s.deck]), free = n => s.decks[n].filter(id => !own.has(id)).length; c.deck = s.decks.map((_, n) => n).filter(n => n !== s.deck).sort((a, b) => free(b) - free(a) || a - b)[0]; c.pos = HOME; s.caps.push(c); c.steps = stepsOf(s, c);
    const d = s.decks[c.deck] = s.decks[c.deck].filter(id => !own.has(id)); s.roster.slice().sort((a, b) => power(b) - power(a)).forEach(q => { if (d.length < SQUAD && !own.has(q.id) && !d.includes(q.id)) d.push(q.id); }); sync(s); return c;
  }
  function learn(s, c, n) { let up = 0; c.xp += n; while (c.lvl < TOPS && c.xp >= needXp(c)) { c.xp -= needXp(c); c.lvl++; c.pts++; up++; } return up; }
  // Three improvements to choose from. They stay the same until one is taken.
  function picks(s, c, r = Math.random) { if (!c || !c.pts) return null; if (!c.offer) c.offer = mixed(Object.keys(UPS).filter(k => rank(c, k) < UPS[k] && (k !== 'scout' || top(s) > 5) && (k !== 'troop' || c.lvl > 1)), r).slice(0, 3); return c.offer.length ? c.offer : null; }
  function improve(s, c, k) {
    if (!c || !c.pts || !c.offer || !c.offer.includes(k)) return false; c.ups[k] = rank(c, k) + 1; c.pts--; c.offer = null;
    if (k === 'way') { if (c === chief(s)) s.steps++; else c.steps++; } if (k === 'net') s.snares += 2; if (k === 'scout') reveal(s, c === chief(s) ? s.pos : c.pos, VIEW + rank(c, 'scout')); sync(s); return true;
  }
  // Whom a creature travels with, and what his banner gives it
  const leads = (s, c) => s.decks[s.deck].includes(c.id) ? chief(s) : mate(s) && s.decks[mate(s).deck].includes(c.id) ? mate(s) : null, withMate = (s, c) => !!mate(s) && leads(s, c) === mate(s);
  function banners(s) { s.roster.forEach(c => { const q = leads(s, c), f = [rank(q, 'might') * FLAG, rank(q, 'life') * FLAG], w = c.flag || [0, 0]; if (f[0] !== w[0] || f[1] !== w[1]) { if (f[0] || f[1]) c.flag = f; else delete c.flag; fit(c); } }); }
  const teamMax = (s, n = s.deck) => { const m = mate(s), a = SQUAD + rank(chief(s), 'troop'); return n === s.deck || !m ? a : m.deck === n ? SQUAD + rank(m, 'troop') : Math.max(a, SQUAD + rank(m, 'troop')); };
  const posts = s => s.caps ? s.caps.map((c, n) => n === (s.cap || 0) ? s.pos : c.pos) : [s.pos], alive = (s, n) => (s.caps ? s.decks[n === (s.cap || 0) ? s.deck : s.caps[n].deck] : s.decks[s.deck]).some(id => { const c = s.roster.find(q => q.id === id); return c && !c.ko; });

  /* ---------- battle ---------- */
  function newBattle(o) {
    return {
      kind: o.kind, wild: o.kind === 'nest' || o.kind === 'beast', round: 0, units: [], bench: [o.mine.slice(), o.foes.slice()],
      through: 0, fell: 0, woke: {}, lp: [o.lp[0], o.lp[1]], maxLp: [o.lp[0], o.lp[1]], en: [0, 0], fought: new Set(), caught: [], ko: [], over: null,
      cap: o.cap || 8, night: o.night || 2, plus: o.plus || 0, net: o.net || [.5, 2], uid: 1, biome: o.biome || 'alp', dusk: o.biome === 'night' ? 4 : DUSK, boss: o.boss || null, power: o.power || 3, mark: null, seen: -1,
    };
  }
  const dir = s => s ? -1 : 1;
  const zone = s => s ? [CELLS - 1, CELLS - 2] : [0, 1];
  const isAir = u => has(u.c, 'fly');
  const at = (b, lane, x, air) => b.units.find(u => u.lane === lane && u.x === x && isAir(u) === air);
  const energyFor = (b, s) => Math.min(3 + b.round + (s ? 0 : b.plus || 0), s ? b.cap : 8);

  /* The land has one rule of its own, for both sides:
     ice    everyone slides one field further      moor   whoever walks sinks in and gets one field far
     storm  the same for whoever flies             night  the dusk that costs life points comes two rounds sooner
     scree  every round a rock rolls down one lane, announced beforehand, flyers are safe */
  const pace = (b, c) => { const air = has(c, 'fly'); return b.biome === 'ice' ? Math.min(3, c.spd + 1) : b.biome === 'moor' && !air ? 1 : b.biome === 'storm' && air ? 1 : c.spd; };
  // The lane that will be struck this round. Never the same one twice in a row. Rocks hit both sides, a giant hits only the player.
  function threaten(b, r) {
    if (!b.boss && b.biome !== 'scree') return null; const l = pick([0, 1, 2, 3].filter(n => n !== b.seen), r); b.seen = l; return { lane: l, kind: b.boss ? b.boss.kind : 'rock', side: b.boss ? 0 : null };
  }
  const struck = (b, side, c, lane) => !!b.mark && b.mark.lane === lane && (b.mark.side === null ? !has(c, 'fly') : b.mark.side === side);
  function startRound(b, r = Math.random, ai = [false, true]) {
    if (faint(b)) b.tired = 1; b.round++; b.en = [energyFor(b, 0), energyFor(b, 1)]; b.mark = threaten(b, r);
    const placed = [];
    [1, 0].forEach(s => { if (ai[s]) placed.push(...think(b, s, r)); });
    return placed;
  }
  function canPlace(b, s, c, lane, x) {
    return zone(s).includes(x) && c.cost <= b.en[s] && b.bench[s].includes(c) && !at(b, lane, x, has(c, 'fly'));
  }
  function place(b, s, c, lane, x) {
    if (!canPlace(b, s, c, lane, x)) return null;
    b.en[s] -= c.cost; b.bench[s].splice(b.bench[s].indexOf(c), 1); b.fought.add(c.id);
    const u = { u: b.uid++, c, side: s, lane, x, first: true, dug: 0, hops: 0, sick: 0, leech: false, under: null, spun: false, dodged: false, ice: false, iceNext: false, fresh: true };
    b.units.push(u); return u;
  }
  function takeBack(b, u) {          // undo a placement made this round
    if (!u.fresh || u.side !== 0) return false;
    b.units.splice(b.units.indexOf(u), 1); b.bench[0].push(u.c); b.en[0] += u.c.cost; return true;
  }
  const ropes = b => b.net || [.5, 2], canSnare = (b, u, snares) => b.wild && u.side === 1 && !u.c.kid && snares > 0 && b.en[0] >= ropes(b)[1] && u.c.hp <= u.c.max * ropes(b)[0] * (u.c.alpha ? ALPHA.net : 1) + 1e-9;
  /* The beast of a hunting ground stands behind the lanes like a giant. It can be caught as soon as little of its life is left, and that takes several nets at once.
     The first time it gets that weak it cannot be beaten in the same round, so there is always one chance to throw. */
  const beastAt = b => Math.floor(b.maxLp[1] * ropes(b)[0] * HUNT.weak + 1e-9), faint = b => b.kind === 'beast' && b.lp[1] > 0 && b.lp[1] <= beastAt(b), bindPrice = b => ({ en: ropes(b)[1] * 2, nets: HUNT.nets });
  const canBind = (b, snares) => { const p = bindPrice(b); return faint(b) && b.en[0] >= p.en && snares >= p.nets; };
  function rope(b) { b.en[0] -= bindPrice(b).en; b.caught.push(b.boss.c); b.over = 'win'; return b.boss.c; }
  const drop = (b, t, n) => { const v = b.lp[t] - n; b.lp[t] = Math.max(t && b.kind === 'beast' && !b.tired ? Math.min(b.lp[1], Math.ceil(beastAt(b) / 2)) : 0, v); };
  function snare(b, u) {
    b.en[0] -= ropes(b)[1]; b.units.splice(b.units.indexOf(u), 1); b.caught.push(u.c); check(b);
  }

  // How much of its damage a biter gets back. Under the call of the night the others drink as well.
  const thirst = (b, u, call) => { if (has(u.c, 'drain')) return mighty(u.c, 'drain') ? 1 : .5; const v = b.units.find(q => awake(q.c, 'nightcall') && hears(q, u)); if (v && call) call(v, 'nightcall'); return v ? .35 : 0; };
  // A leaper stops whoever wants to fly over it and kicks at once.
  const KICK = .6, stops = (u, v) => !v.ice && !v.held && has(v.c, 'leap') && v.side !== u.side;
  /* Roots reach three fields far, but do little damage there. Whoever is held stays where he is for a round: no walking, no digging, no dodging. He still strikes what stands before him.
     A nose finds everybody who digs on its lane, pulls him out and bites at once. It also smells who is wounded. */
  const VINE = 3, digger = (b, u) => b.units.find(v => v.side !== u.side && !v.ice && has(v.c, 'scent') && (v.lane === u.lane || (awake(v.c, 'alarm') && Math.abs(v.lane - u.lane) === 1)));
  const nosy = (b, u, call) => { if (has(u.c, 'scent')) return mighty(u.c, 'scent') ? 1.5 : 1.3; const v = b.units.find(q => awake(q.c, 'alarm') && hears(q, u)); if (v && call) call(v, 'alarm'); return v ? 1.3 : 1; };
  const neck = c => mighty(c, 'reach') ? 3 : 2;      // how many fields a long neck gets over
  function target(b, u) {
    const d = dir(u.side), foe = (x, air) => { const t = at(b, u.lane, x, air); return t && t.side !== u.side ? t : null; }, low = t => t && t.held ? t : null;
    if (awake(u.c, 'sniper')) return b.units.filter(v => v.side !== u.side && v.lane === u.lane && (v.x - u.x) * d >= 0).sort((p, q) => p.c.hp - q.c.hp || Math.abs(p.x - u.x) - Math.abs(q.x - u.x))[0] || null;
    if (has(u.c, 'spit')) {
      for (let i = 0; i <= (awake(u.c, 'volley') ? CELLS : mighty(u.c, 'spit') ? RANGE + 2 : RANGE); i++) { const t = foe(u.x + d * i, false) || foe(u.x + d * i, true); if (t) return t; }
      return null;
    }
    if (has(u.c, 'root')) { for (let i = 0; i <= (awake(u.c, 'tentacle') ? CELLS : VINE); i++) { const t = foe(u.x + d * i, false) || ((mighty(u.c, 'root') || awake(u.c, 'tentacle') || isAir(u)) && foe(u.x + d * i, true)); if (t) return t; } return null; }
    if (has(u.c, 'reach')) { for (let i = 0; i <= neck(u.c); i++) { const t = foe(u.x + d * i, false) || foe(u.x + d * i, true); if (t) return t; } return null; }
    if (isAir(u)) return foe(u.x, false) || foe(u.x + d, true) || foe(u.x + d, false);
    return foe(u.x + d, false) || (has(u.c, 'leap') ? foe(u.x + d, true) || foe(u.x, true) : low(foe(u.x + d, true)) || low(foe(u.x, true)));      // a flyer held by roots hangs low enough for everybody
  }
  // Whoever rings the bell spurs on its own side, on its lane and the two beside it. Several bells do not add up.
  const hears = (v, u) => v !== u && v.side === u.side && !v.ice && (Math.abs(v.lane - u.lane) <= 1 || awake(v.c, 'skybells')) && has(v.c, 'rally');
  // A divine creature on the field blesses its whole side.
  const BLESS = .2;
  function spur(b, u) { let k = 0; for (const v of b.units) if (hears(v, u)) k = Math.max(k, mighty(v.c, 'rally') ? .5 : .3); if (b.units.some(v => v.side === u.side && v.c.rare >= 7)) k += BLESS; return k ? Math.max(1, Math.round(u.c.atk * k)) : 0; }
  const ram = c => mighty(c, 'charge') ? c.atk : Math.ceil(c.atk * .6);
  const strength = (b, u) => u.c.atk + spur(b, u) + (u.first && has(u.c, 'charge') ? ram(u.c) * (u.swing ? 2 : 1) : 0);
  // A small one beside its mother: weaker, quick, only there for this battle. It is nobody's creature and cannot be caught.
  const KID = { hp: .4, atk: .6 };
  function young(u) {
    const c = u.c, k = { id: nextId++, sp: c.sp, kid: true, traits: awake(c, 'swarm') ? ['venom'] : [], cost: 0, base: 0, spd: 2, atk: Math.max(1, Math.round(c.atk * KID.atk)), max: Math.max(1, Math.round(c.max * KID.hp * (awake(c, 'nanny') ? 2 : 1))), hp: 0, lvl: c.lvl, rare: 0, born: 0, star: 0, evo: null, gen: 0, ko: false, hue: c.hue.slice(), look: { ...c.look, m: c.look.m.slice(), z: .6 } };
    k.hp = k.max; if (k.traits[0]) k.sting = bite(c); return k;      // its poison is as strong as its mother's
  }
  const child = (b, u, lane, x) => { const v = { u: b.uid++, c: young(u), side: u.side, lane, x, first: true, dug: 0, hops: 0, sick: 0, leech: false, under: null, spun: false, dodged: false, ice: false, iceNext: false, fresh: false, bred: true }; b.units.push(v); return v; };
  function spawn(b, call) {
    const born = [];
    for (const u of b.units.slice()) {
      if (!has(u.c, 'brood') || u.ice || (u.bred && !awake(u.c, 'nursery'))) continue; let n = !u.bred && mighty(u.c, 'brood') ? 2 : 1; const again = u.bred; u.bred = true;
      const lanes = [u.lane - 1, u.lane + 1].filter(l => l >= 0 && l < LANES && !at(b, l, u.x, false)).map(l => [l, b.units.filter(v => v.lane === l && v.side !== u.side).length, b.units.filter(v => v.lane === l && v.side === u.side).length]).sort((p, q) => p[1] - q[1] || p[2] - q[2]);
      for (const [l] of lanes) if (n-- > 0) { const v = child(b, u, l, u.x); born.push({ u: v.u, from: u.u, lane: l, was: u.lane, x: u.x, unit: v }); if (again) call(u, 'nursery'); for (const k of ['swarm', 'nanny']) if (awake(u.c, k)) call(u, k); }
    } return born;
  }
  const bite = c => c.sting || Math.max(1, Math.round(c.atk * (mighty(c, 'venom') ? .7 : .4) * (awake(c, 'leech') ? 1.5 : awake(c, 'cloud') ? 1.3 : 1)));      // what the poison takes each round
  const shellOf = (u, n) => has(u.c, 'shell') && !u.sour ? mighty(u.c, 'shell') ? Math.max(2, Math.round(n * .45)) : Math.max(1, Math.round(n * .3)) : 0;
  /* What a creature is spared of a blow: its own shell, and behind a wall of shields a part of the rest. Acid eats the shell and makes the skin thin, then it is even more. */
  const WALLED = .2, SOUR = .5, phalanx = (b, u) => b.units.find(v => awake(v.c, 'phalanx') && hears(v, u));
  const armour = (b, u, n, call) => { const a = shellOf(u, n), v = phalanx(b, u), w = v ? Math.round((n - a) * WALLED) : 0; if (w && call) call(v, 'phalanx'); return a + w - (u.sour ? Math.round(n * SOUR) : 0); };

  // Whoever has no life left goes, ancient ones rise once.
  function clear(b) {
    const risen = b.units.filter(u => u.c.hp <= 0 && u.c.rare >= 6 && !u.risen); risen.forEach(u => { u.risen = true; u.c.hp = Math.ceil(u.c.max / 2); });
    const dead = b.units.filter(u => u.c.hp <= 0); dead.forEach(u => { u.c.hp = 0; u.c.ko = true; if (u.seed && (u.held || u.heldNext)) (b.sprouts ||= []).push(u); if (u.c.kid) return; if (awake(u.c, 'pouch')) (b.joeys ||= []).push(u); b.ko.push(u.c.id); if (!u.side) b.fell++; }); b.units = b.units.filter(u => u.c.hp > 0);
    return { dead: dead.map(u => u.u), risen: risen.map(u => u.u) };
  }
  // Thrown back towards its own side, as far as the way is free.
  // An avalanche: whoever stands behind goes along and is hurt.
  function sweepAlong(b, v, n, dmg) {
    const d = -dir(v.side), from = new Map(), hurt = new Set(); while (n--) {
      const row = [v]; for (let w; (w = at(b, v.lane, row[row.length - 1].x + d, isAir(v)));) row.push(w); const end = row[row.length - 1].x + d; row.slice(1).forEach(w => hurt.add(w)); if (end < 0 || end >= CELLS) break;
      row.reverse().forEach(w => { if (!from.has(w)) from.set(w, w.x); w.x += d; });
    }
    return { pushed: [...from].map(([w, x]) => ({ u: w.u, from: x, to: w.x })), hits: [...hurt].map(w => { const k = Math.max(1, dmg - armour(b, w, dmg)); w.c.hp -= k; return { to: w.u, dmg: k, hp: Math.max(0, w.c.hp) }; }) };
  }
  function shove(b, u, n) { const d = -dir(u.side), from = u.x; while (n-- && u.x + d >= 0 && u.x + d < CELLS && !at(b, u.lane, u.x + d, isAir(u))) u.x += d; return u.x === from ? null : { u: u.u, from, to: u.x }; }
  // Who is blocked hops to the lane beside, where fewer enemies wait.
  function sidestep(b, u, x) {
    if (!has(u.c, 'zigzag') || u.hops >= (awake(u.c, 'maze') ? 99 : (mighty(u.c, 'zigzag') ? 2 : 1) + (awake(u.c, 'whirl') || awake(u.c, 'shadow') ? 1 : 0))) return -1;
    return [u.lane - 1, u.lane + 1].filter(l => l >= 0 && l < LANES && !at(b, l, x, isAir(u))).map(l => [l, b.units.filter(v => v.lane === l && v.side !== u.side && isAir(v) === isAir(u) && (v.x - x) * dir(u.side) > 0).length]).sort((p, q) => p[1] - q[1]).map(q => q[0])[0] ?? -1;
  }
  function strikeLane(b) {
    const { lane, kind } = b.mark, on = b.units.filter(u => u.lane === lane && struck(b, u.side, u.c, lane)), st = { t: 'quake', lane, kind, hits: [], iced: [], pushed: [] };
    if (kind === 'frost') on.forEach(u => { u.iceNext = true; st.iced.push(u.u); });
    else if (kind === 'gust') on.sort((p, q) => p.x - q.x).forEach(u => { const x = Math.max(0, u.x - 2); let to = u.x; while (to > x && !at(b, lane, to - 1, isAir(u))) to--; if (to !== u.x) { st.pushed.push({ u: u.u, from: u.x, to }); u.x = to; } });
    else on.forEach(u => { const n = Math.max(1, b.power - armour(b, u, b.power)); u.c.hp -= n; st.hits.push({ to: u.u, dmg: n, hp: Math.max(0, u.c.hp) }); });
    return Object.assign(st, clear(b));
  }

  // What is bitten off comes back to the biter. The bigger the bite, the better.
  function sip(b, u, dealt, heals, call) { const k = u.c.hp < u.c.max ? thirst(b, u, call) : 0; if (!k) return; const n = Math.min(Math.ceil(dealt * k), u.c.max - u.c.hp); u.c.hp += n; heals.push({ from: u.u, to: u.u, n, hp: u.c.hp }); }
  // What happens on the way: kicks from below, bites from above, and diggers are pulled out.
  function inflight(b, steps, kicks, nips, digs, call, told) {
    const hits = [], heals = [], far = new Map(), bitten = new Map();
    const hit = (u, v, n, jump) => { n = Math.max(1, Math.round(n)); n = Math.max(1, n - armour(b, v, n, call)); if (mighty(v.c, 'fly') && !v.dodged) { v.dodged = true; n = 0; } v.c.hp -= n; hits.push({ from: u.u, to: v.u, v, dmg: n, jump }); return n; };
    for (const [v, u] of kicks) if (hit(u, v, strength(b, u) * (mighty(u.c, 'leap') ? 1 : KICK), true)) { const n = awake(u.c, 'skykick') ? CELLS : mighty(u.c, 'leap') ? 1 : 0; if (n) far.set(v, [n, u]); if (awake(u.c, 'quill')) for (const w of b.units) if (w.side !== u.side && w !== v && Math.abs(w.lane - u.lane) <= 1 && Math.abs(w.x - u.x) <= 1) { hit(u, w, strength(b, u) * (mighty(u.c, 'leap') ? 1 : KICK), true); call(u, 'quill'); } }
    for (const [v, u] of digs) { const top = awake(u.c, 'chase') && !u.first ? ram(u.c) : 0; hit(u, v, (strength(b, u) + top) * (mighty(u.c, 'scent') ? 1.5 : 1), false); if (mighty(u.c, 'scent')) v.dug = 99; if (top) call(u, 'chase'); if (v.lane !== u.lane) call(u, 'alarm'); }
    for (const [u, w, k] of nips) { bitten.set(u, (bitten.get(u) || 0) + hit(u, w, k ? u.c.atk : u.c.atk / 2, false)); call(u, k || 'nightfly'); }
    steps.push(told({ t: 'hit', hits: hits.map(({ v, ...h }) => ({ ...h, hp: Math.max(0, v.c.hp) })), cold: [], ...clear(b) }));
    const pushed = [...far].filter(([v]) => b.units.includes(v)).map(([v, [n, u]]) => { const q = shove(b, v, n); if (q && n === CELLS) call(u, 'skykick'); return q; }).filter(Boolean); if (pushed.length) steps.push(told({ t: 'push', pushed, hits: [], dead: [], risen: [] }));
    for (const [u, n] of bitten) if (b.units.includes(u)) sip(b, u, n, heals, call); if (heals.length) steps.push(told({ t: 'heal', heals }));
  }

  // Everyone marches, then everyone strikes at once. Returns the steps to show.
  function march(b) {
    const steps = [], foeOf = (u, v) => v.side !== u.side, called = new Set(), kicks = new Map(), nips = [], digs = new Map(); let calls = [];
    const call = (u, k) => { b.woke[k] = 1; if (!called.has(u.u + k)) { called.add(u.u + k); calls.push({ u: u.u, k }); } }, told = st => { if (calls.length) { st.calls = calls; calls = []; } return st; };
    b.units.forEach(u => { u.fresh = false; }); const born = spawn(b, call); if (born.length) steps.push(told({ t: 'spawn', born }));
    const push = new Set(); for (const v of b.units) if (awake(v.c, 'stampede')) for (const u of b.units) if (hears(v, u) && !u.ice && pace(b, u.c) < 3) { push.add(u); call(v, 'stampede'); }
    for (let tick = 1; tick <= 3; tick++) {
      const moves = [], breaks = [], drops = [];
      const order = b.units.filter(u => pace(b, u.c) + (push.has(u) ? 1 : 0) >= tick && !u.ice && !u.held)
        .sort((p, q) => (q.side ? CELLS - 1 - q.x : q.x) - (p.side ? CELLS - 1 - p.x : p.x) || p.side - q.side);
      for (const u of order) {
        const d = dir(u.side), nx = u.x + d, air = isAir(u);
        if ((has(u.c, 'spit') || has(u.c, 'root')) && !air && target(b, u)) continue;
        const out = nx < 0 || nx >= CELLS, guard = !out && air && at(b, u.lane, nx, false), stop = guard && foeOf(u, guard) && (awake(guard.c, 'watch') || stops(u, guard)) ? guard : null, over = !out && !air && has(u.c, 'leap') && at(b, u.lane, nx, true), above = over && foeOf(u, over) ? over : null, block = !out && (at(b, u.lane, nx, air) || stop || above); if (stop && block === stop && !stops(u, stop)) call(stop, 'watch');
        let to = nx, dug = false, lane, fumes = null, frost = null; const was = u.lane;
        if (block) {
          if (block.side === u.side) continue; const bx = nx + d;
          if (!air && block !== above && has(u.c, 'burrow') && u.dug < (awake(u.c, 'maze') ? 99 : mighty(u.c, 'burrow') ? 2 : 1) && (bx < 0 || bx >= CELLS || !at(b, u.lane, bx, false))) { const nose = digger(b, u); if (nose) { digs.set(u, nose); continue; } to = bx; dug = true; u.dug++; if (awake(u.c, 'eruption') && bx >= 0 && bx < CELLS) { u.under = block; u.first = true; } if (awake(u.c, 'fumes')) { block.sick = Math.max(block.sick, bite(u.c) * 3); fumes = block; call(u, 'fumes'); } if (awake(u.c, 'litter') && bx >= 0 && bx < CELLS) drops.push([u, 'litter']); if (u.dug + u.hops > 1 && awake(u.c, 'maze')) call(u, 'maze'); }
          else { lane = sidestep(b, u, nx); if (lane < 0) { if (air && stops(u, block)) kicks.set(u, block); continue; } u.lane = lane; u.hops++; if (awake(u.c, 'whirl')) u.spun = true; if (awake(u.c, 'slalom')) { u.first = u.swing = true; call(u, 'slalom'); } if (awake(u.c, 'shadow')) nips.push([u, block, 'shadow']); if (u.dug + u.hops > 1 && awake(u.c, 'maze')) call(u, 'maze'); }
        }
        const from = u.x;
        if (to < 0 || to >= CELLS) {
          const dmg = strength(b, u), t = 1 - u.side;
          drop(b, t, dmg); if (t) b.through++;
          b.units.splice(b.units.indexOf(u), 1); if (!u.c.kid) b.bench[u.side].push(u.c); if (u.c.rare >= 2) u.c.hp = Math.min(u.c.max, u.c.hp + Math.ceil(u.c.max / 4));
          breaks.push({ u: u.u, from, dug, side: u.side, dmg, lp: b.lp[t] });
        } else { u.x = to; if (air && awake(u.c, 'nightfly')) for (const x of [from, to]) { const w = at(b, u.lane, x, false); if (w && foeOf(u, w) && !nips.some(q => q[0] === u && q[1] === w)) nips.push([u, w]); } const below = awake(u.c, 'cloud') && at(b, u.lane, to, false); if (below && foeOf(u, below)) { below.sick = Math.max(below.sick, bite(u.c)); call(u, 'cloud'); } if (air && awake(u.c, 'frostwing')) for (const x of [from, to]) { const w = at(b, u.lane, x, false); if (w && foeOf(u, w) && !w.ice && !w.iceNext) { w.iceNext = true; (frost ||= []).push(w.u); call(u, 'frostwing'); } }
          if (air && awake(u.c, 'airmail') && !u.mailed) { const w = [from, to].map(x => at(b, u.lane, x, false)).find(q => q && foeOf(u, q)), x = w && w.x + d; if (w && x >= 0 && x < CELLS && !at(b, u.lane, x, false)) drops.push([u, 'airmail', x]); }
          const spray = { ...(below && foeOf(u, below) ? { spray: below.u } : fumes ? { spray: fumes.u } : {}), ...(frost ? { frost } : {}) }; moves.push(lane === undefined ? { u: u.u, from, to, dug, ...spray } : { u: u.u, from, to, dug, was, lane, ...spray }); }
      }
      if (moves.length || breaks.length) steps.push(told({ t: 'move', moves, breaks }));
      // a young one climbs out of the hole beside its mother, or is dropped behind the enemy
      const down = []; for (const [u, k, x] of drops) if (b.units.includes(u)) for (const l of k === 'airmail' ? [u.lane] : [u.lane - 1, u.lane + 1].filter(q => q >= 0 && q < LANES).sort((p, q) => b.units.filter(v => v.lane === p && foeOf(u, v)).length - b.units.filter(v => v.lane === q && foeOf(u, v)).length)) { const to = x ?? u.x; if (at(b, l, to, false)) continue; if (k === 'airmail') u.mailed = true; const v = child(b, u, l, to); down.push({ u: v.u, from: u.u, lane: l, was: u.lane, x: to, unit: v }); call(u, k); break; } if (down.length) steps.push(told({ t: 'spawn', born: down }));
      if (b.lp[0] <= 0 || b.lp[1] <= 0) break;
    }
    if (b.lp[0] > 0 && b.lp[1] > 0) {
      if (kicks.size || nips.length || digs.size) inflight(b, steps, kicks, nips, digs, call, told);
      if (b.mark) steps.push(strikeLane(b)); const hits = [], sips = new Map(), bumped = new Map(), frozen = new Set(), wet = [], gorged = new Map();
      const cold = new Set(), chillIt = v => { if (!v.ice) { v.iceNext = true; cold.add(v.u); } }, kind = [];
      for (const u of b.units) {
        if (u.ice) continue;
        const t = target(b, u), up = u.under && b.units.includes(u.under) && u.under !== t ? u.under : null, spun = u.spun ? b.units.filter(v => foeOf(u, v) && v !== t && !isAir(v) && Math.abs(v.lane - u.lane) <= 1 && Math.abs(v.x - u.x) <= 1) : []; u.under = null; u.spun = false; if (!t && !up && !spun.length) continue;
        const far = b.units.find(v => awake(v.c, 'skybells') && Math.abs(v.lane - u.lane) > 1 && hears(v, u)); if (far) call(far, 'skybells'); const dmg = strength(b, u), again = !u.first && awake(u.c, 'chase'), vine = has(u.c, 'root') && !has(u.c, 'spit'); u.first = u.swing = false;
        const add = (v, n) => {
          const gore = v.c.hp * 2 <= v.c.max && awake(u.c, 'trail'); if (gore) call(u, 'trail');
          if (v.c.hp * 2 <= v.c.max) { let k = nosy(b, u, call); if (awake(u.c, 'dive')) { k += .7; call(u, 'dive'); } if (k > 1) n = Math.round((n + (again ? ram(u.c) : 0)) * k); if (again) call(u, 'chase'); } if (v.ice && awake(u.c, 'iceshot')) { n *= 2; call(u, 'iceshot'); }
          hits.push({ from: u.u, to: v.u, v, dmg: Math.max(1, n - armour(b, v, n, call)), gore, ranged: has(u.c, 'spit'), jump: has(u.c, 'leap') && isAir(v) && !isAir(u), chill: has(u.c, 'chill'), deep: mighty(u.c, 'chill'), venom: has(u.c, 'venom') ? bite(u.c) : 0, leech: awake(u.c, 'leech'), fling: has(u.c, 'fling') && !awake(u.c, 'whip') ? awake(u.c, 'talon') ? CELLS : mighty(u.c, 'fling') ? 2 : 1 : 0, vine: vine && Math.abs(v.x - u.x) > 0, root: has(u.c, 'root') && !v.held, acid: awake(u.c, 'acid'), by: u });
        };
        if (up) { add(up, dmg); u.first = true; call(u, 'eruption'); } if (spun.length) { spun.forEach(v => add(v, dmg * 2)); call(u, 'whirl'); } if (!t) continue;
        add(t, vine && Math.abs(t.x - u.x) > 1 && !awake(u.c, 'whip') ? Math.ceil(dmg * .6) : up && has(u.c, 'charge') ? dmg - ram(u.c) : awake(u.c, 'sniper') && Math.abs(t.x - u.x) > RANGE ? Math.round(dmg * 1.5) : dmg);      // who comes up from below rams only the one it dug under
        if (awake(u.c, 'hedge') && !t.held) for (const v of b.units) if (v !== t && v.side === t.side && Math.abs(v.lane - t.lane) <= 1 && Math.abs(v.x - t.x) <= 1) { const n = Math.max(1, u.c.atk); hits.push({ from: t.u, to: v.u, v, dmg: Math.max(1, n - armour(b, v, n, call)), prick: true }); call(u, 'hedge'); }
        if (awake(u.c, 'volley')) for (const v of b.units) if (v !== t && foeOf(u, v) && v.lane === u.lane && (v.x - u.x) * dir(u.side) >= 0) { add(v, dmg); call(u, 'volley'); }
        if (awake(u.c, 'rain')) kind.push(u);
        if (awake(u.c, 'blizzard')) for (const v of b.units) if (foeOf(u, v) && v !== t && !v.ice && Math.abs(v.lane - u.lane) <= 1) { chillIt(v); call(u, 'blizzard'); }
        // the long neck comes down on everybody within its reach, a scythe on the lanes beside it too
        if (has(u.c, 'reach')) { const wide = awake(u.c, 'scythe'); for (const v of b.units) { const n = (v.x - u.x) * dir(u.side); if (v !== t && foeOf(u, v) && n >= 0 && n <= neck(u.c) && (v.lane === u.lane || (wide && Math.abs(v.lane - u.lane) <= 1))) { add(v, dmg); if (v.lane !== u.lane) call(u, 'scythe'); } } }
        if (awake(u.c, 'tentacle')) for (const v of b.units) if (foeOf(u, v) && v.lane === u.lane && (v.x - u.x) * dir(u.side) > neck(u.c)) { if (v !== t) add(v, Math.ceil(dmg * .6)); call(u, 'tentacle'); } if (awake(u.c, 'sniper') && Math.abs(t.x - u.x) > RANGE) call(u, 'sniper');
        const close = Math.abs(t.x - u.x) <= 1; if (close && awake(t.c, 'bumper') && !has(u.c, 'spit')) { const n = Math.max(1, Math.round(t.c.atk * .5)); bumped.set(u, t); hits.push({ from: t.u, to: u.u, v: u, dmg: Math.max(1, n - armour(b, u, n, call)), prick: true }); }
        if (awake(t.c, 'icemail') && !has(u.c, 'spit') && close && !u.ice) { chillIt(u); call(t, 'icemail'); }
        const held = awake(t.c, 'fortress') ? 2 * shellOf(t, dmg) : 0; if (held) call(t, 'fortress');
        if (has(t.c, 'thorns') && ((!has(u.c, 'spit') && close) || held)) { const n = held + (has(u.c, 'spit') || !close ? 0 : Math.max(1, Math.round(t.c.atk * (mighty(t.c, 'thorns') ? 1 : .5)))); hits.push({ from: t.u, to: u.u, v: u, dmg: Math.max(1, n - armour(b, u, n, call)), prick: true }); }
        if (has(u.c, 'sweep') && !awake(u.c, 'scythe')) for (const l of [u.lane - 1, u.lane + 1])
          for (const v of b.units) { const hunt = awake(u.c, 'roundup') && v.c.hp * 2 <= v.c.max; if (v.side === u.side || v.lane !== l || isAir(v) || (!hunt && Math.abs(v.x - t.x) > 1)) continue; if (hunt) call(u, 'roundup'); add(v, hunt ? Math.round(dmg * (mighty(u.c, 'sweep') ? 2 : 1.5)) : mighty(u.c, 'sweep') ? dmg : Math.ceil(dmg / 2)); }
      }
      if (hits.length) {
        for (const h of hits) {
          if (!h.prick && !h.ranged && !h.vine && h.dmg && awake(h.v.c, 'boxer') && !h.v.boxed && Math.abs(h.v.x - h.by.x) <= 1 && !h.v.ice && !h.v.held) { const v = h.v, n = strength(b, v); v.boxed = true; h.dmg = 0; h.chill = h.root = false; h.venom = h.fling = 0; call(v, 'boxer'); hits.push({ from: v.u, to: h.by.u, v: h.by, dmg: Math.max(1, n - armour(b, h.by, n, call)), prick: true }); continue; }
          if (!h.prick && mighty(h.v.c, 'fly') && !h.v.dodged) { h.v.dodged = true; h.dmg = 0; h.chill = h.root = false; h.venom = h.fling = 0; continue; }
          h.v.c.hp -= h.dmg; if (h.chill && !h.v.ice) h.v.iceNext = true; if (h.venom) { h.v.sick = Math.max(h.v.sick, h.venom); if (h.leech) h.v.leech = true; }
          if (h.acid) for (const w of b.units) if (w.side === h.v.side && !w.sour && Math.abs(w.lane - h.v.lane) <= 1 && Math.abs(w.x - h.v.x) <= 1) { w.sour = true; wet.push(w.u); call(h.by, 'acid'); }
          if (h.root) { h.v.heldNext = awake(h.by.c, 'permafrost') ? 2 : true; if (awake(h.by.c, 'permafrost')) { call(h.by, 'permafrost'); for (const w of b.units) if (w !== h.v && w.side === h.v.side && !w.held && Math.abs(w.lane - h.v.lane) <= 1 && Math.abs(w.x - h.v.x) <= 1) { w.heldNext ||= true; frozen.add(w.u); } } if (awake(h.by.c, 'offshoot')) h.v.seed = h.by.u; if (awake(h.by.c, 'strangle')) h.v.choke = h.by.u; }
          if (h.deep) for (const w of b.units) if (w.side === h.v.side && w.lane === h.v.lane && w.x === h.v.x - dir(w.side) && !w.ice) w.iceNext = true;
        }
        for (const h of hits) if (h.by && h.dmg > 0) { sips.set(h.by, (sips.get(h.by) || 0) + h.dmg * (h.gore ? 1 / thirst(b, h.by) : 1)); if (h.gore) gorged.set(h.by, (gorged.get(h.by) || 0) + h.dmg); }
        const end = clear(b); steps.push(told({ t: 'hit', hits: hits.map(({ v, by, gore, acid, ...h }) => ({ ...h, hp: v.c.hp })), cold: [...cold], ...(frozen.size ? { bound: [...frozen] } : {}), ...(wet.length ? { wet } : {}), ...end }));
        const slides = hits.filter(h => h.fling && h.v.c.hp > 0 && awake(h.by.c, 'avalanche')); for (const h of slides) if (b.units.includes(h.v)) { const q = sweepAlong(b, h.v, h.fling, h.by.c.atk); if (q.hits.length) call(h.by, 'avalanche'); if (q.pushed.length || q.hits.length) steps.push(told({ t: 'push', ...q, ...clear(b) })); }
        const thrown = new Map(); for (const h of hits) if (h.fling && h.v.c.hp > 0 && !awake(h.by.c, 'avalanche')) { if (h.fling === CELLS) call(h.by, 'talon'); thrown.set(h.v, Math.max(h.fling, thrown.get(h.v) || 0)); }
        for (const [v, t] of bumped) if (b.units.includes(v)) { thrown.set(v, (thrown.get(v) || 0) + 1); }
        const pushed = [...thrown].sort(([p], [q]) => p.side ? q.x - p.x : p.x - q.x).map(([v, n]) => { const q = shove(b, v, n); if (q && bumped.has(v)) call(bumped.get(v), 'bumper'); return q; }).filter(Boolean); if (pushed.length) steps.push(told({ t: 'push', pushed, hits: [], dead: [], risen: [] })); else calls = calls.filter(q => q.k !== 'talon');
        // the whip: drawn close, and struck once more
        for (const h of hits) if (h.by && h.dmg > 0 && awake(h.by.c, 'whip') && b.units.includes(h.v) && b.units.includes(h.by) && h.v.lane === h.by.lane) {
          const v = h.v, from = v.x, d = Math.sign(h.by.x - v.x); while (Math.abs(v.x - h.by.x) > 1 && !at(b, v.lane, v.x + d, isAir(v))) v.x += d; if (v.x === from) continue;
          const n = Math.max(1, h.by.c.atk - armour(b, v, h.by.c.atk, call)); v.c.hp -= n; call(h.by, 'whip'); steps.push(told({ t: 'push', pushed: [{ u: v.u, from, to: v.x }], hits: [{ to: v.u, dmg: n, hp: Math.max(0, v.c.hp) }], ...clear(b) }));
        }
      }
      const heals = []; for (const [u, n] of sips) if (b.units.includes(u)) sip(b, u, n, heals, call);
      for (const [u, n] of gorged) { const v = b.units.filter(w => w !== u && w.side === u.side && w.c.hp > 0 && w.c.hp < w.c.max).sort((p, q) => p.c.hp / p.c.max - q.c.hp / q.c.max)[0]; if (v) { const k = Math.min(n, v.c.max - v.c.hp); v.c.hp += k; heals.push({ from: u.u, to: v.u, n: k, hp: v.c.hp }); } }
      for (const u of b.units) if (has(u.c, 'heal') && !u.ice) for (const v of b.units)
        if (v !== u && v.side === u.side && Math.abs(v.lane - u.lane) <= 1 && (Math.abs(v.x - u.x) <= 1 || awake(u.c, 'canopy')) && v.c.hp < v.c.max) {
          if (Math.abs(v.x - u.x) > 1) call(u, 'canopy');
          const n = Math.min(Math.ceil(u.c.atk * (mighty(u.c, 'heal') ? 1.5 : 1) * (awake(u.c, 'canopy') ? 1.5 : 1)), v.c.max - v.c.hp); v.c.hp += n; heals.push({ from: u.u, to: v.u, n, hp: v.c.hp });
        }
      for (const u of b.units) if (awake(u.c, 'revel') && !u.ice) for (const v of b.units) if (hears(u, v) && v.c.hp < v.c.max) { const n = Math.min(Math.ceil(u.c.atk * .5), v.c.max - v.c.hp); v.c.hp += n; heals.push({ from: u.u, to: v.u, n, hp: v.c.hp }); call(u, 'revel'); }
      const weak = side => b.units.filter(v => v.side === side && v.c.hp > 0 && v.c.hp < v.c.max).sort((p, q) => p.c.hp / p.c.max - q.c.hp / q.c.max);
      for (const u of kind) if (b.units.includes(u)) for (const v of weak(u.side).slice(0, 2)) { const n = Math.min(u.c.atk, v.c.max - v.c.hp); v.c.hp += n; heals.push({ from: u.u, to: v.u, n, hp: v.c.hp }); call(u, 'rain'); }
      // A healer beside it draws the poison out.
      for (const u of b.units) if (has(u.c, 'heal') && !u.ice) for (const v of b.units) if (v !== u && v.side === u.side && v.sick && Math.abs(v.lane - u.lane) <= 1 && Math.abs(v.x - u.x) <= 1) { v.sick = 0; v.leech = false; }
      if (heals.length) steps.push(told({ t: 'heal', heals }));
      const ill = b.units.filter(u => u.sick); if (ill.length) { const was = new Map(ill.map(u => [u, u.sick])); ill.forEach(u => { if (u.choke && (u.held || u.heldNext)) { u.sick *= 2; const q = b.units.find(v => v.u === u.choke); if (q) call(q, 'strangle'); } u.c.hp -= u.sick; }); const hits = ill.map(u => ({ to: u.u, dmg: u.sick, hp: Math.max(0, u.c.hp) })); const drunk = []; for (const u of ill) if (u.leech) { const v = weak(1 - u.side)[0]; if (v) { const n = Math.min(u.sick, v.c.max - v.c.hp); v.c.hp += n; drunk.push({ to: v.u, n, hp: v.c.hp }); call(v, 'leech'); } } was.forEach((n, u) => { u.sick = n; }); steps.push(told({ t: 'venom', hits, drunk, ...clear(b) })); }
      b.units.forEach(u => { u.ice = u.iceNext; u.iceNext = false; u.held = !!u.heldNext; u.heldNext = u.heldNext === 2; if (!u.held) u.choke = u.seed = 0; });
      if (b.round >= b.dusk) {
        drop(b, 0, b.night); drop(b, 1, b.night); steps.push({ t: 'dusk', n: b.night, lp: b.lp.slice() });
      }
    }
    // somebody was still in the pouch, and where a rooted one fell something grows
    const late = [], alive = b.lp[0] > 0 && b.lp[1] > 0; for (const u of b.joeys || []) if (alive && !at(b, u.lane, u.x, false)) { const v = child(b, u, u.lane, u.x); late.push({ u: v.u, from: u.u, lane: u.lane, was: u.lane, x: u.x, unit: v }); call(v, 'pouch'); }
    for (const u of b.sprouts || []) { const m = alive && b.units.find(v => v.u === u.seed); if (m && !at(b, u.lane, u.x, false)) { const v = child(b, m, u.lane, u.x); late.push({ u: v.u, from: m.u, lane: u.lane, was: u.lane, x: u.x, unit: v }); call(m, 'offshoot'); } }
    delete b.joeys; delete b.sprouts; if (late.length) steps.push(told({ t: 'spawn', born: late }));
    check(b); return steps;
  }
  function check(b) {
    const left = s => b.bench[s].length + b.units.filter(u => u.side === s).length;
    if (b.lp[1] <= 0 || (!left(1) && !b.boss)) b.over = 'win';      // a giant does not go before its own life points are gone
    else if (b.lp[0] <= 0 || !left(0)) b.over = 'loss';
    return b.over;
  }

  // Opponent: places what helps most, lane by lane.
  function think(b, s, r) {
    // values count in relation to the own team, so the judgement stays the same at level 1 and at level 100
    const crew = [...b.bench[s], ...b.units.filter(u => u.side === s && !u.c.kid).map(u => u.c)], mean = k => crew.reduce((n, c) => n + c[k], 0) / (crew.length || 1) || 1, kA = 2.4 / mean('atk'), kH = 7 / mean('max');
    const placed = []; let guard = 4;
    const prog = u => u.side ? CELLS - 1 - u.x : u.x;
    while (guard--) {
      let best = null;
      for (const c of b.bench[s]) for (let lane = 0; lane < LANES; lane++) for (const x of zone(s)) {
        if (!canPlace(b, s, c, lane, x)) continue;
        const foes = b.units.filter(u => u.lane === lane && u.side !== s), own = b.units.filter(u => u.lane === lane && u.side === s);
        const air = has(c, 'fly'), reach = air || has(c, 'spit') || has(c, 'reach') || has(c, 'leap') || mighty(c, 'root') || awake(c, 'tentacle'), far = has(c, 'spit') || has(c, 'root');
        let v = 0;
        for (const f of foes) {
          const fa = isAir(f), p = prog(f);
          if (fa && reach) v += 5 + p; else if (!fa && !air) v += (own.length ? 1 : 4) + p * .9 + Math.min(3, c.hp * kH / 3);
          else if (!fa && air) v += has(f.c, 'leap') ? -2 : 1.5;
        }
        if (has(c, 'scent')) v += foes.filter(f => has(f.c, 'burrow')).length * 3;
        if (!foes.length) v += pace(b, c) * 1.4 + c.atk * kA - own.length * 1.6;
        if (far) v += (x === zone(s)[0] ? 1.2 : 0) + own.length;
        else if (!air) v += x === zone(s)[1] ? .5 : 0;
        if (has(c, 'heal')) v += b.units.filter(u => u.side === s && Math.abs(u.lane - lane) <= 1 && prog(u) <= 2).length * 1.6 - 2;
        if (has(c, 'rally')) v += b.units.filter(u => u.side === s && (Math.abs(u.lane - lane) <= 1 || awake(c, 'skybells'))).length * 1.3 - 1; else if (b.units.some(u => u.side === s && Math.abs(u.lane - lane) <= 1 && has(u.c, 'rally'))) v += .9;
        if (has(c, 'brood')) v += [lane - 1, lane + 1].some(l => l >= 0 && l < LANES && !at(b, l, x, false)) ? 1.4 : -.6;
        if (c.hp * 2 < c.max) v -= 2;
        if (struck(b, s, c, lane)) v -= 5;
        v += r() * 3 + c.cost * .4;
        if (!best || v > best.v) best = { v, c, lane, x };
      }
      if (!best) break;
      placed.push(place(b, s, best.c, best.lane, best.x));
    }
    return placed;
  }

  /* ---------- map ---------- */
  /* Maps grow with the regions. COLS and ROWS always belong to the map that is in use; every step on the map sets them first. */
  const SIZES = [[7, 9], [8, 11], [9, 13]], sizeAt = region => region < 3 ? 0 : region < 6 ? 1 : 2, sizeOf = s => s.size || SIZES[0]; let COLS = 7, ROWS = 9, HOME = 59, RIVAL = 3;
  function frame(s) { [COLS, ROWS] = sizeOf(s); HOME = (ROWS - 1) * COLS + (COLS >> 1); RIVAL = COLS >> 1; return s; }
  const idx = (c, r) => r * COLS + c, col = i => i % COLS, row = i => Math.floor(i / COLS);
  function near(i) {
    const c = col(i), r = row(i), o = r % 2 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
    return o.map(([x, y]) => [c + x, r + y]).filter(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS).map(([x, y]) => idx(x, y));
  }
  function dist(a, b) {
    const q = i => col(i) - (row(i) - (row(i) & 1)) / 2, A = [q(a), row(a)], B = [q(b), row(b)];
    return (Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[0] + A[1] - B[0] - B[1])) / 2;
  }
  const walk = { meadow: 1, forest: 2 };

  // What stands where, from the own castle (0) to the rival's (1). Bigger maps hold more, and events and a landmark from the third region on.
  const LAYOUT = [
    [['nest', .75, .875, { tier: 0 }], ['pasture', .625, .875], ['nest', .5, .625, { tier: 1 }], ['spring', .5, .625], ['fort', .375, .5, { owner: 1, age: 1, tier: 1 }], ['pasture', .375, .625], ['nest', .25, .375, { tier: 3 }], ['cache', .625, .875, {}, 1], ['cache', .25, .5, {}, 1]],
    [['nest', .8, .9, { tier: 0 }], ['pasture', .7, .9], ['nest', .5, .7, { tier: 1 }], ['spring', .4, .7], ['fort', .4, .5, { owner: 1, age: 1, tier: 1 }], ['pasture', .4, .6], ['nest', .2, .4, { tier: 3 }], ['fort', .2, .3, { owner: 1, age: 1, tier: 2 }, 2, 4], ['mark', .3, .7], ['event', .6, .8], ['event', .2, .5], ['cache', .6, .9, {}, 1], ['cache', .2, .6, {}, 1]],
    [['nest', .83, .92, { tier: 0 }], ['pasture', .75, .92], ['nest', .66, .8, { tier: 1 }], ['spring', .58, .7], ['pasture', .5, .7], ['fort', .5, .6, { owner: 1, age: 1, tier: 1 }], ['nest', .41, .6, { tier: 1 }], ['pasture', .3, .5], ['fort', .25, .42, { owner: 1, age: 1, tier: 2 }], ['nest', .16, .34, { tier: 3 }], ['spring', .2, .4], ['mark', .3, .7], ['event', .7, .9], ['event', .5, .75], ['event', .3, .55], ['event', .15, .35], ['cache', .7, .92, {}, 1], ['cache', .4, .7, {}, 1], ['cache', .15, .4, {}, 1]],
  ];
  function genMap(region, r, size, plan = LAYOUT[size], ends = [{ type: 'castle', owner: 0, age: 1 }, { type: 'castle', owner: 1, age: 1 }]) {
    const area = COLS * ROWS, far = ROWS - 1;
    for (let tries = 0; tries < 900; tries++) {
      const tiles = Array.from({ length: area }, () => 'meadow'), sites = [];
      const free = i => i !== HOME && i !== RIVAL && !near(HOME).includes(i) && !near(RIVAL).includes(i) && !sites.some(s => s.i === i);
      const put = (type, lo, hi, extra = {}, gap = 2, from = 0) => {
        if (region < from) return true; const a = Math.round(lo * far), z = Math.round(hi * far), o = []; for (let i = 0; i < area; i++) if (row(i) >= a && row(i) <= z && free(i) && sites.every(s => dist(s.i, i) >= gap)) o.push(i);
        if (!o.length) return false; sites.push({ type, i: pick(o, r), owner: -1, ...extra }); return true;
      };
      sites.push({ ...ends[0], i: HOME }, { ...ends[1], i: RIVAL });
      if (!plan.every(q => put(...q))) continue; if (region < 2) sites.find(k => k.tier === 3).tier = 2;
      for (const [ty, part] of [['peak', .111], ['lake', .064], ['forest', .175]]) { let n = Math.round(area * part), guard = 4000; while (n && guard--) { const i = ri(0, area - 1, r); if (free(i) && tiles[i] === 'meadow') { tiles[i] = ty; n--; } } }
      const s = { size: SIZES[size], tiles, sites, pos: HOME, rival: null }, d = reach(s, HOME, 99, true);
      if (sites.every(k => d[k.i] !== undefined)) return { tiles, sites };
    }
    throw new Error('map');
  }
  /* Fog lies over the biggest maps until somebody has been near. The own flags look around too, and the rival's castle can always be seen. */
  const VIEW = 3, sees = (s, i) => !s.known || !!s.known[i];
  function reveal(s, i, rad = calm(s) ? 2 : VIEW + rank(chief(s), 'scout')) { if (!s.known) return 0; let n = 0; s.known.forEach((v, q) => { if (!v && dist(i, q) <= rad) { s.known[q] = 1; n++; } }); return n; }
  // cost to every tile within `limit`; guarded places can be entered but not passed
  function reach(s, from, limit, through = false, back = null) {
    frame(s);
    const cost = { [from]: 0 }, open = [from];
    while (open.length) {
      open.sort((a, b) => cost[a] - cost[b]); const i = open.shift();
      if (!through && i !== from && guarded(s, i)) continue;
      for (const n of near(i)) {
        const w = s.tiles[n] === 'forest' && gifted(chief(s), 'ladina') ? 1 : walk[s.tiles[n]]; if (!w || (s.known && !s.known[n])) continue; const k = cost[i] + w;
        if (k <= limit && (cost[n] === undefined || k < cost[n])) { cost[n] = k; if (back) back[n] = i; if (!open.includes(n)) open.push(n); }
      }
    }
    return cost;
  }
  function pathTo(s, from, to, through = false) {
    const back = {}, d = reach(s, from, 99, through, back); if (d[to] === undefined) return null;
    const p = [to]; while (p[0] !== from) p.unshift(back[p[0]]); return p;
  }
  const siteAt = (s, i) => s.sites.find(k => k.i === i);
  // From the twelfth region on the rival sends out two as well.
  const packs = s => [s.rival, s.rival2].filter(Boolean), packAt = (s, i) => packs(s).find(v => v.pos === i && !v.rest), packOf = (s, what) => what.rv ? s.rival2 : s.rival;
  function guarded(s, i) {
    if (packAt(s, i)) return true;
    const k = siteAt(s, i); return !!k && ((k.type === 'nest' && !k.rest) || k.type === 'beast' || (k.type === 'event' && !!k.foes) || ((k.type === 'fort' || k.type === 'castle') && k.owner === 1));
  }

  const POOLS = [
    ['whistlet', 'skydaw', 'mossling'], ['skydaw', 'mossling', 'spitnewt', 'cragbuck', 'whistlet', 'bellcow', 'weaver', 'giraffe', 'cavebat', 'kangaroo', 'mandrake', 'badger'],
    ['firncat', 'spitnewt', 'boulderback', 'skydaw'], ['firncat', 'tatzel', 'cragbuck'],
  ];
  const ARMY = ['whistlet', 'boulderback', 'skydaw', 'cragbuck', 'spitnewt', 'mossling', 'firncat', 'zaghare', 'bogtoad', 'thornhog', 'pincer', 'bellcow', 'weaver', 'giraffe', 'cavebat', 'kangaroo', 'mandrake', 'badger'], army = s => s.region > 2 ? ARMY : ARMY.slice(0, 7);      // the first regions keep to the well-known ones
  // Every land has its own rule and two or three species that are at home there. Some of them live nowhere else. The order differs from world to world.
  const BIOMES = ['alp', 'ice', 'moor', 'night', 'storm', 'scree'], NATIVE = { alp: ['cragbuck', 'whistlet', 'bellcow'], ice: ['zaghare', 'firncat', 'badger'], moor: ['bogtoad', 'spitnewt', 'mandrake', 'weaver'], night: ['thornhog', 'mossling', 'cavebat'], storm: ['skydaw', 'tatzel', 'giraffe'], scree: ['pincer', 'boulderback', 'kangaroo'] };
  function biomeAt(world, region) {
    if (region < 2) return 'alp'; const n = region - 2, turn = Math.floor(n / 6); let o = mixed(BIOMES, rnd(world + turn * 613 + 5)); if (!turn) o = [...o.filter(b => b !== 'alp'), 'alp']; else if (o[0] === 'alp') o.reverse(); return o[n % 6];
  }
  // Every fifth region a giant sits by the castle. Body, head and coat come from the world, so everybody meets others.
  const GIANT = 5, BLOWS = ['stomp', 'frost', 'gust'];
  function giantAt(world, region) {
    const r = rnd(world * 3 + region * 977), c = make(pick(KINDS, r), r), h = pick(KINDS.filter(k => k !== c.sp), r), f = folk(world + region * 101 + 9)[c.sp];
    c.traits.push(SPECIES[h].trait); c.hue = f.hue.slice(); c.look = { h, p: 'runes', m: f.m.slice(), w: 1.04, z: 1 }; c.evo = 'both'; c.star = MAXSTAR; setTier(c, 6); return { c, kind: BLOWS[(world + region / GIANT) % BLOWS.length] };
  }
  // It leaves an egg: the same marks, small and at the level of the team.
  function giantEgg(s, r) {
    const g = s.boss.c, c = make(g.sp, r), T = squad(s), n = T.length || 1, star = Math.floor(T.reduce((a, k) => a + k.star, 0) / n / 2);
    c.traits = g.traits.slice(); c.hue = g.hue.slice(); c.look = { ...g.look, m: g.look.m.slice(), w: 1, z: 1 }; c.star = star; c.lvl = Math.min(cap(star), Math.max(1, Math.floor(T.reduce((a, k) => a + k.lvl, 0) / n))); c.up = { hp: Math.ceil((c.lvl - 1) / 2), atk: Math.floor((c.lvl - 1) / 2) }; setRare(c, s.region > 7 && r() < .3 ? 4 : 3); c.hp = c.max; return c;
  }
  // An empty nest fills again after a few turns, and at once after a defeat, so nobody is ever stuck without anything to catch.
  const REST = 4;
  /* The alpha: in one nest of every map lives a leader. It is epic, further on also legendary, has a pair of abilities that is awake, and is hard to catch. */
  const ALPHA = { from: 4, more: 3, lift: 5, net: .6 }, alphaNest = s => s.sites.find(k => k.type === 'nest' && k.alpha);
  function crown(s, r) {
    const N = s.sites.filter(k => k.type === 'nest' && !k.rest && k.tier > 0 && k.foes), k = pick(N.length ? N : s.sites.filter(q => q.type === 'nest' && q.foes), r); if (!k) return null;
    const pool = r() < .5 ? NATIVE[s.biome] : KINDS, c = make(pick(pool, r), r, Math.min(100, warLvl(s) + ALPHA.more), true); dress(c, wildSeed(s, r), r); setRare(c, r() < (s.region < 8 ? 0 : s.region < 12 ? .2 : s.region < 20 ? .35 : .5) ? 4 : 3);
    const t = c.traits[0], q = pick(Object.keys(COMBOS).filter(n => COMBOS[n].includes(t)), r); c.traits = [t, COMBOS[q].find(n => n !== t)]; c.cost = costOf(c); c.look.h = KINDS.find(n => SPECIES[n].trait === c.traits[1]); c.look.z = 1.14; mutateFur(c, r);
    c.alpha = 1; c.wild += ALPHA.lift; fit(c); c.hp = c.max;
    const pack = squadFor(8 + Math.min(10, s.region), POOLS[2], warLvl(s), r, true, s.region < 7 ? 3 : s.region < 10 ? 4 : 5); pack.forEach(q => { setRare(q, rollRare(2, r, s.region)); q.hp = q.max; dress(q, wildSeed(s, r), r); }); k.foes = [c, ...pack]; k.alpha = 1; reveal(s, k.i, 0); return k;
  }
  const mutateFur = (c, r) => { c.look.p = pick(['dawn', 'stars', 'rings', 'saddle'], r); c.look.m = markFor(c.hue, r); };
  const foeLvl = s => Math.min(100, 1 + Math.floor((s.region - 1) * .75 + Math.max(0, Math.min(40, s.region - 5)) * .15));
  function stockNest(s, k, r) {
    const lvl = foeLvl(s) + (k.tier > 1 ? 1 + (warLvl(s) - foeLvl(s) >> 1) : 0), R = Math.min(5, s.region - 1);
    k.foes = squadFor([4, 6, 8, 11][k.tier] + R * 2, POOLS[k.tier], lvl, r, true);
    if (k.tier === 0 && s.region === 1) k.foes = [make('whistlet', r, 1, true), make('skydaw', r, 1, true)];
    if (k.tier === 3) { k.foes = [make('tatzel', r, lvl, true), make('firncat', r, lvl, true), ...squadFor(3, ['whistlet', 'skydaw', 'cragbuck'], lvl, r, true)]; }
    if (s.region > 1 && k.tier < 3) { const N = NATIVE[s.biome], a = SPECIES[N[0]].cost < 4 ? 0 : 1, n = make(k.tier === 0 ? N[a] : k.tier === 1 ? N[2] || N[1 - a] : pick(N, r), r, lvl, true); k.foes = [n, ...squadFor(Math.max(1, [4, 6, 8][k.tier] + R * 2 - n.cost), POOLS[k.tier], lvl, r, true).slice(0, SQUAD - 1)]; }
    k.foes.forEach(c => { setRare(c, rollRare(k.tier, r, s.region)); c.hp = c.max; dress(c, wildSeed(s, r), r); if (s.region > 1 && r() < .15) c.look.h = pick(POOLS[k.tier], r); if (c.born >= 3) mutate(c, r); }); k.rest = 0; delete k.alpha;
  }
  // Once the player leads two teams, the rival's own people march under a banner too.
  const banner = (s, c) => { const f = Math.min(.2, .01 * (s.region - 9)); if (s.region > 11) { c.flag = [f, f]; fit(c); c.hp = c.max; } return c; };
  /* The rival's troops grow faster than the wild creatures: from the fourth region on their level runs ahead, and they are uncommon and rare, later epic, legendary and more.
     All of this depends on the region alone and never on the player's team, so raising creatures always pays. */
  const warLvl = s => Math.min(100, foeLvl(s) + Math.min(WAR.most, Math.round(Math.max(0, s.region - 3) * WAR.step))), grade = n => [4, 4, 7, 15, 28, 45, 75].filter(q => n >= q).length, pairs = (n, from) => n < from ? 0 : 1 + (n >= from + 5) + (n >= from + 14);
  function drill(s, list, r, awake) {
    const g = grade(s.region); list.forEach((c, i) => { const n = Math.max(c.rare, g - (g && r() < .4 ? 1 : 0)); if (n > c.rare) setTier(c, n); dress(c, rivalSeed(s), r); if (i < awake) lead(c, r); c.hp = c.max; banner(s, c); }); return list;
  }
  const EASY = [0, 5, 2];
  function stockFort(s, k, r) {
    const big = k.type === 'castle', R = Math.min(10, s.region), old = s.region < 4;
    k.foes = drill(s, squadFor(big ? s.boss ? 10 + R : 14 + R - (EASY[s.region] || 0) : 6 + k.tier * 3 + R, army(s), warLvl(s) + (big ? 1 : k.tier - 1), r, false, big || old ? SQUAD : 3 + k.tier), r, big && !s.boss ? pairs(s.region, 7) : 0);
    // A tower sends one of its people to the castle for as long as it stands.
    if (big || s.region < 5) delete k.guard; else k.guard = drill(s, [make(pick(army(s).filter(p => SPECIES[p].cost > 1), r), r, warLvl(s))], r, 0)[0]; if (k.guard) k.guard.guard = 1;
  }
  const towers = s => s.sites.filter(k => k.type === 'fort' && k.owner === 1 && k.guard), WALL = .2;
  // Who waits there. At the castle these are also the guards from all towers that still stand.
  const foesOf = (s, what) => what.fight === 'champion' || what.fight === 'siege' ? packOf(s, what).foes : what.fight === 'castle' ? [...what.site.foes, ...towers(s).map(k => k.guard)] : what.site.foes;
  // From the seventh region on the lord of a castle has a pair that is awake: a first look at what is possible.
  function lead(c, r) { const t = c.traits[0], k = pick(Object.keys(COMBOS).filter(q => COMBOS[q].includes(t)), r); c.traits = [t, COMBOS[k].find(q => q !== t)]; if (c.rare < WAKE) setTier(c, WAKE); c.cost = Math.min(6, costOf(c)); c.look.h = KINDS.find(q => SPECIES[q].trait === c.traits[1]); c.hp = c.max; }
  function champion(s, r) {
    return drill(s, squadFor(Math.min(20, 7 + Math.floor(s.turn * .6) + Math.min(10, s.region)), army(s), warLvl(s) + Math.floor(s.turn / 8), r, false, s.region < 4 ? SQUAD : s.turn < 6 ? 4 : s.turn < 12 ? 5 : SQUAD), r, pairs(s.region, 9));
  }
  const WAR = { step: .7, most: 6 };
  const LP = { nest: [10, 4], fort: [10, 5], champion: [10, 6], siege: [12, 6], castle: [10, 8], giant: [14, 12], beast: [14, 18] }, siegeAt = s => 9 + 3 * SIZES.findIndex(q => q[0] === sizeOf(s)[0]);      // the longer the way, the later the rival sets out for the castle
  // Life points grow like the attack of the creatures in this region, so battles stay as long as they were.
  const might = (l, n) => (2.8 + (l - 1) / 2) * (1 + GROW * n) / 2.8, scale = (s, l = foeLvl(s)) => might(l, stepsAt(l));
  // A team above the region's level brings more life points of its own.
  function backing(s, team) { const n = team.length || 1; return Math.max(scale(s), might(team.reduce((a, c) => a + c.lvl, 0) / n, team.reduce((a, c) => a + c.star + c.rare, 0) / n)); }
  // Rewards and prices grow with the regions.
  // A bigger map holds more of everything, so each single find is worth a little less there.
  // While an earlier region is played again, prices and breeding still belong to the furthest one.
  const top = s => s.back ? s.back.from : s.region;
  const lean = s => [1, .82, .68][sizeAt(s.region)], plenty = s => (1 + (s.region - 1) * .35) * lean(s), price = (s, n) => Math.round(n * (1 + (top(s) - 1) * .15) / 5) * 5;
  const breedCost = s => price(s, BREED_COST), snareCost = s => price(s, SNARE_COST), pasture = s => Math.round(6 * plenty(s) * (prize(s, 4) ? 1.25 : 1));

  function newGame(r = Math.random) {
    // the seed of this world: its coats, its first team, and one founder with a head of its own
    const world = 1 + Math.floor(r() * 1e9), q = rnd(world), team = ['whistlet', ...mixed(['boulderback', 'skydaw', 'spitnewt', 'firncat'], q).slice(0, 2), 'cragbuck'];
    const s = { v: 1, war: 1, ranks: RANKS, world, room: ROOM[0], fauna: KINDS.length, region: 0, score: 0, hay: 45, dust: 0, open: {}, book: {}, furs: {}, combos: {}, trophies: [], snares: 3, eggs: [], roster: team.map(p => dress(make(p, r), world, r)), wins: 0, seen: {}, tut: 1 };
    s.roster[1].look.h = pick(KINDS.filter(h => !team.includes(h)), q);
    s.roster.forEach(c => note(s, c, false)); sync(s); nextRegion(s, r); return s;
  }
  /* For somebody who plays for the first time. One buck and one nest next door, clouds over everything else.
     The others of the first team wait in s.friends and join one at a time: after a victory, or after a few turns if none comes. */
  const PLAIN = ['whistlet', 'boulderback', 'spitnewt', 'skydaw', 'firncat'];
  function gentle(s) {
    const buck = s.roster.find(c => c.sp === 'cragbuck'); s.roster.forEach(c => { c.look.h = c.sp; }); s.friends = s.roster.filter(c => c !== buck).sort((a, b) => PLAIN.indexOf(a.sp) - PLAIN.indexOf(b.sp));
    s.roster = [buck]; s.decks = [[buck.id], [], []]; s.book = {}; note(s, buck, false); s.met = { cragbuck: 1, mossling: 1 }; s.guide = 1; s.rival.rest = 4;
    s.known = s.tiles.map(() => 0); reveal(s, HOME, 1); const k = s.sites.find(q => q.type === 'nest' && q.tier === 0); if (k) { k.lone = .7; const p = pathTo({ ...s, known: null }, HOME, k.i); reveal(s, k.i, 1); (p || []).forEach(i => reveal(s, i, 0)); } return sync(s);
  }
  const calm = s => !!(s.friends && s.guide), joined = s => 3 - (s.friends ? s.friends.length : 0), friendDue = s => !!s.friends && !s.tut && (s.region > 1 || s.wins > joined(s) || s.turn > joined(s) + 2);
  function friend(s) {
    if (!s.friends) return null; const c = s.friends.shift(); c.hp = c.max; (s.met ||= {})[c.sp] = 1; s.roster.push(c); join(s, c); note(s, c, false);
    if (!s.friends.length) { delete s.friends; if (s.guide && s.known) s.known = s.known.map(() => 1); } return c;
  }
  // Which of these has the player never stood in front of? Games from before this was written down count as if they knew everybody.
  const strangers = (s, foes) => s.met ? [...new Map(foes.filter(c => !s.met[c.sp]).map(c => [c.sp, c])).values()] : [], meet = (s, foes) => { if (s.met) foes.forEach(c => { s.met[c.sp] = 1; }); };
  function nextRegion(s, r = Math.random) {
    delete s.guide;
    s.region++; const size = sizeAt(s.region); s.size = SIZES[size]; frame(s); s.known = null; s.turn = 1; s.steps = stepsOf(s); s.pos = HOME; s.biome = biomeAt(s.world, s.region); s.boss = s.region % GIANT ? null : giantAt(s.world, s.region);
    Object.assign(s, genMap(s.region, r, size)); if (size > 1) { s.known = Array(COLS * ROWS).fill(0); reveal(s, HOME); reveal(s, RIVAL, 1); }
    const kinds = mixed(Object.keys(EVENTS).filter(k => EVENTS[k] <= s.region && k !== s.lastEv), r); s.sites.filter(k => k.type === 'event').forEach((k, n) => { k.ev = kinds[n % kinds.length]; prepare(s, k, r); s.lastEv = k.ev; });
    s.sites.forEach(k => { if (k.type === 'nest') stockNest(s, k, r); if (k.owner === 1) stockFort(s, k, r); }); delete s.goals; if (isOpen(s, 'alpha') && (s.back || s.region >= ALPHA.from)) crown(s, r); if (isOpen(s, 'goals') && (s.back || s.region > GOALFROM)) setGoals(s, r);
    s.rival = { pos: near(RIVAL).find(i => !siteAt(s, i)) ?? RIVAL, rest: 2, foes: null }; s.rival.foes = champion(s, r);
    s.rival2 = s.region > 11 ? { pos: near(RIVAL).filter(i => !siteAt(s, i) && i !== s.rival.pos)[0] ?? RIVAL, rest: 5, foes: champion(s, r) } : null;
    const m = mate(s); if (m) { m.pos = HOME; m.steps = stepsOf(s, m); }
    // Going back brings no gifts, or it would pay to set out and turn round again and again.
    if (!s.back) { (s.caps || []).forEach(c => { s.snares += 2 * rank(c, 'net'); }); s.snares += built(s, 'nets'); s.roster.forEach(c => { c.hp = c.max; c.ko = false; c.cool = 0; }); }
    claim(s);
  }
  // Land takes the colour of the nearest flag; flags reach further every turn.
  function claim(s) {
    s.sites.forEach(k => { if (k.owner === 0) reveal(s, k.i, calm(s) ? 1 : 2); });
    frame(s); s.land = s.tiles.map((_, i) => {
      let best = null;
      for (const k of s.sites) if (k.owner >= 0 && k.age) {
        const rad = Math.min(k.type === 'castle' ? 3 : 2, k.age), d = dist(k.i, i);
        if (d <= rad && (!best || d < best.d || (d === best.d && k.owner === (s.land ? s.land[i] : -1)))) best = { d, o: k.owner };
      }
      return best ? best.o : -1;
    });
  }
  const gather = s => 1 + .1 * built(s, 'hay') + .1 * (s.caps || []).reduce((n, c) => n + rank(c, 'gather'), 0), income = s => Math.round((pasture(s) * s.sites.filter(k => k.type === 'pasture' && k.owner === 0).length + Math.round((5 + Math.floor(s.land.filter(o => o === 0).length / 6)) * plenty(s))) * gather(s));

  /* Power: one number for how much a creature is worth in battle. Attack counts most, then life, and whoever is fast arrives more often.
     Tried on thousands of battles between random teams: with a clear lead it names the winner in four of five. */
  const power = c => Math.round((c.max + 6 * c.atk) * (1 + .4 * (c.spd - 1)) * (1 + .05 * c.traits.reduce((n, t) => n + (mighty(c, t) ? 2 : 1), awake(c) ? 2 : 0))), force = list => list.reduce((n, c) => n + (c.ko ? 0 : power(c)), 0);
  /* Three teams are kept, one of them is in use. A team is a list of ids; `out` on a creature says that it is not in the team in use. */
  const DECKS = 3, deck = (s, n = s.deck) => s.decks[n].map(id => s.roster.find(c => c.id === id)).filter(Boolean);
  function sync(s) {
    s.deck ??= 0; s.decks ??= [s.roster.filter(c => !c.out).slice(0, SQUAD).map(c => c.id), ...Array.from({ length: DECKS - 1 }, () => [])]; const ids = new Set(s.roster.map(c => c.id)); s.decks = s.decks.map((d, n) => [...new Set(d)].filter(id => ids.has(id)).slice(0, teamMax(s, n)));
    const d = s.decks[s.deck], m = mate(s), top = teamMax(s); s.roster.forEach(c => { if (c.out === undefined && !d.includes(c.id) && d.length < top) d.push(c.id); c.out = !d.includes(c.id); });
    // Nobody travels with two captains. Whoever is called into this team leaves the other one, but the other captain never stands there alone.
    if (m) { const o = s.decks[m.deck] = s.decks[m.deck].filter(id => !d.includes(id)); if (!o.length) s.roster.filter(c => c.out).sort((a, b) => power(b) - power(a)).slice(0, 3).forEach(c => o.push(c.id)); }
    if (s.caps) banners(s); return s;
  }
  // Somebody new goes straight into the team if there is room.
  function join(s, c) { const d = s.decks[s.deck]; if (d.length < teamMax(s) && !d.includes(c.id)) d.push(c.id); c.out = !d.includes(c.id); if (s.caps) banners(s); }
  // A team belongs to whoever leads it: choosing the other captain's team means that he takes over.
  function useDeck(s, n) { const m = mate(s); if (m && m.deck === n) { turnTo(s, 1 - s.cap); return s; } s.deck = n; return sync(s); }
  function best(s) { const m = mate(s), o = m ? s.decks[m.deck] : []; s.decks[s.deck] = s.roster.filter(c => !o.includes(c.id)).sort((a, b) => !!a.ko - !!b.ko || power(b) - power(a)).slice(0, teamMax(s)).map(c => c.id); return sync(s); }
  function put(s, c, instead = null) {      // into the team, out of it, or in place of another
    const d = s.decks[s.deck], i = d.indexOf(c.id); if (i >= 0) d.splice(i, 1); else if (instead) { const k = d.indexOf(instead.id); if (k < 0) return false; d[k] = c.id; } else if (d.length < teamMax(s)) d.push(c.id); else return false; sync(s); return true;
  }
  function squad(s) { return s.roster.filter(c => !c.ko && !c.out).slice(0, teamMax(s)); }

  // Step on a tile. Returns what happened there.
  function enter(s, i, r = Math.random) {
    frame(s); reveal(s, i);
    if (guarded(s, i)) {
      const v = packAt(s, i); if (v) return { fight: 'champion', rv: v === s.rival2 ? 1 : 0 };
      const k = siteAt(s, i); return { fight: k.type === 'event' ? 'nest' : k.type, site: k };
    }
    s.pos = i; const k = siteAt(s, i); if (!k) return null;
    if (k.type === 'pasture' && k.owner !== 0) { k.owner = 0; k.age = 1; claim(s); tally(s, 'pasture'); return { got: 'pasture', n: pasture(s) }; }
    if (k.type === 'fort' && k.owner !== 0) { k.owner = 0; k.age = 1; claim(s); return { got: 'fort' }; }
    if (k.type === 'spring') { const hurt = s.roster.some(c => c.hp < c.max); s.roster.forEach(c => { c.hp = c.max; c.ko = false; }); return hurt ? { got: 'spring' } : null; }
    if (k.type === 'event') return { event: k };
    if (k.type === 'mark') return k.been ? null : { mark: visit(s, k) };
    if (k.type === 'cache') {
      s.sites.splice(s.sites.indexOf(k), 1); tally(s, 'cache');
      const x = r(); if (isOpen(s, 'horn') && r() < .16) { s.horns = (s.horns || 0) + 1; return { got: 'horn', n: 1 }; } if (x < .4) { const n = Math.round(25 * plenty(s)); s.hay += n; return { got: 'hay', n }; } if (x < .7 && isOpen(s, 'stars')) { const n = Math.round(6 * shine(s)); s.dust += n; return { got: 'dust', n }; } s.snares += 2; return { got: 'snares', n: 2 };
    }
    return null;
  }
  function battleFor(s, what) {
    const foes = foesOf(s, what), q = chief(s), alpha = foes.some(c => c.alpha), walls = what.fight === 'castle' ? towers(s).length : 0;
    foes.forEach(c => { c.hp = Math.ceil(c.max * ((what.site && what.site.lone) || 1)); c.ko = false; });
    const kind = what.fight, k = kind === 'nest' && !alpha ? scale(s) : scale(s, warLvl(s)), boss = kind === 'castle' || kind === 'beast' ? s.boss : null, lp = LP[boss ? 'giant' : kind].slice(); lp[1] = (lp[1] + Math.min(6, s.region - 1)) * (1 + WALL * walls);
    const mine = squad(s), own = backing(s, mine);
    return newBattle({ kind, mine, foes, lp: [Math.round(lp[0] * own * (1 + .05 * built(s, 'wall'))), Math.round(lp[1] * k)], night: Math.round(2 * k), power: Math.round((kind === 'beast' ? 4 : 3) * k), biome: s.biome, boss, cap: kind === 'nest' ? alpha ? 8 : 5 : 8, plus: rank(q, 'start') + (gifted(q, 'gion') ? 1 : 0), net: [.5 + .1 * rank(q, 'net') + (gifted(q, 'mena') ? .1 : 0), gifted(q, 'mena') ? 1 : 2] });
  }
  /* The battle horn: a thing to be won. Blown before a fight, both sides fight on their own and the result is there at once. */
  // One horn is used up by it. Nothing is caught, because nobody throws a net.
  function blow(s, what, r = Math.random) { if (!s.horns) return null; s.horns--; return alone(battleFor(s, what), r); }
  function alone(b, r) { let n = 60; while (!b.over && n--) { startRound(b, r, [true, true]); if (!b.over) march(b); } if (!b.over) b.over = 'fled'; return b; }
  // how often this team would win such a fight, from a few trials with copies
  function outlook(s, what, n = 12, r = Math.random) { let w = 0; for (let i = 0; i < n; i++) { const b = battleFor(s, what); b.bench = b.bench.map(l => l.map(c => ({ ...c }))); if (alone(b, r).over === 'win') w++; } return w / n; }
  const shine = s => (1 + (s.region - 1) * .12) * lean(s), XP = { nest: 2, fort: 3, champion: 4, siege: 4, castle: 6, beast: 6 }, SPOILS = { nest: [10, 3], fort: [20, 5], champion: [25, 6], siege: [25, 6], castle: [60, 15], beast: [30, 12] };
  // Settle a finished battle on the map. Returns the summary for the player.
  // With `ask` a catch that finds no room waits in s.guests until the player has decided who goes.
  /* Places for creatures: twenty at first, and from the third region on more of them for hay. */
  const ROOM = [20, 50, 5], EXTEND = [150, 300, 500, 800, 1200, 1800], rooms = s => s.room || ROOM[0], extendCost = s => rooms(s) >= ROOM[1] ? null : EXTEND[(rooms(s) - ROOM[0]) / ROOM[2]], canExtend = s => extendCost(s) !== null && s.hay >= extendCost(s);
  function extend(s) { if (!canExtend(s)) return false; s.hay -= extendCost(s); s.room = rooms(s) + ROOM[2]; return true; }
  const hasRoom = s => s.roster.length + s.eggs.length < rooms(s);
  function admit(s, c) { s.roster.push(c); join(s, c); s.score += 5; return note(s, c); }
  function settle(s, what, b, r = Math.random, ask = false) {
    const res = { win: b.over === 'win', caught: [], notes: [], hay: 0, dust: 0 }; tally(s, 'through', b.through); tally(s, 'catch', b.caught.length); res.seen = Object.keys(b.woke).filter(k => !s.combos[k]); res.seen.forEach(k => { s.combos[k] = 1; });
    if (res.win) {
      s.wins++; s.score += 10 * s.region; tally(s, 'win'); if (!b.fell) tally(s, 'clean'); if (s.day && s.roster.some(c => c.sp === s.day.sp && b.fought.has(c.id))) tally(s, 'with');
      const q = chief(s), share = s.hunt && what.fight === 'nest' ? s.hunt.kind === 'treasure' ? HUNT.rich : HUNT.share : 1; res.hay = Math.round(SPOILS[what.fight][0] * plenty(s) * (1 + .15 * rank(q, 'gather')) * share); res.dust = Math.round(SPOILS[what.fight][1] * shine(s) * share * (1 + .15 * built(s, 'dust'))); s.hay += res.hay; s.dust += res.dust;
      if (what.fight === 'nest') { s.pos = what.site.i; if (what.site.type === 'event') { const w = what.site.d.win; s.sites.splice(s.sites.indexOf(what.site), 1); if (w) { s.dust += w; res.dust += w; } } else what.site.rest = REST; }
      if (what.fight === 'beast') {      // caught for good, or gone for this hunt and back at the next one
        const c = b.boss.c; s.pos = what.site.i; s.sites.splice(s.sites.indexOf(what.site), 1); s.boss = null; res.beast = b.caught.includes(c) ? 'got' : 'fled'; res.who = c; s.hunt.beast = res.beast; if (res.beast === 'got') { s.hunts.got[s.hunt.n] = 1; s.score += 30 * s.region; }
      }
      if (what.fight === 'fort') { what.site.owner = 0; what.site.age = 1; s.pos = what.site.i; claim(s); }
      if (what.fight === 'champion' || what.fight === 'siege') { const v = packOf(s, what); v.rest = 4; v.pos = RIVAL; v.foes = champion(s, r); }
      if (q) { res.xp = (what.site && what.site.type === 'event' ? 3 : XP[what.fight]) + (what.fight === 'castle' && s.boss ? 4 : 0); res.rose = learn(s, q, res.xp); if (gifted(q, 'curdin')) deck(s).forEach(c => { if (!c.ko) c.hp = Math.min(c.max, c.hp + Math.ceil(c.max * .25)); }); }
      if (what.fight === 'castle') {
        if (!s.back) s.score += 100 * s.region; else s.back.won = 1; res.region = true; if (s.goals) res.goals = cashGoals(s, r); if (isOpen(s, 'horn') && !s.back) { res.horns = s.boss ? 2 : 1; s.horns = (s.horns || 0) + res.horns; }
        if (s.boss && !s.trophies.some(q => q.n === s.region)) { const g = s.boss.c, e = giantEgg(s, r); s.score += 200 * s.region; s.trophies.push({ n: s.region, sp: g.sp, t: g.traits[1], hue: g.hue, look: g.look }); s.eggs.push({ c: e, left: 1, giant: true }); res.giant = true; }
      }
    } else {
      if (s.goals && b.over === 'loss') s.goals.lost++; if (what.fight === 'siege') res.lost = true;
      if (b.over === 'loss') { s.pos = HOME; res.nests = s.sites.filter(k => k.type === 'nest' && k.rest).length; s.sites.forEach(k => { if (k.type === 'nest' && k.rest) k.rest = 1; }); }
      s.steps = 0;
    }
    if (what.site && what.site.foes) what.site.foes = what.site.foes.filter(c => !b.caught.includes(c)); if (s.goals && b.caught.some(c => c.alpha)) { s.goals.alpha = 1; res.alpha = 1; } if (what.site && what.site.alpha && !what.site.foes.some(c => c.alpha)) delete what.site.alpha;
    if (s.hunt) s.hunt.caught += b.caught.length;
    for (const c of b.caught) if (hasRoom(s)) {   // a catch is kept even if the fight is lost
      const l = c.lvl; s.roster.push(tame(c)); if (c.lvl < l) res.tamed = true; const q = note(s, c); if (q) res.notes.push(q); res.caught.push(c); s.score += 5;
    } else if (ask) { (s.guests ||= []).push(tame(c)); res.waits = (res.waits || 0) + 1; } else { const v = freeValue(c); s.hay += v.hay; s.dust += v.dust; res.sold = (res.sold || 0) + 1; }
    return res;
  }
  const canBreed = (s, a, b) => !!a && !!b && a !== b && !a.ko && !b.ko && !a.cool && !b.cool && s.hay >= breedCost(s) && s.eggs.length < eggSlots(s) && hasRoom(s);
  /* Star dust over the egg: twice the chance that the young one is rarer. Later in the game there is more dust than the stars can use, and this gives it a purpose. */
  const GILDFROM = 6, gildCost = (s, a, b) => Math.round(60 * shine({ region: top(s) }) * (1 + Math.min(a.born, b.born)) / 5) * 5, canGild = (s, a, b) => top(s) >= GILDFROM && isOpen(s, 'stars') && isOpen(s, 'rise') && !!a && !!b && forecast(a, b, peak(top(s))).luck > 0;
  function breed(s, a, b, r = Math.random, gild = false) {
    if (!canBreed(s, a, b)) return null; const lift = gild && canGild(s, a, b) && s.dust >= gildCost(s, a, b) ? 2 : 1; if (lift > 1) s.dust -= gildCost(s, a, b);
    s.hay -= breedCost(s); a.cool = b.cool = 3; const e = { c: offspring(a, b, r, null, peak(top(s)), lift), left: hatchTime(s) }; s.eggs.push(e); tally(s, 'egg'); return e;
  }

  /* Three stars can be won in every region. The alpha is always one of them, the other two change. What was not reached when the castle falls is lost. */
  const GOALS = ['swift', 'proud', 'towers', 'alps'], SWIFT = [10, 12, 15], GOALFROM = 5;
  function setGoals(s, r) { const o = mixed(GOALS, r).filter(k => k !== s.lastGoal); s.lastGoal = o[0]; s.goals = { list: ['alpha', o[0], o[1]], by: s.turn - 1 + SWIFT[sizeAt(s.region)], lost: 0, alpha: 0 }; }
  function goalOk(s, k) {
    const g = s.goals, mine = t => { const l = s.sites.filter(q => q.type === t); return l.length > 0 && l.every(q => q.owner === 0); };
    return k === 'alpha' ? !!g.alpha : k === 'swift' ? s.turn <= g.by : k === 'proud' ? !g.lost : mine(k === 'towers' ? 'fort' : 'pasture');
  }
  const goalGone = (s, k) => !goalOk(s, k) && (k === 'swift' || k === 'proud' || (k === 'alpha' && !s.sites.some(q => q.alpha && !q.rest)));
  // One star brings hay, two also stardust, three also an egg.
  const starPay = s => ({ hay: Math.round(45 * plenty(s) / 5) * 5, dust: Math.round(34 * shine(s)) });
  function cashGoals(s, r) {
    // Every star of a region counts once: whoever comes back only gets what was still missing.
    if (!s.goals) return null; const got = s.goals.list.map(k => goalOk(s, k)), n = got.filter(Boolean).length, had = starsAt(s, s.region), fresh = Math.max(0, n - had), p = starPay(s), res = { list: s.goals.list.slice(), by: s.goals.by, got, n, fresh, hay: n > 0 && had < 1 ? p.hay : 0, dust: n > 1 && had < 2 ? p.dust : 0 };
    s.hay += res.hay; s.dust += res.dust; s.medals = (s.medals || 0) + fresh; (s.starred ||= {})[s.region] = Math.max(n, had); if (n > 2 && had < 3) { s.triples = (s.triples || 0) + 1; res.egg = feastEgg(s, r, s.region < 15 ? 3 : r() < .3 ? 4 : 3); s.eggs.push({ c: res.egg, left: 1, giant: true }); } s.score += 20 * fresh * s.region; delete s.goals; return res;
  }

  const starsAt = (s, n) => (s.starred && s.starred[n]) || 0, purseOf = s => Math.max(0, (s.medals || 0) - (s.spent || 0));
  /* The star shop: improvements that stay for good, and hunts of a special kind. */
  const SHOP = { hay: [2, 3, 5], dust: [2, 3, 5], nets: [2, 3, 5], wall: [3, 5, 8], track: [4, 7] }, SPECIAL = { treasure: 2, rare: 3, king: 5 };
  const built = (s, k) => (s.shop && s.shop[k]) || 0, shopCost = (s, k) => SHOP[k][built(s, k)] || 0, canBuy = (s, k) => shopCost(s, k) > 0 && purseOf(s) >= shopCost(s, k) && (k !== 'track' || !!s.hunts);
  function buy(s, k) { if (!canBuy(s, k)) return false; s.spent = (s.spent || 0) + shopCost(s, k); (s.shop ||= {})[k] = built(s, k) + 1; if (k === 'track') s.hunts.tracks++; return true; }
  const maxTracks = s => HUNT.tracks + built(s, 'track'), huntDays = s => HUNT.days + (s.hunt && s.hunt.kind === 'rare' ? 1 : 0);

  /* The game opens step by step: each part shows itself when it is needed, and not before. What was open once stays open, in new games too. */
  const GATES = {
    stars: s => s.roster.some(c => c.lvl >= EVO),                                            // evolution and stars, once somebody reaches their first ceiling
    book: s => s.region > 1,                                                                 // creature book and three teams
    rise: s => s.region > 2 || Object.values(s.combos || {}).includes(2),                    // rarity and combinations
    arena: s => s.region > 3,                                                                // the arena with its leagues
    captain: s => s.region > 2,                                                              // a captain with a gift and improvements
    horn: s => s.region > 7,                                                                 // battles that are over at once
    mate: s => s.region > 11 && !!s.caps,                                                    // a second captain
    alpha: s => s.region >= ALPHA.from,                                                      // a leader in one nest of every map
    tower: s => s.region > 4,                                                                // towers guard the castle, and troops get stronger
    goals: s => s.region > GOALFROM,                                                         // three stars per region
    hunt: s => s.region > 3 || (s.region > 2 && s.turn > 2),                                 // hunting grounds in the lands already won
  }, isOpen = (s, k) => !!(s.open && s.open[k]), ripe = s => s.hunt || s.back ? [] : Object.keys(GATES).filter(k => !isOpen(s, k) && GATES[k](s));
  function unlock(s, k) { (s.open ||= {})[k] = 1; if (k === 'arena') openArena(s); if (k === 'horn') s.horns = (s.horns || 0) + 2; if (k === 'alpha' && !alphaNest(s)) crown(s, Math.random); if (k === 'goals' && !s.goals) setGoals(s, Math.random); if (k === 'hunt') s.hunts ??= { tracks: HUNT.tracks, next: HUNT.every, got: {} }; }

  /* ---------- hunting grounds ----------
     Every region that was won stays open for hunting: its land becomes a hunting ground, and a beast of its own moves in there. A hunt takes a fresh track and lasts three days
     on a small map of its own: a camp, nests that are full of the species the player is after, and the lair of the beast. The region waits meanwhile, kept whole in `s.away`. */
  const HUNT = { days: 3, tracks: 2, every: 6, nets: 3, weak: .5, share: .5, rich: 2 }, CAMP = [{ type: 'camp', owner: 0 }, { type: 'beast', owner: -1 }];
  const TRAIL = [['nest', .7, .875, { tier: 1 }], ['nest', .4, .65, { tier: 2 }], ['nest', .25, .5, { tier: 2 }], ['spring', .4, .75], ['mark', .2, .65], ['cache', .5, .9, {}, 1], ['cache', .2, .5, {}, 1]];
  const RICHES = [['cache', .55, .9, {}, 1], ['cache', .3, .7, {}, 1], ['cache', .1, .5, {}, 1]];
  // the lands won so far, each with the numbers of the regions it was
  const grounds = s => { const o = {}; for (let n = 1; n < top(s); n++) (o[biomeAt(s.world, n)] ||= []).push(n); return o; };
  // For the hunt of kings even a beast that was caught already comes back.
  const prey = (s, land, kind) => (grounds(s)[land] || []).filter(n => !s.hunts.got[n]).pop() || (kind === 'king' && (grounds(s)[land] || []).slice().pop()) || 0, beastRare = (s, n) => Math.max(n < 4 ? 2 : n < 8 ? 3 : n % GIANT === 0 || rnd(s.world * 7 + n * 389)() < .4 ? 4 : 3, peak(s.region) - 1);
  // Always the same beast for the same region. Where a giant was beaten, it is that giant, come back.
  const FIRST = { ice: ['zaghare', 'firncat'], moor: ['bogtoad', 'spitnewt', 'weaver'] }, FIRSTC = 22;
  function beastOf(s, n, kind) {
    const r = rnd(s.world * 5 + n * 733), land = biomeAt(s.world, n), nth = (grounds({ world: s.world, region: n })[land] || []).length, won = (s.trophies || []).find(q => q.n === n), g = n % GIANT ? null : won ? { sp: won.sp, traits: [SPECIES[won.sp].trait, won.t], hue: won.hue, look: { p: 'runes', w: 1.04, z: 1, ...won.look } } : giantAt(s.world, n).c, sp = g ? g.sp : pick((!nth && FIRST[land]) || NATIVE[land], r), c = make(sp, r, Math.min(100, warLvl(s) + 2), true), f = folk(s.world + n * 57 + 3)[sp];
    if (g) { c.traits = g.traits.slice(); c.hue = g.hue.slice(); c.look = { ...g.look, m: g.look.m.slice() }; }
    else { const q = pick(Object.keys(COMBOS).slice(0, [FIRSTC, 30][nth] || 99).filter(k => COMBOS[k].includes(c.traits[0])), r); c.traits.push(COMBOS[q].find(t => t !== c.traits[0])); c.hue = f.hue.slice(); c.look = { h: KINDS.find(k => SPECIES[k].trait === c.traits[1]), p: 'plain', m: f.m.slice(), w: 1.04, z: 1 }; mutateFur(c, r); c.nick = [land, nth]; }
    c.look.z = 1.14; c.cost = costOf(c); setRare(c, Math.max(beastRare(s, n), kind === 'king' ? s.region < DAWN[4] ? 3 : 4 : 0)); c.wild += ALPHA.lift; c.alpha = c.den = 1; fit(c); c.hp = c.max; return c;
  }
  const beastKind = (s, n) => n % GIANT ? BLOWS[(s.world + n) % BLOWS.length] : giantAt(s.world, n).kind;
  const canHunt = (s, land, sp, kind) => !s.hunt && !s.back && !!s.hunts && (kind ? purseOf(s) >= SPECIAL[kind] : s.hunts.tracks > 0) && !!grounds(s)[land] && NATIVE[land].includes(sp) && s.decks[s.deck].length > 0;
  function trackNest(s, k, r) {
    const { land, sp } = s.hunt, lvl = foeLvl(s) + (k.tier > 1 ? 1 + (warLvl(s) - foeLvl(s) >> 1) : 0), all = [0, 6, 8, 11][k.tier] + Math.min(5, s.region - 1) * 2, cost = SPECIES[sp].cost, n = Math.max(1, Math.min(k.tier + 1, Math.floor(all / cost))), left = all - n * cost;
    k.foes = [...Array.from({ length: n }, () => make(sp, r, lvl, true)), ...(left > 0 ? squadFor(left, NATIVE[land], lvl, r, true, SQUAD - n) : [])]; k.rest = 0;
    k.foes.forEach(c => { const q = rollRare(Math.min(3, k.tier + (grounds(s)[land].length > 1 ? 1 : 0)), r, s.region); setRare(c, s.hunt.kind === 'rare' ? Math.max(q, Math.min(peak(s.region), q + 1)) : q); c.hp = c.max; dress(c, wildSeed(s, r), r); if (c.born >= 3) mutate(c, r); });
  }
  const rested = s => s.roster.forEach(c => { c.hp = c.max; c.ko = false; });
  // The region as it stands, put aside for the time of a hunt or of a journey back.
  function setAside(s) {
    stow(s); const { size, tiles, sites, known, land: own, turn, biome, boss, goals, rival, rival2, pos, steps } = s; s.away = { size, tiles, sites, known, land: own, turn, biome, boss, goals, rival, rival2, pos, steps, posts: (s.caps || []).map(c => [c.pos, c.steps]) };
  }
  function fetchBack(s) {
    const { posts, ...was } = s.away; delete s.away; for (const k in was) if (was[k] === undefined) delete s[k]; else s[k] = was[k]; if (!was.goals) delete s.goals;
    (s.caps || []).forEach((c, n) => { if (posts[n]) [c.pos, c.steps] = posts[n]; }); const c = chief(s); if (c) { s.pos = c.pos; s.steps = c.steps; } frame(s);
  }
  function startHunt(s, land, sp, r = Math.random, kind = null) {
    if (!canHunt(s, land, sp, kind)) return false; const n = prey(s, land, kind); setAside(s); if (kind) s.spent = (s.spent || 0) + SPECIAL[kind]; else s.hunts.tracks--; s.snares += built(s, 'nets');
    s.hunt = { land, sp, n, caught: 0, beast: null, ...(kind ? { kind } : {}) }; s.size = SIZES[0]; frame(s); s.known = null; s.turn = 1; s.biome = land; s.rival = s.rival2 = null; delete s.goals; s.boss = n ? { c: beastOf(s, n, kind), kind: beastKind(s, n) } : null;
    Object.assign(s, genMap(s.region, r, 0, kind === 'treasure' ? [...TRAIL, ...RICHES] : TRAIL, n ? CAMP : [CAMP[0], { type: 'nest', tier: 3, owner: -1 }]));
    s.sites.forEach(k => { if (k.type === 'nest') trackNest(s, k, r); if (k.type === 'beast') { k.foes = squadFor(12 + Math.min(12, s.region), [...NATIVE[land], ...POOLS[2]], Math.min(100, warLvl(s) + 1), r, true, s.region < 5 ? 5 : SQUAD); k.foes.forEach(c => { setRare(c, rollRare(2, r, s.region)); c.wild += s.region < 4 ? 1 : Math.min(10, 1 + Math.round(s.region / 2)); fit(c); c.hp = c.max; dress(c, wildSeed(s, r), r); }); } });
    s.pos = HOME; s.steps = stepsOf(s); const m = mate(s); if (m) { m.pos = HOME; m.steps = stepsOf(s, m); } rested(s); claim(s); return true;
  }
  // The night of a hunt: everybody rests, in the camp completely. After the last day the hunt is over.
  function huntDay(s) {
    if (s.turn >= huntDays(s)) return true; frame(s); s.turn++; s.steps = stepsOf(s); const m = mate(s); if (m) m.steps = stepsOf(s, m);
    for (const c of s.roster) { const q = m && leads(s, c) === m ? m : chief(s); if ((q === m && m ? m.pos : s.pos) === HOME) { c.hp = c.max; c.ko = false; } else { c.hp = Math.min(c.max, c.hp + Math.ceil(c.max * (.1 + .1 * rank(q, 'medic')) * (c.rare ? 1.5 : 1))); if (c.ko && c.hp * 2 >= c.max) c.ko = false; } }
    return false;
  }
  // Back to the region, which stands as it was left.
  function endHunt(s) {
    if (!s.hunt) return null; const log = s.hunt; delete s.hunt; fetchBack(s); rested(s); return log;
  }
  /* ---------- playing a region again ----------
     Land, giant and the strength of everybody there are those of that region; the map is drawn anew. The own region waits meanwhile in `s.away`, and `s.back` knows its number.
     Whoever turns round early has to end a turn at home before setting out again. */
  const canBack = (s, n) => !s.hunt && !s.back && !s.weary && !s.fight && n > 0 && n < s.region && s.decks[s.deck].length > 0;
  function startBack(s, n, r = Math.random) { if (!canBack(s, n)) return false; setAside(s); s.back = { from: s.region, n }; s.region = n - 1; nextRegion(s, r); return true; }
  function endBack(s) { if (!s.back) return null; const log = s.back; delete s.back; s.region = log.from; fetchBack(s); if (log.won) rested(s); else s.weary = 1; return log; }
  function track(s) { const h = s.hunts; if (!h || h.tracks >= maxTracks(s)) return false; if (--h.next > 0) return false; h.tracks++; h.next = HUNT.every; return true; }

  /* The arena: a season lasts 15 turns, one fight every 3 turns, so five fights against five of the seven other teams.
     These teams are made up by the game from a seed. The first three move up a league, nobody moves down. Nothing that happens here hurts the creatures on the map. */
  const LEAGUE = [3, 6, 10, 15, 21, 28, 36, 46, 58, 72], EVERY = 3, BOUTS = 5, SEASON = EVERY * BOUTS, RIVALS = 7, RISERS = 3, MEET = [2, 3, 5, 6, 7];
  const leagueLvl = a => Math.min(100, LEAGUE[a.lg] + (a.crown || 0) * 3), meanLvl = list => list.reduce((n, c) => n + c.lvl, 0) / (list.length || 1);
  /* Every season has a rule of its own, for both sides. The first season is free.
     small  four creatures at most           single  every ability only once in a team
     low    nobody above rare                light   nobody who costs more than 3 energy
     Whoever is asked for creatures that nobody raises gets help: with `low` and `light` all of the player's fight at the level of the league. */
  const CLUBRULES = ['small', 'low', 'single', 'light'], ruleOf = a => (a && a.rule) || null, lifts = a => ['low', 'light'].includes(ruleOf(a)), arenaMax = a => ruleOf(a) === 'small' ? 4 : SQUAD;
  const allowed = (a, c) => ruleOf(a) === 'low' ? c.rare < 3 : ruleOf(a) === 'light' ? c.cost < 4 : true;
  const fitsIn = (a, team, c) => team.length < arenaMax(a) && allowed(a, c) && !(ruleOf(a) === 'single' && team.some(q => q.traits.some(t => c.traits.includes(t))));
  function raised(a, c) {      // how somebody of the player's enters the arena: rested, without a banner, and lifted if the rule says so
    const q = { ...c, flag: undefined, ko: false, up: { ...c.up } }; if (lifts(a)) { const l = leagueLvl(a), n = c.lvl > 1 ? c.up.atk / (c.lvl - 1) : .5; q.lvl = l; q.up = { atk: Math.round((l - 1) * n), hp: l - 1 - Math.round((l - 1) * n) }; q.star = starFor(l); if (l >= EVO && !q.evo) q.evo = 'body'; } fit(q); q.hp = q.max; return q;
  }
  function arenaBest(s) { const a = s.arena, team = []; s.roster.map(c => [c, power(raised(a, c))]).sort((p, q) => q[1] - p[1]).forEach(([c]) => { if (fitsIn(a, team, c)) team.push(c); }); return team; }
  // The team for the arena. Without a rule it is the team in use, otherwise a list of its own.
  function arenaTeam(s) {
    const a = s.arena; if (!ruleOf(a)) return (deck(s).length ? deck(s) : s.roster).slice(0, SQUAD); const team = []; (a.team || []).forEach(id => { const c = s.roster.find(q => q.id === id); if (c && fitsIn(a, team, c)) team.push(c); }); return team.length || a.team ? team : arenaBest(s);
  }
  // the i-th of the other teams, weaker ones first: its level, and who fights for it
  const SKILL = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6], rivalLvl = (a, i) => Math.max(1, Math.min(100, Math.round(leagueLvl(a) * (1 + (i - (ruleOf(a) === 'low' ? 6 : lifts(a) ? 4.5 : 3)) * .05))));
  function ghosts(a, i) {
    const r = rnd(a.seed + i * 7907), l = rivalLvl(a, i), out = [], n0 = ruleOf(a) ? arenaMax(a) : SQUAD, g = Math.max(0, SKILL[a.lg] + (i > 5 ? 1 : 0) - (i < 3 ? 1 : 0)); let sum = 0;
    for (const sp of mixed(KINDS, r)) { if (out.length === n0 - (ruleOf(a) === 'low' ? 1 : 0)) break; if (sum + SPECIES[sp].cost > 14 + out.length + 1 || (ruleOf(a) === 'light' && SPECIES[sp].cost > 3)) continue; sum += SPECIES[sp].cost; out.push(make(sp, r, Math.max(1, l + ri(-1, 1, r)))); }
    out.forEach(c => { const n = ruleOf(a) === 'low' ? (r() < .5 ? 1 : 0) + (i > 4 && r() < .6 ? 1 : 0) : Math.max(c.rare, g - (r() < .35 ? 1 : 0)); if (n !== c.rare) setTier(c, n); });
    // Pairs that are awake need epic ones, so with `low` there are only second abilities.
    const free = c => TRAITS.filter(t => t !== c.traits[0] && !comboFor(t, c.traits[0]) && !(ruleOf(a) === 'single' && out.some(q => q.traits.includes(t))) && costOf({ ...c, traits: [c.traits[0], t] }) <= (ruleOf(a) === 'light' ? 3 : 6));
    if (a.lg > 0) out.forEach((c, n) => { if (r() < .35 && n && free(c).length) { c.traits.push(pick(free(c), r)); c.cost = costOf(c); } });
    if (ruleOf(a) !== 'low') for (let n = 0, z = a.lg > 6 ? 3 : a.lg > 3 ? 2 : 1; n < Math.min(out.length, z); n++) { const c = out[n], was = [c.traits.slice(), c.rare, c.look.h]; lead(c, r); if ((ruleOf(a) === 'single' && out.some(q => q !== c && q.traits.some(t => c.traits.includes(t)))) || (ruleOf(a) === 'light' && c.cost > 3)) { c.traits = was[0]; setTier(c, was[1]); c.look.h = was[2]; } }
    return out.map(c => { dress(c, a.seed + i * 31, r); if (c.traits[1] && r() < .7) c.look.h = KINDS.find(q => SPECIES[q].trait === c.traits[1]); c.hp = c.max; return c; });
  }
  function newSeason(s, r) { const a = s.arena; a.n = (a.n || 0) + 1; a.seed = 1 + Math.floor(r() * 1e9); a.t = 0; a.log = []; a.won = Array(RIVALS + 1).fill(0); a.lands = mixed(BIOMES, r).slice(0, BOUTS); const o = mixed([...Array(24).keys()], r); a.names = o.slice(0, RIVALS); a.rule = a.n > 1 ? pick(CLUBRULES.filter(k => k !== a.was), r) : null; if (a.rule) a.was = a.rule; delete a.team; }
  // The first league fits the team, so that strong players need not climb from the bottom.
  function openArena(s, r = Math.random) { if (s.arena) return s.arena; const l = meanLvl(s.roster.slice().sort((a, b) => power(b) - power(a)).slice(0, SQUAD)); s.arena = { lg: Math.max(0, LEAGUE.filter(q => q <= l).length - 1), crown: 0, cups: 0 }; newSeason(s, r); return s.arena; }
  const bout = a => Math.min(BOUTS - 1, Math.floor(a.t / EVERY)), arenaReady = s => !!s.arena && s.arena.log.length <= Math.floor(s.arena.t / EVERY), arenaWait = s => EVERY - s.arena.t % EVERY, foeAt = a => MEET[Math.min(BOUTS - 1, a.log.length)];
  // One round of the league: the own result (1 won, 0 lost, -1 not turned up), and three more fights that are only reckoned
  function playBout(s, own, r) {
    const a = s.arena, f = foeAt(a), rest = mixed([1, 2, 3, 4, 5, 6, 7].filter(i => i !== f), r); a.won[own === 1 ? 0 : f]++; a.log.push(own);
    for (let n = 0; n < rest.length; n += 2) { const [p, q] = [rest[n], rest[n + 1]]; a.won[r() < 1 / (1 + Math.exp((q - p) * .28)) ? p : q]++; }
  }
  // who stands where: 0 is the player, who comes first when the wins are equal
  const table = a => [...Array(RIVALS + 1).keys()].sort((p, q) => a.won[q] - a.won[p] || (p ? q ? q - p : 1 : -1)), rankOf = a => table(a).indexOf(0) + 1;
  const purse = (lg, n) => ({ hay: Math.round([120, 85, 60, 35, 30, 20, 20, 20][n - 1] * (1 + lg * .9) / 5) * 5, dust: Math.round([24, 17, 12, 7, 6, 4, 4, 4][n - 1] * (1 + lg * .6)) }), boutPay = lg => ({ hay: Math.round(15 * (1 + lg * .9)), dust: Math.round(3 * (1 + lg * .6)) });
  function arenaBattle(s) {
    const a = s.arena, mine = arenaTeam(s).map(c => raised(a, c)), foes = ghosts(a, foeAt(a)), lp = list => Math.round(12 * might(meanLvl(list), list.reduce((n, c) => n + c.star + c.rare, 0) / list.length)), k = Math.min(lp(mine), lp(foes)) / 12;
    return newBattle({ kind: 'arena', mine, foes, lp: [lp(mine), lp(foes)], night: Math.round(2 * k), power: Math.round(3 * k), biome: a.lands[Math.min(BOUTS - 1, a.log.length)] });
  }
  function settleArena(s, b, r = Math.random) {
    const a = s.arena, res = { win: b.over === 'win', hay: 0, dust: 0, was: rankOf(a), seen: Object.keys(b.woke).filter(k => !s.combos[k]) }; res.seen.forEach(k => { s.combos[k] = 1; });
    playBout(s, res.win ? 1 : 0, r); res.rank = rankOf(a); if (res.win) { const p = boutPay(a.lg); res.hay = p.hay; res.dust = p.dust; s.hay += p.hay; s.dust += p.dust; s.score += 10 * (a.lg + 1); tally(s, 'win'); } return res;
  }
  // Another turn has passed. Whoever did not turn up has lost that fight. After fifteen turns there are prizes, and the next season begins.
  function arenaTurn(s, r = Math.random) {
    const a = s.arena; a.t++; while (a.log.length < Math.floor(a.t / EVERY)) playBout(s, -1, r); if (a.t < SEASON) return null;
    const rank = rankOf(a), shown = a.log.some(q => q >= 0), p = shown ? purse(a.lg, rank) : { hay: 0, dust: 0 }, res = { ...p, rank, lg: a.lg, wins: a.won[0], shown, up: 0, order: table(a), won: a.won.slice(), names: a.names.slice(), seed: a.seed, crown: a.crown, rule: a.rule || null };
    s.hay += p.hay; s.dust += p.dust; if (rank === 1 && shown) { a.cups++; s.score += 100 * (a.lg + 1); const n = a.lg < 3 ? 2 : a.lg < 7 ? 3 : r() < .3 ? 4 : 3; res.egg = feastEgg(s, r, n); s.eggs.push({ c: res.egg, left: 1, giant: true }); }
    if (rank <= RISERS && shown) { if (a.lg < LEAGUE.length - 1) { a.lg++; res.up = 1; const l = meanLvl(deck(s)); if (a.won[0] === BOUTS && a.lg < LEAGUE.length - 1 && LEAGUE[a.lg + 1] <= l) { a.lg++; res.up = 2; } } else if (rank === 1) a.crown++; }
    if (shown && rank <= RISERS && isOpen(s, 'horn')) { res.horns = rank === 1 ? 2 : 1; s.horns = (s.horns || 0) + res.horns; }
    newSeason(s, r); return res;
  }

  /* The task of the day. It stays until it is done, the next one comes on another day, and a missed day costs nothing.
     Every task done is a bell; seven bells, whenever they are won, bring a feast egg with something the book still lacks. */
  const TASKS = { win: 4, catch: 2, egg: 2, pasture: 2, feed: 5, through: 10, clean: 2, cache: 2, with: 3 }, BELLS = 7;
  const dayReward = s => ({ hay: Math.round(45 * plenty(s) / 5) * 5, dust: Math.round(16 * shine(s)) });
  function daily(s, today) {
    if (s.day && !(s.day.took && s.day.n !== today)) return s.day; const r = rnd(s.world + today * 7919), last = s.day && s.day.kind, team = squad(s);
    const kind = pick(Object.keys(TASKS).filter(k => k !== last && (k !== 'with' || team.length)), r); return s.day = { n: today, kind, goal: TASKS[kind], got: 0, took: false, ...(kind === 'with' ? { sp: pick(team, r).sp } : {}) };
  }
  const dayDone = s => !!s.day && !s.day.took && s.day.got >= s.day.goal;
  function tally(s, kind, n = 1) { const d = s.day; if (d && d.kind === kind && !d.took) d.got = Math.min(d.goal, d.got + n); }
  function takeDay(s, today, r = Math.random) {
    if (!dayDone(s)) return null; const w = dayReward(s); s.day.took = true; s.day.n = today; s.hay += w.hay; s.dust += w.dust; s.bells = (s.bells || 0) + 1; if (s.bells % BELLS === 0) { w.egg = feastEgg(s, r); s.eggs.push({ c: w.egg, left: 1, giant: true }); } if (isOpen(s, 'horn')) { w.horns = 1; s.horns = (s.horns || 0) + 1; } return w;
  }
  function feastEgg(s, r, rare = 3) {
    const lack = KINDS.flatMap(sp => slots(sp).filter(k => k !== '-' && !(s.book[sp] && s.book[sp][k])).map(k => [sp, k])), [sp, k] = lack.length ? pick(lack, r) : [pick(KINDS, r), null], c = dress(make(sp, r), s.world, r), T = squad(s), n = T.length || 1;
    if (k) { c.traits.push(k); if (r() < .6) c.look.h = KINDS.find(q => SPECIES[q].trait === k); } c.star = Math.floor(T.reduce((a, q) => a + q.star, 0) / n / 2); c.lvl = Math.min(cap(c.star), Math.max(1, Math.floor(T.reduce((a, q) => a + q.lvl, 0) / n))); c.up = { hp: Math.ceil((c.lvl - 1) / 2), atk: Math.floor((c.lvl - 1) / 2) }; setRare(c, rare); c.hp = c.max; return c;
  }

  /* ---------- events ----------
     Each one asks for a decision. The numbers say from which region on it can happen. What it holds is settled when the map is made. */
  const EVENTS = { trader: 3, shrine: 3, slide: 3, stray: 3, feast: 4, ruin: 4, trail: 5, hermit: 6 };
  const lone = (s, r, more, rare) => { const sp = pick(KINDS, r), c = dress(make(sp, r, Math.min(100, foeLvl(s) + more), true), wildSeed(s, r), r); setRare(c, rare); if (rare > 2) mutate(c, r); c.hp = c.max; return c; };
  function prepare(s, k, r) {
    const d = k.d = {}, p = plenty(s), z = shine(s), five = n => Math.max(5, Math.round(n / 5) * 5);
    if (k.ev === 'trader') Object.assign(d, { nets: five(price(s, 32)), swap: five(60 * p), dust: Math.round(16 * z), egg: Math.round(26 * z), horn: five(70 * p) });
    if (k.ev === 'shrine') Object.assign(d, { dust: Math.round(26 * z) });
    if (k.ev === 'slide') Object.assign(d, { hay: five(45 * p), dust: Math.round(12 * z) });
    if (k.ev === 'stray') { d.c = lone(s, r, 0, Math.min(peak(s.region), (x => x < .06 ? 3 : x < .22 ? 2 : x < .55 ? 1 : 0)(r()))); d.hay = five(40 * p); d.dust = Math.round(8 * z); }
    if (k.ev === 'feast') d.hay = five(30 * p);
    if (k.ev === 'ruin') Object.assign(d, { sure: Math.round(12 * z), dust: Math.round(42 * z), wake: r() < .42 });
    if (k.ev === 'trail') { d.c = lone(s, r, 2, Math.min(peak(s.region), r() < .07 ? 4 : r() < (s.region < 7 ? .25 : .5) ? 3 : 2)); d.bait = five(30 * p); d.dust = Math.round(18 * z); }
    if (k.ev === 'hermit') { d.t = pick(TRAITS, r); d.cost = Math.round(24 * z); d.dust = Math.round(8 * z); }
  }
  const pupils = (s, k) => s.roster.filter(c => c.traits[0] !== k.d.t && c.traits[1] !== k.d.t);
  // what can be done here: the id of each choice, what it costs, and whether it is possible right now
  function choices(s, k) {
    const d = k.d, hay = n => ({ hay: n, can: s.hay >= n }), dust = n => ({ dust: n, can: s.dust >= n }), yes = { can: true };
    return {
      trader: () => [{ id: 'nets', ...hay(d.nets) }, { id: 'egg', ...dust(d.egg) }, isOpen(s, 'horn') && d.horn ? { id: 'horn', ...hay(d.horn) } : { id: 'swap', ...hay(d.swap) }], shrine: () => [{ id: 'grow', ...yes }, { id: 'dust', ...yes }],
      slide: () => [{ id: 'dig', can: s.roster.some(c => has(c, 'burrow')) }, { id: 'shovel', can: s.steps > 0 }], stray: () => [{ id: 'keep', can: hasRoom(s) }, { id: 'home', ...yes }], feast: () => [{ id: 'parade', ...yes }, { id: 'rest', ...yes }],
      ruin: () => [{ id: 'deep', ...yes }, { id: 'look', ...yes }], trail: () => [{ id: 'track', can: squad(s).length > 0 }, { id: 'bait', hay: d.bait, can: s.hay >= d.bait && squad(s).length > 0 }], hermit: () => [{ id: 'learn', dust: d.cost, can: s.dust >= d.cost && pupils(s, k).length > 0 }, { id: 'map', ...yes }],
    }[k.ev]();
  }
  const prettiest = s => s.roster.slice().sort((a, b) => b.rare - a.rare || b.star - a.star || power(b) - power(a))[0];
  // Returns what came of it: hay, dust, nets, a creature, an egg, or a fight.
  function choose(s, k, id, who = null, r = Math.random) {
    const c = choices(s, k).find(q => q.id === id); if (!c || !c.can) return null; const d = k.d, res = { id }, hay = n => { s.hay += n; res.hay = n; }, dust = n => { s.dust += n; res.dust = n; }; s.hay -= c.hay || 0; s.dust -= c.dust || 0;
    if (id === 'nets') { s.snares += 3; res.nets = 3; }
    if (id === 'egg') { const o = KINDS.filter(sp => rooted(sp) && homeOf(sp) !== s.biome), e = dress(make(pick(o, r), r), s.world + 7 * s.region, r), T = squad(s), l = T.reduce((n, q) => n + q.lvl, 0) / (T.length || 1); e.star = Math.floor(T.reduce((n, q) => n + q.star, 0) / (T.length || 1) / 2); e.lvl = Math.min(cap(e.star), Math.max(1, Math.floor(l * .8))); e.up = { hp: Math.ceil((e.lvl - 1) / 2), atk: Math.floor((e.lvl - 1) / 2) }; setRare(e, Math.min(peak(s.region), r() < .25 ? 3 : 2)); e.hp = e.max; s.eggs.push({ c: e, left: 2, giant: true }); res.egg = e; }
    if (id === 'horn') { s.horns = (s.horns || 0) + 1; res.horns = 1; }
    if (id === 'swap') dust(d.dust);
    if (id === 'grow') { res.up = squad(s).filter(q => q.lvl < cap(q.star)).sort((a, b) => a.lvl - b.lvl).slice(0, 3); res.up.forEach(q => { q.lvl++; q.up[q.up.atk < q.up.hp ? 'atk' : 'hp']++; fit(q); }); s.roster.forEach(q => { q.hp = q.max; q.ko = false; }); }
    if (id === 'dust') dust(d.dust);
    if (id === 'dig' || id === 'shovel') { hay(d.hay); dust(d.dust); s.snares++; res.nets = 1; if (id === 'shovel') s.steps = 0; }
    if (id === 'keep') { res.note = admit(s, tame(d.c)); res.c = d.c; }
    if (id === 'home') { hay(d.hay); dust(d.dust); }
    if (id === 'parade') { res.c = prettiest(s); hay(d.hay * (1 + res.c.rare)); }
    if (id === 'rest') { s.roster.forEach(q => { q.hp = q.max; q.ko = false; q.cool = 0; }); s.eggs.forEach(q => { q.left = Math.max(1, q.left - 1); }); }
    if (id === 'look') dust(d.sure);
    if (id === 'deep') { if (d.wake) { k.foes = squadFor(8 + Math.min(6, s.region), POOLS[1], foeLvl(s), r, true).map(q => { setRare(q, rollRare(2, r, s.region)); q.hp = q.max; return dress(q, wildSeed(s, r), r); }); d.win = d.dust; res.fight = true; return res; } dust(d.dust); }
    if (id === 'track' || id === 'bait') { if (id === 'bait') d.c.hp = Math.ceil(d.c.max * .55); k.foes = [d.c]; d.win = d.dust; k.lone = id === 'bait' ? .55 : 1; res.fight = true; return res; }
    if (id === 'learn') { if (!who || !pupils(s, k).includes(who)) { s.dust += d.cost; return null; } who.traits = [who.traits[0], d.t]; who.cost = costOf(who); fit(who); res.c = who; res.note = note(s, who); }
    if (id === 'map') { if (s.known) s.known = s.known.map(() => 1); dust(d.dust); }
    s.sites.splice(s.sites.indexOf(k), 1); return res;
  }
  // The landmark of a land gives something once, and a wide view.
  const GIFTS = { alp: 'heal', ice: 'dust', moor: 'nets', night: 'eggs', storm: 'steps', scree: 'hay' };
  function visit(s, k) {
    k.been = 1; reveal(s, k.i, 5); const g = GIFTS[s.biome] || 'dust', res = { gift: g }; if (g === 'heal') s.roster.forEach(c => { c.hp = c.max; c.ko = false; c.cool = 0; }); if (g === 'dust') s.dust += res.n = Math.round(16 * shine(s)); if (g === 'hay') s.hay += res.n = Math.round(50 * plenty(s) / 5) * 5; if (g === 'nets') s.snares += res.n = 3; if (g === 'steps') s.steps += res.n = 4; if (g === 'eggs') s.eggs.forEach(q => { q.left = Math.max(1, q.left - 1); }); if (g === 'eggs' && !s.eggs.length) s.dust += res.n = Math.round(12 * shine(s)); return res;
  }

  // The rival's march and everything that grows overnight.
  function endTurn(s, r = Math.random) {
    frame(s);
    const news = { hay: income(s), hatched: [], notes: [], lost: [], nests: [], fight: null, path: null, season: null };
    if (!s.back) delete s.weary; s.hay += news.hay; s.turn++; s.steps = stepsOf(s); const second = mate(s); if (second) second.steps = stepsOf(s, second);
    // Everybody rests where their captain stands. Whoever has no captain is with the one in charge.
    for (const c of s.roster) {
      const q = second && leads(s, c) === second ? second : chief(s), pos = q === second && second ? second.pos : s.pos, home = pos === HOME, own = s.land[pos] === 0;
      if (home) { c.hp = c.max; c.ko = false; } else { c.hp = Math.min(c.max, c.hp + Math.ceil(c.max * ((own ? .3 : .1) + .1 * rank(q, 'medic')) * (c.rare ? 1.5 : 1))); if (c.ko && c.hp * 2 >= c.max) c.ko = false; }
      if (c.cool) c.cool--;
    }
    s.eggs.forEach(e => e.left--);
    s.eggs.filter(e => e.left <= 0).forEach(e => { s.roster.push(e.c); news.hatched.push(e.c); const q = note(s, e.c); if (q) news.notes.push(q); });
    s.eggs = s.eggs.filter(e => e.left > 0);
    for (const k of s.sites) { if (k.age) k.age++; if (k.type === 'nest' && k.rest && !--k.rest) { stockNest(s, k, r); news.nests.push(k.i); } }
    if (s.arena) news.season = arenaTurn(s, r); news.track = track(s);
    let taken = null; news.paths = [];
    for (const v of packs(s)) {
      if (v.rest) { v.rest--; continue; } if (news.fight) break;
      const goals = s.sites.filter(k => k.owner !== 1 && (k.type === 'pasture' || k.type === 'fort' || (k.type === 'castle' && s.turn > siegeAt(s))));
      let best = null; const spots = posts(s), other = packs(s).find(q => q !== v);
      for (const k of goals) { if (k.i === taken && goals.length > 1) continue; const p = pathTo({ ...s, caps: null, rival: null, rival2: null, known: null, sites: s.sites.filter(q => q.type === 'nest' && !q.rest) }, v.pos, k.i); if (p && (!best || p.length < best.length)) best = p; }
      if (best) {
        let left = 3; const p = [v.pos]; taken = best[best.length - 1];
        for (let n = 1; n < best.length; n++) {
          left -= walk[s.tiles[best[n]]]; if (left < 0) break; if (other && !other.rest && other.pos === best[n]) break;
          const at = spots[s.cap || 0] === best[n] ? s.cap || 0 : spots.indexOf(best[n]); if (best[n] === HOME) news.fight = 'siege'; else if (at >= 0) news.fight = 'champion';
          // Whoever stands there has to fight. If nobody is in the castle, the one in charge hurries back.
          if (news.fight) { if (s.caps) { const to = at >= 0 ? at : s.cap; if (to !== s.cap) news.turned = turnTo(s, to); if (news.fight === 'siege' && !alive(s, s.cap) && mate(s) && alive(s, 1 - s.cap)) news.turned = turnTo(s, 1 - s.cap); } news.rv = v === s.rival2 ? 1 : 0; break; }
          v.pos = best[n]; p.push(v.pos);
          const k = siteAt(s, v.pos); if (k && (k.type === 'pasture' || k.type === 'fort') && k.owner !== 1) { if (k.owner === 0) news.lost.push(k.type); k.owner = 1; k.age = 1; if (k.type === 'fort') { k.tier = 1; stockFort(s, k, r); } break; }
        }
        news.paths.push({ v, path: p });
      }
      if (s.turn % 4 === 0 && !news.fight) v.foes = champion(s, r);
    }
    claim(s); return news;
  }
  /* A battle outlives the app being closed: at the start of every round it is written down.
     Creatures that belong to the map are only named, with the life they have right now; the others are kept whole. */
  const known = (s, site) => [...s.roster, ...((site && site.foes) || []), ...s.sites.map(k => k.guard).filter(Boolean), ...packs(s).flatMap(v => v.foes || []), ...(s.boss ? [s.boss.c] : [])];
  function freeze(s, b, what, order) {
    const own = new Set(known(s, what.site)), all = new Map(), ref = c => { all.set(c.id, c); return c.id; };
    const z = { what: { fight: what.fight, at: what.site ? what.site.i : null, club: what.club, rv: what.rv || 0 }, order: order.map(ref), b: { ...b, units: b.units.map(u => ({ ...u, c: ref(u.c), under: null })), bench: b.bench.map(l => l.map(ref)), caught: b.caught.map(ref), fought: [...b.fought], boss: b.boss ? 1 : 0 }, life: {}, more: [] };
    for (const [id, c] of all) { z.life[id] = [c.hp, c.ko ? 1 : 0]; if (!own.has(c)) z.more.push(c); } return z;
  }
  function thaw(s) {
    const z = s.fight; delete s.fight; if (!z) return null; const site = z.what.at === null ? null : s.sites.find(k => k.i === z.what.at), list = known(s, site), get = id => z.more.find(c => c.id === id) || list.find(c => c.id === id), ids = Object.keys(z.life).map(Number);
    if ((z.what.at !== null && !site) || ids.some(id => !get(id)) || (z.b.boss && !s.boss)) return null; ids.forEach(id => { const c = get(id); c.hp = z.life[id][0]; c.ko = !!z.life[id][1]; }); nextId = Math.max(nextId, 1 + Math.max(...ids));
    return { b: { ...z.b, units: z.b.units.map(u => ({ ...u, c: get(u.c) })), bench: z.b.bench.map(l => l.map(get)), caught: z.b.caught.map(get), fought: new Set(z.b.fought), boss: z.b.boss ? s.boss : null }, what: { fight: z.what.fight, site: site || undefined, club: z.what.club, rv: z.what.rv || 0 }, order: z.order.map(get) };
  }
  // The very first fight: one buck against one mossling, set so that a single march makes it catchable.
  function firstFight(s, r = Math.random) {
    const buck = s.roster.find(c => c.sp === 'cragbuck'), m = dress(make('mossling', r), s.world, r); buck.hp = buck.max;
    const b = newBattle({ kind: 'nest', mine: [buck], foes: [m], lp: [10, 4], cap: 0 }); b.first = m; return b;
  }
  function firstRound(b) { b.round = 1; b.en = [energyFor(b, 0), 2]; return [place(b, 1, b.first, 1, CELLS - 1)]; }
  // Games saved by an older version: creatures and hay stay, a map of another size is drawn anew.
  function migrate(s, r = Math.random) {
    let moved = false;
    if (s.tiles.length === 63) s.size ??= [7, 9]; frame(s); unpack(s); s.room ??= 30;      // games from before the bigger maps keep theirs until the next region, and all of their places
    const all = [...s.roster, ...s.eggs.map(e => e.c), ...s.sites.flatMap(k => k.foes || []), ...packs(s).flatMap(v => v.foes || [])];
    all.forEach(c => {
      c.base ??= SPECIES[c.sp].cost; c.up ??= { hp: Math.ceil((c.lvl - 1) / 2), atk: Math.floor((c.lvl - 1) / 2) }; c.rare ??= c.shiny ? 1 : 0; c.evo ??= null; delete c.shiny;
      if (c.star === undefined && c.step !== undefined) { c.star = Math.min(MAXSTAR, Math.max(starFor(c.lvl), c.step - c.rare)); if (c.wild !== undefined) { c.star = 0; c.wild = Math.max(0, stepsAt(c.lvl) - c.rare); } delete c.step; setTier(c, c.rare); }
      if (c.star === undefined) {      // from before the long road: nobody gets weaker, and no level is lost
        const was = [c.max, c.atk, c.hp / c.max]; c.born = c.rare; c.kin = 0; c.paid = { hay: 0, dust: 0 }; c.star = starFor(c.lvl); setTier(c, c.rare);
        const m = c.max / (c.gene.hp + c.up.hp * GAIN.hp); c.gene.hp += Math.max(0, Math.ceil((was[0] - c.max) / m)); c.gene.atk += Math.max(0, Math.ceil((was[1] - c.atk) / m)); fit(c); c.hp = Math.round(c.max * was[2]);
      }
    });
    // flyers used to be faster than everybody else and won far too often
    [s, s.away].filter(Boolean).flatMap(q => [...q.sites.flatMap(k => [...(k.foes || []), k.guard, k.d && k.d.c]), ...packs(q).flatMap(v => v.foes || []), q.boss && q.boss.c]).concat(s.roster, s.eggs.map(e => e.c), s.guests || [], (s.fight && s.fight.more) || []).forEach(c => { if (c && c.gene && c.spd > FAST) c.spd = c.gene.spd = FAST; });
    if (s.ranks !== RANKS) {      // from the time of six rarities: whoever was more than common moves up a place, because uncommon lies in between
      const up = n => n ? n + 1 : 0, seen = new Set(); [...all, ...(s.guests || []), ...((s.fight && s.fight.more) || []), ...s.sites.flatMap(k => [k.guard, k.d && k.d.c]), s.boss && s.boss.c].forEach(c => { if (!c || !c.gene || seen.has(c)) return; seen.add(c); c.born = up(c.born); setTier(c, up(c.rare)); });
      moved = true; s.ranks = RANKS;
    }
    s.open ??= { stars: 1, book: 1, rise: 1 }; s.tut ??= 0; s.dust ??= 20; bump(s);
    if (!s.world) {      // older games get their own world too
      s.world = 1 + Math.floor(r() * 1e9); s.furs = {}; [...s.roster, ...s.eggs.map(e => e.c), ...s.sites.filter(k => k.type === 'nest').flatMap(k => k.foes || [])].forEach(c => { dress(c, s.world, r); if (c.traits[1] && r() < .5) c.look.h = KINDS.find(k => SPECIES[k].trait === c.traits[1]); });
      s.sites.filter(k => k.type !== 'nest').flatMap(k => k.foes || []).concat((s.rival && s.rival.foes) || []).forEach(c => dress(c, rivalSeed(s), r));
      for (const sp in s.book || {}) for (const k in s.book[sp]) if (typeof s.book[sp][k] === 'number') { const c = dress(make(sp, r), s.world, r); s.book[sp][k] = { r: s.book[sp][k], hue: c.hue, look: c.look }; }
    }
    s.book ??= {}; if (moved) for (const p of Object.values(s.book)) for (const k in p) if (p[k] && p[k].r) p[k].r++;
    const old = !!s.combos; s.combos ??= {}; s.roster.forEach(c => { const q = note(s, c, false); if (!old && q && q.combo) { (s.stir ||= []).push(c.id); s.dust += FIND; } }); s.trophies ??= []; if (!s.biome) { s.biome = biomeAt(s.world, s.region); s.boss = s.region % GIANT ? null : giantAt(s.world, s.region); }
    sync(s); if (!s.size || s.tiles.length !== COLS * ROWS) { s.region--; nextRegion(s, r); }
    s.sites.forEach(k => { if (k.type === 'nest' && k.rest > REST) k.rest = REST; });
    // From before the rival's troops grew: they are called up anew, unless a battle is going on.
    if (!s.war) { if (s.region > 3 && !s.fight) { s.sites.forEach(k => { if (k.owner === 1 && k.foes) stockFort(s, k, r); }); packs(s).forEach(v => { v.foes = champion(s, r); }); } s.war = 1; }
    // species that did not exist yet when this game began wait in the nearest nests
    if ((s.fauna || 12) < KINDS.length) { const N = (s.away || s).sites.filter(k => k.type === 'nest' && !k.alpha && !(s.away && k.rest) && !(s.fight && s.fight.what && s.fight.what.at === k.i)).sort((a, b) => a.tier - b.tier); if (N.length) KINDS.slice(s.fauna || 12).forEach((sp, i) => { const k = N[i % N.length]; if (!k) return; if (k.rest) stockNest(s, k, r); const c = dress(make(sp, r, foeLvl(s), true), wildSeed(s, r), r); setRare(c, rollRare(1, r, s.region)); c.hp = c.max; k.foes[0] = c; }); s.fauna = KINDS.length; }
    return s;
  }
  // The book is the largest part of a save, so it is written down in short form.
  const pack = s => ({ ...s, book: Object.fromEntries(Object.entries(s.book).map(([sp, p]) => [sp, Object.fromEntries(Object.entries(p).map(([k, e]) => [k, e.look ? [e.r, e.hue, e.look.h, e.look.p, e.look.m.map(Math.round), e.look.w, e.look.z].join('|') : e]))])) });
  function unpack(s) { for (const p of Object.values(s.book || {})) for (const k in p) if (typeof p[k] === 'string') { const [r, hue, h, q, m, w, z] = p[k].split('|'), n = t => t.split(',').map(Number); p[k] = { r: +r, hue: n(hue), look: { h, p: q, m: n(m), w: +w, z: +z } }; } return s; }
  function bump(s) { nextId = 1 + Math.max(0, ...(s.guests || []).map(c => c.id), ...((s.fight && s.fight.more) || []).map(c => c.id), ...(s.friends || []).map(c => c.id), ...s.roster.map(c => c.id), ...s.eggs.map(e => e.c.id), ...s.sites.flatMap(k => [...(k.foes || []), ...(k.guard ? [k.guard] : []), ...(k.d && k.d.c ? [k.d.c] : [])].map(c => c.id)), ...packs(s).flatMap(v => v.foes || []).map(c => c.id), ...[s, s.away].filter(Boolean).map(q => q.boss ? q.boss.c.id : 0), ...(s.away ? [...s.away.sites.flatMap(k => [...(k.foes || []), k.guard, k.d && k.d.c].filter(Boolean)), ...packs(s.away).flatMap(v => v.foes || [])].map(c => c.id) : [])); }

  return { get COLS() { return COLS; }, get ROWS() { return ROWS; }, get HOME() { return HOME; }, get RIVAL() { return RIVAL; }, LANES, CELLS, SQUAD, MAXEGGS, STEPS, CAPTAINS, UPS, TOPS, FLAG, chief, mate, rank, gifted, needXp, turnTo, hire, learn, picks, improve, leads, withMate, teamMax, posts, alive, stepsOf, packs, packAt, packOf, ropes, blow, outlook, SIZES, sizeAt, frame, sees, reveal, siegeAt, EVENTS, prepare, choices, choose, pupils, prettiest, visit, GIFTS, ROOM, rooms, extendCost, canExtend, extend, pack, unpack, MAXSTAR, RANKS, BLESS, BIOMES, NATIVE, GIANT, biomeAt, giantAt, giantEgg, pace, struck, CLUBRULES, ruleOf, lifts, arenaMax, allowed, fitsIn, raised, arenaBest, arenaTeam, towers, foesOf, WALL, warLvl, WAR, ALPHA, alphaNest, crown, oddsAt, GOALS, goalOk, goalGone, setGoals, starPay, SPECIES, TRAITS, FIND, COMBOS, WAKE, comboFor, comboOf, awake, has, make, forecast, offspring,
    newBattle, spur, REST, ENTRIES, EVERY, BOUTS, SEASON, RISERS, RIVALS, LEAGUE, leagueLvl, rivalLvl, ghosts, bout, foeAt, openArena, arenaReady, arenaWait, table, rankOf, purse, boutPay, arenaBattle, settleArena, arenaTurn, startRound, canPlace, place, takeBack, canSnare, snare, HUNT, grounds, prey, beastOf, beastRare, canHunt, top, starsAt, purseOf, SHOP, SPECIAL, built, shopCost, canBuy, buy, maxTracks, huntDays, canBack, startBack, endBack, startHunt, huntDay, endHunt, faint, beastAt, bindPrice, canBind, rope, march, think, zone, isAir, at, target,
    col, row, near, dist, reach, pathTo, siteAt, guarded, newGame, gentle, calm, joined, friendDue, friend, strangers, meet, nextRegion, income, squad, DECKS, deck, sync, join, useDeck, best, put, power, force, enter, battleFor, settle, hasRoom, admit, freeze, thaw, canBreed, breed, gildCost, canGild, endTurn, bump, energyFor, feedCost, canFeed, feedMax, feed, GAIN, TASKS, BELLS, GATES, isOpen, ripe, unlock, daily, dayDone, dayReward, takeDay, setRare, setTier, setStar, DAWN, peak, oddsAt, freeValue, release, EVO, BULK, canEvolve, cap, CAPS, RISE, starFor, rareFor, needStar, canStar, addStar, needRise, canRise, rise, kinOf, FURS, WOOL, rnd, folk, dress, mutate, worth, offer, tame, PAGE, BOND, ALL, PRIZES, slots, slotOf, paged, found, bonus, bondOf, fit, prize, eggSlots, hatchTime, isNew, note, matchFor, homeOf, rooted, breedCost, snareCost, pasture, foeLvl, evolve, mighty, firstFight, firstRound, migrate };
})();
if (typeof module !== 'undefined') module.exports = Logic;
