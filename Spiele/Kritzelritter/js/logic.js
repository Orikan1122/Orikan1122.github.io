'use strict';
/* Kritzelritter: the rules. No drawing here, so that a script can play thousands of fights to balance them.
   Lengths are in units: a knight is about 90 units tall. */
const Logic = (() => {
  const W = typeof World !== 'undefined' ? World : require('./world.js'), Say = typeof Lang !== 'undefined' ? Lang : require('./lang.js'), tr = Say.tr;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, { TECH, LANDS, TYPES, RANKS } = W;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const STAGES = 144, PER = 12, landOf = i => Math.floor(i / PER), rankOf = s => s.crown ? 12 : Math.min(12, landOf(s.top));

  // mult: damage, D: length of a full cut, hp: share of the life points, imp: how much it shakes the stance
  const PARTS = {
    head: { n: 'Kopf', mult: 1.15, D: 27, hp: .34, imp: 1.2 }, torso: { n: 'Rumpf', mult: 1, D: 24, hp: .7, imp: .9 },
    armF: { n: 'Schwertarm', mult: .62, D: 9, hp: .2, imp: .6 }, armB: { n: 'Schildarm', mult: .62, D: 9, hp: .2, imp: .6 },
    legF: { n: 'Bein', mult: .66, D: 10, hp: .22, imp: 1.5 }, legB: { n: 'Bein', mult: .66, D: 10, hp: .22, imp: 1.5 },
  };
  const SLOT_OF = { head: 'helm', torso: 'brust', armF: 'arme', armB: 'arme', legF: 'beine', legB: 'beine' };

  // ---------- gear: six materials, ten forge levels each; after the last material the levels go on
  const GEAR = {
    waffe: { n: 'Waffe', u: 'Schaden', b: 7, c: 1.2, t: ['Holzschwert', 'Rostschwert', 'Ritterschwert', 'Breitschwert', 'Flammenklinge', 'Königsschwert'] },
    schild: { n: 'Schild', u: 'Schutz', b: 20, c: .9, t: ['Topfdeckel', 'Holzschild', 'Rundschild', 'Wappenschild', 'Stahlschild', 'Goldschild'] },
    helm: { n: 'Helm', u: 'Rüstung', b: 6, c: .9, t: ['Stoffkappe', 'Kochtopf', 'Kettenhaube', 'Eisenhut', 'Visierhelm', 'Goldhelm'] },
    brust: { n: 'Rüstung', u: 'Rüstung', b: 9, c: 1, t: ['Leinenhemd', 'Lederwams', 'Kettenhemd', 'Brustpanzer', 'Stahlharnisch', 'Goldharnisch'] },
    arme: { n: 'Armschutz', u: 'Rüstung', b: 4, c: .8, t: ['Stoffärmel', 'Lederstulpen', 'Kettenärmel', 'Armschienen', 'Stahlarme', 'Goldarme'] },
    beine: { n: 'Beinschutz', u: 'Rüstung', b: 4.5, c: .8, t: ['Strumpfhose', 'Lederhose', 'Kettenhose', 'Beinschienen', 'Stahlbeine', 'Goldbeine'] },
  };
  const ASCEND = [0, 4, 8, 14, 21, 30], tierL = t => t < 5 ? 10 : 999, steps = g => g.t * 10 + g.l - 1;
  // the first purchases are cheap and clearly felt; this head start melts away over the next twelve steps
  const early = (l, a) => l < 1 ? 1 : 1 + a * Math.max(0, 1 - (l - 1) / 12), cheap = l => l < 4 ? .64 + l * .09 : 1;
  const gearVal = (k, g) => GEAR[k].b * Math.pow(1.062, steps(g)) * Math.pow(1.05, g.t) * early(steps(g), .17), gearCost = (k, g) => nice(26 * GEAR[k].c * Math.pow(1.088, steps(g)) * cheap(steps(g)));
  const nice = v => v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50;
  const needsAscend = g => g.t < 5 && g.l >= tierL(g.t);

  // ---------- training
  const TRAIN = {
    strich: { n: 'Strichlänge', c: 22, d: 'Längere Striche, mehr Platz für Figuren', f: l => Math.round(98 + l * 2.6), u: '' },
    kraft: { n: 'Kraft', c: 24, d: 'Jeder Treffer macht mehr Schaden', f: l => Math.round(100 * Math.pow(1.047, l) * early(l, .1)), u: '%' },
    leben: { n: 'Ausdauer', c: 20, d: 'Mehr Lebenspunkte', f: l => Math.round(90 * Math.pow(1.047, l) * early(l, .1)), u: ' LP' },
    auge: { n: 'Adlerauge', c: 26, d: 'Goldene Lücken treffen härter', f: l => 190 + l * 4, u: '%' },
    ruhe: { n: 'Ruhige Hand', c: 40, k: 1.3, max: 20, d: 'Mehr Zeit zum Zeichnen', f: l => +(3 + l * .06).toFixed(2), u: ' s' },
    stand: { n: 'Standfestigkeit', c: 18, d: 'Du kippst weniger schnell um', f: l => 60 + l * 4, u: '' },
    faust: { n: 'Schildhieb', c: 34, r: 1, d: 'Zweiter Strich pro Runde, bringt ins Wanken', f: l => l ? Math.round(56 + l * 2.2) : 0, u: '' },
    tritt: { n: 'Tritt', c: 46, r: 2, d: 'Dritter Strich pro Runde, holt von den Beinen', f: l => l ? Math.round(60 + l * 2.2) : 0, u: '' },
  };
  const trainMax = (s, k) => Math.min(TRAIN[k].max || 999, 6 + rankOf(s) * 5 + s.crown * 15), trainCost = (k, l) => nice(TRAIN[k].c * Math.pow(TRAIN[k].k || 1.135, l)), trainOpen = (s, k) => rankOf(s) >= (TRAIN[k].r || 0);

  // ---------- techniques: known from the start or learned from a master; they grow with use
  const learnAt = id => id === 'stich' || id === 'bogen' ? 0 : W.LEARN.indexOf(id) * PER + 6, knows = (s, id) => s.crown > 0 || s.top >= learnAt(id);
  const techLevel = xp => Math.min(10, Math.floor(Math.sqrt((xp || 0) / 9))), techNext = l => 9 * (l + 1) ** 2;

  // ---------- gems: three alike become one better
  const gemKey = (k, r) => k + r, gemOf = key => ({ k: key.slice(0, -1), r: +key.slice(-1) });
  function dropGem(s, rand, luck = 0) { const ks = Object.keys(W.GEMS), k = ks[Math.floor(rand() * ks.length)], q = rand() * (1 + luck), r = q > 1.55 ? 3 : q > 1.02 ? 2 : q > .8 ? 1 : 0, key = gemKey(k, r); s.gems[key] = (s.gems[key] || 0) + 1; return key; }
  function mergeGems(s) { let n = 0; for (let r = 0; r < 4; r++) for (const k in W.GEMS) { const a = gemKey(k, r), b = gemKey(k, r + 1); while ((s.gems[a] || 0) >= 3) { s.gems[a] -= 3; s.gems[b] = (s.gems[b] || 0) + 1; n++; } } return n; }
  const gemSum = (s, k) => Object.values(s.sock).reduce((a, key) => { if (!key) return a; const g = gemOf(key); return g.k === k ? a + W.GEMS[k].v[g.r] : a; }, 0);

  // ---------- opponents
  /* i: stage 0 to 143, crown: how often the journey was finished. The level grows on and on. */
  const levelOf = (i, crown) => crown ? 128 + (crown - 1) * 46 + i * .45 : i, grow = (E, a, b, late) => Math.exp(E < 140 ? a * E + b * E * E : a * 140 + b * 19600 + late * (E - 140));
  // how strength grows with the level: start, slope, bend, slope after level 140. Tuned with simulated careers.
  const CURVE = { lp: [67, .0457, .000055, .059], dmg: [12, .0335, -.00003, .028], ap: [5, .045, .00003, .056], mid: [9, 24, 62, 92, .45, .1], end: [116, 143, .08, .08] };
  // hunting gear and gems make the middle lands easy: there the rivals hit harder and stand longer. Towards the king it eases off a little.
  const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function tune(E, crown) { if (crown) return [1, 1]; const [a, b, c, d, dmg, lp] = CURVE.mid, h = ramp(E, a, b) * (1 - ramp(E, c, d)), [e0, e1, ed, el] = CURVE.end, z = ramp(E, e0, e1); return [1 + dmg * h - ed * z, 1 + lp * h - el * z]; }
  /* The tower has no last floor. High up his life points and armour grow slower than his blows: the climb should end because he hits hard, not because it drags on.
     From round to round the fight heats up as well: from the seventh round on both strike harder. */
  const TOWER = { bend: 119, lp: .6 }, slow = E => E <= TOWER.bend ? E : TOWER.bend + (E - TOWER.bend) * TOWER.lp, HOT = 6, heat = (round, tower) => tower ? 1 + .2 * Math.max(0, round - HOT) : 1;
  // Heavy blows: a parry stops them completely only on the green point of the red line. Anywhere else this share still gets through.
  const HEAVY = { from: 10, a: .22, k: .01, max: .7, cap: .7, sh: .9, w: .4 }, heavy = (crown, tower) => tower ? tower < HEAVY.from ? 0 : Math.min(HEAVY.max, HEAVY.a + (tower - HEAVY.from) * HEAVY.k) : crown ? .25 : 0;
  // What is left of a blow that was parried beside the point. The own shield catches a part of it, and one blow never takes more than a fixed share of the life points.
  function graze(hits, att, def) {
    const sh = Math.max(0, def.shield || 0), H = hits.filter(h => !h.block), k = (att.heavy || 0) * (1 - HEAVY.sh * sh / (sh + att.dmg * HEAVY.w || 1)), sum = H.reduce((a, h) => a + h.dmg * k * .7, 0), q = k * Math.min(1, def.max * HEAVY.cap / (sum || 1));
    return k ? H.map(h => ({ ...h, dmg: h.dmg * q, imp: h.imp * k })) : [];
  }
  const TIER = E => clamp(E / 26, 0, 5.4);
  // which special fight waits here? From the second land on two ordinary duels in a row are the most there is.
  const BORROW = ['heu', 'suppe', 'verbot', 'spiegel', 'blitz', 'dunkel', 'ranken', 'eis'];
  function eventOf(i, crown = 0) {
    const land = landOf(i), k = [2, 4, 7, 9, 10].indexOf(i % PER); if (k < 0) return null; if (!land && !crown) return k === 2 ? 'glas' : k === 3 ? 'bande' : null;
    const all = land > 1 || crown ? ['bande', 'trick', 'eile', 'glas', 'wucht'] : ['trick', 'bande', 'eile', 'glas']; return k < all.length ? all[(k + land * 2 + crown) % all.length] : null;
  }
  // only tricks of bosses he has already met
  function borrowed(i, crown) { const known = BORROW.filter(t => crown || W.BOSS_OF.indexOf(t) < landOf(i) && W.BOSS_OF.includes(t)); return known[(landOf(i) * 3 + 2 + crown) % known.length] || 'heu'; }
  /* The reputation: whoever wins easily gets a name, and the rivals prepare for it. It rises with clear victories and falls with every defeat,
     so the journey stays exciting for good players without shutting out the others. More prize money makes up for it. */
  const RUF = { max: 120, lp: .075, bend: .0008, dmg: .09, heavy: .035, gold: .02 };
  // Famous knights and high floors leave less time to draw, up to nine tenths of a second, and the green point shrinks with it.
  const pace = (ruf, tower) => clamp(tower ? (tower - 12) * .012 : ruf * .015, 0, .9);
  function reputation(s, won, left, stage, rounds) { const was = s.ruf || 0, late = lateBoss(stage); s.ruf = clamp(was + (won ? rounds < 2 ? 8 : left > .7 ? 4 : left > .4 ? 2 : 0 : late ? -5 : -4), 0, RUF.max); return s.ruf - was; }
  function foe(i, crown = 0, tower = 0, ruf = 0) {
    const ev = tower ? null : eventOf(i, crown), V = ev ? W.EVENTS[ev] : { lp: 1, dmg: 1 }; if (tower) ruf = 0;
    const r = rng((tower ? 9000 + tower * 13 : i) * 77 + crown * 1009 + 5), pick = a => a[Math.floor(r() * a.length)], land = tower ? Math.min(11, Math.floor(r() * Math.min(12, 2 + tower / 4))) : landOf(i), Q = LANDS[land], pos = i % PER, boss = !tower && pos === 11 || tower && tower % 10 === 0, master = !tower && pos === 5, H = !tower && W.HAND[i];
    const E = tower ? 5 + tower * 2.7 : levelOf(i, crown), EL = tower ? slow(E) : E, depth = Math.min(1, (tower ? r() : pos / 11) * .8 + crown * .25), female = r() < .4;
    const ty = H ? H[2] : boss ? 'huene' : !tower && i < 5 ? 'rauf' : pick(Q.types), T = TYPES[ty], tier = TIER(E), g = d => clamp(Math.floor(tier + r() * .9 - .25 + d), 0, 5), ex = H && H[5] || {};
    const funny = E < 60 ? ['gabel', 'pfanne', 'keule', 'axt'] : ['keule', 'axt', 'axt', 'pfanne'];
    const look = H ? H[4] : { coat: [Math.floor(r() * 360), 34 + Math.floor(r() * 30), 32 + Math.floor(r() * 24)], hair: [Math.floor(r() * 50), 16 + Math.floor(r() * 54), 20 + Math.floor(r() * 60)], style: female ? pick(['long', 'braid', 'long']) : pick(['short', 'wild', 'short']), beard: female ? null : pick([null, 'stache', 'full', 'long']), brow: Math.min(2, Math.floor(r() * 2 + (boss || depth > .5 ? 1 : 0))), emblem: pick(['stern', 'herz', 'blitz', 'krone']) };
    const name = H ? H[0] : (tower && boss ? tr('Turmwächter ') : '') + pick(female ? W.WOMEN : W.MEN) + ' ' + pick(Q.folk), bare = ex.bare, pan = ty === 'panzer' ? 1 : 0;
    const gear = { helm: ex.helm !== undefined ? ex.helm : bare ? -1 : g(pan) || (r() < .5 ? -1 : 0), brust: g(pan), arme: g(pan - .3), beine: g(pan - .3), schild: bare ? -1 : g(ty === 'waechter' ? .6 : 0), waffe: H ? H[3] : r() < .5 ? pick(funny) : g(0) };
    const n = clamp((land > 2 || crown ? 2 : 1) + (T.more || 0) + (ex.more || 0) + (land > 8 && depth > .3 ? 1 : 0) - (land > 2 && depth < .25 && !boss && !crown ? 1 : 0) - (ty === 'panzer' ? 1 : 0), 1, 3);
    const dragon = !!look.dragon || tower > 0 && tower % 50 === 0, trick = !boss ? ev === 'trick' ? borrowed(i, crown) : null : dragon ? 'drache' : tower ? W.BOSS_OF[(tower / 10 * 7) % 10] : W.BOSS_OF[land]; if (dragon) look.dragon = true;
    const k = trick === 'riese' ? 1.34 : dragon ? 1.2 : (T.k || 1) * (boss ? 1.1 : 1), guards = []; for (let q = 0; q <= (crown ? 11 : land); q++) guards.push(...LANDS[q].guards);
    // on later journeys every land borrows a trick from another one
    const Q2 = crown || tower > 20 ? LANDS[Math.floor(r() * 12)] : {};
    const [hard, tough] = tower ? [1, 1] : tune(E, crown), lp = tough * CURVE.lp[0] * grow(EL, ...CURVE.lp.slice(1)) * T.lp * (ex.lp || 1) * (boss ? 1.2 : master ? 1.1 : 1) * (E < 3 && !crown ? .6 + E * .13 : 1);
    return {
      i, crown, tower, land, pos, boss, master, name, quip: H ? H[1] : pick(W.QUIPS), type: ty, look, gear: dragon ? { helm: 0, brust: 0, arme: 0, beine: 0, schild: 0, waffe: 0 } : gear, k: clamp(k, 1, 1.34), E, trick,
      event: ev, ruf, pace: pace(ruf, tower), lp: Math.round(lp * V.lp * (1 + RUF.lp * ruf + RUF.bend * ruf * ruf)), dmg: V.dmg * (1 + RUF.dmg * ruf) * hard * CURVE.dmg[0] * grow(E, ...CURVE.dmg.slice(1)) * T.dmg * (boss ? 1.12 : 1) * (E < 4 ? .7 : 1) / (n < 2 ? land > 2 || crown ? 1.38 : 1 : Math.pow(n, .62)), stand: (50 + E * .75) * (T.stand || 1) * (boss ? 1.2 : 1), ink: 62 + Math.min(E, 90) * .7, skill: clamp(.12 + E * .008, 0, .92),
      heavy: Math.max(V.heavy || 0, heavy(crown, tower) + (land > 0 && ruf > 4 ? Math.min(.7, RUF.heavy * ruf) : 0)), ap: CURVE.ap[0] * grow(EL, ...CURVE.ap.slice(1)) * T.ap * (ex.ap || 1), kinds: ['sword', 'kick', 'sword'].slice(0, trick === 'riese' || trick === 'heu' || trick === 'suppe' ? 1 : trick && trick !== 'koenig' ? Math.min(2, n) : n),
      rules: { guards, newest: Q.guards, gaps: Q.gaps[r() < .25 + depth * .6 ? 1 : 0], big: T.big || 1, drift: !!Q2.drift || !!Q.drift && (land < 11 || r() < .5), feint: !!Q2.feint || !!Q.feint && r() < .7, swap: !!T.swap || !!Q2.swap || !!Q.swap && r() < .75, fog: !!Q.fog || !!Q2.fog, spikes: Q.spikes || Q2.spikes ? 1 + (depth > .5 ? 1 : 0) : 0, cold: Q.cold ? .5 : 0, second: boss && land > 2 && trick !== 'naht' ? 1 : 0, learns: crown > 0 || land > 4 },
      gold: Math.round(24 * Math.pow(1.0315, E) * (boss ? 3 : master ? 1.7 : ev ? 1.3 : 1) * (1 + RUF.gold * ruf)),
    };
  }
  // the two extra goals of a stage, always the same ones
  function tasks(i, crown = 0) {
    const r = rng(i * 31 + crown * 7 + 11), known = ['bogen', 'stich', ...W.LEARN.slice(0, Math.floor((i + 6) / PER))], land = landOf(i), pool = k => Object.keys(W.TASKS).filter(t => W.TASKS[t][1] === k), a = pool(0), b = pool(1).filter(t => i > 4 || t === 'luecke' || t === 'tech');
    const one = id => { const o = { id }; if (id === 'schnell') o.n = eventOf(i, crown) === 'bande' ? 12 : eventOf(i, crown) === 'eile' ? 4 : land < 2 ? 7 : 8; if (id === 'sauber') o.n = 1 + Math.floor(r() * 2); if (id === 'parade') o.n = 3 + (land > 3 ? 2 : 0); if (id === 'luecke') o.n = 5 + Math.min(6, land); if (id === 'perfekt') o.n = 2; if (id === 'vielfalt') o.n = Math.min(5, 3 + Math.floor(land / 4)); if (id === 'tech') { o.n = 3; o.t = known[Math.floor(r() * known.length)]; } o.txt = W.TASKS[id][0].replace('{n}', o.n).replace('{t}', o.t ? TECH[o.t].n : ''); return o; };
    if (i === 0) return [one('halb'), one('luecke')].map((o, k) => k ? { ...o, n: 3, txt: tr('3 Lücken treffen') } : o); return [one(a[Math.floor(r() * a.length)]), one(b[Math.floor(r() * b.length)])];
  }
  function taskDone(t, S, me) { switch (t.id) { case 'heil': return S.lamed === 0; case 'halb': return me.lp >= me.max / 2; case 'schnell': return S.rounds <= t.n; case 'sauber': return S.blocked <= t.n; case 'parade': return S.parries >= t.n; case 'luecke': return S.gaps >= t.n; case 'perfekt': return S.perfect >= t.n; case 'umwerfen': return S.falls > 0; case 'vielfalt': return Object.keys(S.tech).length >= t.n; case 'tech': return (S.tech[t.t] || 0) >= t.n; } return false; }

  // ---------- fighters
  function fighter(o) {
    const f = { ...o, max: o.lp, ap: {}, apMax: {}, hp: {}, hpMax: {}, broken: {}, lostGear: {}, down: 0, falls: 0 }, w = { head: 1, torso: 1.5, armF: .65, armB: .65, legF: .72, legB: .72 };
    for (const p in PARTS) { f.hpMax[p] = f.hp[p] = o.lp * PARTS[p].hp; f.apMax[p] = f.ap[p] = o.plate ? o.plate[SLOT_OF[p]] : o.look.dragon ? o.ap * w[p] * 1.2 : o.gear[SLOT_OF[p]] > 0 ? o.ap * w[p] * (o.trick === 'naht' ? 3.2 : 1) * (.6 + o.gear[SLOT_OF[p]] * .25) : 0; }
    f.shieldMax = f.shield = o.gear.schild >= 0 ? o.shieldV || o.ap * 3.6 * (o.rules && o.rules.big > 1 ? 1.6 : 1) : 0; f.stance = stanceMax(f); return f;
  }
  const stanceMax = f => f.stand * (f.broken.legF ? .7 : 1) * (f.broken.legB ? .7 : 1);
  // whoever keeps losing the same fight comes back stronger: from the second defeat on, up to +72 %, in the last three lands up to +150 %.
  // The last three bosses are a wall for anyone without hunting gear and castle: there it starts with the first defeat, is stronger and goes further.
  const lateBoss = i => i >= 119 && i % PER === 11;
  const gritOf = (s, i) => s.fail && s.fail.i === i && s.fail.c === s.crown ? lateBoss(i) ? clamp(s.fail.n * .2, 0, 2) : clamp((s.fail.n - 1) * .12, 0, i < 108 ? .72 : 1.5) : 0;
  function failed(s, i) { s.fail = s.fail && s.fail.i === i && s.fail.c === s.crown ? { ...s.fail, n: s.fail.n + 1 } : { i, c: s.crown, n: 1 }; return gritOf(s, i); }
  // everything the player brings along, blessings of the tower included; stage: the fight he is about to start
  const armOf = s => W.ARMS[s.arm] && (s.crown || s.top >= W.ARMS[s.arm].at) ? s.arm : 'schwert', armName = (a, t) => a === 'schwert' ? GEAR.waffe.t[t] : W.ARMS[a].t[t];
  const burgV = (s, k) => (s.burg[k] || 0) * W.BURG[k].v + (s.burg[k] ? W.BURG[k].base || 0 : 0), burgCost = (k, l) => nice(170 * W.BURG[k].c * Math.pow(1.52, l)), burgOpen = s => s.crown > 0 || s.top >= 36, burgMax = s => 10 + s.crown * 5, tollPer = s => (s.burg.schatz || 0) * .14 * 24 * Math.pow(1.0315, levelOf(Math.min(143, s.top), s.crown));
  // the special piece worn in a slot, if any
  const pieceOf = (s, set, slot) => s.sets[set] && s.sets[set][slot] || null, pieceOn = (s, slot) => s.wear[slot] ? pieceOf(s, s.wear[slot], slot) : null, setCount = (s, set) => ['helm', 'brust', 'arme', 'beine'].filter(k => s.wear[k] === set && pieceOf(s, set, k)).length;
  function hero(s, run, stage = -1) {
    const grit = 1 + gritOf(s, stage);
    const A = W.ARMS[armOf(s)], arm = armOf(s), T = s.train, B = id => run ? run.boons.filter(b => b === id).length : 0, gem = k => gemSum(s, k), bonus = {};
    for (const id in TECH) { let v = 1 + techLevel(s.tech[id]) * .06; for (const k in W.GEMS) if (W.GEMS[k].t && W.GEMS[k].t.includes(id)) v += gem(k) / 100; if (id === 'haken' || id === 'blitz') v += .6 * B('ecke'); if (id === 'bogen' || id === 'wirbel' || id === 'kreisel') v += .5 * B('rund'); bonus[id] = v; }
    // armour from hunted creatures: its protection counts on top, runes strengthen a technique
    const worn = {}, runes = {}; for (const k of ['helm', 'brust', 'arme', 'beine']) { const q = pieceOn(s, k); if (q) worn[k] = q; } const cnt = {}; for (const k in worn) cnt[worn[k].set] = (cnt[worn[k].set] || 0) + 1; const has = (k, set) => worn[k] && worn[k].set === set ? worn[k].q : 0; let runeHeal = 0; for (const k in worn) if (worn[k].rune) { const q = worn[k].rune; runes[k] = q; if (q.id === 'herz') runeHeal += q.v / 500; else bonus[q.id] += q.v / 100; }
    const plate = {}; for (const k of ['helm', 'brust', 'arme', 'beine']) plate[k] = s.gear[k].t || s.gear[k].l > 1 ? gearVal(k, s.gear[k]) : 0; for (const k in worn) plate[k] = gearVal(k, s.gear[k]) * (1 + .12 * worn[k].q); const gear = {}; for (const k in s.gear) gear[k] = s.gear[k].t; if (arm !== 'schwert') gear.waffe = arm + gear.waffe; for (const k in worn) gear[k] = worn[k].set;
    const f = fighter({
      name: tr('Du'), hero: true, k: 1, look: { coat: [212, 54, 50], hair: [24, 56, 34], style: 'short', brow: 0, emblem: 'stern', ...(Object.keys(runes).length ? { runes: { ...runes, toJSON: () => Object.entries(runes).map(([k, q]) => k + q.id + q.pts.reduce((a, p) => (a * 31 + p[0] * 7 + p[1]) % 99991, 7)).join() } } : {}) }, gear, plate, shieldV: gearVal('schild', s.gear.schild), lp: Math.round(grit * TRAIN.leben.f(T.leben) * (1 + gem('smaragd') / 100) * (1 + burgV(s, 'kueche') / 100) * (cnt.keiler > 1 ? 1.1 : 1)), stand: TRAIN.stand.f(T.stand) * (has('beine', 'keiler') ? 1.3 + has('beine', 'keiler') * .06 : 1) * (1 + .8 * B('stand')), train: T, bonus,
      weapon: gearVal('waffe', s.gear.waffe), grit: grit - 1, power: grit * TRAIN.kraft.f(T.kraft) / 100 * (1 + gem('rubin') / 100) * (1 + burgV(s, 'waffen') / 100) * (1 + .25 * B('kraft')), gap: TRAIN.auge.f(T.auge) / 100 * (1 + gem('diamant') / 100) * (1 + .35 * B('luecke')) * (has('helm', 'greif') ? 1.04 + has('helm', 'greif') * .02 : 1), runes, runeHeal, tusk: has('helm', 'keiler') ? 8 + has('helm', 'keiler') * 3 : 0, thorn: has('brust', 'keiler') ? .08 + has('brust', 'keiler') * .03 : 0, charge: cnt.keiler > 3, wind: cnt.greif > 3, kickX: has('beine', 'greif') ? 1.1 + has('beine', 'greif') * .06 : 1, ink: TRAIN.strich.f(T.strich) + (has('arme', 'keiler') ? 5 + has('arme', 'keiler') * 2 : 0) + gem('saphir') + 22 * B('strich'), more: gem('saphir') * .6 + 13 * B('strich'),
      arm, armv: A, save: burgV(s, 'kapelle') / 100,
      time: TRAIN.ruhe.f(T.ruhe) + gem('bernstein') + .5 * B('zeit') + (has('arme', 'greif') ? .1 + has('arme', 'greif') * .05 : 0), cheer: (1 + gem('opal') / 100) * (1 + B('applaus')) * (cnt.greif > 1 ? 1.15 : 1), heal: gem('perle') / 100, goldX: (1 + gem('topas') / 100) * (1 + .5 * B('gold')), slipAll: B('slip') + (cnt.greif > 3 ? 1 : 0), moreGaps: B('mehr'), rust: Math.pow(.5, B('mark')), leech: .06 * B('saug'), mirror: B('konter'), guardX: Math.pow(.82, B('schutz')) * (has('brust', 'greif') ? .96 - has('brust', 'greif') * .02 : 1), rules: { big: 1 },
    });
    if (run && run.lp) f.lp = Math.min(f.max, Math.max(1, Math.round(run.lp * f.max))); return f;
  }
  // a wild creature grows with the player, so that the hunt stays worth it
  function beast(kind, s) {
    const B = W.BEASTS[kind], E = Math.max(8, levelOf(Math.min(143, s.top), s.crown) * .93), n = E > 40 ? 2 : 1, wins = s.hunts[kind] || 0, lp = CURVE.lp[0] * grow(E, ...CURVE.lp.slice(1)) * B.lp;
    const f = fighter({ i: 0, crown: s.crown, tower: 0, land: B.land, hunt: kind, name: B.n, quip: '', type: 'huene', look: { coat: B.coat, hair: [24, 30, 20], beast: kind }, gear: { helm: 0, brust: 0, arme: 0, beine: 0, schild: -1, waffe: 0 }, k: 1.02, E, lp: Math.round(lp), dmg: CURVE.dmg[0] * grow(E, ...CURVE.dmg.slice(1)) / B.dmg / (n > 1 ? 1.35 : 1), stand: (60 + E * .75) * 1.5, ink: 74 + Math.min(E, 90) * .7, skill: clamp(.2 + E * .006, 0, .85), ap: 0, kinds: ['sword', 'sword'].slice(0, n), rules: { guards: [], newest: [], gaps: wins || E > 14 ? 3 : 2, big: 1, cold: 0, spikes: 0, second: 0 }, gold: Math.round(18 * Math.pow(1.0315, E)) });
    for (const p in PARTS) f.hpMax[p] = f.hp[p] = lp * (B.share[p] || 9); return f;
  }
  const enemy = (i, crown, tower, ruf) => fighter(foe(i, crown, tower, ruf));
  // the second and third of a gang: same land, other faces
  function gangster(i, crown, ruf, n) { const f = foe(i, crown, 0, ruf), r = rng(i * 53 + crown * 17 + n * 7), female = r() < .4, pick = a => a[Math.floor(r() * a.length)]; f.name = pick(female ? W.WOMEN : W.MEN) + ' ' + pick(LANDS[f.land].folk); f.quip = pick(W.QUIPS); f.look = { ...f.look, coat: [Math.floor(r() * 360), 34 + Math.floor(r() * 30), 32 + Math.floor(r() * 24)], hair: [Math.floor(r() * 50), 16 + Math.floor(r() * 54), 20 + Math.floor(r() * 60)], style: female ? pick(['long', 'braid']) : pick(['short', 'wild']), beard: female ? null : pick([null, 'stache', 'full', 'long']) }; return fighter(f); }

  const KIND = { sword: 'Schwert', butt: 'Kopfnuss', fist: 'Schildhieb', kick: 'Tritt' };
  // What can this fighter still do? A broken sword arm leaves only the head.
  function moves(f) {
    const m = [], arm = !f.broken.armF, legs = !(f.broken.legF && f.broken.legB);
    if (f.hero) { const T = f.train, k = f.halfInk ? .6 : 1; m.push(arm ? { kind: 'sword', ink: f.ink * k * (f.armv ? f.armv.ink : 1) } : { kind: 'butt', ink: f.ink * .75 * k }); if (T.faust && !f.broken.armB) m.push({ kind: 'fist', ink: (TRAIN.faust.f(T.faust) + f.more) * k }); if (T.tritt && legs) m.push({ kind: 'kick', ink: (TRAIN.tritt.f(T.tritt) + f.more) * k }); }
    else if (f.look.beast) f.kinds.forEach(() => m.push({ kind: 'ram', ink: f.ink }));
    else if (f.look.dragon) { f.kinds.forEach((k, i) => m.push(i % 2 ? { kind: 'claw', ink: f.ink * .7 } : { kind: f.broken.head ? 'claw' : 'fire', ink: f.ink * 1.1 })); }
    else for (const k of f.kinds) { if (k === 'sword') m.push(arm ? { kind: 'sword', ink: f.ink } : { kind: 'butt', ink: f.ink * .7 }); else if (legs) m.push({ kind: k, ink: f.ink * .7 }); }
    return m;
  }
  function force(f, kind) {
    const imp = { sword: 8, butt: 13, fist: 18, kick: 25, fire: 9, claw: 16, ram: 21 }[kind]; if (!f.hero) return { dmg: f.dmg * (f.heat || 1) * { sword: 1, butt: .5, fist: .5, kick: .6, fire: 1.05, claw: .65, ram: 1 }[kind] * (f.weak || 1), imp: imp * (1 + f.E * .006) };
    const T = f.train, base = f.weapon * f.power, V = kind === 'sword' && f.armv || { dmg: 1, imp: 1 }; return { dmg: base * (f.heat || 1) * V.dmg * { sword: 1, butt: .5, fist: .34 + T.faust * .007, kick: (.38 + T.tritt * .007) * (f.kickX || 1) }[kind], imp: imp * V.imp * (1 + { sword: T.kraft, butt: T.kraft, fist: T.faust, kick: T.tritt }[kind] * .016) };
  }

  /* Follow the stroke in small steps. at(x, y) names what lies under a point: a part, 'shield' or 'blade'.
     Shield and blade end the stroke. Whoever hits a golden gap cuts deep. Returns the hits in order, plus .stop where it was blocked. */
  function resolve(pts, att, def, kind, at, o = {}) {
    const len = {}, first = {}, order = [], X = TECH[o.tech] || { dmg: .92 }, V = kind === 'sword' && att.armv || {}, C = o.combo || {}, tb = (att.bonus && o.tech ? att.bonus[o.tech] : 1) * (C.dmg || 1) * (V.line ? o.tech === 'stich' ? V.line : V.bend : 1); let s = 0, total = 0, slips = (X.slip || 0) + (o.slips || 0), stop = -1, what = null, inside = null; const slipped = [];
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); total = total || 1;
    walk: for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L));
      for (let k = 0; k < n; k++) {
        const q = (k + .5) / n, x = a.x + (b.x - a.x) * q, y = a.y + (b.y - a.y) * q, p = at(x, y), d = L / n; s += d;
        if (p === 'shield' || p === 'blade' || p === 'block') { if (inside === p) continue; if (s < 2.5) { inside = p; continue; } if (slips > 0 && p !== 'block') { slips--; inside = p; slipped.push(s / total); continue; } stop = s / total; what = p; break walk; }
        inside = null; if (!p) continue; if (!(p in len)) { len[p] = 0; first[p] = { s, x, y }; order.push(p); } len[p] += d;
      }
    }
    const gaps = (o.gaps || []).filter(g => g.s !== null && (stop < 0 || g.s <= stop) && (!o.id || g.by === o.id)), gp = {}; for (const g of gaps) gp[g.part] = (gp[g.part] || 0) + 1;
    const hit = order.filter(p => len[p] >= 2.5 || gp[p]), F = force(att, kind), combo = 1 + .08 * Math.max(0, hit.length - 1), out = []; for (const p in gp) if (!hit.includes(p)) { const g = gaps.find(q => q.part === p); hit.push(p); len[p] = 6; first[p] = { s: g.s * total, x: g.x, y: g.y }; }
    for (const p of hit) {
      const P = PARTS[p], frac = Math.min(1, len[p] / P.D), run = att.hero ? .62 + .38 * Math.min(1, first[p].s / 26) : 1, at01 = first[p].s / total, gold = X.all ? 1 : gp[p] ? 1 : 0;
      let k = att.hero ? .3 + .4 * frac : .3 + .7 * frac; if (gold) k = Math.max(k, .62) * att.gap * (gp[p] > 1 ? 1.25 : 1); if (X.after && at01 >= o.corner - .02) k *= X.after;
      out.push({ part: p, s: at01, x: first[p].x, y: first[p].y, gold, dmg: F.dmg * k * P.mult * run * combo * (X.dmg || 1) * tb * (o.jubel ? 2 : 1) * (def.down ? 1.2 : 1) * (def.soft || 1) * (def.guardX || 1), imp: F.imp * (.4 + .6 * frac) * P.imp * (X.imp || 1) * (C.imp || 1) * (gold ? 1.25 : 1) * (o.jubel ? 1.5 : 1), pierce: Math.max(X.pierce || 0, C.pierce || 0), crack: (X.crack || 1) / (att.rust || 1) });
    }
    if (stop >= 0) out.push({ part: what, s: stop, dmg: F.dmg * (X.crack || 1) * (V.crack || 1) * .8 / (att.rust || 1), imp: F.imp * .3, block: true });
    out.sort((a, b) => a.s - b.s); out.combo = hit.length; out.total = total; out.stop = stop; out.what = what; out.slipped = slipped; out.golds = gaps.length; return out;
  }

  // One hit lands. Armour swallows most of it until it falls off; then the part itself suffers.
  function apply(f, h) {
    const r = { part: h.part, lost: 0, armour: 0, off: false, broke: false, shieldOff: false, fell: false, ko: false };
    if (h.block) { if (h.part === 'shield') { f.shield -= h.dmg; r.armour = h.dmg; if (f.shield <= 0) { f.shield = 0; r.shieldOff = true; } } }
    else {
      const p = h.part, take = h.dmg * .7 * (1 - (h.pierce || 0)), a = Math.min(f.ap[p] / (h.crack || 1), take), d = h.dmg - a; if (a > 0) { f.ap[p] -= a * (h.crack || 1); r.armour = a; if (f.ap[p] <= .01) { f.ap[p] = 0; r.off = typeof f.gear[SLOT_OF[p]] === 'string' || f.gear[SLOT_OF[p]] > 0; f.lostGear[p] = true; } }
      f.lp = Math.max(0, f.lp - d); r.lost = d; f.hp[p] = Math.max(0, f.hp[p] - d);
      if (f.hp[p] <= 0 && !f.broken[p] && (p !== 'torso' || f.look.beast)) { f.broken[p] = true; r.broke = true; if (p === 'armB' && f.shield > 0) { f.shield = 0; r.shieldOff = true; } }
    }
    f.stance -= h.imp; if (f.stance <= 0 && !f.down) { f.down = 2; f.falls++; r.fell = true; } if (f.lp <= 0) r.ko = true; return r;
  }
  // the smith closes his armour again
  function mend(f, q) { for (const p in PARTS) if (!f.broken[p]) { f.ap[p] = f.apMax[p] * q; delete f.lostGear[p]; } }
  // Between two rounds: whoever lay on the ground gets up, the others steady themselves.
  function rest(f) { const m = stanceMax(f); f.halfInk = false; f.weak = 1; f.charmed = false; if (f.dizzy > 0) f.dizzy--; if (f.down) { f.down--; if (f.hero) { f.down = 0; f.halfInk = true; } if (!f.down) f.stance = m * (1.3 + f.falls * .5); } else f.stance = Math.min(Math.max(m, f.stance), f.stance + m * .4); }

  // ---------- what the rival does
  // which guard? he avoids the last one and, once clever, covers what was hit most
  function guard(f, last, hits, rand) {
    if (f.dizzy > 0) return 'offen'; if (f.look.beast) { const Q = W.BEASTS[f.look.beast].guard, all = Object.keys(Q).filter(g => g !== last && !f.broken[Q[g]]); return all[Math.floor(rand() * all.length)] || 'ruhe'; } if (f.look.dragon) { const all = [f.broken.armF ? 'kauern' : 'fluegel', f.broken.armF ? 'schweif' : 'haube', 'schweif', 'peitsche', 'kauern', f.broken.armF ? 'peitsche' : 'flattern'].filter(g => g !== last); return all[Math.floor(rand() * all.length)]; } const R = f.rules, sh = f.shield > 0 && !f.broken.armB, bl = !f.broken.armF; let L2 = R.guards.filter(g => g !== last && (GUARD_NEEDS[g] === 0 || (GUARD_NEEDS[g] & 1 ? sh : true) && (GUARD_NEEDS[g] & 2 ? bl : true))); if (!L2.length) return 'offen';
    if (R.learns && rand() < f.skill * .5) { const low = (hits.legF || 0) + (hits.legB || 0), top = hits.head || 0, mid = hits.torso || 0, want = top >= mid && top >= low ? ['hoch', 'quer', 'igel', 'kreuz'] : low >= mid ? ['tief', 'dach', 'sprung', 'quer'] : ['mitte', 'lot', 'kreuz']; const M = L2.filter(g => want.includes(g)); if (M.length) L2 = M; }
    const N = L2.filter(g => R.newest.includes(g)); if (N.length && rand() < .4) L2 = N; return L2[Math.floor(rand() * L2.length)];
  }
  const GUARD_NEEDS = { offen: 0, hoch: 1, tief: 1, mitte: 1, zurueck: 0, quer: 2, dach: 3, lot: 2, kreuz: 3, ducken: 0, sprung: 0, igel: 3 };
  /* Golden gaps: places on the body that shield and blade leave open. Best when the straight way between two of them is barred. */
  function gaps(n, cand, at, blockAt, rand) {
    const ok = cand.filter(c => { for (let a = 0; a < 6.2; a += .8) if (blockAt(c.x + Math.cos(a) * 5, c.y + Math.sin(a) * 5)) return false; return !blockAt(c.x, c.y) && c.y < -3; }), out = []; if (!ok.length) return out;
    const barred = (a, b) => { for (let q = 0; q <= 1; q += .06) if (blockAt(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q)) return true; return false; };
    let best = null, bv = -1; for (let t = 0; t < 26; t++) { const set = []; for (let k = 0; k < 14 && set.length < n; k++) { const c = ok[Math.floor(rand() * ok.length)]; if (set.every(q => Math.hypot(q.x - c.x, q.y - c.y) > 15)) set.push(c); } let v = set.length * 10 + rand() * 3; for (let i = 1; i < set.length; i++) for (let j = 0; j < i; j++) if (barred(set[i], set[j])) v += 2.500; if (v > bv) { bv = v; best = set; } }
    return best.map(c => ({ x: c.x, y: c.y, part: c.part, s: null, by: 0 }));
  }
  // He thinks up a few strokes and picks one, the better the more skilled he is.
  function plan(att, def, mv, spot, at, rand) {
    const names = Object.keys(PARTS), all = [];
    for (let k = 0; k < 9; k++) {
      const a = spot(names[Math.floor(rand() * 6)]), b = spot(names[Math.floor(rand() * 6)]); let dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 12) { const w = rand() * 6.28; dx = Math.cos(w) * 14; dy = Math.sin(w) * 14; L = 14; } dx /= L; dy /= L; const ext = 13 + rand() * 6;
      const p0 = { x: a.x - dx * ext, y: a.y - dy * ext }, p1 = { x: b.x + dx * ext, y: b.y + dy * ext }, bend = (rand() - .5) * 26, c = { x: (p0.x + p1.x) / 2 - dy * bend, y: (p0.y + p1.y) / 2 + dx * bend }, pts = []; let len = 0;
      for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t, q = { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: Math.min(-1, u * u * p0.y + 2 * u * t * c.y + t * t * p1.y) }; if (i) len += Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y); if (len > mv.ink) break; pts.push(q); }
      if (pts.length < 6) continue; const h = resolve(pts, att, def, mv.kind, at); all.push({ pts, v: h.reduce((s, x) => s + (x.block ? 0 : x.dmg), 0) });
    }
    all.sort((a, b) => a.v - b.v); if (!all.length) return null; const sk = att.broken.head ? 0 : att.skill; return all[Math.floor(clamp(sk + (rand() - .5) * .6, 0, .999) * all.length)].pts;
  }

  // the quality of a rune: how close is the drawing to the ideal shape? Any turn, either direction, either side.
  function runeMatch(pts, ideal) {
    const N = 40, norm = p => { const q = p.map(o => ({ x: o.x, y: o.y })), xs = q.map(o => o.x), ys = q.map(o => o.y), x0 = Math.min(...xs), y0 = Math.min(...ys), m = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1, cx = q.reduce((a, o) => a + o.x, 0) / N, cy = q.reduce((a, o) => a + o.y, 0) / N; return q.map(o => ({ x: (o.x - cx) / m, y: (o.y - cy) / m })); };
    const S = typeof Strokes !== 'undefined' ? Strokes : require('./strokes.js'), A = norm(S.even(pts, N)), B0 = S.even(ideal, N), closed = Math.hypot(ideal[0].x - ideal[ideal.length - 1].x, ideal[0].y - ideal[ideal.length - 1].y) < 6; let best = 9;
    for (const flip of [1, -1]) for (const rev of [0, 1]) for (let sh = 0; sh < (closed ? N : 1); sh += 4) { let B = B0.map(o => ({ x: o.x * flip, y: o.y })); if (rev) B.reverse(); if (sh) B = B.slice(sh).concat(B.slice(0, sh)); for (let a = 0; a < 24; a++) { const c = Math.cos(a * Math.PI / 12), s = Math.sin(a * Math.PI / 12), C = norm(B.map(o => ({ x: o.x * c - o.y * s, y: o.x * s + o.y * c }))); let d = 0; for (let i = 0; i < N; i++) d += Math.hypot(A[i].x - C[i].x, A[i].y - C[i].y); best = Math.min(best, d / N); } }
    return clamp(1.12 - best / .2, 0, 1);
  }
  const runeText = q => q.id === 'herz' ? `${tr('Perfekte Runden heilen {0}% LP', Say.num((q.v / 5).toFixed(1)))}` : `${TECH[q.id].n} +${q.v}%`;
  // a new piece takes one part of the creature, every further improvement as many as it has stars
  const FORGE = (s, set, slot) => pieceOf(s, set, slot) ? pieceOf(s, set, slot).q : 1, canCraft = (s, set, slot) => (!pieceOf(s, set, slot) || pieceOf(s, set, slot).q < 5) && (s.mats[W.TROPHY[set].p[slot].m] || 0) >= FORGE(s, set, slot);
  // the next creature shows itself only after the first one was hunted: one new thing at a time
  const huntOpen = (s, k = 'keiler') => (s.crown > 0 || s.top >= W.BEASTS[k].at) && (k === 'keiler' || !!s.hunts.keiler), beastsOpen = s => Object.keys(W.BEASTS).filter(k => huntOpen(s, k)), TRAIL = 2, trailLeft = s => Math.max(0, TRAIL - s.trail), runesOpen = s => s.forged > 0, engraveCost = s => !Object.values(s.sets).some(a => Object.values(a).some(q => q.rune)) ? 0 : nice(questGold(s) * .6);
  // the three steps together: 0 to 1
  const precision = q => q.rune === undefined ? q.glut * .35 + q.naht * .65 : q.glut * .25 + q.naht * .45 + q.rune * .3;
  function forged(s, set, slot, P, rune) { const old = pieceOf(s, set, slot), gain = P > .84 ? 2 : P > .5 ? 1 : 0, q = Math.min(5, old ? old.q + gain : 1 + gain); (s.sets[set] = s.sets[set] || {})[slot] = { set, q, rune: rune || old && old.rune || null }; s.wear[slot] = set; s.forged++; return { q, was: old ? old.q : 0, gain }; }

  // ---------- the save
  const fresh = () => ({ v: 2, gold: 0, parts: 0, top: 0, at: 0, crown: 0, stars: [''], chest: 0, wins: 0, losses: 0, secs: 0, tut: 0, seen: {}, train: { strich: 0, kraft: 0, leben: 0, auge: 0, ruhe: 0, stand: 0, faust: 0, tritt: 0 }, gear: Object.fromEntries(Object.keys(GEAR).map(k => [k, { t: 0, l: 1 }])), gems: {}, sock: {}, tech: {}, quests: [], qn: 0, tower: { best: 0, run: null }, score: 0, arm: 'schwert', combos: {}, burg: {}, toll: 0, ruf: 0, joust: {}, labels: 0, mats: {}, sets: {}, wear: {}, hunts: {}, trail: 2, forged: 0 });
  // a game saved with the first version goes on: rank, gold, training and gear are kept
  function revive(o) {
    const f = fresh(); if (!o) return f; if (o.v === 2) { const s = { ...f, ...o }; s.train = { ...f.train, ...o.train }; s.gear = { ...f.gear, ...o.gear }; s.tower = { ...f.tower, ...o.tower }; if (!('burg' in o)) s.seen = { ...s.seen, v3: 0, old3: 1 }; if (!('ruf' in o)) { const q = s.wins / Math.max(1, s.wins + s.losses); s.ruf = s.wins < 20 ? 0 : q > .85 ? 24 : q > .7 ? 12 : 0; } if (!('mats' in o)) s.seen = { ...s.seen, old4: 1 }; if (o.troph) { for (const k in o.troph) { const q = o.troph[k]; (s.sets[q.set] = s.sets[q.set] || {})[k] = q; if (!(o.off || {})[k]) s.wear[k] = q.set; } delete s.troph; delete s.off; } return s; }
    if (o.v === 1) { f.top = f.at = Math.min(36, Math.round((o.next || 0) * 1.5)); f.gold = (o.gold || 0) + 60; f.wins = o.wins || 0; f.losses = o.losses || 0;  for (const k in o.train || {}) if (k in f.train) f.train[k] = o.train[k]; for (const k in o.gear || {}) if (f.gear[k]) f.gear[k] = { t: o.gear[k], l: 1 }; f.stars = ['1'.repeat(f.top)]; f.seen.news = 1; f.old = 1; } return f;
  }
  const starsAt = (s, i, c = s.crown) => { const m = +(s.stars[c] || '')[i] || 0; return m; }, bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), starSum = s => s.stars.reduce((a, t) => a + [...t].reduce((x, y) => x + bits(+y), 0), 0) + Object.values(s.joust || {}).reduce((a, m) => a + bits(m), 0);
  function setStars(s, i, m) { const c = s.crown, a = (s.stars[c] || '').padEnd(i + 1, '0').split(''); a[i] = String(+a[i] | m); s.stars[c] = a.join(''); }
  const CHEST = 12;

  function newQuest(s, rand) { const known = Object.keys(TECH).filter(t => knows(s, t)), have = s.quests.map(q => q.k), ks = Object.keys(W.QUESTS).filter(k => !have.includes(k) && (k !== 'perfekt' || s.top > 8)), k = ks[Math.floor(rand() * ks.length)], q = { k, n: Math.round(W.QUESTS[k][1] * (1 + Math.min(1, s.top / 90))), have: 0 }; if (k === 'tech') q.t = known[Math.floor(rand() * known.length)]; s.quests.push(q); }
  const questText = q => W.QUESTS[q.k][0].replace('{n}', q.n).replace('{t}', q.t ? TECH[q.t].n : ''), questGold = s => Math.round(24 * Math.pow(1.0315, levelOf(s.top, s.crown)) * 1.3);
  function questAdd(s, S) { const v = { luecke: S.gaps, parade: S.parries, perfekt: S.perfect, umwerfen: S.falls, sieg: S.won ? 1 : 0, teile: S.brokeHis, jubel: S.jubel }; for (const q of s.quests) q.have = Math.min(q.n, q.have + (q.k === 'tech' ? S.tech[q.t] || 0 : v[q.k] || 0)); }

  return { pace, eventOf, gangster, reputation, RUF, heat, HOT, HEAVY, TOWER, graze, PARTS, SLOT_OF, GEAR, ASCEND, TRAIN, KIND, STAGES, PER, CHEST, RANKS, clamp, rng, nice, landOf, rankOf, foe, enemy, hero, gritOf, failed, fighter, tasks, taskDone, moves, force, resolve, apply, rest, guard, gaps, plan, stanceMax, trainMax, trainCost, trainOpen, gearVal, gearCost, needsAscend, learnAt, knows, techLevel, techNext, gemOf, gemKey, dropGem, mergeGems, gemSum, fresh, revive, starsAt, bits, starSum, setStars, beast, runeMatch, runeText, need: FORGE, pieceOf, pieceOn, setCount, beastsOpen, canCraft, huntOpen, trailLeft, runesOpen, engraveCost, precision, forged, mend, armOf, armName, burgV, burgCost, burgOpen, burgMax, tollPer, CURVE, newQuest, questText, questGold, questAdd, levelOf };
})();
if (typeof module !== 'undefined') module.exports = Logic;
