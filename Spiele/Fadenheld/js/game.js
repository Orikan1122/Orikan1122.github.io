'use strict';
/* Fadenheld: screens, input, camera and everything that is drawn. */
{
  const $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), TAU = Math.PI * 2, U = Art.U, DT = Sim.DT, t_ = Text.t, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700L12 17.400l-6 3.400 1.400-6.700-5-4.600 6.700-.8z"/></svg>`;
  const NADEL = on => `<svg class="${on ? '' : 'off'}" viewBox="0 0 30 12"><path fill="#cfd8de" d="M29 6L11 4Q3 3 3 6t8 2z"/><path d="M6 6h4"/></svg>`;
  let chapter = -1, W = 0, H = 0, dpr = 1, S = 40, G = 0, OX = 0, Z = 2, sim = null, id = -1, tries = 0, aim = null, lastT = 0, acc = 0, slow = 0, freeze = 0, shake = 0, T = 0, endT = 0, shown = false, bits = [], words = [], talk = [], trail = null, face = 'ok', faceT = 0, hintKey = '', reelT = 0, didPull = false, save = { stars: {} }, bang = null;
  const X = x => OX + x * S, Y = y => G + y * S, rnd = (a, b) => a + Math.random() * (b - a);

  // ---- size
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (sim) { const r = $('field').getBoundingClientRect(), top = sim.level.top || 10.8, foot = Math.max(1.05, .06 * r.height / 40); S = Math.min(W / 10.15, r.height / (top + foot)); OX = (W - 10.15 * S) / 2 + .05 * S; G = r.bottom - foot * S; } else { const t = $('title').children[1].getBoundingClientRect(), l = $('book').getBoundingClientRect(); G = (l.top || H * .7) - 5; S = Math.max(8, Math.min(W / 9, (G - (t.bottom || $('title').children[0].getBoundingClientRect().bottom)) / 6.1)); OX = W / 2; }
    Z = Math.max(.6, Math.round(S * dpr / U * 4) / 4);
  }
  const later = f => { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { f(); $('load').hidden = true; }, 20)); };

  // ---- flow
  const maxStars = i => (save.stars[i] || []).filter(Boolean).length;
  const stars = c => { let n = 0; for (let i = c.from; i < c.to; i++) n += maxStars(i); return n; };
  function title() {
    sim = null; id = -1; C = null; show = null; $('finger').hidden = true; document.body.dataset.screen = 'title'; $('veil').hidden = true; bits = []; words = []; talk = []; Sound.mood('calm');
    const next = LEVELS.findIndex((l, i) => !maxStars(i)); if (chapter < 0) chapter = Math.max(0, CHAPTERS.findIndex(c => next >= c.from && next < c.to)); const part = CHAPTERS[chapter], mine = next >= part.from && next < part.to;
    $('chap').innerHTML = `${chapter + 1}. ${Text.part(chapter)}<small>${STAR(true)}${stars(part)}/${(part.to - part.from) * 3}</small>`; $('prev').disabled = chapter < 1; $('next').disabled = chapter > CHAPTERS.length - 2;
    $('levels').innerHTML = LEVELS.map((l, i) => i < part.from || i >= part.to ? '' : `<button data-i="${i}" class="${maxStars(i) ? 'won' : ''}${l.giants || l.unicorn || l.boss ? ' boss' : ''}${i === next ? ' next' : ''}" aria-label="${t_('levelLabel', i + 1, Text.level(i), maxStars(i))}"><i>${i + 1}</i><span>${[0, 1, 2].map(k => STAR((save.stars[i] || [])[k])).join('')}</span></button>`).join('');
    $('play').dataset.i = mine ? next : part.from; $('play').textContent = t_(mine && next > part.from ? 'on' : 'go'); layout();
  }
  function start(i, watch) {
    later(() => {
      if (i !== id) tries = 0; id = i; chapter = CHAPTERS.findIndex(c => i >= c.from && i < c.to); document.body.dataset.screen = 'game'; $('veil').hidden = true; sim = Sim.make(LEVELS[i]); layout(); warm();
      const h = $('name').firstElementChild; h.style.fontSize = ''; h.textContent = `${i + 1}. ${Text.level(i)}`; if (h.scrollWidth > h.clientWidth) h.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(h).fontSize) * h.clientWidth / h.scrollWidth * 10) / 10 - .3}px`; bits = []; words = []; talk = []; aim = null; endT = 0; shown = false; slow = freeze = shake = 0; face = 'ok'; bang = null; hintKey = ''; didPull = false; if (tries === 0) trail = null; $('hint').hidden = true; const L = sim.level, goal = L.unicorn ? 'einhorn' : L.boss && L.boss.k; if (tipsOn()) tip('start'); else if (goal) hint('goal', t_('goal')[goal]); C = null; miss = ''; wrongT = pulledT = cool = idle = demoT = 0; $('finger').hidden = true; show = watch ? { run: script(SOLUTIONS[i]), aim: null, press: '' } : null; if (show) { C = { marks: [] }; hintKey = ''; hint('show', t_('showing')); } hud(); Sound.mood(L.boss || L.unicorn || L.giants ? 'fight' : 'calm', chapter); acc = 0; lastT = performance.now();
    });
  }
  // paint everything once before the level starts
  function warm() { const L = sim.level; Scene.back(L.place, W, H, G, S, dpr); sim.things.forEach((o, n) => { if (o.k === 'dose') o.n = n; if (o.k === 'fluegel') { Art.sails(o, Z); Art.mill(-o.y, Z); } else if (o.k === 'ballon') Art.balloon(o.c, o.r, Z); else Art.thing(o, Z); }); if (L.karussell) Art.pole(-L.karussell[1], Z); for (const f of sim.flies) { if (f.air) for (const e of ['ok', 'oh']) for (const u of [0, 1]) Art.luft(e, u, Z); for (const e of ['ok', 'oh', 'platt']) Art.fly(f.i, e, Z); } for (const f of sim.flies) if (f.bal) Art.balloon(f.i, .42, Z); if (L.boss) bossParts(); if (L.unicorn) { Art.uBody(Z); Art.uLeg(0, Z); Art.uLeg(1, Z); for (const e of ['ok', 'wut', 'ko', 'zahm']) Art.uHead(e, Z); Art.heart(Z); } for (const e of ['ok', 'ziel', 'froh', 'oh']) Art.head(e, Z); Art.body(Z); Art.arm(Z); Art.hand(Z); Art.needle(Z); Art.hat(Z); for (let i = 0; i < 3; i++) Art.puff(i, Z); if (L.giants) for (const i of [0, 1]) { Art.gBody(i, Z); for (const e of ['schlaf', 'wach', 'ko']) Art.gHead(i, e, Z); } }
  function hud() { const n = sim.level.needles; $('needles').innerHTML = Array.from({ length: n }, (_, i) => NADEL(i < sim.left)).join(''); $('needles').setAttribute('aria-label', t_('needlesLabel', sim.left, n)); const t = sim.active(), ok = !!t && !sim.over, lock = !!(C && C.lock), may = ok && !lock, small = $('pull').lastElementChild, word = t_(lock ? 'lock' : 'hold'); if ($('pull').disabled === may) $('pull').disabled = !may; if (small.textContent !== word) small.textContent = word; if ($('snip').disabled === ok) $('snip').disabled = !ok; }
  /* A tip gives away a good part of the solution. The first chapter shows them at once, because it teaches the game; after that a level keeps its tips to itself until one attempt has failed. */
  const tipsOn = () => id < CHAPTERS[0].to || !!(save.fail && save.fail[id]);
  const tip = (k, other) => { if (tipsOn() && !sim.level.coach) hint(k, Text.hint(id, k) || other); };
  const fails = () => save.fail && save.fail[id] || 0;
  function failed() { const n = fails() + 1; save.fail = { ...save.fail, [id]: n }; Platform.save(save); return n === 1 && id >= CHAPTERS[0].to; }
  const leave = () => { if (sim && !show && sim.over !== 'win' && sim.used > 0) failed(); };
  function hint(k, s, calm) { if (!s || hintKey === k + s) return; hintKey = k + s; const e = $('hint'); e.textContent = s; e.hidden = false; e.classList.remove('now'); if (calm) return; void e.offsetWidth; e.classList.add('now'); }

  /* The solution: the level plays itself once, with a plan from solutions.js that wins it. Every step of the plan is counted in steps of the physics, so it comes out the same every time.
     After two failed attempts the player may ask for it. On YouTube that is the reward for an ad, elsewhere it is free. It never brings stars. */
  let show = null;
  function* script(plan) {
    const wait = function* (n) { for (let i = 0; i < n; i++) yield; };
    for (let k = 0; k < plan.length; k++) { const [q, a, v] = plan[k], next = plan[k + 1] || [], n = Math.round(a / DT);
      if (q === 's') { show.aim = null; if (sim.shoot(v * Math.cos(a), -v * Math.sin(a))) { face = 'ziel'; faceT = T + .5; hud(); } for (let i = 0; i < 900 && sim.last.fly; i++) yield; }
      else if (q === 'w') for (let i = 0; i < n; i++) { const left = (n - i) * DT; if (next[0] === 's') show.aim = left < 1.300 ? { a: next[1], v: next[2], q: 1 - left / 1.300 } : null; else if (next[0] === 'p' && left < .6) show.press = 'pull'; else if (next[0] === 'x' && left < .5) show.press = 'snip'; yield; }
      else if (q === 'p') { if (sim.pull(true)) { show.press = 'pull'; show.down = true; $('pull').classList.add('held'); yield* wait(n); sim.pull(false); } show.press = ''; show.down = false; $('pull').classList.remove('held'); }
      else { show.press = 'snip'; show.down = true; show.clear = 30; sim.snip(); hud(); }
    }
  }
  const watch = async b => { const n = id; b.disabled = true; const r = await Platform.reward('show-solution'); if (id !== n || $('veil').hidden) return; if (r) { tries++; start(n, true); return; } const p = $('sheet').querySelector('p'); if (p) p.textContent = t_(r === null ? 'showNone' : 'showNo'); b.disabled = false; };

  // ---- the lessons of the first levels (coach.js): words, circles to aim at, and a finger that shows how
  let C = null, miss = '', wrongT = 0, pulledT = 0, cool = 0, idle = 0, demoT = 0, grounds = 0; const DEMO = { press: .45, drag: 1.5, hold: 2.1, end: 4.1 };
  function lesson(dt) {
    const L = sim.level; if (show) { finger(); return; } if (!L.coach) return; const flying = sim.needles.some(n => n.fly); if (sim.pulling) pulledT += dt; idle = aim || flying ? 0 : idle + dt; cool = flying ? 0 : Math.max(0, cool - dt);
    if (flying) { if (C) C = { marks: C.marks }; } else { C = Coach.look(sim, miss, pulledT); if (C && C.wrong) { miss = C.wrong; if ((wrongT += dt) > .35) { wrongT = 0; sim.undo(); } hint('c', t_(miss)); C.say = miss; } else wrongT = 0; if (cool > 0 && !sim.active()) C = null; }
    if (!flying) { if (!C || !C.say || sim.over || cool > 0 && !sim.active()) { if (hintKey[0] === 'c') { $('hint').hidden = true; hintKey = ''; } } else { const on = aim && vec(aim).d > 16, lit = on && lesson.lit; hint('c', t_(lit ? 'cLet' : on && C.first ? 'cAim' : C.say), !!aim); } }
    demoT = C && C.demo && !aim && idle > C.wait && sim.canShoot() && cool <= 0 ? demoT + dt : 0; finger();
  }
  // the shot that the finger shows at this moment, in the shape that vec() gives
  function demo() { const s = show && show.aim; if (!s && (!demoT || !C || !C.demo)) return null; const [a, v] = s ? [s.a, s.v] : C.demo, t = s ? DEMO.press * .9 + s.q * 1.200 : demoT % DEMO.end, q = Math.max(0, Math.min(1, (t - DEMO.press) / ((s ? 1.200 : DEMO.drag) - DEMO.press))), e = q * q * (3 - 2 * q), K = (v - 5) / (Sim.VMAX - 5), k = K * e, w = 5 + (Sim.VMAX - 5) * k; return { t, d: t < DEMO.press || t > DEMO.hold ? 0 : 99, k, a: -a, vx: Math.cos(a) * w, vy: -Math.sin(a) * w, r: k * Math.min(170, Math.min(W, H) * .36), full: [Math.cos(a) * v, -Math.sin(a) * v] }; }
  const demoAt = () => { const r = $('field').getBoundingClientRect(); return [Math.min(W - 60, OX + 6.6 * S), r.top + r.height * .36]; };
  function finger() {
    const e = $('finger'), d = demo(), key = show ? show.press : C && C.press, b = !sim.over && key && !aim && (show || !(key === 'pull' && sim.pulling)); let x, y, a = 0, down = false;
    if (d && d.t < DEMO.hold + .35) { const [x0, y0] = demoAt(); x = x0 - Math.cos(d.a) * d.r; y = y0 - Math.sin(d.a) * d.r; a = d.t < DEMO.press ? d.t / DEMO.press : d.t > DEMO.hold ? 1 - (d.t - DEMO.hold) / .35 : 1; down = d.t > DEMO.press * .8 && d.t < DEMO.hold; }
    else if (b) { const r = $(key).getBoundingClientRect(), q = still ? .5 : T % 1.6 / 1.6; x = r.left + r.width * (key === 'pull' ? .84 : .17); y = r.top + r.height * (key === 'pull' ? .42 : .55); a = 1; down = show ? !!show.down : key === 'pull' ? q > .25 : q > .4 && q < .6; if (!down) y += 7; }
    e.hidden = !a; if (a) { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = a.toFixed(2); e.classList.toggle('down', down); }
  }

  const bossParts = () => ({ eber: () => { Art.bBody(Z); Art.bLeg(0, Z); Art.bLeg(1, Z); for (const e of ['ok', 'ko']) Art.bHead(e, Z); }, wanderer: () => { Art.gBody(0, Z); for (const e of ['wach', 'ko']) Art.gHead(0, e, Z); }, drache: () => { for (const u of [0, 1]) for (const e of ['ok', 'ko']) Art.dragon(u, e, Z); }, korb: () => { Art.basket(Z); for (const i of [0, 1]) for (const e of ['wach', 'ko']) Art.gHead(i, e, Z); for (let i = 0; i < 7; i++) Art.balloon(i, .5, Z); }, koenigin: () => { for (const u of [0, 1]) for (const e of ['ok', 'fest', 'ko']) Art.queen(u, e, Z); } })[sim.level.boss.k]();

  function finish() {
    if (shown) return; shown = true; const L = sim.level, win = sim.over === 'win', sheet = $('sheet'); $('hint').hidden = true;
    if (show) { Sound.play(win ? 'win' : 'tap'); sheet.innerHTML = `<h2>${t_('showTitle')}</h2><p>${t_('showText')}</p><button class="main" data-go="${id}">${t_('mine')}</button><button data-go="home">${t_('overview')}</button>`; $('veil').hidden = false; sheet.focus({ preventScroll: true }); return; }
    if (win) {
      const all = L.sec ? sim.t <= L.sec : L.unicorn ? sim.horn.ran === 0 : L.giants ? sim.order.every((v, i) => !i || v !== sim.order[i - 1]) : sim.best >= L.flies.length, got = [true, sim.used <= L.par, all], old = save.stars[id] || []; save.stars[id] = got.map((v, i) => v || !!old[i]); if (save.fail) delete save.fail[id]; Platform.save(save); Platform.score(LEVELS.reduce((s, l, i) => s + maxStars(i), 0)); Sound.play('win');
      const bn = L.boss && t_('boss')[L.boss.k];
      const text = L.sec ? [bn ? bn[1] : t_('tAll'), t_('tPar', L.par), t_('tSec', L.sec)] : L.unicorn ? [t_('tUni'), t_('tPar', L.par), t_('tUniStar')] : L.giants ? [t_('tGiants'), t_('tPar', L.par), t_('tGiantsStar')] : [t_('tAll'), L.par === 1 ? t_('tOne') : t_('tPar', L.par), t_('tStreak')], last = id === LEVELS.length - 1, end = CHAPTERS.findIndex(c => c.to === id + 1);
      sheet.innerHTML = `<h2 class="up">${bn ? bn[0] : L.unicorn ? t_('wUni') : L.giants ? t_('wGiants') : sim.best >= L.flies.length ? t_('wStreak', L.flies.length) : t_('wDone')}</h2><div class="stars">${got.map(STAR).join('')}</div><ul class="tasks">${text.map((s, i) => `<li class="${got[i] ? '' : 'no'}">${STAR(got[i])}${s}</li>`).join('')}</ul>${end < 0 ? '' : `<p>${last ? t_('allDone', LEVELS.length, CHAPTERS.reduce((s, c) => s + stars(c), 0), LEVELS.length * 3) : t_('chapterDone', end + 1, Text.part(end + 1))}</p>`}<button class="main" data-go="${last ? 'home' : id + 1}">${t_(last ? 'home' : 'nextLevel')}</button>${last ? `<button data-go="${id}">${t_('replay')}</button>` : `<div class="two"><button data-go="${id}">${t_('replay')}</button><button data-go="home">${t_('overview')}</button></div>`}`;
    } else { const fresh = failed(); Sound.play('lose'); sheet.innerHTML = `<h2>${t_('lost')}</h2><p>${t_(L.boss ? 'lBoss' : L.unicorn ? 'lUni' : L.giants ? 'lGiants' : 'lFlies')}${fresh ? `<br>${t_('tipNext')}` : ''}</p><button class="main" data-go="${id}">${t_('again')}</button>${fails() > 1 ? `<button data-show>${t_(Platform.real ? 'showAd' : 'show')}</button>` : ''}<button data-go="home">${t_('overview')}</button>`; }
    $('veil').hidden = false; sheet.focus({ preventScroll: true });
  }

  // ---- what the physics reports
  const SCRAP = ['#e9c65a', '#d9605c', '#6d93cf', '#74ad7c', '#fffdf6'];
  function scraps(x, y, n, c) { for (let i = 0; i < n; i++) bits.push({ k: 'scrap', x, y, vx: rnd(-3.4, 3.4), vy: rnd(-5.500, -1), a: rnd(0, 6), va: rnd(-9, 9), w: rnd(.05, .13), c: c && i % 2 ? c : SCRAP[i % 5], t: rnd(.8, 1.500) }); }
  const puffs = (x, y, n, s = 1) => { for (let i = 0; i < n; i++) bits.push({ k: 'puff', n: i % 3, x: x + rnd(-.3, .3) * s, y: y + rnd(-.25, .15) * s, vx: rnd(-1.200, 1.200) * s, vy: rnd(-1.100, -.2), a: rnd(0, 6), s: rnd(.35, .75) * s, t: .55, T: .55 }); };
  const say = (s, x, y, big, c = '#c0392f') => words.push({ s, x, y, t: 0, big, c });
  function event(e) {
    const L = sim.level;
    if (e.t === 'shoot') { Sound.play('bow'); hud(); }
    if (e.t === 'stick') { Sound.play('stick'); hud(); miss = ''; pulledT = 0; if (e.two) tip('two', t_('two')); else if (e.k === 'boden' && !L.coach && grounds < 3) { grounds++; hint('ground', t_('ground')); } else tip('stick'); }
    if (e.t === 'ring') { Sound.play('ring'); say(t_('sRing'), e.x, e.y - .8, 0, '#b07a14'); }
    if (e.t === 'klonk' || e.t === 'miss') miss = 'cMiss'; if (e.t === 'loose') bits.push({ k: 'strand', p: e.path, t: .8, T: .8, vy: 0, y: 0 });
    if (e.t === 'klonk') { Sound.play('klonk'); hud(); } if (e.t === 'hat') say(t_('sKlonk'), e.x, e.y - .6, 0, '#3d66ad'); if (e.t === 'miss') hud();
    if (e.t === 'pull') { Sound.play('taut'); shake = Math.max(shake, .05); }
    if (e.t === 'snip') { Sound.play('snip'); cool = 3; miss = ''; bits.push({ k: 'strand', p: e.path, t: .8, T: .8, vy: 0, y: 0 }); say(t_('sSnip'), sim.hand.x + .6, sim.hand.y - 1.500, 0, '#3d66ad'); hud(); }
    if (e.t === 'thud' && e.n > 2.200) { if (T - (event.last || 0) > .07) { event.last = T; Sound.play('thud'); } shake = Math.max(shake, Math.min(.16, e.n * .012)); if (e.n > 3.500) puffs(e.x, e.y, 2, .7); }
    if (e.t === 'bonk' && faceT < T) { face = 'oh'; faceT = T + .9; Sound.play('boing'); }
    if (e.t === 'ko') {
      if (e.by === 'faden') { Sound.play('twang'); if (e.n === 1) say(t_('sTangle'), e.x, e.y - .7, 0, '#b07a14'); }
      const f = sim.flies[e.i]; Sound.play('squash'); freeze = .045; shake = Math.max(shake, .09); puffs(e.x, e.y, 4); scraps(e.x, e.y, 9, f.air ? '#e9c65a' : `hsl(${Art.FLY[e.i % 7].map((v, i) => i ? v + '%' : v).join(' ')})`); bits.push({ k: 'platt', n: f.air ? 2 : e.i, x: e.x, y: e.y, vx: Math.max(-2, Math.min(2, e.vx * .3)), vy: -3.200, a: rnd(-.4, .4), t: 2.600, ph: rnd(0, 6) }); if (e.hat) bits.push({ k: 'hut', x: e.x, y: e.y - .3, vx: rnd(-2, 2), vy: -4.800, a: 0, va: rnd(-7, 7), t: 1.600 });
      if (e.n > 1) { Sound.gap(e.n - 1); words = words.filter(w => !w.big); say(t_('sStreak', e.n), null, null, 1); } if (sim.over === 'win') slow = .8;
    }
    if (e.t === 'riese') { Sound.play('aua'); shake = .16; freeze = .06; puffs(e.x, e.y - .9, 5, 1.300); scraps(e.x, e.y - 1, 8); const o = 1 - e.i; talk = []; if (e.rage < L.rage) { talk.push({ i: e.i, s: t_('ouch')[(e.rage - 1) % 2], a: T + .55, b: T + 1.600 }, { i: o, s: t_('huh')[(e.rage - 1) % 2], a: T + 1.650, b: T + 2.900 }); bang = { from: e.i, t: T + 2.100, hit: false }; say(t_('sOf', e.rage, L.rage), e.x, e.y - 1.700, 0); } }
    if (e.t === 'brawl') { talk = []; Sound.play('cheer'); say(t_('sBrawl'), null, null, 1); } if (e.t === 'snore') Sound.play('snore');
    if (e.t === 'pop') { Sound.play('pop'); scraps(e.x, e.y, 12, `hsl(${Art.BALL[(e.c || 0) % 7].map((v, i) => i ? v + '%' : v).join(' ')})`); if (e.n > 1) { words = words.filter(w => !w.big); say(t_('sStreak', e.n), null, null, 1); } }
    if (e.t === 'klirr') Sound.play('klirr'); if (e.t === 'splitter') { Sound.play('splitter'); scraps(e.x, Math.min(-.1, e.y + .4), 9, '#cfe9f6'); } if (e.t === 'boing') { Sound.play('boing'); puffs(e.x, e.y, 1, .6); }
    if (e.t === 'schnaub') Sound.play({ eber: 'grunz', wanderer: 'aua', drache: 'roar', koenigin: 'surr' }[L.boss.k] || 'grunz');
    if (e.t === 'verheddert') { Sound.play('twang'); say(t_('sTangle'), e.x, e.y - 1.700, 0, '#b07a14'); }
    if (e.t === 'blow') { Sound.play('thud'); Sound.play({ eber: 'grunz', wanderer: 'aua', drache: 'roar', koenigin: 'surr' }[L.boss.k]); shake = .16; freeze = .07; puffs(e.x, e.y, 5, 1.3); scraps(e.x, e.y, 10); say(t_('sOf', e.n, L.boss.hits), e.x, e.y - 1.5, 0); }
    if (e.t === 'besiegt') { Sound.play('fall'); shake = .16; puffs(e.x, Math.min(-.5, e.y), 7, 1.6); slow = .5; }
    if (e.t === 'scharrt') { Sound.play('scrape'); say(t_('sPaws'), e.x - .6, -3.4, 0); } if (e.t === 'rennt') Sound.play('neigh');
    if (e.t === 'horn') { Sound.play('stick'); Sound.play('thud'); shake = .16; freeze = .07; puffs(e.x, e.y, 5, 1.2); scraps(e.x, e.y, 8, '#c99a5b'); say(t_('sOf', e.n, L.unicorn.hits), e.x, e.y - 1.6, 0); hud(); }
    if (e.t === 'plopp') { Sound.play('plopp'); puffs(e.x, e.y, 3, .9); scraps(e.x, e.y, 10, '#c99a5b'); } if (e.t === 'umgerannt') { Sound.play('boing'); face = 'oh'; faceT = T + 1.2; shake = .14; scraps(sim.hero.x, -1, 6); hint('hopp', t_('hopp')); hud(); } if (e.t === 'zahm') { Sound.play('tame'); slow = .5; }
    if (e.t === 'knockout') { Sound.play('fall'); slow = .5; }
  }

  // ---- input: pull back anywhere, let go
  const vec = a => { const dx = a.x0 - a.x, dy = a.y0 - a.y, d = Math.hypot(dx, dy), k = Math.min(1, d / Math.min(170, Math.min(W, H) * .36)), v = 5 + (Sim.VMAX - 5) * k; return { d, k, a: Math.atan2(dy, dx), vx: dx / (d || 1) * v, vy: dy / (d || 1) * v }; };
  cv.addEventListener('pointerdown', e => { Sound.wake(); if (!sim || sim.over || aim || show) return; if (!sim.canShoot()) { if (sim.left < 1) { Sound.play('no'); hint('leer', t_(sim.active() ? 'emptyPull' : 'empty')); } return; } aim = { p: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* fine without */ } });
  cv.addEventListener('pointermove', e => { if (aim && e.pointerId === aim.p) { aim.x = e.clientX; aim.y = e.clientY; } });
  const loose = (e, fire) => { if (!aim || e.pointerId !== aim.p) return; aim.x = e.clientX || aim.x; aim.y = e.clientY || aim.y; const v = vec(aim); aim = null; if (fire && v.d > 16 && sim && sim.shoot(v.vx, v.vy)) { face = 'ziel'; faceT = T + .5; didPull = false; $('pull').classList.remove('call'); } };
  cv.addEventListener('pointerup', e => loose(e, true)); cv.addEventListener('pointercancel', e => loose(e, false)); cv.addEventListener('contextmenu', e => e.preventDefault());
  function pull(on) { if (show) return; if (!sim || sim.over) on = false; if (on && (!sim.active() || C && C.lock)) return; if (sim) { if (on) { sim.pull(true); didPull = true; } else if (sim.pulling) { sim.pull(false); tip('pulled'); } } $('pull').classList.toggle('held', !!on); }
  $('pull').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); try { $('pull').setPointerCapture(e.pointerId); } catch (_) { /* fine without */ } pull(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pull').addEventListener(t, () => pull(false)); $('pull').addEventListener('contextmenu', e => e.preventDefault());
  const snip = () => { if (sim && !show && !sim.over && sim.snip()) { pull(false); hud(); } }; $('snip').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); snip(); });
  const again = () => { if (sim) { leave(); tries++; start(id); } }; $('again').onclick = () => { Sound.wake(); Sound.play('tap'); again(); }; $('home').onclick = () => { Sound.play('tap'); leave(); later(title); };
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('#sheet')) return; if (!sim || !$('veil').hidden) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { Sound.wake(); pull(true); } } if (e.code === 'KeyX' || e.code === 'KeyS') snip(); if (e.code === 'KeyR') again(); }); addEventListener('keyup', e => { if (e.code === 'Space') pull(false); }); addEventListener('blur', () => { pull(false); aim = null; });
  const leaf = d => () => { Sound.wake(); Sound.play('tap'); chapter = Math.max(0, Math.min(CHAPTERS.length - 1, chapter + d)); title(); }; $('prev').onclick = leaf(-1); $('next').onclick = leaf(1);
  $('levels').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.wake(); Sound.play('tap'); start(+b.dataset.i); } }; $('play').onclick = e => { Sound.wake(); Sound.play('go'); start(+e.currentTarget.dataset.i); };
  $('sheet').onclick = async e => { const w = e.target.closest('[data-show]'); if (w) { Sound.play('tap'); watch(w); return; } const b = e.target.closest('[data-go]'); if (!b || going) return; going = true; Sound.play('tap'); const n = b.dataset.go === 'home' ? -1 : +b.dataset.go; if (n === id) tries++; else { trail = null; await Platform.breakAd(); } going = false; if (n < 0) later(title); else start(n); }; let going = false;
  $('lang').onclick = () => { Sound.wake(); Sound.play('tap'); save.lang = Text.lang === 'de' ? 'en' : 'de'; Platform.save(save); Text.set(save.lang); try { if (Text.asked()) history.replaceState(null, '', location.pathname); } catch (_) { /* the address may stay as it is */ } title(); };
  const sndIcon = () => { $('snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>${Sound.on ? '<path d="M15.500 9q2.500 3 0 6M18.500 6.500q4.500 5.500 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`; }; $('snd').onclick = () => { Sound.wake(); Sound.toggle(); sndIcon(); }; sndIcon();

  // ---- drawing
  const put = (s, x, y, a = 0, k = 1, only) => Art.put(g, s, X(x), Y(y), a, S / U * (k.x || k), S / U * (k.y || k), only);
  // red thread through a list of points in metres; slack hangs, a taut one hums
  function thread(p, slack, hum) {
    let far = 1, D = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); if (d > D) { D = d; far = i; } }
    const line = () => { g.beginPath(); g.moveTo(X(p[0].x), Y(p[0].y)); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], sag = i === far ? Math.min(2.600, Math.sqrt(Math.max(0, slack) * D * .4)) : 0, h = hum ? Math.sin(T * 95) * .035 : 0; g.quadraticCurveTo(X((a.x + b.x) / 2 + h), Y((a.y + b.y) / 2 + sag * 1.600 + h), X(b.x), Y(b.y)); } };
    g.lineCap = g.lineJoin = 'round'; const w = Math.max(2.400, S * .075); g.strokeStyle = 'rgba(255,253,246,.9)'; g.lineWidth = w + 2.600; line(); g.stroke(); g.strokeStyle = '#c0392f'; g.lineWidth = w; line(); g.stroke(); g.strokeStyle = 'rgba(255,190,176,.75)'; g.lineWidth = w * .34; g.setLineDash([w * 1.300, w * 1.500]); line(); g.stroke(); g.setLineDash([]);
  }
  const pose = n => { if (!n.stuck) return { x: n.x, y: n.y, a: n.a }; const p = n.b.getWorldPoint(n.l); return { x: p.x, y: p.y, a: n.b.getAngle() + n.la }; }, eye = n => { const p = pose(n), k = n.stuck ? 1.050 : 1.200; return { x: p.x - Math.cos(p.a) * k, y: p.y - Math.sin(p.a) * k }; };
  function hero(x, y, k, ang, draw, ex, breathe) {
    const z = Math.max(Z, Math.round(k * S * dpr / U * 4) / 4), q = S / U * k, d = Math.cos(ang) < -.05 ? -1 : 1, a = d > 0 ? ang : Math.PI - ang, px = X(x), py = Y(y), up = Math.sin(breathe) * .8, sh = [2, -45 + up];
    const at = (s, lx, ly, r = 0, only) => Art.put(g, s, px + lx * q * d, py + ly * q, r * d, q * d, q, only), nock = 31 - draw * 27, c = Math.cos(a), s = Math.sin(a), L = (u, v) => [px + (sh[0] + u * c - v * s) * q * d, py + (sh[1] + u * s + v * c) * q];
    const B = Art.body(z), A = Art.arm(z), F = Art.head(ex, z), Q = Art.hand(z), tilt = Math.max(-.32, Math.min(.2, a * .28)), hx = 1 - draw * 2, hy = -66 + up;
    for (const only of ['rim', '']) { at(B, 0, 0, 0, only); at(F, hx, hy, tilt, only); at(A, ...sh, a, only); }
    const str = () => { g.beginPath(); g.moveTo(...L(31, -34)); g.lineTo(...L(nock, 0)); g.lineTo(...L(31, 34)); g.strokeStyle = '#fffaf0'; g.lineWidth = 3.200 * q; g.stroke(); g.strokeStyle = '#6d5748'; g.lineWidth = 1.500 * q; g.stroke(); }; str();
    if (draw > 0) { const [nx, ny] = L(nock + 52, 0); Art.put(g, Art.needle(z), nx, ny, d > 0 ? a : Math.PI - a, q, q); } const [qx, qy] = L(nock - 1, 1); for (const only of ['rim', '']) Art.put(g, Q, qx, qy, 0, q, q, only); return L(42, 0);
  }
  function bubble(s, x, y) { g.font = `${Math.max(15, S * .44)}px "Patrick Hand",sans-serif`; const w = g.measureText(s).width + 22, h = Math.max(28, S * .78), bx = Math.max(6, Math.min(W - w - 6, X(x) - w / 2)), by = Y(y) - h; g.fillStyle = '#fffdf6'; g.strokeStyle = '#453026'; g.lineWidth = 2; g.beginPath(); g.roundRect(bx, by, w, h, 12); g.fill(); g.stroke(); g.beginPath(); g.moveTo(X(x) - 6, by + h - 1); g.lineTo(X(x) + 2, by + h + 11); g.lineTo(X(x) + 9, by + h - 1); g.fill(); g.stroke(); g.fillRect(X(x) - 5, by + h - 3, 13, 3); g.fillStyle = '#453026'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, bx + w / 2, by + h / 2 + 1); }
  function letters(s, x, y, size, c, a = 1) { g.save(); g.globalAlpha = a; g.font = `${size}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const w = g.measureText(s).width / 2 + 8; x = Math.max(w, Math.min(W - w, x)); g.strokeStyle = '#fffdf6'; g.lineWidth = size * .24; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); g.restore(); }

  function giants() {
    if (bang && T > bang.t && !bang.hit) { bang.hit = true; const o = sim.giants[1 - bang.from]; Sound.play('boing'); shake = Math.max(shake, .1); scraps(o.x, -o.head, 6); }
    for (const q of sim.giants) {
      const done = sim.over === 'win' && !(sim.brawl > 0), hit = q.hit > 0 || bang && bang.from !== q.i && T > bang.t && T < bang.t + .8, ex = done || hit ? 'ko' : q.sleep ? 'schlaf' : 'wach', br = Math.sin(T * 1.700 + q.i * 2) * .012, z = Z, hx = hit ? Math.sin(T * 40) * .05 : 0, lean = done ? (q.i ? .3 : -.3) : q.sleep ? Math.sin(T * .85 + q.i) * .05 + (q.i ? -.07 : .07) : 0, d = q.i ? 1 : 1;
      for (const only of ['rim', '']) { put(Art.gBody(q.i, z), q.x, 0, 0, { x: d, y: 1 + br }, only); put(Art.gHead(q.i, ex, z), q.x + hx, -q.head + (done ? .3 : 0) - br * 3, lean, 1, only); }
      if (q.sleep && !sim.over) for (let i = 0; i < 3; i++) { const t = (T * .4 + i / 3 + q.i * .4) % 1; letters('z', X(q.x + .7 + t * .9), Y(-q.head - .7 - t * 1.500), S * (.35 + t * .4), '#3d66ad', Math.sin(t * Math.PI)); }
      if (done) for (let i = 0; i < 3; i++) { const a = T * 3 + i * TAU / 3; put(Art.star(Z), q.x + Math.cos(a) * .95, -q.head - .95 + Math.sin(a) * .26, a, .9); }
    }
    if (bang && T > bang.t - .16 && T < bang.t + .3) { const a = sim.giants[bang.from], b = sim.giants[1 - bang.from], k = Math.min(1, (T - bang.t + .16) / .16), d = b.x > a.x ? 1 : -1; put(Art.fist(Z), a.x + (b.x - a.x - d * 1.050) * k, -a.head + .5 - .3 * k, 0, { x: d * 1.100, y: 1.100 }); }
    if (sim.brawl > 0) { const cx = (sim.giants[0].x + sim.giants[1].x) / 2; for (let i = 0; i < 18; i++) { const a = i * 2.4 + Math.sin(T * 5 + i) * .25, r = Math.sqrt((i + .5) / 18), px = cx + Math.cos(a) * r * 2.700, py = -2.500 + Math.sin(a) * r * 1.900; put(Art.puff(i % 3, Z), px, py, a + Math.floor(T * 8 + i) * .5, 1.250 + Math.sin(T * 11 + i * 2) * .22); } for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.floor(T * 7) * .9, k = 1 + Math.sin(T * 13 + i * 2) * .12; put(i % 2 ? Art.star(Z) : Art.fist(Z), cx + Math.cos(a) * 3 * k, -2.600 + Math.sin(a) * 2.300 * k, i % 2 ? a : 0, i % 2 ? 1.300 : { x: Math.cos(a) < 0 ? -1 : 1, y: 1 }); } shake = Math.max(shake, .05); }
  }

  const line = (x0, y0, x1, y1) => { g.strokeStyle = '#6d5748'; g.lineWidth = Math.max(1.200, S * .035); g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
  // wind and the pull of a magnet, made visible
  function scenery() {
    for (const w of sim.level.wind || []) { const ax = w.ax || 0, ay = w.ay || 0, L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L, bw = w.x1 - w.x0, bh = w.y1 - w.y0; g.strokeStyle = 'rgba(255,253,246,.85)'; g.lineCap = 'round'; g.lineWidth = Math.max(2, S * .06); for (let i = 0; i < Math.min(26, bw * bh * .8 + 6); i++) { const q = (T * (.35 + (i % 5) * .06) + i * .381) % 1, r = (i * .618) % 1, x = ux ? (ux > 0 ? w.x0 + q * bw : w.x1 - q * bw) : w.x0 + r * bw, y = uy ? (uy > 0 ? w.y0 + q * bh : w.y1 - q * bh) : w.y0 + r * bh; g.globalAlpha = Math.sin(q * Math.PI); g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x + ux * .35 - uy * .1), Y(y + uy * .35 + ux * .1), X(x + ux * .8), Y(y + uy * .8)); const wd = g.lineWidth; g.strokeStyle = 'rgba(74,112,160,.55)'; g.lineWidth = wd + 2.600; g.stroke(); g.strokeStyle = '#fffdf6'; g.lineWidth = wd; g.stroke(); } g.globalAlpha = 1; }
    for (const o of sim.things) if (o.k === 'magnet') for (let i = 0; i < 3; i++) { const q = 1 - (T * .3 + i / 3) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .55; g.strokeStyle = '#c0392f'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.arc(X(o.x), Y(o.y), (.6 + q * (o.R - .6)) * S, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  }
  function boss() {
    const u = sim.boss, down = u.st === 'stuerzt' || sim.over === 'win', ko = down || u.st === 'taumelt', two = f => { for (const only of ['rim', '']) f(only); }, stars = (x, y, r) => { for (let i = 0; i < 3; i++) { const a = T * 3.500 + i * TAU / 3; put(Art.star(Z), x + Math.cos(a) * r, y + Math.sin(a) * r * .28, a, .9); } };
    if (u.k === 'eber') {
      const d = u.dir < 0 ? 1 : -1, run = u.st === 'los' && !(u.rest > 0), q = 1.050, bob = run ? Math.abs(Math.sin(T * 15)) * .08 : 0, y = down ? .12 : -bob, px = lx => u.x + lx / U * q * d; const leg = (lx, far, ph) => { const a = run ? Math.sin(T * 18 + ph) * .7 : down ? (lx < 0 ? 1.200 : -1.200) : 0; two(o => put(Art.bLeg(far, Z), px(lx), y - 19 / U * q, a * d, { x: q * d, y: q }, o)); };
      leg(-22, 1, 0); leg(28, 1, 2.400); two(o => put(Art.bBody(Z), px(0), y, (run ? Math.sin(T * 15) * .04 : 0) * d, { x: q * d, y: q }, o)); leg(-30, 0, 1.200); leg(22, 0, 3.600); two(o => put(Art.bHead(ko ? 'ko' : 'ok', Z), px(-34), y - 36 / U * q, (ko ? Math.sin(T * 9) * .12 : run ? .14 : Math.sin(T * 3) * .06) * d, { x: q * d, y: q }, o)); if (ko) stars(px(-44), -2.100, .6); if (run && Math.random() < .25) puffs(u.x + d, -.15, 1, .6);
    }
    if (u.k === 'wanderer') {
      const walk = u.st === 'los' && !(u.rest > 0), w = walk ? Math.sin(T * 6) : 0, hx = ko ? Math.sin(T * 40) * .04 * (down ? 0 : 1) : 0, lean = down ? .3 : w * .05, y = -Math.abs(w) * .1; two(o => { put(Art.gBody(0, Z), u.x, y, w * .045, 1, o); put(Art.gHead(0, ko ? 'ko' : 'wach', Z), u.x + hx + w * .05, y - 3.450 + (down ? .3 : 0), lean, 1, o); }); if (ko) stars(u.x, -4.500, .9);
    }
    if (u.k === 'drache') { const d = u.dir < 0 ? 1 : -1, up = Math.sin(T * 9) > 0 ? 1 : 0, sp = down ? Math.min(1.200, u.t * 1.500) : 0; two(o => put(Art.dragon(ko ? 1 : up, ko ? 'ko' : 'ok', Z), u.x, u.y, (Math.sin(T * 2.200) * .08 - sp * .5) * d, { x: d, y: 1 }, o)); if (ko) stars(u.x - 1.300 * d, u.y - 1.200, .6); }
    if (u.k === 'koenigin') { const up = Math.floor(T * 18) % 2, fest = u.st === 'fest'; two(o => put(Art.queen(ko ? 0 : up, ko ? 'ko' : fest ? 'fest' : 'ok', Z), u.x + (fest ? Math.sin(T * 34) * .04 : 0), u.y, Math.sin(T * 2) * .06, 1.050, o)); if (ko) stars(u.x, u.y - 1.700, .9); if (fest) { g.strokeStyle = '#c0392f'; g.lineWidth = Math.max(2.400, S * .07); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(X(u.x), Y(u.y - .4 + i * .32), S * 1, S * .2, .25 * (i % 2 ? 1 : -1), 0, TAU); g.stroke(); } } }
    if (u.k === 'korb') {
      const tilt = Math.sin(T * 1.300) * .05 + (down ? .2 : 0); for (const q of u.bal) if (!q.gone) line(u.x + (q.bx < 0 ? -.9 : q.bx > 0 ? .9 : 0), u.y - .4, u.x + q.bx, u.y + q.by + .5); for (const i of [0, 1]) two(o => put(Art.gHead(i, down ? 'ko' : 'wach', Z), u.x + (i ? .62 : -.62), u.y - 1.020, tilt + Math.sin(T * 5 + i) * .05, .7, o)); two(o => put(Art.basket(Z), u.x, u.y, tilt, 1, o)); for (const q of u.bal) if (!q.gone) put(Art.balloon(q.i, .5, Z), u.x + q.bx + Math.sin(T * 1.500 + q.i) * .05, u.y + q.by, Math.sin(T * 1.200 + q.i) * .06); if (down) stars(u.x, u.y - 1.900, 1);
    }
  }
  function unicorn() {
    const u = sim.horn, run = u.st === 'rennt' || u.st === 'weiter' || u.st === 'kommt', walk = u.st === 'zurueck', q = .9, tame = u.st === 'zahm', bob = run ? Math.abs(Math.sin(T * 14)) * .14 : Math.sin(T * 2) * .015, ex = tame ? 'zahm' : u.st === 'steckt' ? 'ko' : run || u.st === 'scharrt' ? 'wut' : 'ok';
    unicorn.h = (unicorn.h || 0) + ((run || u.load ? -.82 : u.st === 'scharrt' ? -.35 : tame ? .06 : Math.sin(T * 1.300) * .04) - (unicorn.h || 0)) * .25; const y = -bob, d = walk ? -1 : 1, px = (lx) => u.x + lx / U * q * d, leg = (lx, far, ph) => { const a = run ? Math.sin(T * 17 + ph) * .75 : walk ? Math.sin(T * 9 + ph) * .4 : u.st === 'scharrt' && !far && lx < 0 ? Math.sin(T * 13) * .5 - .3 : 0; for (const only of ['rim', '']) put(Art.uLeg(far, Z), px(lx), y - 34 / U * q, a * d, { x: q * d, y: q }, only); };
    leg(-14, 1, 0); leg(32, 1, 2.400); for (const only of ['rim', '']) put(Art.uBody(Z), px(0), y, (run ? Math.sin(T * 14) * .05 : 0) * d, { x: q * d, y: q }, only); leg(-22, 0, 1.200); leg(25, 0, 3.600);
    const hx = px(-20), hy = y - 56 / U * q, a = (unicorn.h + (u.st === 'steckt' ? Math.sin(T * 22) * .1 : 0)) * d; for (const only of ['rim', '']) put(Art.uHead(ex, Z), hx, hy, a, { x: q * d, y: q }, only);
    if (u.load) { const c = Math.cos(a), s = Math.sin(a), lx = -42 / U * q, ly = -80 / U * q; put(Art.thing({ k: 'kiste', ...u.load }, Z), hx + lx * c - ly * s - .12, hy + lx * s + ly * c, a + .5); }
    if (u.st === 'steckt') for (let i = 0; i < 3; i++) { const b = T * 3.500 + i * TAU / 3; put(Art.star(Z), u.x - .6 + Math.cos(b) * .7, -2.900 + Math.sin(b) * .2, b, .8); }
    if (tame) for (let i = 0; i < 4; i++) { const t = (T * .5 + i / 4) % 1; g.globalAlpha = Math.sin(t * Math.PI); put(Art.heart(Z), u.x - 1 + i * .5 + Math.sin(T * 2 + i) * .15, -2.600 - t * 2, Math.sin(T * 3 + i) * .2, .6 + t * .5); g.globalAlpha = 1; }
    if (run && Math.random() < .35) puffs(u.x + 1.200, -.2, 1, .7);
  }

  function world() {
    const L = sim.level, q = Scene.back(L.place, W, H, G, S, dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(q, 0, 0, W, H); if (shake > .002 && !still) g.translate(Math.sin(T * 91) * shake * S, Math.cos(T * 77) * shake * S * .7);
    if (L.arm) put(Art.mast(-L.arm[2], L.arm[0] - L.arm[1], Z), L.arm[0], 0); if (L.giants) { put(Art.oak(11.500, Z), 10.050, 0, 0, 1); for (const x of [5.650, 6.900, 6.700, 8.900]) for (const [c, w] of [['#2b2440', .12], ['#a98f6c', .07]]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(X(x), -20); g.lineTo(X(x), Y(x === 5.650 || x === 6.900 ? -6.500 : -9.200)); g.stroke(); } } if (L.things.some(o => o.k === 'sims')) put(Art.mast(5.300, .2, Z), 9.850, 0);
    const rope = (x, y) => { for (const [c, w] of [['#453026', .12], ['#c9ab7a', .07]]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(X(x), -20); g.lineTo(X(x), Y(y)); g.stroke(); } }; for (const o of sim.things) if (o.seil) for (const k of [-1, 1]) rope(o.x + k * (o.w / 2 - .25), o.y); if (L.hook) for (const r of sim.rings) rope(r.x, r.y - .7);
    if (L.karussell) { const [kx, ky] = L.karussell; put(Art.pole(-ky, Z), kx, 0); g.strokeStyle = 'rgba(69,48,38,.6)'; g.lineWidth = Math.max(1.200, S * .035); for (const f of sim.flies) if (!f.ko) { g.beginPath(); g.moveTo(X(kx), Y(ky - .5)); g.lineTo(X(f.x), Y(f.y - .5)); g.stroke(); } }
    for (const o of sim.things) if (o.k === 'fluegel') put(Art.mill(-o.y, Z), o.x, 0);
    scenery();
    if (L.arm) { g.strokeStyle = '#453026'; g.lineWidth = Math.max(2, S * .06); g.beginPath(); g.moveTo(X(L.arm[1]), Y(L.arm[2])); g.lineTo(X(L.arm[1]), Y(sim.rings[0].y - .7)); g.stroke(); }
    for (const o of sim.things) if (o.ropes) { const [a, b] = [o.ropes[0], o.ropes[1] || o.ropes[0]], y = a.ay; for (const r of o.ropes) { const p = o.b.getWorldPoint({ x: r.lx, y: r.ly }); g.lineCap = 'round'; for (const [c, w] of [['#453026', .15], ['#d8bd8c', .095]]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(X(r.ax), Y(r.ay)); g.lineTo(X(p.x), Y(p.y)); g.stroke(); } } put(Art.thing({ k: 'rampe', w: o.ropes[1] ? 3.400 : 2.200, h: .36 }, Z), (a.ax + b.ax) / 2, y - .1); }
    if (L.giants) giants(); if (L.unicorn) unicorn(); if (L.boss) boss();
    for (const o of sim.things) if (o.k === 'ballon') { const h = sim.things.find(q => q.bal === o.bal && q.k !== 'ballon'), by = o.y + Math.sin(T * 1.700 + o.x) * .06; if (h) line(o.x, by + o.r * 1.100, h.x, h.y - h.h / 2 - .1); }
    for (const o of sim.things) { const p = o.b.getPosition(); if (o.k === 'fluegel') put(Art.sails(o, Z), p.x, p.y, o.b.getAngle()); else if (o.k === 'ballon') put(Art.balloon(o.c, o.r, Z), p.x, p.y + Math.sin(T * 1.700 + o.x) * .06, Math.sin(T * 1.100 + o.x) * .05); else if (o.k === 'tramp') put(Art.thing(o, Z), p.x, p.y + (o.t > 0 ? Math.sin(o.t * 40) * .06 : 0), 0, { x: 1, y: o.t > 0 ? 1 - o.t * .8 : 1 }); else put(Art.thing(o, Z), p.x, p.y, o.b.getAngle()); }
    for (const r of sim.rings) put(Art.ring(Z), r.x, r.y, Math.sin(T * 1.300) * .04, 1 + r.lit * .22);
    const rush = sim.things.filter(o => !o.still && Math.hypot(o.b.getLinearVelocity().x, o.b.getLinearVelocity().y) > 1.300).map(o => o.b.getPosition());
    for (const f of sim.flies) if (!f.ko && f.air) { const up = Math.floor(T * 22 + f.i) % 2, near = sim.threads.some(t => t.tight), v = f.b.getLinearVelocity(), w = Math.max(-.3, Math.min(.3, v.x * .12)) + Math.sin(T * 4 + f.ph) * .06; if (f.bal) { line(f.x, f.y - .3, f.x + w * .3, f.y - .72); put(Art.balloon(f.i, .42, Z), f.x + w * .3, f.y - 1.050, w); } put(Art.luft(near ? 'oh' : 'ok', up, Z), f.x, f.y, w, 1.05); if (f.hat) put(Art.hat(Z), f.x + w * .42, f.y - .4, w, .95); }
    for (const f of sim.flies) if (!f.ko && !f.air) { const v = f.b.getLinearVelocity(), fear = rush.some(p => Math.abs(p.x - f.x) < 3 && Math.abs(p.y - f.y) < 5) || Math.abs(v.y) > 2, bob = Math.sin(T * (fear ? 22 : 5) + f.ph) * .035, w = f.walk ? Math.sin(T * 11 + f.ph) * .08 : 0; put(Art.fly(f.i, fear ? 'oh' : 'ok', Z), f.x, f.y - .05, w, { x: (f.walk && f.dir < 0 ? -1 : 1) * 1.150 * (1 - bob * .6), y: 1.150 * (1 + bob) }); if (f.hat) put(Art.hat(Z), f.x + w * -.3, f.y - .47 - bob * .5, w + (fear ? Math.sin(T * 25) * .12 : 0), 1.100); }
    // needles and thread
    const live = sim.active(), flying = sim.needles.find(n => n.fly), vis = hero.tip || sim.hand;
    for (const n of sim.needles) if (!n.gone) { const p = pose(n); put(Art.needle(Z), p.x + (n.stuck ? Math.cos(p.a) * .16 : 0), p.y + (n.stuck ? Math.sin(p.a) * .16 : 0), p.a); }
    for (const t of sim.threads) { if (t === live && flying && !t.b) continue; const p = [eye(t.a.n), ...t.way, t.b ? eye(t.b.n) : vis], L2 = sim.len(sim.pathOf(t)); thread(p, t.pull > 1 ? 0 : Math.max(0, t.len - L2) + (t === live && !sim.pulling && !t.tight ? .12 : 0), t.pull > 12 && t === live && sim.pulling); }
    if (flying) thread(live && !live.b ? [eye(live.a.n), ...live.way, ...flying.way, eye(flying)] : [vis, ...flying.way, eye(flying)], .3);
    // aim
    const dm = demo(), v = aim ? vec(aim) : dm, on = v && v.d > 16, st = sim.pulling ? Math.atan2((live ? (live.way[0] && !live.b ? live.way[live.way.length - 1] : pose(live.a.n)).y : 0) - sim.hand.y, (live ? (live.way[0] && !live.b ? live.way[live.way.length - 1] : pose(live.a.n)).x : 1) - sim.hand.x) : null; world.a = on ? v.a : st !== null ? st : (world.a || 0) * .93 + -.2 * .07;
    if (!aim && trail && trail.trail.length > 1 && !flying && !live) { g.strokeStyle = 'rgba(255,253,246,.8)'; g.lineWidth = 3; g.setLineDash([7, 7]); g.beginPath(); trail.trail.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); g.setLineDash([]); }
    if (C) guide(on ? v : null, dm);
    if (on) { const p = sim.trace(v.vx, v.vy, sim.level.sight); if (live && !live.b && !live.pulled && !L.solo) join(live, p[p.length - 1], .9); for (const r of sim.rings) if (p.some(q2 => Math.hypot(q2.x - r.x, q2.y - r.y) < .6)) r.lit = .6; p.forEach((q2, i) => { if (q2.hit) { g.lineWidth = 3.500; g.strokeStyle = '#fffdf6'; g.beginPath(); g.arc(X(q2.x), Y(q2.y), 9, 0, TAU); g.stroke(); g.strokeStyle = q2.stick ? '#c0392f' : '#3d66ad'; g.lineWidth = 2.600; g.stroke(); return; } const r = Math.max(1.900, 3.800 - i * .075); g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(X(q2.x), Y(q2.y), r + 1.500, 0, TAU); g.fill(); g.fillStyle = '#3d66ad'; g.beginPath(); g.arc(X(q2.x), Y(q2.y), r, 0, TAU); g.fill(); }); }
    const ex = sim.over === 'win' ? 'froh' : faceT > T ? face : on || sim.pulling ? 'ziel' : 'ok', hop = sim.hop > 0 ? Math.sin((1 - sim.hop / .9) * Math.PI) * 2.6 : 0, jump = hop || sim.over === 'win' && !still ? hop || Math.abs(Math.sin(T * 7)) * .28 : 0, tip = hero(sim.hero.x, sim.hero.y - jump, 1, world.a, on ? .25 + v.k * .75 : 0, ex, T * 2.300); hero.tip = { x: (tip[0] - OX) / S, y: (tip[1] - G) / S };
    drawBits();
  }
  // the second needle takes the same thread: show it before the shot
  function join(t, to, a) { g.save(); g.globalAlpha = a; g.setLineDash([10, 9]); g.lineDashOffset = -T * 40; g.lineCap = 'round'; const p = [eye(t.a.n), ...t.way, to], w = Math.max(2.4, S * .075); for (const [c, q] of [['#fffdf6', w + 3], ['#c0392f', w]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); p.forEach((o, i) => i ? g.lineTo(X(o.x), Y(o.y)) : g.moveTo(X(o.x), Y(o.y))); g.stroke(); } g.restore(); }
  const RED = '#c0392f', GREEN = '#2f7a4c';
  function guide(v, dm) {
    const beat = still ? 0 : Math.sin(T * 5), live = sim.active(), thin = Math.max(2, Math.min(5, S * .13)), out = thin + Math.max(2.5, Math.min(4, S * .11)); g.save(); g.lineCap = g.lineJoin = 'round';
    if (C.zone) { const [a, b, ok] = C.zone, c = ok ? GREEN : RED, h = 1.35; g.fillStyle = c; g.globalAlpha = .2 + (ok ? .1 * beat : 0); g.beginPath(); g.roundRect(X(a), Y(-h), (b - a) * S, h * S, S * .25); g.fill(); g.globalAlpha = 1; for (const [q, w] of [['#fffdf6', out * .7], [c, thin * .7]]) { g.strokeStyle = q; g.lineWidth = w; g.setLineDash([9, 9]); g.stroke(); } g.setLineDash([]); arrow((a + b) / 2, -h - .35 + beat * .1, c); }
    if (C.ghost) { const o = C.ghost, c = o.ok ? GREEN : RED; g.beginPath(); g.roundRect(X(o.x - o.w / 2), Y(o.y - o.h / 2), o.w * S, o.h * S, S * .35); g.setLineDash([9, 9]); for (const [q, w] of [['#fffdf6', out * .7], [c, thin * .7]]) { g.strokeStyle = q; g.lineWidth = w; g.stroke(); } g.setLineDash([]); }
    if (C.link && live && !v) join(live, C.link, .55 + .3 * beat);
    if (C.flow && live && live.b) { const s = (live.a.b.getUserData() || {}).k === 'spule' ? [live.a.n, live.b.n] : [live.b.n, live.a.n], p = pose(s[0]), q = pose(s[1]), a = Math.atan2(q.y - p.y, q.x - p.x); for (let i = 0; i < 4; i++) { const f = ((still ? 0 : T * .35) + i / 4) % 1, x = X(p.x + (q.x - p.x) * f), y = Y(p.y + (q.y - p.y) * f), r = S * .2; g.globalAlpha = Math.sin(f * Math.PI); for (const [c, w] of [['#fffdf6', out], [RED, thin]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - Math.cos(a - .8) * r, y - Math.sin(a - .8) * r); g.lineTo(x, y); g.lineTo(x - Math.cos(a + .8) * r, y - Math.sin(a + .8) * r); g.stroke(); } } g.globalAlpha = 1; }
    // a circle turns green while the shot would hit it
    const M = C.marks || []; let all = M.length > 0; if (v) { const p = sim.trace(v.vx, v.vy, 120), end = p[p.length - 1]; for (const m of M) { m.lit = m.ring ? p.some(q => Math.hypot(q.x - m.x, q.y - m.y) < m.r) : Math.hypot(end.x - m.x, end.y - m.y) < (m.r || .8); if (!m.done && !m.dim && !m.lit) all = false; } } lesson.lit = !!v && !!aim && all;
    for (const m of M) { const c = m.done || m.lit ? GREEN : RED, r = (.46 + (m.done || m.dim ? 0 : .06 * beat)) * S; g.globalAlpha = m.dim ? .55 : 1; g.beginPath(); g.arc(X(m.x), Y(m.y), r, 0, TAU); g.fillStyle = 'rgba(255,253,246,.28)'; g.fill(); for (const [q, w] of [['#fffdf6', out], [c, thin]]) { g.strokeStyle = q; g.lineWidth = w; g.stroke(); }
      if (m.n) { const x = X(m.x) - r * .95, y = Y(m.y) - r * .95, q = Math.max(9, S * .36); g.beginPath(); g.arc(x, y, q, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = '#fffdf6'; g.lineWidth = thin * .6; g.stroke(); if (m.done) { g.beginPath(); g.moveTo(x - q * .4, y); g.lineTo(x - q * .08, y + q * .34); g.lineTo(x + q * .45, y - q * .34); g.lineWidth = thin * .7; g.stroke(); } else { g.fillStyle = '#fff'; g.font = `${q * 1.5}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.n, x, y + 1); } } else if (!m.lit) arrow(m.x, m.y - .82 + beat * .1, c); }
    g.globalAlpha = 1;
    // the line under the finger: from where it touched to where it is now
    const pt = aim ? [aim.x0, aim.y0, aim.x, aim.y] : dm && dm.d ? (() => { const [x, y] = demoAt(); return [x, y, x - Math.cos(dm.a) * dm.r, y - Math.sin(dm.a) * dm.r]; })() : null;
    if (pt) { for (const [c, w] of [['rgba(255,253,246,.85)', 7], ['rgba(61,102,173,.75)', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(pt[0], pt[1]); g.lineTo(pt[2], pt[3]); g.stroke(); g.beginPath(); g.arc(pt[0], pt[1], 8, 0, TAU); g.stroke(); } }
    // after the finger lets go, a pale needle flies the way
    if (dm && dm.t > DEMO.hold) { const p = sim.trace(...dm.full, 120), f = (dm.t - DEMO.hold) / .05, i = Math.floor(f), a = p[Math.min(i, p.length - 1)], b = p[Math.min(i + 1, p.length - 1)], q = f - i, z = p[Math.max(0, Math.min(i, p.length - 2))], y = p[Math.max(1, Math.min(i + 1, p.length - 1))]; g.globalAlpha = Math.max(0, Math.min(.85, (DEMO.end - dm.t) * 2)); put(Art.needle(Z), i < p.length ? a.x + (b.x - a.x) * q : b.x, i < p.length ? a.y + (b.y - a.y) * q : b.y, Math.atan2(y.y - z.y, y.x - z.x)); }
    g.restore();
  }
  function arrow(x, y, c) { const r = S * .3, px = X(x), py = Y(y); g.beginPath(); g.moveTo(px, py); g.lineTo(px - r, py - r); g.lineTo(px - r * .4, py - r); g.lineTo(px - r * .4, py - r * 2); g.lineTo(px + r * .4, py - r * 2); g.lineTo(px + r * .4, py - r); g.lineTo(px + r, py - r); g.closePath(); g.strokeStyle = '#fffdf6'; g.lineWidth = Math.max(3, Math.min(6, S * .16)); g.stroke(); g.fillStyle = c; g.fill(); }
  function drawBits() {
    for (const b of bits) {
      const f = Math.min(1, b.t * 2.500);
      if (b.k === 'scrap') { g.save(); g.globalAlpha = f; g.translate(X(b.x), Y(b.y)); g.rotate(b.a); g.scale(1, Math.cos(b.a * 1.700)); g.fillStyle = b.c; g.strokeStyle = 'rgba(69,48,38,.55)'; g.lineWidth = 1; const w = b.w * S; g.fillRect(-w, -w * .7, w * 2, w * 1.400); g.strokeRect(-w, -w * .7, w * 2, w * 1.400); g.restore(); }
      if (b.k === 'puff') { g.globalAlpha = Math.min(1, b.t / b.T * 1.500); put(Art.puff(b.n, Z), b.x, b.y, b.a, b.s * (1.500 - b.t / b.T * .8)); g.globalAlpha = 1; }
      if (b.k === 'platt') { g.globalAlpha = f; put(Art.fly(b.n, 'platt', Z), b.x + Math.sin(b.t * 5 + b.ph) * .3, b.y, Math.sin(b.t * 5 + b.ph) * .5, { x: 1.500, y: .82 }); g.globalAlpha = 1; }
      if (b.k === 'hut') { g.globalAlpha = f; put(Art.hat(Z), b.x, b.y, b.a, 1.100); g.globalAlpha = 1; }
      if (b.k === 'strand') { g.globalAlpha = b.t / b.T; g.save(); g.translate(0, b.y * S); thread(b.p, .6 + (b.T - b.t) * 3); g.restore(); g.globalAlpha = 1; }
    }
      for (const t of talk) if (T > t.a && T < t.b) { const q = sim.giants[t.i]; bubble(t.s, q.x, -q.head - 1.500 - t.i * .4); }
    for (const w of words) { const k = w.big ? Math.min(1, w.t * 7) : 1, a = w.big ? Math.min(1, (1.900 - w.t) * 3) : Math.min(1, (1 - w.t) * 3); if (a <= 0) continue; if (w.big) letters(w.s, W / 2, G - Math.min(8.200 * S, G * .55), Math.min(46, W * .108) * (1.250 - .25 * k), w.c, a); else letters(w.s, X(w.x), Y(w.y - w.t * .7), Math.max(18, S * .55), w.c, a); }
  }
  function front() {
    const q = Scene.back('hof', W, H, G, 34, dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(q, 0, 0, W, H); const k = 2.500, a = -.32 + Math.sin(T * .9) * .1, x = -2.100, fl = [[1.500, -1.300, 0], [2.900, -.55, 3], [3.200, -3.100, 5]];
    fl.forEach(([fx, fy, n], i) => { const y = i === 1 ? -.62 : fy + Math.sin(T * 2.200 + i * 2) * .14; Art.put(g, Art.fly(n, i === 0 ? 'oh' : 'ok', Math.max(1, Math.round(S * dpr / U * 1.900 * 4) / 4)), X(fx), Y(y), Math.sin(T * 3 + i) * .08, S / U * 1.900); if (i === 1) Art.put(g, Art.hat(Math.max(1, Math.round(S * dpr / U * 1.900 * 4) / 4)), X(fx + .02), Y(y - .72), .1, S / U * 1.750); });
    hero(x, 0, k, a, .8, 'ziel', T * 2.300);
  }

  // ---- the clock
  function tick(dt) {
    T += dt; shake *= Math.exp(-dt * 9); for (const b of bits) { b.t -= dt; if (b.k === 'strand') { b.vy += 9 * dt; b.y += b.vy * dt; continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'platt') { b.vy = Math.min(.9, b.vy + 9 * dt); b.vx *= 1 - dt * 2; } else if (b.k !== 'puff') b.vy += 12 * dt; if (b.va) b.a += b.va * dt; if (b.y > -.04 && b.vy > 0 && b.k !== 'puff') { b.y = -.04; b.vx *= .6; b.vy *= -.2; b.va *= .5; } } bits = bits.filter(b => b.t > 0); for (const w of words) w.t += dt; words = words.filter(w => w.t < 2);
    if (!sim) return; if (freeze > 0) { freeze -= dt; return; } if (slow > 0) { slow -= dt; dt *= still ? 1 : .35; }
    acc = Math.min(.1, acc + dt); while (acc >= DT) { acc -= DT; if (show && show.clear && !--show.clear) { show.press = ''; show.down = false; } if (show && !sim.over && show.run.next().done) show.rest = (show.rest || 0) + DT; sim.step(); } if (sim.events.length) { for (const e of sim.events.splice(0)) event(e); }
    if (sim.last) trail = sim.last; if (sim.pulling && (reelT -= dt) < 0) { reelT = .055; Sound.play('reel'); } const t = sim.active(); lesson(dt); const call = show ? '' : sim.level.coach ? C && !sim.over && C.press : t && !didPull && !sim.over && (t.b || !sim.level.hints.two) && 'pull'; for (const k of ['pull', 'snip']) $(k).classList.toggle('call', call === k); hud();
    if (show && show.rest > 14 && !sim.over) { $('finger').hidden = true; finish(); }
    if (sim.over) { $('finger').hidden = true; if (sim.pulling) { sim.pull(false); pull(false); $('pull').classList.remove('held'); } endT += dt; if (endT > (sim.over === 'win' ? 1.500 : .4)) finish(); }
  }
  function frame(now) { requestAnimationFrame(frame); if (Platform.paused) { lastT = now; return; } const dt = Math.max(0, Math.min(.05, (now - lastT) / 1000)) || 0; lastT = now; tick(dt); draw(); }
  const draw = () => sim ? world() : front();
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (sim) warm(); }, 120); });
  Platform.pause(() => { pull(false); aim = null; Sound.pause(); Platform.save(save); }); Platform.resume(() => { Sound.resume(); lastT = performance.now(); }); Platform.onAudio(v => Sound.allow(v)); if (!Platform.real) document.addEventListener('visibilitychange', () => { pull(false); if (document.hidden) Sound.pause(); else { Sound.resume(); lastT = performance.now(); } });
  async function boot() {
    $('load').hidden = false; $('snd').hidden = Platform.real; await Promise.all([document.fonts.load('30px "Caveat Brush"'), document.fonts.load('18px "Patrick Hand"')]).catch(() => {}); Platform.firstFrame(); Sound.allow(Platform.audio()); const d = await Platform.load(); if (d && d.stars) save = d; const l = await Platform.language(); $('lang').hidden = !!l; Text.set(l || Text.asked() || save.lang || Text.lang); title(); draw(); $('load').hidden = true; $('title').inert = false; lastT = performance.now(); requestAnimationFrame(frame); Platform.ready();
    const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ id })); if (hot && hot.data && hot.data.id >= 0) start(hot.data.id);
  }
  window.Fadenheld = { get sim() { return sim; }, get coach() { return C; }, get show() { return show; }, start, tick, draw, X, Y, view: () => ({ S, G, OX, Z }) };
  boot();
}
