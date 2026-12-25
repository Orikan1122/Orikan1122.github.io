'use strict';
/* Mining Smasher: screens, input, effects and everything that moves. */
{
  const $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), L = Logic, tx = Text.t, MEN = Text.MEN, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion:reduce)').matches, put = Art.put;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  let S = L.fresh(), had = false, phase = 'title', W = 0, H = 0, dpr = 1, T = 0, lastT = 0, F = null, J = null, D = null, item = null, shake = 0, freeze = 0, chain = 0, chainT = 0, hintT = 0, hintKey = '', dug = 0;
  let bits = [], words = [], fly = [], blows = [], smithT = -9, savedT = 0;
  // screen areas: Y.a surface, Y.b tunnel, Y.c block field
  const Y = {}; let cell = 60, bx = 0, kt = 1, ks = 1, zt = 2, zc = 2, zs = 2, kx = 1;

  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (phase === 'title') { Y.a = 0; Y.b = Math.round(H * .43); Y.c = Y.b + Math.round(clamp(H * .27, 120, 300)); cell = Math.min((W - 18) / L.COLS, 74); Y.d = Math.max(H, Y.c + cell * 2); }
    else { const t = document.querySelector('.hud').getBoundingClientRect().bottom || Y.a || 84, b = document.querySelector('.dock').getBoundingClientRect().top || H - 80, A = b - t; Y.a = Math.round(t) - 1; cell = Math.floor(Math.min((W - 18) / L.COLS, A * .475 / L.ROWS)); const fh = cell * L.ROWS + 12; const tun = clamp(A * .3, 96, 230); Y.c = Math.round(b - fh); Y.b = Math.round(Y.c - tun); Y.d = Math.round(b) + 2; }
    bx = (W - cell * L.COLS) / 2; kt = (Y.c - Y.b) / 170; ks = Math.min((Y.b - Y.a) / 168, W / 330); kx = Math.min(W / L.W, kt * 1.7); const q = v => Math.max(.75, Math.ceil(v * dpr * 4) / 4); zt = q(kt); zs = q(ks * .66); zc = q(cell / 40);
  }
  const later = f => { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { try { f(); } finally { $('load').hidden = true; } }, 20)); };
  const fx = x => W - (L.W - x) * kx, floor = () => Y.b + (Y.c - Y.b) - 14 * kt, top = () => Art.top(W, Y.b - Y.a, ks, Math.min(2, dpr)), mine = d => Art.mine(W, Y.c - Y.b, Y.d - Y.b, { x: bx, w: cell * L.COLS }, kt, L.theme(d), Math.min(1.5, dpr));
  const save = now => { if (now || T - savedT > 1.5) { savedT = T; had = true; Platform.save(S); } };
  const icon = (s, alt = '') => `<img src="${Art.url(s)}" alt="${alt}">`, STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700L12 17.400l-6 3.400 1.400-6.700-5-4.600 6.700-.8z"/></svg>`, stars = c => `<span class="stars" role="img" aria-label="${tx('stars', c + 1)}">${[0, 1, 2, 3].map(i => STAR(i <= c)).join('')}</span>`;

  // ---- head and foot of the screen
  const kept = {}; const set = (id, v) => { if (kept[id] !== v) { kept[id] = v; $(id).innerHTML = v; return true; } };
  function hud() {
    set('depth', tx('level', S.depth)); if (set('gold', `${icon(Art.coin(2))}${S.gold}`)) { $('gold').setAttribute('aria-label', tx('gold', S.gold)); again($('gold'), 'pop'); }
    const o = S.ore.map((n, t) => ({ n, t })).filter(e => e.n || e.t === (S.depth < 3 ? 0 : -1)).slice(-3); set('ores', o.map(e => `<span class="chip" role="img" aria-label="${e.n} ${tx('tier')[e.t]}">${icon(Art.ore(e.t, 2))}${e.n}</span>`).join(''));
    const n = $('noise'), q = S.noise / S.loud, full = L.full(S); n.querySelector('s').style.width = (full ? 100 : q * 100) + '%'; n.className = (q > .7 || full ? 'hot' : '') + (full ? ' full' : ''); n.setAttribute('aria-label', tx('noiseOf', Math.round(q * 100)));
    const opt = L.options(S), c = Object.keys(L.UPS).filter(u => L.buyable(S, u)), armed = S.men.some(m => m.w), dig = phase === 'dig', bf = $('bForge'), bs = $('bShop'), bg = $('bGo'); bf.disabled = !dig || !opt.length; bf.className = opt.length && dig ? 'ready' + (!S.made || full ? ' call' : '') : '';
    text(bf, opt.length ? tx('ready', tx('tier')[Math.max(...opt.map(o => o.t))]) : tx('from', L.KIND.schwert.cost)); bs.disabled = !dig || S.tut === 1; $('noise').hidden = S.tut === 1; $('skip').hidden = S.tut !== 1 || !dig; bs.className = c.length && dig ? 'ready' : ''; text(bs, c.length ? tx('afford', c.length) : tx('withGold'));
    bg.disabled = !dig || !S.wins && !armed && !(full && !opt.length); bg.classList.toggle('go', full || phase === 'fight'); bg.classList.toggle('call', full && dig && !bg.disabled && (!opt.length || armed)); text(bg, full ? tx('awake') : tx('wakeUp')); document.body.dataset.phase = phase;
  }
  const text = (b, s) => { const e = b.querySelector('small'); if (e.textContent !== s) e.textContent = s; }, again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function hint(s, sec = 6) { const e = $('hint'); hintT = sec; if (hintKey === s) return; hintKey = s; if (!s) { e.hidden = true; return; } e.textContent = s; e.hidden = false; again(e, 'now'); }
  function guide() {
    if (phase !== 'dig') return; const full = L.full(S), opt = L.options(S).length, armed = S.men.some(m => m.w), once = (k, s) => { if (S.seen[k]) return false; S.seen[k] = 1; hint(s, 7); return true; };
    if (S.tut === 1) return hint(opt ? tx('t2') : full ? tx(armed ? 't4' : 'hGo') : S.ore[0] ? tx('t1b', 3 - S.ore[0]) : tx('t1'), 99);
    if (S.lesson && !S.lesson.every(i => S.field[i])) S.lesson = null; if (S.lesson && !full) return hint(tx('hVein'), 99);
    if (S.tut === 2) { if (S.men.length > 1 || dug > 3 || !L.buyable(S, 'men')) S.tut = 3; else return hint(tx('t6'), 99); } if (S.tut === 3) { S.tut = 0; again($('noise'), 'show'); return hint(tx('t7'), 9); }
    if (!S.wins) { if (opt && !S.made) return hint(tx('hForge'), 99); if (full) return hint(tx(armed || !opt ? 'hGo' : 'hSword'), 99); if (!dug) return hint(tx('hDig'), 99); if (dug === 6) return hint(tx('hOre'), 6); if (S.noise > 13 && once('noise', tx('t7'))) return; return; }
    if (full && once('full' + (S.depth < 4 ? S.depth : 9), tx('hFull'))) return; if (S.depth === 2 && dug > 7) once('fass', tx('hBarrel')); if (S.seen.vein && !full && S.depth >= L.VEIN && dug > 1 && once('end', tx('hEnd'))) return; if (hintKey === tx('hVein')) hint('', 0); if (dug) return;
    if (S.lesson) return hint(tx('hVein'), 99); if (L.boss(S.depth)) hint(tx(S.depth === 5 ? 'hKing' : 'hKing2'), 7); else if (S.depth === 3) once('ruest', tx('hArmour')); else if (S.depth > L.PURE) once('pure', tx('hPure')); 
  }

  // ---- flow
  // everything that stands in the page itself
  function words_() { document.documentElement.lang = Text.lang; for (const e of document.querySelectorAll('[data-t]')) e.textContent = tx(e.dataset.t); for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', tx(e.dataset.l)); $('lang').lang = Text.lang === 'de' ? 'en' : 'de'; for (const k in kept) delete kept[k]; }
  function title() { phase = 'title'; F = J = D = null; document.body.dataset.screen = 'title'; $('veil').hidden = true; bits = []; words = []; fly = []; Sound.mood('calm'); words_(); $('play').textContent = tx(had && (S.wins || S.made || S.noise) ? 'resume' : 'play'); $('anew').hidden = !(had && S.wins); layout(); }
  function play() { later(() => { phase = 'dig'; document.body.dataset.screen = 'game'; hud(); layout(); warm(); dug = S.noise ? 1 : 0; hintKey = ''; $('hint').hidden = true; guide(); lastT = performance.now(); }); }
  function warm() { const th = L.theme(S.depth); Sound.deep(th); top(); mine(S.depth); S.field.forEach(b => b && dark(Art.block(b.k, b.t, b.v, th, zc))); S.men.forEach(m => Art.man(m, zt)); Art.pick(zt); for (let i = 0; i < 3; i++) Art.drop(i, zt); Art.smith(zs); Art.dealer(zs); }
  function sheet(html, k = '') { const s = $('sheet'); s.innerHTML = html; s.dataset.k = k; $('veil').hidden = false; s.scrollTop = 0; s.focus({ preventScroll: true }); }
  const close = () => { $('veil').hidden = true; };

  // ---- digging
  function tapField(px, py) {
    const c = Math.floor((px - bx) / cell), r = Math.floor((py - Y.c) / cell); if (c < 0 || c >= L.COLS || r < 0 || r >= L.ROWS) return; const i = r * L.COLS + c, b = S.field[i], X = bx + (c + .5) * cell, Z = Y.c + (r + .5) * cell; if (!b) return;
    if (L.full(S)) { say(tx('first'), X, Z - 10, 22, '#fff4d6'); Sound.play('no'); again($('bGo'), 'call'); return; }
    if (!L.open(S, i)) { say(tx('deep'), X, Z, 20, '#fff4d6'); Sound.play('tap'); return; }
    const crit = Math.hypot(px - bx - (c + b.x) * cell, py - Y.c - (r + b.y) * cell) < Math.max(15, cell * .27), ev = L.smash(S, i, crit); dug++; blows.push({ x: px, y: py, t: 0, crit }); if (blows.length > 6) blows.shift();
    chain = crit ? T - chainT < 1.6 ? chain + 1 : 1 : 0; chainT = T; if (crit) { shake = Math.max(shake, 5); freeze = still ? 0 : .045; Sound.play('crack'); if (chain > 1) { words = words.filter(w => !w.combo); say(tx('chain', chain), px, py - cell * .7, 22 + Math.min(12, chain * 2), '#ffe27a', .8); words[words.length - 1].combo = true; Sound.gap(chain - 1); } } else { shake = Math.max(shake, 1.6); Sound.play('dig'); }
    ev.forEach((e, n) => setTimeout(() => seen(e), still ? 0 : e.t === 'boom' ? 0 : Math.max(0, n - 1) * 45)); const was = S.noise - 1 < S.loud; if (was && L.full(S)) wake(); hud(); guide(); save(L.full(S));
  }
  // ---- pulling out a vein: one stroke of the finger from neighbour to neighbour
  let V = null;
  const cellAt = (x, y) => { const c = Math.floor((x - bx) / cell), r = Math.floor((y - Y.c) / cell); return c < 0 || c >= L.COLS || r < 0 || r >= L.ROWS ? -1 : r * L.COLS + c; };
  function grab(x, y, id) { const i = cellAt(x, y), b = S.field[i]; if (S.depth < L.VEIN || L.full(S) || !b || b.k !== 'erz' || !L.open(S, i)) return false; V = { path: [i], x, y, x0: x, y0: y, id, all: L.lode(S, i) }; try { cv.setPointerCapture(id); } catch (e) { /* fine without */ } return true; }
  const link = i => { V.path.push(i); Sound.play('tick'); Sound.gap(V.path.length - 1); shake = Math.max(shake, 1.500); S.field[i].hitT = T; const [x, y] = mid(i); dust(x, y, 3, MC[S.field[i].t], .5); };
  function drag(x, y) {
    if (!V) return; const n = Math.max(1, Math.ceil(Math.hypot(x - V.x, y - V.y) / (cell / 5)));
    for (let k = 1; k <= n; k++) {
      const i = cellAt(V.x + (x - V.x) * k / n, V.y + (y - V.y) * k / n), P = V.path, last = P[P.length - 1]; if (i < 0 || i === last) continue; if (i === P[P.length - 2]) { P.pop(); Sound.play('tick'); continue; } if (!V.all.includes(i) || P.includes(i)) continue;
      if (L.near(last).includes(i)) { link(i); continue; } const via = L.near(last).find(j => L.near(i).includes(j) && V.all.includes(j) && !P.includes(j)); if (via !== undefined) { link(via); link(i); }
    }
    V.x = x; V.y = y;
  }
  function release() {
    const v = V; V = null; if (!v || phase !== 'dig') return; if (v.path.length < 2) return tapField(v.x0, v.y0); const last = v.path[v.path.length - 1], first = !S.seen.vein, r = L.haul(S, v.path); if (!r) return; dug++; chain = 0; const [x, y] = mid(last), [mx, my] = mid(v.path[v.path.length >> 1]);
    r.ev.forEach((e, n) => setTimeout(() => { seen(e); shake = Math.max(shake, 4 + n); Sound.play('crack'); Sound.gap(n + 1); }, still ? 0 : n * 65)); const end = still ? 0 : r.n * 65;
    setTimeout(() => { if (phase !== 'dig') return; say(r.whole ? tx('whole', tx('tier')[r.t]) : tx('haul', r.n), mx, my - cell * .3, r.whole ? 34 : 28, '#ffe27a', 1.300); shake = Math.max(shake, 5 + r.n * 1.500); if (r.whole) { Sound.play('combo'); fly.push({ s: Art.ore(r.t, zc), x, y, to: 'ores', t: -.1, k: cell / 40 }); bits.push({ k: 'ring', x, y, t: .4, T: .4, r: cell * 1.600 }); } else Sound.play('boom'); }, end);
    if (L.full(S)) setTimeout(wake, end); hud(); if (first && !L.full(S)) hint(tx('hVein2'), 6); else guide(); save(true);
  }
  const mid = i => [bx + (i % L.COLS + .5) * cell, Y.c + (Math.floor(i / L.COLS) + .5) * cell], COL = { erde: ['#8a5f3c', '#a97a50', '#6b4629'], stein: ['#9a9390', '#7f7a80', '#c2bab2'], gem: ['#d86aa0', '#f0a3c6', '#b14a80'], fass: ['#a5562c', '#6e6f78', '#c98a4a'] }, MC = [['#cf6a35', '#e99a6a', '#8c4a2a'], ['#77818f', '#a5afba', '#555c68'], ['#cfe0ea', '#ffffff', '#93a9b8'], ['#8f7be0', '#c3b6ff', '#5f4bb0']];
  function seen(e) {
    const [x, y] = mid(e.i), b = e.b; if (e.t === 'hit') { b.hitT = T; dust(x, y, 4, b.k === 'erz' ? MC[b.t] : COL[b.k], .7); return; }
    if (e.t === 'boom') { shake = 15; Sound.play('boom'); bits.push({ k: 'ring', x, y, t: .4, T: .4, r: cell * 1.900 }); for (let i = 0; i < 16; i++) puff(x, y, rnd(.6, 1.300) * cell / 60, i % 2 ? '#ffb347' : '#fff0d0', 170); say(tx('boom'), x, y, 42, '#ffb347'); return; }
    dust(x, y, 11, b.k === 'erz' ? MC[b.t] : COL[b.k], 1.150); for (let i = 0; i < 3; i++) puff(x, y, .5, '#e8d9c4', 60);
    if (b.k === 'erz') { Sound.play('ore'); fly.push({ s: Art.ore(b.t, zc), x, y, to: 'ores', t: 0, k: cell / 52 }); } else if (b.k === 'gem') { Sound.play('coin'); for (let i = 0; i < 4; i++) fly.push({ s: Art.coin(zc), x: x + rnd(-12, 12), y: y + rnd(-12, 12), to: 'gold', t: -i * .06, k: cell / 66 }); say('+' + tx('gold', b.gold), x, y, 25, '#ffd84f'); } else if (b.k !== 'fass') Sound.play('rock');
  }
  function wake() { setTimeout(() => { Sound.play('rumble'); shake = 12; say(tx('woke'), W / 2, (Y.b + Y.c) / 2 - 10, 36, '#ff8a6a', 1.600); for (let i = 0; i < 12; i++) bits.push({ k: 'chip', x: rnd(0, W), y: Y.b + 20 * kt, vx: 0, vy: rnd(0, 60), a: rnd(0, 6), va: rnd(-6, 6), w: rnd(2, 5), c: '#b9a38f', t: 1 }); }, 260); }

  // ---- smithy
  function openForge() {
    const o = L.options(S); if (phase !== 'dig' || !o.length) return; Sound.play('tap'); if (o.length === 1 && !L.scrap(S)) return forge(o[0].k, o[0].t);
    sheet(`<h2>${tx('make')}</h2><div class="pickk">${o.sort((a, b) => b.t - a.t || (a.k < b.k ? 1 : -1)).map(e => `<button data-act="make" data-k="${e.k}" data-t="${e.t}">${icon(Art.item({ k: e.k, t: e.t, c: 2 }, 3))}<b>${tx('kind', e.t, e.k)}</b><small>${L.KIND[e.k].cost} ${tx('tier')[e.t]}${S.wish === e.k ? ', ' + tx('wanted') : ''}</small></button>`).join('')}</div>${L.scrap(S) ? `<button class="sell" data-act="scrap">${icon(Art.coin(3))}<span><b>${tx('scrap')}</b></span><em>+${L.scrap(S)}</em></button>` : ''}<button class="quiet" data-act="close">${tx('back')}</button>`);
  }
  function forge(k, t) {
    later(() => { phase = 'forge'; close(); document.body.dataset.screen = 'forge'; const n = L.KIND[k].blows; J = { k, t, n, i: 0, t0: 0, res: [], wait: .7, spot: 0, hot: 1, skew: 0, end: 0, late: 0 }; J.im = k === 'schwert' ? Art.blade(t, 2, 4) : Art.item({ k, t, c: 2 }, 4); J.glow = hot(J.im); Art.room(W, H, H * .56, FK(), 1); Art.anvil(2); Art.smith(4); $('forge').querySelector('h2').textContent = tx('kind', t, k); pips(); $('fhint').textContent = tx(S.tut === 1 ? 't3' : 'hRing'); Sound.play('bellow'); nextBlow(); lastT = performance.now(); });
  }
  const FK = () => Math.min(W / 262, H / 560, 2), pips = () => { $('blows').innerHTML = Array.from({ length: J.n }, (_, i) => `<i class="${J.res[i] === undefined ? '' : ['m', 'o', 'g', 'p'][J.res[i].c]}"></i>`).join(''); };
  function nextBlow() { J.dur = [1.150, .95, .8, .7][J.i] * (S.made ? 1 : 1.350); J.t0 = 0; J.wait = J.i ? .42 : .75; J.spot = (J.k === 'schwert' ? [-34, 26, -4] : [-16, 18, 0, 10])[J.i]; }
  function strike(miss) {
    if (!J || J.end || J.wait > 0 || (!miss && J.t0 < J.dur * .3) || (S.tut === 1 && !J.i && !J.hold)) return; if (J.hold) { J.hold = false; $('fhint').textContent = tx('t3c'); } const w = 1 + Math.min(.6, S.up.forge * .05), e = Math.abs(J.t0 - J.dur) / w, c = miss ? 0 : e < .06 ? 3 : e < .13 ? 2 : e < .24 ? 1 : 0, k = FK(), x = W / 2 + J.spot * k, y = H * .56 - (J.k === 'schwert' ? 0 : (14 + 34 * J.i / J.n) * k); J.res.push({ c, v: [0, .42, .74, 1][c] }); smithT = T; J.i++; pips();
    say(miss ? tx('late') : tx('blow')[c], x, y - 74 * k, [26, 26, 30, 40][c], ['#ff8a6a', '#ffd0a0', '#fff4d6', '#ffe27a'][c]); if (!miss) { Sound.play(c > 1 ? 'anvil1' : 'klonk'); if (c > 2) Sound.gap(J.i + 1); shake = [3, 4, 7, 11][c]; if (c > 2 && !still) freeze = .07; for (let i = 0; i < 6 + c * 9; i++) bits.push({ k: 'spark', x, y: y - 6 * k, vx: rnd(-330, 330), vy: rnd(-420, -60), t: rnd(.25, .6), c: i % 3 ? '#ffd36a' : '#fff6cf', w: rnd(1.500, 3.500) }); } else Sound.play('no');
    if (c < 2) J.skew += (Math.random() < .5 ? -1 : 1) * (c ? .07 : .16); J.hot -= .13; if (J.i >= J.n) { J.end = .001; } else nextBlow();
  }
  function forged() { item = L.forge(S, J.k, J.t, J.res.map(r => r.v)); J.item = item; J.done = item.k === 'schwert' ? Art.blade(item.t, item.c, 4) : Art.item(item, 4); Sound.play('sizzle'); for (let i = 0; i < 18; i++) puff(W / 2 + rnd(-90, 90), H * .56 - 10, rnd(.8, 1.600), '#f4f0ea', 70); save(true); }
  function decide() {
    const it = item, w = it.k === 'schwert', s = L.slot(it.k), p = L.price(S, it), men = S.men.map(m => ({ m, was: m[s] ? m[s].p : 0 })), best = men.reduce((a, e) => it.p - e.was > (a ? it.p - a.was : 0) ? e : a, null), sold = S.sold[it.k] || 0, first = !S.wins && !S.men[0].w;
    const l = S.tut === 1, who = men.map((e, i) => `<button class="man${e === best ? ' best' : ''}" data-act="equip" data-i="${i}">${icon(Art.face(e.m, 2))}<span><b>${MEN[e.m.i]}</b><small>${tx('stage', e.m.lvl)}, ${e.m[s] ? tx('has', tx('tier')[e.m[s].t] + (e.m[s].u ? ` +${e.m[s].u}` : '')) : tx(w ? 'fist' : 'bare')}</small></span><em class="${it.p > e.was ? 'better' : ''}">${num(e.was)} → ${num(it.p)}</em></button>`).join('');
    sheet(`<h2>${tx('result')[it.c]}</h2><div class="big">${icon(Art.item(it, 4))}<span>${tx('item', it.c, it.t, it.k)}${it.u ? ` +${it.u}` : ''}${stars(it.c)}<strong>+${num(it.p)}</strong>${tx(w ? 'power' : 'life')}</span></div>
      ${l ? `<div class="or">${tx('give')}</div>` : `<button class="sell" data-act="sell">${icon(Art.coin(3))}<span><b>${tx('sell')}</b><small>${tx(first ? 'sellFirst' : S.wish === it.k ? 'sellWish' : sold ? 'sellMany' : w ? 'sellS' : 'sellA')}</small></span><em>+${p}</em></button><div class="or">${tx('or')}</div>`}<div class="list">${who}</div>`, 'decide');
  }
  const num = v => (v < 100 ? Math.round(v * 10) / 10 : Math.round(v)).toString();
  function back() { phase = 'dig'; J = item = null; close(); document.body.dataset.screen = 'game'; layout(); bits = []; words = []; hud(); hintKey = ''; $('hint').hidden = true; guide(); save(true); }

  // ---- shop
  function shop() {
    const pic = u => ({ pick: Art.pick(2), men: Art.face({ i: Math.min(3, S.men.length), a: null }, 2), forge: Art.item({ k: 'schwert', t: 1, c: 3 }, 3), drop: Art.drop(0, 2), kumpel: Art.cart(5, 0, 2) })[u];
    const D = tx('does'), does = (u, l) => u === 'pick' ? D.pick(L.dmgAt(l).toFixed(1), L.dmgAt(l + 1).toFixed(1)) : u === 'men' ? D.men(MEN[l + 1]) : u === 'forge' ? D.forge : u === 'drop' ? l % 2 || l > 3 ? D.dropD : D.dropN : D.kumpel((l + 1) * 2);
    sheet(`<h2>${tx('bShop')}</h2><div class="list">${Object.keys(L.UPS).map(u => { const U = L.UPS[u], l = L.level(S, u), c = L.cost(S, u), n = tx('ups')[u]; return S.best < U.from ? `<button class="up lock" disabled><span></span><span><b>${n}</b><small>${tx('fromLevel', U.from)}</small></span></button>` : `<button class="up" data-act="buy" data-u="${u}" ${L.buyable(S, u) ? '' : 'disabled'}>${icon(pic(u))}<span><b>${n}</b><small>${c === Infinity ? tx('maxed') : does(u, l)}</small></span><em>${c === Infinity ? '' : icon(Art.coin(2)) + c}</em></button>`; }).join('')}</div><button class="main" data-act="close">${tx('next')}</button>`, 'shop');
  }

  // ---- the fight
  function start() { if (phase !== 'dig') return; V = null; phase = 'fight'; F = L.fight(S); F.men.forEach(u => { u.th = 0; }); F.queue.forEach(u => { u.th = L.theme(S.depth); }); Sound.mood('fight'); Sound.play('horn'); hud(); hintKey = ''; say(tx(L.boss(S.depth) ? 'king' : 'come'), W / 2, Y.b + 60 * kt, 38, '#ff8a6a', 1.500); if (S.wins < 2) hint(tx(S.tut === 1 ? 't5' : S.wins ? 'hBats' : 'hFight'), 9); else if (S.depth >= 4 && !S.seen.stein) { S.seen.stein = 1; hint(tx('hShell'), 8); } else $('hint').hidden = true; F.queue.forEach(u => { for (const e of ['ok', 'oh', 'ko']) Art.beast({ ...u, p: 0 }, e, 0, zt); }); }
  const headOf = u => floor() - (u.side > 0 ? 86 : u.B.boss ? 128 : u.k === 'steinbeisser' ? 78 : u.k === 'fledermaus' ? u.y + 26 : 40) * kt;
  function events() {
    for (const e of F.ev) { const u = e.u, x = u ? fx(u.x) : 0;
      if (e.t === 'swing') Sound.play('whoosh'); if (e.t === 'hurt') { const big = e.why === 'drop'; say(Math.max(1, Math.round(e.q)), x + rnd(-8, 8), headOf(u) - 4 - (big ? rnd(0, 26) : 0), big ? 30 : 22, u.side > 0 ? '#ff8a6a' : big ? '#ffe27a' : '#fff4d6', .8); Sound.play(u.side > 0 ? 'hit' : u.shell ? 'klonk' : 'armour'); if (u.side > 0) shake = Math.max(shake, 2.500); dust(x, headOf(u) + 24 * kt, 4, u.side > 0 ? ['#d9605c', '#fff4d6'] : ['#fff4d6', '#d9c6ae'], .6); }
      if (e.t === 'die') { Sound.play('pop'); for (let i = 0; i < 6; i++) puff(x, floor() - 20 * kt, .8, '#e8dcf0', 80); for (let i = 0; i < Math.min(8, 1 + u.gold / 3); i++) fly.push({ s: Art.coin(zt), x: x + rnd(-14, 14), y: floor() - rnd(10, 40) * kt, to: 'gold', t: -.15 - i * .06, k: kt * .7, fake: true }); if (u.B.boss) { shake = 18; freeze = still ? 0 : .16; Sound.play('boom'); } }
      if (e.t === 'ko') { Sound.play('aua'); say(tx('ko', MEN[u.m.i]), x, headOf(u) - 16, 25, '#ff8a6a', 1.300); }
      if (e.t === 'pull') Sound.play('klonk'); if (e.t === 'crash') { const s = fx(e.s.x); shake = 13; Sound.play('boom'); Sound.play('splitter'); dust(s, floor(), 18, ['#b9a99a', '#8f8580', '#d8ccc0'], 1.300); for (let i = 0; i < 8; i++) puff(s, floor() - 6, rnd(.7, 1.200), '#d9cbb8', 110); }
      if (e.t === 'shell') { say(tx('shell'), x, headOf(u) - 26, 24, '#ffe27a', 1.200); Sound.play('klirr'); } if (e.t === 'bonk') { say(tx('ouch'), x, headOf(u) - 10, 24, '#ff8a6a'); Sound.play('boing'); } if (e.t === 'multi') { say(tx('multi', e.n), W / 2, Y.b + 50 * kt, 34, '#ffe27a', 1.300); Sound.play('combo'); }
      if (e.t === 'spawn' && u.B.boss) { Sound.play('roar'); shake = 10; } if (e.t === 'win') { Sound.play('cheer'); setTimeout(won, 1300); } if (e.t === 'lose') { Sound.play('screech'); setTimeout(lost, 500); }
    } F.ev.length = 0;
  }
  function tapFight(px, py) {
    // the first fight teaches two things: tap the spike when they stand below it, then hit a monster three times
    if (S.tut === 1 && (F.pokes || 0) < 3) {
      if (F.drops[1].s === 'hang') { if (F.hold === 1 && T - F.holdT > .45 && Math.abs(px - fx(F.drops[1].x)) < 60 * kt && py < Y.c) { F.hold = 0; L.pull(F, F.drops[1]); hint(tx('t5c'), 9); } return; }
      const u = L.alive(F.foes)[0]; if (!u || Math.hypot(px - fx(u.x), py - floor() + 20 * kt) > 62 * kt || !L.poke(F, u)) return; F.pick = .14; F.pokes = (F.pokes || 0) + 1; blows.push({ x: px, y: py, t: 0 }); shake = 4; Sound.play('crack');
      if (F.pokes < 3) hint(tx('t5d')[F.pokes], 99); else { F.hold = 0; hint(tx('t5e'), 5); } return;
    }
    let best = null, bd = 1e9; for (const s of F.drops) if (s.s === 'hang') { const q = Math.abs(px - fx(s.x)); if (q < 30 * kt && py < Y.b + 96 * kt && py > Y.a && q < bd) { bd = q; best = s; } } if (best && !F.foes.some(u => u.hp > 0 && u.B.air && Math.hypot(px - fx(u.x), py - (floor() - u.y * kt)) < 24 * kt)) { L.pull(F, best); return; }
    let m = null; bd = 1e9; for (const u of L.alive(F.foes)) { const cy = floor() - (u.B.air ? u.y : u.B.boss ? 60 : 22) * kt, q = Math.hypot((px - fx(u.x)) / (u.B.boss ? 1.500 : 1), py - cy); if (q < 46 * kt && q < bd) { bd = q; m = u; } } if (m) { if (L.poke(F, m)) { blows.push({ x: px, y: py, t: 0 }); Sound.play('dig'); } return; }
    for (const u of F.men) if (Math.hypot(px - fx(u.x), py - floor() + 40 * kt) < 30 * kt) { u.hopT = T; Sound.play('tick'); return; }
  }
  // A video by choice. The way on is always there without it.
  let deal = null; const treat = (act, label, plus) => !Platform.canReward() || S.wins < 3 ? '' : `<button class="treat" data-act="${act}"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg><span>${tx(label)}</span>${plus ? `<em>+${plus}</em>` : ''}</button>`;
  async function watch(b, id, give) { const d = deal; if (!d || d.busy) return; d.busy = true; $('sheet').querySelectorAll('button').forEach(e => { e.disabled = true; }); const ok = await Platform.reward(id); if (ok) { give(d); save(true); hud(); Sound.play('coin'); } deal = null; const p = document.createElement('p'); p.className = 'got'; p.textContent = ok ? d.thanks : tx('adNone'); if (b.isConnected) b.replaceWith(p); $('sheet').querySelectorAll('button').forEach(e => { e.disabled = false; }); }
  function won() { if (phase !== 'fight') return; const d = S.depth, men = F.men, old = S.field, gold = F.gold, r = L.win(S, F); phase = 'sheet'; D = { old, d }; Sound.mood('calm'); Sound.play('win'); save(true); Platform.score(S.best - 1); hudGold(); hint('', 0);
    const rows = [`<span>${icon(Art.coin(2))}+${tx('gold', r.gold)}</span>`, ...r.up.map(m => `<span>${icon(Art.face(m, 2))}${tx('up', MEN[m.i], m.lvl)}</span>`), ...r.kinds.map(k => `<span>${icon(Art.item({ k, t: 0, c: 2 }, 2))}${tx('newKind')}</span>`), ...r.news.map(u => `<span>${icon({ men: Art.face({ i: 1, a: null }, 2), forge: Art.item({ k: 'schwert', t: 1, c: 3 }, 2), drop: Art.drop(0, 2), kumpel: Art.cart(5, 0, 2), pick: Art.pick(2) }[u])}${tx('newUp', tx('ups')[u])}</span>`)], ko = men.filter(u => u.hp <= 0).length;
    if (S.depth === L.VEIN && !S.seen.vein) rows.push(`<span>${icon(Art.vein(1, 0, 3))}${tx('newVein')}</span>`); if (L.topOre(S.depth) > L.topOre(d)) rows.push(`<span>${icon(Art.ore(L.topOre(S.depth), 2))}${tx('newOre', tx('tier')[L.topOre(S.depth)])}</span>`); if (L.theme(S.depth) !== L.theme(d)) rows.push(`<span>${icon(Art.block('stein', undefined, 0, L.theme(S.depth), 2))}${tx('rock')}</span>`);
    sheet(`<h2>${S.wins === 1 ? tx('firstDone') : L.boss(d) ? tx('kingDone') : tx('done', d)}</h2><div class="gains">${rows.join('')}</div>${ko ? `<p>${tx('hurt', ko)}</p>` : ''}${treat('double', 'adGold', r.gold)}<button class="main" data-act="deeper">${tx('deeper')}</button>`); deal = { gold: r.gold, thanks: tx('adThanks', r.gold) }; }
  function lost() { if (phase !== 'fight') return; const d = S.depth, old = S.field, r = L.lose(S, F); phase = 'sheet'; D = { old, d }; Sound.mood('calm'); Sound.play('lose'); save(true); hudGold(); hint('', 0); sheet(`<h2>${tx('overrun')}</h2><p>${tx('took', r.gold, r.ore)} ${tx('tired')}</p><p>${tx(S.men.some(m => !m.w) ? 'tipSword' : S.best > 2 && S.men.some(m => !m.a) ? 'tipArmour' : 'tipDrop')}</p>${r.gold || r.ore ? treat('loot', 'adLoot', 0) : ''}<button class="main" data-act="deeper">${tx('again')}</button>`); deal = { gold: r.gold, list: r.list, thanks: tx('adLootOk') }; }
  const hudGold = () => hud();
  function deeper() { close(); later(() => { warm(); mine(D.d); D.t = 0; F = null; phase = 'sink'; bits = []; words = []; Sound.play('rumble'); hud(); lastT = performance.now(); }); }

  // ---- effects
  const say = (s, x, y, big = 26, c = '#fff4d6', t = 1) => { s = String(s); g.font = `${big}px "Caveat Brush",cursive`; const h = Math.min(W / 2, g.measureText(s).width * .55 + 8); words.push({ s, x: clamp(x, h, W - h), y, big, c, t, T: t }); };
  function dust(x, y, n, C, s) { for (let i = 0; i < n; i++) bits.push({ k: 'chip', x: x + rnd(-12, 12), y: y + rnd(-10, 10), vx: rnd(-190, 190) * s, vy: rnd(-280, -30) * s, a: rnd(0, 6), va: rnd(-10, 10), w: rnd(2.500, 7) * s, c: C[i % C.length], t: rnd(.4, .85) }); }
  const puff = (x, y, s, c, v) => bits.push({ k: 'puff', x, y, vx: rnd(-v, v), vy: rnd(-v, v * .2), s: s * rnd(.7, 1.300), c, t: .6, T: .6 });
  function effects(dt) {
    for (const b of bits) { b.t -= dt; if (b.k === 'ring') continue; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'puff') { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; } else { b.vy += (b.k === 'spark' ? 900 : 1050) * dt; b.a += b.va * dt || 0; } } bits = bits.filter(b => b.t > 0); if (bits.length > 220) bits.splice(0, bits.length - 220);
    for (const w of words) { w.t -= dt; w.y -= 34 * dt * (w.t / w.T); } words = words.filter(w => w.t > 0); for (const b of blows) b.t += dt; blows = blows.filter(b => b.t < .22);
    for (const f of fly) { f.t += dt * 1.700; if (f.t >= 1) again($(f.to).lastElementChild && f.to === 'ores' ? $('ores').lastElementChild : $(f.to), 'pop'); } fly = fly.filter(f => f.t < 1); shake = Math.max(0, shake - dt * 34);
  }
  function drawEffects() {
    for (const b of bits) { if (b.k === 'puff') { const q = b.t / b.T; g.globalAlpha = q * .75; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, (26 - q * 14) * b.s, 0, TAU); g.fill(); } else if (b.k === 'ring') { const q = 1 - b.t / b.T; g.globalAlpha = 1 - q; g.strokeStyle = '#fff0c0'; g.lineWidth = 12 * (1 - q); g.beginPath(); g.arc(b.x, b.y, b.r * q, 0, TAU); g.stroke(); } else if (b.k === 'spark') { g.globalAlpha = Math.min(1, b.t * 5); g.strokeStyle = b.c; g.lineWidth = b.w; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .03, b.y - b.vy * .03); g.stroke(); } else { g.globalAlpha = Math.min(1, b.t * 4); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.strokeStyle = 'rgba(58,42,48,.75)'; g.lineWidth = 1.200; g.beginPath(); g.moveTo(-b.w, -b.w * .5); g.lineTo(b.w * .4, -b.w); g.lineTo(b.w, b.w * .4); g.lineTo(-b.w * .3, b.w * .9); g.closePath(); g.fill(); g.stroke(); g.restore(); } } g.globalAlpha = 1;
    for (const b of blows) { const q = Math.min(1, b.t / .07), s = Art.pick(zc); g.globalAlpha = b.t > .14 ? 1 - (b.t - .14) / .08 : 1; const k = cell / 62 * (b.crit ? 1.200 : 1); g.save(); g.translate(b.x + 44 * k, b.y + 34 * k); g.rotate(-.1 - q * .75); put(g, s, 0, 0, 0, k, k); g.restore(); } g.globalAlpha = 1;
  }
  function drawWords() { g.textAlign = 'center'; g.lineJoin = 'round'; for (const w of words) { const a = w.T - w.t, p = a < .12 ? .6 + a / .12 * .55 : a < .2 ? 1.150 - (a - .12) / .08 * .15 : 1; g.globalAlpha = Math.min(1, w.t * 4); g.font = `${w.big * p}px "Caveat Brush",cursive`; g.lineWidth = Math.max(5, w.big * .24); g.strokeStyle = '#3a2420'; g.strokeText(w.s, w.x, w.y); g.fillStyle = w.c; g.fillText(w.s, w.x, w.y); } g.globalAlpha = 1; }
  function drawFly() { for (const f of fly) { if (f.t < 0) { put(g, f.s, f.x, f.y, 0, f.k, f.k); continue; } const r = $(f.to).getBoundingClientRect(), tx = f.to === 'ores' ? r.right - 30 : r.left + 15, ty = r.top + r.height / 2, q = ease(f.t), x = f.x + (tx - f.x) * q, y = f.y + (ty - f.y) * q - Math.sin(q * Math.PI) * 46, k = f.k * (1 - q * .4); put(g, f.s, x, y, q * 5, k, k); } }

  // ---- pictures
  // how much a buried block is shaded. Veins stay a bit brighter, so one can plan a stroke before they are free.
  const shaded = new Map(), faint = new Map(); function dark(s, a = .5) { const M = a < .5 ? faint : shaded; let v = M.get(s); if (!v) { const c = Paint.canvas(s.c.width, s.c.height), q = c.getContext('2d'); q.drawImage(s.c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(30,18,28,${a})`; q.fillRect(0, 0, c.width, c.height); v = { ...s, c }; if (M.size > 90) M.clear(); M.set(s, v); } return v; }
  const glows = new Map(); function hot(s) { let v = glows.get(s); if (!v) { const c = Paint.canvas(s.c.width, s.c.height), q = c.getContext('2d'); q.drawImage(s.c, 0, 0); q.globalCompositeOperation = 'source-atop'; const G = q.createLinearGradient(0, 0, 0, c.height); G.addColorStop(0, 'rgba(255,226,120,.92)'); G.addColorStop(.5, 'rgba(255,150,48,.9)'); G.addColorStop(1, 'rgba(228,78,34,.86)'); q.fillStyle = G; q.fillRect(0, 0, c.width, c.height); v = { ...s, c }; glows.set(s, v); } return v; }
  const CR = [['M-3 -2 L-12 -9 L-19 -7', 'M2 3 L9 10 L8 18', 'M3 -3 L11 -8 L14 -18', 'M-3 4 L-10 9 L-13 18'], ['M2 -3 L6 -12 L3 -19', 'M-3 2 L-12 5 L-19 3', 'M4 3 L12 4 L19 10', 'M-1 5 L-5 12 L-2 19'], ['M-2 -3 L-8 -10 L-7 -19', 'M4 1 L12 -3 L19 -2', 'M-2 4 L-3 12 L-9 19', 'M3 4 L10 11 L18 14']].map(l => l.map(d => new Path2D(d)));
  const STARC = new Path2D('M0 0 L-3 -5 L-1.500 -11 M0 0 L6 -3 L10 -8 M0 0 L4 5 L10 6 M0 0 L-2 6 L1 11 M0 0 L-6 1 L-11 5');
  // the metal runs through the gaps, so one sees at once what hangs together
  function veins(f, y0, live) {
    const k = cell / 40; for (let i = 0; i < f.length; i++) { const b = f[i]; if (!b || b.k !== 'erz') continue; const c = i % L.COLS, r = (i - c) / L.COLS; for (const [j, x, y, a] of [[c < L.COLS - 1 ? i + 1 : -1, c + 1, r + .5, 0], [r < L.ROWS - 1 ? i + L.COLS : -1, c + .5, r + 1, Math.PI / 2]]) { const e = f[j]; if (!e || e.k !== 'erz' || e.t !== b.t) continue; const s = Art.vein(b.t, (i + j) % 2, zc), lit = !live || L.open(S, i) || L.open(S, j) || (V && V.path.includes(i) && V.path.includes(j)); put(g, lit ? s : dark(s, .16), bx + x * cell, y0 + y * cell, a, k, k); } }
    if (!live) return; const path = V ? V.path : S.lesson && !L.full(S) ? S.lesson : null; if (!path) return; const line = () => { g.beginPath(); path.forEach((i, n) => { const [x, y] = mid(i); n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.save();
    if (V) { g.strokeStyle = '#3a2420'; g.lineWidth = cell * .3; if (path.length > 1) line(); g.strokeStyle = '#ffd23f'; g.lineWidth = cell * .2; if (path.length > 1) line(); g.strokeStyle = '#fff8dc'; g.lineWidth = cell * .07; if (path.length > 1) line(); for (const i of path) { const [x, y] = mid(i); g.fillStyle = '#fff8dc'; g.strokeStyle = '#3a2420'; g.lineWidth = 2.500; g.beginPath(); g.arc(x, y, cell * .13, 0, TAU); g.fill(); g.stroke(); } } else { g.globalAlpha = .55 + Math.sin(T * 5) * .3; g.strokeStyle = '#ffe27a'; g.lineWidth = cell * .13; g.setLineDash([cell * .02, cell * .24]); line(); } g.restore();
    if (V && path.length > 1) { const [x, y] = mid(path[path.length - 1]), all = path.length > 2 && path.length === V.all.length; g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `${all ? 40 : 32}px "Caveat Brush",cursive`; g.lineWidth = 9; g.strokeStyle = '#3a2420'; const s = path.length + (all ? '!' : ''), yy = y - cell * .72; g.strokeText(s, x, yy); g.fillStyle = all ? '#ffe27a' : '#fff4d6'; g.fillText(s, x, yy); }
  }
  function field(f, y0, live, d) {
    const th = L.theme(d), k = cell / 40; for (let i = 0; i < f.length; i++) { const b = f[i]; if (!b) continue; const c = i % L.COLS, r = (i - c) / L.COLS, sel = live && V && V.path.includes(i), op = !live || sel || L.open(S, i), s = Art.block(b.k, b.t, b.v, th, zc), h = b.hitT !== undefined ? clamp(1 - (T - b.hitT) / .16, 0, 1) : 0, x = bx + (c + .5) * cell + (h ? Math.sin(T * 90) * 3 * h : 0), y = y0 + (r + .5) * cell; put(g, op ? s : dark(s, d >= L.VEIN && b.k === 'erz' ? .26 : .5), x, y, 0, k * (1 - h * .06), k * (1 - h * .06));
      const dmg = 1 - b.hp / b.max; if (dmg > .05) { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = 'rgba(48,30,36,.9)'; g.lineWidth = 1.900; g.lineCap = 'round'; for (let n = 0; n < Math.ceil(dmg * 4); n++) g.stroke(CR[b.v][n]); g.restore(); }
      if (op && live && !V && !(S.lesson && S.lesson.includes(i)) && !L.full(S) && (S.tut !== 1 || i === lode())) { const p = (S.tut === 1 ? 1.250 : 1) + Math.sin(T * 5 + i) * .1; g.save(); g.translate(bx + (c + b.x) * cell, y0 + (r + b.y) * cell); g.scale(k * p * .78, k * p * .78); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3a2420'; g.lineWidth = 5.600; g.stroke(STARC); g.strokeStyle = '#fff3b8'; g.lineWidth = 2.700; g.stroke(STARC); g.restore(); } }
    if (d >= L.VEIN) veins(f, y0, live);
  }
  function surface() {
    const P = top(), y = Y.a; g.drawImage(P.c, 0, y, W, P.c.height / P.c.width * W); const G = y + P.G, k = P.k, work = Math.sin(T * 3.200), idle = T - smithT > .5, arm = 1.200 + work * .7;
    if (Math.random() < .05 && !still && bits.length < 120 && phase !== 'fight') bits.push({ k: 'puff', x: P.hx - 42 * k, y: G - 112 * k, vx: rnd(2, 16), vy: -rnd(18, 34), s: .5 * k, c: '#f2eee8', t: 1.600, T: 1.600 });
    Figur.draw(g, Art.smith(zs), { x: P.ax - 27 * k, y: G + 2 * k, k: .62 * k, t: T, arm: idle ? arm : .4, tool: Art.hammer(zs), lean: .05 });
    if (S.ore.some((n, t) => n >= 3) && phase === 'dig') { g.globalAlpha = .6 + Math.sin(T * 6) * .35; const s = hot(Art.item({ k: 'schwert', t: 0, c: 1 }, 2)); put(g, s, P.ax - 16 * k, G - 30 * k, Math.PI / 2, .6 * k, .6 * k); g.globalAlpha = 1; }
    Figur.draw(g, Art.dealer(zs), { x: P.R, y: G - 1 * k, k: .62 * k, d: -1, t: T + 2, arm: .4 }); put(g, Art.counter(zs * 1.250), P.R, G + 3 * k, 0, .92 * k, .92 * k); put(g, Art.awning(1, zs * 1.250), P.R, G - 56 * k, 0, .92 * k, .92 * k);
    if (phase !== 'title' && S.best > 2) { const w = wishAt(P, y); bubble(w.x, w.y, w.w, w.h, P.R - 22 * k, G - 40 * k); const q = w.h / 34; put(g, Art.item({ k: S.wish, t: L.theme(S.depth), c: 2 }, 2), w.x - 17 * q, w.y + (S.wish === 'schwert' ? 7 * q : 0), S.wish === 'schwert' ? .5 : 0, .52 * q, .52 * q); g.fillStyle = '#453026'; g.font = `${21 * q}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.fillText('×1.5', w.x + 14 * q, w.y + 7 * q); }
  }
  // free meadow between the smithy and the stall. The hint above never reaches down here.
  function wishAt(P, y) { const k = P.k, l = P.hx + 66 * k, r = P.R - 50 * k, G = y + P.G, h = clamp((G - y) * .3, 24, 34); const w = Math.min(74 * h / 34, Math.max(60, r - l - 4)); return { x: Math.max((l + r) / 2, r - w / 2 - 14 * k), y: G - h / 2 - 2 * k, w, h }; }
  function bubble(x, y, w, h, tx, ty) { g.lineJoin = 'round'; g.fillStyle = '#fffaf0'; g.strokeStyle = '#453026'; g.lineWidth = 2; const a = x + w / 2, y1 = clamp(ty, y - h / 2 + 9, y + h / 2 - 9), t = Math.min(tx, a + 13); g.beginPath(); g.moveTo(a - 3, y1 - 6); g.lineTo(t, y1 - 2); g.lineTo(a - 3, y1 + 6); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 11); g.fill(); g.stroke(); g.fillRect(a - 4, y1 - 4.500, 5, 9); }
  function bar(x, y, w, v, c) { g.fillStyle = '#3a2420'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 2, w + 4, 9, 4); g.fill(); g.fillStyle = '#e8dcc8'; g.fillRect(x - w / 2, y, w, 5); g.fillStyle = c; g.fillRect(x - w / 2, y, w * clamp(v, 0, 1), 5); }
  // the tunnel with everybody in it
  function shadow(x, y, w) { g.fillStyle = 'rgba(30,16,22,.28)'; g.beginPath(); g.ellipse(x, y, w, w * .2, 0, 0, TAU); g.fill(); }
  function cave(y0, d) {
    const M = mine(d), f = y0 + M.f, k = kt; g.drawImage(M.c, -3, y0 - 2, W + 6, Y.d - Y.b + 5); const li = Math.sin(T * 7) * .03 + .3, lx = W * .3 + 34 * k, q = g.createRadialGradient(lx, y0 + 46 * k, 4, lx, y0 + 46 * k, 110 * k); q.addColorStop(0, `rgba(255,214,130,${li + .16})`); q.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = q; g.fillRect(0, y0, W, Y.c - Y.b); put(g, Art.lamp(zt), lx, y0 + 28 * k, Math.sin(T * 1.500) * .08, .8 * k, .8 * k);
    // eyes in the dark
    if (phase === 'dig' || phase === 'title') { const n = phase === 'title' ? 2 : L.full(S) ? 4 : Math.floor(S.noise / S.loud * 4); for (let i = 0; i < n; i++) { if (Math.sin(T * 1.300 + i * 2.200) > .93) continue; const x = W - [22, 14, 34, 12][i] * k, y = f - [26, 58, 74, 88][i] * k + Math.sin(T * 2 + i) * 1.500; for (const s of [-1, 1]) { g.fillStyle = '#ffe27a'; g.beginPath(); g.ellipse(x + s * 5.500 * k, y, 3.600 * k, 4.600 * k, 0, 0, TAU); g.fill(); g.fillStyle = '#2a161c'; g.beginPath(); g.arc(x + s * 5.500 * k - 1.200 * k, y + .5, 1.700 * k, 0, TAU); g.fill(); } } }
    return f;
  }
  const cartOf = f => { const n = S.ore.reduce((a, b) => a + b, 0), t = S.ore.reduce((a, v, i) => v ? i : a, 0); put(g, Art.cart(Math.min(6, n), t, zt), 30 * kt, f + 1, 0, .78 * kt, .78 * kt); };
  function man(m, x, y, o = {}) { const w = m.w; Figur.draw(g, Art.man(m, zt), { x, y, k: .94 * kt, t: T + m.i * 1.300, arm: .55, tool: w ? Art.blade(w.t, w.c, zt) : null, ...o }); }
  function drops(y0, list) { list.forEach((s, i) => { if (s.s === 'gone') return; const sw = s.s === 'hang' && phase === 'fight' ? Math.sin(T * 6 + i * 2) * .03 : 0, h = Y.c - Y.b; put(g, Art.drop(i, zt), fx(s.x), y0 + 17 * kt + s.y / 118 * (h - 90 * kt), sw, .84 * kt, .84 * kt); if (s.s === 'hang' && phase === 'fight' && F.t < 14 && S.wins < 2 && (S.tut !== 1 || F.hold === 1 && i === 1)) { const p = 1 + Math.sin(T * 7 + i) * .12; g.strokeStyle = '#ffe27a'; g.lineWidth = 3.500; g.beginPath(); g.arc(fx(s.x), y0 + 42 * kt, 25 * kt * p, 0, TAU); g.stroke(); } }); }
  const idleDrops = () => { const n = 3 + Math.min(2, Math.ceil(Math.min(4, S.up.drop) / 2)); return Array.from({ length: n }, (_, i) => ({ x: 176 + i * (150 / (n - 1)), s: 'hang', y: 0 })); };
  const order = () => S.men.slice().sort((a, b) => L.life(b) - L.life(a));
  function scene() {
    if (phase === 'sink') { const h = Y.d - Y.b, e = ease(clamp(D.t, 0, 1)); g.save(); g.beginPath(); g.rect(0, Y.b, W, Y.d - Y.b); g.clip(); const y1 = Y.b - e * h, y2 = y1 + h; cave(y1, D.d); field(D.old, y1 + Y.c - Y.b, false, D.d); const f = cave(y2, S.depth); field(S.field, y2 + Y.c - Y.b, false, S.depth); drops(y2, idleDrops()); const men = order(), fy = floor(); for (let i = men.length - 1; i >= 0; i--) man(men[i], fx(134 - i * 33), fy - Math.sin(e * Math.PI) * 26 * kt + Math.sin(T * 12 + i) * 3, { arm: e < .95 ? 2.200 : .55, ex: e < .9 ? 'au' : 'ok' }); g.restore(); surface(); return; }
    const f = cave(Y.b, S.depth), men = order(); if (phase === 'title') { drops(Y.b, idleDrops()); field(S.field, Y.c, false, S.depth); Figur.draw(g, Art.man({ i: 0, a: null }, zt), { x: W * .36, y: f, k: 1.080 * kt, t: T, arm: 1.100 + Math.sin(T * 2) * .15, tool: Art.blade(0, 2, zt) }); Figur.draw(g, Art.man({ i: 1, a: { t: 1 } }, zt), { x: W * .16, y: f, k: 1.080 * kt, t: T + 1, arm: .7, tool: Art.blade(1, 3, zt) }); put(g, Art.assel(0, 'ok', Math.floor(T * 6) % 2, zt), W * .72, f, 0, 1.150 * kt, 1.150 * kt); put(g, Art.bat(0, 'ok', Math.floor(T * 8) % 2, zt), W * .62 + Math.sin(T) * 8, f - 78 * kt + Math.sin(T * 2.300) * 6, 0, 1.050 * kt, 1.050 * kt); surface(); return; }
    field(S.field, Y.c, phase === 'dig', S.depth); cartOf(f);
    if (F) {
      drops(Y.b, F.drops); for (const u of F.men) if (u.hp <= 0) figure(u, f); for (const u of F.foes) if (u.hp <= 0 && T - u.deadT < .5) monster(u, f); for (let i = F.men.length - 1; i >= 0; i--) if (F.men[i].hp > 0) figure(F.men[i], f); for (const u of F.foes.filter(u => u.hp > 0).sort((a, b) => b.x - a.x)) monster(u, f);
      g.fillStyle = 'rgba(30,16,24,.42)'; g.fillRect(0, Y.c, W, Y.d - Y.c);
    } else { drops(Y.b, idleDrops()); for (let i = men.length - 1; i >= 0; i--) { const h = men[i].hopT ? Math.max(0, Math.sin(clamp((T - men[i].hopT) / .35, 0, 1) * Math.PI)) : 0; shadow(fx(134 - i * 33), f + 2, 17 * kt); man(men[i], fx(134 - i * 33), f - h * 12 * kt); } }
    if (phase === 'dig' && L.full(S)) { g.fillStyle = 'rgba(30,16,24,.34)'; g.fillRect(0, Y.c, W, Y.d - Y.c); } surface();
  }
  function figure(u, f) {
    const x = fx(u.x), ko = u.hp <= 0, a = F.t - (u.swing || -9), hurt = F.t - (u.hitT || -9), arm = a < .12 ? .6 + a / .12 * 1.800 : a < .22 ? 2.400 - (a - .12) / .1 * 2.300 : a < .4 ? .1 + (a - .22) / .18 * .45 : .55, h = u.hopT ? Math.sin(clamp((T - u.hopT) / .35, 0, 1) * Math.PI) : 0; if (!ko) shadow(x, f + 2, 17 * kt); const cheer = F.over === 'win' && !ko;
    man(u.m, x + (a < .22 ? Math.sin(a / .22 * Math.PI) * 9 * kt : 0) - (hurt < .14 ? 5 * kt : 0), f - h * 12 * kt - (cheer ? Math.abs(Math.sin(T * 8 + u.x)) * 14 * kt : 0), { arm: cheer ? 2.300 : arm, lean: a < .22 ? .16 : 0, ko: ko ? clamp((F.t - u.dead) / .3, 0, 1) : 0, ex: ko ? 'ko' : hurt < .25 || u.stun > 0 ? 'au' : 'ok', walk: 0 });
    if (!ko && !cheer) bar(x, headOf(u) - 13 * kt, 27 * kt, u.hp / u.max, u.hp / u.max > .35 ? '#5f9a6c' : '#c0392f'); if (u.stun > 0) stun(x, headOf(u) + 2);
  }
  const stun = (x, y) => { for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3; g.fillStyle = '#ffd84f'; g.strokeStyle = '#3a2420'; g.lineWidth = 1.500; g.beginPath(); g.arc(x + Math.cos(a) * 18 * kt, y + Math.sin(a) * 5 * kt, 3.500 * kt, 0, TAU); g.fill(); g.stroke(); } };
  function monster(u, f) {
    if (u.hp <= 0 && !u.deadT) u.deadT = T; const x = fx(u.x), ko = u.hp <= 0, q = ko ? (T - u.deadT) / .5 : 0, a = F.t - (u.swing || -9), hurt = F.t - (u.hitT || -9), ex = ko ? 'ko' : hurt < .25 || u.stun > 0 ? 'oh' : 'ok', s = Art.beast(u, ex, F.t, zt), y = f - (u.B.air ? (u.y + Math.sin(F.t * 5 + u.p) * 7) * kt : u.go ? Math.abs(Math.sin(F.t * (u.B.boss ? 5 : 9) + u.p)) * (u.B.boss ? 6 : 3) * kt : 0), lunge = a < .3 ? Math.sin(a / .3 * Math.PI) * (u.B.boss ? 22 : 13) * kt : 0, sq = u.stun > 0 ? .78 : 1, K = kt * (u.B.boss ? .95 : 1);
    if (!ko) shadow(x, f + 2, u.B.w * .9 * kt); g.save(); if (ko) g.globalAlpha = 1 - q * q; put(g, s, x - lunge + (hurt < .12 ? 5 * kt : 0), y - (ko ? Math.sin(q * 2.400) * 40 * kt : 0), ko ? q * 2.200 : a < .3 ? -.12 : 0, K * (2 - sq), K * sq); g.restore(); if (!ko) { bar(x, headOf(u) - 10 * kt, (u.B.boss ? 70 : 26) * kt, u.hp / u.max, '#c0392f'); if (u.stun > 0) stun(x, headOf(u) + 4); }
  }
  // close-up of the anvil
  function smithy() {
    const k = FK(), x = W / 2, y = H * .56; g.drawImage(Art.room(W, H, H * .56, k, 1), 0, 0, W, H); const beat = T - smithT, arm = J.end > .4 ? .5 : beat < .1 ? 2.500 - beat / .1 * 1.700 : beat < .3 ? .8 : 1.900 + .6 * (J.wait <= 0 ? clamp(J.t0 / J.dur, 0, 1) : 0);
    Figur.draw(g, Art.smith(4), { x: x - 82 * k, y: y + 66 * k, k: 2 * k, t: T, arm, bend: .1, grip: Math.max(-.35, 1.500 - arm * .85), tool: Art.hammer(4), lean: beat < .2 ? .12 : 0, ex: beat < .3 && J.res.length && !J.res[J.res.length - 1].c ? 'au' : 'ok' }); put(g, Art.anvil(2), x, y, 0, k, k, true); put(g, Art.anvil(2), x, y, 0, k, k);
    // the piece takes shape with every blow
    const p = clamp((J.i + (J.end ? .2 : 0)) / J.n, 0, 1), sw = J.k === 'schwert', cool = J.end > .5 ? clamp((J.end - .5) / .3, 0, 1) : 0, w = 1 + (1 - p) * 1.100, l = .52 + p * .48, sq = beat < .12 ? 1 - Math.sin(beat / .12 * Math.PI) * .22 : 1, up = J.end > .5 ? Math.sin(clamp((J.end - .5) / .5, 0, 1) * Math.PI / 2) * 46 * k : 0;
    const rise = .3 + .7 * p; g.save(); g.translate(x + (sw ? -46 * k : 0), y - (sw ? 5 : 2 + 58 * rise) * k - up); if (cool >= 1 && J.done) { g.shadowColor = item.c > 2 ? '#ffe27a' : '#fff0'; g.shadowBlur = 30; } if (sw) { g.rotate(Math.PI / 2 - (J.end > .5 ? .5 * clamp((J.end - .5) / .5, 0, 1) : 0)); g.transform(1, 0, J.skew * .6 * (1 - cool), 1, 0, 0); } else g.transform(1, J.skew * .7 * (1 - cool), 0, 1, 0, 0); const kk = k * (sw ? 2.350 : 2.500), a = sw ? kk * w * (2 - sq) : kk * (1.200 - .2 * rise) * (2 - sq), c = sw ? kk * l : kk * rise * sq, im = J.done && cool > 0 ? J.done : J.im;
    if (cool < 1 && sw) ingot(p, kk, sq); else if (cool < 1) { g.shadowColor = `rgba(255,140,40,${.9 * J.hot})`; g.shadowBlur = 34; put(g, J.glow, 0, 0, 0, a, c); g.shadowColor = 'transparent'; } if (cool > 0) { g.globalAlpha = cool; put(g, im, 0, 0, 0, a, c); g.globalAlpha = 1; } g.restore();
    if (!J.end && J.wait <= 0) { const sx = x + J.spot * k, sy = y - (J.k === 'schwert' ? 6 : 14 + 34 * p) * k, r = 21 * k, q = J.t0 / J.dur, R = r + Math.max(-r * .8, (1 - q) * 92 * k), near = Math.abs(J.t0 - J.dur) < .13 * (1 + Math.min(.6, S.up.forge * .05)); g.lineWidth = 9 * k; g.strokeStyle = 'rgba(58,36,32,.75)'; g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.stroke(); g.lineWidth = 5 * k; g.strokeStyle = near ? '#ffe27a' : '#fff6df'; g.stroke(); g.lineWidth = 7 * k; g.strokeStyle = 'rgba(58,36,32,.6)'; g.beginPath(); g.arc(sx, sy, Math.max(2, R), 0, TAU); g.stroke(); g.lineWidth = 4 * k; g.strokeStyle = near ? '#ffd23f' : '#ff9d4a'; g.stroke(); }
  }

  // the glowing bar: short and thick at first, then long, flat and pointed. Along -y, like the finished sword.
  function ingot(p, k, sq) { const w = (9.500 - p * 5.500) * (2 - sq) * k, l = (24 + p * 16) * k, tip = p * 9 * k, b = 6 * k; g.shadowColor = `rgba(255,140,40,${.9 * J.hot})`; g.shadowBlur = 34; const G = g.createLinearGradient(0, -l, 0, b); G.addColorStop(0, '#ffb13d'); G.addColorStop(.45, '#fff0ae'); G.addColorStop(1, '#f0682c'); g.fillStyle = G; g.strokeStyle = '#4a2010'; g.lineWidth = 2.600 * FK(); g.lineJoin = 'round'; g.beginPath(); g.moveTo(-w, b); g.lineTo(-w, -l + tip); g.lineTo(-w * (1 - p), -l); g.lineTo(w * (1 - p), -l); g.lineTo(w, -l + tip); g.lineTo(w, b); g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.stroke(); if (p > .6) { g.fillStyle = '#e8763a'; g.beginPath(); g.rect(-1.700 * k, b, 3.400 * k, 7 * k); g.fill(); g.stroke(); } }

  // ---- the finger that shows what to tap, only in the guided start
  const lode = () => S.field.findIndex((b, i) => b && b.k === 'erz' && L.open(S, i));
  function where() {
    if (!S.tut && !S.lesson || !$('load').hidden || V) return null; const on = (e, a = .74, b = .66) => { if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); return [r.left + r.width * a, r.top + r.height * b]; };
    if (!$('veil').hidden) { const k = $('sheet').dataset.k; return k === 'decide' && S.tut === 1 ? on($('sheet').querySelector('.man'), .62) : k === 'shop' && S.tut === 2 ? S.men.length < 2 ? on($('sheet').querySelector('[data-u=men]'), .62) : on($('sheet').querySelector('.main')) : null; }
    if (phase === 'dig' && S.lesson) { if (L.full(S)) return null; const P = S.lesson, q = clamp((T * .62) % 1.450 - .12, 0, 1) * (P.length - 1), n = Math.min(P.length - 2, Math.floor(q)), [x, y] = mid(P[n]), [x2, y2] = mid(P[n + 1]); return [x + (x2 - x) * (q - n), y + (y2 - y) * (q - n)]; }
    if (phase === 'dig') { if (S.tut === 2) return S.men.length < 2 ? on($('bShop')) : null; if (S.tut !== 1) return null; if (L.options(S).length) return on($('bForge')); if (L.full(S)) return on($('bGo')); const i = lode(); if (i < 0) return null; const b = S.field[i], c = i % L.COLS; return [bx + (c + b.x) * cell, Y.c + ((i - c) / L.COLS + b.y) * cell]; }
    if (phase === 'forge' && J && J.hold) return [W / 2 + J.spot * FK(), H * .56]; if (phase === 'fight' && F && F.hold) { const u = L.alive(F.foes)[0]; return F.hold === 1 ? [fx(F.drops[1].x), Y.b + 52 * kt] : u ? [fx(u.x), floor() - 20 * kt] : null; } return null;
  }
  function spot() {
    if (phase !== 'fight' || !F || !F.hold) return; const u = L.alive(F.foes)[0]; if (!u) return; const a = clamp((T - F.holdT) / .25, 0, 1), one = F.hold === 1, x = one ? fx(F.drops[1].x + 4) : fx(u.x), w = (one ? 58 : 44) * kt, y0 = one ? Y.b + 6 * kt : floor() - 62 * kt, y1 = floor() + 8 * kt;
    g.fillStyle = `rgba(24,12,20,${.62 * a})`; g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.roundRect(x - w, y0, w * 2, y1 - y0, 26 * kt); g.fill('evenodd'); g.strokeStyle = `rgba(255,226,122,${a})`; g.lineWidth = 3.500; g.beginPath(); g.roundRect(x - w, y0, w * 2, y1 - y0, 26 * kt); g.stroke();
  }
  let shown = null; function finger() { const p = where(), e = $('finger'); if (!p) { if (shown) { shown = null; e.hidden = true; } return; } const s = Art.hand(3), k = clamp(W / 420, .9, 1.250), b = still || S.lesson ? 0 : (Math.sin(T * 7) + 1) * 5; if (!shown) { e.hidden = false; e.style.width = s.w * k + 'px'; } shown = p; e.style.transform = `translate(${(p[0] + s.x * k + b * .5).toFixed(1)}px,${(p[1] + s.y * k + b).toFixed(1)}px)`; }

  // ---- one frame
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now; if (Platform.paused) return; if (freeze > 0) { freeze -= dt; dt *= .06; } T += dt; effects(dt);
    if (hintT > 0 && hintT < 90) { hintT -= dt; if (hintT <= 0) $('hint').hidden = true; }
    if (phase === 'fight' && F) { const n = Math.max(1, Math.ceil(dt / .017)); const a = S.tut === 1 && !F.hold && (F.pokes || 0) < 3 && L.alive(F.foes)[0], h = !a ? 0 : F.drops[1].s === 'hang' ? a.x < 241 ? 1 : 0 : F.drops[1].s === 'gone' && a.x < 214 ? 2 : 0; if (h) { F.hold = h; F.holdT = T; hint(h === 1 ? tx('t5b') : tx('t5d')[F.pokes || 0], 99); Sound.play('ring'); } if (F.hold) F.pick = Math.max(0, F.pick - dt); const q = F.hold ? .015 : 1; for (let i = 0; i < n; i++) L.step(F, dt / n * q); events(); }
    if (phase === 'sink') { D.t += dt / 1.150; if (D.t >= 1.050) { phase = 'dig'; D = null; dug = 0; shake = 7; Sound.play('thud'); hintKey = ''; hud(); guide(); } }
    if (phase === 'forge' && J) { if (J.end) { J.end += dt; if (J.end > .5 && !J.item) forged(); if (J.end > 1.900 && !J.told) { J.told = true; decide(); } } else if (J.wait > 0) J.wait -= dt; else { J.t0 += dt; if (S.tut === 1 && !J.i && J.t0 >= J.dur) { J.t0 = J.dur; if (!J.hold) { J.hold = true; $('fhint').textContent = tx('t3b'); Sound.play('ring'); } } if (J.t0 > J.dur + .3) strike(true); } }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#4a3528'; g.fillRect(0, 0, W, H); if (shake > .3 && !still) g.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5); if (J && phase === 'forge') smithy(); else scene(); spot(); drawEffects(); drawFly(); drawWords(); finger();
  }

  // ---- input
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); if (Platform.paused) return; Sound.wake(); if (!$('veil').hidden) return; const x = e.clientX, y = e.clientY; if (phase === 'forge') return strike(); if (phase === 'fight' && F && !F.over) return tapFight(x, y); if (phase !== 'dig') return;
    if (y >= Y.c) return V || grab(x, y, e.pointerId) ? undefined : tapField(x, y); if (y < Y.b) { const P = top(); if (Math.abs(x - P.hx) < 66 * P.k) { if (L.options(S).length) openForge(); else say(tx('moreOre'), P.hx, Y.a + 60 * P.k, 23); } else if (Math.abs(x - P.R) < 56 * P.k) say(tx(S.best > 2 ? S.wish === 'schwert' ? 'wantS' : 'wantA' : 'always'), P.R - 30, Y.a + 60 * P.k, 22, '#fff4d6', 1.600); return; }
    order().forEach((m, i) => { if (Math.abs(x - fx(134 - i * 33)) < 16 * kt) { m.hopT = T; Sound.play('boing'); say(tx('chat')[Math.floor(Math.random() * 4)], fx(134 - i * 33) + 20, Y.b + 46 * kt, 21); } });
  });
  cv.addEventListener('pointermove', e => { if (V && e.pointerId === V.id) for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) drag(q.clientX, q.clientY); });
  cv.addEventListener('pointerup', e => { if (V && e.pointerId === V.id) { drag(e.clientX, e.clientY); release(); } }); cv.addEventListener('pointercancel', () => { V = null; });
  addEventListener('keydown', e => { if (phase === 'forge' && (e.key === ' ' || e.key === 'Enter') && $('veil').hidden) { e.preventDefault(); strike(); } });
  $('play').onclick = () => { Sound.wake(); Sound.play('go'); play(); }; $('anew').onclick = () => { Sound.wake(); sheet(`<h2>${tx('resetQ')}</h2><p>${tx('resetT')}</p><div class="two"><button data-act="close">${tx('keep')}</button><button data-act="reset">${tx('reset')}</button></div>`); };
  $('lang').onclick = () => { Sound.wake(); Sound.play('tap'); Text.set(Text.lang === 'de' ? 'en' : 'de'); Platform.keepLanguage(Text.lang); title(); };
  $('skip').onclick = () => { if (phase !== 'dig' || S.tut !== 1) return; Sound.play('tap'); S.tut = 0; S.ore = L.TIER.map(() => 0); S.made = 0; L.dig(S); dug = 0; hintKey = ''; warm(); hud(); guide(); save(true); };
  $('home').onclick = () => { if (phase === 'dig') { Sound.play('tap'); save(true); title(); } }; $('bForge').onclick = () => { Sound.wake(); openForge(); }; $('bShop').onclick = () => { Sound.wake(); Sound.play('tap'); shop(); }; $('bGo').onclick = () => { Sound.wake(); if (phase === 'dig') start(); };
  const SND = on => `<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/>${on ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`; $('snd').innerHTML = SND(true); $('snd').onclick = () => { Sound.wake(); const on = Sound.toggle(); $('snd').innerHTML = SND(on); $('snd').setAttribute('aria-pressed', on); };
  $('sheet').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
    if (a === 'close') { Sound.play('tap'); close(); hud(); guide(); } if (a === 'make') forge(b.dataset.k, +b.dataset.t); if (a === 'double') watch(b, 'double-gold-after-win', d => { S.gold += d.gold; }); if (a === 'loot') watch(b, 'loot-back-after-defeat', d => { S.gold += d.gold; d.list.forEach((n, i) => { S.ore[i] += n; }); });
    if (a === 'deeper') { deal = null; Sound.play('go'); Platform.breakAd().then(deeper); }
    if (a === 'scrap') { L.sellScrap(S); Sound.play('coin'); save(true); hud(); openForge(); return; }
    if (a === 'sell') { const n = L.sell(S, item); Sound.play('coin'); back(); say('+' + tx('gold', n), W * .7, Y.a + 70, 30, '#ffd84f', 1.300); const P = top(); for (let i = 0; i < 6; i++) fly.push({ s: Art.coin(2), x: P.R + rnd(-20, 20), y: Y.a + P.G - 30 + rnd(-8, 8), to: 'gold', t: -i * .06, k: .7 }); }
    if (a === 'equip') { const m = S.men[+b.dataset.i], n = L.equip(S, m, item); Sound.play('anvil'); back(); Art.man(m, zt); m.hopT = T; const i = order().indexOf(m); say(n ? tx('oldFor', n) : tx('isReady', MEN[m.i]), fx(134 - i * 33) + 40, Y.b + 40 * kt, 24, '#ffe27a', 1.500); }
    if (a === 'buy') { const u = b.dataset.u; if (L.buy(S, u)) { Sound.play(u === 'men' ? 'cheer' : 'combo'); save(true); hud(); shop(); if (u === 'men') Art.man(S.men[S.men.length - 1], zt); } }
    if (a === 'reset') { S = L.fresh(); had = false; Platform.save(S); title(); }
  });
  addEventListener('resize', () => { clearTimeout(addEventListener.t); addEventListener.t = setTimeout(() => { layout(); if (phase !== 'title') hud(); }, 120); });
  addEventListener('contextmenu', e => e.preventDefault()); if (!Platform.real) document.addEventListener('visibilitychange', () => { if (document.hidden) { if (had) Platform.save(S); Sound.pause(); } else { Sound.resume(); lastT = performance.now(); } }); Platform.pause(() => { if (had) Platform.save(S); Sound.pause(); }); Platform.resume(() => { Sound.resume(); lastT = performance.now(); }); Sound.allow(Platform.audio()); Platform.onAudio(v => Sound.allow(v));

  (async () => {
    // the loading screen stands in the page itself, so YouTube can be told at once
    await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); Platform.firstFrame(); $('snd').hidden = $('lang').hidden = Platform.real;
    const s = await Platform.load(); if (s && s.lang) { Platform.keepLanguage(s.lang); delete s.lang; } if (s && s.v === 1 && (s.wins || s.tut !== undefined) && Array.isArray(s.field) && s.field.length === L.COLS * L.ROWS && s.men && s.men.length) { S = { ...S, ...s, tut: s.tut || 0, ore: L.TIER.map((_, i) => (s.ore && s.ore[i]) || 0) }; S.field.forEach(b => b && delete b.hitT); S.men.forEach(m => delete m.hopT); had = true; } try { await Promise.race([Promise.all([document.fonts.load('30px "Caveat Brush"'), document.fonts.load('18px "Patrick Hand"')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* fallback fonts */ }
    Text.set(await Platform.language() || ((navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en')); $('finger').src = Art.url(Art.hand(3)); title(); lastT = performance.now(); requestAnimationFrame(t => { frame(t); $('boot').remove(); requestAnimationFrame(() => Platform.ready()); });
  })();
  // for tests only
  if (location.hash === '#test') window.Test = { get S() { return S; }, set S(v) { S = v; }, get F() { return F; }, get J() { return J; }, get phase() { return phase; }, L, where, mid, wish: () => { const P = top(), w = wishAt(P, Y.a); return [w.x - w.w / 2, w.y - w.h / 2, w.x + w.w / 2, w.y + w.h / 2]; }, get V() { return V; }, hud, layout, warm, Y, get cell() { return cell; }, get bx() { return bx; }, fx, floor };
}
