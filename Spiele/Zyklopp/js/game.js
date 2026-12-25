'use strict';
/* Zyklopp: screens, input, effects and everything that moves. */
{
  const $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), L = Logic, tx = Text.t, spr = Art.spr, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = L.clamp, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, mix = (a, b, t) => a + (b - a) * t;
  let S = L.fresh(), had = false, phase = 'title', F = null, W = 0, H = 0, dpr = 1, T = 0, lastT = 0, shake = 0, freeze = 0, slow = 0, savedT = 0, hintT = 0, hintKey = '', cardNow = null, lost = false;
  let bits = [], words = [], fly = [], splats = [], after = null, throwT = 0;
  // the picture: cx middle, top far edge of the field, base its near edge, u size of a unit there, kc size of the cyclops
  let belt = 0, cx = 0, top = 100, base = 500, u = 1, kc = 1, za = 1.5, zp = 1.5;
  // the cyclops: what he looks at, how he feels, and the swinging of the ball after it is caught
  const Z = { px: 0, py: -.6, mood: 0, face: '', faceT: 0, blink: 0, blinkT: 2, tilt: 0, sq: 1, bx: 0, by: 0, vx: 0, vy: 0, look: 0 };
  let drag = null;

  // ---- places
  const P = (x, d, h = 0) => { const s = L.size(d); return [cx + x * s * u, base - L.up(d) * u - h * s * u, s * u]; };
  const home = () => [cx, base - 18 * u], headY = () => base - 18 * u + 66 * kc, maxPull = () => 122 * kc, BAND = ['#c0392f', '#cf5a2c', '#d98a2b', '#5a8f3c', '#3d66ad', '#7a4fb0', '#b8357e'];
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx = W / 2;
    if (phase === 'title') { kc = clamp(Math.min(W / 300, H / 640), .8, 1.700); base = H - 262 * kc; top = Math.min(H * .33, base - 70); }
    else { const t = document.querySelector('.hud').getBoundingClientRect().bottom || 88; belt = L.belt(S).length > 1 ? 69 : 0; kc = clamp(Math.min(W / 390, (H - belt * .6) / 830), .66, 1.250); base = H - belt * .72 - 226 * kc; top = t + clamp(H * .055, 30, 60); }
    const A = base - top; u = Math.min(W / 360, A / 330); L.view.fu = A / u; L.view.hw = W / 2 / u; const q = v => Math.max(1, Math.ceil(v * dpr * 4) / 4); za = Math.min(3, q(kc)); zp = clamp(q(u * .66), 1, 2);
  }
  const zl = () => Math.min(1.500, dpr), land = () => Art.land(W, H, top, base, u, P, Art.theme(S.day), zl()), wallDm = () => F ? F.hp > F.max * .66 ? 0 : F.hp > F.max * .33 ? 1 : 2 : 0;
  function warm() { const th = Art.theme(S.day); land(); Art.forest(W, u, th, zl()); for (const i of [0, 1, 2]) Art.wall(W, kc, i, zl()); Art.town(W, H - base - 6 * kc, kc, false, zl()); Art.town(W, 112 * kc, kc, true, zl()); const m = L.tier(S.karma); Art.head(m, za); Art.body(m, za); Art.iris(m, za); Art.brow(m, za); for (const k of ['ok', 'froh', 'zerr', 'oh', 'fies', 'weh']) Art.mouth(k, za); for (const b of S.balls) Art.ball(b, za); if (F) for (const k of new Set(F.q.map(o => o.k === 'folk' ? o.w : o.k))) picture(k); for (const v of [0, 1]) Art.tree(th, v, 1.500); Art.hay(1.500); Art.coin(2); if (F) { for (const n of [1, 2]) Art.shield(n, 1.500); Art.sheep(1, zp * 1.200); if (m > 1) Art.person('wache', zp); if (m > 0 || F.crew.length) for (const k of ['kbauer', 'kmagd', 'kmueller']) Art.person(k, zp); if (S.boost.soeldner) Art.person('ksoeld', zp); if (m) Art.deco(W, kc, m, zl()); if (m > 1) Art.fruit(1.500); if (m < -1 || m > 1) for (const v of [0, 1, 2]) Art.tomato(v, 2); for (const ex of ['au', 'spuck']) for (const k of F.q) if (L.FOE[k.k] && L.FOE[k.k].fly) { const t = k.k === 'drachin' ? 1 : 0; Art.dragon(t, ex, zp * 1.200); Art.wing(t, zp * 1.200); Art.fireball(1.500); } if (F.q.some(o => o.k === 'faenger' || o.k === 'bandit')) Art.person('neu', zp); } }
  const picture = k => k === 'schaf' ? Art.sheep(0, zp * 1.200) : k === 'wolf' ? Art.wolf(zp * 1.200) : k === 'troll' ? Art.troll(zp * 1.300) : k === 'drache' || k === 'drachin' ? Art.dragon(k === 'drachin' ? 1 : 0, 'ok', zp * 1.200) : k === 'bruder' ? Art.head(rival(), zp) : Art.person(k, zp)[0], rival = () => L.tier(S.karma) < 0 ? 4 : -4;
  const later = f => { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { try { f(); } finally { $('load').hidden = true; } }, 20)); };
  const save = now => { if (now || T - savedT > 2) { savedT = T; had = true; Platform.save(S); } };
  const icon = (s, alt = '') => `<img src="${Art.url(s)}" alt="${alt}">`;

  // ---- head of the screen
  const kept = {}, set = (id, v) => { if (kept[id] !== v) { kept[id] = v; $(id).innerHTML = v; return true; } }, again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function hud() {
    set('day', tx('day', S.day)); if (set('gold', `${icon(Art.coin(2))}${S.gold}`)) { $('gold').setAttribute('aria-label', tx('gold', S.gold)); again($('gold'), 'pop'); }
    const w = $('wall'), k = $('karma'), q = F ? F.hp / F.max : 1, t = L.tier(S.karma); w.querySelector('s').style.width = q * 100 + '%'; w.classList.toggle('low1', q <= .66 && q > .33); w.classList.toggle('low2', q <= .33); w.setAttribute('aria-label', `${tx('wall')} ${Math.round(q * 100)} %`);
    k.querySelector('s').style.left = kpos(S.karma) + '%'; k.classList.toggle('evil', t < 0); k.classList.toggle('good', t > 0); k.setAttribute('aria-label', `${tx('karma')} ${S.karma}, ${tx('tier')[t]}`); if (kept.tick !== t) { kept.tick = t; for (const u of k.querySelectorAll('u')) u.remove(); k.querySelector('i').insertAdjacentHTML('afterbegin', ticks(t)); } set('rank', `${icon(Art.face(t, 1))}${tx('tier')[t]}`);
    const e = $('look'), v = F ? Math.floor(F.eye) : 0; e.style.setProperty('--q', v + '%'); e.disabled = v < 100; e.classList.toggle('full', v >= 100 && phase === 'play'); const im = Art.url(Art.blick(t > 0 ? 'gut' : t < 0 ? 'boese' : 'starr', 2)), i = e.querySelector('img'); if (i.src !== im) i.src = im;
    const bl = $('bell'), has = L.kup(S, 'glocke') > 0 && !!F; if (bl.hidden === has) bl.hidden = !has; if (has) { const n = String(F.bells); if (bl.lastChild.textContent !== n) { bl.lastChild.textContent = n; bl.disabled = !F.bells; bl.setAttribute('aria-label', `${tx('bell')} ${n}`); } if (!bl.firstChild.src) bl.firstChild.src = Art.url(Art.icon('glocke', 2)); }
    const use = L.usable(S), B = L.belt(S); set('bag', B.length > 1 ? B.map(b => `<button data-ball="${b}">${icon(Art.ball(b, 2))}<span>${tx('ball')[b][0]}</span></button>`).join('') : ''); if (T > adviceT) { adviceT = T + .35; tipNow = F && phase === 'play' ? L.advice(F) : null; }
    for (const b of $('bag').children) { const k = b.dataset.ball, tip = k === tipNow; b.setAttribute('aria-pressed', k === use); b.classList.toggle('tip', tip); b.setAttribute('aria-label', tx('ball')[k][0] + (tip ? ', ' + tx('tip') : '')); }
  }
  let adviceT = 0, tipNow = null;
  // the karma scale: a mark for every step, all steps equally wide so that the first ones can be seen
  const kpos = k => { const a = Math.min(L.KMAX, Math.abs(k)), N = [0, ...L.STEP, L.KMAX]; let i = 0; while (i < 4 && a >= N[i + 1]) i++; return 50 + Math.sign(k) * 9.400 * (i + (a - N[i]) / (N[i + 1] - N[i])); }, ticks = t => [-4, -3, -2, -1, 1, 2, 3, 4].map(i => `<u style="left:${kpos(Math.sign(i) * L.STEP[Math.abs(i) - 1])}%"${t * i > 0 && Math.abs(t) >= Math.abs(i) ? ' class="on"' : ''}></u>`).join('');
  const scale = () => { const t = L.tier(S.karma); return `<span class="kbar ${t < 0 ? 'evil' : t > 0 ? 'good' : ''}" role="img" aria-label="${tx('karma')} ${S.karma}"><i>${ticks(t)}<s style="left:${kpos(S.karma)}%"></s></i></span>`; };
  const goal = () => { const k = S.karma, t = L.tier(k), n = Math.abs(t); return Math.abs(k) < 1 ? tx('atNull') : n > 3 ? tx('top') : tx('toNext', L.STEP[n] - Math.abs(k), tx('tier')[k < 0 ? -n - 1 : n + 1]); };
  // all nine steps and what they bring. The day waits meanwhile.
  function path() {
    const now = L.tier(S.karma), row = i => `<div class="step ${i > 0 ? 'g' : i < 0 ? 'e' : ''}${i === now ? ' me' : ''}">${icon(Art.face(i, 1))}<b>${tx('tier')[i]}<em>${i === now ? tx('here') : i ? tx('from', (i < 0 ? '−' : '+') + L.STEP[Math.abs(i) - 1]) : ''}</em></b><span>${tx('tierT')[i]}</span></div>`;
    sheet(`<h2>${tx('path')}: ${S.karma > 0 ? '+' : S.karma < 0 ? '−' : ''}${Math.abs(S.karma)}</h2>${scale()}<p class="goal">${goal()}</p><p>${tx('pathT')}</p><div class="ways"><div><b class="up1">${tx('pathUp')}</b>${tx('pathU').map(x => `<span>${x}</span>`).join('')}</div><div><b class="down1">${tx('pathDown')}</b>${tx('pathD').map(x => `<span>${x}</span>`).join('')}</div></div><div class="steps">${[4, 3, 2, 1, 0, -1, -2, -3, -4].map(row).join('')}</div><div class="foot"><button class="main" data-act="back">${tx('close')}</button></div>`);
  }
  function hint(s, sec = 6) { const e = $('hint'); hintT = sec; if (hintKey === s) return; hintKey = s; if (!s) { e.hidden = true; return; } e.textContent = s; e.hidden = false; again(e, 'now'); }
  const once = (k, s, sec) => { if (S.seen[k]) return false; S.seen[k] = 1; hint(s, sec || 7); return true; };

  // ---- flow
  function wordsAll() { document.documentElement.lang = Text.lang; document.title = tx('title'); for (const e of document.querySelectorAll('[data-t]')) e.textContent = tx(e.dataset.t); for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', tx(e.dataset.l)); $('lang').lang = Text.lang === 'de' ? 'en' : 'de'; for (const k in kept) delete kept[k]; }
  function title() { phase = 'title'; F = null; drag = null; document.body.dataset.screen = 'title'; $('veil').hidden = true; bits = []; words = []; fly = []; splats = []; Sound.mood('calm'); wordsAll(); const on = had && (S.day > 1 || S.gold > 0); $('play').textContent = on ? tx('resume', S.day) : tx('play'); $('anew').hidden = !on; layout(); }
  function play() { later(() => { phase = 'play'; lost = false; document.body.dataset.screen = 'game'; $('veil').hidden = true; F = L.start(S); hud(); layout(); warm(); bits = []; words = []; fly = []; splats = []; drag = null; hintKey = ''; $('hint').hidden = true; after = null; slow = 0; throwT = T; Sound.mood('fight'); Sound.play('horn'); say(tx('day', S.day), W / 2, mix(top, base, .42), 54, '#fff4d6', 1.700); if (S.day === 1 && !S.seen.back) hint(tx('hPull'), 99); lastT = performance.now(); }); }
  function sheet(html) { const s = $('sheet'); s.innerHTML = html; if (!html.includes('class="tabs"')) s.dataset.tab = ''; $('veil').hidden = false; s.scrollTop = 0; s.focus({ preventScroll: true }); }

  function ended(won) {
    phase = 'sheet'; drag = null; hint('', 0); Sound.mood('calm'); Sound.play(won ? 'win' : 'lose'); const day = S.day, k0 = F.k0; if (won) { const q = L.win(S, F); Platform.score(S.best - 1); save(true); hud(); last = [day, q, k0]; summary(...last); } else { lost = true; L.lose(S); save(true); sheet(`<h2>${tx('fell')}</h2><div class="who">${icon(Art.face(L.tier(S.karma), 2))}<span>${tx('fellT', day)}</span></div><div class="gains"><span>${icon(Art.coin(2))}${tx('earned', F.gold)}</span>${S.lost < 6 ? `<span>${icon(Art.mug('bandit'))}${tx('tired')}</span>` : ''}</div>${L.bossOf(day) ? warning() : ''}<button class="main" data-act="shop">${tx('shop')}</button>`); }
  }
  let last = null, tab = 'up';
  const mark = v => `<em class="${v < 0 ? 'down1' : 'up1'}">${v > 0 ? '+' : '−'}${Math.abs(v)}</em>`, num = n => n.toLocaleString(Text.lang === 'de' ? 'de-CH' : 'en', { maximumFractionDigits: 1 });
  function summary(day, q, k0) {
    const t = L.tier(S.karma), turned = t !== L.tier(k0), W2 = ['clean', 'freed', 'safe', 'turn', 'ouch', 'lost', 'look'].filter(w => q.why[w]); sheet(`<h2>${tx('won', day)}</h2><div class="who">${icon(Art.face(t, 2))}<span><strong>${turned ? tx('now', tx('tier')[t]) : tx('tier')[t]}</strong>${tx('tierT')[t]}</span></div><div class="gains"><span>${icon(Art.coin(2))}${tx('earned', q.gold)}</span></div><div class="gains">${W2.map(w => `<span>${tx('why')[w]}${mark(q.why[w])}</span>`).join('') || `<span>${tx('quiet')}</span>`}${scale()}<span class="goal">${goal()}</span></div><button class="main" data-act="card">${tx('next')}</button><button class="low3" data-act="path">${tx('allSteps')}</button>`);
  }
  function question() {
    const c = cardNow = L.card(S), [q, a, b] = tx('cards')[c], now = L.tier(S.karma), f = w => { const [n, k, x] = L.CARDS[c][w], to = L.tier(clamp(S.karma + k, -L.KMAX, L.KMAX)); return `<small>${n ? `<span>${icon(Art.coin(2))}${n > 0 ? '+' : '−'}${Math.abs(n)}</span>` : ''}${x ? `<span>${tx('extra')[x]}</span>` : ''}<span class="${k > 0 ? 'up1' : 'down1'}">${tx('karma')} ${k > 0 ? '+' : '−'}${Math.abs(k)}${to !== now ? ' → ' + tx('tier')[to] : ''}</span></small>`; };
    sheet(`<h2>${tx('evening')}</h2><div class="who">${icon(Art.face(now, 2))}<span class="quote">${q}</span></div><div class="pickk"><button class="a" data-act="choose" data-w="a"${S.gold + L.CARDS[c].a[0] < 0 ? ' disabled' : ''}><b>${a}</b>${f('a')}</button><button class="b" data-act="choose" data-w="b"><b>${b}</b>${f('b')}</button><button class="low3" data-act="choose" data-w="c">${tx('passt')} <span>+${L.PASS}</span>${icon(Art.coin(2))}</button></div>`);
  }
  // the workshop has two sides: improvements and balls
  const pips = (n, M, l) => `<span class="pips${M > 8 ? ' many' : ''}" role="img" aria-label="${l || ''} ${n}/${M}">${Array.from({ length: M }, (_, i) => `<u${i < n ? ' class="on"' : ''}></u>`).join('')}</span>`;
  function gunRow(b, use) {
    const D = L.BALLS[b], [name, what] = tx('ball')[b], own = S.balls.includes(b), fit = L.fits(S, b), open = L.openBall(S, b), lv = L.level(S, b), G = L.gun(S, b), full = own && lv > 2, can = L.canBall(S, b), why = !fit ? tx('needK', tx('tier')[D.t]) : !open ? tx('need', D.day) : '';
    return `<div class="gun${fit && open ? '' : ' lock'}"><button class="pick" data-act="ball" data-b="${b}" aria-pressed="${b === use}"${own && fit ? '' : ' disabled'}>${icon(Art.ball(b, 3))}<b>${name}${own ? pips(lv, 3, tx('step', lv)) : ''}</b><small>${Text.fill(what, num(G.fx))}</small><span class="vs">${tx(D.hurt === 0 && b === 'wolle' ? 'forP' : 'vs')} ${D.vs.map(v => icon(Art.mug(v))).join('')}</span></button><button class="price${can ? ' can' : ''}" data-act="upball" data-b="${b}"${can ? '' : ' disabled'}>${why ? `<small>${why}</small>` : full ? tx('max') : `<span>${icon(Art.coin(2))}${L.ballPrice(S, b)}</span><small>${own ? tx('step', lv + 1) : tx('buyB')}</small>`}</button></div>`;
  }
  // one row of the karma side of the workshop
  function kupRow(k) {
    const hire = k === 'soeldner', K = L.KUPS[k], [name, what] = tx('kup')[k], lv = hire ? S.boost.soeldner || 0 : L.klevel(S, k), M = hire ? L.HIRE : K.max, fit = hire ? L.tier(S.karma) === 0 : L.kfits(S, k), full = lv >= M, can = L.canK(S, k), fx = hire ? 0 : K.fx[Math.max(0, lv - 1)];
    return `<div class="gun${fit ? '' : ' lock'}"><div class="pick">${icon(hire ? Art.mug('ksoeld') : Art.icon(k, 2))}<b>${name}${pips(lv, M, name)}</b><small>${Text.fill(what, num(fx))}</small>${lv && !fit ? `<em>${tx('rest')}</em>` : ''}</div><button class="price${can ? ' can' : ''}" data-act="kup" data-k="${k}"${can ? '' : ' disabled'}>${!fit ? `<small>${tx('needK', tx('tier')[hire ? 0 : K.t])}</small>` : full ? tx('max') : `<span>${icon(Art.coin(2))}${L.kprice(S, k)}</span><small>${hire ? tx('hire') : tx('step', lv + 1)}</small>`}</button></div>`;
  }
  function kupSide() {
    const t = L.tier(S.karma), all = Object.keys(L.KUPS), side = q => all.filter(k => L.KUPS[k].t * q > 0), part = (h, A) => `<h3>${h}</h3>${A.map(kupRow).join('')}`, asleep = q => side(q).filter(k => L.klevel(S, k)), head = `<div class="gains"><span>${icon(Art.face(t, 1))}<b class="nm">${tx('tier')[t]}</b>${S.karma ? mark(S.karma) : '<em>0</em>'}</span>${scale()}</div>`;
    return `<div class="guns">${head}${!t ? part(tx('kNull'), ['soeldner']) + `<p class="goal">${tx('kHint')}</p>` + part(tx('kGood'), side(1)) + part(tx('kEvil'), side(-1)) : part(tx(t > 0 ? 'kGood' : 'kEvil'), side(t)) + (asleep(-t).length ? part(tx(t > 0 ? 'kEvil' : 'kGood'), asleep(-t)) : '')}</div>`;
  }
  // two days before a boss the workshop says who is coming and what helps
  function warning() {
    const A = L.ahead(S); if (!A) return ''; const ok = S.up.weight >= A.need, name = A.k === 'bruder' && rival() > 0 ? tx('bossGood') : tx('boss')[A.k];
    return `<div class="ahead${ok ? ' ok' : ''}">${icon(A.k === 'bruder' ? Art.face(rival(), 1) : Art.mug(A.k))}<span><small>${tx('ahead')[A.left]}</small><b>${name}</b>${ok ? tx('ready') : tx('aheadT')[A.k].replace('{0}', A.need)}</span></div>`;
  }
  function shop() {
    const U = tx('up'), use = L.usable(S), box = $('sheet'), y = box.dataset.tab === tab ? box.scrollTop : 0, all = Object.keys(L.BALLS), up = k => S.up[k] < L.UPS[k].max && S.gold >= L.price(S, k), dotU = Object.keys(L.UPS).some(up), dotB = all.some(b => L.canBall(S, b)), dotK = [...Object.keys(L.KUPS), 'soeldner'].some(k => L.canK(S, k));
    const A = L.ahead(S), want = k => k === 'weight' && A && S.up.weight < A.need; const left = () => `${warning()}<div class="ups">${Object.keys(L.UPS).map(k => { const n = S.up[k], M = L.UPS[k].max, can = up(k); return `<button data-act="buy" data-u="${k}" class="${can ? 'can' : ''}${want(k) ? ' want' : ''}"${can ? '' : ' disabled'}>${want(k) ? `<i>${tx('tipB')}</i>` : ''}${icon(Art.icon(k, 2))}<b>${U[k][0]}</b><small>${U[k][1]}</small><em>${pips(n, M)}<span>${n >= M ? tx('full') : icon(Art.coin(2)) + L.price(S, k)}</span></em></button>`; }).join('')}</div>`;
    const right = () => { const t = L.tier(S.karma), part = (h, f) => `<h3>${h}</h3>${all.filter(f).map(b => gunRow(b, use)).join('')}`, g = part(tx('evenG'), b => L.BALLS[b].t > 0), e = part(tx('evenB'), b => L.BALLS[b].t < 0); return `<div class="guns">${part(tx('evenN'), b => !L.BALLS[b].t)}${t < 0 ? e + g : g + e}</div>`; };
    sheet(`<div class="top"><h2>${tx('shop')}</h2><span class="chip">${icon(Art.coin(2))}${S.gold}</span></div><div class="tabs" role="tablist"><button role="tab" data-act="tab" data-tab="up" aria-selected="${tab === 'up'}" class="${dotU ? 'dot' : ''}">${tx('tabU')}</button><button role="tab" data-act="tab" data-tab="ball" aria-selected="${tab === 'ball'}" class="${dotB ? 'dot' : ''}">${tx('tabB')}</button><button role="tab" data-act="tab" data-tab="karma" aria-selected="${tab === 'karma'}" class="${dotK ? 'dot' : ''}">${tx('tabK')}</button></div>${tab === 'up' ? left() : tab === 'ball' ? right() : kupSide()}<div class="foot"><button class="main" data-act="go">${tx(lost ? 'again' : 'start', S.day)}</button></div>`); box.dataset.tab = tab; box.scrollTop = y;
  }

  // ---- what the rules report
  const nearBy = () => 26 * u;
  function events() {
    for (const e of F.ev) {
      const [x, y, s] = e.x === undefined ? [W / 2, H / 2, u] : P(e.x, e.d || 0, e.h === undefined ? 30 : e.h);
      if (e.t === 'shoot') { Sound.play('shoot'); Z.sq = 1.140; if (F.throws === 1 && S.day === 1) hint('', 0); }
      if (e.t === 'yank') { Sound.play('yank'); shake = Math.max(shake, 4); S.seen.yank = 2; bits.push({ k: 'ring', x, y, t: .3, T: .3, r: 40 * s }); if (hintKey === tx('hYank')) hint('', 0); }
      if (e.t === 'catch') { Sound.play('catch'); const v = clamp(e.v / 1400, .3, 1.300); Z.vy = 520 * v; Z.vx = clamp(e.x * 2, -260, 260); Z.sq = .9; if (drag && drag.fly) { drag.fly = false; drag.x0 = drag.x; drag.y0 = drag.y; } if (S.day === 1 && F.throws === 1) once('back', tx('hBack'), 8); }
      if (e.t === 'zap') { Sound.play('klirr'); Sound.play('ring'); bits.push({ k: 'zap', L: e.L.map(o => P(...o)), t: .26, T: .26, s: Math.random() * 99 }); shake = Math.max(shake, 6); for (const o of e.L.slice(1)) star(...P(...o).slice(0, 2), 3); }
      if (e.t === 'stomp') { Sound.play('boom'); Sound.play('rumble'); shake = 18; Z.sq = .84; for (const q of [.55, 1.050]) bits.push({ k: 'ring', x: cx, y: base, t: .45, T: .45, r: e.r * 1.150 * q * u }); for (let i = 0; i < 16; i++) puff(cx + rnd(-170, 170) * u, base - rnd(0, 40), .8, '#d8c6ac', 90); }
      if (e.t === 'fix') { const [a, b] = P(e.x, 0, 20); Sound.play('klonk'); say('+' + num(e.n), a, b, 24, '#b9f0a0', .8); puff(a, b, .5, '#fff6dc', 40); }
      if (e.t === 'toss') Sound.play('plopp'); if (e.t === 'splash') { Sound.play('squash'); dust(x, y, 8, ['#d8402c', '#f08a5a'], .8); }
      if (e.t === 'whack') { Sound.play('hit'); star(x, y, 1); } if (e.t === 'crewhit') Sound.play('thud');
      if (e.t === 'rise') { Sound.play('horn'); Sound.play('cheer'); say(tx('rise'), W / 2, mix(top, base, .55), 40, '#ffe27a', 2); }
      if (e.t === 'hurt' && e.crew) { dust(x, y, 2, ['#fff4d6', '#e8c98a'], .6); continue; }
      if (e.t === 'hurt') { Sound.play('bonk'); freeze = still ? 0 : .035; shake = Math.max(shake, 5); dust(x, y, 7, ['#fff4d6', '#e8c98a', '#c0392f'], 1); star(x, y, 3); if (L.FOE[e.e.k].heavy) say('-' + (Math.round(e.n * 10) / 10), x + rnd(-14, 14), y - 26 * s, 24, '#fff4d6', .6); }
      if (e.t === 'kill') killed(e, x, y, s);
      if (e.t === 'block') { Sound.play('shield'); shake = Math.max(shake, 5); freeze = still ? 0 : .03; say(tx('block'), x, y - 24 * s, 24, '#d8e2ea', .7); dust(x, y, 6, ['#d8e2ea', '#8c98a4'], 1.100); }
      if (e.t === 'break') { Sound.play('splitter'); Sound.play('bonk'); say(tx('broken'), x, y - 26 * s, 26, '#ffe27a', .9); dust(x, y, 14, ['#8a5f3c', '#8c98a4', '#6b4629'], 1.400); shake = 8; }
      if (e.t === 'blast') { Sound.play(e.r < 80 ? 'fire' : 'boom'); shake = Math.max(shake, e.r < 80 ? 5 : 13); bits.push({ k: 'ring', x, y, t: .4, T: .4, r: (e.r || 95) * s }); for (let i = 0; i < 14; i++) puff(x, y, rnd(.5, 1.100) * s, i % 2 ? '#ffb347' : '#fff0d0', 170); }
      if (e.t === 'ouch') { Sound.play(e.k === 'schaf' ? 'baa' : 'aua'); Sound.play('oops'); shake = 9; say(tx(e.k === 'schaf' ? 'baa' : 'ouch'), x, y - 52 * s, 34, '#ff9d8a', 1.100); face(L.tier(S.karma) < 0 ? 'fies' : 'oh', 1.300); star(x, y, 5); }
      if (e.t === 'karma') { if (e.why === 'ouch' || Math.abs(e.v) > 2 && e.why !== 'clean') fly.push({ txt: (e.v > 0 ? '+' : '') + e.v + ' ' + tx('karma'), x: e.why === 'look' ? W / 2 : lastX, y: e.why === 'look' ? base : lastY + 12, to: 'karma', t: -.35, c: e.v > 0 ? '#ffe27a' : '#ff9d8a' }); again($('karma'), 'bump'); if (e.turn) turned(); }
      if (e.t === 'freed') { Sound.play('holy'); say(tx('freed'), x, y - 34 * s, 32, '#b9f0a0', 1.200); face('froh', 1.200); }
      if (e.t === 'grab') { Sound.play('squash'); star(x, y, 3); once('catch', tx('hCatch'), 7); }
      if (e.t === 'lost') { Sound.play('aww'); say(tx('lost'), clamp(x, 60, W - 60), top + 30, 30, '#ff9d8a', 1.300); }
      if (e.t === 'dodge') { Sound.play('boing'); } if (e.t === 'tickle') { Sound.play('plopp'); say(tx(e.k === 'schaf' ? 'baa' : 'tickle'), x, y - 30 * s, 24, '#ffd0e4', .9); }
      if (e.t === 'safe') { Sound.play('coin'); coins(...P(e.x, 14, 20), 1); }
      if (e.t === 'combo') { Sound.play('combo'); say(tx('combo')[Math.min(6, e.n)], W / 2, mix(top, base, .5), 34 + e.n * 5, '#ffe27a', 1.200); coins(W / 2, mix(top, base, .55), Math.min(8, e.gold)); }
      if (e.t === 'bolt') Sound.play(e.k === 'fels' ? 'whoosh' : 'fire'); if (e.t === 'pop') { Sound.play('pop'); say(tx('pop'), x, y - 14, 24, '#ffe27a', .7); for (let i = 0; i < 8; i++) puff(x, y, .5 * s, i % 2 ? '#ffb347' : '#fff0d0', 120); dust(x, y, 6, ['#8f8580', '#d8ccc0'], 1); }
      if (e.t === 'burst') { const [a, b] = P(e.x, 0, 14); Sound.play('boom'); for (let i = 0; i < 10; i++) puff(a, b, .8, i % 2 ? e.k === 'fels' ? '#cbbfae' : '#ffb347' : '#fff0d0', 140); }
      if (e.t === 'wall') { const [a, b] = P(e.x, 0, 6); Sound.play('thud'); shake = Math.max(shake, 5 + e.n * 2); again($('wall'), 'hit'); dust(a, b, 8, ['#a59a8c', '#cfc4b4', '#7f756a'], 1.100); say('-' + e.n, a, b - 22, 26, '#ff9d8a', .7); if (F.hp > 0 && F.hp <= F.max * .33) face('weh', 1); }
      if (e.t === 'fall') { Sound.play('boom'); Sound.play('rumble'); shake = 22; for (let i = 0; i < 26; i++) { puff(rnd(0, W), base + rnd(-10, 30), rnd(.8, 1.600), '#cbbfae', 120); dust(rnd(0, W), base, 2, ['#a59a8c', '#cfc4b4'], 1.500); } face('oh', 3); }
      if (e.t === 'arrow') Sound.play('bow'); if (e.t === 'tomato') { tomato(); if (e.eye) fly.push({ txt: `+${e.eye} %`, x: W / 2, y: mix(top, base, .5), to: 'look', t: -.3, c: '#ffe27a' }); } if (e.t === 'geld') { Sound.play('coin'); say(`${tx('pay')} +${e.n}`, W / 2, base - 40 * kc, 30, '#ffd84f', 1.800); coins(cx, base - 20 * kc, 7); } if (e.t === 'ring') { Sound.play('bell'); setTimeout(() => Sound.play('bell'), 420); say(tx('ringT'), W / 2, mix(top, base, .4), 40, '#ffe27a', 1.500); for (const q of [120, 220, 330]) bits.push({ k: 'ring', x: cx, y: base + 20 * kc, t: .6, T: .6, r: q * u }); face('oh', .8); } if (e.t === 'turn') { say(tx('turn'), x, y - 34 * s, 24, '#b9f0a0', 1); for (let i = 0; i < 6; i++) puff(x, y, .5 * s, i % 2 ? '#fff6c8' : '#b9f0a0', 90); }
      if (e.t === 'boss') { Sound.play('roar'); shake = 10; say(e.k === 'bruder' && rival() > 0 ? tx('bossGood') : tx('boss')[e.k], W / 2, mix(top, base, .3), 38, '#ffb09a', 2.200); if (e.k === 'drachin') once('dragon', tx('hDragon'), 8); }
      if (e.t === 'folk' && S.seen.back) once('folk', tx('hFolk'), 7);
      if (e.t === 'done') { Sound.play('cheer'); face('froh', 3); }
    }
    F.ev.length = 0;
  }
  let lastX = 0, lastY = 0;
  function killed(e, x, y, s) {
    const K = L.FOE[e.e.k]; Sound.play('bonk'); Sound.play(e.back ? 'whoosh' : 'squash'); if (K.boss || K.heavy) Sound.play('roar'); if (!e.crew || K.boss) { freeze = still ? 0 : K.boss ? .12 : .05; shake = Math.max(shake, K.boss ? 20 : 7); } star(x, y, K.boss ? 14 : 5); dust(x, y, 8, ['#fff4d6', '#e8c98a', '#8a5f3c'], 1.200); bits.push({ k: 'ring', x, y, t: .3, T: .3, r: (K.boss ? 130 : 46) * s });
    coins(x, y, Math.min(K.boss ? 16 : 6, Math.ceil(e.gold / 2))); if (e.back) say(tx('back') + ' +2', x, y - 30 * s, 24, '#ffe27a', .8); if (K.boss) { slow = .9; Sound.play('cheer'); } face(L.tier(S.karma) < 0 ? 'fies' : 'froh', .6);
  }
  function turned() { const t = L.tier(S.karma); Sound.play(t > 0 ? 'holy' : t < 0 ? 'thunder' : 'tame'); say(tx('tier')[t], W / 2, base - 90 * kc, 42, t < 0 ? '#ff8a8a' : '#ffe27a', 1.800); hint(tx('tierT')[t], 8); if (t) Art.deco(W, kc, t, zl()); const y = headY(); for (let i = 0; i < 22; i++) puff(cx + rnd(-50, 50) * kc, y + rnd(-50, 40) * kc, rnd(.7, 1.400) * kc, t < 0 ? ['#7a2a4a', '#3a2230'][i % 2] : ['#fff6c8', '#ffd9ea'][i % 2], 90); }
  const face = (k, t) => { Z.face = k; Z.faceT = t; };
  function tomato() { Sound.play('squash'); for (let i = 0; i < (L.tier(S.karma) < -2 ? 2 : 1); i++) splats.push({ x: rnd(.15, .85) * W, y: mix(top, base, rnd(.2, .8)), r: rnd(38, 58) * clamp(W / 390, 1, 1.500), t: 0, v: Math.floor(Math.random() * 3), a: rnd(-.35, .35) }); shake = Math.max(shake, 5); }

  // ---- effects
  const say = (s, x, y, big = 26, c = '#fff4d6', t = 1) => { s = String(s); g.font = `${big}px "Caveat Brush",cursive`; const w = g.measureText(s).width; if (w > W - 24) { big *= (W - 24) / w; } const h = Math.min(W / 2, w * .55 + 8); words.push({ s, x: clamp(x, h, W - h), y: Math.max(top - 6, y), big, c, t, T: t }); };
  const puff = (x, y, s, c, v) => { if (bits.length < 260) bits.push({ k: 'puff', x, y, vx: rnd(-v, v), vy: rnd(-v, v * .2), s: s * rnd(.7, 1.300), c, t: .6, T: .6 }); };
  const dust = (x, y, n, C, q) => { for (let i = 0; i < n && bits.length < 260; i++) { const a = rnd(0, TAU), v = rnd(60, 260) * q; bits.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, a: rnd(0, 6), va: rnd(-12, 12), w: rnd(2.500, 6) * q, c: C[i % C.length], t: rnd(.4, .75) }); } };
  const star = (x, y, n) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(70, 210); bits.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, a: rnd(0, 6), va: rnd(-6, 6), w: rnd(5, 9), t: .55, T: .55 }); } };
  const coins = (x, y, n) => { for (let i = 0; i < n; i++) fly.push({ s: Art.coin(2), x: x + rnd(-14, 14), y: y + rnd(-14, 8), to: 'gold', t: -i * .05, k: .62 }); };
  function effects(dt) {
    shake *= Math.exp(-9 * dt); if (shake < .3) shake = 0;
    for (const b of bits) { b.t -= dt; if (b.k === 'ring' || b.k === 'glint' || b.k === 'zap') continue; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'puff') { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; } else { b.vy += (b.k === 'star' ? 260 : 900) * dt; b.a += b.va * dt; } } bits = bits.filter(b => b.t > 0);
    for (const w of words) { w.t -= dt; w.y -= 26 * dt; } words = words.filter(w => w.t > 0); for (const f of fly) { f.t += dt * (f.txt ? 1.300 : 1.900); if (f.t >= 1 && f.to === 'gold' && Math.random() < .5) Sound.play('coin'); } fly = fly.filter(f => f.t < 1); for (const s of splats) s.t += dt; splats = splats.filter(s => s.t < 4.200);
  }
  const starPath = (x, y, r, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, w = a + i * Math.PI / 5; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.closePath(); };
  function drawEffects() {
    for (const b of bits) {
      if (b.k === 'puff') { const q = b.t / b.T; g.globalAlpha = q * .75; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, (26 - q * 14) * b.s, 0, TAU); g.fill(); }
      else if (b.k === 'ring') { const q = 1 - b.t / b.T; g.globalAlpha = 1 - q; g.strokeStyle = '#fffdf4'; g.lineWidth = 7 * (1 - q) + 1; g.beginPath(); g.arc(b.x, b.y, b.r * (.3 + q * .8), 0, TAU); g.stroke(); }
      else if (b.k === 'zap') { const q = b.t / b.T; g.globalAlpha = Math.min(1, q * 2); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[9, 'rgba(58,60,120,.75)'], [5, '#ffe14d'], [2, '#ffffff']]) { const r = Paint.rng(b.s + Math.floor(b.t * 24)); g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); b.L.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); const [a, d] = b.L[i - 1]; for (let j = 1; j < 5; j++) g.lineTo(mix(a, x, j / 5) + (r() - .5) * 26 * u, mix(d, y, j / 5) + (r() - .5) * 26 * u); g.lineTo(x, y); }); g.stroke(); } }
      else if (b.k === 'star') { g.globalAlpha = Math.min(1, b.t * 4); g.fillStyle = '#ffd84f'; g.strokeStyle = 'rgba(58,42,48,.8)'; g.lineWidth = 1.300; starPath(b.x, b.y, b.w, b.a); g.fill(); g.stroke(); }
      else if (b.k === 'glint') { const q = Math.sin(b.t / b.T * Math.PI); g.globalAlpha = q; g.strokeStyle = '#fffdf4'; g.lineWidth = 2.500; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .3, r = 16 * q; g.moveTo(b.x, b.y); g.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } g.stroke(); }
      else { g.globalAlpha = Math.min(1, b.t * 4); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 2, b.w, b.w * .8); g.restore(); }
    } g.globalAlpha = 1;
  }
  function drawWords() {
    g.textAlign = 'center'; g.lineJoin = 'round'; for (const w of words) { const a = w.T - w.t, p = a < .12 ? .6 + a / .12 * .55 : a < .2 ? 1.150 - (a - .12) / .08 * .15 : 1; g.globalAlpha = Math.min(1, w.t * 4); g.font = `${w.big * p}px "Caveat Brush",cursive`; g.lineWidth = Math.max(4, w.big * .2); g.strokeStyle = 'rgba(58,36,32,.92)'; g.strokeText(w.s, w.x, w.y); g.fillStyle = w.c; g.fillText(w.s, w.x, w.y); }
    for (const f of fly) { const r = $(f.to).getBoundingClientRect(), ax = f.to === 'gold' ? r.left + 15 : r.left + r.width * .6, ay = r.top + r.height / 2, q = f.t < 0 ? 0 : ease(f.t), x = mix(f.x, ax, q) + Math.sin(q * Math.PI) * 34, y = mix(f.y, ay, q); if (f.txt) { g.globalAlpha = f.t > .8 ? (1 - f.t) * 5 : 1; g.font = '25px "Caveat Brush",cursive'; g.lineWidth = 5; g.strokeStyle = 'rgba(58,36,32,.92)'; const X = clamp(x, 60, W - 60); g.strokeText(f.txt, X, y); g.fillStyle = f.c; g.fillText(f.txt, X, y); } else spr(g, f.s, x, y, f.k); } g.globalAlpha = 1;
  }

  // ---- the field
  const shadow = (x, d, r, a = .22) => { const [X, Y, s] = P(x, d); g.fillStyle = `rgba(52,40,64,${a})`; g.beginPath(); g.ellipse(X, Y, r * s, r * .32 * s, 0, 0, TAU); g.fill(); };
  function dizzy(x, y, s, r) { for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3; g.fillStyle = '#ffd84f'; g.strokeStyle = 'rgba(58,42,48,.8)'; g.lineWidth = 1.200; starPath(x + Math.cos(a) * r * s, y + Math.sin(a) * r * .3 * s, 5.500 * s, a); g.fill(); g.stroke(); } }
  // one enemy at its place; q: size, a: turn, for those who fly away
  function body(e, X, Y, s, a = 0) {
    const f = e.dir || 1, hit = e.flash > 0 ? 1.120 : 1;
    if (e.k === 'wolf') { const r = e.stun > 0 || a ? 0 : Math.sin(e.t * 15) * .13; spr(g, Art.wolf(zp * 1.200), X, Y - Math.abs(Math.sin(e.t * 15)) * 5 * s, .72 * s * hit, a + r * f, f, 1); }
    else if (e.k === 'troll') { const w = Math.sin(e.t * 4.500); spr(g, Art.troll(zp * 1.300), X, Y - Math.abs(w) * 3 * s, .84 * s * hit, a + (e.stun > 0 ? 0 : w * .07) + (e.bash > 0 ? .2 : 0)); }
    else if (e.fly) { const t = e.k === 'drachin' ? 1 : 0, k = (t ? 1.220 : .8) * s * hit, y = Y - L.high(e) * s, w = Math.sin(e.t * (e.stun > 0 ? 2 : 8)), ex = e.flash > 0 || a ? 'au' : e.spit > 0 || e.cool < .45 ? 'spuck' : 'ok'; g.save(); g.translate(X, y); g.rotate(a + Math.sin(e.t * 1.700) * .06); for (const d of [-1, 1]) spr(g, Art.wing(t, zp * 1.200), d * 17 * k, -12 * k, k, w * .34 * d, d, .8 + w * .22); spr(g, Art.dragon(t, ex, zp * 1.200), 0, w * -3 * k, k); g.restore(); }
    else if (e.k === 'bruder') { const k = .6 * s, m = rival(), hy = Y - 226 * k, up = e.lift || 0, w = Math.sin(e.t * 3) * .03, bx = X; g.save(); g.translate(X, Y); g.rotate(a + w); g.translate(-X, -Y); spr(g, Art.feet(m, zp), X, Y - 8 * k, k); const hx = 40 * k, yy = hy - (30 + up * 40) * k; if (e.cool < 1.200) spr(g, Art.rock(1.500), bx, yy - 14 * k, k * 1.700); Art.cyclops(g, { x: bx, y: hy, k, m, z: zp, hands: [[bx - hx, yy], [bx + hx, yy]], mouth: e.flash > 0 ? 'oh' : up > .5 ? 'zerr' : m < 0 ? 'fies' : 'ok', px: clamp(-e.x / 160, -.8, .8), py: .7, lid: m < 0 ? .2 : .05, blink: 0, sq: hit }); g.restore(); }
    else { const king = e.k === 'koenig', k = (king ? 1.260 : .75) * s, A = Art.person(e.k, zp), i = a || e.flash > 0 ? Art.STEPS : e.stun > 0 || e.st === 'wall' ? 0 : Math.floor(e.t * (e.v || 40) * (king ? .3 : .27)) % Art.STEPS, w = e.bash > 0 ? .3 : 0; g.save(); g.translate(X, Y); g.rotate(a + w * f); if (e.carry && !a) { const c = e.carry; if (c.k === 'schaf') spr(g, Art.sheep(0, zp * 1.200), 0, -76 * s, .78 * s, .1); else spr(g, Art.person(c.k, zp)[Art.STEPS], 30 * s * f, -72 * s + Math.sin(T * 14) * 2 * s, .68 * s, -Math.PI / 2 * f, f, 1); } spr(g, A[i], 0, 0, k * hit, 0, f, 1); if (e.shield) { const n = e.shield; spr(g, Art.shield(king ? 2 : 1, 1.500), 5 * k * f, -31 * k, k * (king ? .95 : .92), Math.sin(e.t * 6) * .05); if (!king && n < 3) { g.strokeStyle = 'rgba(40,26,30,.9)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(-10 * k, -48 * k); g.lineTo(-1 * k, -36 * k); g.lineTo(-7 * k, -24 * k); if (n < 2) { g.moveTo(16 * k, -44 * k); g.lineTo(8 * k, -34 * k); g.lineTo(17 * k, -20 * k); } g.stroke(); } } g.restore(); }
  }
  function drawFoe(e) {
    if (e.st === 'gone') {
      const q = e.gt / 1.050; if (q >= 1) return; const h = 0, [x, y, s] = P(e.x, e.d, h); if (e.back) { const X = x + e.gvx * .5 * e.gt * u, Y = y - Math.sin(q * Math.PI * .72) * 190 * u + q * q * (H - y + 190); g.globalAlpha = 1; body(e, X, Y, s * (1 + q * 1.300), e.gt * 11 * Math.sign(e.gvx || 1)); }
      else { const t = Math.min(1, q * 1.150), X = x + e.gvx * .4 * e.gt * u, Y = mix(y, top - 34 * u, t) - Math.sin(t * Math.PI) * 60 * u; if (t < 1) body(e, X, Y, s * mix(1, .16, t), e.gt * 13 * Math.sign(e.gvx || 1)); else if (!e.glint) { e.glint = 1; bits.push({ k: 'glint', x: X, y: Y, t: .4, T: .4 }); } } return;
    }
    let [x, y, s] = P(e.x, e.d); if (e.fear > 0 && !still) x += Math.sin(T * 55) * 1.800; g.globalAlpha = clamp((L.D + 60 - e.d) / 40, 0, 1); shadow(e.x, e.d, e.fly ? e.r * .8 : e.r * .85, e.fly ? .15 : .22); body(e, x, y, s); g.globalAlpha = 1; const K = L.FOE[e.k], hy = y - (e.fly ? L.high(e) + e.r * 1.900 : e.k === 'koenig' ? 126 : e.k === 'bruder' ? 214 : e.k === 'troll' ? 110 : e.k === 'wolf' ? 52 : 78) * s;
    if (e.mess > 0) spr(g, Art.tomato(e.id % 3 | 0, 2), x, y - (e.fly ? L.high(e) + e.r : K.h * 1.500) * s, .34 * s); else if (e.fear > 0) { g.font = `${30 * Math.max(.8, s)}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(58,36,32,.92)'; g.strokeText('!!', x, hy + 4); g.fillStyle = '#d8f2ff'; g.fillText('!!', x, hy + 4); }
    if (e.stun > 0 && e.wool) { const r = e.r * 1.150 * s, m = y - (e.fly ? L.high(e) : K.h * .8) * s; for (const [w, c] of [[6.500, '#3a2a30'], [4, '#f08ab4']]) { g.strokeStyle = c; g.lineWidth = w * s; g.lineCap = 'round'; g.beginPath(); for (let i = -2; i < 3; i++) { g.moveTo(x - r, m + i * 9 * s); g.quadraticCurveTo(x, m + (i * 9 + 9) * s, x + r, m + (i * 9 - 3) * s); } g.stroke(); } dizzy(x, hy, s, 16); }
    else if (e.stun > 0) { g.fillStyle = 'rgba(150,214,240,.36)'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.500; const r = e.r * 1.250 * s, m = y - (e.fly ? L.high(e) : K.h) * s; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * TAU / 6 + .5) * r, m + Math.sin(i * TAU / 6 + .5) * r * 1.500); g.closePath(); g.fill(); g.stroke(); dizzy(x, hy, s, 16); }
    if (e.max > 1.500 && e.hp < e.max || K.boss) { const w = (K.boss ? 70 : 34) * s, q = clamp(e.hp / e.max, 0, 1), h = Math.max(3.500, 5 * s); g.fillStyle = '#453026'; g.fillRect(x - w / 2 - 1.500, hy - 1.500, w + 3, h + 3); g.fillStyle = '#f4ead6'; g.fillRect(x - w / 2, hy, w, h); g.fillStyle = '#c0392f'; g.fillRect(x - w / 2, hy, w * q, h); }
  }
  function drawFolk(f, warn) {
    if (f.st === 'held') return; const sheep = f.k === 'schaf', dir = f.home ? (f.x > 0 ? -1 : 1) : Math.sign(f.vx) || 1; let [x, y, s] = P(f.x, f.d); shadow(f.x, f.d, 14); let a = 0, i = Math.floor(f.t * (f.flee ? 26 : f.scare > 0 ? 20 : 11)) % Art.STEPS, jump = f.hop > 0 ? Math.sin(f.hop / .55 * Math.PI) * 38 * s : 0;
    if (f.st === 'air') { const q = f.at / .75; jump = Math.sin(q * Math.PI) * 74 * s; a = q * TAU * 1.750 * dir; i = Art.STEPS; } if (f.st === 'dizzy') { a = -Math.PI / 2 * dir * (1 - clamp((f.at - 1.700) / .5, 0, 1)); i = Art.STEPS; }
    const mid = (sheep ? 17 : 30) * s; g.save(); g.translate(x, y - jump - mid * (f.st === 'dizzy' ? .4 : 1)); g.rotate(a); if (sheep) spr(g, Art.sheep(f.st === 'walk' ? 0 : 1, zp * 1.200), 0, mid - (f.st === 'walk' ? Math.abs(Math.sin(f.t * 8)) * 3 * s : 0), .8 * s, f.st === 'walk' ? Math.sin(f.t * 8) * .05 : 0, dir, 1); else spr(g, Art.person(f.k, zp)[i], 0, mid, .71 * s, 0, dir, 1); g.restore(); if (f.st === 'dizzy') dizzy(x, y - 34 * s, s, 14); if (f.throwT > 0) f.hop = Math.max(f.hop, .12);
    if (warn) { const Y = y - (sheep ? 50 : 84) * s - Math.abs(Math.sin(T * 9)) * 5; g.font = `${34 * Math.max(.75, s)}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#fffdf6'; g.strokeText('!', x, Y); g.fillStyle = '#c0392f'; g.fillText('!', x, Y); }
  }
  // those who fight along: a blue circle at their feet, helmets on, kitchen tools in hand
  function drawCrew(c) {
    const [x, y, s] = P(c.x, c.d), lying = c.st === 'dizzy', jump = c.hop > 0 ? -Math.sin(c.hop / .5 * Math.PI) : 0; g.globalAlpha = c.d < 12 ? clamp(c.d / 12, 0, 1) : 1; g.strokeStyle = 'rgba(255,253,246,.9)'; g.lineWidth = 5 * s; g.beginPath(); g.ellipse(x, y, 20 * s, 7.500 * s, 0, 0, TAU); g.stroke(); g.strokeStyle = '#3d66ad'; g.lineWidth = 2.800 * s; g.stroke(); shadow(c.x, c.d, 15);
    const A = Art.person(c.k, zp), i = lying ? Art.STEPS : c.go > 0 ? Math.floor(c.t * 14) % Art.STEPS : 0, sw = c.swing > 0 ? Math.sin(c.swing / .26 * Math.PI) * .5 : 0; g.save(); g.translate(x, y); g.rotate(lying ? -Math.PI / 2 * c.dir * Math.min(1, c.at * 5) : sw * c.dir); spr(g, A[i], 0, 0, .73 * s, 0, c.dir, 1 + jump * .38); g.restore(); if (lying) dizzy(x, y - 30 * s, s, 14); else if (c.hp < c.max && c.st === 'fight') { const w = 30 * s, h = 4 * s, Y = y - 80 * s; g.fillStyle = '#453026'; g.fillRect(x - w / 2 - 1, Y - 1, w + 2, h + 2); g.fillStyle = '#4f8fd8'; g.fillRect(x - w / 2, Y, w * c.hp / c.max, h); } g.globalAlpha = 1;
  }
  // the ball on its band. Two strings lead from the fists to the ball.
  function ballAt() { const b = F && F.ball; if (b && b.st === 'out') { const [x, y, s] = P(b.x, b.d, 18); return { x, y, s, out: true }; } const [x, y] = home(); if (drag && !drag.fly && !drag.dead) return { x: x + drag.vx, y: y + drag.vy, s: u, pull: drag.a }; return { x: x + Z.bx, y: y + Z.by, s: u }; }
  function hands(B) { const [x, y] = home(), out = B.out && F ? F.ball.ax : 0, sx = clamp(out * .34 * u, -60 * kc, 60 * kc), p = B.pull || 0, tr = p > .85 && !still ? Math.sin(T * 60) * 1.500 : 0, lx = B.pull ? clamp(B.x - x, -40, 40) * .1 : 0; return [-1, 1].map(d => [x + d * (66 - p * 7) * kc + sx + lx + tr, y + 3 * kc + p * 10 * kc + (B.out ? 7 * kc : 0)]); }
  function band(B, H2) {
    const c = BAND[S.up.reach] || BAND[0], len = Math.hypot(B.x - cx, B.y - home()[1]), th = clamp(8 - len / 90, 3, 7) * kc, slack = B.out && F.ball.vd < 0 ? Math.sin(T * 38) * clamp(len * .06, 0, 16) : 0, end = B.out ? .55 : 1; g.lineCap = 'round';
    for (const [w, col] of [[th + 3.200, '#3a2a30'], [th, c]]) for (const i of [0, 1]) { const [x, y] = H2[i], mx = (x + B.x) / 2 + slack * (i ? 1 : -1), my = (y + B.y) / 2 + (B.pull || B.out ? 0 : 9 * kc); g.strokeStyle = col; g.lineWidth = w * mix(1, end, .5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, B.x + (i ? 1 : -1) * 6 * B.s, B.y); g.stroke(); }
  }
  let trail = [];
  function drawBall(B) {
    const b = F && F.ball, r = B.out ? b.r : F ? F.st.r : 15, k = r / 14 * B.s, kind = B.out ? b.kind : L.usable(S), sp = B.out ? Math.hypot(b.vx, b.vd) : 0, st = clamp(sp / 6000, 0, .18), a = B.out ? Math.atan2(-b.vd * .7, b.vx) : 0;
    if (B.out && !still) { trail.push({ x: B.x, y: B.y, r: 13 * k }); if (trail.length > 9) trail.shift(); trail.forEach((t, i) => { g.globalAlpha = i / trail.length * .3; g.fillStyle = kind === 'glut' ? '#ff9a3d' : kind === 'eis' ? '#d8f2ff' : kind === 'blitz' || kind === 'sonne' ? '#ffe98a' : kind === 'schatten' ? '#8a5cc8' : '#fffdf4'; g.beginPath(); g.arc(t.x, t.y, t.r * (.4 + i / trail.length * .6), 0, TAU); g.fill(); }); g.globalAlpha = 1; } else trail = [];
    g.save(); g.translate(B.x, B.y); g.rotate(a); g.scale(1 + st, 1 - st * .8); g.rotate(-a + (B.out ? b.t * (kind === 'schatten' ? .01 : 9) : B.pull ? drag.vx * .01 : Z.bx * .01)); spr(g, Art.ball(kind, za), 0, 0, k); g.restore(); if ((kind === 'glut' || B.out && L.tier(S.karma) < -3) && B.out && Math.random() < .6) puff(B.x, B.y, .3 * B.s, '#ffb347', 30);
  }
  // dotted line: where the ball will go
  function dirOf() { const x = -drag.vx / u, d = drag.vy / (u * L.slope()), n = Math.hypot(x, d) || 1; return [x / n, d / n]; }
  function preview() {
    if (!drag || drag.fly || drag.dead || drag.a < .16 || !F) return null; const [dx, dd] = dirOf(), A = F.st.reach * drag.a, lim = F.st.aim, n = 26, pts = []; for (let i = 1; i <= n; i++) pts.push(P(dx * A * i / n, dd * A * i / n, 18)); const off = T * 1.600 % 1;
    for (let i = 0; i < n * lim - 1; i++) { const a = pts[i], b = pts[i + 1], x = mix(a[0], b[0], off), y = mix(a[1], b[1], off), q = 1 - (i + off) / (n * lim); g.globalAlpha = Math.min(1, .35 + q); g.fillStyle = '#3a2a30'; g.beginPath(); g.arc(x, y, 5.600 * a[2], 0, TAU); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(x, y, 3.900 * a[2], 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (S.up.aim > 2) { const e = pts[n - 1]; g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(e[0], e[1], (F.st.r + 5) * e[2], 0, TAU); g.stroke(); g.setLineDash([]); } return pts;
  }
  const inWay = (f, pts) => { if (!pts || f.st !== 'walk' || f.flee || !L.BALLS[L.usable(S)].hurt) return false; const [x, y, s] = P(f.x, f.d, f.k === 'schaf' ? 17 : 32); return pts.some(p => Math.hypot(p[0] - x, p[1] - y) < (13 + F.st.r) * s); };
  // trees at the sides, more of them on wide screens
  const TREES = (() => { const r = Paint.rng(77), L2 = []; for (let i = 0; i < 26; i++) L2.push({ d: 90 + i * 30 + r() * 20, s: i % 2 ? 1 : -1, q: r(), v: r() < .5 ? 0 : 1, k: .62 + r() * .25, hay: r() < .16 }); return L2; })();
  function scenery() { const hw = L.view.hw, o = []; for (const t of TREES) { const e = hw / L.size(t.d); let x; if (hw > 260) x = 300 + t.q * Math.max(0, e - 300); else { if (t.q > .5) continue; x = e + 6 - t.q * 26; } o.push({ d: t.d, draw: () => { const [X, Y, s] = P(x * t.s, t.d); if (X < -70 || X > W + 70) return; shadow(x * t.s, t.d, t.hay ? 26 : 22); if (t.hay) spr(g, Art.hay(1.500), X, Y, .8 * s); else spr(g, Art.tree(Art.theme(S.day), t.v, 1.500), X, Y, t.k * s, still ? 0 : Math.sin(T * .9 + t.d) * .012); } }); } return o; }

  function drawField() {
    const Lb = land(), th = Art.theme(S.day); g.drawImage(Lb.c, -3, -3, W + 6, H + 6); const k = S.karma; if (Math.abs(k) > 25) { const q = g.createLinearGradient(0, 0, 0, base); const a = Math.min(.55, Math.abs(k) / 780); q.addColorStop(0, k < 0 ? `rgba(120,16,40,${a})` : `rgba(255,226,130,${a})`); q.addColorStop(1, k < 0 ? `rgba(90,20,50,${a * .4})` : 'rgba(255,236,170,0)'); g.fillStyle = q; g.fillRect(-9, -9, W + 18, base + 20); }
    const list = scenery(), wood = Art.forest(W, u, th, zl()); list.push({ d: 902, draw: () => g.drawImage(wood.c, -2, top + 3 * u - wood.y, W + 4, wood.h) }); const pts = phase === 'play' ? preview() : null, B = ballAt();
    if (F) { for (const e of F.foes) list.push({ d: e.st === 'gone' ? e.back ? -1 : 960 : e.d, draw: () => drawFoe(e) }); for (const f of F.folk) list.push({ d: f.d + .1, draw: () => drawFolk(f, inWay(f, pts)) }); for (const c of F.crew) list.push({ d: c.d, draw: () => drawCrew(c) }); for (const s of F.shots) list.push({ d: s.d, draw: () => { const [x, y, q] = P(s.x, s.d, s.h); shadow(s.x, s.d, s.r * .8, .16); spr(g, s.k === 'fels' ? Art.rock(1.500) : Art.fireball(1.500), x, y, (s.k === 'fels' ? 1 : 1.050) * q, s.k === 'fels' ? s.t * 5 : Math.PI + Math.atan2(-s.vx * .4, -s.vd)); if (s.k !== 'fels' && Math.random() < .3) puff(x, y, .25 * q, '#ffb347', 20); } });
      if (F.ball.st === 'out') { shadow(F.ball.x, F.ball.d, F.st.r); } }
    list.sort((a, b) => b.d - a.d); const flyAway = list.filter(o => o.d === 960), front = list.filter(o => o.d === -1); for (const o of list) if (o.d !== 960 && o.d !== -1) o.draw();
    if (F) for (const o of F.toss) { const [x0, y0, q0] = P(o.x, o.d, 44), [x1, y1] = P(o.e.x, o.e.d, L.high(o.e) * 1.200); spr(g, Art.fruit(1.500), mix(x0, x1, o.t), mix(y0, y1, o.t) - Math.sin(o.t * Math.PI) * 46 * q0, .75 * q0, o.t * 9); }
    for (const o of flyAway) o.draw(); if (F) for (const a of F.arrows) { const [x0, y0] = guard(a.s), [x1, y1] = P(a.e.x, a.e.d, L.high(a.e)), q = a.t, X = q => mix(x0, x1, q), Y = q => mix(y0 - 30, y1, q) - Math.sin(q * Math.PI) * 50; if (a.fire) { spr(g, Art.fireball(1.500), X(q), Y(q), .42 * kc, Math.PI / 2 + Math.atan2(Y(q) - Y(Math.max(0, q - .1)), X(q) - X(Math.max(0, q - .1)))); if (Math.random() < .5) puff(X(q), Y(q), .2, '#ffb347', 20); } g.strokeStyle = '#3a2a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(Math.max(0, q - .1)), Y(Math.max(0, q - .1))); g.lineTo(X(q), Y(q)); g.stroke(); } return { B, front };
  }
  const hang = () => { const t = L.tier(S.karma); if (t) { const d = Art.deco(W, kc, t, zl()); g.drawImage(d.c, -3, base - 1 * kc, W + 6, d.h); } };
  // the houses behind him step back a little
  function haze() { const q = g.createLinearGradient(0, base + 30 * kc, 0, H); q.addColorStop(0, 'rgba(255,244,222,0)'); q.addColorStop(.3, 'rgba(255,244,222,.42)'); q.addColorStop(1, 'rgba(255,244,222,.3)'); g.fillStyle = q; g.fillRect(-9, base + 30 * kc, W + 18, H); }
  const guard = s => [cx + s * Math.min(W * .36, 176 * kc), base + 10 * kc];
  function drawCity(B, front) {
    const w = Art.wall(W, kc, wallDm(), zl()), t1 = Art.town(W, H - base - 6 * kc, kc, false, zl()), t2 = Art.town(W, 112 * kc, kc, true, zl()), tier = L.tier(S.karma); if (tier > 1 && phase !== 'title') for (const s of [-1, 1]) { if (tier < 3 && s > 0) continue; const [x, y] = guard(s), on = F && F.arrows.some(a => a.s === s && a.t < .3); spr(g, Art.person('wache', zp)[0], x, y, .72 * kc, on ? -.12 * -s : 0, -s, 1); }
    g.drawImage(w.c, -3, base - 20 * kc, W + 6, w.h); hang(); g.drawImage(t1.c, -3, base + 12 * kc, W + 6, t1.h); haze();
    const y = headY(), H2 = hands(B), m = tier, look = Z.look > 0; drawBand(B, H2, m, y, look); g.drawImage(t2.c, -3, H - belt * .72 - 100 * kc, W + 6, t2.h); for (const o of front) o.draw();
  }
  function drawBand(B, H2, m, y, look) {
    const p = B.pull || 0, bob = still ? 0 : Math.sin(T * 2.200) * 1.500 * kc, mouth = Z.faceT > 0 ? Z.face : p > .5 ? 'zerr' : B.out ? m < 0 ? 'fies' : 'ok' : m < 0 ? 'fies' : m > 1 ? 'froh' : 'ok';
    // a flying ball is in front of the field but behind the fists, a pulled one in front of the face
    if (B.out) { band(B, H2); drawBall(B); }
    if (m > 3) { g.save(); g.translate(cx, y - 84 * kc + bob); g.strokeStyle = 'rgba(58,42,48,.85)'; g.lineWidth = 9 * kc; g.beginPath(); g.ellipse(0, 0, 34 * kc, 9 * kc, 0, 0, TAU); g.stroke(); g.strokeStyle = '#f3c94f'; g.lineWidth = 5.500 * kc; g.stroke(); g.restore(); } if (m < -2 && Math.random() < .05 * -m && !still) puff(cx + rnd(-8, 8) * kc, y + 24 * kc, .35 * kc, '#7a6a74', 26);
    Art.cyclops(g, { x: cx + Z.tilt * 30 * kc, y: y + bob + p * 5 * kc, k: kc, m, z: za, hands: H2, mouth, px: Z.px, py: Z.py, lid: look ? 0 : p > .4 ? .24 : m < 0 ? .2 : .05, blink: Z.blink, brow: Z.faceT > 0 && Z.face === 'oh' ? -1 : p > .4 ? 1 : 0, tilt: Z.tilt, sq: Z.sq, breath: still ? 0 : Math.sin(T * 2.200) * .008, sweat: p > .9 ? T * 2 % 1 : 0, wide: Z.faceT > 0 && Z.face === 'oh' }); if (!B.out) { band(B, H2); drawBall(B); }
  }
  // the look of the eye, painted over everything
  function drawLook() {
    if (Z.look <= 0) return; const q = 1 - Z.look / 1.100, y = headY() - 10 * kc, a = Math.min(1, Z.look * 3);
    if (Z.kind === 'boese') { const s = mix(-.62, .62, ease(clamp(q * 1.250, 0, 1))), ex = cx + s * Math.max(W, 420) * .8, ey = top - 10; g.globalAlpha = a; for (const [w, c] of [[34, 'rgba(192,40,40,.35)'], [19, '#e0402f'], [8, '#ffe9a8']]) { g.strokeStyle = c; g.lineWidth = w * kc * (1 + Math.sin(T * 60) * .1); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, y); g.lineTo(ex, ey); g.stroke(); } if (Math.random() < .8) puff(mix(cx, ex, rnd(.4, 1)), mix(y, ey, rnd(.4, 1)), .7, '#ffb347', 60); shake = Math.max(shake, 6); }
    else for (let i = 0; i < 4; i++) { const r = (q * 1.500 - i * .16) * Math.max(W, H) * .8; if (r <= 0) continue; g.globalAlpha = a * .7; g.strokeStyle = Z.kind === 'gut' ? ['#ffe27a', '#fffdf4'][i % 2] : ['#a8dcf0', '#fffdf4'][i % 2]; g.lineWidth = 13 * (1 - q) + 3; g.beginPath(); g.arc(cx, y, r, Math.PI * 1.050, Math.PI * 1.950); g.stroke(); } g.globalAlpha = 1;
  }
  function drawSplats() { for (const o of splats) { const q = Math.min(1, o.t / .09); g.globalAlpha = clamp((4.200 - o.t) / 1.200, 0, 1); spr(g, Art.tomato(o.v, 2), o.x, o.y + Math.max(0, o.t - .7) * 8, o.r / 44 * (q < 1 ? .4 + q * .75 : 1), o.a); } g.globalAlpha = 1; }
  function drawFall() { if (F && F.over < 0) { g.fillStyle = `rgba(60,24,30,${Math.min(.35, F.rest * .3)})`; g.fillRect(-20, -20, W + 40, H + 40); } }

  // ---- the title: he plays with his ball
  const tb = { t: 0 };
  function titleBall() { const q = tb.t % 1.500 / 1.500, h = Math.sin(q * Math.PI); return { x: cx + Math.sin(tb.t * 1.300) * 60 * kc * h, y: home()[1] - h * Math.min(150 * kc, home()[1] - 60), s: u * mix(1.250, .9, h), title: true, h }; }
  function drawTitle() { const Lb = land(); g.drawImage(Lb.c, -3, -3, W + 6, H + 6); const wood = Art.forest(W, u, Art.theme(S.day), zl()); g.drawImage(wood.c, -2, top + 3 * u - wood.y, W + 4, wood.h); const x = ((T * 34) % (W + 260)) - 130; for (const o of scenery().sort((a, b) => b.d - a.d)) o.draw(); spr(g, Art.wing(0, 1.500), x - 8, top - 8, .42, -.2 + Math.sin(T * 7) * .3, -1, 1); spr(g, Art.wing(0, 1.500), x + 8, top - 8, .42, .2 - Math.sin(T * 7) * .3, 1, 1); spr(g, Art.dragon(0, 'ok', 1.500), x, top - 4 + Math.sin(T * 7) * 2, .42);
    const B = titleBall(); Z.px = clamp((B.x - cx) / (70 * kc), -1, 1); Z.py = clamp(-.2 - B.h, -1, 1); const w = Art.wall(W, kc, 0, zl()), t1 = Art.town(W, H - base - 6 * kc, kc, false, zl()), t2 = Art.town(W, 112 * kc, kc, true, zl()); g.drawImage(w.c, -3, base - 20 * kc, W + 6, w.h); hang(); g.drawImage(t1.c, -3, base + 12 * kc, W + 6, t1.h); haze(); if (tb.t % 1.500 < tb.l) { Z.sq = .93; } tb.l = tb.t % 1.500; drawBand(B, hands(B), L.tier(S.karma), headY(), false); g.drawImage(t2.c, -3, H - 104 * kc, W + 6, t2.h); }

  // ---- the finger that shows how
  let shown = false; function finger() {
    const e = $('finger'), on = phase === 'play' && S.day === 1 && F && F.throws < 2 && !drag && F.ball.st === 'home' && F.t > .6; if (!on) { if (shown) { shown = false; e.hidden = true; } return; } const s = Art.hand(3), k = clamp(W / 420, .9, 1.200); if (!shown) { shown = true; e.hidden = false; e.style.width = s.w * k + 'px'; }
    const q = still ? .6 : (T * .62) % 1, p = q < .15 ? 0 : q < .65 ? ease((q - .15) / .5) : 1, [x, y] = home(), f = F.foes.find(o => o.st !== 'gone'), a = f ? clamp((P(f.x, f.d)[0] - x) / 200, -.5, .5) : 0; e.style.opacity = q > .85 ? (1 - q) / .15 : q < .1 ? q * 10 : 1; e.style.transform = `translate(${(x + s.x * k - a * p * 100 * kc).toFixed(1)}px,${(y + s.y * k + p * 100 * kc).toFixed(1)}px)`;
  }

  // ---- one frame
  function cyclopsMoves(dt) {
    const [hx, hy] = home(); Z.vx += (-Z.bx * 420 - Z.vx * 7) * dt; Z.vy += (-Z.by * 420 - Z.vy * 7) * dt; Z.bx += Z.vx * dt; Z.by += Z.vy * dt; if (!F || F.ball.st === 'out') Z.bx = Z.by = Z.vx = Z.vy = 0; Z.sq += (1 - Z.sq) * Math.min(1, dt * 10); Z.faceT = Math.max(0, Z.faceT - dt); Z.look = Math.max(0, Z.look - dt);
    Z.blinkT -= dt; if (Z.blinkT < 0) Z.blinkT = rnd(2, 5); Z.blink = Z.blinkT < .14 ? Math.sin((1 - Z.blinkT / .14) * Math.PI) : 0; if (phase === 'title') { Z.tilt = Math.sin(T * 1.300) * .04; return; }
    const B = ballAt(); let ax = B.x, ay = B.y; if (!B.out && !B.pull && F) { const e = F.foes.filter(e => e.st !== 'gone').sort((a, b) => a.d - b.d)[0]; if (e) [ax, ay] = P(e.x, e.d); } const dx = ax - hx, dy = ay - headY() + 10 * kc, n = Math.max(60 * kc, Math.hypot(dx, dy)); Z.px += (dx / n - Z.px) * Math.min(1, dt * 14); Z.py += (dy / n - Z.py) * Math.min(1, dt * 14); const t = B.out ? clamp(F.ball.ax / 700 + F.ball.x / 5200, -.22, .22) : B.pull ? clamp((B.x - hx) / 900, -.12, .12) : 0; Z.tilt += (t - Z.tilt) * Math.min(1, dt * 9);
  }
  function rules(dt) {
    const f = slow > 0 ? .28 : 1; slow = Math.max(0, slow - dt); const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) { L.step(F, dt / n * f); for (const e of F.ev) if (e.x !== undefined && e.t !== 'karma') { const p = P(e.x, e.d || 0, 40); lastX = p[0]; lastY = p[1]; } events(); if (phase !== 'play') return; }
    // lessons, one after the other
    if (F.over === 0) { const near = k => F.foes.some(e => e.k === k && e.st !== 'gone' && e.d < 780); if (F.day >= 2 && F.t > 4 && (S.seen.yank || 0) < 1) { S.seen.yank = 1; hint(tx('hYank'), 7); } if (near('schild')) once('shield', tx('hShield'), 7); else if (near('wolf')) once('wolf', tx('hWolf'), 6); else if (near('faenger')) once('catch', tx('hCatch'), 7); else if (near('troll')) once('troll', tx('hTroll'), 7); else if (near('drache')) once('dragon', tx('hDragon'), 7); if (F.day >= 3 && S.seen.shield && F.t > 18) once('steer', tx('hSteer'), 7); if (F.crew.length) once('crew', tx('hCrew'), 7); if (L.belt(S).length > 1 && F.t > 9) once('bag', tx('hBag'), 7); if (F.day > 1 && F.t > 14) once('kpath', tx('hKarma'), 7); if (F.bells && F.t > 6 && F.folk.length > 1) once('bell', tx('hBell'), 7); if (F.eye >= 100) once('eye', tx('hEye'), 8); }
    hud(); save(false); if (F.over && F.rest > (F.over > 0 ? 1.200 : 1.900) && !after) { after = true; const w = F.over > 0; ended(w); }
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = clamp((now - lastT) / 1000 || 0, 0, .05); lastT = now; if (Platform.paused) return; draw(dt);
  }
  function draw(dt) {
    if (freeze > 0) { freeze -= dt; dt *= .06; } T += dt; tb.t += dt; effects(dt); if (hintT > 0 && hintT < 90) { hintT -= dt; if (hintT <= 0) hint('', 0); }
    if (phase === 'play' && F && $('veil').hidden) rules(dt); cyclopsMoves(dt); if (phase !== 'title' && !F) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); if (shake > .3 && !still) g.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5); if (phase === 'title') drawTitle(); else { const { B, front } = drawField(); drawCity(B, front); drawLook(); drawSplats(); drawFall(); } drawEffects(); drawWords(); finger();
  }

  // ---- input: pull anywhere on the picture. While the ball flies a tap snaps it back and a drag bends its way.
  function pull() { let x = drag.x - drag.x0, y = drag.y - drag.y0; const n = Math.hypot(x, y), M = maxPull(); drag.up = y < n * .1; if (n > M) { x *= M / n; y *= M / n; } const a = Math.min(1, n / M); if (!drag.up && Math.floor(a * 9) !== drag.n) { drag.n = Math.floor(a * 9); Sound.play('stretch'); } drag.vx = x; drag.vy = Math.max(-14 * kc, y); drag.a = drag.up ? 0 : a; }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); if (phase !== 'play' || !F || F.over || !$('veil').hidden || drag) return; drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, a: 0, fly: F.ball.st === 'out', far: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine without */ } });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.fly) { drag.far = Math.max(drag.far, Math.hypot(drag.x - drag.x0, drag.y - drag.y0)); if (drag.far > 12 && F) { L.steer(F, (drag.x - drag.x0) * 1.700 / u); if (Math.abs(drag.x - drag.x0) > 40) S.seen.steer = 1; } } else pull(); });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; if (d.fly) { drag = null; if (F && d.far <= 12 && performance.now() - d.t < 350) L.yank(F); return; } if (!F || F.over || d.a < .16) { drag = null; Z.bx = d.vx; Z.by = d.vy; if (d.a > .05) { Sound.play('no'); } return; } const [x, dd] = dirOf(); drag = null; L.shoot(F, x, dd, d.a); throwT = T;
  };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', () => { drag = null; });
  const useEye = () => { if (phase !== 'play' || !F || F.eye < 100 || F.over) return; Sound.wake(); const k = L.look(F); if (!k) return; Z.look = 1.100; Z.kind = k; Sound.play(k === 'gut' ? 'holy' : k === 'boese' ? 'beam' : 'freeze'); face(k === 'boese' ? 'fies' : k === 'gut' ? 'froh' : 'oh', 1.200); if (k === 'starr') say(tx('starr'), W / 2, mix(top, base, .45), 40, '#d8f2ff', 1.200); hud(); if (hintKey === tx('hEye')) hint('', 0); };
  const useBell = () => { if (phase !== 'play' || !F || !$('veil').hidden) return; Sound.wake(); if (L.ring(F)) { S.seen.bell = 1; if (hintKey === tx('hBell')) hint('', 0); hud(); } }; $('bell').onclick = useBell; addEventListener('keydown', e => { if (e.key === 'g') useBell(); });
  $('look').onclick = useEye; addEventListener('keydown', e => { if (e.key === ' ' && phase === 'play' && $('veil').hidden) { e.preventDefault(); if (F && F.ball.st === 'out') L.yank(F); else useEye(); } });
  const choose = b => { if (!b || !L.belt(S).includes(b) || phase !== 'play') return; Sound.play('tap'); S.ball = b; S.seen.bag = 1; hud(); const G = L.gun(S, b), [n, w] = tx('ball')[b]; if ((S.seen['b' + b] || 0) < 2) { S.seen['b' + b] = (S.seen['b' + b] || 0) + 1; hint(`${n}: ${Text.fill(w, num(G.fx))}`, 3); } };
  $('bag').addEventListener('click', e => { const b = e.target.closest('[data-ball]'); if (b) { Sound.wake(); choose(b.dataset.ball); } }); addEventListener('keydown', e => { const n = +e.key; if (n > 0 && $('veil').hidden) choose(L.belt(S)[n - 1]); });
  const openPath = () => { if (phase !== 'play' || !F || F.over || !$('veil').hidden) return; Sound.wake(); Sound.play('tap'); drag = null; S.seen.kpath = 1; path(); }; $('rank').onclick = openPath; $('karma').onclick = openPath;
  $('play').onclick = () => { Sound.wake(); Sound.play('go'); play(); }; $('anew').onclick = () => { Sound.wake(); sheet(`<h2>${tx('resetQ')}</h2><p>${tx('resetT')}</p><div class="two"><button data-act="close">${tx('keep')}</button><button data-act="reset">${tx('reset')}</button></div>`); };
  $('lang').onclick = () => { Sound.wake(); Sound.play('tap'); S.lang = Text.lang === 'de' ? 'en' : 'de'; Text.set(S.lang); Platform.save(S); title(); };
  $('home').onclick = () => { if (phase === 'play' && !(F && F.over)) { Sound.play('tap'); save(true); title(); } };
  const SND = on => `<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/>${on ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`; $('snd').innerHTML = SND(true); $('snd').onclick = () => { Sound.wake(); const on = Sound.toggle(); $('snd').innerHTML = SND(on); $('snd').setAttribute('aria-pressed', on); };
  $('sheet').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
    if (a === 'close') { Sound.play('tap'); $('veil').hidden = true; } if (a === 'path') { Sound.play('tap'); path(); } if (a === 'back') { Sound.play('tap'); if (phase === 'play') { $('veil').hidden = true; lastT = performance.now(); } else summary(...last); } if (a === 'tab') { Sound.play('tap'); tab = b.dataset.tab; shop(); } if (a === 'card') { Sound.play('tap'); question(); } if (a === 'shop') { Sound.play('tap'); tab = 'up'; shop(); hud(); } if (a === 'go') { Sound.play('go'); b.disabled = true; Platform.breakAd().then(play); }
    if (a === 'choose') { const w = b.dataset.w, t0 = L.tier(S.karma); if (L.choose(S, cardNow, w)) { const t = L.tier(S.karma); Sound.play(t !== t0 ? t > t0 ? 'holy' : 'thunder' : w === 'a' ? 'tame' : w === 'b' ? 'grunt' : 'coin'); save(true); hud(); tab = 'up'; if (t !== t0) sheet(`<h2>${tx('now', tx('tier')[t])}</h2><div class="who">${icon(Art.face(t, 2))}<span>${tx('tierT')[t]}</span></div><button class="main" data-act="shop">${tx('next')}</button>`); else shop(); } }
    if (a === 'buy' && L.buy(S, b.dataset.u)) { Sound.play('anvil'); save(true); hud(); shop(); } if (a === 'ball') { const k = b.dataset.b; if (S.balls.includes(k) && L.fits(S, k)) { S.ball = k; Sound.play('tap'); save(true); hud(); shop(); } } if (a === 'kup') { if (L.buyK(S, b.dataset.k)) { Sound.play(b.dataset.k === 'soeldner' ? 'coin' : 'anvil'); save(true); hud(); shop(); } else Sound.play('no'); } if (a === 'upball') { const k = b.dataset.b, had2 = S.balls.includes(k); if (L.buy(S, k)) { Sound.play(had2 ? 'anvil' : 'combo'); save(true); hud(); shop(); } else Sound.play('no'); }
    if (a === 'reset') { const l = S.lang; S = L.fresh(); if (l) S.lang = l; had = false; Platform.save(S); title(); }
  });
  addEventListener('resize', () => { clearTimeout(addEventListener.t); addEventListener.t = setTimeout(() => { layout(); if (phase !== 'title') hud(); }, 120); });
  addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (had) Platform.save(S); Sound.pause(); } else { Sound.resume(); lastT = performance.now(); } }); Platform.pause(() => { Platform.save(S); Sound.pause(); }); Platform.resume(() => { Sound.resume(); lastT = performance.now(); }); Sound.allow(Platform.audio()); Platform.onAudio(v => Sound.allow(v));

  (async () => {
    const s = await Platform.load(); if (s && s.lang) S.lang = s.lang; if (s && [1, 2, 3].includes(s.v) && s.up && Array.isArray(s.balls)) { const n = L.fresh(); if (s.v === 1) s.karma = (s.karma || 0) * 3; if (s.v < 3) { s.karma = L.stretch(s.karma || 0); s.v = 3; } S = { ...n, ...s, lv: s.lv || {}, kup: s.kup || {}, up: { ...n.up, ...s.up }, balls: s.balls.filter(b => L.BALLS[b]), boost: s.boost || {}, seen: s.seen || {}, told: s.told || [] }; if (!S.balls.includes(S.ball)) S.ball = 'stein'; had = true; }
    try { await Promise.race([Promise.all([document.fonts.load('30px "Caveat Brush"'), document.fonts.load('18px "Patrick Hand"')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* fallback fonts */ }
    Text.set(S.lang || await Platform.language() || ((navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en')); $('finger').src = Art.url(Art.hand(3)); title(); lastT = performance.now(); requestAnimationFrame(t => { Platform.firstFrame(); frame(t); Platform.ready(); });
  })();
  // for tests only
  if (location.hash === '#test') window.Test = { get S() { return S; }, set S(v) { S = v; }, get F() { return F; }, get phase() { return phase; }, L, P, play, hud, layout, title, question, shop, path, summary, home, get kc() { return kc; }, get base() { return base; }, get top() { return top; }, get u() { return u; }, Z, draw };
}
