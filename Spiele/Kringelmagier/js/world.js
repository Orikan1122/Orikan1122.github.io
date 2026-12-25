'use strict';
/* Kringelmagier: rules without pictures, part two. W is the stretch of road being walked: hazards, foes, bosses and all spells.
   World units: the wizard is about 62 tall, x runs to the right, h is the height above the ground.
   Whatever should be seen or heard is reported in W.ev and played by game.js. */
const World = (() => {
  const { clamp, rng, FORMS, ELEMS, MIXES, PAIR, melt, BOSSES, LAST, GRADE, neat, grade, power, points, node, signs, stars, chargeOf, pet, level, bonus, STAGE, landAt, pace, bite } = Logic;
  const speed = R => Math.min(262, 112 + level(R) * 3.7), COLD = ['eis', 'sturm', 'kristall', 'mond'], FLOATS = ['wind', 'schwer', 'mond'];
  const FOE = {
    kleks: { hp: 1, w: 17, h: 30, v: 26, pt: 10 }, nuss: { hp: 2, w: 17, h: 32, v: 56, pt: 20, spiky: 1 }, fleder: { hp: 1, w: 16, h: 24, v: 34, pt: 15, fly: 1 }, pilz: { hp: 1, w: 17, h: 44, v: 0, pt: 15 },
    golem: { hp: 5, w: 28, h: 82, v: 15, pt: 60, spiky: 1, big: 1 }, geist: { hp: 1, w: 20, h: 48, v: 0, pt: 40, fly: 1 }, elster: { hp: 1, w: 18, h: 24, v: 0, pt: 30, fly: 1 },
    qualle: { hp: 2, w: 19, h: 40, v: 12, pt: 20, fly: 1 }, wurm: { hp: 2, w: 17, h: 44, v: 0, pt: 25, spiky: 1 }, flieger: { hp: 1, w: 18, h: 18, v: 96, pt: 15, fly: 1 }, kaefer: { hp: 2, w: 22, h: 32, v: 24, pt: 30 },
    chamaeleon: { hp: 3, w: 24, h: 38, v: 18, pt: 40 }, mutter: { hp: 2, w: 27, h: 50, v: 18, pt: 25 },
    frosch: { hp: 1, w: 20, h: 32, v: 0, pt: 25 }, bonbon: { hp: 2, w: 18, h: 36, v: 66, pt: 25, spiky: 1 }, maus: { hp: 1, w: 20, h: 26, v: 0, pt: 25 }, schatten: { hp: 1, w: 20, h: 52, v: 30, pt: 35 }, boss: { hp: 9, w: 52, h: 130, v: 0, pt: 300, fly: 1, big: 1 },
  };
  const PROP = { hecke: { hp: 2, w: 18, h: 62 }, mauer: { hp: 5, w: 22, h: 108 }, pendel: { hp: 1, w: 20, h: 40 }, haenger: { hp: 1, w: 11, h: 50 }, tentakel: { hp: 2, w: 13, h: 84 }, huepfer: { hp: 99, w: 26, h: 26 }, stampfer: { hp: 3, w: 22, h: 60 }, komet: { hp: 1, w: 14, h: 30 } };
  // [name, from which depth, how often, only in these countries]
  const CHUNKS = [
    ['grube', 0, 5], ['hecke', 0, 3], ['kleks', 0, 4], ['kleks2', 1, 4], ['fleder', 1, 3], ['pilz', 1, 3], ['rune', 1, 3], ['nuss', 2, 3], ['doppel', 2, 3], ['see', 2, 3], ['geist', 2, 3], ['pendel', 3, 2], ['mauer', 3, 2], ['heckepilz', 3, 3], ['grubefleder', 3, 2], ['golem', 4, 2], ['elster', 4, 2], ['schar', 4, 3], ['seekleks', 5, 2], ['mutter', 6, 3], ['kaefer', 7, 3], ['geistgrube', 7, 2], ['chamaeleon', 9, 3], ['kaefergeist', 13, 2],
    ['huepfer', 0, 8, ['pilz']], ['haenger', 0, 8, ['gipfel']], ['fontaene', 0, 9, ['glut']], ['treibsand', 0, 6, ['sand']], ['wurm', 0, 8, ['sand']], ['qualle', 0, 8, ['meer']], ['blase', 0, 5, ['meer']], ['wolkenweg', 0, 10, ['wolken']], ['flieger', 0, 6, ['wolken', 'buch']], ['rune', 0, 6, ['buch']], ['buecher', 0, 6, ['buch']],
    ['rosen', 0, 16, ['moor']], ['frosch', 0, 16, ['moor']], ['treibsand', 0, 9, ['moor', 'zucker']], ['bonbon', 0, 18, ['zucker']], ['huepfer', 0, 14, ['zucker']], ['stampfer', 0, 16, ['uhr']], ['maus', 0, 14, ['uhr']], ['zahnweg', 0, 14, ['uhr']], ['schatten', 0, 20, ['nacht']], ['haenger', 0, 8, ['nacht']], ['dachweg', 0, 12, ['nacht']], ['komet', 0, 18, ['stern']], ['mondweg', 0, 16, ['stern']],
  ];

  function road(S, R, view = 340) {
    if (R.endless) return trail(S, R, view);
    const N = node(R), hard = N.t === 'gefahr', r = rng(R.seed * 7 + R.book * 577 + R.chapter * 131 + R.row * 17 + R.col), v = speed(R) + (hard ? 10 : 0), lv = level(R), d = lv + (hard ? 2 : 0), sea = N.theme === 'meer', space = N.theme === 'stern', C = R.chapter > 5 ? lv - (R.book - 1) * 5 : 0;
    const W = world(S, R, view, N, r, v, d, Math.floor((lv - Math.max(0, C - 28)) / 7 + Math.max(0, C - 28) / 14)), { add, pit, star } = W; let x = 330;
    if (N.t === 'runen') { W.v = 0; W.len = Infinity; W.mem = { round: 0, seq: [], i: 0, st: 'warte', t: 0, won: 0 }; return W; }
    if (R.first && !R.roads) { // the very first steps: three signs, three situations
      pit(x, 62); add('lehre', x - 58, { s: 'dach', at: [x - 40, 120] }); x += 330; add('kleks', x, { calm: 1 }); add('lehre', x - 175, { s: 'strich', at: [x, 20], foe: 1 }); x += 330; add('pilz', x, { calm: 1 }); add('lehre', x - 215, { s: 'kreis', at: [x - 215, 32], shot: 1 }); x += 330;
    }
    if (R.learn) x = lesson(W, S, x);
    if (N.t === 'boss') { add('boss', x + 60); W.len = Infinity; W.next = x + 420; W.par = 8 + rounds(R) * 11; return W; }
    const n = (R.first && !R.roads ? 6 : 11) + Math.min(6, d >> 1), pool = CHUNKS.filter(c => c[1] <= d && (!c[3] || c[3].includes(N.theme)) && (c[0] !== 'elster' || R.elems.length) && !(R.first && !R.roads && c[3])); let last = '';
    for (let i = 0; i < n; i++) {
      const w = c => c[0] === last ? 0 : c[2] * (c[1] && c[1] >= d - 2 ? 1.5 : 1); let q = r() * pool.reduce((s, c) => s + w(c), 0), c = pool[0]; for (const o of pool) { q -= w(o); if (w(o) && q <= 0) { c = o; break; } } last = c[0];
      x = chunk(W, last, x, r, d); x += v * Math.max(.8, 2.15 - d * .046) * (.9 + r() * .3);
      if (N.t === 'truhe' && i % 2) for (let j = 0; j < 6; j++) star(x - 90 + j * 18, 40 + (j % 2) * 26); if (N.t === 'quelle' && (i === 2 || i === n - 2)) W.hearts.push({ x: x - 60, h: 74 });
    }
    if (hard && d > 5) { add('golem', x + 80, { champ: 1, el: ELEMS[r() * 4 | 0] }); x += 300; }
    W.len = x + 80; W.par = Math.round(W.len / v + W.items.length * .5 + W.pits.length * .42 + 1); return W;
  }
  // a new sign gets its own stage first
  function lesson(W, S, x) {
    const { R, add, pit } = W;
    const k = R.learn, L = (dx, s, at, o) => add('lehre', x + dx, { s, at: [x + at[0], at[1]], ...o }); W.need = k;
    if (k === 'zack') { for (const i of [0, 46, 92]) add('kleks', x + 120 + i, { calm: 1 }); L(-70, 'zack', [150, 70]); }
    else if (k === 'mix') { const [a, b] = R.elems, m = melt(a, b); W.need = m; for (const i of [0, 34, 68]) add('kleks', x + 92 + i, { calm: 1 }); L(-190, a, [-60, 130], { mix: 1 }); L(-150, b, [-20, 130], { mix: 2 }); L(-70, 'kreis', [118, 22], { spot: 1, mix: 3 }); }
    else { L(-190, k, [-60, 130]); if (k === 'feuer') { for (const i of [0, 34, 68]) add('kleks', x + 92 + i, { calm: 1 }); L(-70, 'kreis', [118, 22], { spot: 1 }); } if (k === 'eis') { pit(x + 40, 190, 20); L(-30, 'strich', [135, 4], { spot: 1 }); } if (k === 'wind') { pit(x + 40, 190, 40); L(-4, 'kreis', [-4, 34], { self: 1 }); } if (k === 'wald') { pit(x + 40, 170, 20); add('kleks', x + 330, { calm: 1 }); L(-30, 'strich', [125, 4], { spot: 1 }); } S.seen['l-' + k] = 1; }
    if (k === 'schwer') { pit(x + 40, 330, 0); L(-16, 'dach', [-16, 124]); for (let i = 0; i < 9; i++) W.star(x + 70 + i * 34, 222); } S.seen['l-' + k] = 1; const long = k === 'schwer' ? 700 : 520;
    R.learn = null; return x + long;
  }
  const rounds = R => [3, 3, 3, 4, 5, 4, 4, 4, 4, 5][(R.chapter - 1) % LAST] + Math.floor((R.book - 1) / 3);
  // real seconds, so slow motion counts too; it stands still during lessons and after the goal
  function clock(W, dt) { if (W.endless && !W.wait && !W.over) W.R.all += dt; if (W.par && !W.wait && !W.over && !W.stop) { W.clock += dt; W.R.time = (W.R.time || 0) + dt; W.R.all = (W.R.all || 0) + dt; } }
  const air = W => { W.G = W.theme === 'meer' ? 540 : W.theme === 'stern' ? 640 : 980; W.J = W.theme === 'meer' ? 330 : W.theme === 'stern' ? 360 : 440; return W; };
  function world(S, R, view, N, r, v, d, tough) {
    const W = {
      R, S, r, v, d, view, theme: N.theme, kind: N.t, t: 0, x: 0, h: 0, vh: 0, on: true, air: 0, coyote: 0, inv: 0, dash: 0, glide: 0, float: 0, floatH: 54, bounce: 0, floe: false, slam: null, snow: 0, mist: 0, shield: null, chain: [], hurtT: 0, combo: 0, comboT: 0, fresh: false, pure: false, G: 980, J: 440,
      pits: [], sand: [], items: [], foes: [], props: [], shots: [], bolts: [], zones: [], plats: [], twist: [], spirits: [], bombs: [], stars: [], hearts: [], runes: [], wait: null, len: 0, over: 0, ev: [], id: 0, boss: null, rub: null, blind: null, healT: 0, stolen: null, need: null, hits: 0, petT: 6, tough, mem: null, clock: 0, par: 0, fast: 0, dark: 0, lit: 0,
    };
    const add = (k, x, o = {}) => W.items.push({ k, x, ...o }), star = (x, h) => W.stars.push({ x, h }), arc = (a, b, top, n = 5) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; star(a + (b - a) * t, 34 + Math.sin(t * Math.PI) * top); } };
    const pit = (x, w, tall = 62) => { W.pits.push({ a: x, b: x + w }); if (tall) arc(x - 12, x + w + 12, tall); };
    return air(Object.assign(W, { add, pit, star, arc }));
  }
  // ---- the endless road is laid one country at a time; at the gate the next one begins
  const METRE = 20;
  function trail(S, R, view) {
    const p = pace(R, R.at), W = world(S, R, view, { theme: landAt(R, R.leg), t: 'endlos' }, rng(R.seed + R.leg * 613), p.v, p.d, 0); Object.assign(W, { endless: 1, m0: R.at, len: Infinity, gx: 330 }); leg(W, S); return W;
  }
  function leg(W, S) {
    const { R, r } = W, goal = ((Math.floor(R.at / STAGE + .2) + 1) * STAGE - W.m0) * METRE, now = W.v; let x = W.gx, last = '', heart = R.leg > 9 && R.leg % 2; if (R.learn) x = lesson(W, S, x);
    while (x < goal - 330) {
      const p = pace(R, W.m0 + x / METRE), d = W.d = p.d; W.v = p.v; W.tough = Math.floor(Math.min(d, 28) / 7 + Math.max(0, d - 28) / 12);
      const pool = CHUNKS.filter(c => c[1] <= d && (!c[3] || c[3].includes(W.theme)) && (c[0] !== 'elster' || R.elems.length)), w = c => c[0] === last ? 0 : c[2] * (c[3] ? 1.3 : 1); let q = r() * pool.reduce((s, c) => s + w(c), 0), c = pool[0]; for (const o of pool) { q -= w(o); if (w(o) && q <= 0) { c = o; break; } } last = c[0];
      x = chunk(W, last, x, r, d); x += p.v * p.gap * (.9 + r() * .3); if (!heart && x > goal - STAGE * METRE * .5) { heart = true; W.hearts.push({ x: x - 60, h: 74 }); }
    }
    if (W.d > 9 && r() < .6) { W.add('golem', x + 40, { champ: 1, el: ELEMS[r() * 4 | 0] }); x += 260; }
    W.gate = Math.max(goal, x + 60); W.v = now;
  }
  // through the gate: a new country, and a short stretch to catch one's breath
  function turn(W, S) { const { R } = W; W.theme = landAt(R, R.leg); air(W); W.turning = 0; W.gate = 0; W.stolen = null; for (const k of ['items', 'foes', 'props', 'shots', 'pits', 'sand', 'runes', 'spirits']) W[k] = []; W.gx = W.x + clamp(W.view, 280, 400) + 60; leg(W, S); }
  // stones, wheels and leaves to hop across
  function hops(W, x, k, n, g, w, h) { W.pits.push({ a: x, b: x + g * (n + 1) + w * n }); for (let i = 0; i < n; i++) { const c = x + g + i * (g + w), y = h(i); W.plats.push({ x0: c, x1: c + w, h0: y, h1: y, base: y, k, t: 1e9, t0: 1e9, born: 9, land: 1, ph: W.r() * 6 }); W.arc(c + 16, c + w - 16, 10 + y, 2); } W.arc(x, x + g, 60, 3); return x + g * (n + 1) + w * n; }
  function chunk(W, k, x, r, d) {
    const v = W.v, land = W.theme, add = (kk, xx, o = {}) => W.add(kk, xx, d > 3 && FOE[kk] && !['geist', 'elster', 'boss', 'chamaeleon', 'wurm', 'flieger', 'schatten'].includes(kk) && r() < Math.min(.5, .14 + d * .013) ? { ...o, el: ELEMS[r() * 4 | 0] } : o), pw = v * (.46 + r() * .16) * (land === 'meer' ? 1.15 : land === 'stern' ? 1.1 : 1), forms = W.R.zack ? FORMS : FORMS.slice(0, 3), seals = n => Array.from({ length: n }, () => forms[r() * forms.length | 0]);
    switch (k) {
      case 'grube': W.pit(x, pw); return x + pw;
      case 'doppel': { const g = v * .75; W.pit(x, pw * .9); W.pit(x + pw * .9 + g, pw * .9); return x + pw * 1.8 + g; }
      case 'see': { const w = v * (1.05 + r() * .2); W.pit(x, w, 100); return x + w; }
      case 'hecke': W.add('hecke', x); return x + 20;
      case 'mauer': case 'buecher': W.add('mauer', x); return x + 30;
      case 'pendel': W.add('pendel', x, { ph: r() * 6 }); return x + 30;
      case 'kleks': add('kleks', x + 40); return x + 40;
      case 'kleks2': add('kleks', x + 40); add('kleks', x + 86 + r() * 30); return x + 100;
      case 'schar': for (let i = 0; i < 4 + (d > 15) + (d > 30); i++) add(i % 3 === 2 ? 'nuss' : 'kleks', x + 40 + i * 42); return x + 180;
      case 'fleder': add('fleder', x + 60); if (d > 4) add('fleder', x + 130); return x + 60;
      case 'pilz': add('pilz', x + 60); if (d > 12) add('pilz', x + 120); return x + 80;
      case 'nuss': case 'kaefer': case 'mutter': case 'chamaeleon': add(k, x + 60); return x + 60;
      case 'golem': add('golem', x + 60); return x + 110;
      case 'geist': add('geist', x, { seals: seals(Math.min(5, 2 + (d > 5) + (d > 11) + (d > 20))) }); return x + v * 2.2;
      case 'kaefergeist': add('kaefer', x + 50); add('geist', x + 90, { seals: seals(3) }); return x + v * 2.2;
      case 'elster': add('elster', x); return x + v * 1.2;
      case 'heckepilz': W.add('hecke', x); add('pilz', x + 90); return x + 110;
      case 'grubefleder': W.pit(x, pw); add('fleder', x + pw + 90); return x + pw + 60;
      case 'seekleks': W.pit(x, v * 1.05, 100); add('kleks', x + v * 1.05 + 90); return x + v * 1.05 + 80;
      case 'geistgrube': add('geist', x - 40, { seals: seals(2) }); W.pit(x + v * 1.1, pw); return x + v * 1.1 + pw;
      case 'rune': { const s = signs(W.R); W.runes.push({ x: x + 70, h: 128, k: s[r() * s.length | 0], t: 0 }); return x + 90; }
      // what only one country has
      case 'huepfer': { const w = v * 1.25; W.add('huepfer', x); W.pits.push({ a: x + 46, b: x + 46 + w }); W.arc(x + 20, x + 60 + w, 150, 8); return x + 60 + w; }
      case 'haenger': W.add('haenger', x + 20); if (d > 4) W.add('haenger', x + 96); if (d > 13) W.add('haenger', x + 172); return x + 130;
      case 'fontaene': { const w = pw * 1.1; W.pit(x, w, 0); W.add('fontaene', x + w / 2, { cd: r() * 1.2 }); return x + w; }
      case 'treibsand': { const w = v * 1.2; W.sand.push({ a: x, b: x + w }); add(r() < .5 ? 'kleks' : 'nuss', x + w + 30); return x + w; }
      case 'wurm': W.add('wurm', x + 70); if (d > 12) W.add('wurm', x + 200); return x + 90;
      case 'qualle': add('qualle', x + 60, { ph: r() * 6 }); if (d > 9) add('qualle', x + 130, { ph: r() * 6 }); return x + 90;
      case 'blase': W.hearts.push({ x: x + 20, h: 60, k: 'blase' }); W.pit(x + 90, v * 1.7, 24); return x + 90 + v * 1.7;
      case 'wolkenweg': { const g = v * .62, w = 92; W.pits.push({ a: x, b: x + g * 3 + w * 2 }); for (const i of [0, 1]) { const c = x + g + i * (g + w), h = i ? 14 + r() * 26 : r() * 20; W.plats.push({ x0: c, x1: c + w, h0: h, h1: h, k: 'wolke', t: 1e9, t0: 1e9, born: 9, land: 1 }); W.arc(c + 20, c + w - 20, 10, 3); W.arc(c - g + 6, c - 6, 60, 3); } return x + g * 3 + w * 2; }
      case 'rosen': return hops(W, x, 'rose', 3, v * .46, 84, () => 4 + r() * 8);
      case 'zahnweg': return hops(W, x, 'zahn', 2, v * .55, 96, i => 24 + i * 12);
      case 'dachweg': return hops(W, x, 'dach', 2, v * .5, 120, i => i ? 10 + r() * 24 : r() * 16);
      case 'mondweg': return hops(W, x, 'mond', 2, v * .74, 90, i => i ? 14 + r() * 30 : r() * 22);
      case 'frosch': add('frosch', x + 60); if (d > 28) add('frosch', x + 160); return x + 110;
      case 'bonbon': add('bonbon', x + 60); if (d > 28) add('bonbon', x + 170); return x + 110;
      case 'maus': add('maus', x + 60); add('maus', x + 118); return x + 110;
      case 'schatten': add('schatten', x + 60); if (d > 32) add('schatten', x + 128); return x + 110;
      case 'stampfer': W.add('stampfer', x + 20, { ph: r() * 2.3 }); if (d > 34) W.add('stampfer', x + 160, { ph: r() * 2.3 }); return x + 110;
      case 'komet': for (let i = 0; i < 2 + (d > 40); i++) W.add('komet', x + 20 + i * v * .62, { late: r() }); return x + v * .8;
      case 'flieger': add('flieger', x + 60, { h: 34 + r() * 20 }); if (d > 5) add('flieger', x + 190, { h: 40 + r() * 60 }); return x + 120;
    } return x;
  }

  // ================= small helpers =================
  const emit = (W, t, o = {}) => W.ev.push({ t, ...o }), tally = (W, k, n = 1, top = false) => W.ev.push({ t: 'tally', k, n, top }), mid = W => ({ x: W.x, h: W.h + 32 }), live = e => !e.dead, mult = W => Math.min(6, 1 + Math.floor(W.combo / 3));
  const pitAt = (W, x) => W.pits.find(p => x > p.a && x < p.b), page = (W, k) => emit(W, 'page', { k }), high = e => e.h + FOE[e.k].h / 2;
  const seen = (W, back = 20) => e => live(e) && e.x > W.x - back && e.x < W.x + W.view + 20 && e.st !== 'tief', target = W => e => seen(W)(e) && !e.seals && (e.k !== 'boss' || e.st === 'stun');
  const segDist = (x, h, a, b) => { const dx = b.x - a.x, dh = b.h - a.h, L = dx * dx + dh * dh || 1, t = clamp(((x - a.x) * dx + (h - a.h) * dh) / L, 0, 1); return Math.hypot(x - a.x - dx * t, h - a.h - dh * t); };
  function gain(W, n) { const R = W.R; R.part = (R.part || 0) + n * stars(W.S, R); const k = Math.floor(R.part); R.part -= k; R.dust += k; tally(W, 'stern', R.dust, true); }
  function floor(W, x, h) { // the highest thing to stand on that is not above the knee
    let y = pitAt(W, x) ? -Infinity : 0, on = null; for (const p of W.plats) if (x >= p.x0 && x <= p.x1) { const q = p.h0 + (p.h1 - p.h0) * (x - p.x0) / Math.max(1, p.x1 - p.x0); if (q > y && q <= h + 20) { y = q; on = p; } } return { y, on };
  }
  function heal(W, n, x, h) { const R = W.R; if (R.hp >= R.max) return false; R.hp = Math.min(R.max, R.hp + n); tally(W, 'heil', n); emit(W, 'heil', { x, h }); return true; }
  function hurt(W, why) {
    if (W.inv > 0 || W.over || W.mist > 0) return false; const R = W.R;
    if (W.shield) { const s = W.shield; s.n--; W.inv = .5; emit(W, 'block', { x: W.x, h: W.h + 32, k: s.k }); if (s.n <= 0) { drop(W); } return false; }
    if (pet(W.S, 'igel') && W.petT <= 0) { W.petT = [0, 30, 22, 15][pet(W.S, 'igel')]; W.inv = .7; emit(W, 'block', { x: W.x, h: W.h + 32, k: 'tinte', pet: 1 }); return false; }
    R.hp = Math.max(0, R.hp - (W.endless ? bite(R, R.m) : 1)); W.hits++; W.inv = 1.4; W.hurtT = .5; W.combo = 0; emit(W, 'hurt', { x: W.x, h: W.h + 32, why }); if (R.mods.rache) blast(W, W.x, W.h + 30, 150, 3, null, 'tinte'); if (R.hp <= 0) { W.over = -1; emit(W, 'dead'); } return true;
  }
  function drop(W) { const s = W.shield; W.shield = null; if (s && FLOATS.includes(s.k)) W.float = 0; if (s && s.k === 'funken') blast(W, W.x, W.h + 32, 140, 3, 'funken', 'funken'); }
  function kill(W, e, el, form) {
    e.dead = true; const R = W.R, m = mult(W), F = FOE[e.k]; R.kills++; R.score += Math.round(F.pt * m * (1 + (R.book - 1) * .25) * (e.champ ? 3 : 1)); emit(W, 'kill', { x: e.x, h: high(e), k: e.k, el, m }); tally(W, 'kill'); tally(W, 'el-' + (el && PAIR[el] ? PAIR[el][0] : el || 'tinte'));
    const n = e.k === 'boss' ? 26 : e.champ ? 12 : e.k === 'golem' ? 6 : e.k === 'geist' || e.k === 'chamaeleon' ? 4 : 2; for (let i = 0; i < n + (R.mods.sammler ? 1 : 0) + (e.glitter ? 4 : 0); i++) W.stars.push({ x: e.x, h: e.h + 20, vx: 60 + W.r() * 120, vh: 180 + W.r() * 120, loose: 1 });
    if (e.k === 'elster' && W.stolen) giveBack(W); if (e.k === 'mutter' && form !== 'tief') for (const s of [-1, 1]) W.foes.push(make(W, { k: 'kleks', x: e.x + s * 16, el: e.el }, { h: 24, fall: 1, kx: s * 60 + 50, kh: 190 }));
    if (R.mods.blut && ++R.blut >= 25) { R.blut = 0; heal(W, 1, e.x, e.h + 40); } if (R.mods.blut && !R.blut) R.blut = R.blut || 0; if (R.mods.knall) for (const o of W.foes) if (live(o) && o !== e && !o.seals && Math.hypot(o.x - e.x, o.h - e.h) < 78) { emit(W, 'boom', { x: e.x, h: e.h + 16, r: 50, el: el || 'tinte' }); hit(W, o, 1, el, 'knall'); }
  }
  const giveBack = W => { const s = W.stolen; W.stolen = null; W.R.el = s.k; W.R.charge = s.n; emit(W, 'back', { k: s.k }); };
  // every hit goes through here: seals, armour, hunger for one element, ice that shatters, vines that burn
  function hit(W, e, n, el, form) {
    if (!live(e) || e.seals || e.st === 'tief' || e.k === 'boss' && e.st !== 'stun') return false; const at = { x: e.x, h: high(e) };
    if (e.k === 'kaefer' && (form === 'strich' || form === 'dash') && !(e.ice > 0) && !(e.root > 0) && !PAIR[el]) { emit(W, 'klonk', at); return false; }
    if (e.k === 'schatten' && !el && form !== 'splitter') { emit(W, 'husch', at); return false; }
    if (el && e.el === el) { if (!e.fed) { e.fed = 1; e.hp++; } emit(W, 'schmatz', { ...at, el }); return false; }
    if (e.ice > 0 && el === 'feuer') steam(W, at); else if (e.ice > 0 && !COLD.includes(el)) { n = n * 3 + 1; e.ice = 0; emit(W, 'splitter', at); page(W, 'r-splitter'); tally(W, 'mischung'); for (const o of W.foes) if (o !== e && live(o) && !o.seals && Math.abs(o.x - e.x) < 90) hit(W, o, 1, null, 'splitter'); if (!live(e)) return true; }
    if (e.root > 0 && !e.haze && (el === 'feuer' || el === 'funken') && !e.lit) { e.lit = 1; n += 2; wildfire(W, e.x); if (!live(e)) return true; }
    if (n <= 0) return false; n *= W.pow || 1; e.hp -= n; if (e.hp < .05) e.hp = 0; e.flash = .14; emit(W, 'hit', { ...at, n: Math.max(1, Math.round(n)), el, k: e.k }); if (e.k === 'boss') { e.bruise = (e.bruise || 0) + n; return true; } if (e.hp <= 0) kill(W, e, el, form); return true;
  }
  const tie = (e, t) => { if (e.k !== 'boss' && !e.seals && e.el !== 'wald' && e.k !== 'flieger') e.root = Math.max(e.root || 0, t); };
  // gravity: something falls the way the player wants. dx, dh is the direction, afterwards it drops back and crashes
  const flatten = (W, e, t) => { if (e.k === 'boss' || e.seals || e.k === 'wurm') return; e.flat = Math.max(e.flat || 0, t); if (e.h > 0 && !e.fall) { e.fall = 1; e.leap = 0; e.kx = 0; e.kh = -380; } };
  function tumble(W, e, dx, dh, P, n = 1) {
    if (e.k === 'boss' || e.seals || e.k === 'wurm') return; const k = FOE[e.k].big ? .5 : 1; e.leap = 0; if (dh < -.6) { e.crash = n + P.n; if (e.h > 8) { e.fall = 1; e.kx = 0; e.kh = -460; e.gt = 0; } flatten(W, e, 2 * P.w); return; }
    e.fall = 1; e.gx = dx * 1150 * k; e.gh = dh * 950 * k; e.gt = .5 + .16 * P.w; e.kx = dx * 140 * k; e.kh = Math.max(110, dh * 220); e.crash = n + P.n + (dh > .5 ? 1 : 0);
  }
  const freeze = (W, e, t) => { if (e.k === 'boss' || e.seals || e.el === 'eis' || e.st === 'tief') return; e.ice = Math.max(e.ice || 0, t); emit(W, 'frost', { x: e.x, h: high(e) }); };
  function steam(W, at, t = 2.6) { emit(W, 'dampf', at); page(W, 'r-dampf'); tally(W, 'mischung'); W.shots = W.shots.filter(s => s.good); for (const o of W.foes) if (seen(W, 60)(o)) { tie(o, t); o.haze = t; } }
  function wildfire(W, x) { emit(W, 'lauf', { x, h: 10 }); page(W, 'r-lauf'); tally(W, 'mischung'); for (const z of W.zones) if (z.k === 'wald' && !z.gone) { z.gone = 1; z.t = 0; emit(W, 'boom', { x: (z.x0 + z.x1) / 2, h: 14, r: (z.x1 - z.x0) / 2 + 26, el: 'feuer' }); for (const o of W.foes) if (live(o) && o.x > z.x0 - 30 && o.x < z.x1 + 30 && o.h < 60) hit(W, o, 3, 'feuer', 'lauf'); } for (const o of W.foes) if (live(o) && o.root > 0 && !o.lit && !o.haze) hit(W, o, 1, 'feuer', 'lauf'); }
  function smash(W, p, n, el) {
    if (p.dead || p.k === 'huepfer') return; if (p.k === 'mauer' && el !== 'wald' && el !== 'feuer' && !PAIR[el]) n = Math.min(n, 3); if (p.k === 'hecke' && el === 'feuer' || p.k === 'pendel' || p.k === 'haenger' || p.k === 'komet') n = 9; p.hp -= n * (W.pow || 1); p.flash = .14; const at = { x: p.x, h: p.k === 'pendel' || p.k === 'haenger' || p.k === 'komet' || p.k === 'stampfer' ? p.by + 10 : PROP[p.k].h / 2, k: p.k, el };
    if (p.hp <= 0) { p.dead = true; W.R.score += 5 * mult(W); emit(W, 'crash', at); W.stars.push({ x: p.x, h: 40, vx: 90, vh: 220, loose: 1 }); } else emit(W, 'chip', at);
  }
  const propAt = p => p.k === 'pendel' || p.k === 'komet' ? [p.bx, p.by] : p.k === 'haenger' ? [p.x, p.by] : p.k === 'stampfer' ? [p.x, p.by + 24] : [p.x, null], idle = p => p.k === 'komet' && p.go === undefined;
  function blast(W, x, h, r, n, el, look) { // one round bang
    let c = 0; for (const e of W.foes) if (seen(W, 80)(e) && Math.hypot(e.x - x, high(e) - h) < r + FOE[e.k].w && hit(W, e, n, el, 'kreis')) c++; for (const p of W.props) if (!p.dead) { const [px, ph] = propAt(p); if (Math.hypot(px - x, (ph ?? clamp(h, 0, PROP[p.k].h)) - h) < r + 8) { smash(W, p, n + 1, el); c++; } } W.shots = W.shots.filter(o => o.good || Math.hypot(o.x - x, o.h - h) >= r); emit(W, 'boom', { x, h, r, el: look || 'tinte' }); return c;
  }

  // ================= spells =================
  // s: { k, q, x, h, r, a:{x,h}, b:{x,h} } in world units. Returns what happened, for the words on the screen.
  function cast(W, S, s) {
    const R = W.R, k = s.k; if (W.over) return { ok: false }; if (!signs(R).includes(k)) return { ok: false, why: 'fremd', k }; const q = neat(S, R, s.q), perfect = q >= GRADE[2], clean = q >= GRADE[1], pow = power(q), pts = Math.round(points(q) * mult(W) * (1 + (R.book - 1) * .25)), won = { q, pts, grade: grade(q), perfect, clean };
    if (W.mem) return remember(W, k, won);
    // a jump drawn a moment too early waits until he is back on his feet
    if (k === 'dach' && !W.wait && !W.on && W.coyote <= 0 && W.air <= 0 && !(W.later && W.later.now) && !W.foes.some(e => live(e) && e.seals && e.seals[0] === k)) { W.later = { s, t: .5 }; return { ok: true, k, later: true }; }
    if (W.rub && W.rub.t < W.rub.on && W.rub.x(s, W)) { emit(W, 'rubbed', { x: s.x, h: s.h }); return { ok: false, why: 'radiert' }; }
    R.casts++; if (perfect) { if (W.par && !W.stop) { W.par++; W.plus = (W.plus || 0) + 1; } R.perfect++; tally(W, 'perfekt'); if (R.mods.funkel) W.stars.push({ x: s.x, h: s.h, vx: 40, vh: 120, loose: 1 }); }
    const l = W.wait; if (l) { if (l.s !== k) return { ok: false, why: 'lehre', k }; W.wait = null; if (l.self || l.shot) { s.x = W.x; s.h = W.h + 32; } if (l.spot && Math.abs(s.x - l.at[0]) > 130) { s.a = { x: l.at[0] - 60, h: 6 }; s.b = { x: l.at[0] + 60, h: 6 }; s.x = l.at[0]; s.h = 24; } }
    if (ELEMS.includes(k)) {
      if (W.stolen && (W.stolen.k === k || (PAIR[W.stolen.k] || []).includes(k))) return { ok: false, why: 'weg' }; const m = S.mix && W.pure && ELEMS.includes(R.el) ? melt(R.el, k) : null, el = m || k; if (!(R.el === el && W.pure)) W.fresh = true;
      R.el = el; R.charge = chargeOf(S, R, el) + (q >= GRADE[3] ? 1 : 0); W.pure = true; R.score += pts; emit(W, m ? 'schmelze' : 'element', { k: el, x: W.x, h: W.h + 60 }); W.lit = 1.6; if (m) tally(W, 'schmelz'); const broke = seal(W, k); rune(W, k); touch(W, clean || broke); return { ok: true, k, el, ...won, element: true, mix: m, done: broke };
    }
    const el = R.el, name = (el || 'tinte') + '-' + k, P = { el, perfect, q, lvl: el ? PAIR[el] ? Math.max(...PAIR[el].map(e => R.lvl[e] || 0)) : R.lvl[el] || 0 : R.mods.klecks || 0, f: W.fresh && el ? 1 + (R.mods.frisch || 0) : 0 }; P.n = P.lvl + P.f + (R.mods.glas ? 2 : 0); P.w = .8 + q * .55 + P.lvl * .2;
    const done = seal(W, k), f = { strich, kreis, dach, zack }[k], act = () => strong(W, pow, () => el && PAIR[el] ? fuse(W, k, s, P) : f(W, s, P)), did = act(); if (did === false && !done) return { ok: false, why: 'luft', k };
    if (el) { W.lit = 1.6; if (W.fresh) emit(W, 'fresh', { x: W.x, h: W.h + 60, el }); W.fresh = false; W.pure = false; if (R.el === el && --R.charge <= 0) { R.el = null; R.charge = 0; emit(W, 'leer', { x: W.x, h: W.h + 60, k: el }); } }
    if (R.mods.echo && (R.echo = (R.echo || 0) + 1) % 5 === 0 && k !== 'dach') { emit(W, 'echo', { x: s.x, h: s.h }); act(); }
    page(W, name); rune(W, k); touch(W, clean || did > 0 || done); R.score += pts; return { ok: true, k, el, name, ...won, done };
  }
  // everything a spell does or leaves behind is as strong as its sign was clean
  function strong(W, pow, f) {
    const lists = ['zones', 'bombs', 'spirits', 'twist', 'bolts']; for (const l of lists) for (const o of W[l]) o.old = 1; W.pow = pow; const r = f(); W.pow = 1; for (const l of lists) for (const o of W[l]) if (!o.old) { o.n *= pow; o.old = 1; } if (W.slam && !W.slam.old) { W.slam.n *= pow; W.slam.old = 1; } return r;
  }
  // back to plain ink whenever the player wants
  function ink(W) { const R = W.R; if (!R.el || W.wait || W.stolen) return false; emit(W, 'leer', { x: W.x, h: W.h + 60, k: R.el, own: 1 }); R.el = null; R.charge = 0; W.fresh = W.pure = false; return true; }
  function touch(W, good) { if (good) { W.combo++; W.R.best = Math.max(W.R.best, W.combo); W.comboT = 6; tally(W, 'kette', W.combo, true); emit(W, 'combo', { n: W.combo, m: mult(W) }); } }
  function rune(W, k) { for (const o of W.runes) if (!o.got && o.k === k && o.x > W.x - 40 && o.x < W.x + W.view) { o.got = 1; tally(W, 'rune'); if (W.R.el) W.R.charge = Math.max(W.R.charge, chargeOf(W.S, W.R, W.R.el)); for (let i = 0; i < 7; i++) W.stars.push({ x: o.x, h: o.h, vx: W.r() * 120 - 20, vh: 60 + W.r() * 160, loose: 1 }); emit(W, 'rune', { x: o.x, h: o.h, k }); return; } }
  function seal(W, k) {
    let any = false; for (const e of W.foes) if (live(e) && e.seals && e.seals.length && e.x < W.x + W.view + 30 && (e.k !== 'boss' || e.st === 'siegel') && e.seals[0] === k) {
      any = true; e.seals.shift(); e.flash = .16; emit(W, 'siegel', { x: e.x, h: e.h + FOE[e.k].h + 14, k, left: e.seals.length }); if (e.seals.length) continue; if (e.k !== 'boss') { e.seals = null; kill(W, e, W.R.el); } else if (e.duel && --e.need > 0) challenge(W, e); else { e.st = 'stun'; e.t2 = 3.2; e.bruise = 0; W.rub = null; W.dark = W.fast = 0; e.tongue = null; emit(W, 'taumel', { x: e.x, h: 60 }); }
    } return any;
  }
  const bolt = (W, t, n, el, o = {}) => W.bolts.push({ x: W.x + 18, h: W.h + 66, to: t, n, el, t: 0, ...o });
  const nearest = W => [...W.foes.filter(target(W)), ...W.props.filter(p => !p.dead && !idle(p) && p.k !== 'huepfer' && p.x > W.x && p.x < W.x + W.view)].sort((a, b) => a.x - b.x);
  const cover = (W, x0, x1) => W.pits.find(p => p.b > x0 - 90 && p.a < x1 + 90 && p.b > W.x);
  function span(W, p, k, t) { const old = W.plats.find(q => q.pit === p); if (old) W.plats.splice(W.plats.indexOf(old), 1); W.plats.push({ x0: p.a - 12, x1: p.b + 12, h0: 0, h1: 0, k, t, t0: t, pit: p, born: 0 }); emit(W, 'bruecke', { x: (p.a + p.b) / 2, h: 0, k }); }
  const plank = (W, x0, x1, h0, h1, k, t, ramp) => { W.plats.push({ x0, x1, h0, h1, k, t, t0: t, born: 0, ramp }); emit(W, 'bruecke', { x: (x0 + x1) / 2, h: (h0 + h1) / 2, k }); };
  // what a line touches
  function along(W, s, far) {
    const a = s.a.x <= s.b.x ? s.a : s.b, b = a === s.a ? s.b : s.a; return { a, b, slope: (b.h - a.h) / Math.max(1, b.x - a.x), T: W.foes.filter(e => seen(W, 60)(e) && segDist(e.x, high(e), a, b) < FOE[e.k].w + far), Q: W.props.filter(p => !p.dead && !idle(p) && p.k !== 'huepfer' && (p.k === 'komet' ? segDist(p.bx, p.by, a, b) < 40 : p.k === 'stampfer' ? segDist(p.x, clamp((a.h + b.h) / 2, p.by, 240), a, b) < 30 + far : p.k === 'pendel' ? segDist(p.bx, p.by, a, b) < 34 || segDist((p.x + p.bx) / 2, (240 + p.by) / 2, a, b) < 40 : p.k === 'haenger' ? segDist(p.x, p.by, a, b) < 40 : segDist(p.x, clamp((a.h + b.h) / 2, 4, PROP[p.k].h), a, b) < PROP[p.k].w + far)) };
  }
  function strich(W, s, P) {
    const el = P.el, { a, b, slope, T, Q } = along(W, s, 18 + (W.R.mods.weit || 0) * 12); let n = 0; const flat = Math.min(a.h, b.h) < 130 && Math.abs(slope) < .7, far = () => { const t = nearest(W)[0]; if (t) { bolt(W, t, 1 + P.n, el); n = 1; } };
    if (!el) { for (const e of T) if (hit(W, e, 1 + P.n, null, 'strich')) n++; for (const p of Q) { smash(W, p, 2 + P.n); n++; } emit(W, 'schnitt', { a, b }); if (!n) { far(); if (cover(W, a.x, b.x) && Math.abs(slope) < .5) emit(W, 'rat', { k: 'bruecke' }); } return n; }
    if (el === 'feuer') { for (const e of T) if (hit(W, e, 1 + P.n, el, 'strich')) n++; for (const p of Q) { smash(W, p, 3 + P.n, el); n++; } const x0 = a.x, x1 = clamp(b.x, x0 + 40, x0 + 200); W.zones.push({ k: 'feuer', x0, x1, t: 2.8 * P.w, t0: 2.8 * P.w, n: 1 + P.lvl, tick: .2 }); emit(W, 'flamme', { x0, x1 }); light(W, x0, x1); if (!n) far(); return n; }
    if (el === 'eis') {
      for (const e of T) { hit(W, e, 1 + P.n, el, 'strich'); if (live(e)) freeze(W, e, 3 * P.w); n++; } for (const p of Q) { smash(W, p, 2 + P.n, el); n++; } const steep = b.x - a.x < 26, p = !steep && cover(W, a.x, b.x);
      if (p && flat) { span(W, p, 'eis', 9 * P.w); return n + 1; }
      if (steep) { for (const e of W.foes) if (seen(W)(e) && Math.abs(e.x - a.x) < 34 && !T.includes(e)) { hit(W, e, 1 + P.n, el, 'strich'); if (live(e)) freeze(W, e, 3 * P.w); n++; } emit(W, 'zapfen', { x: a.x, h: 0 }); return n; }
      const L = Math.max(80, b.x - a.x); if (slope > .22) { plank(W, a.x, a.x + L, 0, Math.min(130, L * Math.min(1, slope)), 'eis', 7 * P.w, 1); return n + 1; }
      if (!n && a.h > 44) { const h = (a.h + b.h) / 2; plank(W, a.x, a.x + L, h, h, 'eis', 7 * P.w); return 1; } if (!n) far(); return n;
    }
    if (el === 'wind') {
      const L = Math.hypot(s.b.x - s.a.x, s.b.h - s.a.h) || 1, dx = (s.b.x - s.a.x) / L, dh = (s.b.h - s.a.h) / L, f = 420 * P.w; for (const e of W.foes) if (seen(W, 60)(e) && !e.seals && e.k !== 'boss' && segDist(e.x, high(e), a, b) < 74) { if (!FOE[e.k].big) { e.kx = dx * f; e.kh = Math.max(120, dh * f + 120); e.fall = 1; } hit(W, e, 1 + P.n, el, 'gust'); n++; }
      for (const p of Q) { smash(W, p, 2 + P.n, el); n++; } for (const o of W.shots) if (segDist(o.x, o.h, a, b) < 90) { o.vx = dx * 320; o.vh = dh * 320; o.good = 1; o.g = 0; n++; } emit(W, 'boe', { a: s.a, b: s.b });
      const m = mid(W); if (segDist(m.x, m.h, a, b) < 62 && dx > -.3) { W.dash = .42; W.inv = Math.max(W.inv, .5); if (dh > .25) { W.vh = (300 + dh * 260) * W.J / 440; W.on = false; W.glide = .5; } emit(W, 'dash', { x: W.x, h: W.h + 30 }); n++; } if (!n) far(); return n;
    }
    if (el === 'schwer') { // which way is down now? The line says it
      const L = Math.hypot(s.b.x - s.a.x, s.b.h - s.a.h) || 1, dx = (s.b.x - s.a.x) / L, dh = (s.b.h - s.a.h) / L; let N = W.foes.filter(e => seen(W, 60)(e) && !e.seals && segDist(e.x, high(e), a, b) < 105); if (!N.length) N = W.foes.filter(target(W)).slice(0, 3 + P.lvl);
      for (const e of N) { if (hit(W, e, 1 + P.lvl, el, 'zug')) n++; if (live(e)) tumble(W, e, dx, dh, P, 2); } for (const p of Q) { smash(W, p, 3 + P.n, el); n++; } for (const o of W.shots) if (segDist(o.x, o.h, a, b) < 120) { o.vx = dx * 300; o.vh = dh * 300; o.g = 0; o.good = 1; n++; }
      emit(W, 'zug', { a: s.a, b: s.b, dx, dh }); const p = cover(W, a.x, b.x); if (p && flat) { span(W, p, 'schwer', 9 * P.w); n++; } if (!n) far(); return n;
    }
    // wald
    for (const e of T) { tie(e, 3.5 * P.w); if (hit(W, e, 1 + P.n, el, 'strich')) n++; } for (const p of Q) { smash(W, p, 3 + P.n, el); n++; } const p = cover(W, a.x, b.x); if (p && flat) { span(W, p, 'wald', 14); return n + 1; }
    const x0 = a.x, x1 = clamp(b.x, x0 + 70, x0 + 220); W.zones.push({ k: 'wald', x0, x1, t: 7 * P.w, t0: 7 * P.w, n: 1 + P.lvl, tick: .3 }); emit(W, 'ranken', { x0, x1 }); return n;
  }
  // fire near other magic
  function light(W, x0, x1) {
    for (const t of W.twist) if (!t.fire && t.x > x0 - t.r && t.x < x1 + t.r) { t.fire = 1; t.r *= 1.35; t.t += 1.6; emit(W, 'feuertornado', { x: t.x, h: 60 }); page(W, 'r-tornado'); tally(W, 'mischung'); }
    if (W.zones.some(z => z.k === 'wald' && !z.gone && z.x1 > x0 - 20 && z.x0 < x1 + 20)) wildfire(W, (x0 + x1) / 2); const ice = W.plats.find(p => p.k === 'eis' && p.x1 > x0 && p.x0 < x1 && !(W.x > p.x0 - 60 && W.x < p.x1)); if (ice && !ice.pit) { ice.t = Math.min(ice.t, .1); steam(W, { x: (ice.x0 + ice.x1) / 2, h: 20 }); }
  }
  const near = (W, s) => { const m = mid(W); return Math.hypot(s.x - m.x, s.h - m.h) < Math.max(62, s.r + 16); };
  const guard = (W, k, n, t) => { W.shield = { k, n: n + (W.R.mods.dick ? 1 : 0), t, t0: t, tick: .2 }; emit(W, 'schild', { k, x: W.x, h: W.h + 32 }); return 1; };
  const size = (W, s, P) => (clamp(s.r, 30, 80) + 24) * (1 + (W.R.mods.dick || 0) * .22) * (.92 + P.q * .3);
  function kreis(W, s, P, twin) {
    const el = P.el; if (!twin && near(W, s)) { const k = el || 'tinte'; guard(W, k, k === 'eis' ? 2 : 1, { tinte: 5, feuer: 5, eis: 9, wind: 2.5, wald: 5, schwer: 3.4 }[k] * P.w); if (k === 'schwer') { W.flip = 0; W.float = 3.4 * P.w; W.floatH = 84; W.on = false; W.vh = 0; } if (k === 'wind') { W.float = 2.5 * P.w; W.floatH = 54; W.on = false; W.vh = 0; } return 1; }
    const R = size(W, s, P); let n = 0; if (W.R.mods.zwilling && !twin) kreis(W, { ...s, x: s.x + R * 1.25 }, P, true);
    if (el === 'wind') { W.twist.push({ x: s.x, r: R, t: 2.6 * P.w, t0: 2.6 * P.w, n: 1 + P.lvl, tick: .1, fire: 0 }); emit(W, 'wirbel', { x: s.x, h: s.h, r: R }); for (const p of W.props) if (Math.abs(p.x - s.x) < R) smash(W, p, 2 + P.n, el); return 1; }
    if (el === 'schwer') { W.spirits.push({ k: 'loch', x: s.x, h: Math.max(46, s.h), v: 14, r: R, t: 2.3 * P.w, t0: 2.3 * P.w, tick: .15, n: 1 + P.lvl }); emit(W, 'loch', { x: s.x, h: s.h, r: R }); return 1; }
    for (const e of W.foes) if (seen(W, 80)(e) && Math.hypot(e.x - s.x, high(e) - s.h) < R + FOE[e.k].w) { if (el === 'wald') tie(e, 3.5 * P.w); if (hit(W, e, (el === 'feuer' ? 2 : 1) + P.n, el, 'kreis')) n++; if (el === 'eis' && live(e)) freeze(W, e, 3.2 * P.w); }
    for (const p of W.props) if (!p.dead) { const [px, ph] = propAt(p); if (Math.hypot(px - s.x, (ph ?? clamp(s.h, 0, PROP[p.k].h)) - s.h) < R + 8) { smash(W, p, (el === 'feuer' ? 4 : 2) + P.n, el); n++; } } W.shots = W.shots.filter(o => { const hitIt = !o.good && Math.hypot(o.x - s.x, o.h - s.h) < R; if (hitIt) n++; return !hitIt; });
    emit(W, 'boom', { x: s.x, h: s.h, r: R, el: el || 'tinte' }); if (el === 'feuer') light(W, s.x - R * .7, s.x + R * .7); return n;
  }
  function leap(W, P) { // the common part of every jump
    if (W.flip > 0) { W.flip = 0; W.float = 0; W.vh = -40; W.glide = .5; W.on = false; W.air = Math.max(1, W.air); emit(W, 'kippen', { x: W.x, h: W.h, up: 0 }); return 0; }
    const ground = W.on || W.coyote > 0; if (!ground && W.air <= 0) return null; if (!ground) { W.air--; tally(W, 'doppel'); } W.float = 0; if (W.shield && FLOATS.includes(W.shield.k)) W.shield = null;
    const up = (W.J * (ground ? 1 : .93) + P.q * 38) * (W.R.mods.hoch ? 1.12 : 1); W.vh = up; W.on = false; W.coyote = 0; W.glide = 0; W.floe = false; W.bounce = 0; W.slam = null; emit(W, 'sprung', { x: W.x, h: W.h, el: P.el, n: ground ? 1 : 2 }); return up;
  }
  function dach(W, s, P) {
    const el = P.el, up = leap(W, P); if (up === null) return false; if (up === 0) return 1; let n = 0;
    if (el === 'schwer') { W.flip = W.float = 3.3 * P.w; W.floatH = 190; W.inv = Math.max(W.inv, .6); W.vh = 0; for (const e of W.foes) if (target(W)(e) && Math.abs(e.x - W.x) < 90) { tumble(W, e, 0, 1, P, 1); n++; } emit(W, 'kippen', { x: W.x, h: W.h, up: 1 }); return n + 1; }
    if (el === 'feuer') { W.vh = up * 1.2; for (const e of W.foes) if (live(e) && !e.seals && Math.hypot(e.x - W.x, e.h - W.h) < 96) { hit(W, e, 2 + P.n, el, 'dach'); n++; } for (const p of W.props) if (!p.dead && p.k !== 'pendel' && Math.abs(p.x - W.x) < 80) smash(W, p, 3 + P.n, el); emit(W, 'boom', { x: W.x, h: W.h + 4, r: 62, el }); light(W, W.x - 60, W.x + 60); }
    if (el === 'eis') { W.floe = true; W.slam = { k: 'eis', n: 1 + P.n, r: 140 }; } if (el === 'wind') { W.vh = up * 1.06; W.glide = 1.5 * P.w; } if (el === 'wald') { W.bounce = 2; W.bounceN = (1 + P.n) * power(P.q); } return n;
  }
  function zack(W, s, P) {
    const el = P.el, max = 2 + (W.R.mods.gabel || 0) + (P.perfect ? 1 : 0) + (P.q >= GRADE[3] ? 1 : 0) + (el === 'feuer' || el === 'eis' ? 1 : 0), all = W.foes.filter(target(W)).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x)), from = { x: W.x + 18, h: W.h + 70 };
    if (el === 'wald') { let n = 0; for (const e of all) if (!FOE[e.k].fly) { tie(e, 2.8 * P.w); hit(W, e, 1 + P.n, el, 'zack'); n++; } for (const p of W.props) if (!p.dead && p.k !== 'pendel' && p.x < W.x + W.view) smash(W, p, 5, el); emit(W, 'wurzeln', { x0: W.x + 20, x1: W.x + W.view }); return n; }
    const T = all.slice(0, max); if (!T.length) { const p = W.props.find(q => !q.dead && q.k !== 'huepfer' && q.x > W.x && q.x < W.x + W.view); if (el === 'wind') emit(W, 'boe', { a: { x: W.x, h: W.h + 40 }, b: { x: p ? p.x : s.x + 60, h: 40 } }); else emit(W, 'blitz', { el: el || 'tinte', to: p ? [{ x: p.x, h: 40 }] : [{ x: s.x, h: Math.max(10, s.h) }], from }); if (p) smash(W, p, 3 + P.n, el); return p ? 1 : 0; }
    if (el === 'schwer') { emit(W, 'blitz', { el, to: T.map(e => ({ x: e.x, h: 0 })), from }); for (const e of T) { hit(W, e, 2 + P.n, el, 'zack'); if (live(e)) { e.crash = 1; flatten(W, e, 2 * P.w); } for (const o of W.foes) if (o !== e && target(W)(o) && !T.includes(o) && Math.abs(o.x - e.x) < 70) hit(W, o, 1 + P.lvl, el, 'zack'); } return T.length; }
    if (el === 'wind') { W.chain = T.sort((a, b) => a.x - b.x).map(e => ({ e, n: 2 + P.n })); W.inv = Math.max(W.inv, .3 + T.length * .16); emit(W, 'kette', { n: T.length }); return T.length; }
    emit(W, 'blitz', { el: el || 'tinte', to: T.map(e => ({ x: e.x, h: high(e) })), from }); for (const e of T) { hit(W, e, (el === 'feuer' ? 2 : 1) + P.n, el, 'zack'); if (el === 'eis' && live(e)) freeze(W, e, 2.6 * P.w); } if (el === 'feuer') for (const e of T) light(W, e.x - 24, e.x + 24); return T.length;
  }

  // ---- melted elements: what each does to one foe
  const EFFECT = {
    dampf: (W, e, P) => { tie(e, 3 * P.w); e.haze = 3 * P.w; hit(W, e, 1 + P.n, 'dampf', 'mix'); },
    blitz: (W, e, P, first = true) => { hit(W, e, 2 + P.n, 'blitz', 'mix'); if (!first) return; const N = W.foes.filter(o => o !== e && target(W)(o) && Math.hypot(o.x - e.x, o.h - e.h) < 180).slice(0, 2 + (W.R.mods.gabel || 0)); if (N.length) emit(W, 'blitz', { el: 'blitz', from: { x: e.x, h: high(e) }, to: N.map(o => ({ x: o.x, h: high(o) })) }); for (const o of N) hit(W, o, 1 + P.lvl, 'blitz', 'mix'); },
    funken: (W, e, P) => { W.bombs.push({ x: e.x, h: high(e), t: .22 + W.r() * .25, r: 62, n: 2 + P.n, to: e }); },
    sturm: (W, e, P) => { if (!FOE[e.k].big) e.x += 46; hit(W, e, 1 + P.n, 'sturm', 'mix'); if (live(e)) freeze(W, e, 2.4 * P.w); },
    kristall: (W, e, P) => { e.glitter = 1; hit(W, e, 1 + P.n, 'kristall', 'mix'); if (live(e)) freeze(W, e, 4 * P.w); },
    sonne: (W, e, P) => { hit(W, e, 2 + P.n, 'sonne', 'mix'); if (W.zones.length < 12 && !pitAt(W, e.x)) W.zones.push({ k: 'feuer', x0: e.x - 34, x1: e.x + 34, t: 1.7 * P.w, t0: 1.7 * P.w, n: 1 + P.lvl, tick: .3 }); },
    mond: (W, e, P) => { hit(W, e, 1 + P.n, 'mond', 'mix'); if (live(e)) { tumble(W, e, .1, .75, P, 1); freeze(W, e, 2.6 * P.w); } },
    schweif: (W, e, P) => { hit(W, e, 2 + P.n, 'schweif', 'mix'); if (live(e)) tumble(W, e, 1, .25, P, 1); },
    planet: (W, e, P) => { hit(W, e, 2 + P.n, 'planet', 'mix'); W.stars.push({ x: e.x, h: high(e), vx: 40, vh: 160, loose: 1 }); if (live(e)) { tie(e, 2.4 * P.w); flatten(W, e, 2 * P.w); } },
    schwarm: (W, e, P) => { for (let i = 0; i < 2; i++) bolt(W, e, 1 + P.n, 'schwarm', { x: e.x - 60 + i * 120, h: high(e) + 90 }); },
  };
  function fuse(W, k, s, P) {
    const el = P.el, fx = EFFECT[el], w = P.w; let n = 0;
    if (k === 'strich') {
      const { a, b, slope, T, Q } = along(W, s, 24 + (W.R.mods.weit || 0) * 12), p = cover(W, a.x, b.x), flat = Math.min(a.h, b.h) < 140 && Math.abs(slope) < .7 && b.x - a.x > 26, L = Math.max(90, b.x - a.x); for (const e of T) { fx(W, e, P); n++; } for (const q of Q) { smash(W, q, 4 + P.n, el); n++; }
      if (el === 'dampf') { if (p && flat) span(W, p, 'wolke', 11 * w); else { const up = clamp(slope, -.8, .8) * L; plank(W, a.x, a.x + L, Math.max(6, a.h), Math.max(6, a.h + up), 'wolke', 9 * w, slope > .25); } return n + 1; }
      if (el === 'blitz') { const m = mid(W), go = Math.min(Math.hypot(s.a.x - m.x, s.a.h - m.h), Math.hypot(a.x - m.x, a.h - m.h)) < 105 && b.x > W.x + 30; emit(W, 'blitz', { el, from: go ? m : a, to: [b], big: 1 }); if (go) { const x = Math.min(b.x, W.x + W.view * .75); for (const e of W.foes) if (target(W)(e) && e.x > W.x && e.x < x && !T.includes(e) && Math.abs(high(e) - (b.h + m.h) / 2) < 70) { fx(W, e, P); n++; } W.x = x; W.h = Math.max(b.h - 32, floor(W, x, 200).y > -1 ? 0 : 20); W.vh = 150; W.on = false; W.air = 1 + (W.R.mods.hopp || 0); W.inv = Math.max(W.inv, .6); W.glide = .4; emit(W, 'dash', { x, h: W.h + 30 }); } return n + 1; }
      if (el === 'funken') { const c = 5 + P.lvl; for (let i = 0; i < c; i++) { const t = (i + .5) / c; W.bombs.push({ x: a.x + (a.x + L - a.x) * t, h: Math.max(14, a.h + (b.h - a.h) * t), t: .12 + i * .1, r: 58, n: 2 + P.n }); } return n + 1; }
      if (el === 'sturm') { if (p && flat) span(W, p, 'eis', 10 * w); W.spirits.push({ k: 'sturm', x: a.x, h: 40, v: 150, r: 64, t: 2.2 * w, t0: 2.2 * w, tick: 0, n: 1 + P.lvl }); emit(W, 'boe', { a, b, el }); return n + 1; }
      if (el === 'kristall') { if (p && flat) { span(W, p, 'kristall', 14); for (let i = 0; i < 7; i++) W.star(p.a + (p.b - p.a) * (i + .5) / 7, 30); } else { W.zones.push({ k: 'kristall', x0: a.x, x1: a.x + clamp(L, 80, 230), t: 6 * w, t0: 6 * w, n: 2 + P.lvl, tick: .2 }); emit(W, 'bruecke', { x: a.x + L / 2, h: 10, k: 'kristall' }); } return n + 1; }
      if (el === 'sonne') { const x0 = a.x, x1 = x0 + clamp(L * 1.3, 120, 300); W.zones.push({ k: 'feuer', x0, x1, t: 4.4 * w, t0: 4.4 * w, n: 2 + P.lvl, tick: .1 }); W.lit = 5; emit(W, 'flamme', { x0, x1 }); emit(W, 'boom', { x: (x0 + x1) / 2, h: 40, r: 90, el }); light(W, x0, x1); return n + 1; }
      if (el === 'mond') { if (p && flat) span(W, p, 'mond', 14 * w); else plank(W, a.x, a.x + L, slope > .25 ? Math.min(20, Math.max(0, a.h)) : Math.max(6, (a.h + b.h) / 2), slope > .25 ? Math.min(140, L * Math.min(1, slope)) : Math.max(6, (a.h + b.h) / 2), 'mond', 9 * w, slope > .25); return n + 1; }
      if (el === 'schweif') { W.flip = 0; W.float = 0; W.dash = .7; W.inv = Math.max(W.inv, .8); W.on = false; W.vh = clamp(170 + slope * 260, 120, 430) * W.J / 440; W.glide = .8; W.zones.push({ k: 'feuer', x0: W.x, x1: W.x + W.v * 1.5, t: 1.6 * w, t0: 1.6 * w, n: 1 + P.lvl, tick: .2 }); emit(W, 'dash', { x: W.x, h: W.h + 30 }); return n + 1; }
      if (el === 'planet') { W.spirits.push({ k: 'planet', x: Math.max(W.x + 30, a.x), h: 40, v: 190, r: 46, t: 2.3 * w, t0: 2.3 * w, tick: 0, n: 2 + P.lvl }); emit(W, 'loch', { x: a.x, h: 40, r: 50, el }); return n + 1; }
      W.float = 2.5 * w; W.floatH = clamp((a.h + b.h) / 2, 40, 180); W.on = false; W.vh = 0; W.ride = W.float; emit(W, 'schwarm', { x: W.x, h: W.h + 30 }); return n + 1;
    }
    if (k === 'kreis') {
      if (near(W, s)) { if (el === 'dampf') W.mist = 4 * w; if (el === 'mond') { W.flip = 0; W.float = 4.4 * w; W.floatH = 84; W.on = false; W.vh = 0; } if (el === 'sonne') W.lit = 7; return guard(W, el, { kristall: 3, planet: 3, mond: 2 }[el] || 1, { dampf: 4, blitz: 7, funken: 6, sturm: 7, kristall: 12, schwarm: 8, sonne: 7, mond: 4.4, schweif: 8, planet: 11 }[el] * w); }
      const R = size(W, s, P) * 1.15; if (el === 'mond') W.spirits.push({ k: 'loch', el, x: s.x, h: Math.max(50, s.h), v: 12, r: R, t: 2.8 * w, t0: 2.8 * w, tick: .4, n: 1 + P.lvl }); if (el === 'schweif') for (let i = 0; i < 5; i++) W.bombs.push({ x: s.x + (i - 2) * 46, h: 16, t: .25 + i * .14, t0: .25 + i * .14, r: 58, n: 2 + P.n, el }); if (el === 'planet') for (const e of W.foes) if (target(W)(e) && Math.abs(e.x - s.x) < R * 1.4) flatten(W, e, 2.6 * w);
      if (el === 'blitz' || el === 'schwarm' || el === 'sturm' || el === 'sonne') W.spirits.push({ k: el === 'blitz' ? 'kugel' : el, x: s.x, h: el === 'sturm' ? 40 : Math.max(40, s.h), v: el === 'sturm' ? 24 : 10, r: R, t: 3.2 * w, t0: 3.2 * w, tick: 0, n: 1 + P.lvl + (P.f ? 1 : 0) });
      for (const e of W.foes) if (seen(W, 80)(e) && !e.seals && Math.hypot(e.x - s.x, high(e) - s.h) < R + FOE[e.k].w) { fx(W, e, P); n++; } if (el === 'funken') for (let i = 0; i < 4; i++) W.bombs.push({ x: s.x + Math.cos(i * 1.57) * R * .6, h: Math.max(10, s.h + Math.sin(i * 1.57) * R * .5), t: .1 + i * .13, r: 60, n: 2 + P.n });
      for (const p of W.props) if (!p.dead && Math.abs(p.x - s.x) < R + 10) { smash(W, p, 4 + P.n, el); n++; } W.shots = W.shots.filter(o => o.good || Math.hypot(o.x - s.x, o.h - s.h) > R); emit(W, el === 'dampf' ? 'dampf' : 'boom', { x: s.x, h: s.h, r: R, el, own: 1 }); return n;
    }
    if (k === 'dach') {
      const up = leap(W, P); if (up === null) return false; if (up === 0) return 1; const under = r => W.foes.filter(e => target(W)(e) && Math.abs(e.x - W.x) < r); if (el === 'dampf') { W.vh = up * 1.12; W.glide = 2.4 * w; for (const e of under(110)) { fx(W, e, P); n++; } emit(W, 'dampf', { x: W.x, h: W.h, own: 1, r: 60 }); }
      if (el === 'blitz') { W.slam = { k: 'blitz', n: 2 + P.n, r: 220 }; for (const e of under(120)) { fx(W, e, P); n++; } } if (el === 'funken') { W.vh = up * 1.15; for (let i = 0; i < 4; i++) W.bombs.push({ x: W.x + 20 + i * 44, h: 24 + i * 14, t: .08 + i * .14, r: 60, n: 2 + P.n }); } if (el === 'sturm') { W.glide = 1.7 * w; W.snow = 1.7 * w; W.floe = true; }
      if (el === 'kristall') { W.floe = true; W.slam = { k: 'kristall', n: 2 + P.n, r: 200 }; } if (el === 'schwarm') { W.air += 3; W.glide = .9; }
      if (el === 'sonne') { W.vh = up * 1.2; W.lit = 4; W.slam = { k: 'sonne', n: 2 + P.n, r: 200 }; for (const e of under(110)) { fx(W, e, P); n++; } } if (el === 'mond') { W.vh = up * 1.12; W.glide = 3 * w; W.air++; W.floe = true; } if (el === 'schweif') { W.dash = .5; W.inv = Math.max(W.inv, .65); W.vh = up * 1.02; W.glide = .5; } if (el === 'planet') { W.vh = up * 1.1; W.slam = { k: 'planet', n: 3 + P.n, r: 240 }; } return n;
    }
    // zigzag: the whole screen
    const T = W.foes.filter(target(W)), Q = W.props.filter(p => !p.dead && p.x > W.x && p.x < W.x + W.view); emit(W, 'gewitter', { el, x0: W.x, x1: W.x + W.view });
    if (el === 'funken') for (let i = 0; i < 9; i++) { const t = T[i % Math.max(1, T.length)], far = i >= T.length; W.bombs.push({ x: t && !far ? t.x : W.x + 60 + W.r() * (W.view - 80), h: t && !far ? high(t) : 20 + W.r() * 120, t: .1 + i * .09, r: 64, n: 2 + P.n, to: far ? null : t }); } else if (el === 'schwarm') { for (let i = 0; i < 8; i++) { const t = T[i % Math.max(1, T.length)] || Q[0]; if (t) bolt(W, t, 1 + P.n, el, { x: W.x - 30 - i * 14, h: 60 + (i * 37) % 120 }); } } else for (const e of T) { if (el === 'kristall' && e.ice > 0) hit(W, e, 2 + P.n, null, 'mix'); else fx(W, e, P, false); }
    if (el === 'dampf') W.shots = W.shots.filter(o => o.good); for (const p of Q) smash(W, p, 4, el); return T.length;
  }

  // ================= time goes on =================
  function step(W, S, dt) {
    if (W.mem) return ponder(W, dt); if (W.wait) { W.t += dt * .1; return; } W.t += dt; const R = W.R; if (W.over < 0) { W.vh -= W.G * dt; W.h = Math.max(pitAt(W, W.x) ? -300 : 0, W.h + W.vh * dt); return; }
    for (const k of ['inv', 'hurtT', 'coyote', 'dash', 'glide', 'healT', 'mist', 'snow', 'ride', 'petT', 'fast', 'dark', 'lit']) if (W[k] > 0) W[k] -= dt; if (W.comboT > 0 && (W.comboT -= dt) <= 0) W.combo = 0; if (W.blind && (W.blind.t -= dt) <= 0) W.blind = null;
    if (W.shield) shield(W, dt); if (W.chain.length) chain(W, dt); else walk(W, dt); if (W.later) { const l = W.later; if (l.now) { cast(W, S, l.s); W.later = null; } else if ((l.t -= dt) <= 0) W.later = null; } if (W.over < 0) return; helper(W, S);
    spawn(W); for (const e of W.foes) if (live(e)) foe(W, e, dt); things(W, S, dt);
    const gone = W.x - 200; W.foes = W.foes.filter(e => live(e) && e.x > gone && e.h > -160); W.props = W.props.filter(p => !p.dead && p.x > gone); W.plats = W.plats.filter(p => { p.born += dt; if (p.land && p.k !== 'wolke') { const on = W.on && W.x > p.x0 && W.x < p.x1 && Math.abs(W.h - p.h0) < 24; p.dip = clamp((p.dip || 0) + (on ? 26 : -14) * dt, 0, 10); p.h0 = p.h1 = p.base - (p.k === 'zahn' ? Math.sin(W.t * 1.7 + p.ph) * 18 : p.dip); } if (!p.land) p.t -= dt; return p.t > 0 && p.x1 > gone || p.pit && W.x > p.x0 && W.x < p.x1; }); W.zones = W.zones.filter(z => (z.t -= dt) > 0 && z.x1 > gone);
    for (const k of ['stars', 'hearts', 'runes']) W[k] = W[k].filter(s => !s.got && s.x > gone); W.pits = W.pits.filter(p => p.b > gone); W.sand = W.sand.filter(p => p.b > gone);
    if (W.endless && !W.over) {
      const m = W.m0 + W.x / METRE, was = R.m, q = pace(R, m); R.m = m; W.v = q.v; if (Math.floor(m / 1000) > Math.floor(was / 1000)) emit(W, 'tausend', { n: Math.floor(m / 1000) * 1000 }); if (bite(R, m) > bite(R, was)) emit(W, 'bissig', { n: bite(R, m) }); if (R.rec0 > 0 && was <= R.rec0 && m > R.rec0) emit(W, 'rekord');
      if (W.gate && W.x > W.gate && !W.turning) { W.turning = 1; R.at = m; R.leg++; R.roads++; R.stage = 'card'; R.score += 100 + R.leg * 20; emit(W, 'tor'); }
    }
    if (!W.over && W.x > W.len) { W.over = 1; R.score += Math.round((50 + R.depth * 10) * (1 + (R.book - 1) * .25)); if (!W.hits) { tally(W, 'heilweg'); R.score += 40; } const left = W.par - W.clock, b = left > 0 ? bonus(R, left) : null; if (b) { R.score += b.pts; gain(W, b.stars); tally(W, 'zeit'); } emit(W, 'ziel', { clean: !W.hits, bonus: b, left }); }
  }
  function shield(W, dt) {
    const s = W.shield, m = mid(W); s.tick -= dt; if (s.tick <= 0) { s.tick = .45; const close = r => W.foes.filter(e => target(W)(e) && Math.hypot(e.x - m.x, high(e) - m.h) < r); if (s.k === 'blitz') { const e = close(230)[0]; if (e) { emit(W, 'blitz', { el: 'blitz', from: m, to: [{ x: e.x, h: high(e) }] }); hit(W, e, 1, 'blitz', 'mix'); } } if (s.k === 'sturm') for (const e of close(135)) freeze(W, e, 1.2); if (s.k === 'schwarm') for (const e of close(120)) hit(W, e, 1, 'schwarm', 'mix'); if (s.k === 'sonne') for (const e of close(140)) hit(W, e, 1, 'sonne', 'mix'); if (s.k === 'schweif') { const e = close(170)[0]; if (e) { emit(W, 'boom', { x: e.x, h: high(e), r: 34, el: 'schweif' }); hit(W, e, 1, 'schweif', 'mix'); if (live(e)) tumble(W, e, 1, .3, { n: 0, w: 1 }, 1); } } }
    if ((s.t -= dt) > 0) return; if ((s.k === 'wald' || s.k === 'planet') && W.healT <= 0 && heal(W, 1, W.x, W.h + 50)) W.healT = 22; emit(W, 'platz', { x: W.x, h: W.h + 32, k: s.k }); drop(W);
  }
  function helper(W, S) { // the little companion
    if (W.petT > 0) return; const f = pet(S, 'funzel'), o = pet(S, 'eule'); if (f) { const t = nearest(W).find(e => FOE[e.k]); if (t) { bolt(W, t, f > 2 ? 2 : 1, null, { x: W.x - 26, h: W.h + 84, pet: 1 }); W.petT = [0, 6, 4.5, 3][f]; } } else if (o) { W.petT = [0, 8, 6, 4][o]; W.stars.push({ x: W.x - 20, h: W.h + 80, vx: 60 + W.v, vh: 120, loose: 1 }); }
  }
  const settle = W => { W.air = 1 + (W.R.mods.hopp || 0); if (W.later && !W.later.now) { const l = W.later; l.now = 1; } };
  function walk(W, dt) {
    const was = W.h, dashing = W.dash > 0, bog = W.on && W.sand.some(p => W.x > p.a && W.x < p.b), v = W.v * (dashing ? 2.7 : bog ? .58 : 1) * (W.fast > 0 ? 1.28 : 1); W.bog = bog; W.x += v * dt; W.dist = (W.dist || 0) + v * dt; if (W.dist > 40) { W.dist -= 40; W.R.score += 1; }
    if (W.on) { const f = floor(W, W.x, W.h); if (f.y > -Infinity && f.y >= W.h - 26) { const up = f.y - W.h; W.h = f.y; W.rampV = f.on && f.on.ramp ? up / Math.max(dt, .001) : 0; } else { W.on = false; W.coyote = .13; W.vh = W.rampV > 40 ? Math.min(430, W.rampV * 1.5 + 190) : 0; if (W.vh) { W.coyote = 0; emit(W, 'sprung', { x: W.x, h: W.h, el: 'eis', n: 1 }); } W.rampV = 0; } settle(W); return; }
    if (W.float > 0) { W.float -= dt; W.h += (W.floatH + (W.flip > 0 ? 0 : Math.sin(W.t * 5) * 6) - W.h) * Math.min(1, dt * (W.flip > 0 ? 7 : 5)); W.vh = 0; W.air = Math.max(W.air, 1); if (W.flip > 0) W.flip = Math.max(.001, W.float); if (W.float <= 0) { if (W.shield && FLOATS.includes(W.shield.k)) W.shield = null; if (W.flip > 0) { W.flip = 0; W.glide = .7; W.vh = 0; emit(W, 'kippen', { x: W.x, h: W.h, up: 0 }); } else W.vh = 120; } return; }
    const fall = W.vh < 0 && W.glide > 0; W.vh -= (fall ? W.G * .22 : W.G) * dt; if (fall) W.vh = Math.max(W.vh, -95); W.h += W.vh * dt; if (W.snow > 0 && Math.floor(W.t * 6) !== Math.floor((W.t - dt) * 6)) for (const e of W.foes) if (target(W)(e) && Math.abs(e.x - W.x) < 95) freeze(W, e, 2);
    if (W.vh <= 0) {
      // stamp on what is below
      for (const e of W.foes) if (live(e) && !e.seals && e.k !== 'boss' && e.st !== 'tief' && (!FOE[e.k].spiky || W.R.mods.stampf) && Math.abs(e.x - W.x) < FOE[e.k].w + 13 && was >= e.h + FOE[e.k].h - 12 && W.h < e.h + FOE[e.k].h + 4) { hit(W, e, (W.bounce ? 1 + W.bounceN : 1) + (W.R.mods.stampf ? 2 : 0), W.bounce ? 'wald' : null, 'stampf'); W.vh = W.J * .75; W.air = Math.max(1, W.air); tally(W, 'stampf'); emit(W, 'stampf', { x: e.x, h: W.h }); return; }
      const p = pitAt(W, W.x); if (p && W.floe && W.h < 6) { W.floe = false; span(W, p, W.slam && W.slam.k === 'kristall' ? 'kristall' : W.R.el === 'mond' ? 'mond' : 'eis', 6); } if (p && W.bounce > 0 && W.h < 4) { W.bounce = 0; W.vh = W.J * .98; W.h = 4; W.air = Math.max(1, W.air); emit(W, 'huepf', { x: W.x, h: 0, pit: 1 }); }
      const f = floor(W, W.x, was); if (W.vh <= 0 && f.y > -Infinity && W.h <= f.y) land(W, f.y);
    }
    if (W.h < -120) { const p = pitAt(W, W.x) || { b: W.x + 20 }; if (W.mist > 0 || W.shield) { W.mist = 0; W.shield = null; } W.inv = 0; hurt(W, 'grube'); if (W.over < 0) { W.vh = 0; return; } W.x = p.b + 26; W.h = 150; W.vh = 60; W.glide = .7; W.on = false; W.air = 1; W.inv = 1.8; emit(W, 'rettung', { x: W.x, h: W.h }); }
  }
  function land(W, y) {
    W.h = y; if (W.bounce > 0) { W.bounce--; W.vh = W.J * .89; emit(W, 'huepf', { x: W.x, h: W.h }); for (const e of W.foes) if (live(e) && !e.seals && Math.abs(e.x - W.x) < 70 && e.h < 50) hit(W, e, W.bounceN, 'wald', 'dach'); return; }
    emit(W, 'land', { x: W.x, h: W.h, v: -W.vh }); W.on = true; W.vh = 0; settle(W); W.floe = false; const s = W.slam; W.slam = null; if (!s) return; const T = W.foes.filter(e => target(W)(e) && Math.abs(e.x - W.x) < s.r); if (s.k === 'blitz') emit(W, 'blitz', { el: 'blitz', from: { x: W.x, h: 260 }, to: T.length ? T.map(e => ({ x: e.x, h: high(e) })) : [{ x: W.x + 60, h: 0 }] }); else emit(W, 'boom', { x: W.x + 30, h: 6, r: s.r * .75, el: s.k });
    for (const e of T) { if (s.k === 'kristall') e.glitter = 1; hit(W, e, s.n, s.k, 'dach'); if (live(e)) { if (COLD.includes(s.k)) freeze(W, e, 3); if (s.k === 'planet') flatten(W, e, 2.4); } }
  }
  function chain(W, dt) { const c = W.chain[0]; if (!live(c.e)) W.chain.shift(); else { const tx = c.e.x, th = c.e.h + 8, d = Math.hypot(tx - W.x, th - W.h), m = 1500 * dt; if (d <= m + 6) { W.x = Math.max(W.x, tx); W.h = Math.max(0, th); hit(W, c.e, c.n, 'wind', 'zack'); emit(W, 'dash', { x: W.x, h: W.h + 30 }); W.chain.shift(); } else { W.x += (tx - W.x) / d * m; W.h += (th - W.h) / d * m; } } if (!W.chain.length) { W.on = false; W.h = Math.max(W.h, 24); W.vh = W.J * .68; W.glide = .6; settle(W); W.inv = Math.max(W.inv, .5); } }

  function make(W, it, o = {}) {
    const F = FOE[it.k], e = { hp: F.hp + (it.k === 'kleks' || it.k === 'flieger' ? Math.floor(W.tough / 2) : W.tough) + (it.champ ? 5 : 0), h: 0, t: W.r() * 6, id: ++W.id, ice: 0, root: 0, ...it, ...o }; if (o.h === undefined) { if (it.k === 'fleder') e.h = 130; if (it.k === 'geist') { e.h = 46; e.cd = 3.4; } if (it.k === 'elster') { e.h = 170; e.st = 'an'; } } if (it.k === 'pilz') e.cd = 1.1; if (it.k === 'wurm') { e.st = 'tief'; e.n = 0; } if (it.k === 'chamaeleon') e.el = ELEMS[W.r() * 4 | 0]; if (it.k === 'frosch') e.cd = .4 + W.r() * .8;
    if (it.k === 'boss') { const c = (W.R.chapter - 1) % LAST; e.kind = BOSSES[c]; e.rounds = rounds(W.R); e.left = e.rounds; e.st = 'kommt'; e.t2 = 1.6; e.cd = 2; e.round = 0; e.tier = c + (W.R.book - 1) * 2; W.boss = e; emit(W, 'boss', { kind: e.kind }); } return e;
  }
  function spawn(W) {
    while (W.items.length) {
      const i = W.items.findIndex(it => it.x < W.x + (it.k === 'lehre' ? 0 : W.view + 70)); if (i < 0) break; const it = W.items.splice(i, 1)[0];
      if (it.k === 'lehre') { W.wait = it; if (it.shot) W.shots.push({ x: W.x + 96, h: 34, vx: -150, vh: 0, g: 0, r: 9 }); emit(W, 'lehre', it); break; }
      if (it.k === 'fontaene') { W.spirits.push({ k: 'fontaene', x: it.x, h: -60, v: 0, r: 0, t: 99, t0: 99, tick: it.cd || .4, n: 0 }); continue; }
      if (PROP[it.k]) W.props.push({ ...it, hp: PROP[it.k].hp + (it.k === 'mauer' ? W.tough : it.k === 'stampfer' ? W.tough >> 1 : 0), bx: it.x + (it.k === 'komet' ? 190 : 0), by: it.k === 'haenger' ? 260 : it.k === 'komet' ? 360 : it.k === 'stampfer' ? 150 : 60, born: 0 }); else W.foes.push(make(W, it));
    }
  }
  const shoot = (W, e, sp = 165) => { const x = e.x - 14, h = e.h + FOE[e.k].h * .7, T = Math.max(.7, (x - W.x) / (sp + W.v)); W.shots.push({ x, h, vx: -sp, vh: (W.h + 30 - h) / T + 60 * T, g: 120, r: 9 }); emit(W, 'schuss', { x, h }); };
  function foe(W, e, dt) {
    const F = FOE[e.k]; e.t += dt; if (e.flash > 0) e.flash -= dt; if (e.haze > 0) { e.haze -= dt; if (e.haze <= 0) e.haze = 0; } if (e.root > 0) { e.root -= dt; if (e.root <= 0) e.lit = 0; } if (e.ice > 0) e.ice -= dt;
    if (e.flat > 0 && !e.fall) e.flat -= dt;
    if (e.fall) { if (e.gt > 0) { e.gt -= dt; e.kx += e.gx * dt; e.kh += (e.gh + 520) * dt; } e.kx = (e.kx || 0) * (1 - dt * 1.2); e.kh -= 760 * dt; e.x += e.kx * dt; e.h += e.kh * dt; if (e.crash && e.h > 330) { const n = e.crash * 1.5; e.crash = 0; e.gt = 0; emit(W, 'himmel', { x: e.x, h: e.h }); if (hit(W, e, n, 'schwer', 'sturz') && !live(e)) return; e.kh = Math.min(e.kh, 60); } const hole = pitAt(W, e.x) && !W.plats.some(p => e.x > p.x0 && e.x < p.x1); if (e.h <= 0 && !hole) { e.h = 0; if (e.gt > 0) e.kh = Math.max(0, e.kh); else { e.fall = 0; e.kx = 0; if (F.fly && !(e.flat > 0)) e.h = 40; if (e.crash) { const n = e.crash; e.crash = 0; emit(W, 'aufprall', { x: e.x }); hit(W, e, n, 'schwer', 'sturz'); if (!live(e)) return; } } } if (e.h < -120) kill(W, e, 'wind', 'tief'); return; }
    if (e.air) { e.air = 0; return; }
    if (e.k === 'boss') return boss(W, e, dt); if (!(e.ice > 0 || e.root > 0 || e.flat > 0)) {
      const creep = () => { const nx = e.x - (e.calm ? 0 : F.v) * dt; if (!pitAt(W, nx - F.w * .5) || W.plats.some(p => !p.land && nx > p.x0 && nx < p.x1)) e.x = nx; };
      if (['kleks', 'nuss', 'golem', 'kaefer', 'mutter', 'chamaeleon', 'bonbon', 'schatten'].includes(e.k)) creep(); if (e.k === 'bonbon') e.h = pitAt(W, e.x) ? e.h : Math.abs(Math.sin(e.t * 3.1)) * 70;
      if (e.k === 'maus') { e.run = e.t % 2.4 < .95; if (e.run) { const nx = e.x - 190 * dt; if (!pitAt(W, nx - 14)) e.x = nx; } }
      if (e.k === 'frosch') { if (e.leap) { e.kh -= 780 * dt; e.h += e.kh * dt; e.x -= 140 * dt; if (e.h <= 0) { e.h = 0; e.leap = 0; e.cd = .55 + W.r() * .7; if (pitAt(W, e.x)) e.cd = 0; } } else if (e.x < W.x + W.view && (e.cd -= dt) <= 0) { e.leap = 1; e.kh = 330; emit(W, 'quak', { x: e.x, h: 20 }); } } if (e.k === 'chamaeleon' && (e.cd = (e.cd ?? 2.4) - dt) <= 0) { e.cd = 2.4; e.fed = 0; e.el = ELEMS[(ELEMS.indexOf(e.el) + 1 + (W.r() * 3 | 0)) % 4]; emit(W, 'tausch', { x: e.x, h: 30, k: e.el }); }
      if (e.k === 'fleder') { const close = e.x - W.x < 230; e.x -= F.v * dt; const aim = close ? W.h + 34 : 128; e.h += clamp(aim - e.h, -92 * dt, 92 * dt) + Math.sin(e.t * 9) * 14 * dt; } if (e.k === 'qualle') { e.x -= F.v * dt; e.h = 78 + Math.sin(e.t * 1.7 + (e.ph || 0)) * 62; } if (e.k === 'flieger') { e.x -= F.v * dt; e.h += Math.sin(e.t * 4) * 22 * dt; }
      if (e.k === 'pilz' && !e.calm && e.x - W.x > 90 && e.x < W.x + W.view && (e.cd -= dt) <= 0) { e.cd = 2.5; e.puff = .4; shoot(W, e); } if (e.puff > 0) e.puff -= dt;
      if (e.k === 'wurm') { if (e.st === 'tief') { e.h = -50; if (e.x - W.x < 205 && e.n < 2) { e.st = 'raus'; e.n++; e.kh = 430; e.h = -30; emit(W, 'wurm', { x: e.x, h: 0 }); } } else { e.kh -= 700 * dt; e.h += e.kh * dt; e.x -= 34 * dt; if (e.h < -48) { e.st = 'tief'; e.x = Math.max(e.x, W.x + 170); if (e.n > 1) e.dead = true; } } }
      if (e.k === 'geist') { const aim = W.x + Math.min(W.view * .62, 230); if (e.near || e.x <= aim) { e.near = 1; e.x += (aim - e.x) * Math.min(1, dt * 4) + W.v * dt; } else e.x -= 20 * dt; e.h = 46 + Math.sin(e.t * 2.2) * 12; if ((e.cd -= dt) <= 0) { e.cd = 3.6; e.puff = .4; shoot(W, e, 120); } if (W.x > W.len - 60) { e.h += 200 * dt; e.dead = e.h > 60; } } if (e.k === 'elster') thief(W, e, dt);
    }
    // contact
    if (e.flat > 0 || e.st === 'tief' || Math.abs(e.x - W.x) >= F.w + 9 || W.h >= e.h + F.h - 4 || W.h + 58 <= e.h) return; if (W.dash > 0) { if (!e.dashed) { e.dashed = 1; hit(W, e, 2, 'wind', 'dash'); } return; } if (W.inv > 0 || W.mist > 0 || e.ice > 0 || e.k === 'elster') return;
    const s = W.shield, away = (x, h) => { e.fall = 1; e.kx = x; e.kh = h; if (e.k === 'wurm') { e.fall = 0; e.kh = -200; } e.leap = 0; }; if (s && s.k === 'feuer' && e.el !== 'feuer') { hit(W, e, 3, 'feuer', 'kreis'); if (live(e)) { hurt(W, e.k); away(200, 160); } return; }
    const got = hurt(W, e.k); if (e.seals) return; away(F.big ? 330 : 260, F.big ? 160 : 200); if (!got && s) hit(W, e, 1 + (W.R.mods.dorn ? 2 : 0), s.k === 'tinte' ? null : s.k, 'kreis');
  }
  function thief(W, e, dt) {
    const R = W.R, m = mid(W);
    if (e.st === 'an') { e.x += (W.v - 150) * dt; if (e.x - W.x < 170) e.st = 'sturz'; }
    else if (e.st === 'sturz') { const d = Math.hypot(m.x - e.x, m.h - e.h) || 1; e.x += ((m.x - e.x) / d * 150 + W.v) * dt; e.h += (m.h - e.h) / d * 150 * dt; if (d < 26) { if (W.shield) hit(W, e, 1, null, 'kreis'); else if (R.el && !W.stolen) { W.stolen = { k: R.el, n: R.charge }; R.el = null; R.charge = 0; W.pure = W.fresh = false; e.loot = W.stolen.k; emit(W, 'klau', { x: e.x, h: e.h, k: e.loot }); } e.st = 'weg'; e.t2 = 9; } }
    else { e.t2 -= dt; const ax = W.x + W.view * .55 + Math.sin(e.t * 1.3) * 60, ah = 140 + Math.sin(e.t * 2.1) * 26; e.x += (ax - e.x) * Math.min(1, dt * 3) + W.v * dt; e.h += (ah - e.h) * Math.min(1, dt * 3); if (e.t2 <= 0 || W.x > W.len - 80) { if (W.stolen) giveBack(W); e.dead = true; emit(W, 'platz', { x: e.x, h: e.h, k: 'wind' }); } }
  }

  // ---- the five bosses
  const forms = W => W.R.zack ? FORMS : FORMS.slice(0, 3);
  function challenge(W, e) { const F = forms(W); let k; do k = F[W.r() * F.length | 0]; while (k === e.lastK && F.length > 1); e.lastK = k; e.seals = [k]; e.ring = e.ring0 = Math.max(1.5, 2.7 - e.tier * .08 - e.round * .12); emit(W, 'duell', { k }); }
  const ATTACK = {
    krumen: (W, e) => { for (let i = 0; i < 2 + (e.tier > 2); i++) W.shots.push({ x: e.x - 30, h: 90, vx: -120 - i * 60, vh: 150 - i * 40, g: 260, r: 10, crumb: 1 }); }, welle: (W, e, dx = 0) => { W.shots.push({ x: e.x - 40 + dx, h: 12, vx: -110, vh: 0, g: 0, r: 13, wave: 1 }); emit(W, 'stampf', { x: e.x, h: 0, big: 1 }); }, wellen: (W, e) => { ATTACK.welle(W, e); ATTACK.welle(W, e, 150); },
    kleks: (W, e) => { W.items.push({ k: 'kleks', x: e.x - 60 }); if (e.tier > 3) W.items.push({ k: 'nuss', x: e.x }); }, flieger: (W, e) => { W.items.push({ k: 'flieger', x: e.x + 20, h: 36 }); if (e.tier > 3) W.items.push({ k: 'flieger', x: e.x + 150, h: 90 }); },
    rubbeln: W => { if (W.rub) return; const side = W.r() < .5; W.rub = { side, t: 4.2, on: 3.4, x: (s, V) => side ? s.x > V.x + V.view * .36 : s.x <= V.x + V.view * .36 }; emit(W, 'rubbel', { side }); },
    tinte: W => { W.blind = { t: 4, t0: 4, seed: W.r() * 1e6 | 0 }; emit(W, 'tintenwolke'); }, tentakel: (W, e) => { const x = W.x + Math.max(W.v * 1.35, 150); for (let i = 0; i < 1 + (e.tier > 5); i++) W.props.push({ k: 'tentakel', x: x + i * W.v * 1.1, hp: 2, born: 0, bx: 0, by: 0 }); emit(W, 'wurm', { x, h: 0 }); },
    tropfen: (W, e) => { for (let i = 0; i < 3; i++) W.shots.push({ x: W.x + W.v * .9 + 40 + i * 70, h: 300 + i * 40, vx: 0, vh: -40, g: 260, r: 10, drop: 1 }); void e; }, spaene: (W, e) => { for (let i = 0; i < 2 + (e.tier > 5); i++) W.shots.push({ x: e.x - 30, h: 70, vx: -70 - i * 55, vh: 170, g: 420, r: 11, curl: 1, bounce: 3 }); }, rollen: (W, e) => { e.rush = 2.2; emit(W, 'rollen', { x: e.x }); },
    strahl: (W, e) => { for (let i = 0; i < 3; i++) W.shots.push({ x: e.x - 30, h: 60 + i * 30, vx: -190, vh: -20 * i, g: 0, r: 9, star: 1 }); }, bleichen: W => { if (W.R.el) { emit(W, 'leer', { x: W.x, h: W.h + 60, k: W.R.el, own: 2 }); W.R.el = null; W.R.charge = 0; W.pure = W.fresh = false; } else ATTACK.rubbeln(W); },
  };
  Object.assign(ATTACK, {
    zunge: (W, e) => { e.tongue = { t: 0 }; emit(W, 'zunge', { x: e.x }); }, hops: (W, e) => { e.hop = 1.1; }, frosch: (W, e) => { W.items.push({ k: 'frosch', x: e.x - 50 }); }, blasen: (W, e) => { for (let i = 0; i < 3; i++) W.shots.push({ x: e.x - 40 + i * 34, h: 38 + (i * 53) % 90, vx: -84 - i * 14, vh: 0, g: 0, r: 13 + i * .01, bub: 1 }); },
    kirschen: (W, e) => { for (let i = 0; i < 2 + (e.round > 1); i++) W.shots.push({ x: e.x - 30, h: 110, vx: -80 - i * 58, vh: 190, g: 430, r: 12, cherry: 1, bounce: 4 }); }, guss: W => { for (let i = 0; i < 3; i++) W.shots.push({ x: W.x + W.v * .9 + 40 + i * 72, h: 300 + i * 40, vx: 0, vh: -40, g: 260, r: 11, cream: 1, drop: 1 }); }, karamell: (W, e) => { const a = W.x + W.v * 1.5; W.sand.push({ a, b: a + W.v * 1.4 }); W.items.push({ k: 'bonbon', x: e.x }); emit(W, 'karamell', { x: a }); },
    zeiger: (W, e) => { for (const i of [0, 1]) W.shots.push({ x: e.x - 30 + i * 130, h: i ? 86 : 22, vx: -210, vh: 0, g: 0, r: 11, hand: 1 }); }, hetz: (W, e) => { W.fast = 3.6; emit(W, 'hetz', { kind: e.kind }); }, stampfer: W => { W.props.push({ k: 'stampfer', x: W.x + W.v * 1.7, hp: 2, born: 0, ph: 2.3 - W.t % 2.3 - .2, bx: 0, by: 150 }); }, maus: (W, e) => { W.items.push({ k: 'maus', x: e.x }); },
    rueck: (W, e) => { if (e.full && e.seals && e.seals.length < e.full.length && !e.turned) { e.turned = 1; e.seals.unshift(e.full[e.full.length - e.seals.length - 1]); emit(W, 'rueck', { x: e.x, h: 150 }); } else ATTACK.zeiger(W, e); },
    dunkel: W => { W.dark = 5; W.lit = 0; emit(W, 'dunkel'); }, schatten: (W, e) => { W.items.push({ k: 'schatten', x: e.x - 40 }); }, kometen: W => { for (let i = 0; i < 2; i++) W.props.push({ k: 'komet', x: W.x + W.v * (1.3 + i * .75), hp: 1, born: 0, late: .3, bx: 0, by: 360 }); },
  });
  const MOVES = { kroete: [['zunge', 3], ['hops', 3], ['frosch', 2], ['blasen', 2]], torte: [['kirschen', 3], ['guss', 3], ['karamell', 2], ['welle', 1]], turmuhr: [['zeiger', 3], ['hetz', 2], ['stampfer', 2], ['rueck', 2], ['maus', 1]], schatten: [['dunkel', 2], ['schatten', 2], ['strahl', 3], ['wellen', 2]], schlund: [['kometen', 3], ['dunkel', 1], ['hetz', 1], ['wellen', 2], ['zeiger', 2], ['tentakel', 1], ['bleichen', 1]], radierer: [['krumen', 3], ['welle', 3], ['kleks', 2], ['rubbeln', 2]], krake: [['tinte', 2], ['tentakel', 3], ['tropfen', 3], ['kleks', 1]], spitzer: [['spaene', 3], ['rollen', 3], ['wellen', 2], ['flieger', 1]], spiegel: [['kleks', 1]], blatt: [['rubbeln', 2], ['tinte', 1], ['tentakel', 2], ['rollen', 2], ['krumen', 2], ['wellen', 2], ['flieger', 2], ['bleichen', 1]] };
  function boss(W, e, dt) {
    const c = e.tier; let aim = W.x + Math.min(W.view * .72, 330); if (e.rush > 0) { e.rush -= dt; const t = 2.2 - e.rush; if (t > .7 && t < 1.7) aim = W.x - 10 - Math.sin((t - .7) * Math.PI) * 30; e.low = t > .55 && t < 1.9; if (e.low && Math.abs(e.x - W.x) < 54 && W.h < 60) hurt(W, 'boss'); } else e.low = false;
    e.x += (aim - e.x) * Math.min(1, dt * (e.st === 'kommt' ? 2.4 : e.rush > 0 ? 3.6 : 5)) + W.v * dt; e.h = e.st === 'stun' || e.low ? 0 : Math.abs(Math.sin(e.t * 2.6)) * 16; if (e.hop > 0) { e.hop -= dt; e.h = Math.sin(Math.max(0, e.hop) / 1.1 * Math.PI) * 130; if (e.hop <= 0) ATTACK.welle(W, e); } if (e.show > 0) e.show -= dt;
    if (e.tongue) { const q = e.tongue; q.t += dt; q.out = q.t < .8 ? 0 : q.t < .95 ? (q.t - .8) / .15 : q.t < 1.15 ? 1 : Math.max(0, 1 - (q.t - 1.15) / .2); if (q.out > .8 && W.h < 34) hurt(W, 'boss'); if (q.t > 1.4) e.tongue = null; } e.t2 -= dt; if (e.act > 0) e.act -= dt;
    if (e.st === 'kommt' && e.t2 <= 0) { e.st = 'siegel'; const F = forms(W); if (e.kind === 'spiegel') { e.duel = 1; e.need = Math.min(7, 3 + e.round + (W.R.book > 2 ? 1 : 0)); challenge(W, e); } else { const all = e.kind === 'schlund' ? signs(W.R) : F; e.seals = Array.from({ length: Math.min(e.kind === 'schlund' ? 5 : 7, 2 + e.round + (c > 1 ? 1 : 0) + (W.R.book > 2 ? 1 : 0)) }, () => all[W.r() * all.length | 0]); e.full = [...e.seals]; e.turned = 0; if (e.kind === 'schatten') e.show = 1.4 + e.seals.length * .7; } emit(W, 'siegelda', { n: e.seals.length }); e.cd = 1.8; }
    if (e.st === 'siegel') {
      if (e.duel && (e.ring -= dt) <= 0) { ATTACK.strahl(W, e); e.act = .5; challenge(W, e); }
      if (!(e.rush > 0) && (e.cd -= dt) <= 0) { e.cd = Math.max(1.5, 3.1 - Math.min(c, 7) * .13 - e.round * .2) * (e.kind === 'spiegel' ? 2 : 1); e.act = .5; const M = MOVES[e.kind]; let q = W.r() * M.reduce((s, m) => s + m[1], 0); for (const [k, w] of M) if ((q -= w) <= 0) { ATTACK[k](W, e); break; } }
    }
    if (e.st === 'stun' && (e.t2 <= 0 || e.bruise >= 3 + W.tough)) {
      if (e.bruise >= 3 + W.tough) { W.R.score += 40; for (let i = 0; i < 5; i++) W.stars.push({ x: e.x - 30, h: 70, vx: 40 + W.r() * 90, vh: 200 + W.r() * 120, loose: 1 }); } e.round++; e.bruise = 0; e.seals = null; e.rush = 0; e.left--;
      if (e.left <= 0) { kill(W, e, null); tally(W, 'boss'); Object.assign(W, { rub: null, blind: null, dark: 0, fast: 0, stop: 1, shots: [], items: [], boss: null, len: W.x + W.v * 3.2 }); emit(W, 'sieg', { x: e.x, h: 60, kind: e.kind }); } else { e.st = 'kommt'; e.t2 = .9; emit(W, 'wuetend', { x: e.x, h: 60 }); }
    }
    if (W.boss && W.x + W.view + 90 > W.next) { const p = W.r(); if (p < .55) { W.pit(W.next, W.v * .5); W.next += W.v * 4.6; } else { W.add('hecke', W.next); W.next += W.v * 4; } if (W.r() < .14) W.hearts.push({ x: W.next - 120, h: 74 }); if (W.r() < .25) { const s = signs(W.R); W.runes.push({ x: W.next - 60, h: 128, k: s[W.r() * s.length | 0], t: 0 }); } }
  }

  function things(W, S, dt) {
    const m = mid(W), R = W.R; if (W.rub && (W.rub.t -= dt) <= 0) W.rub = null;
    for (const o of W.shots) {
      o.t = (o.t || 0) + dt; o.vh -= (o.g || 0) * dt; o.x += o.vx * dt; o.h += o.vh * dt; if (o.bub) o.h += Math.sin(o.t * 3.4 + o.r) * 34 * dt; if (o.bounce && o.h < 8 && o.vh < 0 && !pitAt(W, o.x)) { o.h = 8; o.vh = 210; o.bounce--; }
      if (o.good) { for (const e of W.foes) if (live(e) && !e.seals && Math.hypot(e.x - o.x, high(e) - o.h) < FOE[e.k].w + 12) { hit(W, e, 2, 'wind', 'gust'); o.gone = 1; } } else if (W.dash <= 0 && Math.abs(o.x - m.x) < o.r + 9 && o.h > W.h - 4 && o.h < W.h + 60 && W.inv <= 0 && W.mist <= 0) { o.gone = 1; hurt(W, 'schuss'); }
      if (o.h < 0 && !o.wave && o.vh < 0 && !o.lava || o.h < -70 || o.x < W.x - 160 || o.x > W.x + W.view + 260) { if (o.h < 0 && !o.lava) emit(W, 'klecks', { x: o.x, h: 0 }); o.gone = 1; }
    } W.shots = W.shots.filter(o => !o.gone);
    for (const b of W.bolts) { b.t += dt; const t = b.to, prop = !!PROP[t.k], [px, ph] = prop ? propAt(t) : [t.x, high(t)], h = ph ?? 32, d = Math.hypot(px - b.x, h - b.h), v = (b.el === 'schwarm' ? 420 : 640) * dt; if (t.dead) { const n = b.el === 'schwarm' && nearest(W).find(e => FOE[e.k]); if (n) b.to = n; else b.gone = 1; } else if (d < v + 8) { b.gone = 1; prop ? smash(W, t, b.n + 1, b.el) : hit(W, t, b.n, b.el, b.pet ? 'pet' : b.el === 'schwarm' ? 'mix' : 'strich'); } else { b.x += (px - b.x) / d * v; b.h += (h - b.h) / d * v; } if (b.t > 2.5) b.gone = 1; } W.bolts = W.bolts.filter(b => !b.gone);
    for (const b of W.bombs) { if (b.to && live(b.to)) { b.x = b.to.x; b.h = high(b.to); } b.t -= dt; if (b.t <= 0) blast(W, b.x, b.h, b.r, b.n, b.el || 'funken', b.el || 'funken'); } W.bombs = W.bombs.filter(b => b.t > 0);
    for (const z of W.zones) { z.tick -= dt; if (z.tick <= 0) { z.tick = .55; for (const e of W.foes) if (seen(W, 80)(e) && !e.seals && e.x > z.x0 - 14 && e.x < z.x1 + 14 && e.h < 46) { if (z.k === 'wald') tie(e, 1.2); if (z.k === 'kristall') e.glitter = 1; hit(W, e, z.n, z.k, 'zone'); if (z.k === 'kristall' && live(e)) freeze(W, e, 1.6); } if (z.k === 'feuer') for (const p of W.props) if (p.k === 'hecke' && p.x > z.x0 - 24 && p.x < z.x1 + 24) smash(W, p, 9, 'feuer'); } }
    for (const t of W.twist) { t.t -= dt; t.x += 26 * dt; t.tick -= dt; const bite = t.tick <= 0; if (bite) t.tick = .55; for (const e of W.foes) if (seen(W, 80)(e) && !e.seals && e.k !== 'boss' && Math.abs(e.x - t.x) < t.r + 34) { if (!FOE[e.k].big) { e.air = 1; e.fall = 0; e.spin = (e.spin || 0) + dt * 9; e.x += (t.x + Math.sin(e.spin) * t.r * .5 - e.x) * Math.min(1, dt * 7); e.h += (56 + Math.sin(e.spin * .7) * 26 - e.h) * Math.min(1, dt * 5); } if (bite) hit(W, e, t.n + (t.fire ? 1 : 0), t.fire ? 'feuer' : 'wind', 'kreis'); } W.shots = W.shots.filter(o => o.good || Math.abs(o.x - t.x) > t.r); if (bite) for (const p of W.props) if (Math.abs(p.x - t.x) < t.r + 20) smash(W, p, t.fire ? 2 : 1, t.fire ? 'feuer' : 'wind'); if (t.t <= 0) for (const e of W.foes) if (live(e) && !FOE[e.k].fly && e.h > 4 && e.st !== 'raus') { e.fall = 1; e.kh = 0; e.kx = 30; } } W.twist = W.twist.filter(t => t.t > 0);
    for (const o of W.spirits) spirit(W, o, dt); W.spirits = W.spirits.filter(o => o.t > 0 && o.x > W.x - 200);
    for (const p of W.props) {
      if (p.flash > 0) p.flash -= dt; p.born += dt; const F = PROP[p.k]; if (p.k === 'huepfer') { if (p.x - W.x < 20 && p.x - W.x > -26 && W.h < 30 && W.vh <= 0) { W.vh = W.J * 1.36; W.h = Math.max(W.h, 26); W.on = false; W.air = 1 + (R.mods.hopp || 0); W.coyote = 0; p.used = .5; emit(W, 'huepf', { x: p.x, h: 0, own: 1 }); } if (p.used > 0) p.used -= dt; continue; }
      if (p.k === 'pendel') { p.ph += dt * 2.3; const a = Math.sin(p.ph) * .95; p.bx = p.x + Math.sin(a) * 190; p.by = 240 - Math.cos(a) * 190; if (Math.hypot(p.bx - m.x, p.by - m.h) < 38 && W.inv <= 0 && W.mist <= 0) { if (W.dash <= 0) hurt(W, p.k); smash(W, p, 9); } continue; }
      if (p.k === 'haenger') { if (!p.go && p.x - W.x < 150) { p.go = .45; emit(W, 'knirsch', { x: p.x, h: 230 }); } if (p.go > 0) { p.go -= dt; if (p.go <= 0) p.vh = 0; } else if (p.go !== undefined) { p.vh -= 900 * dt; p.by += p.vh * dt; if (Math.abs(p.x - W.x) < 20 && p.by < W.h + 66 && p.by > W.h - 10 && W.inv <= 0 && W.mist <= 0) { hurt(W, p.k); smash(W, p, 9); } else if (p.by < 0) { p.dead = true; emit(W, 'splitter', { x: p.x, h: 4, small: 1 }); } } continue; }
      if (p.k === 'stampfer') { const c = (W.t + p.ph) % 2.3, up = c < 1.15 ? 1 : c < 1.3 ? (1.3 - c) / .15 : c < 1.75 ? 0 : (c - 1.75) / .55, was = p.by; p.shake = c > .8 && c < 1.15; p.by = 150 * up; if (was > 0 && p.by <= 0 && p.x < W.x + W.view) emit(W, 'stampfer', { x: p.x, h: 0 }); if (Math.abs(p.x - W.x) < F.w + 8 && p.by < W.h + 56 && W.inv <= 0 && W.mist <= 0) { if (W.dash <= 0 && !W.chain.length) hurt(W, p.k); smash(W, p, 9); } continue; }
      if (p.k === 'komet') { if (p.go === undefined) { if (p.x - W.x < W.v * (1.02 + (p.late || 0) * .3)) { p.go = 1.05; emit(W, 'komet', { x: p.x, h: 300 }); } continue; } p.go -= dt; const q = Math.max(0, p.go / 1.05); p.bx = p.x + 190 * q; p.by = 8 + 350 * q; if (p.go > 0) continue; p.dead = true; for (const e of W.foes) if (target(W)(e) && Math.abs(e.x - p.x) < 72 && e.h < 90) hit(W, e, 3, 'feuer', 'komet'); emit(W, 'boom', { x: p.x, h: 14, r: 62, el: 'feuer' }); if (Math.abs(p.x - W.x) < 40 && W.h < 58) hurt(W, p.k); continue; }
      if (p.k === 'tentakel' && p.born < .55) continue; if (Math.abs(p.x - W.x) < F.w + 8 && W.h < F.h - 8) { if (W.dash <= 0 && !W.chain.length && W.inv <= 0) hurt(W, p.k); if (W.mist <= 0) smash(W, p, 9); }
    }
    const mag = (R.mods.magnet ? 130 : 40) + [0, 40, 70, 110][pet(S, 'eule')] + (W.shield && ['schwarm', 'schwer', 'mond', 'planet'].includes(W.shield.k) ? 150 : 0); for (const s of W.stars) { if (s.loose) { s.age = (s.age || 0) + dt; s.vh -= 520 * dt; s.x += s.vx * dt; s.h += s.vh * dt; if (s.h < 10) { s.h = 10; s.vh = Math.abs(s.vh) * .4; s.vx *= .6; } } const d = Math.hypot(s.x - m.x, s.h - m.h); if (d < mag || s.pull || s.loose && s.age > .5) { s.pull = (s.pull || 0) + dt; const v = (220 + s.pull * 900) * dt; if (d < v + 16) { s.got = 1; gain(W, 1); R.score += 2; emit(W, 'stern', { x: s.x, h: s.h }); } else { s.x += (m.x - s.x) / d * v + W.v * dt * .8; s.h += (m.h - s.h) / d * v; } } }
    for (const s of W.hearts) if (Math.hypot(s.x - m.x, s.h - m.h) < 48) { s.got = 1; if (s.k === 'blase') { guard(W, 'wind', 1, 3.4); W.float = 3.4; W.floatH = 60; W.on = false; W.vh = 0; } else if (!heal(W, 1, s.x, s.h)) { gain(W, 5); emit(W, 'stern', { x: s.x, h: s.h }); } } for (const o of W.runes) o.t += dt;
  }
  function spirit(W, o, dt) {
    if (o.k === 'fontaene') { o.tick -= dt; if (o.tick <= 0) { o.tick = 1.7; W.shots.push({ x: o.x, h: -50, vx: 0, vh: 470, g: 720, r: 12, lava: 1 }); emit(W, 'lava', { x: o.x, h: -30 }); } return; }
    if (o.k === 'loch') { // everything falls into the middle
      o.t -= dt; o.x += o.v * dt; o.tick -= dt; const bite = o.tick <= 0, el = o.el || 'schwer'; if (bite) o.tick = .4; const N = W.foes.filter(e => target(W)(e) && Math.hypot(e.x - o.x, high(e) - o.h) < o.r * 2 + 40);
      for (const e of N) { if (e.k !== 'boss' && e.k !== 'wurm') { const F = FOE[e.k], q = Math.min(1, dt * (F.big ? 2 : 6)); e.air = 1; e.fall = 0; e.leap = 0; e.spin = (e.spin || W.r() * 6) + dt * 7; e.x += (o.x + Math.cos(e.spin) * o.r * .3 - e.x) * q; if (!F.big) e.h += (Math.max(0, o.h - F.h / 2 + Math.sin(e.spin) * o.r * .25) - e.h) * q; } if (bite && Math.hypot(e.x - o.x, high(e) - o.h) < o.r + 26) { hit(W, e, o.n, el, 'mix'); if (el === 'mond' && live(e)) freeze(W, e, 1.6); } }
      W.shots = W.shots.filter(q => q.good || Math.hypot(q.x - o.x, q.h - o.h) > o.r * 1.4); if (bite) for (const p of W.props) if (!p.dead && Math.abs((propAt(p)[0]) - o.x) < o.r + 6) smash(W, p, 2, el);
      if (o.t <= 0) { for (const e of N) if (live(e) && e.k !== 'boss' && e.h > 2) { e.air = 0; e.fall = 1; e.kx = 0; e.kh = 40; e.gt = 0; e.crash = 1; } blast(W, o.x, o.h, o.r * 1.1, o.n + 1, el, el); } return;
    }
    if (o.k === 'planet') { o.t -= dt; o.x += o.v * dt; o.spin = (o.spin || 0) + o.v / 40 * dt; for (const e of W.foes) if (target(W)(e) && Math.abs(e.x - o.x) < o.r + 14 && e.h < 100 && !(o.met = o.met || []).includes(e)) { o.met.push(e); hit(W, e, o.n + 1, 'planet', 'mix'); if (live(e)) flatten(W, e, 2.6); } W.shots = W.shots.filter(q => q.good || Math.abs(q.x - o.x) > o.r || q.h > 110); for (const p of W.props) if (!p.dead && p.k !== 'huepfer' && Math.abs(propAt(p)[0] - o.x) < o.r) smash(W, p, 9, 'planet'); if (o.t <= 0) blast(W, o.x, 30, 80, o.n, 'planet', 'planet'); return; }
    o.t -= dt; o.x += o.v * dt; o.tick -= dt; if (o.k === 'schwarm') { const t = W.foes.filter(target(W)).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0]; if (t) { o.x += clamp(t.x - o.x, -170 * dt, 170 * dt); o.h += clamp(high(t) - o.h, -120 * dt, 120 * dt); } }
    if (o.tick > 0) return; o.tick = o.k === 'kugel' ? .42 : .5; const N = W.foes.filter(e => target(W)(e) && Math.hypot(e.x - o.x, (o.k === 'sturm' ? 0 : high(e) - o.h)) < o.r + (o.k === 'kugel' ? 90 : 26)); if (o.k === 'kugel') { if (N.length) emit(W, 'blitz', { el: 'blitz', from: { x: o.x, h: o.h }, to: N.slice(0, 2).map(e => ({ x: e.x, h: high(e) })) }); for (const e of N.slice(0, 2)) hit(W, e, o.n, 'blitz', 'mix'); } else for (const e of N) { hit(W, e, o.n, o.k, 'mix'); if (o.k === 'sturm' && live(e)) freeze(W, e, 1.6); }
    if (o.k === 'sturm') W.shots = W.shots.filter(q => q.good || Math.abs(q.x - o.x) > o.r); for (const p of W.props) if (!p.dead && Math.abs(p.x - o.x) < o.r) smash(W, p, 2, o.k);
  }

  // ---- the rune stone: watch the signs, then draw them from memory
  function ponder(W, dt) { const M = W.mem; W.t += dt; M.t += dt; if (M.st === 'warte' && M.t > 1.1) { const s = signs(W.R); M.seq = Array.from({ length: 3 + M.round + (W.R.chapter > 2 ? 1 : 0) }, (_, i, a) => s[W.r() * s.length | 0]); M.i = 0; M.t = 0; M.st = 'zeig'; } else if (M.st === 'zeig' && M.t > M.seq.length * .72 + .3) { M.st = 'mal'; M.t = 0; emit(W, 'mal'); } else if (M.st === 'mal' && M.t > 6) fail(W); else if (M.st === 'ende' && M.t > 1.5 && !W.over) { W.over = 1; emit(W, 'ziel', { mem: 1 }); } }
  const fail = W => { const M = W.mem; M.st = 'ende'; M.t = 0; M.bad = 1; emit(W, 'memweg'); };
  function remember(W, k, won) {
    const M = W.mem; if (M.st !== 'mal') return { ok: false, why: M.st === 'ende' ? 'was' : 'warte' }; if (M.seq[M.i] !== k) { fail(W); return { ok: false, why: 'falsch' }; } M.i++; M.t = 0; emit(W, 'memok', { i: M.i, k });
    if (M.i === M.seq.length) { M.round++; const n = [12, 22, 40][M.round - 1]; M.won += n; gain(W, n); W.R.score += n * 3; if (M.round === 3) { heal(W, 1, W.x, W.h + 50); M.st = 'ende'; M.t = 0; } else { M.st = 'warte'; M.t = 0; } emit(W, 'memrunde', { n, last: M.round === 3 }); } W.R.score += won.pts; return { ok: true, k, el: null, ...won, mem: 1 };
  }
  return { FOE, PROP, METRE, speed, road, turn, clock, rounds, cast, step, ink, mult, floor, pitAt, target };
})();
if (typeof module !== 'undefined') module.exports = World;
