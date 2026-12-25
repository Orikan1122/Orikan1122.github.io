'use strict';
/* Wopplezirkus: screens, touch, drawing. The rules live in sim.js. */
{
  const t = Text.t, $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/></svg>' };
  const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.300 6.800.8-5 4.700 1.300 6.800-6-3.400-6 3.400 1.300-6.800-5-4.700 6.800-.8z"/></svg>`, stars = n => [0, 1, 2].map(i => STAR(i < n)).join('');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), css = (h, dl = 0) => `hsl(${h[0]} ${h[1]}% ${h[2] + dl}%)`;
  let save = { v: 2, coins: 0, up: { tent: 0, calm: 0, glit: 0, nana: 0 }, art: {}, rec: { stage: 0, pts: 0, high: 0, val: 0, solo: {}, open: false, team: [] }, stars: LEVELS.map(() => 0), reg: 0, rep: 0, high: 0, shows: 0, snd: true, taught: false };
  let W = 0, H = 0, dpr = 1, screen = 'title', sel = 0, show = null, cam = 1.2, back = null, backS = 0, meadow = null, pics = null, crowd = [], ropes = 0;
  let dolls = [], bits = [], words = [], gloves = [], streaks = [], flyers = [], perch = null, night = null, laugh = 0, ooh = 0, shake = 0, time = 0, last = 0, acc = 0, hintT = 0, lesson = 0, field = { top: 0, bottom: 0 }, ended = 0, drummed = false, won3 = false, run = null;
  const X = () => Math.min(950, W / 2 / .8 + 30);
  const top5 = [{ kind: 'brumm', x: -1 }, { kind: 'wopp', x: -1 }, { kind: 'kicher', x: -1 }, { kind: 'stelz', x: 1 }, { kind: 'wopp', x: 1 }].map(o => ({ ...o, sh: 0, sv: 0 }));

  const persist = () => Platform.save(save);
  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    if (screen === 'game') measure();
  }
  function measure() { const a = document.querySelector('.hud').getBoundingClientRect(), b = document.querySelector('.dock').getBoundingClientRect(); field = { top: a.bottom, bottom: b.top }; }
  const wait = f => new Promise(r => { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { f(); $('load').hidden = true; r(); }, 30)); });
  function paintFigures() { const z = clamp(1.35 * dpr, 1.500, 3.200); pics = { z, w: {}, p: {}, f: {}, drum: Art.podium(z), glove: Art.glove(z) }; cast(['brumm', 'wopp', 'kicher', 'stelz']); for (const k of Art.FOLK) pics.f[k] = [0, 1, 2].map(m => Art.folk(k, m, z * .8, .2)); }
  // figures and things are painted the first time a show needs them
  function cast(kinds) { for (const k of kinds) pics.w[k] = pics.w[k] || [0, 1, 2, 3, 4, ...(KINDS[k].sleepy ? [5] : [])].map(m => Art.wopple(k, m, pics.z)); }
  function props(T) { cast([...T.kinds, 'wopp', ...(T.gala && T.mode !== 'free' ? ['berta'] : [])]); const need = (k, f) => { pics[k] = pics[k] || f(); }; if (T.base) need(T.base, () => Art[T.base](pics.z)); if (T.bird || T.mode === 'endless') { need('bird0', () => Art.bird(0, pics.z)); need('bird1', () => Art.bird(1, pics.z)); } if (T.pie || T.mode === 'endless') { need('pie', () => Art.pie(pics.z)); need('cream', () => Art.cream(pics.z)); } }
  const scene = T => T.reg + (T.gala ? '*' : '');
  // wide screens: the tent stands beside the card instead of behind it (the same line is in style.css)
  const WIDE = matchMedia('(min-aspect-ratio:5/4)');
  function paintMeadow() { const c = $('tour').getBoundingClientRect(), t = $('title').querySelector('p').getBoundingClientRect(), under = Math.max(t.bottom, $('title').querySelector('h1').getBoundingClientRect().bottom), side = WIDE.matches, m = side ? c.left / 2 : W / 2, hz = side ? H - 118 : Math.max(90, c.top - 92), s = clamp((hz + 40 - under - 8) / 196, .35, side ? c.left / 400 : Math.min(1.700, W / 385)); meadow = Art.meadow(W, H, Math.min(dpr, Math.sqrt(2.3e6 / (W * H))), hz, s, m); meadow.k = s; meadow.W = W; meadow.H = H; }
  function paintTent(town) { const x = X(), T = Math.min(900, H / .8), B = 250; back = Art.tent(town, x, T, B, Math.min(dpr * 1.300, Math.sqrt(2.4e6 / (x * 2 * (T + B))))); back.X = x; back.T = T; back.B = B; back.town = scene(town); back.W = W; back.H = H; }
  function seat() { crowd = []; const r = Paint.rng(7 + sel), x = X(), full = .6 + save.up.tent * .1; for (let row = 0; row < 3; row++) for (let q = -x + 20 + row * 17; q < x; q += 47) if (r() < full) crowd.push({ row, x: q + r() * 10, kind: Art.FOLK[r() * 6 | 0], p: r() * 9, w: .2 + r() * .8, s: [.8, .9, 1][row] * (.94 + r() * .12) }); }
  const line = (row, x) => { const q = 1 - (x / back.X) ** 2; return row === 0 ? -56 + 7 * q : row === 1 ? -14 + 7 * q : 44 - 12 * q; };

  /* ---------- drawing ---------- */
  function put(c, x, y, s = 1) { g.drawImage(c, x - c.ax * s, y - c.ay * s, c.w * s, c.h * s); }
  function arm(x0, y0, x1, y1, col, bend) { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2 + 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.strokeStyle = Art.INK; g.lineWidth = 9.500; g.stroke(); g.strokeStyle = col; g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(x1, y1, 5.400, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); g.strokeStyle = Art.INK; g.lineWidth = 1.800; g.stroke(); }
  // artists of the master class wear a golden medal
  function medal(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = Art.INK; c.lineWidth = 1.800; c.fillStyle = '#c0392f'; c.beginPath(); c.moveTo(-6, -13); c.lineTo(6, -13); c.lineTo(3, 0); c.lineTo(-3, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f3c94f'; c.beginPath(); c.arc(0, 4, 7.500, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(-2, 2, 2.200, 0, TAU); c.fill(); c.restore(); }
  // x, y is the foot. pose: 'side' | 'up' | 'flail'
  function wopple(kind, x, y, o = {}) {
    const { a = 0, sh = 0, sq = 0, mood = 0, pose = 'side', p = 0, s = 1, cream = 0 } = o, K = KINDS[kind], c = css(Art.SKIN[kind], 4);
    g.save(); g.translate(x, y); g.rotate(a); g.transform(1, 0, -clamp(sh, -.5, .5), 1, 0, 0); g.scale(s * (1 - sq * .5), s * (1 + sq));
    for (const d of [-1, 1]) {
      const sx = d * K.w * .43, sy = -K.h * (K.tall > 1 ? .52 : .42);
      if (pose === 'up') arm(sx, sy, d * 15, -K.h - 13, c, d * 13);
      else if (pose === 'flail') arm(sx, sy, sx + d * (15 + Math.sin(time * 21 + p + d) * 4), sy - 10 + Math.sin(time * 26 + p + d * 1.500) * 17, c, d * 3);
      else if (pose === 'cheer') arm(sx, sy, sx + d * 13, sy - 21 + Math.sin(time * 11 + p) * 4, c, d * 5);
      else arm(sx, sy, sx + d * 16, sy + 1 + Math.sin(time * 3 + p + d) * 4, c, d * 2);
    }
    put(pics.w[kind][mood], 0, 0); if (screen === 'game' && master(save.art[kind])) medal(g, K.w * .27, -K.h * .3, .9); if (cream > 0) { g.globalAlpha = Math.min(1, cream * 2); put(pics.cream, 0, -K.h * (K.tall > 1 && kind !== 'berta' ? .75 : .64)); } g.restore();
  }
  function text(str, x, y, px, col, a = 1, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.font = `400 ${px}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * .2; g.strokeStyle = '#fffaf0'; g.strokeText(str, 0, 0); g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); }
  function drawTitle(dt) {
    if (!meadow) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(meadow, 0, 0, W, H); const k = meadow.k * .82, y0 = meadow.ty + 40; let y = { '-1': 0, 1: 0 }, x = { '-1': 0, 1: 0 };
    top5.forEach((w, i) => { const K = KINDS[w.kind], lv = y[w.x] / 50; w.sv += (-w.sh * 190 - w.sv * 5) * dt; w.sh += w.sv * dt; const sway = Math.sin(time * 1.700 + (w.x > 0 ? 1 : 0)) * 5 * (lv + .3); x[w.x] += w.sh * 16; g.save(); const px = meadow.m + w.x * Math.min(W * .34, 150 * meadow.k); g.translate(px, y0); g.scale(k, k); if (!y[w.x]) { g.fillStyle = 'rgba(50,70,50,.3)'; g.beginPath(); g.ellipse(4, 0, K.w * .6, 8, 0, 0, TAU); g.fill(); } wopple(w.kind, sway + x[w.x], -y[w.x], { a: sway * .012, sh: w.sh, mood: Math.abs(w.sh) > .12 ? 2 : i === 2 || i === 4 ? 4 : 0, pose: Math.abs(w.sh) > .12 ? 'flail' : i === 2 || i === 4 ? 'cheer' : 'side', p: i }); g.restore(); w.box = [px + (sway + x[w.x]) * k, y0 - (y[w.x] + K.h / 2) * k, K.w * .6 * k]; y[w.x] += K.h * PACK; });
  }
  // very high towers: first the view zooms out, then it climbs along (lift)
  let lift = 0; const originY = () => field.bottom - 88 * cam + lift;
  function draw(dt) {
    const s = show, trap = s.trapY, room = field.bottom - field.top, want = clamp(Math.min(room / (152 + trap), (W - 8) / 306), .27, 1.750); cam += (want - cam) * Math.min(1, dt * 3); lift += (Math.max(0, (152 + trap) * want - room) - lift) * Math.min(1, dt * 3); const oy = originY(), f = s.feet(), roll = s.town.sea ? Math.sin(s.t * .8) * .022 : 0, q = shake > 0 && !calm ? shake * 9 : 0; shake = Math.max(0, shake - dt * 2.200);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.save(); g.translate(W / 2 + rand(-q, q), oy - lift + rand(-q, q)); g.rotate(roll); const bs = Math.max(cam, .82); g.save(); g.scale(bs, bs); g.drawImage(back, -back.X, -back.T, back.X * 2, back.T + back.B);
    // the audience, row by row, each behind the next bench
    const hi = s.storeys; for (let row = 0; row < 3; row++) {
      g.save(); g.beginPath(); g.moveTo(-back.X, -back.T); g.lineTo(back.X, -back.T); for (let i = 20; i >= 0; i--) { const x = -back.X + i / 20 * back.X * 2; g.lineTo(x, line(row, x) + 1); } g.closePath(); g.clip();
      for (const p of crowd) if (p.row === row && Math.abs(p.x) * bs < W / 2 + 30) { const l = laugh > p.w * .7, o = !l && (ooh > p.w * .5 || hi > 3 + p.w * 5); put(pics.f[p.kind][l ? 2 : o ? 1 : 0], p.x, line(row, p.x) - 9 * p.s - (l ? Math.abs(Math.sin(time * 13 + p.p)) * 8 : o ? 3 : Math.sin(time * 1.600 + p.p)), p.s); } g.restore();
    }
    if (s.town.gala) for (let i = -30; i <= 30; i++) { const x = i * 27, y = -104 + 7 * (1 - (x / back.X) ** 2); if (Math.abs(x) * bs > W / 2 + 20) continue; g.fillStyle = (i + (time * 3 | 0)) % 3 ? '#e2b64a' : '#fff6cf'; g.strokeStyle = Art.INK; g.lineWidth = 1.300; g.beginPath(); g.arc(x, y, 4.600, 0, TAU); g.fill(); g.stroke(); }
    g.restore(); g.translate(0, lift); g.scale(cam, cam);
    if (s.gust) { g.strokeStyle = 'rgba(255,253,246,.75)'; g.lineWidth = 2.200; g.lineCap = 'round'; for (const k of streaks) { k.x += Math.sign(s.gust) * k.v * dt; g.beginPath(); g.moveTo(k.x, k.y); g.quadraticCurveTo(k.x + 26, k.y - 7, k.x + 54, k.y); g.stroke(); } }
    // trapeze: ropes, bar, and the next one on it
    const tx = s.trapX, up = Math.max(0, s.wait) * 220, by = -trap - 10; if (!s.over) {
      g.lineCap = 'round'; for (const [c, w] of [[Art.INK, 4.200], ['#d9b98a', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(tx * .2 + d * 24, by - 900); g.lineTo(tx + d * 24, by); } g.stroke(); } for (const [c, w] of [[Art.INK, 8], ['#e8c04c', 4.500]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(tx - 30, by); g.lineTo(tx + 30, by); g.stroke(); }
      // where it would land
      if (!s.drop && s.wait <= 0) { const h = trap - KINDS[s.hang].h - f.top, tt = Math.sqrt(2 * Math.max(0, h) / 950), lx = tx + Math.cos(s.phase) * SWING * s.town.swing * .16 * tt; g.fillStyle = 'rgba(58,42,48,.3)'; g.beginPath(); g.ellipse(lx, -f.top - 2, KINDS[s.hang].w * .3, 4.500, 0, 0, TAU); g.fill(); }
    }
    g.fillStyle = 'rgba(96,58,40,.3)'; g.beginPath(); g.ellipse(s.podium + 4, 61, s.base === 'drum' ? 78 : 50, s.base === 'drum' ? 13 : 9, 0, 0, TAU); g.fill();
    for (const d of dolls) if (d.z < 20) doll(d); if (s.base === 'ball') { g.save(); g.translate(s.podium, 33); g.rotate(s.podium / 33); put(pics.ball, 0, 0); g.restore(); } else put(pics[s.base], s.podium, 0);
    // the tower
    f.forEach(({ x, y, w }, i) => { if (!s.over && !calm) { if (w.T.kick && w.c > w.T.kick - .6) x += Math.sin(time * 62) * 2.200; if (w.T.fear) x += Math.sin(time * 47) * Math.min(2.600, i * w.T.fear * 1.700); } const lim = s.limit(i), n = s.stack[i + 1], a = clamp(w.d / lim, -1, 1) * .3 + (n ? clamp(n.d / s.limit(i + 1), -1, 1) * .08 : 0), dg = s.danger(i), won = s.over; w.sh = w.sh || 0; w.sv = (w.sv || 0) + (-(w.sh - w.v * .004) * 210 - (w.sv || 0) * 5.500) * dt; w.sh += w.sv * dt; w.sq = w.sq || 0; w.qv = (w.qv || 0) + (-w.sq * 320 - (w.qv || 0) * 9) * dt; w.sq += w.qv * dt;
      wopple(w.kind, x, -y, { a, sh: w.sh, sq: clamp(w.sq, -.4, .3), cream: w.cream = Math.max(0, (w.cream || 0) - dt), mood: won ? 4 : w.zd || w.z > 3.600 && Math.sin(time * 7) > 0 ? 5 : dg > .72 ? 2 : dg > .42 ? 1 : i === s.stack.length - 1 && i > 2 ? 4 : 0, pose: won ? 'cheer' : dg > .72 && !w.zd ? 'flail' : 'side', p: i * 2 });
      if (w.zd && !won) for (let q = 0; q < 3; q++) { const t = (time * .7 + q / 3) % 1; text('Z', x + 24 + t * 20, -y - KINDS[w.kind].h * .8 - t * 34, 12 + t * 9, '#2b4a82', Math.sin(t * Math.PI)); }
      if (dg > .72 && !won) { const d = Math.sign(w.d); g.strokeStyle = '#c0392f'; g.lineWidth = 3; g.lineCap = 'round'; const K = KINDS[w.kind], ex = x + d * (K.w * .5 + 26 + Math.sin(time * 18) * 3), ey = -y - K.h * .5; g.beginPath(); for (const e of [-1, 0, 1]) { g.moveTo(ex, ey + e * 9); g.lineTo(ex + d * (e ? 7 : 10), ey + e * 13); } g.stroke(); } });
    if (!s.over) { const k = s.hang; if (s.wait < .7) wopple(k, tx, -trap + KINDS[k].h + 3 - up, { a: -Math.cos(s.phase) * .16, pose: 'up', mood: 0 }); } if (s.drop) wopple(s.drop.kind, s.drop.x, -s.drop.y, { pose: 'cheer', mood: 1, sq: .13 });
    for (const d of dolls) if (d.z >= 20) doll(d);
    // pigeons: one that comes and sits, others that leave
    if (s.bird) { const b = s.bird, q = f.find(v => v.w === b.w); if (q) { const K = KINDS[b.w.kind], u = Math.min(1, b.t / 1.100), e = 1 - (1 - u) ** 2, X1 = q.x + b.dir * (K.w * .5 + 17), Y1 = q.y + K.h * .4; perch = { x: X1 + b.dir * (1 - e) * 210, y: Y1 + (1 - e) * 190 }; g.save(); g.translate(perch.x, -perch.y + (u < 1 ? Math.sin(time * 26) * 4 : Math.sin(time * 9) * 1.500)); g.scale(b.dir, 1); put(pics[u < 1 && Math.sin(time * 26) > -.3 ? 'bird1' : 'bird0'], 0, 0); g.restore(); } }
    for (const b of flyers) { b.t += dt; b.x += b.dir * 230 * dt; b.y += 210 * dt; g.save(); g.translate(b.x, -b.y + Math.sin(time * 26) * 4); g.scale(-b.dir, 1); put(pics[Math.sin(time * 26) > 0 ? 'bird1' : 'bird0'], 0, 0); g.restore(); } flyers = flyers.filter(b => b.t < 2);
    // a cake on its way, with a ring round the one it is meant for
    if (s.pie) { const q = s.piePos(), edge = W / 2 / cam - 26, w = f.find(v => v.w === s.pie.w); if (w) { const K = KINDS[w.w.kind]; g.strokeStyle = '#c0392f'; g.lineWidth = 3; g.setLineDash([9, 7]); g.lineDashOffset = -time * 40; g.beginPath(); g.ellipse(w.x, -w.y - K.h * .5, K.w * .5 + 13, K.h * .5 + 11, 0, 0, TAU); g.stroke(); g.setLineDash([]); } if (Math.abs(q.x) > edge) text('!', Math.sign(q.x) * edge, -q.y + 12, 44 + Math.sin(time * 20) * 5, '#c0392f'); else { g.save(); g.translate(q.x, -q.y); g.rotate(s.pie.dir * Math.sin(time * 6) * .5); put(pics.pie, 0, 0, 1.150); g.restore(); } }
    if (s.town.dark) lights(s, f, oy);
    gloves = gloves.filter(k => (k.t += dt) < .26); for (const k of gloves) { const e = k.t < .07 ? k.t / .07 : 1 - (k.t - .07) / .19, c = pics.glove; g.save(); g.translate(k.x - k.dir * (1 - e) * 58, -k.y); g.scale(k.dir, 1); g.globalAlpha = Math.min(1, e * 2); put(c, 0, 0, .95); g.restore(); }
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.g < 300 && b.vy > 70) b.vy = 70; const al = clamp((b.life - b.t) * 2.500, 0, 1); g.save(); g.globalAlpha = al * (b.dust ? .5 : 1); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; if (b.dust) { g.beginPath(); g.arc(0, 0, b.r * (1 + b.t * 2), 0, TAU); g.fill(); } else g.fillRect(-b.r, -b.r * .5 * Math.cos(b.a * 2), b.r * 2, b.r * Math.cos(b.a * 2)); g.restore(); } bits = bits.filter(b => b.t < b.life);
    for (const w of words) { w.t += dt; const e = Math.min(1, w.t * 7); text(w.s, clamp(w.x, -(W / 2 / cam) + 60, W / 2 / cam - 60), w.y - w.t * 26, w.px * (calm ? 1 : .6 + .4 * e + Math.sin(Math.min(1, w.t * 4) * Math.PI) * .16), w.c, clamp((w.life - w.t) * 3, 0, 1), w.r); } words = words.filter(w => w.t < w.life);
    g.restore();
  }
  // only one spotlight is burning; painted small and stretched, because it is soft anyway
  function lights(s, f, oy) { const k = 4, w = Math.ceil(W / k), h = Math.ceil(H / k); if (!night || night.width !== w || night.height !== h) night = Paint.canvas(w, h); const q = night.getContext('2d'), on = s.over ? 1 : 0, x = (W / 2 + (f.x * .5 + Math.sin(time * .7) * 30) * cam) / k, y = (oy - (f.top * .5 + 14) * cam) / k, R = (f.top * .5 + 104 + on * 500) * cam / k; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(34,18,44,.88)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; const l = q.createRadialGradient(x, y, R * .62, x, y, R); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = l; q.fillRect(0, 0, w, h); g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(night, 0, 0, w * k, h * k); g.restore(); }
  function doll(d) { const K = KINDS[d.kind], r = K.h / 2, fl = -58 - 12 - d.z; g.save(); g.globalAlpha = .28; g.fillStyle = '#5a3828'; g.beginPath(); g.ellipse(d.x + 3, 71 + d.z, K.w * .45 * clamp(1 - (d.y - fl) / 500, .3, 1), 6, 0, 0, TAU); g.fill(); g.restore(); g.save(); g.translate(d.x, -(d.y + r)); g.rotate(d.a); wopple(d.kind, 0, r, { mood: d.run ? 0 : d.sit > .02 ? 3 : 2, pose: d.run ? 'side' : 'flail', p: d.z, sq: clamp(d.sq, -.35, .2) }); g.restore(); if (d.sit > .1 && !d.run) for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; g.fillStyle = '#f3c94f'; g.strokeStyle = Art.INK; g.lineWidth = 1.300; const p = new Path2D(Art.star(d.x + Math.cos(a) * 21, -(d.y + K.h + 9) + Math.sin(a) * 5, 6)); g.fill(p); g.stroke(p); } }
  function moveDolls(dt) {
    for (const d of dolls) { const fl = -58 - 12 - d.z; d.qv += (-d.sq * 300 - d.qv * 8) * dt; d.sq += d.qv * dt;
      if (!d.down) { d.vy -= 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt; if (d.y < fl && d.vy < 0) { d.y = fl; d.qv = -Math.min(9, -d.vy * .016); dust(d.x, 70 + d.z, 4); if (d.vy < -90) { d.vy *= -.48; d.vx *= .7; d.va *= .6; Sound.play(d.n++ ? 'poke' : 'boing'); } else { d.down = true; d.a = ((d.a + Math.PI) % TAU + TAU) % TAU - Math.PI; } } }
      else if (!d.run) { d.sit += dt; d.va += (-d.a * 60 - d.va * 3.200) * dt; d.a += d.va * dt; d.vx *= .9; d.x += d.vx * dt; if (d.sit > 1.500) { d.run = d.x < 0 ? -1 : 1; d.vy = 170; d.va = 0; } }
      else { d.vy -= 1100 * dt; d.y += d.vy * dt; d.x += d.run * 150 * dt; d.a = Math.sin(d.x * .05) * .16; if (d.y < fl) { d.y = fl; d.vy = 170; d.qv = -3; } } }
    dolls = dolls.filter(d => Math.abs(d.x) * cam < W / 2 + 90);
  }
  const dust = (x, y, n) => { for (let i = 0; i < n; i++) bits.push({ x: x + rand(-16, 16), y, vx: rand(-60, 60), vy: rand(-50, -10), a: 0, va: 0, g: 60, r: rand(4, 9), c: '#e6cf9c', t: 0, life: .6, dust: 1 }); };
  const confetti = (x, y, n) => { if (calm) n >>= 2; for (let i = 0; i < n; i++) bits.push({ x: x + rand(-30, 30), y, vx: rand(-190, 190), vy: rand(-330, -90), a: rand(0, 6), va: rand(-7, 7), g: 260, r: rand(3.500, 6), c: ['#c8463a', '#e8b83c', '#4c7fc0', '#5f9a6c', '#fffaf0'][i % 5], t: 0, life: rand(1.500, 2.600) }); };
  const word = (s, x, y, px, c, life = 1.200) => words.push({ s, x, y, px, c, life, t: 0, r: rand(-.09, .09) });
  const doll0 = (b, i) => dolls.push({ ...b, a: 0, va: Math.sign(b.vx || 1) * rand(3, 9), z: rand(0, 42), n: 0, sit: 0, sq: 0, qv: 0 });

  /* ---------- what happens in the show ---------- */
  function react() {
    const s = show, f = s.feet(), T = s.town; for (const e of s.ev.splice(0)) {
      if (e.e === 'hop') { Sound.play('wee'); queue(); }
      if (e.e === 'swap') { Sound.play('tap'); queue(); }
      if (e.e === 'kick') { const w = s.stack[e.i]; if (w) { w.sv = (w.sv || 0) + e.dir * 5; w.qv = (w.qv || 0) + 2.500; Sound.play('poke'); } }
      if (e.e === 'poke') { Sound.play('poke'); const w = s.stack[e.i]; if (w) w.sv = (w.sv || 0) + e.dir * 4.200; const up = s.stack[e.i + 1]; if (up) up.sv = (up.sv || 0) - e.dir * 1.800; }
      if (e.e === 'land') { Sound.play('blob'); s.stack.forEach((w, i) => { w.qv = (w.qv || 0) - (i === e.i ? 4.600 : 2.600) * e.m; }); if (e.perfect) { word(t('perfect'), f.x, -f.top - 26, 34, '#2f7a4c'); Sound.play('ring'); ooh = 1.200; } if (e.s >= 5) { ooh = 1.400; Sound.play('ooh'); if (e.s > save.high) word(t('high', e.s), f.x, -f.top - (e.perfect ? 62 : 26), 34, '#2b4a82'); } save.high = Math.max(save.high, e.s); bump('mS'); }
      if (e.e === 'miss') { e.bodies.forEach(doll0); if (e.pts) { laugh = Math.max(laugh, .5); word(t('missed', num(e.pts)), e.bodies[0].x, -90, 27, '#8f261e'); bump('mL'); } else word(t('oops'), e.bodies[0].x, -90, 27, '#8f261e'); Sound.play('plopp'); }
      if (e.e === 'crash') { e.bodies.forEach(doll0); shake = Math.min(1, .25 + e.n * .12); Sound.play('fall'); const y = -Math.min(f.top + 60, 230);
        if (T.strict) { word(t('boo'), 0, y, 30, '#8f261e', 1.800); Sound.play('boo'); bump('mS'); } else { laugh = Math.min(2.600, .8 + e.n * .3); setTimeout(() => Sound.play('haha'), 160); if (s.mode === 'free') word(t('heartsLeft', s.hearts), 0, y, 36, '#8f261e', 2); else word(t('crash', num(e.pts), s.finale), 0, y, e.pts > 15 ? 42 : 32, '#8f261e', 1.700); if (s.mode === 'free') { /* laughs don't count here */ } else if (e.stale && e.n) word(t('stale'), 0, y + 32, 22, '#6d5748', 1.900); const near = crowd.filter(p => p.row > 0 && Math.abs(p.x) * cam < W / 2 - 20); for (let i = 0; i < Math.min(6, 1 + e.n); i++) { const p = near.splice(Math.random() * near.length | 0, 1)[0]; if (p) words.push({ s: t('ha')[i % 4], x: p.x, y: line(p.row, p.x) - 58, px: 21, c: '#c0392f', life: 1 + i * .12, t: -i * .09, r: rand(-.2, .2) }); } bump('mL'); if (e.pts > 15) confetti(0, y, 26); } }
      if (e.e === 'gust') { Sound.play('wind'); word(t(e.dir > 0 ? 'gustR' : 'gustL'), 0, -Math.min(250, f.top + 90), 27, '#2b4a82', 1.500); streaks = Array.from({ length: 16 }, () => ({ x: -e.dir * rand(60, 460), y: rand(-480, 20), v: rand(330, 620) })); }
      if (e.e === 'bird') Sound.play('flap'); if (e.e === 'shoo' && perch) { flyers.push({ x: perch.x, y: perch.y, dir: e.dir, t: 0 }); Sound.play('flap'); if (e.w) word(t('shoo'), perch.x, -perch.y - 22, 24, '#2b4a82'); perch = null; }
      if (e.e === 'throw') Sound.play('whoosh'); if (e.e === 'catch') { Sound.play('plopp'); laugh = Math.max(laugh, .7); word(t('yum'), e.x, -e.y - 18, 30, '#2f7a4c'); for (let i = 0; i < 9; i++) bits.push({ x: e.x, y: -e.y, vx: rand(-150, 150), vy: rand(-200, 20), a: 0, va: 0, g: 520, r: rand(3, 6), c: '#fffdf4', t: 0, life: .7, dust: 1 }); bump(T.strict ? 'mS' : 'mL'); }
      if (e.e === 'splat') { Sound.play('squash'); if (e.hit) { e.w.cream = 2.600; e.w.sv = (e.w.sv || 0) + 5; laugh = Math.max(laugh, .6); word(t('splat'), e.x, -e.y - 30, 30, '#8f261e'); } }
      if (e.e === 'sleep') Sound.play('snore'); if (e.e === 'wake') word(t('huh'), f[e.i] ? f[e.i].x + 34 : 0, f[e.i] ? -f[e.i].y - 44 : -40, 24, '#2b4a82', .8);
      if (e.e === 'stage') { Sound.play('combo'); confetti(0, -300, 34); ooh = 1.500; word(t('now', e.n, e.wish), 0, -Math.min(300, f.top + 120), 34, e.wish === 'S' ? '#2b4a82' : '#c0392f', 2); if (e.news) word(t('news')[e.news], 0, -Math.min(300, f.top + 120) + 36, 25, '#6d5748', 2.200); }
      if (e.e === 'end') { ended = time; Sound.play('win'); Sound.mood('calm'); confetti(-90, -330, 40); confetti(90, -330, 40); ooh = 2; if (e.bonus) word(t('applause'), 0, -Math.min(300, f.top + 40), 38, '#2f7a4c', 2.200); }
    }
    if (s.finale && !drummed) { drummed = true; Sound.play('drum'); Sound.mood('fight'); $('game').classList.add('fin'); word(t(T.strict ? 'finStrict' : 'fin'), 0, -210, 29, '#c0392f', 2.200); }
    if (s.mode === 'free' && !won3 && save.rec.high && (s.best > save.rec.high || s.points > save.rec.val)) { won3 = true; Sound.play('win'); confetti(0, -260, 30); word(t('record'), 0, -Math.min(300, f.top + 122), 38, '#b07a14', 2.200); }
    const o = s.order(); if (!s.mode && o.done && !won3) { won3 = true; Sound.play('combo'); word(t('orderDone'), 0, -Math.min(290, f.top + 122), 34, '#2f7a4c', 1.900); }
    teach();
  }
  const num = v => String(Math.round(v)), bump = id => { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
  function hint(t) { const h = $('hint'); if (!t) { h.hidden = true; return; } if (h.textContent === t && !h.hidden) return; h.textContent = t; h.hidden = false; h.classList.remove('now'); void h.offsetWidth; h.classList.add('now'); }
  // the first show explains itself, one thing at a time
  function teach() {
    if (save.taught || sel) { if (!show.running && !show.over) hint(show.mode ? t(show.mode === 'free' ? 'tipFree' : 'tipEndless') : Text.tip(show.town) || t('order') + Text.order(show.town.do)); else if (hintT !== -1) { hint(''); hintT = -1; } return; }
    const s = show, n = s.stack.length, bad = s.stack.some((w, i) => s.danger(i) > .5);
    if (lesson === 0) hint(t('teach0')); if (lesson === 0 && n >= 2) lesson = 1;
    if (lesson === 1) hint(t(bad ? 'teachTip' : 'teachGood')); if (lesson === 1 && (s.pokes || 0) > 2 && n >= 4) lesson = 2; if (lesson === 1 && s.falls) lesson = 3;
    if (lesson === 2) hint(t('teachPush')); if (lesson === 2 && s.falls) lesson = 3;
    if (lesson === 3) { hint(t('teachEnd')); if (!hintT) hintT = time + 5; if (time > hintT) { hint(''); lesson = 4; } }
    if (s.over) hint('');
  }
  const hop = () => { Sound.wake(); if (show && show.hop()) $('hop').classList.remove('call'); };
  function poke(i, dir) { const f = show.feet()[i]; if (!f || show.over) return; const K = KINDS[f.w.kind]; show.pokes = (show.pokes || 0) + 1; show.poke(i, dir); gloves.push({ x: f.x - dir * K.w * .46, y: f.y + K.h * .5, dir, t: 0 }); }
  cv.addEventListener('pointerdown', e => {
    Sound.wake(); if (!$('veil').hidden) return; if (screen === 'title') { for (const w of top5) if (w.box && Math.hypot(e.clientX - w.box[0], e.clientY - w.box[1]) < w.box[2] + 12) { w.sv += (e.clientX < w.box[0] ? 1 : -1) * 6; Sound.play('boing'); return; } return; }
    const x = (e.clientX - W / 2) / cam, h = (originY() - e.clientY) / cam, s = show, f = s.feet(); if (s.pie) { const q = s.piePos(); if (Math.hypot(x - q.x, h - q.y) < 50) { s.catchPie(); return; } } if (s.bird && perch && Math.hypot(x - perch.x, h - perch.y - 12) < 36) return poke(s.stack.indexOf(s.bird.w), -s.bird.dir); if (!s.drop && s.wait <= 0 && Math.hypot(x - s.trapX, h - s.trapY + 24) < 58) return hop();
    if (h < -46 || !f.length || h > f.top + 70) return; let i = f.findIndex(q => h < q.y + KINDS[q.w.kind].h * PACK); if (i < 0) i = f.length - 1; poke(i, x < f[i].x ? 1 : -1);
  });
  const swap = () => { Sound.wake(); if (show) show.swap(); };
  $('queue').addEventListener('pointerdown', e => { e.preventDefault(); swap(); }); $('queue').addEventListener('click', e => { if (e.detail === 0) swap(); });
  $('hop').addEventListener('pointerdown', e => { e.preventDefault(); hop(); }); $('hop').addEventListener('click', e => { if (e.detail === 0) hop(); });
  addEventListener('keydown', e => { if (screen !== 'game' || !$('veil').hidden || e.repeat) return; if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); hop(); } if (e.code === 'ArrowUp') { e.preventDefault(); swap(); } if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { let b = -1, v = -1; show.stack.forEach((w, i) => { const d = show.danger(i); if (d > v) { v = d; b = i; } }); if (b >= 0) poke(b, e.code === 'ArrowRight' ? 1 : -1); } });

  /* ---------- screens ---------- */
  function queue() { const c = $('queue').firstElementChild, q = c.getContext('2d'), p = pics.w[show.next][0], k = Math.min(186 / p.w, 156 / p.h) * 1.150; q.clearRect(0, 0, 186, 156); q.drawImage(p, 93 - p.w * k / 2, 78 - p.h * k / 2, p.w * k, p.h * k); const [n, note] = Text.who(show.hang); $('who').innerHTML = `${KINDS[show.hang].hard ? STAR(1) : ''}${n}: ${note}`; $('queue').disabled = show.over; }
  // on the record stages the two bars show other things: the wish that is on, or height and points against the record
  const HEART = on => `<svg class="heart${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 20S3.500 14.500 3.500 8.700A4.600 4.600 0 0 1 12 6.400a4.600 4.600 0 0 1 8.500 2.300C20.500 14.500 12 20 12 20z"/></svg>`;
  function bar(id, name, txt, part, cls = '') { const e = $(id); e.className = `meter ${id === 'mS' ? 's' : 'l'}${e.classList.contains('bump') ? ' bump' : ''} ${cls}`; e.firstElementChild.style.transform = `scaleX(${clamp(part, 0, 1)})`; e.querySelector('b').textContent = name; e.querySelector('b:last-child').textContent = txt; }
  function hudMode(s) {
    const R = save.rec, key = [Math.round(s.S), Math.round(s.L), Math.ceil(s.left), s.stage, s.best, s.points, s.hearts].join(); $('clock').firstElementChild.style.transform = `scaleX(${s.mode === 'free' ? s.hearts / 3 : s.left / 75})`; if (key === seen) return; seen = key; const right = $('order').lastElementChild, txt = $('order').children[1];
    if (s.mode === 'free') { $('sec').innerHTML = `<span class="hearts" role="img" aria-label="${t('hearts', s.hearts)}">${[0, 1, 2].map(i => HEART(i < s.hearts)).join('')}</span>`; bar('mS', t('height'), R.high ? `${s.storeys} / ${R.high}` : s.storeys, s.storeys / (R.high || 10), s.storeys > R.high && R.high ? 'full' : ''); bar('mL', t('points'), R.val ? `${s.points} / ${R.val}` : s.points, s.points / (R.val || 60), s.points > R.val && R.val ? 'full' : ''); txt.textContent = t('valueLine'); right.textContent = ''; }
    else { $('sec').textContent = Math.ceil(s.left) + ' s'; $('game').classList.toggle('fin', s.left < 9 && s.running); const g1 = `${num(Math.min(s.got, s.goal))} / ${s.goal}`; bar('mS', t('wonder'), s.wish === 'S' ? g1 : num(s.S), s.wish === 'S' ? s.got / s.goal : 0, s.wish === 'S' ? 'wish' : 'dim'); bar('mL', t('laughs'), s.wish === 'L' ? g1 : num(s.L), s.wish === 'L' ? s.got / s.goal : 0, s.wish === 'L' ? 'wish' : 'dim'); txt.textContent = t('wish', s.stage, s.wish); right.textContent = num(s.S + s.L); }
  }
  let seen = ''; function hud() { if (show.mode) return hudMode(show); const s = show, T = s.town, o = s.order(), k = [Math.round(s.S), Math.round(s.L), Math.ceil(s.left), o.have, o.done, o.lost].join(); $('clock').firstElementChild.style.transform = `scaleX(${s.left / T.time})`; if (k === seen) return; seen = k; $('sec').textContent = s.finale ? 'Finale ' + Math.ceil(s.left) : Math.ceil(s.left) + ' s';
    $('order').className = o.done ? 'done' : o.lost ? 'lost' : ''; $('order').firstElementChild.classList.toggle('on', o.done); $('order').lastElementChild.textContent = o.done ? t('done') : o.lost ? t('lost') : o.need > 1 ? `${o.have} / ${o.need}` : '';
    for (const [id, v, m] of [['mS', s.S, T.gS], ['mL', s.L, T.gL]]) { const e = $(id); e.firstElementChild.style.transform = `scaleX(${m ? Math.min(1, v / m) : 0})`; e.classList.toggle('full', m > 0 && v >= m); e.querySelector('b:last-child').textContent = m ? `${num(v)} / ${m}` : t('banned'); } }
  // a show opens with one star in the show before it (reg: towns reached in the first version of the game)
  const tentOpen = () => save.rec.open || save.stars[LEVELS.length - 1] > 0;
  const open = i => i >= LEVELS.length ? tentOpen() : i === 0 || save.stars[i - 1] > 0 || save.stars[i] > 0 || (i % 10 === 0 && i / 10 <= save.reg), best = r => { if (r >= TOWNS.length) return LEVELS.length; for (let i = r * 10; i < r * 10 + 10; i++) if (open(i) && !save.stars[i]) return i; return r * 10; };
  function title() {
    screen = 'title'; document.body.dataset.screen = 'title'; Sound.mood('calm'); show = null; dolls = []; bits = []; words = []; tour(); if (!meadow || meadow.W !== W || Math.abs(meadow.H - H) > 2) paintMeadow();
  }
  // the sixth stop of the tour: two stages for records
  function tent() {
    const ok = tentOpen(), R = save.rec, free = sel > LEVELS.length; $('tn').textContent = t('tent'); $('prev').disabled = false; $('next').disabled = true; $('levels').className = 'modes';
    $('levels').innerHTML = [['endless', 'berta', t('stageNo', R.stage)], ['free', 'zappel', t('highNo', R.high)]].map(([m, k, r], i) => `<button data-i="${LEVELS.length + i}" class="mode${+free === i ? ' sel' : ''}" ${ok ? '' : 'disabled'} aria-pressed="${+free === i}"><canvas width="162" height="162" data-k="${k}" aria-hidden="true"></canvas><b>${t(m)}</b><small>${ok ? r : ''}</small></button>`).join('');
    $('info').innerHTML = ok ? `<h3>${t(free ? 'free' : 'endless')}</h3><p>${t(free ? 'freeWhat' : 'endlessWhat')}</p><p>${STAR(free ? R.high : R.stage)}${free ? t('recFree', R.high, R.val) : t('recEndless', R.stage, R.pts)}</p>` : `<h3>${t('locked')}</h3><p>${t('tentShut')}</p><p style="visibility:hidden">–</p>`;
    $('play').disabled = !ok; $('shop').innerHTML = `<b>${t('wagon')}</b><span><i class="coin"></i>${save.coins}</span>`; if (pics) faces($('levels'));
  }
  // small pictures of artists, wherever a canvas asks for one
  function faces(box) { box.querySelectorAll('canvas[data-k]').forEach(c => { const p = portrait(c.dataset.k), k = Math.min(162 / p.width, 162 / p.height) * 1.180; const q = c.getContext('2d'); q.drawImage(p, 81 - p.width * k / 2, 81 - p.height * k / 2, p.width * k, p.height * k); if (master(save.art[c.dataset.k])) medal(q, 122, 118, 2.200); }); }
  // what the crowd asks for: with a reputation for a show that has no star yet, plain otherwise
  const wants = i => asked(LEVELS[i], save.stars[i] ? 0 : save.rep);
  function tour() {
    if (sel >= LEVELS.length) return tent(); $('levels').className = '';
    const l = wants(sel), r0 = l.r * 10, ok = open(sel); $('tn').innerHTML = `${Text.town(l.r)}<small>${STAR(1)}${save.stars.slice(r0, r0 + 10).reduce((a, b) => a + b, 0)}/30</small>`; $('prev').disabled = l.r === 0; $('next').disabled = false;
    $('levels').innerHTML = LEVELS.slice(r0, r0 + 10).map((l, k) => { const i = r0 + k; return `<button data-i="${i}" class="${i === sel ? 'sel' : ''}${l.gala ? ' gala' : ''}" ${open(i) ? '' : 'disabled'} aria-label="${t('showLabel', k + 1, Text.show(l), open(i) ? save.stars[i] : null)}" aria-pressed="${i === sel}"><i style="background:${css(l.hue, -8)}"><b>${k + 1}</b></i><span class="stars">${stars(save.stars[i])}</span></button>`; }).join('');
    $('info').innerHTML = ok ? `<h3>${Text.show(l)}</h3><div class="want"><span>${t('wonder')} ${l.gS}</span><span class="l">${l.gL ? t('laughs') + ' ' + l.gL : t('noLaughs')}</span></div><p>${STAR(save.stars[sel] === 3)}${Text.order(l.do)}</p>` : `<h3>${t('locked')}</h3><div class="want" style="visibility:hidden"><span>–</span></div><p>${t('lockedHow', Text.town(LEVELS[sel - 1].r))}</p>`;
    $('play').disabled = !ok; $('shop').innerHTML = `<b>${t('wagon')}</b><span><i class="coin"></i>${save.coins}</span>`;
  }
  const pick = i => { sel = i; Sound.wake(); Sound.play('tap'); const h = $('tour').offsetHeight; tour(); if ($('tour').offsetHeight !== h) paintMeadow(); };
  $('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; pick(+b.dataset.i); $('levels').children[sel % 10].focus({ preventScroll: true }); });
  const stop = () => sel >= LEVELS.length ? TOWNS.length : LEVELS[sel].r; $('prev').onclick = () => pick(best(stop() - 1)); $('next').onclick = () => pick(best(stop() + 1));
  async function start(X) {
    if (!open(sel)) return; const own = X && X.mode ? X : null; if (sel > LEVELS.length && !own) return team(); const T = run = own || (sel === LEVELS.length ? MODES.endless : wants(sel)); Sound.wake(); Sound.play('go'); await wait(() => { props(T); if (!back || back.town !== scene(T) || back.W !== W || back.H !== H) paintTent(T); seat(); });
    show = new Show(T, { ...save.up, art: save.art }); dolls = []; bits = []; words = []; gloves = []; flyers = []; perch = null; won3 = false; laugh = ooh = shake = 0; ended = 0; drummed = false; lesson = 0; hintT = 0; seen = ''; acc = 0; screen = 'game'; document.body.dataset.screen = 'game'; $('game').classList.remove('fin'); $('tname').textContent = T.mode ? t(T.mode) : `${T.i + 1}. ${Text.show(T)}`; $('order').className = ''; $('order').firstElementChild.classList.remove('on'); $('order').children[1].textContent = T.mode ? '' : Text.order(T.do); $('mS').className = 'meter s'; $('mL').className = 'meter l'; $('mS').querySelector('b').textContent = t('wonder'); $('mL').querySelector('b').textContent = t('laughs'); $('hop').classList.add('call'); hint(''); measure(); lift = 0; cam = clamp(Math.min((field.bottom - field.top) / 452, (W - 8) / 306), .4, 1.750); queue(); hud(); confetti(0, -300, 30);
  }
  function sheet(html) { $('sheet').innerHTML = html; $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true }); }
  const shut = () => { $('veil').hidden = true; };
  function review(s, r) { const T = s.town, a = s.S / T.gS, b = T.gL ? s.L / T.gL : 9, k = T.strict && s.falls && r.stars < 2 ? 'fall' : r.stars > 1 ? (T.strict || !s.falls ? 'calm' : T.f < .35 ? 'fun' : 'both') : b < a ? 'dull' : 'low'; const P = t('press')[k]; return P[save.shows % P.length]; }
  // who may join in on the free stage; one kind alone makes a solo record
  function team() {
    const all = Object.keys(KINDS), on = new Set(save.rec.team.filter(k => KINDS[k])); if (!on.size) all.forEach(k => on.add(k));
    sheet(`<h2>${t('teamH')}</h2><p class="tiny">${t('teamWhy')}</p><div class="team">${all.map(k => `<button data-k="${k}" aria-pressed="false"><canvas width="162" height="162" data-k="${k}" aria-hidden="true"></canvas><b>${Text.who(k)[0]}</b><small>× ${String(+worth(k, save.art[k]).toFixed(2)).replace('.', Text.lang === 'de' ? ',' : '.')}</small>${save.rec.solo[k] ? `<em aria-label="${t('solo', save.rec.solo[k])}">${save.rec.solo[k]}</em>` : ''}</button>`).join('')}</div><div class="acts"><div class="three"><button id="t-all">${t('allOf')}</button><button id="t-none">${t('none')}</button><button id="t-no" data-esc>${t('back')}</button></div><button id="t-go" class="main">${t('build')}</button></div>`);
    const show1 = () => { $('sheet').querySelectorAll('.team button').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.k))); $('t-go').disabled = !on.size; }; faces($('sheet')); show1();
    $('sheet').querySelectorAll('.team button').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (on.has(k)) on.delete(k); else on.add(k); Sound.play('tap'); show1(); }; });
    $('t-all').onclick = () => { all.forEach(k => on.add(k)); show1(); }; $('t-none').onclick = () => { on.clear(); show1(); }; $('t-no').onclick = () => { shut(); if (screen === 'game') title(); }; $('t-go').onclick = () => { save.rec.team = all.filter(k => on.has(k)); persist(); shut(); start({ ...MODES.free, kinds: save.rec.team }); };
  }
  const score = () => Platform.score(save.stars.reduce((a, b) => a + b, 0) * 100 + save.high + save.rec.stage * 50 + save.rec.val);
  // a video somebody may watch to double the takings of this show; it is a button like the others, and nothing is lost without it
  const offerVideo = () => `<button id="vid" class="main"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.500" y="5" width="19" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>${t('video')}</button>`;
  function wireVideo(c) { $('vid').onclick = async () => { const ok = await Platform.video(), b = $('vid'); if (ok) { save.coins += c; persist(); Sound.play('coin'); } if (!b) return; b.disabled = true; b.textContent = t(ok ? 'videoDone' : 'videoNone'); if (ok) $('got').textContent = 2 * c; }; }
  function finishMode() {
    const s = show, R = save.rec, free = s.mode === 'free', c = s.purse(), solo = free && s.town.kinds.length === 1 ? s.town.kinds[0] : '', old = { ...R, solo: { ...R.solo } }; let best = false;
    if (free) { best = s.best > R.high || s.points > R.val; R.high = Math.max(R.high, s.best); R.val = Math.max(R.val, s.points); if (solo && s.best > (R.solo[solo] | 0)) { R.solo[solo] = s.best; best = true; } } else { best = s.points > R.pts || s.stage > R.stage; R.stage = Math.max(R.stage, s.stage); R.pts = Math.max(R.pts, s.points); }
    save.coins += c; save.shows++; persist(); score(); Sound.play('coin'); const row = (a, v, o) => `<div><dt>${a}</dt><dd>${v}${v > o ? ' ' + STAR(1) : ` <small>(${t('oldRec', o)})</small>`}</dd></div>`;
    const vid = c > 20 && Platform.offer(save.shows); if (best) Platform.joy();
    sheet(`<div class="cols"><div><h2>${best ? t('record') : t('marks')[1]}</h2><p class="big">${free ? t('high', s.best).replace('!', '') : t('stageNo', s.stage)}</p></div><div><dl class="sum">${free ? row(t('height'), s.best, old.high) + row(t('points'), s.points, old.val) + (solo ? row(`${Text.who(solo)[0]} solo`, s.best, old.solo[solo] | 0) : '') : row(t('stages'), s.stage, old.stage) + row(t('points'), s.points, old.pts)}<div class="tot"><dt>${t('takings')}</dt><dd><i class="coin"></i>+<span id="got">${c}</span></dd></div></dl><div class="acts">${vid ? offerVideo(c) : ''}<button id="re" class="main">${t('again')}</button><div class="${free ? 'three' : 'two'}">${free ? `<button id="ot">${t('others')}</button>` : ''}<button id="sh">${t('short')}</button><button id="hm" data-esc>${t('tent')}</button></div></div></div></div>`); if (vid) wireVideo(c);
    const again = run; $('re').onclick = () => Platform.breakAd().then(() => { shut(); start(again); }); if (free) $('ot').onclick = team; $('hm').onclick = () => { shut(); title(); }; $('sh').onclick = () => { Sound.play('tap'); shop('', () => { shut(); title(); }); };
  }
  function finish() {
    if (show.mode) return finishMode();
    const s = show, r = s.result(), old = save.stars[sel], [h, p] = review(s, r), T = s.town, nx = sel + 1, rep0 = save.rep; if (!old) save.rep = fame(LEVELS[sel], save.rep, r.stars); const less = !old && !r.stars && wants(sel).gS + wants(sel).gL < T.gS + T.gL, more = save.rep > rep0 && save.rep > 0; save.stars[sel] = Math.max(old, r.stars); save.coins += r.coins; save.shows++; save.taught = save.taught || lesson > 2 || save.shows > 2; persist(); score(); if (r.stars) Sound.play('coin'); else Sound.play('lose');
    const first = !old && r.stars, all = first && nx === LEVELS.length, moved = first && !all && nx % 10 === 0, go = nx < LEVELS.length && open(nx);
    const vid = r.coins > 20 && Platform.offer(save.shows);
    sheet(`<div class="cols"><div><h2>${t('marks')[r.stars]}</h2><div class="stars" role="img" aria-label="${t('starsOf', r.stars)}">${stars(r.stars)}</div><div class="press"><b>${Text.paper(T.r)}</b><p><em style="font-style:normal;font-size:20px">${h}</em><br>${p}</p></div></div>
      <div><dl class="sum"><div><dt>${t('wonder')}</dt><dd>${t('of', num(s.S), T.gS)}</dd></div>${T.gL ? `<div><dt>${t('laughs')}</dt><dd>${t('of', num(s.L), T.gL)}</dd></div>` : ''}<div><dt>${Text.order(T.do)}</dt><dd>${t(r.task ? 'taskDone' : 'taskOpen')}</dd></div><div class="tot"><dt>${t('takings')}</dt><dd><i class="coin"></i>+<span id="got">${r.coins}</span></dd></div></dl>
      ${moved ? `<p style="color:var(--red);font-size:20px">${t('moved', Text.town(LEVELS[nx].r))}</p>` : all ? `<p>${t('all')}</p>` : !r.stars && !old ? `<p>${t('needStar')}${less ? ' ' + t('less') : ''}</p>` : more && (r.stars === 3 || !save.told) ? `<p>${t('more')}</p>` : r.stars === 2 ? `<p>${t('needTask')}</p>` : ''}
      <div class="acts">${vid ? offerVideo(r.coins) : ''}${go ? `<button id="on" class="main">${t('nextShow')}</button>` : all ? `<button id="tt" class="main">${t('toTent')}</button>` : ''}${go || all ? `<div class="three"><button id="re">${t('again')}</button>` : `<button id="re" class="main">${t('again')}</button><div class="two">`}<button id="sh">${t('short')}</button><button id="hm" data-esc>${t('tour')}</button></div></div></div></div>`); if (more) save.told = true; if (vid) wireVideo(r.coins); if (all) Platform.joy();
    const go2 = () => Platform.breakAd().then(() => { shut(); sel = nx; start(); }), can = UPS.some(u => save.coins >= u.cost[save.up[u.id]]) || met().some(k => save.coins >= lessonCost(save.art[k] | 0)); $('sh').classList.toggle('call', can); $('sh').onclick = () => { Sound.play('tap'); shop('', go ? go2 : () => { shut(); title(); }, go ? 'nextShow' : 'onward'); };
    $('re').onclick = () => Platform.breakAd().then(() => { shut(); start(); }); $('hm').onclick = () => { if (go && first) sel = nx; shut(); title(); };
    if (go) $('on').onclick = go2; if (all) $('tt').onclick = () => { shut(); sel = LEVELS.length; title(); };
  }
  // artists the player has come across: everybody in a show that is open
  const met = () => { const m = new Set(); LEVELS.forEach((l, i) => { if (open(i)) { l.kinds.forEach(k => m.add(k)); if (l.gala) m.add('berta'); } }); return Object.keys(KINDS).filter(k => m.has(k)).sort((a, b) => (KINDS[b].hard | 0) - (KINDS[a].hard | 0)); };
  const portrait = k => pics.w[k] ? pics.w[k][0] : pics.p[k] = pics.p[k] || Art.wopple(k, 0, pics.z);
  let tab = 'ups';
  // two shelves: things for the whole circus, and lessons for each artist
  function shop(id, then, label = 'onward') {
    const pips = (n, all) => `<span class="pips" role="img" aria-label="${t('level', n, all)}">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`, price = (key, c, say) => `<button id="u-${key}" data-u="${key}" ${c === undefined || c > save.coins ? 'disabled' : ''} aria-label="${say}">${c === undefined ? t('full') : `<i class="coin"></i>${c}`}</button>`, known = met(), miss = Object.keys(KINDS).length - known.length;
    const art = n => master(n) ? `<span class="pips gold">${t('masterNo', master(n))}</span>` : pips(n, LESSON.length);
    const rows = tab === 'ups' ? UPS.map(u => { const n = save.up[u.id], [name, note] = Text.up(u); return `<div class="up"><h3>${name}</h3><p>${note}${pips(n, u.cost.length)}</p>${price(u.id, u.cost[n], t('buy', name))}</div>`; }).join('')
      : known.map(k => { const n = save.art[k] | 0, [name, note] = Text.who(k); return `<div class="up who"><canvas width="162" height="162" data-k="${k}" aria-hidden="true"></canvas><h3>${name}${KINDS[k].hard ? STAR(1).replace('<svg', `<svg role="img" aria-label="${t('hard')}"`) : ''}</h3><p>${n < LESSON.length ? note : t('masterClass')}${art(n)}</p>${price(k, lessonCost(n), t('train', name))}</div>`; }).join('') + (miss ? `<p class="tiny" style="text-align:center">${t('unknown', miss)}</p>` : '');
    sheet(`<div class="head"><h2>${t('wagon')}</h2><p class="purse"><i class="coin"></i>${save.coins}</p><div class="tabs" role="tablist"><button role="tab" id="tab-ups" aria-selected="${tab === 'ups'}">${t('tabUps')}</button><button role="tab" id="tab-art" aria-selected="${tab === 'art'}">${t('tabArt')}</button></div></div>${tab === 'art' ? `<p class="tiny">${t('lesson')}${met().some(k => save.art[k] >= LESSON.length) ? ' ' + t('masterHow') : ''}<br>${STAR(1).replace('class="star on"', 'class="star on" style="display:inline-block;vertical-align:-2px;width:16px;height:16px"')} ${t('hard')}</p>` : ''}<div class="ups">${rows}</div><button id="ok" class="main" data-esc>${t(label)}</button>`);
    faces($('sheet'));
    for (const q of ['ups', 'art']) $('tab-' + q).onclick = () => { tab = q; Sound.play('tap'); shop('', then, label); $('tab-' + q).focus({ preventScroll: true }); };
    if (id) { const b = $('u-' + id); if (!b.disabled) b.focus({ preventScroll: true }); } $('ok').onclick = () => { if (then) then(); else { shut(); tour(); } };
    $('sheet').querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { const key = b.dataset.u, u = UPS.find(q => q.id === key), c = u ? u.cost[save.up[key]] : lessonCost(save.art[key] | 0); if (!(c <= save.coins)) return; save.coins -= c; if (u) save.up[key]++; else save.art[key] = (save.art[key] | 0) + 1; persist(); Sound.play('coin'); const y = $('sheet').querySelector('.ups').scrollTop; shop(key, then, label); $('sheet').querySelector('.ups').scrollTop = y; }; });
  }
  $('play').onclick = start; $('shop').onclick = () => { Sound.wake(); Sound.play('tap'); shop(); };
  $('home').onclick = () => { if (show.over) { ended = 0; if ($('veil').hidden) finish(); return; } if (!show.running) return title(); const m = show.mode; sheet(`<h2>${t(m ? 'endRun' : 'quit')}</h2><p>${t(m ? 'endRunWhy' : 'quitWhy')}</p><div class="two"><button id="no" data-esc>${t('stay')}</button><button id="yes" class="main">${t(m ? 'finishRun' : 'leave')}</button></div>`); $('no').onclick = shut; $('yes').onclick = () => { shut(); if (m) show.end(); else title(); }; };
  // for trying things out: seven quick taps on the name open the record tent
  let taps = []; $('title').querySelector('h1').addEventListener('click', () => { const n = performance.now(); taps = [...taps.filter(q => n - q < 3000), n]; if (taps.length < 7 || Platform.real) return; taps = []; save.rec.open = true; persist(); Sound.wake(); Sound.play('win'); pick(LEVELS.length); });
  // switching rebuilds the title, because words of another length move the tent
  function speak(l) { Text.set(l); tour(); sound(); $('title').querySelector('h1').classList.toggle('long', l === 'en'); if (pics && screen === 'title') paintMeadow(); }
  addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || Platform.paused) return; if (!$('veil').hidden) { const b = $('sheet').querySelector('[data-esc]'); if (b) b.click(); } else if (screen === 'game') $('home').click(); });
  $('lang').onclick = () => { Sound.wake(); Sound.play('tap'); save.lang = Text.lang === 'de' ? 'en' : 'de'; persist(); try { if (Text.asked()) history.replaceState(null, '', location.pathname); } catch (e) { /* the address may stay as it is */ } speak(save.lang); };
  const sound = () => { $('snd').innerHTML = Sound.on ? ICON.on : ICON.off; $('snd').setAttribute('aria-label', t(Sound.on ? 'soundOff' : 'soundOn')); }; $('snd').onclick = () => { Sound.wake(); save.snd = Sound.toggle(); sound(); persist(); };

  let halt = false; function frame(t) {
    if (halt) return; requestAnimationFrame(frame); const dt = clamp((t - last) / 1000 || 0, 0, .05); last = t; if (Platform.paused || Platform.hidden || !pics) return; tick(dt); Platform.playing(screen === 'game' && !!show && !show.over && $('veil').hidden);
  }
  function tick(dt) {
    time += dt; if (screen === 'title') return drawTitle(dt); if (!show || !back) return; const held = !$('veil').hidden;
    if (!held || show.over) { if (!show.over) { acc += dt; while (acc > 1 / 120) { show.step(1 / 120); acc -= 1 / 120; } } laugh = Math.max(0, laugh - dt); ooh = Math.max(0, ooh - dt); moveDolls(dt); react(); draw(dt); hud(); }
    if (show.over && ended && time > ended + 2.300) { ended = 0; finish(); }
  }
  let rt = 0; addEventListener('resize', () => { size(); clearTimeout(rt); rt = setTimeout(() => { if (screen === 'title') paintMeadow(); else if (show && (Math.abs(back.W - W) > 2 || Math.abs(back.H - H) > 60)) { paintTent(show.town); seat(); } }, 180); });
  Platform.pause(() => { Sound.pause(); persist(); }); Platform.resume(() => { last = performance.now(); Sound.resume(); }); if (!Platform.yt) document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.pause(); else Sound.resume(); });
  async function boot(d) {
    const old = (d && d.save) || await Platform.load(); if (old && old.v === 2) save = { ...save, ...old, up: { ...save.up, ...old.up }, art: { ...old.art }, rec: { ...save.rec, ...old.rec }, stars: LEVELS.map((_, i) => old.stars[i] | 0) };
    // the first version had five shows, one per town: their stars go to the first show of each town
    if (old && old.v === 1) { save = { ...save, ...old, v: 2, up: { ...save.up, ...old.up }, stars: LEVELS.map((l, i) => i % 10 ? 0 : old.stars[l.r] | 0) }; while (save.reg < 4 && old.stars[save.reg]) save.reg++; } if (!save.snd) Sound.toggle(); sound(); $('snd').hidden = Platform.yt; if (Platform.yt && !Sound.on) Sound.toggle(); Sound.allow(Platform.audio()); Platform.onAudio(v => Sound.allow(v));
    while (sel < LEVELS.length - 1 && save.stars[sel] && open(sel + 1)) sel++; if (save.stars.every(n => n)) sel = LEVELS.length; size(); const given = await Platform.language(); $('lang').hidden = !!given; speak(given || Text.asked() || save.lang || Platform.locale() || Text.lang); Platform.firstFrame(); try { await document.fonts.load('30px "Caveat Brush"'); await document.fonts.load('18px "Patrick Hand"'); } catch (e) { /* system font then */ }
    await wait(() => { paintFigures(); paintMeadow(); tour(); }); $('title').inert = false; requestAnimationFrame(frame); Platform.ready(); if (save.shows) score();
  }
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ save })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  if (navigator.webdriver) window.T = { tick, poke, hop, start, title, shop, get show() { return show; }, get save() { return save; }, set sel(v) { sel = v; tour(); }, stop() { halt = true; }, ads(v) { Platform.offer = () => v; } };
}
