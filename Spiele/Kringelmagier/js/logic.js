'use strict';
/* Kringelmagier: rules without pictures, part one. What stays for ever (S), one journey (R), the map, cards, tower and tasks.
   The walk itself is in world.js. No page access, so everything here can be tested alone. */
const Logic = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const FORMS = ['strich', 'kreis', 'dach', 'zack'], ELEMS = ['feuer', 'eis', 'wind', 'wald', 'schwer'];
  // two elements drawn right after each other melt into a new one
  const PAIR = { dampf: ['feuer', 'eis'], blitz: ['feuer', 'wind'], funken: ['feuer', 'wald'], sturm: ['eis', 'wind'], kristall: ['eis', 'wald'], schwarm: ['wind', 'wald'], sonne: ['feuer', 'schwer'], mond: ['eis', 'schwer'], schweif: ['wind', 'schwer'], planet: ['wald', 'schwer'] }, MIXES = Object.keys(PAIR);
  const melt = (a, b) => MIXES.find(m => PAIR[m].includes(a) && PAIR[m].includes(b) && a !== b);
  const LANDS = ['wald', 'pilz', 'gipfel', 'glut', 'sand', 'meer', 'wolken', 'buch', 'moor', 'zucker', 'uhr', 'nacht', 'stern'], BOSSES = ['radierer', 'krake', 'spitzer', 'spiegel', 'blatt', 'kroete', 'torte', 'turmuhr', 'schatten', 'schlund'];
  // which countries belong to a chapter; the last one is where the boss lives
  const CHAPTER = [['wald', 'pilz', 'gipfel', 'wald'], ['pilz', 'sand', 'gipfel', 'meer'], ['glut', 'sand', 'wolken', 'glut'], ['wolken', 'meer', 'glut', 'buch'], ['buch', 'wolken', 'gipfel', 'sand', 'buch'],
    ['moor', 'pilz', 'meer', 'wald', 'moor'], ['zucker', 'sand', 'wolken', 'zucker'], ['uhr', 'glut', 'gipfel', 'uhr'], ['nacht', 'moor', 'buch', 'nacht'], ['stern', 'zucker', 'uhr', 'nacht', 'stern']];
  const REACT = ['splitter', 'tornado', 'lauf', 'dampf'], PAGES = ['tinte', ...ELEMS, ...MIXES].flatMap(e => FORMS.map(f => e + '-' + f)).concat(REACT.map(r => 'r-' + r));

  // the first five chapters end with the blank page, the second five with the maw
  const LAST = 10, HALF = 5, ROWS = 5;

  // ================= what stays =================
  const SHOP = { herz: [120, 320, 700, 1500], zeit: [90, 240, 520, 1100], hand: [90, 260, 600], tinte: [110, 300, 800], blick: [150, 380, 900], glueck: [260, 700, 1600], stern: [180, 420, 900, 1800, 3200] };
  const STAFFS = { holz: 0, feuer: 180, eis: 180, wind: 240, wald: 240, schwer: 320 }, PETS = { eule: [300, 600, 1200], igel: [350, 700, 1400], funzel: [400, 800, 1600], schnecke: [300, 700, 1500], tintling: [450, 900, 1800] };
  const RANKS = [0, 3, 7, 12, 18, 25, 32, 40, 48, 56]; // tasks needed for each rank, every rank brings a robe
  const fresh = () => ({ v: 2, tips: 1, dust: 0, best: 0, far: 0, runs: 0, book: {}, staff: 'holz', staffs: ['holz'], up: Object.fromEntries(Object.keys(SHOP).map(k => [k, 0])), pets: {}, pet: null, robe: 0, open: 1, books: 1, mix: false, tally: {}, done: {}, day: null, seen: {}, times: {}, falls: {}, endless: 0, run: null, runD: null, runE: null });
  // an older save keeps everything that was earned
  function load(s) {
    const n = fresh(); if (!s || typeof s !== 'object') return n; if (!s.up || !Array.isArray(s.staffs)) { if (s.lang) n.lang = s.lang; return n; }
    const o = { ...n, ...s, v: 2, up: { ...n.up, ...s.up }, book: s.book || {}, seen: s.seen || {}, tally: s.tally || {}, done: s.done || {}, pets: s.pets || {}, times: s.times || {}, falls: s.falls || {} };
    if (!s.tips) { for (const k of ['neat', 'clock', 'inkTip', 'mixTip', 'leer', 'boss']) o.seen[k] = 0; } // these used to flash by unread
    if (o.books > 1 && o.open === HALF) o.open = HALF + 1; // the blank page was beaten before there was anything behind it
    for (const k of ['run', 'runD', 'runE']) if (o[k] && !(o[k].v === 2 && o[k].map && o[k].hp > 0)) { o.dust += o[k].dust || 0; o[k] = null; } return o;
  }
  const price = (S, k) => k in STAFFS ? S.staffs.includes(k) ? null : STAFFS[k] : k in PETS ? PETS[k][S.pets[k] || 0] ?? null : SHOP[k][S.up[k]] ?? null;
  function buy(S, k) {
    const p = price(S, k); if (p === null || S.dust < p) return false; S.dust -= p;
    if (k in STAFFS) { S.staffs.push(k); S.staff = k; } else if (k in PETS) { S.pets[k] = (S.pets[k] || 0) + 1; S.pet = k; } else S.up[k]++; return true;
  }
  // how clean a sign is counts from 0 to 1; a steady hand adds a little
  const GRADE = [.5, .72, .9, .97], neat = (S, R, q) => clamp(q + (R.daily ? 0 : S.up.hand * .03), 0, 1), grade = q => GRADE.filter(g => q >= g).length;
  // the cleaner, the stronger: from 1 up to a bit more than 2
  const power = q => Math.max(1, .9 + q * q + (q >= GRADE[3] ? .3 : 0)), points = q => 5 + 45 * q * q + (q >= GRADE[2] ? 20 : 0) + (q >= GRADE[3] ? 30 : 0);
  const pet = (S, k) => S.pet === k ? S.pets[k] || 0 : 0;
  const slowTime = (S, R) => 1.6 + S.up.zeit * .25 + (R.mods.zeit || 0) * .35 + [0, .35, .6, .9][pet(S, 'schnecke')];

  // ---- tasks: every line has steps, every step pays once
  const TASKS = {
    kill: [30, 120, 400, 1200], perfekt: [15, 60, 200, 600], kette: [8, 15, 30, 50], stern: [100, 250, 600, 1200], 'el-tinte': [15, 60, 200], 'el-feuer': [15, 60, 200], 'el-eis': [15, 60, 200], 'el-wind': [15, 60, 200], 'el-wald': [15, 60, 200], 'el-schwer': [15, 60, 200],
    doppel: [10, 50, 200], stampf: [5, 25, 100], rune: [5, 25, 100], mischung: [1, 10, 40], schmelz: [5, 40, 150], heil: [1, 8, 30], heilweg: [1, 6, 25], boss: [1, 5, 20, 60], kapitel: [2, 3, 4, 5, 6, 8, 10], seiten: [12, 24, 36, 48, 68], buch: [2, 4, 7], zeit: [3, 20, 80], endlos: [500, 1500, 3000, 5000],
  }, PAY = [20, 50, 120, 250, 300, 350, 400];
  const tasksDone = S => Object.values(S.done).reduce((a, b) => a + b, 0), rank = S => RANKS.filter(n => tasksDone(S) >= n).length - 1;
  // counts something and says which steps were reached; "top" keeps the highest value instead of adding
  function count(S, k, n = 1, top = false) {
    if (!(k in TASKS)) return []; const v = S.tally[k] = top ? Math.max(S.tally[k] || 0, n) : (S.tally[k] || 0) + n, got = [];
    while ((S.done[k] || 0) < TASKS[k].length && v >= TASKS[k][S.done[k] || 0]) { const i = S.done[k] || 0; S.done[k] = i + 1; S.dust += PAY[i]; got.push({ k, n: TASKS[k][i], pay: PAY[i] }); } return got;
  }

  // ================= one journey =================
  const HEARTS = [0, 1, 1, 2, 2, 1, 1, 1, 1, 1]; // more hearts for whoever starts further on
  const hearts = (S, chapter, book = 1, ease = 0, daily = false) => clamp(3 + (daily ? 1 : S.up.herz) + (S.runs < 3 && !daily ? 1 : 0) + HEARTS[(chapter - 1) % LAST] - (book > 4 ? 1 : 0) + ease, 2, 9);
  function begin(S, o = {}) {
    const { seed = Math.random() * 1e9 | 0, chapter = 1, book = 1, daily = false } = o, ease = daily ? 0 : tailwind(S, chapter), el = daily || S.staff === 'holz' ? null : S.staff, hp = hearts(S, chapter, book, ease, daily);
    const R = { v: 2, seed, daily, book, chapter, ease: ease * 2.5, start: chapter, depth: (chapter - 1) * (ROWS + 1), roads: 0, hp, max: hp, el, charge: 0, staff: el, elems: el ? [el] : [], lvl: {}, zack: daily || chapter > 1, mods: {}, score: 0, dust: 0, kills: 0, perfect: 0, casts: 0, best: 0, bosses: 0, reroll: daily ? 0 : S.up.blick, map: null, row: -1, col: 0, stage: 'map', learn: null, first: !S.runs && chapter === 1 && !daily, full: S.open > 1 || daily, cards: null, draft: 0, sale: null, time: 0, all: 0 };
    R.charge = el ? chargeOf(S, R, el) : 0; R.draft = picks(chapter) + (daily ? 2 : 0) + (daily ? 0 : S.up.glueck); if (daily) { const r = rng(seed); R.elems = [...ELEMS].sort(() => r() - .5).slice(0, 2); R.el = null; }
    if (chapter > HALF) { for (const e of ELEMS) { if (!R.elems.includes(e)) R.elems.push(e); R.lvl[e] = 2; } R.mods.klecks = 1; R.max = R.hp = R.max + 1; S.mix = true; }
    if (R.draft) R.stage = 'card'; R.map = makeMap(R); return R;
  }
  // ---- the endless road: no map and no goal, only metres. It starts like a first journey, or goes on with everything a finished journey has won
  const STAGE = 300;
  function endless(S, from = null) {
    const seed = Math.random() * 1e9 | 0, R = from ? { ...from, seed } : begin(S, { seed }); Object.assign(R, { endless: true, daily: false, won: false, prize: 0, at: 0, m: 0, leg: 0, push: from ? 2500 : 0, rec0: S.endless, book: 1, chapter: 1, depth: 0, roads: 0, score: 0, dust: 0, kills: 0, perfect: 0, casts: 0, best: 0, bosses: 0, time: 0, all: 0, zack: true, first: false, full: true, learn: null, cards: null, sale: null, news: null, map: [[{ pos: .5, jx: 0, jy: 0, theme: 'wald', t: 'endlos', to: [] }]], row: 0, col: 0, stage: 'play' });
    if (from) { R.hp = R.max; R.draft = 0; } else { R.draft = (R.elems.length ? 0 : 1) + S.up.glueck; if (R.draft) R.stage = 'card'; } return R;
  }
  // every country comes once before one comes again
  function landAt(R, i) { const n = LANDS.length, deal = k => { const r = rng(R.seed + k * 7919 + 5), a = LANDS.map(l => [r(), l]).sort((x, y) => x[0] - y[0]).map(q => q[1]); if (!k) { a.splice(a.indexOf('wald'), 1); a.unshift('wald'); } return a; }, k = Math.floor(i / n), a = deal(k); if (k) { const last = deal(k - 1)[n - 1]; if (a[0] === last) a.reverse(); } return a[i % n]; }
  // slowly faster and harder, without an end
  const pace = (R, m) => { const q = m + R.push; return { v: 124 + 140 * (1 - Math.exp(-q / 2100)) + 60 * Math.log(1 + q / 5000), d: 2 + q / 75, gap: Math.max(.8 - clamp((q - 3000) / 22000, 0, .22), 2.15 - (2 + q / 75) * .046) }; };
  // far out every hit costs more
  const bite = (R, m) => 1 + Math.floor((m + R.push) / 3000);
  const mark = (S, R) => { S.endless = Math.max(S.endless, Math.floor(R.m || 0)); };
  // whoever sets off behind the blank page already knows every element
  const picks = c => c > HALF ? c - 1 : (c - 1) * 2;
  const signs = R => ['strich', 'kreis', 'dach', ...(R.zack ? ['zack'] : []), ...R.elems], stars = (S, R) => (1 + S.up.stern * .1) * (1 + (R.book - 1) * .25);
  // how many spells an element lasts before the staff is back to ink
  function chargeOf(S, R, k) { return MIXES.includes(k) ? 4 + (R.mods.mix || 0) * 2 + (R.daily ? 0 : S.up.tinte > 1 ? 1 : 0) : 6 + (R.daily ? 0 : S.up.tinte) + (R.mods.ladung || 0) * 2 + (R.staff === k ? 4 : 0) + pet(S, 'tintling'); }

  function makeMap(R) {
    const r = rng(R.seed + R.chapter * 977 + R.book * 31), rows = [], lands = CHAPTER[(R.chapter - 1) % LAST], home = lands[lands.length - 1];
    for (let i = 0; i < ROWS; i++) {
      const n = i === 0 ? 2 : 2 + (r() < .55 ? 1 : 0), th = [...new Set(lands)].sort(() => r() - .5);
      rows.push(Array.from({ length: n }, (_, j) => ({ pos: n === 2 ? [.3, .7][j] : [.18, .5, .82][j], jx: (r() - .5) * .08, jy: (r() - .5) * .3, theme: i === 0 && R.chapter === 1 ? ['wald', 'pilz'][j] : th[j % th.length], t: 'weg', to: [] })));
      if (i) { const kinds = (R.full ? i % 2 ? ['gefahr', 'truhe', 'haendler', 'weg'] : ['runen', 'quelle', 'gefahr', 'weg'] : ['gefahr', 'truhe', 'quelle', 'weg']).sort(() => r() - .5); if (i === ROWS - 1 && !kinds.slice(0, n).includes('quelle')) kinds[0] = 'quelle'; rows[i].forEach((o, j) => o.t = kinds[j]); }
    }
    rows.push([{ pos: .5, jx: 0, jy: 0, theme: home, t: 'boss', to: [] }]);
    for (let i = 0; i < ROWS; i++) {
      const A = rows[i], B = rows[i + 1]; for (const a of A) { a.to = B.map((b, j) => ({ j, d: Math.abs(b.pos - a.pos) })).filter(o => o.d < .45).map(o => o.j); if (!a.to.length) a.to = [B.reduce((m, b, j) => Math.abs(b.pos - a.pos) < Math.abs(B[m].pos - a.pos) ? j : m, 0)]; }
      B.forEach((b, j) => { if (!A.some(a => a.to.includes(j))) A.reduce((m, a) => Math.abs(b.pos - a.pos) < Math.abs(b.pos - m.pos) ? a : m).to.push(j); });
    }
    return rows;
  }
  const open = R => R.row < 0 ? R.map[0].map((_, i) => i) : R.row + 1 < R.map.length ? R.map[R.row][R.col].to : [], node = R => R.map[Math.max(0, R.row)][R.col] || R.map[0][0];
  function go(R, j) { if (!open(R).includes(j)) return false; R.row++; R.col = j; const t = node(R).t; R.stage = t === 'haendler' ? 'sale' : 'play'; if (R.stage === 'sale') R.sale = null; return true; }

  // how hard the road is, whatever the way there: chapters and books count
  // [level at the first road, step per road] for each chapter: an even climb, tuned with simulated players of four strengths
  const CLIMB = [[0, 1], [4, .9], [8, .9], [13, .8], [17.5, .8], [22, .9], [27, .9], [32.5, .9], [38, .9], [43, 1]];
  const level = R => { const [a, b] = CLIMB[(R.chapter - 1) % LAST]; return Math.max(0, a + Math.max(0, R.row) * b - (R.ease || 0)) + (R.book - 1) * 5; };
  // whoever keeps failing in the same chapter gets a tailwind: more hearts and gentler roads, until the chapter is done
  const tailwind = (S, c) => { const n = (S.falls || {})[c] || 0; return n < 2 ? 0 : Math.min(4, Math.ceil((n - 1) / 1.5)); };
  // ---- cards. r: 0 common, 1 rare, 2 magic
  const MODS = {
    weit: [2, 0], dick: [2, 0], gabel: [2, 0], zeit: [2, 0], ladung: [2, 0], klecks: [2, 0], hoch: [1, 0], funkel: [1, 0], dorn: [1, 0], magnet: [1, 0],
    hopp: [1, 1], frisch: [2, 1], knall: [1, 1], stampf: [1, 1], rache: [1, 1], blut: [1, 1], mix: [2, 1], sammler: [1, 1], echo: [1, 2], zwilling: [1, 2], glas: [1, 2],
  };
  function cards(S, R, r = Math.random) {
    const mix = a => [...a].sort(() => r() - .5), t = R.row >= 0 ? node(R).t : 'weg', rich = t === 'gefahr' || t === 'boss' || R.draft > 0, n = t === 'gefahr' ? 4 : 3, out = [], learn = mix(ELEMS.filter(e => !R.elems.includes(e))).map(k => ({ t: 'lern', k, r: 0 }));
    if (!S.seen['l-schwer'] && !R.first && !R.daily) learn.sort((a, b) => (b.k === 'schwer') - (a.k === 'schwer')); // something nobody has seen yet comes first
    if (!R.elems.length) return (R.first ? ['feuer', 'eis', 'wind'] : [...learn.slice(0, 2).map(c => c.k), R.zack || r() < .6 ? learn[2].k : 'zack']).map(k => ({ t: 'lern', k, r: 0 }));
    if (!R.zack) out.push({ t: 'lern', k: 'zack', r: 0 }); if (learn.length && (R.elems.length < 2 || learn[0].k === 'schwer' && !S.seen['l-schwer'] && !R.daily || r() < (R.elems.length < 3 ? .65 : .3))) out.push(learn[0]);
    const free = Object.keys(MODS).filter(k => (R.mods[k] || 0) < MODS[k][0] && (k !== 'mix' || S.mix && R.elems.length > 1) && (k !== 'glas' || R.max > 2)), of = q => free.filter(k => MODS[k][1] === q).map(k => ({ t: 'mod', k, r: q }));
    const rest = mix([...R.elems.filter(e => (R.lvl[e] || 0) < 3).map(k => ({ t: 'staerker', k, r: 0 })), ...mix(of(0)).slice(0, 3), ...mix(of(1)).slice(0, rich ? 3 : 1), ...(r() < (rich ? .7 : .22) ? mix(of(2)).slice(0, 1) : []), ...(R.hp < R.max ? [{ t: 'heil', k: 'heil', r: 0 }] : []), ...(R.max < 8 ? [{ t: 'herz', k: 'herz', r: 1 }] : [])]);
    while (out.length < n && rest.length) out.push(rest.pop()); if (!out.length || out.length < n && r() < .5) out.push({ t: 'beute', k: 'truhe', r: 0 }); return mix(out.slice(0, n));
  }
  function take(S, R, c) {
    if (c.t === 'lern') { if (c.k === 'zack') R.zack = true; else R.elems.push(c.k); if (!R.draft || R.elems.length === 1 && !S.seen['l-' + c.k]) R.learn = c.k; }
    if (c.t === 'staerker') R.lvl[c.k] = (R.lvl[c.k] || 0) + 1; if (c.t === 'mod') { R.mods[c.k] = (R.mods[c.k] || 0) + 1; if (c.k === 'glas') { R.max = Math.max(1, R.max - 1); R.hp = Math.min(R.hp, R.max); } }
    if (c.t === 'beute') R.dust += 40; if (c.t === 'heil') R.hp = Math.min(R.max, R.hp + 2); if (c.t === 'herz') { R.max = Math.min(8, R.max + 1); R.hp = Math.min(R.max, R.hp + 1); }
    R.cards = null; if (R.draft > 0) R.draft--; R.stage = R.draft > 0 ? 'card' : R.endless ? 'play' : 'map'; if (R.endless && R.learn && S.seen['l-' + R.learn]) R.learn = null;
  }
  // the merchant takes the stars you carry
  function sale(S, R, r = Math.random) { const c = cards(S, { ...R, draft: 1 }, r).slice(0, 2), k = 1 + (R.chapter - 1) * .35 + (R.book - 1) * .2; return [...c.map(c => ({ c, p: Math.round((c.r === 2 ? 95 : c.r === 1 ? 70 : 45) * k) })), { c: { t: 'heil', k: 'heil', r: 0 }, p: Math.round(35 * k) }]; }
  function deal(S, R, i) { const o = R.sale[i]; if (!o || o.sold || R.dust < o.p) return false; R.dust -= o.p; o.sold = true; const d = R.draft, st = R.stage; take(S, R, o.c); R.draft = d; R.stage = st; return true; }

  // ---- the clock runs in real seconds, also while he draws; what is left at the gate becomes points and stars
  const bonus = (R, left) => ({ pts: Math.round(left * 25 * (1 + (R.book - 1) * .25)), stars: Math.ceil(left / 2) });
  // ---- after a stretch
  const PER = 300; // so many points are worth one star at the end
  function finish(S, R) {
    const t = node(R).t; R.depth++; R.roads++; R.stage = 'card'; if (t !== 'boss') return { boss: false };
    R.bosses++; const was = R.chapter; if (!R.daily) { delete (S.falls || {})[was]; } const o = { boss: true, chapter: was, kind: BOSSES[(was - 1) % LAST], news: [] }; if (!S.mix && !R.daily) { S.mix = true; o.news.push('mix'); if (R.elems.length < 2) R.elems.push(ELEMS.find(e => !R.elems.includes(e))); R.learn = 'mix'; } R.full = true;
    if (!R.daily) { const k = R.book + '-' + was, t = Math.round(R.time || 0), b = S.times[k]; o.time = t; o.record = t > 0 && (!b || t < b); o.was = b || 0; if (o.record) S.times[k] = t; } R.time = 0;
    if (was === HALF && !R.daily) { o.half = true; if (R.book >= S.books && S.books < 10) { S.books = R.book + 1; o.news.push('buch'); } }
    if ((was === HALF || was === LAST) && !R.daily) { R.prize = (was === LAST ? 600 : 250) + R.book * (was === LAST ? 200 : 100); R.dust += R.prize; R.score += (was === LAST ? 3000 : 1000) * R.book; }
    if (was === LAST) { o.end = true; if (!R.daily) { R.won = true; return o; } R.book++; R.chapter = 1; } else R.chapter++; if (!R.daily) R.ease = tailwind(S, R.chapter) * 2.5;
    if (!R.daily && was < LAST && R.chapter > S.open) { S.open = R.chapter; o.news.push('kapitel'); } R.row = -1; R.col = 0; R.map = makeMap(R); R.hp = Math.min(R.max, R.hp + (was === LAST ? 3 : 2)); return o;
  }
  function end(S, R, today) {
    if (R.endless) { mark(S, R); S.runs++; const bonus = Math.floor(R.score / PER); S.dust += R.dust + bonus; S.runE = null; return { rec: Math.floor(R.m) > R.rec0, bonus }; }
    if (!R.daily && !R.won && R.hp <= 0) { S.falls = S.falls || {}; S.falls[R.chapter] = (S.falls[R.chapter] || 0) + 1; }
    S.runs++; const rec = R.score > S.best; S.best = Math.max(S.best, R.score); S.far = Math.max(S.far, R.roads); S.dust += R.dust; let bonus = Math.floor(R.score / PER);
    if (R.daily) { if (!S.day || S.day.d !== today) S.day = { d: today, best: 0, paid: 0 }; S.day.best = Math.max(S.day.best, R.score); if (!S.day.paid && R.roads >= 3) { S.day.paid = 1; bonus += 80; } S.runD = null; } else S.run = null; S.dust += bonus; return { rec, bonus };
  }
  return { clamp, rng, FORMS, ELEMS, PAIR, MIXES, melt, LANDS, BOSSES, CHAPTER, REACT, PAGES, SHOP, STAFFS, PETS, RANKS, TASKS, PAY, MODS, ROWS, LAST, GRADE, neat, grade, power, points, fresh, load, price, buy, pet, slowTime, tasksDone, rank, count, begin, signs, stars, chargeOf, makeMap, picks, HALF, level, tailwind, hearts, open, node, go, cards, take, sale, deal, bonus, finish, end, STAGE, endless, landAt, pace, bite, mark };
})();
if (typeof module !== 'undefined') module.exports = Logic;
