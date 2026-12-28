'use strict';
/* Wolperlings: screens, input and animation. */
{
  const L = Logic, D = Draw, $ = q => document.querySelector(q), body = document.body, stage = $('#stage'), g = stage.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let toastT = null, S = null, B = null, opt = { lang: 'de', speed: 1, sfx: true, music: true }, busy = false, W = 0, H = 0, clock = 0, lay = null, F = null;
  // where the window stands over a big map, and where it is going
  const cam = { pos: null, to: null, at: 0, t: 0 }, look = (i, now = false) => { if (!lay || !lay.moves) return; cam.to = lay.centre(i); if (now) { lay.cam = cam.pos = cam.to; cam.to = null; } };
  // follow somebody only when he comes near the edge, so that the map does not sway with every step
  const follow = i => { if (!lay || !lay.moves) return; const [x, y] = lay.xy(i), R = lay.rect, m = Math.min(R.w, R.h) * .3; if (x < R.x + m || y < R.y + m || x > R.x + R.w - m || y > R.y + R.h - m) look(i); };
  const onView = i => { const [x, y] = lay.xy(i), R = lay.rect; return x > R.x - 6 && y > R.y - 6 && x < R.x + R.w + 6 && y < R.y + R.h + 6; };
  const mapUi = { sel: null, path: null, mover: null, hideHero: false, moved: null };

  /* ---------- icons ---------- */
  const ic = (d, f = 'currentColor') => `<svg class="i" viewBox="0 0 24 24" fill="${f}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const I = {
    hay: ic('<path d="M4 20q0-13 8-14q8 1 8 14z"/><path d="M7 14h10M12 6V2M9 7L6 3M15 7l3-4" fill="none"/>', '#f3cd58'),
    net: ic('<path d="M4 6h16l-4 13H8zM4 6l12 13M20 6L8 19M12 6v13M6 12h12" fill="none" stroke-width="1.9"/>'),
    atk: ic('<path d="M20 3l-1 6l-9 9l-4-4l9-9zM5 13l6 6M7 17l-4 4"/>', '#c9d2e6'), hp: ic('<path d="M12 21C2 14 3 5 8 5q3 0 4 3q1-3 4-3c5 0 6 9-4 16z"/>', '#ef5b72'), spd: ic('<path d="M4 5l7 7l-7 7M12 5l7 7l-7 7" fill="none" stroke-width="3"/>'),
    star: '<svg class="i" viewBox="0 0 24 24" fill="var(--sc,#ffd35c)" stroke="var(--so,#4b3524)" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3 7l7.500 .6l-5.700 4.900l1.800 7.400L12 18l-6.600 3.900l1.800-7.400L1.500 9.600L9 9z"/></svg>',
    dust: '<svg class="i" viewBox="0 0 24 24" fill="#9fd8ee" stroke="#3b6f8c" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M10 2q1.500 7 8 8.500q-6.500 1.500-8 8.500q-1.500-7-8-8.500q6.500-1.500 8-8.500zM19 14q.7 3 3.500 3.700q-2.800 .7-3.500 3.800q-.7-3-3.500-3.800q2.800-.7 3.500-3.700z"/></svg>',
    play: ic('<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4l-6 4z" fill="#fff"/>', '#3f63b5'), ok: ic('<path d="M4 13l5 6L20 5" fill="none" stroke-width="3"/>'), no: ic('<circle cx="12" cy="12" r="7" fill="none" stroke-width="2.200"/>'),
    book: ic('<path d="M12 6Q8 3 2.500 4V19Q8 18 12 21Q16 18 21.500 19V4Q16 3 12 6zM12 6V21"/>', '#fffaf0'),
    up: ic('<path d="M12 4l8 9h-5v7H9v-7H4z"/>', '#fff'), combo: '<svg class="i" viewBox="0 0 24 24" fill="#b58be0" stroke="#5b3487" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M9 3q1.300 6.700 7.500 8q-6.200 1.300-7.500 8q-1.300-6.700-7.500-8q6.200-1.300 7.500-8z"/><path d="M18 12q.8 3.700 4.300 4.500q-3.500 .8-4.300 4.500q-.8-3.700-4.300-4.500q3.500-.8 4.300-4.500z"/></svg>', pow: ic('<path d="M12 2q1 5 5 8q3 3 2 7a7.200 7 0 0 1-14 0q0-4 3-6q0 3 2 4q3-5 2-13z"/>', '#f0803c'), back: ic('<path d="M15 4l-8 8l8 8" fill="none" stroke-width="3.200"/>'), fwd: ic('<path d="M9 4l8 8l-8 8" fill="none" stroke-width="3.200"/>'), bell: ic('<path d="M12 3q6 0 6 8q0 5 3 7H3q3-2 3-7q0-8 6-8zM12 3V1.500"/><circle cx="12" cy="20.500" r="2" fill="#8a5a1c"/>', '#f3c04a'),
    crown: ic('<path d="M3 18.500L1.500 7l6 4.500L12 4l4.500 7.500l6-4.500L21 18.500z"/>', '#ffd257'), tower: ic('<path d="M6 21.500l1-11h10l1 11zM4.500 10.500V4h3.500v2h2.300V4h3.400v2H16V4h3.500v6.500z"/>', '#eeb0bd'),
    horn: ic('<path d="M2.500 6q0 13 11 13q8 0 9-10l-6-1.500q-.5 5.500-4.500 5.500q-5 0-6-8z"/><path d="M4 5q6-5 14 2" fill="none"/>', '#e9c37c'),
    root: ic('<path d="M4 21.500Q3 13 9 11.500Q14.500 10.500 14.500 6.500Q14 3 10.500 3.500Q8 4.500 9.500 7" fill="none" stroke-width="3"/><path d="M13.500 12.500q1-5 8-5q.5 7.500-8 5zM8.500 17q5-3.500 9 1q-5 4.500-9-1z"/>'), scent: ic('<path d="M3.500 9.500Q4 5.500 12 5.500Q20 5.500 20.500 9.500Q20.500 13.500 16 15.500Q12 17.500 8 15.500Q3.500 13.500 3.500 9.500z"/><ellipse cx="8.300" cy="10.800" rx="1.900" ry="1.500" fill="#fffaf0" stroke="none"/><ellipse cx="15.700" cy="10.800" rx="1.900" ry="1.500" fill="#fffaf0" stroke="none"/><path d="M12 17v2.500M12 19.500q-2.500 2.500-5.500 1M12 19.500q2.500 2.500 5.500 1" fill="none"/>'),
    paw: ic('<path d="M12 11.500q3.200 0 5 3.300q1.900 3.600-.6 5.200q-1.600 1-4.400-.1q-2.800 1.100-4.400.1q-2.500-1.600-.6-5.200q1.800-3.300 5-3.300z"/><ellipse cx="4.300" cy="11.300" rx="2" ry="2.700"/><ellipse cx="9" cy="5.800" rx="2.100" ry="3"/><ellipse cx="15" cy="5.800" rx="2.100" ry="3"/><ellipse cx="19.700" cy="11.300" rx="2" ry="2.700"/>', '#b98a5e'),
    cup: ic('<path d="M7 3h10v6q0 6-5 6.500Q7 15 7 9zM7 5H3q0 6 4.500 6.500M17 5h4q0 6-4.500 6.500M12 15.500V19M7.500 21.500h9l-1.500-2.700H9z"/>', '#f3c04a'), miss: ic('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke-width="3"/>'),
    reach: ic('<path d="M7 21.500V9q0-5 5-5h4l4 3.500l-1 2.500h-5v11.500zM12 4L10.500 1M15 4l.5-3M9.500 12h2M9.500 16h2.500"/>'),
    drain: ic('<path d="M2.500 5.500Q12 2 21.500 5.500L20.500 9.500Q19.500 16.500 17 18.500Q15.200 16 14.800 11.500Q12 10.700 9.200 11.500Q8.800 16 7 18.500Q4.500 16.500 3.500 9.500z"/><path d="M12 15.500q3.200 3.800 0 6.300q-3.200-2.500 0-6.300z"/>'), leap: ic('<path d="M12 2l6.500 7.500h-4v5h-5v-5h-4z"/><path d="M3 21.500q9-8 18 0" fill="none" stroke-width="3"/>'),
    rally: ic('<path d="M12 2.500V5M6 18q-1-12 6-13q7 1 6 13zM3.500 18h17"/><circle cx="12" cy="20.800" r="1.900"/>'), brood: ic('<circle cx="12" cy="13" r="5"/><path d="M8 10L3 6M7 13H1.500M8 16l-5 4M16 10l5-4M17 13h5.500M16 16l5 4M10 8L8 3M14 8l2-5" fill="none" stroke-width="2.200"/>'),
    burrow: ic('<path d="M3 4q9 2 9 9q-6-1-9-9zM9 3q8 3 8 11q-6-2-8-11zM15 3q7 4 6 12q-6-3-6-12zM4 20h16" />'), charge: ic('<path d="M4 20q-3-14 9-16q9 1 8 9q-4-6-9-4q-4 3-2 11z"/>'), shell: ic('<path d="M12 2l8 3v7q0 7-8 10q-8-3-8-10V5z"/>'),
    fly: ic('<path d="M2 5q12-1 20 12q-5-1-7 2q-2-3-5-1q0-3-4-3q1-3-3-4z"/>'), spit: ic('<path d="M12 2q8 10 7 14a7 7 0 0 1-14 0q-1-4 7-14z"/>'), heal: ic('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'),
    chill: ic('<path d="M12 2v20M3.5 7l17 10M20.500 7l-17 10M9 3l3 3l3-3M9 21l3-3l3 3" fill="none" stroke-width="2.400"/>'), sweep: ic('<path d="M3 17q8-15 18-9M21 8l-6-3M21 8l-4 6M4 21q9-7 14-4" fill="none" stroke-width="2.800"/>'),
    zigzag: ic('<path d="M3 18h5l5-11h7M16 3l5 4l-5 4M3 18l0 0" fill="none" stroke-width="3"/>'), venom: ic('<path d="M9 3q6 8 5.500 11.500a5.500 5.500 0 0 1-11 0Q3.500 11 9 3z"/><circle cx="18.500" cy="7" r="2.600"/><circle cx="19" cy="15" r="1.800"/>'),
    thorns: ic('<path d="M12 1.500l2.200 6.200l6-2.700l-2.700 6l6 2.200l-6 2.200l1.500 5.600H5l1.500-5.600L.5 13.200l6-2.200L3.800 5l6 2.700z"/>'), fling: ic('<path d="M21 19q0-11-13-11M12 3L6 8l6 5" fill="none" stroke-width="3"/>'),
  };

  /* ---------- clock and tweens: everything stops with the game ---------- */
  const tweens = new Set(); let last = 0, raf = 0, seen = 0;
  const tween = (ms, f) => new Promise(done => tweens.add({ t: 0, ms, f, done }));
  const wait = ms => tween(ms, () => {});
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(50, now - (last || now)); last = now; clock += dt / 1000; if (now - seen > 150) { seen = now; if (turned()) resize(); }
    for (const w of [...tweens]) { w.t += dt * (B ? opt.speed : 1); const k = Math.min(1, w.t / w.ms); w.f(k); if (k === 1) { tweens.delete(w); w.done(); } }
    paint(); score();
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;

  /* ---------- sound ---------- */
  const sfx = n => Sound.sfx(n), say = (c, late) => Sound.voice(c, late);
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => Sound.unlock(), true);      // browsers allow sound only after a touch
  // Every land has its own piece; in battle it gets faster and louder, against a giant heavier still.
  function score() {
    const n = body.dataset.screen; Sound.music(n === 'title' ? 'alp' : n === 'map' ? (S && S.biome) || 'alp' : B && B.phase !== 'end' ? B.b.biome : null, n === 'battle' && B ? B.b.boss ? 2 : 1 : 0); Sound.tick();
  }

  /* ---------- helpers ---------- */
  // The box of the picture itself counts, not the size of the window: phones report the window late when they are turned, and the picture would be stretched.
  const isFlat = () => stage.clientWidth < 60 || stage.clientHeight < 60, turned = () => !isFlat() && (stage.clientWidth !== W || stage.clientHeight !== H);
  function screen(n) { body.dataset.screen = n; toastT = null; $('#toast').classList.remove('on'); resize(); }
  function resize() {
    // While the page is hidden its frame can be flat: nothing could be drawn in there. It keeps the size it had, or a usual one, until there is room.
    const flat = isFlat(); if (flat && W) return;
    const dpr = Math.min(3, devicePixelRatio || 1); W = flat ? 360 : stage.clientWidth; H = flat ? 640 : stage.clientHeight; stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (body.dataset.screen === 'map') {
      const r = $('#land').getBoundingClientRect(), p = 10, q = $('#signs').getBoundingClientRect(), k = $('#caps').getBoundingClientRect(), z = $('#task').getBoundingClientRect(); let R = { x: r.x + p, y: r.y + p + 8, w: r.width - 2 * p, h: r.height - 2 * p - 14 }; const flip = R.w > R.h * 1.05, big = S && L.sizeAt(S.region) && S.size && S.size[0] > 7, least = big ? Math.min(W, H) < 420 ? 27 : 31 : 0;
      if (S) L.frame(S); lay = D.layout(R, flip, least, Math.max(q.height, k.height));
      // On a map that stands still the sign of the arena and the captains must not cover any tile: if it would, the map moves down
      const hid = S && !lay.moves ? S.tiles.reduce((m, _, i) => { const [a, b] = lay.xy(i), e = lay.r * .8; return Math.max(m, q.width && a - e < q.right && b - e < q.bottom ? q.bottom : 0, k.width && a + e > k.left && b - e < k.bottom ? k.bottom : 0, z.width && a + e > z.left && a - e < z.right && b - e < z.bottom ? z.bottom : 0); }, 0) : 0; if (hid) { const d = hid + 2 - R.y; lay = D.layout({ ...R, y: R.y + d, h: R.h - d }, flip, least); }
      if (S) lay.cam = cam.at === S.region && cam.pos ? lay.clamp(cam.pos) : lay.centre(S.pos); cam.at = S && S.region; cam.pos = lay.cam; cam.to = null;
    }
    if (body.dataset.screen === 'battle') {
      const A = $('#field').getBoundingClientRect(), sky = Math.max(16, Math.min(110, A.height * .17)), gw = Math.min(16, A.width * .035);
      let lh = (A.height - sky - 8) / 4, cw = (A.width - 2 * gw - 4) / L.CELLS; lh = Math.min(lh, cw * 1.5, 150); cw = Math.min(cw, lh * 1.75);
      F = { w: cw * L.CELLS, h: lh * 4, cw, lh }; F.x = A.x + (A.width - F.w) / 2; F.y = A.y + Math.max(sky, A.height - F.h - 10);
    }
  }
  function toast(m, ms = 2200) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); const me = toastT = {}; wait(ms).then(() => { if (toastT === me) e.classList.remove('on'); }); }
  function save() { if (S) Platform.save(snap()); }
  const snap = () => ({ v: 1, s: S && L.pack(S), opt: Platform.real ? { ...opt, lang: undefined } : opt });      // YouTube knows the language itself and does not want it in the save
  const stat = (i, n, low) => `<span class="${low ? 'low' : ''}">${I[i]}${n}</span>`;
  function face(c, px = 54) { return `<canvas data-c="${c.id}" width="${px * 3}" height="${px * 3}"></canvas>`; }
  const faces = new Map();
  const portrait = D.portrait;
  function paintFaces(root) {
    root.querySelectorAll('canvas[data-c]:not([data-lazy])').forEach(v => { const c = faces.get(+v.dataset.c); if (!c) return; const q = v.getContext('2d'), z = v.width; q.clearRect(0, 0, z, z); portrait(q, c, z); });
    root.querySelectorAll('canvas[data-scene]').forEach(v => { const q = v.getContext('2d'); q.setTransform(2, 0, 0, 2, 0, 0); v.dataset.what ? D.closeup(q, v.width / 2, v.height / 2, v.dataset.scene, v.dataset.what, faces.get(+v.dataset.who)) : D.scene(q, v.width / 2, v.height / 2, v.dataset.scene); });
    root.querySelectorAll('canvas[data-cap]').forEach(v => { const q = v.getContext('2d'), z = v.width, h = v.height; q.clearRect(0, 0, z, h); v.dataset.bust ? D.bust(q, v.dataset.cap, z) : D.captain(q, v.dataset.cap, z * .5, h * .96, h * .79, 1); });
    root.querySelectorAll('canvas[data-horn]').forEach(v => D.horn(v.getContext('2d'), v.width / 2, v.height / 2, v.width / 2.6));
    root.querySelectorAll('canvas[data-egg]').forEach(v => { const q = v.getContext('2d'); D.egg(q, v.width / 2, v.height * .92, v.height * .9, v.dataset.egg.split(',').map(Number), 0); });
  }
  const bust = k => `<canvas class="bust" data-cap="${k}" data-bust="1" width="84" height="84"></canvas>`, capName = c => T('cpName')[c.k], hornBit = n => n ? `<span>${I.horn} <b>+${n}</b></span>` : '';
  const might = c => `<span class="pw" title="${T('power')}">${I.pow}${typeof c === 'number' ? c : L.power(c)}</span>`;
  function card(c, cls = '', cost = true, mark = false) {
    faces.set(c.id, c); const low = c.hp * 2 <= c.max;
    return `<button class="card q${c.rare} ${cls}" data-id="${c.id}" aria-label="${nameOf(c)}, ${rankOf(c)}, ${T('cost')} ${c.cost}, ${T('atk')} ${c.atk}, ${T('hp')} ${c.hp}/${c.max}, ${T('spd')} ${c.spd}, ${c.traits.map(t => T('tr')[t][0]).join(', ')}">${cost ? `<span class="co">${c.cost}</span>` : ''}${face(c)}${stars(c)}${c.alpha ? `<span class="al" title="${T('alphaTag')}">${I.crown}</span>` : c.guard ? `<span class="al" title="${T('guardTag')}">${I.tower}</span>` : ''}${mark === true && ready2(c) ? `<span class="up" title="${T(L.canEvolve(c) ? 'evoReady' : 'ascReady')}">${I.up}</span>` : mark === 'lv' && c.wild !== undefined && op('book') && L.isNew(S, c) ? `<span class="nu">${T('isNew')}</span>` : ''}<span><span class="st">${stat('atk', c.atk)}${stat('hp', c.hp + (c.hp < c.max && c.max < 100 ? `<i class="mx">/${c.max}</i>` : ''), low || (c.max > 99 && c.hp < c.max * .75))}</span><span class="st">${stat('spd', c.spd)}<span class="tr">${c.traits.map(t => I[t]).join('')}${spark(c)}</span></span>${mark ? `<span class="lv">${T('level', c.lvl)} ${might(c)}</span>` : ''}</span></button>`;
  }
  // Stars and rarity are two things: stars go from bronze to crystal, three each. The frame and the pill show the rarity.
  const tierOf = (n, i) => { const t = Math.floor((n - 1) / 3), k = (n - 1) % 3; return n && i <= k ? t : t - 1; };
  const starry = (n, slots = false) => `<span class="stars">${[0, 1, 2].map(i => { const t = n ? tierOf(n, i) : -1; return t >= 0 ? `<i class="s${t}">${I.star}</i>` : slots ? `<i class="s9">${I.star}</i>` : ''; }).join('')}</span>`, stars = c => c.star ? starry(c.star) : '';
  const starName = n => n ? `${T('tier')[Math.floor((n - 1) / 3)]} ${(n - 1) % 3 + 1}` : T('noStar'), pill = n => `<span class="pill q${n}">${T('rar')[n]}</span>`, rankOf = c => `${T('rar')[c.rare]}, ${T('stars')}: ${starName(c.star)}`, rarity = c => `<span class="rar">${pill(c.rare)} ${c.star || op('stars') ? starry(c.star, true) : ''}</span>`;
  const op = k => !!S && L.isOpen(S, k), dusty = n => op('stars') ? `<span>${I.dust} <b>+${n}</b></span>` : '';
  const ready2 = c => op('stars') && (L.canEvolve(c) || L.canStar(S, c)) || op('rise') && L.canRise(c);
  // what the book has to say about a creature that just joined, hatched or rose
  const noted = q => !q ? '' : !op('book') ? woken(q) : `${woken(q)}${q.only ? '' : `<p class="noted">${I.book} ${q.fresh ? T('noted', q.dust) : T('recol', T('rar')[q.rare], q.dust)}</p>`}${q.fur && q.extra ? `<p class="noted">${I.book} ${T('newFur', T('furs')[q.fur], q.extra)}</p>` : ''}${q.page ? `<p class="noted big1">${T('pageUp', T('sp')[q.sp], q.page * L.BOND * 100)}</p>` : ''}${q.prize >= 0 ? `<p class="noted big1">${T('prizeUp', T('prizes')[q.prize])}</p>` : ''}`;
  const headed = k => `<div class="head"><h2>${T(k)}</h2>${op('book') ? `<button id="toBook" aria-label="${T('book')} ${L.found(S)}/${L.ENTRIES}">${I.book} ${L.found(S)}/${L.ENTRIES}</button>` : ''}</div>`;
  /* Combinations: the pair is no secret, but what it does is only told once it was seen or owned. */
  const known = k => S && S.combos && S.combos[k], cbName = k => known(k) ? T('cb')[k][0] : '???', cbText = k => known(k) ? T('cb')[k][1] : `<i>${T('cb')[k][2]}</i>`, pairOf = k => `<span class="tr">${L.COMBOS[k].map(t => I[t]).join('')}</span>`;
  let cbPick = null;      // the ability whose combinations the book shows
  const spark = c => { const k = L.comboOf(c); return k && op('rise') ? `<span class="spark ${L.awake(c) ? '' : 'zz'}" title="${L.awake(c) ? cbName(k) : T('cbSleep')}">${I.combo}</span>` : ''; };
  function comboBox(c) {
    if (!op('rise')) return '';
    const k = L.comboOf(c), on = k && L.awake(c); if (k) return `<section class="path cb ${on ? '' : 'zz'}"><div class="line"><h3>${I.combo} ${cbName(k)}</h3>${pairOf(k)}</div><p>${cbText(k)}</p>${on ? '' : `<p class="note">${T('cbSleep')}</p>`}</section>`;
    return `<section class="path cb zz"><p class="note">${I.combo} ${T('cbPartner')}:</p>${Object.keys(L.COMBOS).filter(q => L.COMBOS[q].includes(c.traits[0])).map(q => { const t = L.COMBOS[q].find(x => x !== c.traits[0]); return `<p>${I[t]} <b>${T('tr')[t][0]}</b> → ${known(q) ? T('cb')[q][0] : '???'}</p>`; }).join('')}</section>`;
  }
  const woken = q => q && q.combo ? `<section class="path cb pop"><p class="note">${T('cbWake')}</p><div class="line"><h3>${I.combo} ${T('cb')[q.combo][0]}</h3>${pairOf(q.combo)}</div><p>${T('cb')[q.combo][1]}</p><p class="noted">${T('cbNew', L.FIND)}</p></section>` : '';
  const more = c => { const k = L.awake(c) && L.comboOf(c); return k ? ` <b class="cbt">${cbName(k)}:</b> ${cbText(k)}` : ''; };
  const does = (c, t) => L.mighty(c, t) ? T('tr2')[t] : T('tr')[t][1];
  const abil = c => `<div class="abil">${c.traits.map(t => `${I[t]}<p><b>${T('tr')[t][0]}${L.mighty(c, t) ? ' +' : ''}.</b> ${does(c, t)}</p>`).join('')}</div>`;

  /* ---------- sheets ---------- */
  let shut = null;
  function sheet(html, onClose = () => {}, locked = false) {
    const v = $('#veil'), s = $('#sheet'); toastT = null; $('#toast').classList.remove('on'); s.innerHTML = html; v.hidden = false; shut = locked ? null : () => leave(() => { hide(); onClose(); }); paintFaces(s); s.scrollTop = 0; s.focus({ preventScroll: true });
    s.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { sfx('tap'); if (shut) shut(); }); return s;
  }
  // Going back shows another sheet whose buttons sit in the same place. The second half of a double tap must not hit them.
  let calm2 = 0, tapped = [0, 0]; const leave = f => { f(); if (!$('#veil').hidden) calm2 = performance.now() + 450; };      // compared with the moment of the tap, so a slow phone cannot let it slip through
  $('#veil').addEventListener('click', e => { if (e.timeStamp < calm2 && Math.hypot(e.clientX - tapped[0], e.clientY - tapped[1]) < 60) { e.stopPropagation(); e.preventDefault(); } else tapped = [e.clientX, e.clientY]; }, true);
  function hide() { $('#veil').hidden = true; shut = null; if (S && S.guide && !B) taskUi(); }
  $('#veil').addEventListener('pointerdown', e => { if (e.target.id === 'veil' && shut && e.timeStamp > calm2) shut(); });
  const ask = (html, label, prep = () => {}, more = '') => new Promise(done => { const s = sheet(html + `<div class="${more ? 'row ' : ''}foot">${more}<button class="main" id="ok">${label}</button></div>`, done, true), b = s.querySelector('#hb'); if (b) b.onclick = () => { hide(); done('horn'); }; s.querySelector('#ok').onclick = () => { sfx('tap'); hide(); done(); }; prep(s); });
  function twice(btn, label, f, arm = () => { btn.textContent = label; }) { let armed = false; btn.onclick = () => { if (armed) return f(); armed = true; arm(); }; }

  /* ---------- words on buttons ---------- */
  function words() {
    Text.lang = opt.lang; document.documentElement.lang = opt.lang; $('#lead').textContent = T('lead'); $('#play').textContent = T(S ? 'resume' : 'play'); $('#fresh').textContent = T('fresh'); $('#fresh').hidden = !S; twice($('#fresh'), T('sure'), begin); $('#bring').textContent = T('bring'); $('#bring').hidden = !!S || Platform.real; $('#frail').textContent = T('frail'); $('#frail').hidden = !Platform.fragile;
    $('#here').textContent = T('here'); $('#toStall').textContent = T('stall'); $('#toHatch').textContent = T('hatch'); $('#toMore').textContent = T('more'); $('#march').textContent = T('marchB'); if (S) hud(); if (B) battleUi();
  }
  function hud() {
    const few = n => n < 10000 ? n : (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace('.', opt.lang === 'de' ? ',' : '.') + 'k'; $('#hay').innerHTML = I.hay + ' ' + few(S.hay); $('#nets').innerHTML = I.net + ' ' + S.snares; $('#dust').hidden = !op('stars'); $('#dust').innerHTML = I.dust + ' ' + few(S.dust); $('#turn').innerHTML = S.hunt ? `<b>${T('hunt')}</b><small>${T('dayN', S.turn, L.huntDays(S))}</small>` : `<b>${T('region', S.region)}</b><small>${T('turn', S.turn)}${S.goals ? ` <i class="g3">${goalState().sort((a, b) => (b === 'ok') - (a === 'ok') || (b === 'open') - (a === 'open')).map(q => `<u class="${q}">${I.star}</u>`).join('')}</i>` : ''}</small>`;
    $('#endTurn').innerHTML = `${T(!S.hunt ? 'endTurn' : S.turn < L.huntDays(S) ? 'nextDay' : 'lastDay')}<small>${T('steps', S.steps)}</small>`; { const m = L.mate(S); $('#endTurn').classList.toggle('pulse', S.steps === 0 && !(m && m.steps && L.alive(S, 1 - S.cap))); } $('#toStall').classList.toggle('dotted', S.roster.some(ready2)); dayUi(); cupUi(); huntUi(); tripUi(); capsUi(); taskUi();
  }
  /* The first region of somebody who is new. One line says what comes next, and a tap on it leads there. Buttons appear when there is a use for them. */
  function task() {
    if (!S || !S.guide || S.tut || S.hunt) return null; const n = L.joined(S), can = L.reach(S, S.pos, S.steps), way = i => { const p = L.pathTo(S, S.pos, i); return p && p.length > 1 ? p : null; }, near = f => S.sites.filter(k => k.i !== S.pos && f(k) && L.sees(S, k.i) && way(k.i)).sort((a, b) => way(a.i).length - way(b.i).length)[0], to = (t, i) => can[way(i)[1]] === undefined ? { t: 'end' } : { t, at: i };
    const nest = near(k => k.type === 'nest' && !k.rest), grass = near(k => k.type === 'pasture' && k.owner !== 0), foe = near(k => (k.type === 'nest' && !k.rest) || (k.type === 'fort' && k.owner !== 0));
    if (!S.wins && nest && S.steps) return to('nest', nest.i);
    if (n && !S.seen.stall && S.roster.some(c => L.canFeed(S, c, 'hp'))) return { t: 'feed' };
    if (n > 1 && !S.seen.brood && !S.eggs.length && S.hay >= L.breedCost(S)) return { t: 'breed' };
    if (!S.steps) return { t: 'end' };
    if (n && grass) return to('pasture', grass.i);
    if (S.friends) { if (foe) return to('win', foe.i); const goal = S.sites.filter(k => (k.type === 'nest' && !k.rest) || (k.type === 'fort' && k.owner !== 0)).sort((a, b) => L.dist(a.i, S.pos) - L.dist(b.i, S.pos))[0], edge = Object.keys(can).map(Number).filter(i => i !== S.pos && !L.siteAt(S, i) && L.near(i).some(q => !S.known[q])).sort((a, b) => goal ? L.dist(a, goal.i) - L.dist(b, goal.i) : 0)[0]; return edge === undefined ? { t: 'end' } : { t: 'fog', at: edge }; }
    return { t: 'castle', to: L.RIVAL };
  }
  let doing = null;      // worked out once per change, because the arrow asks for it in every frame
  function taskUi() {
    const e = $('#task'), k = doing = task(), was = e.hidden, txt = k ? T('task')[k.t] : ''; body.dataset.calm = S.guide && L.calm(S) ? L.joined(S) : ''; e.hidden = !k; if (e.dataset.t === txt && was === !k) return; e.dataset.t = txt; e.textContent = txt; if (k) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
    if (body.dataset.screen === 'map') resize();
  }
  function doTask() { const k = doing = task(); if (busy || !k) return; if (k.t === 'feed') { sfx('tap'); stall(); } else if (k.t === 'breed') { sfx('tap'); hatchery(); } else if (k.at !== undefined || k.to !== undefined) { sfx('tap'); tapMap(k.at ?? k.to); } }
  // Somebody new joins the team: a picture, what it can do, and when it is useful.
  async function welcome() {
    const c = L.friend(S), n = L.joined(S); if (!c) return; opt.met = { ...opt.met, ...S.met }; if (!S.friends) opt.done = true;      // from now on a new game starts with the whole team
    faces.set(c.id, c); sfx('hatch'); say(c, .5); hud(); save();
    await ask(`<div class="mid"><span class="pill q1">${T('palNew')}</span><h2>${T('palH', nameOf(c))}</h2><div class="big pop">${face(c, 150)}</div><p class="st">${stat('atk', c.atk)} ${stat('hp', c.max)} ${stat('spd', c.spd)}</p></div>${abil(c)}<p class="path rule">${T('tip')[c.sp]}</p>${S.guide ? `<p>${T('palD')[n - 1]}</p>` : ''}`, T('palB')); unveil();
  }
  // Everybody is there: the clouds go, and the castle of the rival comes into sight.
  function unveil() { if (!S.guide || S.friends || S.tut || !S.known || !S.known.includes(0)) return; S.known = S.known.map(() => 1); save(); sfx('star'); hud(); }
  // Whoever stands there for the first time is explained before the fight begins, three at most.
  const meetBox = foes => { const q = L.strangers(S, foes).slice(0, 3); return q.length ? `<section class="path q1 rise meet"><h3>${T('meetH')}</h3>${q.map(c => { const t = L.SPECIES[c.sp].trait; faces.set(c.id, c); return `<div class="row who"><div>${face(c, 58)}</div><p><b>${T('sp')[c.sp]}</b><br>${I[t]} ${T('tr')[t][1]}</p></div>`; }).join('')}</section>` : ''; };
  const meet = foes => { if (S.met) { L.meet(S, L.strangers(S, foes).slice(0, 3)); opt.met = { ...opt.met, ...S.met }; } };
  // The captains at the top right: a tap on the other one hands over to him, a tap on the one in charge opens his page.
  let capKey = '';
  function capsUi() {
    const e = $('#caps'), list = S.caps || [], was = e.hidden, now = S.cap || 0, two = list.length > 1, st = (c, n) => n === now ? S.steps : c.steps, key = [opt.lang, now, ...list.map((c, n) => [c.k, st(c, n), c.pts ? 1 : 0, L.alive(S, n)])].join(); e.hidden = !list.length; if (key === capKey && !was) return; capKey = key;
    e.innerHTML = list.map((c, n) => `<button data-cp="${n}" class="${two && n === now ? 'on' : ''} ${c.pts ? 'dotted' : ''} ${n !== now && c.steps && !S.steps && L.alive(S, n) ? 'pulse2' : ''}" aria-label="${capName(c)}, ${T('steps', st(c, n))}">${bust(c.k)}${two ? `<small>${st(c, n)}</small>` : ''}</button>`).join(''); paintFaces(e);
    e.querySelectorAll('button').forEach(b => b.onclick = () => { if (busy) return; const n = +b.dataset.cp; if (n === (S.cap || 0)) { sfx('tap'); captainPage(n); } else switchTo(n); }); if (was !== e.hidden && body.dataset.screen === 'map') resize();
  }
  function switchTo(n) { if (!L.turnTo(S, n)) return; mapUi.sel = mapUi.path = null; mapUi.key = null; sfx('step'); hud(); save(); look(S.pos); toast(T('capOn', capName(L.chief(S))), 1300); }
  // The bell in the header: the task of the day, open from the third victory on.
  const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5); };
  function dayUi() {
    const e = $('#day'), on = !S.guide && (S.wins > 2 || !!S.day); e.hidden = !on; if (!on) return; const d = L.daily(S, today()), done = L.dayDone(S); e.innerHTML = I.bell; e.className = d.took ? 'took' : done ? 'done' : ''; e.setAttribute('aria-label', `${T('day')} ${d.got}/${d.goal}`);
    if (done && !d.told && body.dataset.screen === 'map' && !B) { d.told = true; toast(T('dayDone'), 3200); sfx('heal'); }
  }
  // The arena has a sign of its own on the map: ready for a fight, or how long it still takes.
  function cupUi() {
    const e = $('#cup'), on = op('arena') && !!S.arena && !S.hunt, was = e.hidden; e.hidden = !on; if (!on) return; const go = L.arenaReady(S), w = L.arenaWait(S);
    e.className = go ? 'go' : ''; e.innerHTML = `${I.cup}<span><b>${T('arena')}</b><small>${go ? T('arReady') : T('arIn', w)}</small></span>`; if (was && body.dataset.screen === 'map') resize();
  }
  // Beside it the way to the hunting grounds, with the tracks that are fresh.
  function huntUi() {
    const e = $('#hunt'), on = op('hunt') && !!S.hunts && !S.hunt && !S.back, was = e.hidden; e.hidden = !on; if (!on) return; const n = S.hunts.tracks;
    e.className = n ? 'go' : ''; e.innerHTML = `${I.paw}<span><b>${T('hunt')}</b><small>${n ? T('trk', n) : T('trkIn', S.hunts.next)}</small></span>`; if (was && body.dataset.screen === 'map') resize();
  }
  function dayInfo(won) {
    const d = L.daily(S, today()), done = L.dayDone(S), n = (S.bells || 0) % L.BELLS, full = won && !n, shown = full ? L.BELLS : n, w = L.dayReward(S);
    const s = sheet(`<h2>${T('day')}</h2><section class="path ${done ? 'rise' : ''}"><h3>${T('dayK')[d.kind](d.goal, d.sp ? T('sp')[d.sp] : '')}</h3><div class="line"><i class="bar r3" style="flex:1"><s style="width:${100 * d.got / d.goal}%"></s></i><b>${d.got}/${d.goal}</b></div><p class="gain2"><span>${I.hay} <b>+${won ? won.hay : w.hay}</b></span>${dusty(won ? won.dust : w.dust)}${hornBit(won ? won.horns : op('horn') ? 1 : 0)}<span>${I.bell} <b>+1</b></span>${d.took ? I.ok : ''}</p><p class="note">${T(d.took ? 'dayNext' : 'dayD')}</p></section>
      <div class="bells">${Array.from({ length: L.BELLS }, (_, i) => `<span class="${i < shown ? 'got' : ''} ${won && i === shown - 1 ? 'new' : ''}">${I.bell}</span>`).join('')}</div><p>${full ? `<b>${T('dayEgg')}</b>` : T('bellD', L.BELLS - n)}</p>${full ? `<div class="mid"><canvas class="egg wob" data-egg="${won.egg.hue}" width="138" height="156"></canvas></div>` : ''}<div class="row foot"><button class="quiet" data-x>${T('close')}</button>${done ? `<button class="main" id="get">${T('dayGet')}</button>` : ''}</div>`);
    const b = s.querySelector('#get'); if (b) b.onclick = () => { const q = L.takeDay(S, today()); sfx(q.egg ? 'win' : 'hatch'); hud(); save(); dayInfo(q); };
  }

  /* ---------- arena ---------- */
  const clubs = new Map(), club = (i, a = S.arena) => T('clubs')[a.names[i - 1]], shield = l => `<span class="lg l${l}">${T('league')[l]}</span>`;
  // the teams of this season are made once and kept while the game is open
  function crewOf(i, a = S.arena) { const k = [a.seed, i, a.lg, a.crown, a.rule].join(); if (!clubs.has(k)) { if (clubs.size > 24) clubs.clear(); clubs.set(k, L.ghosts(a, i)); } const list = clubs.get(k); list.forEach(c => faces.set(c.id, c)); return list; }
  function standings(order, won, a) {
    const T0 = a === S.arena ? L.arenaTeam(S).map(c => L.raised(a, c)) : L.deck(S), own = byPower(T0)[0] || S.roster[0]; faces.set(own.id, own);
    return `<ol class="rank">${order.map((i, n) => `${n === L.RISERS ? `<li class="cut">↑ ${T('arUp')}</li>` : ''}<li class="${i ? '' : 'me'}"><span>${n + 1}</span>${face(i ? crewOf(i, a)[0] : own, 40)}<b>${i ? club(i, a) : T('arMe')}</b><small>${T('level', i ? L.rivalLvl(a, i) : Math.round(T0.reduce((m, c) => m + c.lvl, 0) / (T0.length || 1)))}</small><strong>${won[i]}</strong></li>`).join('')}</ol>`;
  }
  const purseOf = p => `<span>${I.hay} ${p.hay}</span><span>${I.dust} ${p.dust}</span>`;
  // The rule of a season, and the team that is put together for it
  const clubLaw = (a, k = 'clRule') => L.ruleOf(a) ? `<section class="path q3 rise law"><span class="note">${T(k)}</span><h3>${T('clubR')[a.rule][0]}</h3><p>${T('clubR')[a.rule][1]}</p></section>` : '';
  function clubTeam(back) {
    const a = S.arena, top = L.arenaMax(a), list = L.arenaTeam(S), ids = list.map(c => c.id), y = $('#sheet').querySelector('#clN') ? $('#sheet').scrollTop : 0, may = S.roster.filter(c => L.allowed(a, c)).map(c => L.raised(a, c)).sort((p, q) => ids.includes(q.id) - ids.includes(p.id) || L.power(q) - L.power(p)), not = S.roster.length - may.length;
    const s = sheet(`<h2>${T('clTeam')}</h2><p class="path rule"><b>${T('clubR')[a.rule][0]}.</b> ${T('clubR')[a.rule][1]}</p><div class="line"><b id="clN">${T('clN', list.length, top)}</b>${might(L.force(list.map(c => L.raised(a, c))))}</div><div class="grid">${may.map(c => card(c, ids.includes(c.id) ? 'on' : L.fitsIn(a, list, c) ? '' : 'off', true, 'lv')).join('')}</div>${not ? `<p class="note">${T('clNot', not)}</p>` : ''}<div class="row foot"><button id="cb">${T('clBest')}</button><button class="main" data-x>${T('clDone')}</button></div>`, back); s.scrollTop = y;
    s.querySelector('#cb').onclick = () => { a.team = L.arenaBest(S).map(c => c.id); sfx('coin'); save(); clubTeam(back); };
    s.querySelectorAll('.card').forEach(b => b.onclick = () => {
      const id = +b.dataset.id, c = S.roster.find(q => q.id === id); if (ids.includes(id)) a.team = ids.filter(q => q !== id); else if (L.fitsIn(a, list, c)) a.team = [...ids, id]; else { sfx('loss'); const twin = list.length < top && c.traits.find(q => list.some(k => k.traits.includes(q))); return toast(twin ? T('clTwice', T('tr')[twin][0]) : T('clFull', top), 1900); }
      sfx('tap'); save(); clubTeam(back);
    });
  }
  function arena() {
    const a = L.openArena(S), go = L.arenaReady(S), n = a.log.length, over = n >= L.BOUTS, i = L.foeAt(a), w = L.arenaWait(S);
    const s = sheet(`<div class="head"><h2>${T('arena')}</h2>${shield(a.lg)}</div>
      ${clubLaw(a)}<div class="bouts">${Array.from({ length: L.BOUTS }, (_, k) => `<span class="${k < n ? a.log[k] === 1 ? 'won' : 'lost' : k === n && go ? 'now' : ''}">${k < n ? a.log[k] === 1 ? I.ok : I.miss : k + 1}</span>`).join('')}</div>
      ${over ? `<p class="path">${T('arLast', w)}</p>` : `<section class="path ${go ? 'rise q1' : ''}"><div class="line"><h3>${club(i)}</h3><span class="lab">${might(L.force(crewOf(i)))}</span></div><div class="mini">${crewOf(i).map(c => face(c, 40)).join('')}</div>${go ? `<button class="main pulse2" id="see">${T('arSee')}</button>` : `<p class="note">${T('arWait', w)}</p>`}</section>`}
      <div class="line"><h3>${T('bout', Math.min(L.BOUTS, n + (over ? 0 : 1)), L.BOUTS)}</h3><span class="note">${T('arWins')}</span></div>${standings(L.table(a), a.won, a)}
      <section class="path"><h3>${T('arPrize')}</h3><ul class="purse">${[1, 2, 3, 4].map(k => `<li><b>${k < 4 ? T('arPrizeD', k) : T('arRest')}</b>${purseOf(L.purse(a.lg, k))}${op('horn') && k < 4 ? `<span>${I.horn} ${k === 1 ? 2 : 1}</span>` : ''}${k === 1 ? `<em>${T('arEgg')}</em>` : ''}</li>`).join('')}</ul></section>
      <p class="note">${T('arRule')}${a.cups ? ' ' + T('arCups', a.cups) + '.' : ''}</p><div class="row foot"><button class="${go ? 'quiet' : 'main'}" data-x>${T('toMapB')}</button></div>`);
    const b = s.querySelector('#see'); if (b) b.onclick = () => { sfx('tap'); opponent(); };
  }
  function opponent() {
    const a = S.arena, i = L.foeAt(a), foes = crewOf(i), land = a.lands[a.log.length], s = sheet(`<div class="head"><h2>${club(i)}</h2>${shield(a.lg)}</div><p class="path rule"><b>${T('arGround')}: ${T('land')[land]}.</b> ${T('rule')[land] || T('noRule')}</p>${clubLaw(a)}<div class="grid">${foes.map(c => card(c, '', true, 'lv')).join('')}</div>${meetBox(foes)}${crewBox}<p class="note">${T('arRule')}</p><div class="row foot"><button class="quiet" data-x>${T('close')}</button><button class="main" id="go">${T('arFight')}</button></div>`, arena);
    peek(s, foes); if (L.ruleOf(a)) {
      const mine = L.arenaTeam(S).map(c => L.raised(a, c)), p = L.force(mine), q = L.force(foes); mine.forEach(c => faces.set(c.id, c)); s.querySelector('#crew').innerHTML = `<div class="line"><b>${T('yours')}</b><span class="vs ${p >= q ? 'ok' : 'low'}">${might(p)} : ${might(q)}</span></div>${mine.length ? `<div class="mini">${mine.map(c => face(c, 40)).join('')}</div>` : `<p class="low">${T('clNone')}</p>`}<button id="cp">${T('clPick')}</button>`; paintFaces(s.querySelector('#crew')); s.querySelector('#cp').onclick = () => { sfx('tap'); clubTeam(opponent); }; s.querySelector('#go').disabled = !mine.length;
    } else crew(s, foes, () => {}, true); s.querySelector('#go').onclick = () => { sfx('tap'); hide(); fight({ fight: 'arena', club: i }); };
  }
  async function arenaDone() {
    const { b } = B, res = L.settleArena(S, b); B.phase = 'end'; opt.best = Math.max(opt.best || 0, S.score); Platform.score(opt.best); save(); sfx(res.win ? 'win' : 'loss'); await wait(450);
    await ask(`<div class="mid"><h2>${T(res.win ? 'arWon' : 'arLost')}</h2>${res.win ? `<p class="st"><span>${I.hay} <b>+${res.hay}</b></span> <span>${I.dust} <b>+${res.dust}</b></span></p>` : ''}<p>${T('arRank', res.rank)}</p></div>${sawAll(res.seen)}`, T('arTable'));
    await Platform.breakAd(); toMap(); arena();
  }
  async function seasonEnd(q) {
    const a = { ...S.arena, ...q }; sfx(q.rank <= L.RISERS ? 'win' : 'heal'); if (q.egg) faces.set(q.egg.id, q.egg);
    await ask(`<div class="mid"><h2>${T('arEnd')}</h2>${shield(q.lg)}<p class="huge2">${T('arEndD', q.rank, T('league')[q.lg])}</p><p class="gain2">${`<span>${I.hay} <b>+${q.hay}</b></span><span>${I.dust} <b>+${q.dust}</b></span>${hornBit(q.horns)}`}</p>${q.egg ? `<canvas class="egg pop" data-egg="${q.egg.hue}" width="138" height="156"></canvas><p>${T('arGift')}</p>` : ''}</div>
      <p class="path ${q.up ? 'q1' : ''}">${q.up ? T(q.up > 1 ? 'arRise2' : 'arRise', T('league')[q.lg + q.up]) : q.rank === 1 ? T('arTop') : T('arStay', T('league')[q.lg])}</p>${standings(q.order, q.won, a)}${clubLaw(S.arena, 'clNext')}`, T('cont'));
  }

  // And the travel map: earlier regions once more, and what the stars can buy.
  function tripUi() {
    const e = $('#trip'), on = !!S.back || (S.region > 1 && !S.hunt), was = e.hidden; e.hidden = !on; if (!on) return; const n = L.purseOf(S);
    e.className = S.seen.trip && !S.back ? '' : 'go'; e.innerHTML = S.back ? `${I.back}<span><b>${T('tripHome')}</b><small>${T('region', S.back.from)}</small></span>` : `${op('goals') || S.medals ? I.star : I.fwd}<span><b>${T('trip')}</b><small>${op('goals') || S.medals ? T('starN', n) : T('tripAgain')}</small></span>`; if (was && body.dataset.screen === 'map') resize();
  }

  /* ---------- the way back to earlier regions ---------- */
  const three = n => `<span class="won3 few">${[0, 1, 2].map(i => `<i class="${i < n ? 'got' : ''}">${I.star}</i>`).join('')}</span>`;
  function trips() {
    S.seen.trip = 1; tripUi(); const list = Array.from({ length: S.region - 1 }, (_, i) => S.region - 1 - i), goals = op('goals'), old = goals && (S.medals || 0) > Object.values(S.starred || {}).reduce((a, n) => a + n, 0);
    const s = sheet(`<div class="line"><h2>${T('tripH')}</h2>${goals ? `<span class="cnt">${I.star} ${L.purseOf(S)}</span>` : ''}</div>${goals ? `<button class="main shopB" id="shop">${I.star}<span>${T('shop')}<small>${T('shopD')}</small></span></button>` : ''}<p>${T('tripD', S.region)}</p>${S.weary ? `<p class="path wall">${I.miss}<span>${T('tripWeary')}</span></p>` : ''}<div class="hunts">${list.map(n => { const l = L.biomeAt(S.world, n); return `<button data-r="${n}"><canvas class="scene" data-scene="${l}" width="156" height="114"></canvas><span><b>${T('region', n)}</b><small>${T('land')[l]}${n % L.GIANT ? '' : ` · ${T('giant')}`}</small>${goals ? three(L.starsAt(S, n)) : ''}</span></button>`; }).join('')}</div>${old ? `<p class="note">${T('tripOld')}</p>` : ''}<div class="row foot"><button class="quiet" data-x>${T('toMapB')}</button></div>`);
    s.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { sfx('tap'); leave(() => trip(+b.dataset.r)); }); if (goals) s.querySelector('#shop').onclick = () => { sfx('tap'); leave(shop); };
  }
  function trip(n) {
    const l = L.biomeAt(S.world, n), G = n % L.GIANT ? null : L.giantAt(S.world, n).c, can = L.canBack(S, n), had = L.starsAt(S, n), team = byPower(L.deck(S)); team.forEach(q => faces.set(q.id, q)); if (G) { G.id = -300; faces.set(G.id, G); }
    const s = sheet(`<canvas class="scene" data-scene="${l}" width="680" height="280"></canvas><div class="line"><h2>${T('land')[l]}</h2><span class="cnt">${T('region', n)}</span></div><p class="path rule">${T('rule')[l] || T('noRule')}</p>${op('goals') ? `<section class="path"><div class="line"><h3>${T('goalsH')}</h3>${three(had)}</div><p class="note">${T(had > 2 ? 'tripFull' : 'tripStars')}</p></section>` : ''}${G ? `<section class="path q5"><h3>${T('giantIs', nameOf(G))}</h3><div class="row who"><div class="big">${face(G, 124)}</div><p>${T('giantD')}</p></div></section>` : ''}<p>${T('tripHow', S.region)}</p><section class="path"><div class="line"><b>${T('team', S.deck + 1)}</b>${might(L.force(team.map(q => ({ ...q, ko: false }))))}</div><div class="mini">${team.map(q => face(q, 40)).join('')}</div></section><div class="row foot">${S.weary ? `<p class="why on">${T('tripWeary')}</p>` : ''}<button class="quiet" id="bk">${T('close')}</button><button class="main" id="go" ${can ? '' : 'disabled'}>${T('tripGo')}</button></div>`, trips);
    s.querySelector('#bk').onclick = () => { sfx('tap'); leave(trips); };
    s.querySelector('#go').onclick = async () => { if (busy || !L.startBack(S, n)) return; busy = true; sfx('horn'); mapUi.sel = mapUi.path = null; save(); await unroll(); busy = false; hide(); toMap(); };
  }
  // Home again, with the region won or given up.
  async function homeward() { if (busy) return; busy = true; L.endBack(S); S.seen.land = S.region; mapUi.sel = mapUi.path = null; save(); await unroll(); busy = false; toMap(); toast(T('tripBack', S.region), 2600); }
  /* The star shop. */
  function shop(top = 0) {
    const have = L.purseOf(S), price = (n, ok) => `<em class="${ok ? '' : 'low'}">${I.star} ${n}</em>`, IC = { hay: I.hay, dust: I.dust, nets: I.net, wall: I.hp, track: I.paw }, HI = { treasure: I.dust, rare: I.combo, king: I.crown }, off = !op('hunt') || !S.hunts || S.back || S.hunt;
    const s = sheet(`<div class="line"><h2>${T('shop')}</h2><span class="cnt">${I.star} ${have}</span></div><p>${T('shopHow')}</p><h3>${T('shopUp')}</h3><div class="shop">${Object.keys(L.SHOP).map(k => { const n = L.built(S, k), m = L.SHOP[k].length, c = L.shopCost(S, k), [name, what] = T('ware')[k]; return `<button data-w="${k}" ${L.canBuy(S, k) ? '' : 'disabled'}>${IC[k]}<span><b>${name} <u>${n}/${m}</u></b><small>${what(c ? n + 1 : n)}</small></span>${c ? price(c, have >= c) : I.ok}</button>`; }).join('')}</div><h3>${T('shopHunt')}</h3><div class="shop">${Object.keys(L.SPECIAL).map(k => { const c = L.SPECIAL[k], [name, what] = T('special')[k]; return `<button data-h="${k}" ${off || have < c ? 'disabled' : ''}>${HI[k]}<span><b>${name}</b><small>${what}</small></span>${price(c, have >= c)}</button>`; }).join('')}</div>${S.back ? `<p class="note">${T('shopBack')}</p>` : ''}<div class="row foot"><button class="quiet" id="bk">${T('close')}</button></div>`, S.back ? undefined : trips); s.scrollTop = top;
    s.querySelector('#bk').onclick = () => { sfx('tap'); if (shut) shut(); };
    s.querySelectorAll('[data-w]').forEach(b => { const e = b.querySelector('em'); if (e) twice(b, '', () => { if (!L.buy(S, b.dataset.w)) return; sfx('star'); hud(); save(); shop(s.scrollTop); }, () => { sfx('tap'); e.textContent = T('shopSure'); b.classList.add('on'); }); });
    s.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { sfx('tap'); leave(() => hunting(b.dataset.h)); });
  }

  /* ---------- hunting grounds ---------- */
  const paws = () => { const h = S.hunts, n = h.tracks; return `<p class="path tracks"><span>${Array.from({ length: L.maxTracks(S) }, (_, i) => `<i class="${i < n ? '' : 'x'}">${I.paw}</i>`).join('')}</span><span style="flex:1"><b>${n ? T('trk', n) : T('trkNone')}</b>${n < L.maxTracks(S) ? ` ${T('trkNext', h.next)}` : ''}</span></p>`; };
  const extra = kind => `<p class="path wall q4">${I.star}<span><b>${T('special')[kind][0]} · ${T('starN', L.SPECIAL[kind])}</b><br>${T('special')[kind][1]}</span></p>`;
  const natives = land => L.NATIVE[land].map((n, i) => { const id = -20 - L.BIOMES.indexOf(land) * 4 - i; faces.set(id, L.dress(Object.assign(L.make(n, () => .5), { id }), S.world, () => .5)); return id; });
  // Always the same picture of a beast, so it is made only once. Its values belong to the region the player is in.
  const dens = new Map(), beastly = (n, kind) => { const k = [S.world, n, S.region, kind === 'king'].join(); if (!dens.has(k)) { const c = L.beastOf(S, n, kind); c.id = -100 - n; dens.set(k, c); } const c = dens.get(k); faces.set(c.id, c); return c; };
  function hunting(kind = null) {
    const G = L.grounds(S), all = Object.values(G).flat(), got = all.filter(n => S.hunts.got[n]).length, lands = [...L.BIOMES].sort((a, b) => !G[a] - !G[b] || (G[a] && G[b] ? Math.max(...G[b]) - Math.max(...G[a]) : 0));
    const s = sheet(`<div class="line"><h2>${T('huntH')}</h2><span class="cnt">${I.crown} ${T('beastN', got, all.length)}</span></div>${kind ? extra(kind) : `<p>${T('huntD')}</p>${paws()}`}<div class="hunts">${lands.map(l => { const w = G[l]; return `<button data-l="${l}" ${w ? '' : 'disabled'}><canvas class="scene" data-scene="${l}" width="312" height="228"></canvas><span><b>${T('land')[l]}</b>${w ? `<span class="mini">${natives(l).map(i => face(faces.get(i), 38)).join('')}</span><small>${T('beastN', w.filter(n => S.hunts.got[n]).length, w.length)}</small>` : `<small>${T('huntLock')}</small>`}</span></button>`; }).join('')}</div>${!kind && op('goals') ? `<button id="shop">${I.star} ${T('shopHunt')}</button>` : ''}<div class="row foot"><button class="quiet" data-x>${T(kind ? 'close' : 'toMapB')}</button></div>`, kind ? shop : undefined);
    s.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx('tap'); leave(() => ground(b.dataset.l, null, kind)); }); if (!kind && op('goals')) s.querySelector('#shop').onclick = () => { sfx('tap'); leave(shop); };
  }
  // One land: whom to look for, the beast that lives there, and off we go.
  function ground(land, sp = null, kind = null) {
    const G = L.grounds(S)[land], ids = natives(land), n = L.prey(S, land, kind), c = n ? beastly(n, kind) : null, back = () => hunting(kind), had = G.filter(q => S.hunts.got[q]), y = sp !== null ? $('#sheet').scrollTop : 0, team = byPower(L.deck(S)), en = L.gifted(L.chief(S), 'mena') ? 2 : 4, go = sp && L.canHunt(S, land, sp, kind), can = S.hay >= L.snareCost(S); team.forEach(q => faces.set(q.id, q));
    const s = sheet(`<canvas class="scene" data-scene="${land}" width="680" height="280"></canvas><div class="line"><h2>${T('land')[land]}</h2><span class="cnt">${T('beastN', had.length, G.length)}</span></div><p class="path rule">${T('rule')[land] || T('noRule')}</p>${kind ? extra(kind) : ''}
      <section class="path"><h3>${T('huntWho')}</h3><p class="note">${T('huntWhoD')}</p><div class="preys ${ids.length < 3 ? 'two' : ''}" ${ids.length !== 3 ? 'style="grid-template-columns:1fr 1fr"' : ''}>${ids.map(i => { const q = faces.get(i), k = S.roster.filter(v => v.sp === q.sp).length; return `<button data-sp="${q.sp}" class="${sp === q.sp ? 'on' : ''}" aria-pressed="${sp === q.sp}">${face(q, 76)}<span>${T('sp')[q.sp]}</span><small>${T('huntKin', k)}</small></button>`; }).join('')}</div></section>
      ${c ? `<section class="path q4 rise"><h3>${T('beastHere', nameOf(c))}</h3><div class="row who"><div class="big king">${I.crown}${face(c, 124)}</div><div>${pill(c.rare)}<p>${c.traits.map(t => `${I[t]} ${T('tr')[t][0]}`).join('<br>')}</p></div></div><p>${T('beastHow', en, L.HUNT.nets)}</p></section>` : `<p class="path">${T('beastGone')}</p>`}
      <div class="path room line"><span>${I.net} ${T('huntNets', S.snares)}</span><button id="nt" ${can ? '' : 'disabled'}>${T('buyNet', L.snareCost(S))}</button></div><section class="path"><div class="line"><b>${T('team', S.deck + 1)}</b>${might(L.force(team.map(q => ({ ...q, ko: false }))))}</div><div class="mini">${team.map(q => face(q, 40)).join('')}</div></section>
      <div class="row foot">${kind || S.hunts.tracks ? '' : `<p class="why on">${T('trkNone')} ${T('trkNext', S.hunts.next)}</p>`}<button class="quiet" id="bk">${T('close')}</button><button class="main" id="go" ${go ? '' : 'disabled'}>${sp || !(kind || S.hunts.tracks) ? `${T('huntGo')}<small>${kind ? T('starN', L.SPECIAL[kind]) : T('trk', 1)}</small>` : T('huntWho')}</button></div>`, back); s.scrollTop = y;
    s.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { sfx('tap'); ground(land, b.dataset.sp, kind); }); s.querySelector('#bk').onclick = () => { sfx('tap'); leave(back); }; s.querySelector('#nt').onclick = () => { S.hay -= L.snareCost(S); S.snares++; sfx('net'); hud(); save(); ground(land, sp || '', kind); }; s.querySelector('#go').onclick = () => setOff(land, sp, kind);
  }
  // A new map lies under the sheets before anybody sees it.
  async function unroll() { if (lay) { const was = body.dataset.screen; body.dataset.screen = 'map'; cam.pos = null; resize(); D.warm(lay, g.getTransform().a, S.biome, S); body.dataset.screen = was; D.hurry(26); for (let n = 0; n < 60 && !D.idle(); n++) await wait(16); D.hurry(5); } cam.pos = null; }
  async function setOff(land, sp, kind = null) {
    if (busy || !L.startHunt(S, land, sp, Math.random, kind)) return; busy = true; sfx('horn'); mapUi.sel = mapUi.path = null; save(); await unroll(); busy = false; hide(); toMap();
    if (lay && lay.moves && S.boss) { busy = true; look(L.RIVAL); await wait(1100); look(S.pos); await wait(600); busy = false; } if (S.boss) { faces.set(S.boss.c.id, S.boss.c); say({ ...S.boss.c, look: { ...S.boss.c.look, z: 1.7 } }, .1); } toast(`${T('dayN', 1, L.huntDays(S))}. ${T('huntFor', T('sp')[sp])}`, 2600);
  }
  // During the hunt: what is still to be found, and the way home.
  function huntInfo() {
    const h = S.hunt, c = S.boss && S.boss.c, left = S.sites.filter(k => k.type === 'nest' && !k.rest).length; if (c) faces.set(c.id, c);
    const s = sheet(`<canvas class="scene" data-scene="${S.biome}" width="680" height="280"></canvas><div class="line"><h2>${T('land')[S.biome]}</h2><span class="cnt">${T('dayN', S.turn, L.huntDays(S))}</span></div><p class="path rule">${T('rule')[S.biome] || T('noRule')}</p>${h.kind ? extra(h.kind) : ''}<p>${T('huntFor', T('sp')[h.sp])}. ${T('huntLeft', left)}</p>${c ? `<section class="path q4 rise"><h3>${T('beastHere', nameOf(c))}</h3><div class="row who"><div class="big king">${I.crown}${face(c, 124)}</div><div>${pill(c.rare)}<p>${c.traits.map(t => `${I[t]} ${T('tr')[t][0]}`).join('<br>')}</p></div></div><p>${T('beastHow', L.gifted(L.chief(S), 'mena') ? 2 : 4, L.HUNT.nets)}</p></section>` : ''}<div class="row foot"><button class="quiet" id="hx">${T('huntStop')}</button><button class="main" data-x>${T('huntOn')}</button></div>`);
    twice(s.querySelector('#hx'), T('fleeSure'), () => { hide(); nightfall(true); });
  }
  async function nightfall(stop = false) {
    if (busy) return; busy = true; sfx('tap'); mapUi.sel = mapUi.path = null;
    if (!stop && !L.huntDay(S)) { hud(); save(); toast(S.turn === L.huntDays(S) ? T('dayLast') : T('dayN', S.turn, L.huntDays(S)), 2200); busy = false; return; }
    const got = S.hunt.beast === 'got' && S.roster.find(c => c.id === S.hunt.who), h = L.endHunt(S); save(); sfx('heal'); await unroll(); busy = false; screen('map'); hud(); if (got) faces.set(got.id, got);
    await ask(`<div class="mid"><h2>${T('huntEnd')}</h2>${got ? `<div class="big king">${I.crown}${face(got, 150)}</div>` : `<p class="huge2">${I.paw}</p>`}<p>${T('huntEndN', h.caught)}</p><p class="note">${T('huntBack', S.region)}</p></div>`, T('toMapB')); toMap();
  }

  /* ---------- map ---------- */
  // The three goals of a region: how things stand now, or how they came out.
  const goalList = (list, st, g = S.goals) => `<ul class="goals">${list.map((k, i) => `<li class="${st[i]}">${I.star}<span>${T('goal3')[k](g || {})}</span>${st[i] === 'ok' ? I.ok : st[i] === 'gone' ? I.miss : ''}</li>`).join('')}</ul>`, goalState = () => S.goals.list.map(k => L.goalOk(S, k) ? 'ok' : L.goalGone(S, k) ? 'gone' : 'open');
  const goalBox = () => S.goals ? `<section class="path"><div class="line"><h3>${T('goalsH')}</h3>${S.medals ? `<span class="note">${T('goalsN', S.medals)}</span>` : ''}</div>${goalList(S.goals.list, goalState())}<p class="note">${T('goalsD')} ${T('goalsPay')}${S.back ? ` ${T('goalsOnce')}` : ''}</p></section>` : '';
  // What makes this land different: shown once when a region begins, and again when the region is tapped.
  async function landInfo(tour = false) {
    if (S.hunt) return huntInfo();
    const b = S.biome, c = S.boss && S.boss.c; if (c) faces.set(c.id, c); S.seen.land = S.region; L.NATIVE[b].forEach((n, i) => faces.set(-9 - i, L.dress(Object.assign(L.make(n, () => .5), { id: -9 - i }), S.world, () => .5)));
    await ask(`<canvas class="scene" data-scene="${b}" width="680" height="280"></canvas><div class="line"><h2>${T('land')[b]}</h2><span class="cnt">${T('region', S.region)}</span></div>${S.back ? `<p class="note">${T('tripWait', S.back.from)}</p>` : ''}<p class="path rule">${T('rule')[b] || T('noRule')}</p>${goalBox()}${c ? `<section class="path q5 rise"><h3>${T('giantIs', nameOf(c))}</h3><div class="row who"><div class="big">${face(c, 124)}</div><p>${T('giantD')}</p></div>${S.back ? '' : `<p><b>${T('giantEggD')}</b></p>`}</section>` : ''}${(S.region === 3 && !S.back) || (S.size && S.size[0] === 8 && !S.seen.big) ? `<section class="path q1 rise"><h3>${T('bigH')}</h3><p>${T('bigD')}</p></section>` : S.known && !S.seen.fog ? `<section class="path q3 rise"><h3>${T('fogH')}</h3><p>${T('fogD')}</p></section>` : ''}${S.rival2 && !S.seen.two ? `<section class="path q5 rise"><h3>${T('twoH')}</h3><p>${T('twoD')}</p></section>` : ''}<div class="native">${L.NATIVE[b].map((_, i) => face(faces.get(-9 - i), 54)).join('')}<span>${T('native', L.NATIVE[b].map(n => T('sp')[n]).join(', '))}</span></div>`, T('letsgo'), s => { const q = s.querySelector('#hm'); if (q) twice(q, T('fleeSure'), () => { hide(); homeward(); }); }, S.back && !tour ? `<button class="quiet" id="hm">${T('tripStop')}</button>` : ''); if (S.size[0] > 7) S.seen.big = 1; if (S.known) S.seen.fog = 1; if (S.rival2) S.seen.two = 1;
    if (tour && body.dataset.screen === 'map' && lay && lay.moves) { busy = true; look(L.RIVAL); await wait(1100); look(S.pos); await wait(700); busy = false; }
  }
  function toMap(rose = 0) { B = null; mapUi.sel = mapUi.path = null; screen('map'); hud(); save(); arrive(rose); }
  // Whatever there is to tell on the way back to the map, one after the other.
  async function arrive(rose = 0) {
    await newcomers(); unveil(); if (L.friendDue(S)) { await welcome(); return save(); }
    if (S.stir) { const list = S.stir.map(id => S.roster.find(c => c.id === id)).filter(Boolean); delete S.stir; if (list.length) await ask(`<h2>${T('cbStir')}</h2>${list.map(c => { faces.set(c.id, c); return `<div class="row who"><div>${face(c, 80)}</div><b>${nameOf(c)}</b></div>${woken({ combo: L.comboOf(c) })}`; }).join('')}`, T('cont')); }
    if (S.region > 1 && S.seen.land !== S.region) await landInfo(true); await opened(); if (rose && L.chief(S) && L.chief(S).pts) await new Promise(done => captainPage(S.cap, done)); save();
    if (!S.wins && !S.seen.goal && !S.guide) { S.seen.goal = 1; toast(T('goal'), 6500); }
  }
  // Somebody was caught, but every place is taken: the player decides who stays.
  async function newcomers() {
    while (S.guests && S.guests.length) {
      const c = S.guests[0], done = q => { S.guests.shift(); if (!S.guests.length) delete S.guests; hud(); save(); return q; }; faces.set(c.id, c); if (L.hasRoom(S)) { L.admit(S, c); done(); continue; }
      const out = await new Promise(pick => { const show = (go = null) => {
        const list = S.roster.slice().sort((a, b) => !a.out - !b.out || L.power(a) - L.power(b)), y = go ? $('#sheet').scrollTop : 0, s = sheet(`<h2>${T('roomQ')}</h2><div class="row who"><div class="big">${face(c, 124)}</div><div><h3>${nameOf(c)}</h3><p class="power">${might(c)} <small>${T('power')}</small></p><p>${rarity(c)}</p><p>${values(c)}</p></div></div><p>${T('roomD', nameOf(c), L.rooms(S))}</p><div class="grid">${list.map(k => card(k, go === k ? 'on' : '', true, true)).join('')}</div><div class="row foot"><button class="quiet" id="no">${T('roomNo', nameOf(c))}</button><button class="main" id="yes" ${go ? '' : 'disabled'}>${go ? T('roomDo', nameOf(go)) : T('swapB')}</button></div>`, undefined, true); s.scrollTop = y;
        s.querySelectorAll('.card').forEach(b => b.onclick = () => { sfx('tap'); show(list.find(k => k.id === +b.dataset.id)); }); s.querySelector('#no').onclick = () => { hide(); pick(null); }; s.querySelector('#yes').onclick = () => { hide(); pick(go); }; }; show(); });
      if (out) { L.release(S, out); L.admit(S, c); sfx('hatch'); say(c, .1); } else { const v = L.freeValue(c); S.hay += v.hay; S.dust += v.dust; sfx('tap'); } done();
    }
  }
  // A new part of the game shows itself.
  async function opened() {
    // one at a time: the rest waits until the next fight is over
    const first = ['stars', 'captain', 'mate', 'alpha', 'tower', 'goals'], ripe = L.ripe(S), next = first.find(k => ripe.includes(k)) || ripe[0]; for (const k of next ? [next] : []) {
      if (k === 'captain' || k === 'mate') { await recruit(k === 'mate'); L.unlock(S, k); (opt.open ||= {})[k] = 1; hud(); save(); continue; }
      L.unlock(S, k); (opt.open ||= {})[k] = 1; save(); hud(); sfx('star'); const [head, text, more] = T('gate')[k], n = k === 'stars' ? S.dust : k === 'book' ? L.found(S) : 0, show = S.roster.slice().sort((a, b) => b.lvl - a.lvl).slice(0, 4); show.forEach(c => faces.set(c.id, c));
      const lead = k === 'alpha' && L.alphaNest(S) ? L.alphaNest(S).foes.find(c => c.alpha) : null, own = k === 'alpha' ? lead ? [lead] : [] : k === 'tower' ? L.towers(S).map(q => q.guard) : null; if (own) own.forEach(c => faces.set(c.id, c)); if (lead) look(L.alphaNest(S).i);
      const pic = lead ? `<div class="big king">${I.crown}${face(lead, 150)}</div>` : k === 'tower' ? `<p class="huge2 tw">${I.tower.repeat(2)}</p>${own.length ? `<div class="mini burst">${own.map(c => face(c, 62)).join('')}</div>` : ''}` : k === 'hunt' ? (() => { const n = L.prey(S, S.hunts && L.biomeAt(S.world, S.region - 1)), c = n ? beastly(n) : null; return c ? `<div class="big king">${I.crown}${face(c, 150)}</div><h3>${nameOf(c)}</h3>` : ''; })() : k === 'goals' ? `<p class="won3">${[0, 1, 2].map(i => `<i class="got" style="animation-delay:${i * .2}s">${I.star}</i>`).join('')}</p>` : '';
      await ask(`<div class="mid"><span class="pill q4">${T('newB')}</span><h2>${head}</h2>${k === 'horn' ? '<canvas data-horn="1" class="pop" width="390" height="330" style="width:130px;height:110px"></canvas>' : pic ? pic : `<div class="mini burst">${show.map(c => face(c, 62)).join('')}</div>`}<p>${text}</p>${n ? `<p><b>${more(n)}</b></p>` : ''}</div>${k === 'rise' ? comboBox(show[0]) : k === 'goals' ? goalBox() : ''}`, T('cont')); hud();
    }
  }
  // Whoever starts again keeps what was open. The arena, the captains and the horn wait for their region.
  const stash = () => { if (S && (S.region > 1 || S.wins > 3)) Platform.stash(snap()); };
  function begin() { stash(); S = L.newGame(); Object.assign(S.open, opt.open); for (const k of ['arena', 'captain', 'horn', 'mate', 'alpha', 'tower', 'goals', 'hunt']) delete S.open[k]; if (opt.done) { S.tut = 0; if (opt.met) S.met = { ...opt.met }; } else L.gentle(S); go(); }
  /* ---------- captains ---------- */
  // Somebody new steps up: the player chooses who it is.
  async function recruit(second) {
    const free = L.CAPTAINS.filter(k => !(S.caps || []).some(c => c.k === k)); sfx('star');
    const k = await new Promise(pick => { const show = (on = null) => {
      const y = on ? $('#sheet').scrollTop : 0, s = sheet(`<div class="mid"><span class="pill q4">${T('newB')}</span><h2>${T(second ? 'cap2Q' : 'capQ')}</h2><p>${T(second ? 'cap2D' : 'capQD')}</p></div><div class="capcs ${second ? 'three' : ''}">${free.map(k => `<button class="capc ${on === k ? 'on' : ''}" data-k="${k}" aria-pressed="${on === k}"><canvas data-cap="${k}" width="264" height="275"></canvas><b>${T('cpName')[k]}</b><small>${T('cpRole')[k]}</small><span>${T('cpGift')[k]}</span></button>`).join('')}</div><div class="row foot"><button class="main" id="ok" ${on ? '' : 'disabled'}>${on ? T('capTake', T('cpName')[on]) : T('capAsk')}</button></div>`, undefined, true); s.scrollTop = y;
      s.querySelectorAll('.capc').forEach(b => b.onclick = () => { sfx('tap'); show(b.dataset.k); }); s.querySelector('#ok').onclick = () => { hide(); pick(on); }; }; show(); });
    const c = L.hire(S, k); sfx('win'); hud(); save(); resize(); if (c && c.pts) await new Promise(done => captainPage(S.caps.indexOf(c), done));
  }
  // The page of a captain: gift, experience, what was learned, and the next improvement to choose.
  function captainPage(n = S.cap || 0, done = () => {}, fresh = null) {
    const c = S.caps[n], offer = L.picks(S, c), need = L.needXp(c), top = c.lvl >= L.TOPS, d = n === S.cap ? S.deck : c.deck, team = byPower(L.deck(S, d)), two = S.caps.length > 1, got = Object.keys(L.UPS).filter(k => c.ups[k]); team.forEach(q => faces.set(q.id, q));
    const s = sheet(`${two ? `<div class="teams two">${S.caps.map((q, i) => `<button data-tab="${i}" class="${i === n ? 'on' : ''}" aria-pressed="${i === n}">${bust(q.k)}${capName(q)}</button>`).join('')}</div>` : ''}
      <div class="row capt"><canvas data-cap="${c.k}" width="396" height="414"></canvas><div><h2>${capName(c)}</h2><p class="note">${T('cpRole')[c.k]}, ${T('capIn', d + 1)}</p><p><b>${T('capGift')}:</b> ${T('cpGift')[c.k]}</p></div></div>
      ${offer ? `<section class="path q4 rise"><h3>${T('capPick')}</h3>${c.pts > 1 ? `<p class="note">${T('capMore', c.pts)}</p>` : ''}<div class="opts">${offer.map(k => `<button data-up="${k}"><b>${T('cpUp')[k][0]}</b><em>${(c.ups[k] || 0) + 1}/${L.UPS[k]}</em><span>${T('cpUp')[k][1]}</span></button>`).join('')}</div></section>` : ''}
      <section class="path"><div class="line"><h3>${T('level', c.lvl)}</h3><span class="note">${top ? T('capTop') : T('capXp', c.xp, need)}</span></div><i class="bar r3"><s style="width:${top ? 100 : 100 * c.xp / need}%"></s></i>${top ? '' : `<p class="note">${T('capHow')}</p>`}</section>
      <h3>${T('capUps')}</h3>${got.length ? `<ul class="learned">${got.map(k => `<li class="${k === fresh ? 'fresh pop' : ''}"><b>${T('cpUp')[k][0]}</b><span>${T('cpUp')[k][1]}</span><i>${Array.from({ length: L.UPS[k] }, (_, i) => `<u class="${i < c.ups[k] ? 'got' : ''}"></u>`).join('')}</i></li>`).join('')}</ul>` : `<p class="note">${T('capNone')}</p>`}
      <section class="path"><div class="line"><b>${T('team', d + 1)}</b>${might(L.force(team))}</div><div class="mini">${team.map(q => face(q, 40)).join('')}</div><button id="see">${T('capSee')}</button></section>${op('horn') ? `<p class="note">${I.horn} ${T('horn')}: ${T('hornN', S.horns || 0)}</p>` : ''}
      <div class="row foot"><button class="${offer ? 'quiet' : 'main'}" data-x>${T(offer ? 'capLater' : 'toMapB')}</button></div>`, () => { hud(); save(); done(); });
    s.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { sfx('tap'); captainPage(+b.dataset.tab, done); });
    s.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const k = b.dataset.up; if (!L.improve(S, c, k)) return; sfx('star'); hud(); save(); leave(() => captainPage(n, done, k)); });
    s.querySelector('#see').onclick = () => { sfx('tap'); if (n !== S.cap) { L.turnTo(S, n); hud(); look(S.pos); } hide(); done(); stall(); };
  }

  /* ---------- the battle horn ---------- */
  const horned = () => op('horn') && S.horns > 0, hornBtn = ok => horned() ? `<button id="hb" ${ok ? '' : 'disabled'}>${I.horn} ${T('hornB')}<small>${T('hornN', S.horns)}</small></button>` : '';
  // How would it end? A few quick trials with copies, one at a time so that nothing stutters.
  let asked = 0;
  async function prospects(e, what) {
    const my = ++asked, N = 16; let w = 0; if (!e || !L.squad(S).length) return;
    for (let i = 0; i < N; i++) { await new Promise(r => setTimeout(r, 0)); if (my !== asked || !e.isConnected || $('#veil').hidden || B) return; w += L.outlook(S, what, 1); }
    const k = w / N < .25 ? 0 : w / N < .6 ? 1 : w / N < .88 ? 2 : 3; e.innerHTML = `${I.horn} ${T('hornL')}: <b class="s${k}">${T('hornS')[k]}</b>`;
  }
  // Both sides fight on their own. Settled before anything is shown, so nothing can be lost on the way.
  function blast(what) { const b = L.blow(S, what); if (!b) return fight(what); meet(b.bench[1]); B = { b, what, quick: true, v: new Map(), sel: null, tap: null, fx: [], cur: [1, 1], phase: 'end', shake: 0, order: [], keys: false }; finish(); }

  function go() { const z = L.thaw(S); if (z) return resume(z); if (S.tut === 1) firstFight(); else if (S.tut === 2) firstEgg(); else toMap(); }
  const stepTo = (a, b, ms, team, foes) => { const [ax, ay] = lay.at(a), [bx, by] = lay.at(b); return tween(ms, q => { const [x, y] = lay.to(ax + (bx - ax) * q, ay + (by - ay) * q); mapUi.mover = { x, y, team, foes }; }); };
  async function travel(path) {
    busy = true; mapUi.sel = null; mapUi.path = path; mapUi.hideHero = true;
    let what = null;
    for (let k = 1; k < path.length; k++) {
      const cost = L.reach(S, path[k - 1], 9)[path[k]], guard = L.guarded(S, path[k]);
      if (cost > S.steps) break; S.steps -= cost; hud();
      if (guard) { what = L.enter(S, path[k]); break; }
      sfx('step'); follow(path[k]); await stepTo(path[k - 1], path[k], 210, 0);
      const ev = L.enter(S, path[k]); if (ev && ev.event && k === path.length - 1) { what = ev; break; }
      if (ev && ev.mark) { hud(); busy = false; mapUi.path = mapUi.mover = null; mapUi.hideHero = false; save(); await markInfo(ev.mark); return null; }
      if (ev && ev.got) { sfx(ev.got === 'spring' ? 'heal' : ev.got === 'fort' ? 'place' : 'coin'); toast(T('got' + ev.got, ev.n)); hud(); }
    }
    mapUi.path = mapUi.mover = null; mapUi.hideHero = false; busy = false; save(); return what;
  }
  async function goTo(i, quick = false) {
    const what = await travel(L.pathTo(S, S.pos, i)); if (what) return what.event ? happening(what.event) : quick ? blast(what) : fight(what);
    const m = L.mate(S); if (m && !S.steps && m.steps && L.alive(S, 1 - S.cap) && (S.seen.left || 0) < 4) { S.seen.left = (S.seen.left || 0) + 1; toast(T('capLeft', capName(m)), 2200); }
  }
  // a tap on somebody else's creature tells what it can do
  const peek = (s, foes) => s.querySelectorAll('.card').forEach(b => b.onclick = () => { const c = foes.find(q => q.id === +b.dataset.id); if (c) toast(nameOf(c) + ': ' + c.traits.map(t => does(c, t)).join(' ') + (L.awake(c) ? ` ${cbName(L.comboOf(c))}: ${known(L.comboOf(c)) ? T('cb')[L.comboOf(c)][1] : T('cb')[L.comboOf(c)][2]}` : ''), 4600); });
  function tapMap(i) {
    if (busy || i == null) return; if (!L.sees(S, i)) return toast(T('fogT')); const can = L.reach(S, S.pos, S.steps), k = L.siteAt(S, i), rival = L.packAt(S, i), m = L.mate(S);
    if (m && m.pos === i && i !== S.pos && i !== L.HOME && !rival) return switchTo(1 - S.cap);
    if (i === S.pos && k && k.type === 'event' && !k.foes) return happening(k); if (i === S.pos && !(k && k.type === 'castle')) return L.calm(S) && !L.joined(S) ? undefined : stall();
    if (!k && !rival) {
      if (S.tiles[i] === 'peak' || S.tiles[i] === 'lake') return;
      if (can[i] !== undefined) return void goTo(i);
      return toast(S.steps ? T('far') : T('nosteps'));
    }
    mapUi.sel = i; const p = i === S.pos ? null : L.pathTo(S, S.pos, i); mapUi.path = p;
    let head, text, foes = null, lair = null;
    if (rival) { head = T('champion'); text = T('championd'); foes = rival.foes; }
    else {
      const own = k.owner === 1 ? 1 : 0; head = T(k.type === 'castle' || k.type === 'fort' ? k.type + own : k.type);
      if (k.type === 'event') head = T('ev')[k.ev][0]; if (k.type === 'mark') head = T('markN')[S.biome];
      text = k.type === 'event' ? T('ev')[k.ev][k.foes ? 2 : 1] : k.type === 'mark' ? T(k.been ? 'markBeen' : 'markD') : k.type === 'castle' ? T('castle' + own + 'd') : k.type === 'nest' && k.rest ? T('nestr', k.rest) : T(k.type + 'd', L.pasture(S)); if (L.guarded(S, i)) foes = L.foesOf(S, { fight: k.type, site: k }); if (k.type === 'nest' && k.alpha && !k.rest) { head = T('alphaH'); text = T('alphaD'); } if (own && k.type === 'castle' && S.boss) { lair = S.boss.c; faces.set(lair.id, lair); head = nameOf(lair); } if (k.type === 'beast' && S.boss) { lair = S.boss.c; faces.set(lair.id, lair); head = nameOf(lair); }
    }
    const ok = can[i] !== undefined, far = p && !ok, war = !!foes, sq = L.squad(S), what = rival ? { fight: 'champion', rv: rival === S.rival2 ? 1 : 0 } : k && war ? { fight: k.type === 'event' ? 'nest' : k.type, site: k } : null;
    const pct = Math.round(L.WALL * 100), n = L.towers(S).length, wall = rival || !k || S.region < 5 || k.owner !== 1 ? '' : k.type === 'castle' ? `<p class="path wall ${n ? '' : 'q1'}">${n ? I.tower.repeat(n) : I.ok}<span>${n ? T('wallN', n, n * pct) : T('wall0')}</span></p>` : k.type === 'fort' ? `<p class="path wall">${I.tower}<span>${T('wallF', pct)}</span></p>` : '';
    const s = sheet(`${k && !rival && (k.type === 'event' || k.type === 'mark') ? sight(k) : ''}<h2>${head}</h2>${lair ? `${k.type === 'beast' ? `<div class="row who"><div class="big king">${I.crown}${face(lair, 124)}</div><div>${pill(lair.rare)}<p>${lair.traits.map(t => `${I[t]} ${T('tr')[t][0]}`).join('<br>')}</p></div></div><p>${T('beastHow', L.gifted(L.chief(S), 'mena') ? 2 : 4, L.HUNT.nets)}</p><p class="${S.snares < L.HUNT.nets ? 'low' : 'note'}">${I.net} ${T('huntNets', S.snares)}</p>` : `<div class="row who"><div class="big">${face(lair, 124)}</div><div><span class="pill q5">${T('giant')}</span><p>${T('giantD')}</p></div></div>`}` : `<p>${text}</p>`}${wall}${foes ? `<p><b>${T('inside')}:</b></p><div class="grid">${foes.map(c => card(c, '', true, 'lv')).join('')}</div>${meetBox(foes)}${crewBox}` : ''}${i !== S.pos && !p ? `<p class="note">${T(S.known ? 'nowayFog' : 'noway')}</p>` : ''}${far ? `<p class="note">${S.steps ? T('far') : T('nosteps')}</p>` : ''}${war ? `<p class="low" id="tired" ${sq.length ? 'hidden' : ''}>${T('tired')}</p>` : ''}<div class="row foot"><button class="quiet" data-x>${T('close')}</button>${p && war ? hornBtn(ok && sq.length) : ''}${p ? `<button class="main" id="go" ${(!ok && !S.steps) || (war && ok && !sq.length) ? 'disabled' : ''}>${ok ? T(war ? 'attack' : 'go') : T('nearer')}</button>` : ''}</div>`, () => { mapUi.sel = mapUi.path = null; });
    if (foes) peek(s, foes);
    const go = s.querySelector('#go'); if (go) go.onclick = () => { sfx('tap'); hide(); goTo(i); }; const hb = s.querySelector('#hb'); if (hb) hb.onclick = () => { hide(); goTo(i, true); }; if (foes) crew(s, foes, () => { const none = !L.squad(S).length; s.querySelector('#tired').hidden = !none; if (go) go.disabled = (!ok && !S.steps) || (ok && none); if (hb) hb.disabled = !ok || none; }, false, what);
  }
  // A place where something is to be decided: a picture, a few words, and what each choice brings.
  const sight = k => { if (k.d && k.d.c) faces.set(k.d.c.id, k.d.c); return `<canvas class="scene" data-scene="${S.biome}" data-what="${k.type === 'mark' ? 'mark' : k.ev}" data-who="${k.d && k.d.c ? k.d.c.id : ''}" width="680" height="280"></canvas>`; };
  const pays = c => c.hay ? `−${T('price', c.hay)}` : c.dust ? `−${T('dustN', c.dust)}` : '';
  function happening(k) {
    const W3 = T('ev')[k.ev], list = L.choices(S, k), d = k.d, best = L.prettiest(S), s = sheet(`${sight(k)}<h2>${W3[0]}</h2><p>${W3[1]}</p>${k.ev === 'stray' ? `<div class="grid">${card(d.c, '', true, 'lv')}</div>` : k.ev === 'hermit' ? `<p class="path rule"><span>${I[d.t]} <b>${T('tr')[d.t][0]}.</b> ${T('tr')[d.t][1]}</span></p>` : ''}
      <div class="opts">${list.map(c => { const [head, say2] = T('evo2')[c.id]; return `<button data-o="${c.id}" ${c.can ? '' : 'disabled'}><b>${head}</b>${pays(c) ? `<em>${pays(c)}</em>` : ''}<span>${typeof say2 === 'function' ? say2(d, best ? nameOf(best) : '', best ? best.rare : 0) : say2}</span></button>`; }).join('')}</div><div class="row foot"><button class="quiet" data-x>${T('evLater')}</button></div>`);
    if (k.ev === 'stray') peek(s, [d.c]); s.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { sfx('tap'); b.dataset.o === 'learn' ? pupil(k) : decide(k, b.dataset.o); });
  }
  // Who shall learn from the hermit? A second ability would be replaced, and that is said before.
  function pupil(k, who = null) {
    const t = k.d.t, list = L.pupils(S, k).sort((a, b) => !!a.out - !!b.out || L.power(b) - L.power(a)), y = who ? $('#sheet').scrollTop : 0, fits = who && L.comboFor(who.traits[0], t), s = sheet(`<h2>${T('pupilH')}</h2><p>${I[t]} <b>${T('tr')[t][0]}.</b> ${T('tr')[t][1]}</p><div class="grid">${list.map(c => card(c, who === c ? 'on' : '', true, true)).join('')}</div><div class="row foot">${who ? `<p class="why ${who.traits[1] ? 'on' : ''}">${who.traits[1] ? T('pupilLose', nameOf(who), T('tr')[who.traits[1]][0]) : fits && op('rise') ? T('cbFit') : ''}</p>` : ''}<button class="quiet" id="bk">${T('close')}</button><button class="main" id="ok" ${who ? '' : 'disabled'}>${T('pupilGo')}</button></div>`, () => happening(k)); s.scrollTop = y;
    s.querySelectorAll('.card').forEach(b => b.onclick = () => { sfx('tap'); pupil(k, list.find(c => c.id === +b.dataset.id)); }); s.querySelector('#bk').onclick = () => { sfx('tap'); leave(() => happening(k)); }; s.querySelector('#ok').onclick = () => decide(k, 'learn', who);
  }
  async function decide(k, id, who) {
    const pic = sight(k), kind = k.ev, res = L.choose(S, k, id, who); if (!res) return; hide(); hud(); save(); sfx(res.fight ? 'lp' : res.c || res.egg ? 'hatch' : res.dust ? 'star' : 'coin'); if (res.c) { faces.set(res.c.id, res.c); say(res.c, .3); }
    const got = [res.hay && `<span>${I.hay} <b>+${res.hay}</b></span>`, res.dust && `<span>${I.dust} <b>+${res.dust}</b></span>`, res.nets && `<span>${I.net} <b>+${res.nets}</b></span>`, hornBit(res.horns)].filter(Boolean).join('');
    if (res.fight) { const what = { fight: 'nest', site: k }, how = await ask(`${pic}<h2>${T('ev')[kind][0]}</h2><p>${T('evRes')[id]}</p><div class="grid">${k.foes.map(c => card(c, '', true, 'lv')).join('')}</div>${meetBox(k.foes)}${crewBox}`, T('attack'), s => { peek(s, k.foes); crew(s, k.foes, () => { s.querySelector('#ok').disabled = !L.squad(S).length; }, false, what); }, hornBtn(true)); return how ? blast(what) : fight(what); }
    const txt = T('evRes')[id]; await ask(`${pic}<div class="mid"><h2>${T('ev')[kind][0]}</h2><p>${typeof txt === 'function' ? txt(res.c ? nameOf(res.c) : '') : txt}</p>${got ? `<p class="gain2">${got}</p>` : ''}${res.egg ? `<canvas class="egg pop" data-egg="${res.egg.hue}" width="138" height="156"></canvas>` : ''}${res.c && id !== 'parade' ? `<div class="big pop">${face(res.c, 150)}</div><h3>${nameOf(res.c)}</h3><p>${rarity(res.c)}</p>` : ''}${res.up ? `<div class="mini burst">${res.up.map(c => { faces.set(c.id, c); return face(c, 62); }).join('')}</div>` : ''}</div>${res.c && id === 'learn' ? abil(res.c) : ''}${noted(res.note)}`, T('cont')); hud(); save();
  }
  async function markInfo(m) { const say3 = T('markGift')[m.gift + (m.gift === 'eggs' && m.n ? '0' : '')], gift = typeof say3 === 'function' ? say3(m.n) : say3; sfx('win'); hud(); await ask(`${sight({ type: 'mark' })}<div class="mid"><h2>${T('markN')[S.biome]}</h2><p>${gift}</p></div>`, T('cont')); hud(); save(); }
  async function endTurn() {
    if (S.hunt) return nightfall(); if (busy) return; busy = true; sfx('tap'); mapUi.sel = mapUi.path = null; const moved = mapUi.moved = new Map(L.packs(S).map(v => [v, v.rest ? null : v.pos])), news = L.endTurn(S); hud(); toast(T('income', news.hay), 1500);
    for (const { v, path } of news.paths) { if (path.length > 1 && news.lost.length && !onView(v.pos) && L.sees(S, v.pos)) { look(v.pos); await wait(420); } moved.set(v, null); for (let k = 1; k < path.length; k++) if (L.sees(S, path[k])) await stepTo(path[k - 1], path[k], 260, 1, v.foes); mapUi.mover = null; moved.set(v, v.pos); }
    mapUi.mover = null; mapUi.moved = null; if (news.turned) { look(S.pos); toast(T('capHit', capName(L.chief(S))), 2600); await wait(900); }
    if (news.lost.length && lay.moves && !onView(S.pos)) { await wait(700); look(S.pos); }
    if (S.turn === L.siegeAt(S) - 2) toast(T('march', 3), 4200);
    if (news.nests.length) { mapUi.glow = { at: news.nests, k: 0 }; const f = mapUi.glow; tween(1500, k => { f.k = k; }).then(() => { if (mapUi.glow === f) mapUi.glow = null; }); if (!news.lost.length) toast(T('nestNew', news.nests.length), 2600); }
    if (news.lost.length) toast(T('lost' + news.lost[0]), 3000); else if (news.track) toast(T('trkGot'), 2600); else if (!news.nests.length && op('arena') && S.arena && S.arena.t % L.EVERY === 0 && (S.seen.ar || 0) < 3) { S.seen.ar = (S.seen.ar || 0) + 1; toast(T('arReadyT'), 2600); }
    for (const c of news.hatched) { room(c); faces.set(c.id, c); await reveal(c, noted(news.notes.find(q => q.id === c.id))); }
    if (news.season && news.season.shown && op('arena')) await seasonEnd(news.season); if (!news.fight && L.friendDue(S)) await welcome(); busy = false; hud(); save();
    if (news.fight) {
      const siege = news.fight === 'siege', what = { fight: news.fight, rv: news.rv || 0 }, foes = L.packOf(S, what).foes;
      if (!L.squad(S).length) { if (siege) return fallen(); S.pos = L.HOME; S.steps = 0; toast(T('lossD'), 3500); return hud(); }
      const how = await ask(`<h2>${T(siege ? 'siege' : 'ambush')}</h2>${siege ? `<p>${T('siegeD')}</p>` : ''}<div class="grid">${foes.map(c => card(c, '', true, 'lv')).join('')}</div>${meetBox(foes)}${crewBox}`, T('defend'), s => crew(s, foes, () => { s.querySelector('#ok').disabled = !L.squad(S).length; }, false, what), hornBtn(true)); how ? blast(what) : fight(what);
    }
  }
  async function reveal(c, extra = '') {
    faces.set(c.id, c); sfx('hatch'); say(c, .65); await ask(`<div class="mid"><h2>${T('hatched')}</h2><div class="big">${face(c, 150)}</div><h3>${nameOf(c)}</h3><p>${rarity(c)}</p><p class="st">${stat('atk', c.atk)} ${stat('hp', c.max)} ${stat('spd', c.spd)} ${might(c)}</p></div>${c.mut ? `<p class="noted big1 mid">${T('mut')[c.mut]}</p>` : ''}${abil(c)}${extra}`, T('cont')); delete c.mut;
  }
  const room = c => L.join(S, c);
  async function fallen() { sfx('loss'); await ask(`<h2>${T('fallen')}</h2><p>${T('fallenD')}</p>`, T('again')); S.region--; L.nextRegion(S); toMap(); }

  /* ---------- creatures, hatchery, options ---------- */
  let amount = 1;
  const grown = (c, f) => { const k = { ...c, up: { ...c.up }, gene: { ...c.gene }, paid: { ...c.paid } }; f(k); return k; }, rich = { hay: 1e12, dust: 1e12 };
  const values = c => `${T('cost')} ${c.cost} · ${T('atk')} ${c.atk} · ${T('hp')} ${c.hp}/${c.max} · ${T('spd')} ${c.spd}`;
  const gains = (c, f) => { const k = grown(c, f), li = (n, a, b) => a === b ? '' : `${n} ${a} → ${b}`; return [li(T('hp'), c.max, k.max), li(T('atk'), c.atk, k.atk), li(T('cost'), c.cost, k.cost)].filter(Boolean).join(' · '); };
  // three roads, one panel each: hay for levels, stardust for stars, others of the same species for the rarity
  function feeding(c) {
    const top = L.cap(c.star), full = c.lvl >= top;
    return `<section class="path"><div class="line"><h3>${I.hay} ${T('level', c.lvl)} <small>${T('ofLvl', top)}</small></h3>${full ? '' : `<span class="chips">${[1, 5, 99].map(n => `<button data-n="${n}" class="${amount === n ? 'on' : ''}" aria-pressed="${amount === n}">${n === 99 ? T('most') : '×' + n}</button>`).join('')}</span>`}</div><i class="bar"><s style="width:${100 * c.lvl / top}%"></s></i>${full ? `<p class="note">${T(c.star >= L.MAXSTAR ? 'topLvl' : 'capLvl')}</p>` : `<div class="row">${['hp', 'atk'].map(k => {
      const can = L.feedMax(S, c, k, amount), n = can || 1, after = grown(c, q => L.feed(rich, q, k, n)); return `<button class="main fd" data-k="${k}" data-n="${n}" ${can ? '' : 'disabled'}>${I[k]} ${T(k)} +${k === 'hp' ? after.max - c.max : after.atk - c.atk}<small>${n > 1 ? T('levels', n) + ' · ' : ''}${T('price', L.feedCost(c, k, n))}</small></button>`;
    }).join('')}</div>`}</section>`;
  }
  function starring(c) {
    const n = L.needStar(c), can = L.canStar(S, c), full = n && c.lvl >= n.lvl;
    return `<section class="path"><div class="line"><h3>${I.dust} ${T('stars')}</h3><span class="lab">${starry(c.star, true)} ${starName(c.star)}</span></div>${n ? `${full ? `<p>${gains(c, q => L.setStar(q, c.star + 1))} · ${T('capL')} ${L.cap(c.star)} → ${L.cap(c.star + 1)}</p>` : `<p class="note">${T('starAt', n.lvl)}</p>`}<button class="${full ? 'main' : ''} ${can ? 'pulse2' : ''}" id="asc" ${can ? '' : 'disabled'}>${T('starB', starName(c.star + 1))}<small>${T('dustN', n.dust)}${S.dust < n.dust ? ' · ' + T('have', S.dust) : ''}</small></button>` : `<p class="note">${T('topStar')}</p>`}</section>`;
  }
  function rising(c) {
    const n = L.needRise(c), kin = L.kinOf(S, c), can = L.canRise(c); if (!n) return `<section class="path q7"><div class="line"><h3>${T('rarity')}</h3>${pill(c.rare)}</div><p class="note">${T('topRare')}</p></section>`;
    const row = (ok, t) => `<li class="${ok ? 'ok' : ''}">${ok ? I.ok : I.no}<span>${t}</span></li>`, all = c.kin >= n.kin;
    return `<section class="path rise q${c.rare + 1}"><div class="line"><h3>${T('rarity')}</h3><span class="lab">${pill(c.rare)} → ${pill(c.rare + 1)}</span></div><p>${T('gifts')[c.rare + 1]}</p><ul>${row(c.lvl >= n.lvl, T('level', n.lvl))}${row(all, `${T('kin', T('sp')[c.sp])} ${Math.min(c.kin, n.kin)}/${n.kin}`)}</ul>${all ? '' : kin.length ? `<button id="kin">${T('kinGive', kin.length)}</button>` : `<p class="note">${T('kinHow')}</p>`}${all ? `<button class="main ${can ? 'pulse2' : ''}" id="up" ${can ? '' : 'disabled'}>${T('riseB', T('rar')[c.rare + 1])}</button>` : ''}</section>`;
  }
  /* The team screen: three teams side by side, who is in, who waits. Tapping somebody opens a page of its own with a way back. */
  let seenY = 0, swap = null, before = null;
  const byPower = list => list.slice().sort((a, b) => L.power(b) - L.power(a));
  const decks = (all = true, fit = false, free = all || fit) => `<div class="teams">${S.decks.map((d, n) => { const list = L.deck(S, n), m = L.mate(S), q = n === S.deck ? L.chief(S) : m && m.deck === n ? m : null; return `<button data-deck="${n}" class="${n === S.deck ? 'on' : ''}" aria-pressed="${n === S.deck}" ${!all && !list.length || q === m && m && !free ? 'disabled' : ''}>${q ? bust(q.k) : ''}${T('team', n + 1)}<small>${list.length ? might(L.force(fit ? list.map(c => ({ ...c, ko: false })) : list)) : T('slot')}</small></button>`; }).join('')}</div>`;
  function tile(c, inside) {
    faces.set(c.id, c); return `<div class="tile q${c.rare} ${c.ko ? 'off' : ''} ${swap && inside ? 'call2' : ''}"><button class="card" data-id="${c.id}" aria-label="${nameOf(c)}, ${T('power')} ${L.power(c)}, ${T('level', c.lvl)}, ${rankOf(c)}, ${T('cost')} ${c.cost}${c.ko ? ', ' + T('ko') : ''}"><span class="co">${c.cost}</span>${ready2(c) ? `<span class="up">${I.up}</span>` : ''}${face(c, 66)}${stars(c)}<i class="hpb ${c.hp * 2 <= c.max ? 'bad' : ''}"><s style="width:${100 * c.hp / c.max}%"></s></i>${might(c)}<span class="lv">${c.ko ? T('ko') : T('level', c.lvl)} <span class="tr">${c.traits.map(t => I[t]).join('')}${spark(c)}</span></span></button>${L.withMate(S, c) ? bust(L.mate(S).k) : ''}${swap ? '' : `<button class="sw ${inside ? 'out' : 'in'}" data-sw="${c.id}" aria-label="${nameOf(c)}: ${T(inside ? 'toBench' : 'toTeam')}">${inside ? '−' : '+'} ${T(inside ? 'putOut' : 'putIn')}</button>`}</div>`;
  }
  function stall(open = null, y = seenY) {
    L.sync(S); const c = S.roster.find(k => k.id === open); if (c) return detail(c, y === seenY ? 0 : y); seenY = y;
    const team = byPower(L.deck(S)), rest = byPower(S.roster.filter(k => k.out)), inc = swap && S.roster.find(k => k.id === swap), more = L.extendCost(S); if (!inc) swap = null;
    const s = sheet(`${headed('stall')}${op('book') ? decks() : ''}
      <div class="line"><h3>${S.caps ? `${bust(L.chief(S).k)} ` : ''}${T('ofSix', team.length, L.teamMax(S))}</h3><span class="row2">${before ? `<button id="undo" class="quiet">${T('undoB')}</button>` : ''}${op('book') || S.roster.length > L.SQUAD ? `<button id="best" class="${team.length ? '' : 'main pulse2'}">${I.pow} ${T('best', L.teamMax(S))}</button>` : ''}</span></div>
      ${inc ? `<div class="path ask"><p><b>${T('swapQ', nameOf(inc))}</b></p><button id="noswap">${T('cancel')}</button></div>` : ''}
      <div class="tiles">${team.map(k => tile(k, true)).join('')}${Array.from({ length: Math.max(0, L.teamMax(S) - team.length) }, () => `<div class="tile free">${T('slot')}</div>`).join('')}</div>${op('book') ? `<p class="note">${T('autoS')}</p>` : ''}
      ${rest.length ? `<h3>${T('bench')} <small class="note">${rest.length}</small></h3><div class="tiles">${rest.map(k => tile(k, false)).join('')}</div>` : ''}
      <section class="path room"><div class="line"><b>${T('ofAll', S.roster.length + S.eggs.length, L.rooms(S))}</b>${S.region > 2 && more ? `<button id="ext" ${L.canExtend(S) ? '' : 'disabled'}>${T('extend', L.ROOM[2])}<small>${T('price', more)}</small></button>` : ''}</div></section>
      <div class="row foot"><button class="quiet" data-x>${T('toMapB')}</button><button id="nt" ${S.hay < L.snareCost(S) ? 'disabled' : ''}>${T('buyNet', L.snareCost(S))}</button></div>`, () => { swap = before = null; seenY = 0; manned(); });
    s.scrollTop = y; const again = (at = s.scrollTop) => { hud(); save(); stall(null, at); }, on = (q, f) => { const e = s.querySelector(q); if (e) e.onclick = f; };
    s.querySelectorAll('[data-deck]').forEach(b => b.onclick = () => { const w = S.cap; L.useDeck(S, +b.dataset.deck); if (S.cap !== w) look(S.pos); swap = before = null; sfx('tap'); again(); });
    s.querySelectorAll('.card').forEach(b => b.onclick = () => {
      const q = S.roster.find(k => k.id === +b.dataset.id); if (inc && !q.out) { L.put(S, inc, q); swap = before = null; sfx('place'); say(inc, .06); again(); return toast(T('swapped', nameOf(inc), nameOf(q)), 2200); }
      swap = null; sfx('tap'); say(q, .06); seenY = s.scrollTop; detail(q);
    });
    s.querySelectorAll('.sw').forEach(b => b.onclick = () => { const q = S.roster.find(k => k.id === +b.dataset.sw); before = null; if (L.put(S, q)) { sfx(q.out ? 'tap' : 'place'); return again(); } swap = q.id; sfx('tap'); again(0); });
    on('#best', () => { before = S.decks[S.deck].slice(); swap = null; L.best(S); if (before.length === S.decks[S.deck].length && before.every(id => S.decks[S.deck].includes(id))) before = null; sfx('coin'); again(0); toast(T('bestT', S.deck + 1, L.teamMax(S)), 2200); });
    on('#undo', () => { S.decks[S.deck] = before; before = null; L.sync(S); sfx('tap'); again(); }); on('#noswap', () => { swap = null; sfx('tap'); again(); });
    on('#toBook', () => { const at = s.scrollTop; sfx('tap'); book(null, null, () => stall(null, at)); }); on('#ext', () => { if (L.extend(S)) { sfx('hatch'); again(); toast(T('extended', L.rooms(S)), 2200); } }); on('#nt', () => { S.hay -= L.snareCost(S); S.snares++; sfx('net'); again(); });
  }
  // Nobody should stand on the map with an empty team.
  function manned() { if (!L.deck(S).length && S.roster.length) { L.best(S); toast(T('wasEmpty'), 3000); } hud(); save(); }
  function detail(c, y = 0) { S.seen.stall = 1;
    const v = L.freeValue(c), all = [...byPower(L.deck(S)), ...byPower(S.roster.filter(k => k.out))], at = all.indexOf(c), step = n => all[(at + n + all.length) % all.length], back = () => stall(null, seenY);
    const s = sheet(`<div class="head"><button id="bk">${I.back} ${T('toTeamV')}</button><span class="row2"><button id="prev" aria-label="${T('prevC')}">${I.back}</button><button id="next" aria-label="${T('nextC')}">${I.fwd}</button>${op('book') ? `<button id="toBook" aria-label="${T('book')}">${I.book}</button>` : ''}</span></div>
      <div class="row who"><div class="big">${face(c, 124)}</div><div><h3>${nameOf(c)}</h3><p class="power">${might(c)} <small>${T('power')}</small></p><p>${rarity(c)}</p><p>${values(c)}</p><p class="note">${T('furs')[c.look.p]}${c.gen ? ' · ' + T('gen', c.gen) : ''}</p>${c.ko ? `<span class="tag">${T('ko')}</span>` : ''}</div></div>
      ${L.canEvolve(c) && op('stars') ? `<button class="main go pulse2" id="ev">${I.up} ${T('evoGo')}</button>` : ''}${feeding(c)}${op('stars') ? starring(c) : ''}${op('rise') ? rising(c) : ''}${abil(c)}${comboBox(c)}${op('stars') ? `<button class="quiet" id="road">${T('road')}</button>` : ''}${c.evo ? `<p><span class="tag">${T({ skill: 'evoSkill', body: 'evoBody', both: 'evoBoth' }[c.evo])}</span></p>` : L.canEvolve(c) ? '' : `<p class="note">${T('evoAt', L.EVO)}</p>`}${c.cool ? `<p class="note">${T('cool', c.cool)}</p>` : ''}<button class="quiet" id="fr" ${S.roster.length < 2 ? 'disabled' : ''}>${T('free')}<small>${op('stars') ? T('freeFor', v.hay, v.dust) : '+' + T('price', v.hay)}</small></button>
      <div class="row foot"><button class="main" data-x>${T('toTeamV')}</button><button id="mv">${T(c.out ? 'toTeam' : 'toBench')}</button></div>`, back);
    s.scrollTop = y; const again = () => { hud(); save(); detail(c, s.scrollTop); }, on = (q, f) => { const e = s.querySelector(q); if (e) e.onclick = f; };
    on('#bk', () => { sfx('tap'); leave(back); }); on('#prev', () => { sfx('tap'); say(step(-1), .06); detail(step(-1), s.scrollTop); }); on('#next', () => { sfx('tap'); say(step(1), .06); detail(step(1), s.scrollTop); });
    on('#toBook', () => { const p = s.scrollTop; sfx('tap'); book(c.sp, null, () => detail(c, p)); });
    on('#ev', () => { sfx('tap'); evolution(c); }); on('#road', () => { sfx('tap'); road(c); }); on('#kin', () => { sfx('tap'); kin(c); }); on('#asc', () => raise(c, 'star')); on('#up', () => raise(c, 'rare'));
    s.querySelectorAll('.chips button').forEach(e => e.onclick = () => { amount = +e.dataset.n; sfx('tap'); again(); });
    s.querySelectorAll('.fd').forEach(e => e.onclick = () => { if (L.feed(S, c, e.dataset.k, +e.dataset.n)) { sfx('heal'); again(); if (L.ripe(S).includes('stars')) opened().then(() => detail(c)); } });
    on('#mv', () => { before = null; if (L.put(S, c)) { sfx(c.out ? 'tap' : 'place'); return again(); } swap = c.id; sfx('tap'); stall(null, 0); });
    twice(s.querySelector('#fr'), T('freeSure'), () => { L.release(S, c); hud(); save(); back(); });
  }
  // Before a fight: how strong are they, how strong are we, and which team shall go?
  const crewBox = '<div id="crew" class="path"></div>';
  function crew(s, foes, after = () => {}, fit = false, what = null) {
    const e = s.querySelector('#crew'); if (!e) return; L.sync(S); const mine = fit ? L.deck(S).map(c => ({ ...c, ko: false, hp: c.max })) : L.squad(S), a = L.force(mine), b = L.force(foes.map(c => ({ ...c, ko: false })));
    e.innerHTML = `<div class="line"><b>${T('yours')}</b><span class="vs ${a >= b ? 'ok' : 'low'}">${might(a)} : ${might(b)}</span></div><div class="mini">${mine.map(c => { faces.set(c.id, c); return face(c, 40); }).join('')}</div>${op('book') ? `${decks(false, fit, fit || !!what && what.fight === 'siege')}<button id="best2">${I.pow} ${T('best', L.teamMax(S))}</button>` : ''}${what && horned() ? `<p class="look"><span id="look">${I.horn} ${T('hornL')}: …</span></p><p class="note">${T('hornB')}: ${T('hornD')}</p>` : ''}`; paintFaces(e); if (what && horned()) prospects(e.querySelector('#look'), what);
    e.querySelectorAll('[data-deck]').forEach(q => q.onclick = () => { L.useDeck(S, +q.dataset.deck); sfx('tap'); save(); crew(s, foes, after, fit, what); after(); }); if (e.querySelector('#best2')) e.querySelector('#best2').onclick = () => { L.best(S); sfx('coin'); save(); crew(s, foes, after, fit, what); after(); toast(T('bestT', S.deck + 1, L.teamMax(S)), 2000); };
  }
  // Others of the same species share their star. Each counts as much as its rarity.
  function kin(c, picked = new Set()) {
    const n = L.needRise(c), all = L.kinOf(S, c), sum = [...picked].reduce((a, id) => { const k = all.find(q => q.id === id); return a + L.worth(k) + k.kin; }, 0);
    const s = sheet(`<h2>${T('kin', T('sp')[c.sp])}</h2><p>${T('kinD', c.kin, n.kin)}</p><div class="grid">${all.map(k => card(k, picked.has(k.id) ? 'on' : '', false, true)).join('')}</div><div class="row foot"><button class="quiet" id="bk">${T('close')}</button><button class="main" id="ok" ${sum ? '' : 'disabled'}>${T('kinDo', sum)}</button></div>`, () => stall(c.id));
    s.querySelectorAll('.card').forEach(e => e.onclick = () => { const id = +e.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); sfx('tap'); kin(c, picked); }); s.querySelector('#bk').onclick = () => { sfx('tap'); leave(() => stall(c.id)); };
    s.querySelector('#ok').onclick = () => { for (const id of picked) L.offer(S, c, all.find(k => k.id === id)); sfx('heal'); hud(); save(); stall(c.id); };
  }
  // The book: a tab per species, silhouettes for what is still missing, and how to get it.
  let leaf = 'whistlet';
  function book(sp = null, pick = null, back = () => {}) {
    if (sp) leaf = sp; sp = leaf; const all = L.found(S), P = S.book[sp] || {}, n = L.paged(S, sp), keys = L.slots(sp), nextP = L.PRIZES.findIndex(q => all < q), goal = L.PAGE.find(q => n < q), pct = q => Math.round(q * L.BOND * 100), ALLN = L.ENTRIES, PG = keys.length;
    const own = L.SPECIES[sp].trait, giver = t => T('sp')[Object.keys(L.SPECIES).find(k => L.SPECIES[k].trait === t)];
    const model = (q, k, e, id) => { const c = L.dress(L.make(q, () => .5), S.world, () => .5); c.id = id; if (k !== '-') c.traits.push(k); if (e) { c.hue = e.hue; c.look = e.look; if (e.r) L.setTier(c, e.r); } faces.set(id, c); return c; };
    const pic = (c, has, px) => `<canvas data-c="${c.id}" data-lazy="1" ${has ? '' : 'data-shade="1"'} width="${px * 3}" height="${px * 3}"></canvas>`;
    const tabs = Object.keys(L.SPECIES).map((q, i) => { const m = L.paged(S, q); return `<button class="tab ${q === sp ? 'on' : ''}" data-sp="${q}" aria-label="${T('sp')[q]} ${m}/${PG}" aria-pressed="${q === sp}">${pic(model(q, '-', (S.book[q] || {})['-'], -200 - i), m > 0, 40)}<small>${m}/${PG}</small></button>`; }).join('');
    const cells = keys.map((k, i) => { const r = P[k] && P[k].r, c = model(sp, k, P[k], -300 - i); return `<button class="ent ${r === undefined ? 'miss' : 'q' + r} ${pick === k ? 'on' : ''}" data-k="${k}" aria-label="${nameOf(c)}${r === undefined ? ', ?' : ', ' + T('rar')[r]}">${pic(c, r !== undefined, 62)}<span class="tr">${k === '-' ? I[own] : I[k]}</span></button>`; }).join('');
    let info = ''; if (pick) {
      const r = P[pick] && P[pick].r, c = faces.get(-300 - keys.indexOf(pick)), pair2 = L.matchFor(S, sp, pick); info = `<div class="tell"><h3>${pick === '-' ? T('plain', nameOf(c)) : nameOf(c)}</h3><p>${r === undefined ? '' : T('bestSeen') + ' ' + pill(r) + '<br>'}${pick === '-' ? T('howPure', T('tr')[own][0]) + ' ' + T('livesIn', T('land')[L.homeOf(sp)], L.rooted(sp)) : T('howMix', T('sp')[sp], T('tr')[pick][0], giver(pick))}</p>${pair2 ? `<button class="${r === undefined ? 'main' : ''}" id="mate">${T('bookBreed')}</button>` : ''}</div>`;
    }
    const top = $('#sheet').querySelector('.ent') ? $('#sheet').scrollTop : 0, s = sheet(`<div class="head"><h2>${T('book')}</h2><span class="cnt">${all}/${ALLN}</span></div><div class="track"><i class="bar r3"><s style="width:${100 * all / ALLN}%"></s></i>${L.PRIZES.map(q => `<u style="left:${100 * q / ALLN}%" class="${all >= q ? 'got' : ''}"></u>`).join('')}</div><p>${nextP < 0 ? T('bookFull') : T('nextPrize', L.PRIZES[nextP] - all, T('prizes')[nextP])}</p>
      <div class="tabs">${tabs}</div><div class="line"><h3>${T('sp')[sp]}</h3>${L.bonus(S, sp) ? `<span class="tag">${T('pageNow', pct(L.bonus(S, sp)))}</span>` : ''}</div><p class="note">${goal ? T('pageNext', goal - n, pct(L.bonus(S, sp) + 1)) : T('pageNext', 0, pct(L.PAGE.length))}</p><div class="ents">${cells}</div>${info || `<p class="note">${T('bookD')}</p>`}
      <div class="line"><h3>${T('combos')}</h3><span class="lab">${Object.values(S.combos || {}).filter(v => v === 2).length}/${Object.keys(L.COMBOS).length}</span></div><p class="note">${T('cbD')}</p><div class="cbf">${['all', ...L.TRAITS].map(t => `<button data-f="${t}" aria-label="${t === 'all' ? T('cbAll') : T('tr')[t][0]}">${t === 'all' ? T('cbAll') : I[t]}</button>`).join('')}</div><div id="cbl" aria-live="polite"></div>
      <div class="line"><h3>${T('furB')}</h3><span class="lab">${Object.keys(S.furs).length}/${L.FURS.length}</span></div><p class="chipsy">${L.FURS.map(f => `<span class="${f in S.furs ? 'got' : ''}">${f in S.furs ? T('furs')[f] : '?'}</span>`).join('')}</p>
      <div class="line"><h3>${T('giants')}</h3><span class="lab">${S.trophies.length}</span></div>${S.trophies.length ? `<div class="kids">${S.trophies.slice(-8).map((t, i) => { const c = L.make(t.sp, () => .5); c.traits.push(t.t); c.hue = t.hue; c.look = t.look; c.id = -400 - i; faces.set(c.id, c); return `<div class="tro">${pic(c, true, 74)}<span>${nameOf(c)}</span></div>`; }).join('')}</div>` : `<p class="note">${T('noGiants')}</p>`}
      <h3>${T('prizeB')}</h3><ul class="prz">${T('prizes').map((t, q) => `<li class="${all >= L.PRIZES[q] ? 'ok' : ''}">${all >= L.PRIZES[q] ? I.ok : I.no}<b>${L.PRIZES[q]}</b><span>${t}</span></li>`).join('')}</ul><div class="row foot"><button data-x>${T('close')}</button></div>`, back);
    // the table of combinations: one ability at a time, to begin with the one this page is about
    const pairs = t => { const list = Object.keys(L.COMBOS).filter(k => t === 'all' || L.COMBOS[k].includes(t)); s.querySelector('#cbl').innerHTML = `${t === 'all' ? '' : `<p>${I[t]} <b>${T('tr')[t][0]}.</b> ${T('tr')[t][1]} <span class="lab">${list.filter(k => known(k) === 2).length}/${list.length}</span></p>`}<ul class="cbs">${list.map(k => `<li class="${known(k) === 2 ? 'got' : known(k) ? 'seen' : ''}">${pairOf(k)}<div><b>${cbName(k)}</b>${known(k) === 1 ? ` <span class="note">${T('cbSeen')}</span>` : ''}<br>${cbText(k)}</div></li>`).join('')}</ul>`; s.querySelectorAll('.cbf button').forEach(e => { e.classList.toggle('on', e.dataset.f === t); e.setAttribute('aria-pressed', e.dataset.f === t); }); };
    pairs(cbPick || own); s.querySelectorAll('.cbf button').forEach(e => e.onclick = () => { sfx('tap'); pairs(cbPick = e.dataset.f); });
    s.scrollTop = top; slowFaces(s);
    s.querySelectorAll('.tab').forEach(e => e.onclick = () => { cbPick = null; sfx('tap'); book(e.dataset.sp, null, back); }); s.querySelectorAll('.ent').forEach(e => e.onclick = () => { sfx('tap'); book(sp, e.dataset.k === pick ? null : e.dataset.k, back); });
    const m = s.querySelector('#mate'); if (m) m.onclick = () => { const q = L.matchFor(S, sp, pick); pair[0] = q[0].id; pair[1] = q[1].id; slot = 0; sfx('tap'); hatchery(back.hatch ? null : () => book(sp, pick, back)); }; if (pick && s.querySelector('.tell')) s.querySelector('.tell').scrollIntoView({ block: 'nearest' });
  }
  // Many pictures at once: a few milliseconds per frame, so the page opens at once.
  function slowFaces(root) {
    const list = [...root.querySelectorAll('canvas[data-lazy]')], one = () => {
      const e = performance.now() + 7; while (list.length && performance.now() < e) { const v = list.shift(), c = faces.get(+v.dataset.c); if (!v.isConnected || !c) continue; const q = v.getContext('2d'), z = v.width; portrait(q, c, z); if (v.dataset.shade) { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#c9b799'; q.fillRect(0, 0, z, z); q.globalCompositeOperation = 'source-over'; } }
      if (list.length) requestAnimationFrame(one);
    }; one();
  }
  // How creatures grow, at a glance, so there is always a next goal in sight.
  function road(c) {
    const s = sheet(`<h2>${T('road')}</h2><section class="path"><h3>${I.hay} ${T('levelsB')}</h3><p>${T('roadHay')}</p></section><section class="path"><h3>${I.dust} ${T('stars')}</h3><p>${T('roadDust')}</p><ul class="tiers">${T('tier').map((t, k) => `<li class="${c && Math.floor((c.star - 1) / 3) === k && c.star ? 'now' : ''}">${starry(k * 3 + 3)}<b>${t}</b><span class="note">${T('upTo', L.cap(k * 3 + 3))}</span></li>`).join('')}</ul></section>
      ${!op('rise') ? '' : `<section class="path"><h3>${T('rarity')}</h3><p>${T('roadKin')}</p><ol class="road">${T('rar').map((q, k) => `<li class="q${k} ${c && c.rare === k ? 'now' : ''}">${pill(k)}<div>${k ? `<span class="note">${T('fromLvl', L.RISE[k - 1].lvl, L.RISE[k - 1].kin)}</span><br>${T('gifts')[k]}` : T('rareBorn')}${k && L.DAWN[k] ? `<br><span class="note">${T('wildAt', L.DAWN[k])}</span>` : ''}</div></li>`).join('')}</ol></section>`}<div class="row foot"><button data-x>${T('close')}</button></div>`, () => c ? stall(c.id) : options()); return s;
  }
  async function raise(c, what) {
    const was = { atk: c.atk, max: c.max, cap: L.cap(c.star), cost: c.cost, pow: L.power(c) }, up = what === 'star' ? L.addStar(S, c) : L.rise(S, c); if (!up) return; hud(); save(); sfx(what === 'star' ? 'star' : 'win'); say(c, .7);
    const li = (n, a, b) => a === b ? '' : `<li>${n} <b>${a} → ${b}</b></li>`;
    await ask(`<div class="mid"><h2>${T(what === 'star' ? 'starNew' : 'rareNew')}</h2><div class="big pop burst q${c.rare}">${face(c, 150)}</div><h3>${nameOf(c)}</h3><p>${what === 'star' ? `<span class="huge">${starry(c.star, true)}</span><br>${starName(c.star)}` : pill(c.rare)}</p><ul class="gain">${li(T('power'), was.pow, L.power(c))}${li(T('atk'), was.atk, c.atk)}${li(T('hp'), was.max, c.max)}${li(T('capL'), was.cap, L.cap(c.star))}${li(T('cost'), was.cost, c.cost)}</ul>${what === 'rare' ? `${noted(up.note)}<p class="path q${c.rare}">${T('gifts')[c.rare]}</p>` : ''}</div>`, T('cont')); stall(c.id);
  }
  // One choice per creature: both outcomes are shown before the player decides.
  function evolution(c, way = null) {
    if (c.rare >= 3) return evolved(c, 'both');
    const see = (w, id) => { const k = { ...c, id, evo: null, rare: Math.min(2, c.rare), up: { ...c.up } }; L.evolve(k, w); return k; }, A = see('skill', -2), Z = see('body', -3); faces.set(-2, A); faces.set(-3, Z); const t = c.traits[0];
    const opt2 = (w, k, head, text) => `<button class="slot way ${way === w ? 'on' : ''}" data-w="${w}" aria-pressed="${way === w}">${face(k, 110)}<b>${head}</b><span>${text}</span></button>`;
    const s = sheet(`<h2>${T('evo')}</h2><p>${T('evoD')}</p><div class="ways">${opt2('skill', A, T('evoSkill'), `${T('tr')[t][0]}: ${T('tr2')[t]}`)}${opt2('body', Z, T('evoBody'), T('evoBodyD', L.BULK * 100))}</div><div class="row foot"><button class="quiet" id="bk">${T('close')}</button><button class="main" id="do" ${way ? '' : 'disabled'}>${T('evoDo')}</button></div>`, () => stall(c.id));
    s.querySelectorAll('.way').forEach(e => e.onclick = () => { sfx('tap'); evolution(c, e.dataset.w); }); s.querySelector('#bk').onclick = () => { sfx('tap'); leave(() => stall(c.id)); };
    s.querySelector('#do').onclick = () => evolved(c, way);
  }
  async function evolved(c, way) {
    L.evolve(c, way); save(); hud(); sfx('hatch'); await ask(`<div class="mid"><h2>${T('evoDone')}</h2><div class="big pop">${face(c, 150)}</div><h3>${nameOf(c)}</h3><p>${rarity(c)}</p><p class="st">${stat('atk', c.atk)} ${stat('hp', c.max)} ${stat('spd', c.spd)}</p></div>${abil(c)}`, T('cont')); stall(c.id);
  }
  const pair = [null, null]; let slot = 0; const fresh = (sp, k) => (S.book[sp] || {})[k] === undefined ? ` <span class="nu in">${T('isNew')}</span>` : '', lowHp = f => Math.round((f.hp[0] + f.up.hp * L.GAIN.hp) * (1 + .3 * f.rare));
  // What could come of these two? Always the same four guesses for the same pair, and four that differ if possible.
  function guesses(a, b) {
    const r = L.rnd(a.id * 7919 + b.id * 104729 + S.world), all = [...Array(16)].map(() => L.offspring(a, b, r)), seen = {}, key = k => [k.look.h, k.look.p, Math.round(k.hue[0] / 30), k.traits[1]].join();
    const good = all.filter(k => !k.mut && !seen[key(k)] && (seen[key(k)] = 1)), A = good.filter(k => k.look.h === a.look.h), Z = good.filter(k => k.look.h !== a.look.h), out = []; while (out.length < 4 && (A.length || Z.length)) { if (Z.length) out.push(Z.shift()); if (A.length && out.length < 4) out.push(A.shift()); }
    for (const k of all) if (out.length < 4 && !out.includes(k)) out.push(k); out.forEach((k, n) => { k.id = -10 - n; k.star = 0; faces.set(k.id, k); }); return out;
  }
  let nest = null, gild = false;
  function hatchery(from) { S.seen.brood = 1;
    if (from !== undefined) nest = from;     const P = pair.map(id => S.roster.find(c => c.id === id) || null), [a, b] = P; let res = '?', note = T('hatchD'), can = false, kids = '';
    if (a && b) {
      const f = L.forecast(a, b, L.peak(L.top(S))); can = L.canBreed(S, a, b); const pv = L.offspring(a, b, () => .5); pv.id = -1; pv.bond = L.bondOf(S, a.sp); L.fit(pv); faces.set(-1, pv);
      res = `<canvas data-egg="${pv.hue}" width="200" height="230" class="egg2"></canvas><b>${T('child')}</b>`; kids = `<p><b>${T('kids')}</b></p><div class="kids">${guesses(a, b).map(k => face(k, 74)).join('')}</div><p class="note">${T('kidsD')}</p>`; note = `${T('level', f.lvl)}${f.star ? ' ' + starry(f.star) : ''} · ${T('cost')} ${f.cost} · ${T('atk')} ${pv.atk}+ · ${T('hp')} ${Math.round(lowHp(f) * (1 + pv.bond))}+ · ${T('spd')} ${f.spd}<br>${f.pool.length ? [T('tr')[f.first][0], f.pool.map(t => T('tr')[t][0] + fresh(a.sp, t)).join(T('or'))].join(' + ') : T('tr')[f.first][0] + fresh(a.sp, '-') + '. ' + T('pure')}<br>${pill(f.rare)}${f.luck ? ' · ' + T('luck', Math.round(f.luck * 100), T('rar')[f.rare + 1]) : f.wait ? ' · ' + T('luckAt', T('rar')[f.rare + 1], f.wait) : ''}`; const fits = [...new Set(f.pool.map(t => L.comboFor(f.first, t)).filter(Boolean))]; if (fits.length && op('rise')) kids = fits.map(k => `<section class="path cb"><div class="line"><b>${I.combo} ${T('cbFit')}</b>${pairOf(k)}</div><p>${known(k) ? `<b>${T('cb')[k][0]}:</b> ` : ''}${cbText(k)}</p></section>`).join('') + kids;
    }
    const total = S.roster.length + S.eggs.length, ill = P.find(c => c && (c.ko || c.cool)), why = S.eggs.length >= L.eggSlots(S) ? T('eggsFull', L.eggSlots(S), Math.min(...S.eggs.map(e => e.left))) : total >= L.rooms(S) ? T('full', L.rooms(S)) : S.hay < L.breedCost(S) ? T('needHay', S.hay, L.breedCost(S)) : ill ? ill.ko ? T('whyKo', nameOf(ill)) : T('whyCool', nameOf(ill), ill.cool) : a && b ? '' : T('pickTwo');      // said right where the button is
    const s = sheet(`${headed('hatch')}<p class="note tight">${T('places', S.eggs.length, L.eggSlots(S), total, L.rooms(S))}</p><div class="pair">${[0, 1].map(n => `<button class="slot ${slot === n ? 'on' : ''}" data-s="${n}">${P[n] ? face(P[n], 80) : ''}<span>${T(n ? 'gift' : 'body')}</span></button><span class="op">${n ? '=' : '+'}</span>`).join('')}<div class="res">${res}</div></div>
      ${kids}<p>${note}</p>${L.canGild(S, a, b) ? (() => { const f = L.forecast(a, b, L.peak(L.top(S))), p = L.gildCost(S, a, b), rich = S.dust >= p; if (!rich) gild = false; return `<button id="gild" class="gild ${gild ? 'on' : ''}" aria-pressed="${gild}" ${rich ? '' : 'disabled'}>${gild ? I.ok : I.dust}<span><b>${T('gild')}</b><small>${T('gildD', Math.round(f.luck * 100), Math.round(f.luck * 200), T('rar')[f.rare + 1])}</small></span><em>${I.dust} ${p}</em></button>`; })() : ''}<div class="grid">${S.roster.map(c => card(c, (pair.includes(c.id) ? 'on ' : '') + (c.ko || c.cool ? 'off' : ''))).join('')}</div>
      ${S.eggs.length ? `<p><b>${T('eggs')}</b></p><div class="eggs">${S.eggs.map(e => `<span><canvas data-egg="${e.c.hue}" width="138" height="156"></canvas> ${T('inTurns', e.left)}</span>`).join('')}</div>` : ''}
      <div class="row foot">${why ? `<p class="why ${a && b ? 'on' : ''}">${why}</p>` : ''}<button class="quiet" data-x>${T(nest ? 'close' : 'toMapB')}</button><button class="main" id="lay" ${can ? '' : 'disabled'}>${T('layEgg', L.breedCost(S))}</button></div>`, () => { const f = nest; nest = null; if (f) f(); });
    if (s.querySelector('#toBook')) s.querySelector('#toBook').onclick = () => { sfx('tap'); const home = () => hatchery(); home.hatch = true; book(a ? a.sp : null, null, home); };
    s.querySelectorAll('.slot').forEach(e => e.onclick = () => { slot = +e.dataset.s; sfx('tap'); hatchery(); });
    s.querySelectorAll('.card').forEach(e => e.onclick = () => {
      const c = S.roster.find(k => k.id === +e.dataset.id); if (c.ko) return toast(T('ko')); if (c.cool) return toast(T('cool', c.cool)); const at = pair.indexOf(c.id); if (at >= 0) { pair[at] = null; slot = at; } else { pair[slot] = c.id; slot = pair[1 - slot] ? slot : 1 - slot; } sfx('tap'); hatchery();
    });
    const gb = s.querySelector('#gild'); if (gb) gb.onclick = () => { const y = s.scrollTop; gild = !gild; sfx(gild ? 'star' : 'tap'); hatchery(); $('#sheet').scrollTop = y; };
    s.querySelector('#lay').onclick = () => { L.breed(S, a, b, Math.random, gild); gild = false; pair[0] = pair[1] = null; slot = 0; sfx('hatch'); hud(); save(); hatchery(); };
  }
  function options() {
    const two = (k, a, b, on) => `<div class="row" style="align-items:center"><b style="flex:1 1 100%">${T(k)}</b>${[a, b].map((t, n) => `<button data-k="${k}" data-n="${n}" class="${on === n ? 'main' : ''}" aria-pressed="${on === n}">${t}</button>`).join('')}</div>`;
    const s = sheet(`<h2>${T('more')}</h2><p class="note">${T('points', S ? S.score : 0, Math.max(opt.best || 0, S ? S.score : 0))}</p>${two('speed', '1×', '2×', opt.speed === 2 ? 1 : 0)}${two('music', T('on'), T('off'), opt.music ? 0 : 1)}${two('sfx', T('on'), T('off'), opt.sfx ? 0 : 1)}${Platform.real ? '' : two('lang', 'Deutsch', 'English', opt.lang === 'en' ? 1 : 0)}<h3>${T('how')}</h3><ol style="margin:0;padding-left:1.3em;display:grid;gap:4px">${T('howD').map(t => { const m = /^(\d+)\|(.*)/.exec(t); return m ? [m[2], Object.keys(L.GATES)[m[1] - 1]] : [t]; }).filter(([, k]) => !k || !S || op(k)).map(([t]) => `<li>${t}</li>`).join('')}</ol><button id="road" ${S && !op('stars') ? 'hidden' : ''}>${T('road')}</button>${Platform.real ? '' : `<button id="carry">${T('carry')}</button>`}<div class="row foot"><button class="quiet" id="ng">${T('fresh')}</button><button data-x>${T('close')}</button></div>`);
    s.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (b.dataset.k === 'speed') opt.speed = n + 1; if (b.dataset.k === 'sfx') opt.sfx = !n; if (b.dataset.k === 'music') opt.music = !n; Sound.set({ sfx: opt.sfx, music: opt.music }); if (b.dataset.k === 'lang') opt.lang = n ? 'en' : 'de'; words(); save(); sfx('tap'); options(); });
    s.querySelector('#road').onclick = () => { sfx('tap'); road(); }; if (!Platform.real) s.querySelector('#carry').onclick = () => { sfx('tap'); carry(); }; twice(s.querySelector('#ng'), T('sure'), () => { hide(); begin(); });
  }

  /* The saved game as a code, to take along or to keep. Not on YouTube, where the account keeps it. */
  // A short word stands for a code that lies next to the game on its own page.
  const longer = async v => { const w = v.trim().toLowerCase(); if (Platform.real || !/^[a-z0-9]{3,20}$/.test(w)) return v; try { const r = await fetch(`stand/${w}.txt`, { cache: 'no-store' }); return r.ok ? await r.text() : v; } catch (e) { return v; } };
  async function carry() {
    if (S) save(); const mine = S ? await Platform.toCode(snap()) : '', old = await Platform.stashed(); await wait(120); const K = Platform.kept, safe = (K.page || K.base) && !Platform.fragile, clock2 = new Date(K.t).toLocaleTimeString(opt.lang === 'de' ? 'de-CH' : 'en-GB', { hour: '2-digit', minute: '2-digit' }), s = sheet(`<h2>${T('carryH')}</h2>${S ? `<p class="path wall ${safe ? 'q1' : 'q5'}">${safe ? I.ok : I.miss}<span>${safe ? T('keptOk', clock2) : T(K.page || K.base ? 'frail' : 'keptNo')}</span></p>` : ''}<p>${T('carryD')}</p>${S ? `<section class="path q3"><textarea id="mine" class="code" rows="3" readonly>${mine}</textarea><button class="main" id="cp">${T('carryC')}</button><p class="note" id="cpn" hidden></p></section>` : ''}
      <section class="path"><h3>${T('carryL')}</h3><textarea id="code" class="code" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${T('carryP')}" aria-label="${T('carryP')}"></textarea><button id="ld">${T('carryB')}</button><p class="note bad" id="ldn" hidden>${T('carryBad')}</p></section>${old && old.s ? `<section class="path"><h3>${T('oldH')}</h3><div class="line"><b>${T('oldD', L.top(old.s), old.s.turn)}</b></div><button id="ob">${T('oldB')}</button></section>` : ''}<div class="row foot"><button class="quiet" data-x>${T('close')}</button></div>`);
    const $s = q => s.querySelector(q), field = $s('#code'), ld = $s('#ld'); let sure = false;
    if (S) $s('#cp').onclick = async () => { const m = $s('#mine'); m.focus(); m.setSelectionRange(0, mine.length); let ok = false; try { await navigator.clipboard.writeText(mine); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { /* by hand */ } } $s('#cpn').textContent = T(ok ? 'carryOk' : 'carryNo'); $s('#cpn').hidden = false; if (ok) { sfx('coin'); m.blur(); } };
    field.oninput = () => { sure = false; ld.textContent = T('carryB'); $s('#ldn').hidden = true; };
    ld.onclick = async () => {
      if (!field.value.trim()) try { field.value = await navigator.clipboard.readText(); } catch (e) { field.focus(); return; }
      let d = await Platform.fromCode(await longer(field.value)), z = null; try { z = d && L.migrate(d.s); } catch (e) { z = null; } if (!z || !z.roster || !z.roster.length) { $s('#ldn').hidden = false; return; } if (S && !sure) { sure = true; ld.textContent = T('carrySure'); return; }
      take(d, z);
    };
    const ob = $s('#ob'); if (ob) ob.onclick = () => { if (S && !sure) { sure = true; ob.textContent = T('oldSure'); return; } let z = null; try { z = L.migrate(old.s); } catch (e) { z = null; } if (z) take(old, z); };
    function take(d, z) {
      stash();
      const o = d.opt || {}; opt.done = true; opt.best = Math.max(+opt.best || 0, +o.best || 0); S = z; opt.open = { ...opt.open, ...S.open }; B = null; hide(); words(); save(); sfx('win'); go(); toast(T('carryIn'), 2600);
    }
  }

  /* ---------- battle ---------- */
  const view = u => ({ u: u.u, c: u.c, side: u.side, lane: u.lane, x: u.x, hp: u.c.hp, pop: 0, dx: 0, walk: 0, flash: 0, fade: 1, sink: 0, ice: false, sour: !!u.sour, unit: u });
  function fight(what) {
    const b = what.fight === 'arena' ? L.arenaBattle(S) : L.battleFor(S, what); B = { b, what, v: new Map(), sel: null, tap: null, fx: [], cur: [1, 1], phase: 'wait', shake: 0, order: b.bench[0].slice(), keys: false };
    meet(b.bench[1]); words(); screen('battle'); newRound();
  }
  // Whoever left in the middle of a battle comes back to the same round.
  function resume(z) {
    B = { ...z, v: new Map(), sel: null, tap: null, fx: [], cur: [1, 1], phase: 'place', shake: 0, keys: false }; words(); screen('battle'); for (const u of B.b.units) B.v.set(u.u, Object.assign(view(u), { pop: 1, ice: u.ice, held: !!u.held, sick: u.sick })); if (B.b.over) return finish(); keep(); battleUi(); toast(T('goOn'), 1800);
  }
  const keep = () => { if (!B || B.what.tut || B.b.over) return; S.fight = L.freeze(S, B.b, B.what, B.order); save(); };
  function firstFight() {
    const b = L.firstFight(S), what = { fight: 'nest', tut: true }; B = { b, what, v: new Map(), sel: null, tap: null, fx: [], cur: [1, 1], phase: 'wait', shake: 0, order: b.bench[0].slice(), keys: false };
    words(); screen('battle'); save(); newRound();
  }
  // What the first fight asks for right now: 1 pick, 2 place, 3 march, 4 tap the weak one, 5 throw
  function lesson() {
    if (!B || !B.what.tut || B.phase !== 'place') return 0; const b = B.b, foe = b.units.find(u => u.side);
    if (foe && L.canSnare(b, foe, 9)) return B.tap === foe ? 5 : 4; if (b.units.some(u => !u.side)) return 3; return B.sel ? 2 : 1;
  }
  async function newRound() {
    const placed = B.what.tut && !B.b.round ? L.firstRound(B.b) : L.startRound(B.b); B.phase = 'place'; B.gone = false; B.sel = B.tap = null;
    for (const u of placed) { const v = view(u); B.v.set(u.u, v); tween(260, k => { v.pop = ease(k); }); }
    if (placed.length) { sfx('place'); say(placed[0].c, .1); } if (B.b.boss && B.b.round === 1) say({ ...B.b.boss.c, look: { ...B.b.boss.c.look, z: 1.9 } }, .5); keep(); battleUi();
  }
  const ready = c => B.b.bench[0].includes(c) && c.cost <= B.b.en[0];
  function battleUi() {
    const b = B.b, wild = b.wild, cnt = b.bench[1].length + b.units.filter(u => u.side).length;
    $('#lpA b').textContent = `${T('you')} ${b.lp[0]}`; $('#lpB b').textContent = `${T(b.kind === 'beast' ? 'beast' : b.boss ? 'giant' : wild ? 'nestLp' : B.what.fight === 'arena' ? 'rivalA' : 'foe')} ${b.lp[1]} · ${T('left', cnt)}`; $('#lpA s').style.width = 100 * b.lp[0] / b.maxLp[0] + '%'; $('#lpB s').style.width = 100 * b.lp[1] / b.maxLp[1] + '%'; { const u = $('#lpB u'), on = b.kind === 'beast'; u.hidden = !on; if (on) u.style.right = 100 * L.beastAt(b) / b.maxLp[1] + '%'; $('#lpB').classList.toggle('faint', on && L.faint(b)); }
    $('#round').textContent = T('round', b.round); const max = L.energyFor(b, 0); $('#energy').innerHTML = Array.from({ length: max }, (_, i) => `<i class="dot ${i < b.en[0] ? '' : 'x'}"></i>`).join(''); $('#energy').setAttribute('aria-label', `${T('cost')} ${b.en[0]}/${max}`);
    const siege = B.what.fight === 'siege', tut = lesson(); $('#flee').style.visibility = B.what.tut ? 'hidden' : ''; $('#flee').textContent = T(siege ? 'noflee' : 'flee'); $('#flee').disabled = siege || B.phase !== 'place'; $('#march').disabled = B.phase !== 'place' || (B.what.tut && tut !== 3);
    if (!siege) twice($('#flee'), T('fleeSure'), () => { if (B && B.phase === 'place') { B.b.over = 'fled'; finish(); } });
    $('#hand').classList.toggle('many', B.order.length > 6); $('#hand').innerHTML = B.order.map(c => card(c, (B.sel === c ? 'on ' : '') + (b.bench[0].includes(c) ? ready(c) ? '' : 'off' : 'gone'))).join(''); paintFaces($('#hand'));
    $('#hand').querySelectorAll('.card').forEach(e => e.onclick = () => choose(B.order.find(c => c.id === +e.dataset.id)));
    const [hold, price] = L.ropes(b), weak = b.units.find(u => L.canSnare(b, u, S.snares)), any = b.bench[0].some(ready), low = B.phase === 'place' && L.faint(b), tie = low && L.canBind(b, S.snares), P = L.bindPrice(b); $('#march').classList.toggle('pulse', B.phase === 'place' && (tut ? tut === 3 : !any && !weak && !tie)); if (tut === 1) $('#hand .card').classList.add('call');
    const inf = $('#info'); let c = B.sel, btn = '';
    if (B.tap && b.units.includes(B.tap)) {
      const u = B.tap; c = u.c;
      if (u.c.kid) btn = u.side && wild ? `<span class="note">${T('kidNo')}</span>` : ''; else if (u.side && wild) btn = L.canSnare(b, u, S.snares) ? `<button class="main ${B.what.tut ? 'pulse2' : ''}" id="act">${T('catch')}<small>${T('catch2', price)}</small></button>` : `<span class="note">${u.c.hp > u.c.max * hold * (u.c.alpha ? L.ALPHA.net : 1) ? T('catchNo', Math.round(hold * (u.c.alpha ? L.ALPHA.net : 1) * 100)) : S.snares ? T('catchEn', price) : T('catchNet')}</span>`;
      else if (!u.side && u.fresh) btn = `<button id="act">${T('back')}</button>`;
    }
    inf.innerHTML = c ? `<div><b>${nameOf(c)}</b> ${stars(c)} ${L.awake(c) ? c.traits.map(t => T('tr')[t][0]).join(' + ') + '.' : c.traits.map(t => does(c, t)).join(' ')}${c.kid ? ' ' + T('kidD') : ''}${more(c)}</div>${btn}` : low ? `<div><b class="warn">${T('beastWeak')}</b> ${T('beastPay', P.en, P.nets)} ${T('huntNets', S.snares)}</div>${tie ? `<button class="main pulse2" id="tie">${T('beastB')}<small>${T('catch2', P.en)}</small></button>` : ''}` : `<div>${weak ? T('tNet') : b.mark && B.phase === 'place' ? `<b class="warn">${T('warn')[b.mark.kind](b.mark.lane + 1, b.kind === 'beast')}</b>${b.kind === 'beast' && b.round < 3 ? ' ' + T('beastAt', Math.round(100 * L.beastAt(b) / b.maxLp[1])) : ''}` : b.round === 1 && T('rule')[b.biome] && !b.units.some(u => u.fresh && !u.side) ? `<b class="warn">${T('rule')[b.biome]}</b>` : b.units.some(u => u.fresh && !u.side) ? any ? T('tMarch') : T('tFull') : any ? T('tPick') : T('tNone')}</div>`;
    if (tut && tut < 5) inf.innerHTML = `<div><b>${T('tut')[tut - 1]}</b></div>`; const act = inf.querySelector('#act'); if (act) act.onclick = () => B.tap.side ? snare(B.tap) : undo(B.tap); const tieB = inf.querySelector('#tie'); if (tieB) tieB.onclick = bindBeast;
  }
  function choose(c) { if (!c || B.phase !== 'place') return; B.tap = null; B.sel = B.sel === c ? null : c; sfx('tap'); if (B.sel && !ready(c)) { toast(`${T('cost')} ${c.cost} / ${B.b.en[0]}`, 1100); } battleUi(); }
  function undo(u) { if (L.takeBack(B.b, u)) { B.v.delete(u.u); B.tap = null; sfx('tap'); battleUi(); } }
  // Several nets at once fly at the beast behind the lanes. With that the fight is won.
  async function bindBeast() {
    const b = B.b; if (B.phase !== 'place' || !L.canBind(b, S.snares)) return; S.snares -= L.bindPrice(b).nets; B.phase = 'anim'; const c = L.rope(b); sfx('net'); toast(T('caughtT', nameOf(c)), 1900); battleUi(); const s = Math.min(F.h * .74, F.w * .62), f = { net: true, at: [F.x + F.w + s * .02, F.y + F.h * .86 - s * .42, s * .62], k: 0 }; B.fx.push(f); tween(420, k => { B.shake = 7 * (1 - k); }).then(() => { if (B) B.shake = 0; });
    await tween(1000, k => { f.k = k; B.hop = Math.max(0, Math.sin(k * 9) * (1 - k) * .5); }); B.hop = 0; B.fx.length = 0; finish();
  }
  async function snare(u) {
    if (!L.canSnare(B.b, u, S.snares)) return; if (!B.what.tut) S.snares--; const v = B.v.get(u.u); B.phase = 'anim'; L.snare(B.b, u); sfx('net'); toast(T('caughtT', nameOf(u.c)), 1600); battleUi(); B.fx.push({ net: true, v, k: 0 }); const f = B.fx[B.fx.length - 1];
    await tween(520, k => { f.k = k; v.fade = k > .6 ? 1 - (k - .6) / .4 : 1; }); B.fx.length = 0; B.v.delete(u.u); B.phase = 'place'; B.tap = null; S.seen.nest = 1; if (B.b.over) return finish(); keep(); battleUi();
  }
  const zoneNow = () => B.phase === 'place' && B.sel && ready(B.sel) ? [0, 1, 2, 3].flatMap(l => [0, 1].map(x => [l, x])).filter(([l, x]) => L.canPlace(B.b, 0, B.sel, l, x) && (!B.what.tut || (l === 1 && x === 1))) : null;
  function tapField(l, x) {
    if (B.phase !== 'place') return; const b = B.b;
    if (B.what.tut && lesson() < 4 && !(B.sel && l === 1 && x === 1)) return;
    if (B.sel) { const u = L.place(b, 0, B.sel, l, x); if (u) { const v = view(u); B.v.set(u.u, v); tween(240, k => { v.pop = ease(k); }); sfx(L.has(u.c, 'rally') ? 'bells' : 'place'); say(u.c, .05); B.sel = B.tap = null; return battleUi(); } }
    const here = b.units.filter(u => u.lane === l && u.x === x), u = here.find(q => q !== B.tap) || here[0]; B.sel = null; B.tap = u || null; if (u) sfx('tap'); battleUi();
  }
  const cx = x => F.x + (x + .5) * F.cw, fy = l => F.y + (l + .8) * F.lh;
  const num = (x, y, txt, col, big) => { const f = { x, y, txt, col, big, k: 0 }; B.fx.push(f); tween(big ? 900 : 700, k => { f.k = k; }).then(() => { if (B) B.fx = B.fx.filter(q => q !== f); }); };
  // A combination announces itself: big the first time in a battle, short after that.
  async function shout(st) {      // whoever fell in the same breath is spoken for by the one it hit
    const near = [...(st.pushed || []).map(q => q.u), ...(st.hits || []).map(q => q.to)].find(u => B.v.has(u)), list = st.calls.map(q => B.v.has(q.u) ? q : { u: near, k: q.k }).filter(q => B.v.has(q.u)); if (!list.length) return; B.said ||= new Set(); const first = list.some(q => !B.said.has(q.k)); sfx('star');
    for (const q of list) { const [x, y] = spot(B.v.get(q.u)); B.said.add(q.k); num(x, y - F.lh * .55, T('cb')[q.k][0] + '!', '#6a35a8', first); const f = { ring: true, x, y, k: 0 }; B.fx.push(f); tween(620, k => { f.k = k; }).then(() => { if (B) B.fx = B.fx.filter(z => z !== f); }); }
    await wait(first ? 520 : 160);
  }
  const spot = v => [cx(v.x + v.dx), fy(v.lane) - F.lh * .5 - (L.isAir(v.unit) ? F.lh * .12 : 0)];
  async function march() {
    if (B.phase !== 'place') return; B.phase = 'anim'; B.sel = B.tap = null; const b = B.b, steps = L.march(b), lp = b.lp.slice(); void lp; battleUi(); sfx('tap');
    for (const st of steps) {
      if (st.calls && st.t !== 'move' && st.t !== 'spawn') await shout(st);
      if (st.t === 'spawn') {      // the little ones hop from their mother to the lane beside
        sfx('hatch'); const kids = st.born.map(q => { const v = view(q.unit); Object.assign(v, { x: q.x, lane: q.was, hp: q.unit.c.max, pop: .01 }); B.v.set(q.u, v); return [v, q]; });
        await tween(340, k => { for (const [v, q] of kids) { v.pop = Math.max(.01, ease(k)); v.lane = q.was + (q.lane - q.was) * ease(k); v.fall = Math.sin(k * Math.PI) * .2; } }); if (st.calls) await shout(st);
      } else if (st.t === 'move') {
        const mv = [...st.moves, ...st.breaks.map(q => ({ ...q, to: q.side ? -1.1 : L.CELLS + .1, out: q }))]; sfx('step');
        await tween(250, k => { for (const m of mv) { const v = B.v.get(m.u); v.x = m.from + (m.to - m.from) * ease(k); v.walk = k < 1 ? 1 : 0; v.sink = m.dug ? Math.sin(k * Math.PI) : 0; if (m.lane !== undefined) v.lane = m.was + (m.lane - m.was) * ease(k); if (m.out) v.fade = k > .7 ? 1 - (k - .7) / .3 : 1; } });
        for (const m of st.moves) if (m.spray !== undefined && B.v.get(m.spray)) { B.v.get(m.spray).sick = 1; } const iced = st.moves.flatMap(m => m.frost || []).map(u => B.v.get(u)).filter(Boolean); if (iced.length) { sfx('ice'); iced.forEach(v => { v.ice = true; }); } if (st.calls) await shout(st);
        for (const q of st.breaks) { const v = B.v.get(q.u); num(q.side ? F.x + 22 : F.x + F.w - 22, fy(v.lane) - F.lh * .4, '−' + q.dmg, q.side ? '#2f55d4' : '#d93a6a', true); B.v.delete(q.u); }
        if (st.breaks.length) { sfx('lp'); battleUi(); await tween(330, k => { B.shake = (1 - k) * 7; }); B.shake = 0; }
      } else if (st.t === 'hit') {
        const shots = st.hits.filter(h => h.ranged), vines = st.hits.filter(h => h.vine && B.v.get(h.from) && B.v.get(h.to)); if (shots.length) sfx('spit'); if (vines.length) sfx('vine');
        await tween(vines.length ? 260 : 200, k => { B.vines = vines.map(h => { const [ax, ay] = spot(B.v.get(h.from)), [bx, by] = spot(B.v.get(h.to)); return [ax, ay, ax + (bx - ax) * ease(k), ay + (by - ay) * ease(k)]; }); for (const h of st.hits) { const a = B.v.get(h.from), v = B.v.get(h.to); if (h.ranged || h.prick || h.vine) continue; if (h.jump) { a.up = Math.sin(k * Math.PI) * .55; if (a !== v) a.dx = Math.sign((v.x - a.x) || (a.side ? -1 : 1)) * Math.sin(k * Math.PI) * .2; continue; } a.dx = Math.sign((v.x - a.x) || (a.side ? -1 : 1)) * Math.sin(k * Math.PI) * .32; } B.shots = shots.map(h => { const [ax, ay] = spot(B.v.get(h.from)), [bx, by] = spot(B.v.get(h.to)); return [ax + (bx - ax) * k, ay + (by - ay) * k - Math.sin(k * Math.PI) * 18]; }); });
        B.shots = B.vines = null; sfx('hit');
        const sum = {}; for (const h of st.hits) { sum[h.to] = (sum[h.to] || 0) + h.dmg; const v = B.v.get(h.to); v.hp = Math.max(0, h.hp); v.flash = 1; if (h.chill) v.ice = v.hp > 0; if (h.root) { v.held = v.hp > 0; v.grip = clock; } if (h.venom) v.sick = 1; }
        for (const id in sum) { const [x, y] = spot(B.v.get(+id)); num(x, y - F.lh * .2, sum[id] ? '−' + sum[id] : T('miss'), '#b92f3d'); } if ((st.cold || []).length || st.hits.some(h => h.chill)) sfx('ice'); for (const id of st.wet || []) if (B.v.get(id)) B.v.get(id).sour = true; for (const id of st.bound || []) { const v = B.v.get(id); if (v) { v.held = v.hp > 0; v.grip = clock; } } for (const id of st.cold || []) { const v = B.v.get(id); if (v) v.ice = v.hp > 0; }
        await tween(280, k => { for (const id in sum) B.v.get(+id).flash = 1 - k; for (const id of st.dead) { const v = B.v.get(id); v.fade = 1 - k; v.fall = k; } }); st.dead.forEach(id => B.v.delete(id)); if ((st.risen || []).length) { sfx('heal'); for (const id of st.risen) { const [x, y] = spot(B.v.get(id)); num(x, y - F.lh * .2, T('risen'), '#2f7a4c'); } await wait(420); }
      } else if (st.t === 'quake') {
        if (st.kind === 'rock') { sfx('rock'); await tween(620, k => { B.rock = [st.lane, k]; if (k > .3 && !B.boom) { B.boom = 1; sfx('hit'); } }); B.rock = null; B.boom = 0; }
        else { await tween(360, k => { B.hop = k; }); B.hop = 0; sfx(st.kind === 'stomp' ? 'lp' : st.kind === 'frost' ? 'ice' : 'fling'); if (st.kind === 'stomp') { await tween(260, k => { B.shake = (1 - k) * 9; }); B.shake = 0; } }
        B.gone = true; for (const h of st.hits) { const v = B.v.get(h.to), [x, y] = spot(v); v.hp = h.hp; v.flash = 1; num(x, y - F.lh * .2, '−' + h.dmg, '#b92f3d'); } for (const id of st.iced) B.v.get(id).ice = true;
        await tween(st.pushed.length ? 320 : 260, k => { for (const h of st.hits) B.v.get(h.to).flash = 1 - k; for (const m of st.pushed) B.v.get(m.u).x = m.from + (m.to - m.from) * ease(k); for (const id of st.dead) { const v = B.v.get(id); v.fade = 1 - k; v.fall = k; } }); st.dead.forEach(id => B.v.delete(id));
      } else if (st.t === 'push') {
        sfx('fling'); await tween(300, k => { for (const m of st.pushed) { const v = B.v.get(m.u); if (v) { v.x = m.from + (m.to - m.from) * ease(k); v.fall = Math.sin(k * Math.PI) * .25; } } });
        if (st.hits.length) { sfx('hit'); for (const h of st.hits) { const v = B.v.get(h.to), [x, y] = spot(v); v.hp = h.hp; v.flash = 1; num(x, y - F.lh * .2, '−' + h.dmg, '#b92f3d'); } await tween(260, k => { for (const h of st.hits) { const v = B.v.get(h.to); if (v) v.flash = 1 - k; } for (const id of st.dead) { const v = B.v.get(id); v.fade = 1 - k; v.fall = k; } }); st.dead.forEach(id => B.v.delete(id)); }
      } else if (st.t === 'venom') {
        await wait(260); sfx('venom'); for (const h of st.hits) { const v = B.v.get(h.to), [x, y] = spot(v); v.hp = h.hp; num(x, y - F.lh * .2, '−' + h.dmg, '#7a3fa0'); } for (const h of st.drunk || []) { const v = B.v.get(h.to); if (v) { v.hp = h.hp; const [x, y] = spot(v); num(x, y - F.lh * .2, '+' + h.n, '#2c7a4f'); } }
        await tween(320, k => { for (const id of st.dead) { const v = B.v.get(id); v.fade = 1 - k; v.fall = k; } }); st.dead.forEach(id => B.v.delete(id)); if (st.risen.length) { sfx('heal'); for (const id of st.risen) { const [x, y] = spot(B.v.get(id)); num(x, y - F.lh * .2, T('risen'), '#2f7a4c'); } await wait(420); }
      } else if (st.t === 'heal') { sfx('heal'); for (const h of st.heals) { const v = B.v.get(h.to); v.hp = h.hp; const [x, y] = spot(v); num(x, y - F.lh * .2, '+' + h.n, '#2c7a4f'); } await wait(380); }
      else if (st.t === 'dusk') { toast(T('dusk', st.n), 1600); sfx('lp'); await wait(500); }
    }
    for (const u of b.units) { const v = B.v.get(u.u); v.ice = u.ice; v.held = !!u.held; v.x = u.x; v.lane = u.lane; v.hp = u.c.hp; v.sick = u.sick; v.fall = 0; }
    await wait(160); if (b.over) return finish(); newRound();
  }
  async function caughtFirst() {
    B.phase = 'end'; const c = B.b.caught[0]; room(c); S.roster.push(c); L.note(S, c); S.score += 5; S.tut = 2; S.roster.forEach(k => { k.hp = k.max; }); save(); sfx('win'); await wait(500); B = null; firstEgg();
  }
  // The first egg is free and hatches at once, so the heart of the game is seen within minutes.
  async function firstEgg() {
    const a = S.roster.find(c => c.sp === 'cragbuck'), b = S.roster.find(c => c.sp === 'mossling'); screen('map'); hud(); if (!a || !b) { S.tut = 0; return toMap(); }
    [a, b].forEach(c => faces.set(c.id, c)); const e = L.offspring(a, b, Math.random, 1), n = c => `<div class="slot">${face(c, 80)}<b>${nameOf(c)}</b></div>`;
    await ask(`<div class="mid"><h2>${T('caughtT', nameOf(b))}</h2></div><div class="pair">${n(a)}<span class="op">+</span>${n(b)}<span class="op">=</span><div class="res"><canvas class="egg" data-egg="${e.hue}" width="138" height="156"></canvas><b>?</b></div></div><p style="text-align:center">${T('eggD', nameOf(a), nameOf(b))}</p>`, T('brood'));
    busy = true; const s = sheet(`<div class="mid"><canvas class="egg wob" data-egg="${e.hue}" width="230" height="260"></canvas></div>`, undefined, true); void s; for (let i = 0; i < 3; i++) { sfx('step'); await wait(330); } busy = false; hide();
    room(e); S.roster.push(e); const q = L.note(S, e); S.tut = 0; S.seen.goal = 0; if (!S.friends) opt.done = true; save(); await reveal(e, `${noted(q)}<p class="note">${T('more1')}</p>`); toMap();
  }
  const sawAll = list => (list || []).map(k => `<p class="noted">${I.combo} ${T('cbSaw', T('cb')[k][0])}. ${T('cb')[k][1]}</p>`).join('');
  // A gift for watching an ad: the loot twice, or everybody healed. It is never needed, and going on without it stays the big button.
  const giftB = kind => `<button id="gift" class="gift">${I.play}<span>${T('giftB')[kind]}<small>${T('giftAd')}</small></span></button>`;
  function giftOn(s, kind, res) {
    const b = s.querySelector('#gift'), ok = s.querySelector('#ok'); if (!b) return; b.onclick = async () => {
      sfx('tap'); b.disabled = ok.disabled = true; const got = await Platform.gift(kind); ok.disabled = false;
      if (got) { if (kind === 'double-loot') { S.hay += res.hay; S.dust += res.dust; } else S.roster.forEach(c => { c.hp = c.max; c.ko = false; }); hud(); save(); sfx(kind === 'double-loot' ? 'coin' : 'heal'); b.outerHTML = `<p class="gift done">${I.ok}<span>${kind === 'double-loot' ? `${T('giftOk')} <b>${I.hay} +${res.hay}</b>${res.dust && op('stars') ? ` <b>${I.dust} +${res.dust}</b>` : ''}` : T('giftHeal')}</span></p>`; } else { toast(T(got === null ? 'giftNone' : 'giftNo'), 2600); b.remove(); }
    };
  }
  // What a win brought in the way of stars: those that are new can be spent.
  const newStars = w => w.fresh ? `<p><b>${T('starFresh', w.fresh)}</b></p>` : w.n ? `<p class="note">${T('starOld')}</p>` : '';
  async function finish() {
    if (B.what.tut) return caughtFirst(); delete S.fight; if (B.what.fight === 'arena') return arenaDone();
    B.phase = 'end'; const { b, what } = B, fled = b.over === 'fled', res = L.settle(S, what, b, Math.random, true); res.caught.forEach(room); if (what.fight === 'nest' && res.win) S.seen.nest = 1;
    opt.best = Math.max(opt.best || 0, S.score); Platform.score(opt.best); save(); if (B.quick) { sfx('horn'); sheet(`<div class="mid"><canvas data-horn="1" class="pop" width="480" height="400" style="width:160px;height:133px"></canvas><h2>${T('hornGo')}</h2></div>`, undefined, true); await wait(1300); hide(); } sfx(res.win ? 'win' : 'loss'); await wait(B.quick ? 120 : 450);
    if (res.lost) { B = null; screen('map'); return fallen(); }
    const present = !Platform.gifts || S.region < 2 || S.guide || fled ? null : res.win ? res.hay ? 'double-loot' : null : S.roster.some(c => c.ko || c.hp < c.max) ? 'heal-team' : null;
    if (res.who) faces.set(res.who.id, res.who); if (res.beast === 'got' && S.hunt) { S.hunt.who = res.who.id; save(); } const cs = res.caught.filter(c => c !== res.who).map(c => { faces.set(c.id, c); return card(c, '', true, 'lv'); }).join('');
    await ask(`<div class="mid"><h2>${T(res.win ? 'win' : 'loss')}</h2>${res.win ? `<p class="st"><span>${I.hay} <b>+${res.hay}</b></span> ${dusty(res.dust)} ${hornBit(res.horns)}</p>` : `<p>${T(fled ? 'fled' : 'lossD')}</p>`}${B.quick ? `<p class="note">${T('hornEnd', b.round, Math.max(0, b.lp[0]), Math.max(0, b.lp[1]))}</p>` : ''}${res.xp ? `<p class="capx">${bust(L.chief(S).k)}<span>${T('capGot', res.xp, capName(L.chief(S)))}${res.rose ? `<br><b>${T('capUp', capName(L.chief(S)))}</b>` : ''}</span></p>` : ''}</div>${res.beast ? `<section class="path ${res.beast === 'got' ? 'q4 rise' : ''}"><h3>${T(res.beast === 'got' ? 'beastGot' : 'beastFled', nameOf(res.who))}</h3><div class="row who"><div class="big king">${I.crown}${face(res.who, 124)}</div><div>${pill(res.who.rare)}<p>${T(res.beast === 'got' ? 'beastGotD' : S.hunts.got[S.hunt.n] ? 'beastFledK' : 'beastFledD')}</p></div></div></section>` : ''}${res.alpha ? `<p class="path q4 rise alp">${I.crown}<b>${T('alphaGot')}</b></p>` : ''}${cs ? `<p><b>${T('joined')}</b></p><div class="grid">${cs}</div>${res.caught.some(c => c.out) ? `<p class="note">${T('toRes')}</p>` : ''}${res.notes.map(noted).join('')}` : ''}${res.waits ? `<p class="noted">${T('waits')}</p>` : ''}${res.nests ? `<p class="noted">${T('lossN')}</p>` : ''}${sawAll(res.seen)}${res.tamed ? `<p class="note">${T('tamed')}</p>` : ''}${res.sold ? `<p class="note">${T('sold', res.sold)}</p>` : ''}${res.win && S.wins < 4 && !S.guide ? `<p class="note">${T(S.wins === 2 && op('stars') ? 'dustHint' : 'feedHint')}</p>` : ''}`, T('cont'), s => giftOn(s, present, res), present ? giftB(present) : '');
    await Platform.breakAd();
    if (res.region) {
      if (res.giant) { const G = S.boss.c, e = S.eggs[S.eggs.length - 1].c; faces.set(G.id, G); sfx('hatch'); await ask(`<div class="mid"><h2>${T('giantWon')}</h2><div class="big">${face(G, 150)}</div><p>${T('giantWonD', nameOf(G))}</p><canvas class="egg" data-egg="${e.hue}" width="138" height="156"></canvas></div>`, T('cont')); }
      const land = S.biome, again = !!S.back, fresh2 = op('hunt') && !again ? !L.grounds(S)[land] ? T('huntNew', T('land')[land]) : T('huntNewB', nameOf(L.beastOf(S, S.region)), T('land')[land]) : ''; const w = res.goals; if (w) { if (w.egg) faces.set(w.egg.id, w.egg); sfx(w.n > 1 ? 'star' : 'heal'); } await ask(`<div class="mid"><h2>${T('regionWon')}</h2><p>${again ? T('tripWon', S.back.from) : T('regionD')}</p>${w ? `<p class="won3">${[0, 1, 2].map(i => `<i class="${i < w.n ? 'got' : ''}" style="animation-delay:${.25 + i * .3}s">${I.star}</i>`).join('')}</p>${goalList(w.list, w.got.map(q => q ? 'ok' : 'gone'), w)}${newStars(w)}${w.n ? w.hay || w.dust ? `<p class="gain2">${w.hay ? `<span>${I.hay} <b>+${w.hay}</b></span>` : ''}${w.dust ? dusty(w.dust) : ''}</p>` : '' : `<p class="note">${T(again ? 'goals0b' : 'goals0')}</p>`}${w.egg ? `<canvas class="egg pop" data-egg="${w.egg.hue}" width="138" height="156"></canvas><p>${T('goalsEgg')}</p>` : ''}` : ''}${fresh2 ? `<p class="path wall q4">${I.paw}<span><b>${fresh2}</b></span></p>` : ''}</div>`, again ? T('tripHomeB', S.back.from) : T('next')); if (again) { B = null; screen('map'); return homeward(); } L.nextRegion(S); save(); await unroll(); S.seen.land = 0;
    }
    toMap(res.rose);
  }

  /* ---------- painting ---------- */
  const mk = (sp, id, tr) => { const c = L.make(sp, () => .5); c.id = id; if (tr) c.traits = [c.traits[0], tr]; return c; };
  const cast = [mk('spitnewt', 1), mk('cragbuck', 2, 'chill'), mk('thornhog', 3), mk('firncat', 4, 'fly'), mk('zaghare', 5), mk('tatzel', 6), mk('pincer', 7)];
  function paintTitle() {
    const m = Math.min(W, H * 1.15), y = H * .8, s = Math.min(m * .3, H * .26); D.title(g, W, H, s, y);
    const n = W > H ? 7 : 4, gap = W / (n + .3); cast.slice(0, n).forEach((c, i) => D.creature(g, c, gap * (i + .62), y + s * (i % 2 ? .12 : .3), Math.min(s, gap * .96) * (c.sp === 'tatzel' ? 1.08 : 1), { t: calm ? 0 : clock + .01, team: 0, walk: calm ? 0 : .7 }));
  }
  function paintBattle() {
    g.save(); if (B.shake && !calm) g.translate(Math.sin(clock * 90) * B.shake, 0); D.field(g, W, H, F, clock, { biome: B.b.biome, arena: B.what.fight === 'arena', boss: B.b.boss && B.b.boss.c, hop: calm ? 0 : B.hop, mark: B.gone ? null : B.b.mark, wild: B.b.wild, zone: zoneNow(), cur: B.keys ? B.cur : null }); if (!calm) D.weather(g, W, H, clock, B.b.biome);
    const size = Math.min(F.lh * .82, F.cw * 1.06), tagH = Math.max(14, Math.min(22, F.lh * .2)), all = [...B.v.values()].sort((a, b) => a.lane - b.lane || L.isAir(a.unit) - L.isAir(b.unit) || a.x - b.x);
    for (const v of all) {
      const air = L.isAir(v.unit), x = cx(v.x + v.dx), y = fy(v.lane) - (air ? F.lh * .1 : 0) - (v.up || 0) * F.lh, k = v.pop || 1;
      if (B.tap === v.unit) { g.strokeStyle = D.PAPER; g.lineWidth = 3.5; g.beginPath(); g.roundRect(cx(v.x) - F.cw / 2 + 3, F.y + v.lane * F.lh + 4, F.cw - 6, F.lh - 8, [9, 6, 11, 7]); g.stroke(); }
      if (B.phase === 'place' && L.canSnare(B.b, v.unit, S.snares)) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([6, 5]); g.lineDashOffset = -clock * 18; g.beginPath(); g.ellipse(x, y - size * .4, size * .56, size * .56, 0, 0, 7); g.stroke(); g.setLineDash([]); }
      g.save(); g.globalAlpha = v.fade; if (v.sink) { g.translate(x, y); g.scale(1, 1 - v.sink * .85); g.translate(-x, -y); }
      D.creature(g, v.c, x, y, size * (.4 + .6 * k), { t: calm ? 0 : clock, team: v.side ? (B.b.wild ? 2 : 1) : 0, flip: !!v.side, walk: v.walk, mood: !!v.side, ice: v.ice, lean: (v.fall || 0) * -1.2 });
      if (v.held) D.roots(g, x, y, size, calm || !v.grip ? 1 : Math.min(1, (clock - v.grip) * 5));
      if (v.c.alpha) D.crowned(g, v.c, x, y, size * (.4 + .6 * k), true);
      if (v.sick) for (let i = 0; i < 3; i++) { const q = calm ? .4 : (clock * .5 + i / 3) % 1, r = size * (.07 - q * .02); g.globalAlpha = v.fade * (1 - q * .7); g.fillStyle = i % 2 ? '#9ccb3f' : '#9a5cc4'; g.strokeStyle = D.INK; g.lineWidth = 1.2; g.beginPath(); g.arc(x + (i - 1) * size * .2 + Math.sin(q * 6 + i) * size * .04, y - size * (.62 + q * .42), r, 0, 7); g.fill(); g.stroke(); }
      if (v.sour) for (let i = 0; i < 3; i++) { const q = calm ? .5 : (clock * .7 + i / 3) % 1, z = size * .075 * (1 - q * .3), dx = x + (i - 1) * size * .24, dy = y - size * (.56 - q * .3 - (i === 1 ? .08 : 0)); g.globalAlpha = v.fade * (1 - q * .45); g.fillStyle = '#d3ea2f'; g.strokeStyle = D.INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(dx, dy - z * 2.1); g.quadraticCurveTo(dx + z * 1.5, dy, dx, dy + z); g.quadraticCurveTo(dx - z * 1.5, dy, dx, dy - z * 2.1); g.fill(); g.stroke(); }
      if (v.flash > 0) { g.globalAlpha = v.flash * .75; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = size * (i % 2 ? .2 : .42) * (1.3 - v.flash * .4); g.lineTo(x + Math.cos(a) * r, y - size * .36 + Math.sin(a) * r); } g.fill(); }
      g.restore();
    }
    if (B.rock) { const [l, k] = B.rock; D.rock(g, F.x + F.w + 40 - (F.w + 80) * k, F.y + (l + .62) * F.lh - Math.abs(Math.sin(k * 14)) * F.lh * .08, F.lh * .36, -k * 13); }
    // values last, so that no creature hides them
    for (const v of all) {
      const air = L.isAir(v.unit), x = cx(v.x + v.dx); if (B.phase === 'place') v.spur = L.spur(B.b, v.unit); const spur = v.spur || 0, atk = v.c.atk + spur; if (v.fade > .5) { const both = air && all.some(q => q !== v && q.lane === v.lane && !L.isAir(q.unit) && Math.abs(q.x - v.x) < .6), ty = both ? F.y + v.lane * F.lh + tagH * .6 : F.y + (v.lane + 1) * F.lh - tagH * .72, wa = D.tagW(g, atk, tagH), wb = D.tagW(g, v.hp, tagH), h = tagH * Math.min(1, Math.max(.62, F.cw * .96 / (wa + wb + 2))), m = x + (wa - wb) / 2 * h / tagH; D.tag(g, m - 1, ty, atk, spur ? D.SPUR : D.PAPER, h, -1); D.tag(g, m + 1, ty, v.hp, v.hp * 2 <= v.c.max ? '#b8304a' : '#2f7a4c', h, 1); if (v.c.star) D.stars(g, x, both ? ty + tagH * .95 : ty - tagH * .95, v.c.star, Math.max(5, tagH * .34)); }
    }
    const tut = lesson(); if (tut === 2) arrow(cx(1), F.y + F.lh * 1.55, F.lh * .55); if (tut === 4) { const v = all.find(q => q.side); if (v) arrow(cx(v.x), F.y + v.lane * F.lh + 6, F.lh * .55); }
    for (const q of B.vines || []) D.vine(g, ...q, size);
    for (const [x, y] of B.shots || []) { g.fillStyle = D.PAPER; g.beginPath(); g.arc(x, y, size * .125, 0, 7); g.fill(); g.fillStyle = '#a9bf38'; g.strokeStyle = D.INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, size * .095, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x - size * .03, y - size * .035, size * .03, 0, 7); g.fill(); }
    for (const f of B.fx) {
      if (f.ring) { const r = size * (.25 + f.k * .8); g.globalAlpha = 1 - f.k; g.strokeStyle = '#fffaf0'; g.lineWidth = 7 * (1 - f.k) + 2; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke(); g.strokeStyle = '#9b63d6'; g.lineWidth = 4 * (1 - f.k) + 1; g.stroke(); g.fillStyle = '#c9a3f0'; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + f.k, q = r * 1.08, z = size * .06 * (1 - f.k * .6); g.beginPath(); for (let j = 0; j < 8; j++) { const w = a + j * Math.PI / 4, d = j % 2 ? z * .35 : z; g.lineTo(f.x + Math.cos(a) * q + Math.cos(w) * d, f.y + Math.sin(a) * q + Math.sin(w) * d); } g.fill(); } g.globalAlpha = 1; continue; }
      if (f.net) { const [x, y] = f.at || spot(f.v), r = (f.at ? f.at[2] * 1.5 : size) * (.95 - .45 * Math.min(1, f.k * 1.8)); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let i = -3; i <= 3; i++) { const q = i / 3.5 * r, h = Math.sqrt(r * r - q * q); g.moveTo(x + q, y - h); g.lineTo(x + q, y + h); g.moveTo(x - h, y + q); g.lineTo(x + h, y + q); } g.stroke(); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); continue; }
      const px = f.big ? 40 : Math.max(20, F.lh * .3); g.globalAlpha = 1 - Math.max(0, f.k - .6) / .4; g.font = `400 ${px * 1.15}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#fff'; const y = Math.max(px * .7, f.y - f.k * 22), half = g.measureText(f.txt).width / 2 + 5, x = Math.max(half, Math.min(W - half, f.x)); g.strokeText(f.txt, x, y); g.fillStyle = f.col; g.fillText(f.txt, x, y); g.globalAlpha = 1;
    }
    g.restore();
  }
  function arrow(x, y, r) {
    const b = y - Math.abs(Math.sin(clock * 3)) * 8; g.fillStyle = '#fff'; g.strokeStyle = D.INK; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, b);
    for (const [p, q] of [[-.4, -.5], [-.15, -.5], [-.15, -1], [.15, -1], [.15, -.5], [.4, -.5]]) g.lineTo(x + p * r, b + q * r); g.closePath(); g.stroke(); g.fill();
  }
  function paintMap() {
    if (cam.to && !drag) { const k = 1 - Math.exp(-Math.min(.1, clock - cam.t) * 6.5), dx = cam.to.x - lay.cam.x, dy = cam.to.y - lay.cam.y; if (calm || Math.hypot(dx, dy) < .6) { lay.cam = cam.pos = cam.to; cam.to = null; } else lay.cam = cam.pos = { x: lay.cam.x + dx * k, y: lay.cam.y + dy * k }; } cam.t = clock;
    const far = lay.moves && !busy && !onView(S.pos); if ($('#here').hidden === far) $('#here').hidden = !far;
    D.map(g, W, H, S, lay, calm ? 0 : clock, { can: busy ? null : L.reach(S, S.pos, S.steps), path: mapUi.path, sel: mapUi.sel ?? (mapUi.key ?? null), mover: mapUi.mover, hideHero: mapUi.hideHero, moved: mapUi.moved }); if (mapUi.glow) for (const i of mapUi.glow.at) { const [x, y] = lay.xy(i); D.glow(g, x, y, lay.r, mapUi.glow.k); } if (!calm) D.weather(g, W, H, clock, S.biome);
    if (S.guide && !busy) { const k = doing; if (k && k.at !== undefined && mapUi.sel === null) { const [x, y] = lay.xy(k.at); arrow(x, y - lay.r * .7, lay.r); } } else if (!S.wins && !busy) { const k = S.sites.find(q => q.type === 'nest' && q.tier === 0); if (k && !k.rest) { const [x, y] = lay.xy(k.i); arrow(x, y - lay.r * .7, lay.r); } }
  }
  function paint() { D.work(); const s = body.dataset.screen; if (s === 'title') paintTitle(); else if (s === 'map' && S && lay) paintMap(); else if (s === 'battle' && B && F) paintBattle(); }

  /* ---------- input ---------- */
  // A big map is moved with the finger. A touch that hardly moves is a tap.
  let drag = null, touch = null;
  stage.addEventListener('pointerdown', e => { if (body.dataset.screen !== 'map' || !lay || !e.isPrimary) return; touch = { id: e.pointerId, x: e.clientX, y: e.clientY, cam: { ...lay.cam }, moved: false }; try { stage.setPointerCapture(e.pointerId); } catch (_) { /* a pointer that is already gone */ } });
  stage.addEventListener('pointermove', e => {
    if (!touch || e.pointerId !== touch.id || !lay || !lay.moves) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y; if (!touch.moved && Math.hypot(dx, dy) < 9) return;
    touch.moved = true; drag = touch; cam.to = null; lay.cam = cam.pos = lay.clamp({ x: touch.cam.x + dx, y: touch.cam.y + dy });
  });
  const lift = () => { touch = drag = null; }; stage.addEventListener('pointercancel', lift);
  stage.addEventListener('wheel', e => { if (body.dataset.screen !== 'map' || !lay || !lay.moves || busy) return; e.preventDefault(); cam.to = null; lay.cam = cam.pos = lay.clamp({ x: lay.cam.x - (e.shiftKey ? e.deltaY : e.deltaX), y: lay.cam.y - (e.shiftKey ? 0 : e.deltaY) }); }, { passive: false });
  stage.addEventListener('pointerup', e => {
    const moved = touch && touch.moved; lift(); if (moved) return;
    if (!$('#veil').hidden) return; const x = e.clientX, y = e.clientY;
    if (body.dataset.screen === 'map') { let best = null, bd = lay.r * 1.05; S.tiles.forEach((_, i) => { const [a, b] = lay.xy(i), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = i; } }); mapUi.key = null; tapMap(best); }
    if (body.dataset.screen === 'battle' && F) { B.keys = false; const c = Math.floor((x - F.x) / F.cw), l = Math.floor((y - F.y) / F.lh); if (c >= 0 && c < L.CELLS && l >= 0 && l < 4) tapField(l, c); }
  });
  $('#play').onclick = () => { sfx('tap'); Platform.hold(); S ? go() : begin(); }; $('#bring').onclick = () => { sfx('tap'); carry(); }; $('#toStall').onclick = () => { if (!busy) { sfx('tap'); stall(); } }; $('#toHatch').onclick = () => { if (!busy) { sfx('tap'); hatchery(); } }; $('#task').onclick = doTask; $('#toMore').onclick = () => { if (!busy) { sfx('tap'); options(); } }; $('#turn').onclick = () => { if (!busy) { sfx('tap'); landInfo(); } }; $('#day').onclick = () => { if (!busy) { sfx('tap'); dayInfo(); } }; $('#here').onclick = () => { sfx('tap'); look(S.pos); }; $('#cup').onclick = () => { if (!busy) { sfx('tap'); arena(); } }; $('#hunt').onclick = () => { if (!busy) { sfx('tap'); hunting(); } }; $('#trip').onclick = () => { if (!busy) { sfx('tap'); S.back ? landInfo() : trips(); } }; $('#endTurn').onclick = endTurn; $('#march').onclick = march;
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (shut) shut(); else if (B) { B.sel = B.tap = null; battleUi(); } return; }
    if (!$('#veil').hidden || e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], sc = body.dataset.screen;
    if (sc === 'map' && !busy) {
      if (a) { e.preventDefault(); const from = mapUi.key ?? S.pos, [x, y] = lay.xy(from); let best = null; S.tiles.forEach((_, i) => { if (i === from) return; const [p, q] = lay.xy(i), dx = p - x, dy = q - y, f = dx * a[0] + dy * a[1], o = Math.abs(dx * a[1] + dy * a[0]); if (f > lay.r * .5 && f + o * 1.4 < (best ? best.v : 1e9)) best = { i, v: f + o * 1.4 }; }); if (best) { mapUi.key = best.i; follow(best.i); } }
      else if (e.key === 'Enter' && mapUi.key != null) tapMap(mapUi.key); else if (e.key === 'e' || e.key === 'E') endTurn(); else if ((e.key === 'c' || e.key === 'C') && L.mate(S)) switchTo(1 - S.cap);
    }
    if (sc === 'battle' && B) {
      if (/^[1-8]$/.test(e.key)) choose(B.order[+e.key - 1]);
      else if (a) { e.preventDefault(); B.keys = true; B.cur = [Math.max(0, Math.min(3, B.cur[0] + a[1])), Math.max(0, Math.min(L.CELLS - 1, B.cur[1] + a[0]))]; }
      else if (e.key === 'Enter') { B.keys = true; tapField(...B.cur); } else if (e.key === ' ') { e.preventDefault(); march(); }
    }
  });
  Platform.fail(() => toast(T('keptNo'), 9000));
  if (!Platform.real) document.addEventListener('visibilitychange', async () => { if (!document.hidden && await Platform.behind()) location.reload(); });
  let cold = false; { const o = new ResizeObserver(() => { if (turned() || !W) resize(); if (!raf) paint(); if (cold && !isFlat()) warmUp(); }); o.observe(document.documentElement); o.observe(stage); }

  /* ---------- start ---------- */
  Platform.pause(() => { stop(); Sound.set({ paused: true }); save(); }); Platform.resume(() => { Sound.set({ paused: false }); start(); }); Sound.set({ audible: Platform.audio() }); Platform.onAudio(v => Sound.set({ audible: v }));
  async function boot(hot) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]); resize(); paint(); Platform.firstFrame();
    const d = hot && hot.s ? hot : await Platform.load(); if (d && d.v === 1) { Object.assign(opt, d.opt); S = d.s ? L.migrate(d.s) : null; if (S) opt.open = { ...opt.open, ...S.open }; } else if (document.documentElement.dataset.auto) opt.lang = /^de/i.test(navigator.language) ? 'de' : 'en'; const l = await Platform.language(); if (l) opt.lang = l;      // on YouTube the language always comes from there
    Sound.set({ sfx: opt.sfx, music: opt.music }); words(); $('#title').inert = false; start(); Platform.ready();
    if (isFlat()) cold = true; else warmUp();
  }
  // The first map is painted while the title is still on screen. In a hidden frame that has to wait until it is shown.
  function warmUp() { cold = false; if (body.dataset.screen === 'title') { body.dataset.screen = 'map'; resize(); D.warm(lay, g.getTransform().a, S ? S.biome : 'alp', S); body.dataset.screen = 'title'; resize(); paint(); } }
  const hot = self.claude && self.claude.hot; if (hot) hot.snapshot(snap); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  self.Wolperlings = { go: () => { cam.pos = null; toMap(); }, look, cam, happening, stall, get S() { return S; }, get B() { return B; }, get lay() { return lay; }, get F() { return F; }, L, tapMap, hud, captainPage, recruit, blast, switchTo, trips, trip, shop, homeward, hunting, ground, setOff, nightfall, endTurn, get busy() { return busy; }, book };
}
