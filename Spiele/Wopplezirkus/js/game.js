'use strict';
/* Wopplezirkus: screens, touch, drawing. The rules live in sim.js. */
{
  const $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/></svg>' };
  const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.300 6.800.8-5 4.700 1.300 6.800-6-3.400-6 3.400 1.300-6.800-5-4.700 6.800-.8z"/></svg>`, stars = n => [0, 1, 2].map(i => STAR(i < n)).join('');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), css = (h, dl = 0) => `hsl(${h[0]} ${h[1]}% ${h[2] + dl}%)`;
  let save = { v: 1, coins: 0, up: { tent: 0, calm: 0, glit: 0, nana: 0 }, stars: [0, 0, 0, 0, 0], high: 0, shows: 0, snd: true, taught: false };
  let W = 0, H = 0, dpr = 1, screen = 'title', sel = 0, show = null, cam = 1.2, back = null, backS = 0, meadow = null, pics = null, crowd = [], ropes = 0;
  let dolls = [], bits = [], words = [], gloves = [], streaks = [], laugh = 0, ooh = 0, shake = 0, time = 0, last = 0, acc = 0, hintT = 0, lesson = 0, field = { top: 0, bottom: 0 }, ended = 0, drummed = false;
  const X = () => Math.min(950, W / 2 / .8 + 30);
  const top5 = [{ kind: 'brumm', x: -1 }, { kind: 'wopp', x: -1 }, { kind: 'kicher', x: -1 }, { kind: 'stelz', x: 1 }, { kind: 'wopp', x: 1 }].map(o => ({ ...o, sh: 0, sv: 0 }));

  const persist = () => Platform.save(save);
  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    if (screen === 'game') measure();
  }
  function measure() { const a = document.querySelector('.hud').getBoundingClientRect(), b = document.querySelector('.dock').getBoundingClientRect(); field = { top: a.bottom, bottom: b.top }; }
  const wait = f => new Promise(r => { $('load').hidden = false; requestAnimationFrame(() => setTimeout(() => { f(); $('load').hidden = true; r(); }, 30)); });
  function paintFigures() { const z = clamp(1.35 * dpr, 1.500, 3.200); pics = { w: {}, f: {}, podium: Art.podium(z), glove: Art.glove(z) }; for (const k in KINDS) pics.w[k] = [0, 1, 2, 3, 4].map(m => Art.wopple(k, m, z)); for (const k of Art.FOLK) pics.f[k] = [0, 1, 2].map(m => Art.folk(k, m, z * .8, .2)); }
  function paintMeadow() { const c = $('tour').getBoundingClientRect(), t = $('title').querySelector('p').getBoundingClientRect(), under = Math.max(t.bottom, $('title').querySelector('h1').getBoundingClientRect().bottom), hz = Math.max(90, c.top - 92), s = clamp((hz + 40 - under - 8) / 196, .35, Math.min(1.700, W / 385)); meadow = Art.meadow(W, H, Math.min(dpr, Math.sqrt(2.3e6 / (W * H))), hz, s); meadow.k = s; meadow.W = W; meadow.H = H; }
  function paintTent(town) { const x = X(), T = Math.min(900, H / .8), B = 250; back = Art.tent(town, x, T, B, Math.min(dpr * 1.300, Math.sqrt(2.4e6 / (x * 2 * (T + B))))); back.X = x; back.T = T; back.B = B; back.town = town.id; back.W = W; back.H = H; }
  function seat() { crowd = []; const r = Paint.rng(7 + sel), x = X(), full = .6 + save.up.tent * .1; for (let row = 0; row < 3; row++) for (let q = -x + 20 + row * 17; q < x; q += 47) if (r() < full) crowd.push({ row, x: q + r() * 10, kind: Art.FOLK[r() * 6 | 0], p: r() * 9, w: .2 + r() * .8, s: [.8, .9, 1][row] * (.94 + r() * .12) }); }
  const line = (row, x) => { const q = 1 - (x / back.X) ** 2; return row === 0 ? -56 + 7 * q : row === 1 ? -14 + 7 * q : 44 - 12 * q; };

  /* ---------- drawing ---------- */
  function put(c, x, y, s = 1) { g.drawImage(c, x - c.ax * s, y - c.ay * s, c.w * s, c.h * s); }
  function arm(x0, y0, x1, y1, col, bend) { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2 + 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.strokeStyle = Art.INK; g.lineWidth = 9.500; g.stroke(); g.strokeStyle = col; g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(x1, y1, 5.400, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); g.strokeStyle = Art.INK; g.lineWidth = 1.800; g.stroke(); }
  // x, y is the foot. pose: 'side' | 'up' | 'flail'
  function wopple(kind, x, y, o = {}) {
    const { a = 0, sh = 0, sq = 0, mood = 0, pose = 'side', p = 0, s = 1 } = o, K = KINDS[kind], c = css(Art.SKIN[kind], 4);
    g.save(); g.translate(x, y); g.rotate(a); g.transform(1, 0, -clamp(sh, -.5, .5), 1, 0, 0); g.scale(s * (1 - sq * .5), s * (1 + sq));
    for (const d of [-1, 1]) {
      const sx = d * K.w * .43, sy = -K.h * (K.tall > 1 ? .52 : .42);
      if (pose === 'up') arm(sx, sy, d * 15, -K.h - 13, c, d * 13);
      else if (pose === 'flail') arm(sx, sy, sx + d * (15 + Math.sin(time * 21 + p + d) * 4), sy - 10 + Math.sin(time * 26 + p + d * 1.500) * 17, c, d * 3);
      else if (pose === 'cheer') arm(sx, sy, sx + d * 13, sy - 21 + Math.sin(time * 11 + p) * 4, c, d * 5);
      else arm(sx, sy, sx + d * 16, sy + 1 + Math.sin(time * 3 + p + d) * 4, c, d * 2);
    }
    put(pics.w[kind][mood], 0, 0); g.restore();
  }
  function text(str, x, y, px, col, a = 1, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.font = `400 ${px}px "Caveat Brush",cursive`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * .2; g.strokeStyle = '#fffaf0'; g.strokeText(str, 0, 0); g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); }
  function drawTitle(dt) {
    if (!meadow) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(meadow, 0, 0, W, H); const k = meadow.k * .82, y0 = meadow.ty + 40; let y = { '-1': 0, 1: 0 }, x = { '-1': 0, 1: 0 };
    top5.forEach((w, i) => { const K = KINDS[w.kind], lv = y[w.x] / 50; w.sv += (-w.sh * 190 - w.sv * 5) * dt; w.sh += w.sv * dt; const sway = Math.sin(time * 1.700 + (w.x > 0 ? 1 : 0)) * 5 * (lv + .3); x[w.x] += w.sh * 16; g.save(); const px = W / 2 + w.x * Math.min(W * .34, 150 * meadow.k); g.translate(px, y0); g.scale(k, k); if (!y[w.x]) { g.fillStyle = 'rgba(50,70,50,.3)'; g.beginPath(); g.ellipse(4, 0, K.w * .6, 8, 0, 0, TAU); g.fill(); } wopple(w.kind, sway + x[w.x], -y[w.x], { a: sway * .012, sh: w.sh, mood: Math.abs(w.sh) > .12 ? 2 : i === 2 || i === 4 ? 4 : 0, pose: Math.abs(w.sh) > .12 ? 'flail' : i === 2 || i === 4 ? 'cheer' : 'side', p: i }); g.restore(); w.box = [px + (sway + x[w.x]) * k, y0 - (y[w.x] + K.h / 2) * k, K.w * .6 * k]; y[w.x] += K.h * PACK; });
  }
  const originY = () => field.bottom - 88 * cam;
  function draw(dt) {
    const s = show, trap = s.trapY, room = field.bottom - field.top, want = clamp(Math.min(room / (152 + trap), (W - 8) / 306), .4, 1.750); cam += (want - cam) * Math.min(1, dt * 3); const oy = originY(), f = s.feet(), roll = s.town.sea ? Math.sin(s.t * .8) * .022 : 0, q = shake > 0 && !calm ? shake * 9 : 0; shake = Math.max(0, shake - dt * 2.200);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.save(); g.translate(W / 2 + rand(-q, q), oy + rand(-q, q)); g.rotate(roll); const bs = Math.max(cam, .82); g.save(); g.scale(bs, bs); g.drawImage(back, -back.X, -back.T, back.X * 2, back.T + back.B);
    // the audience, row by row, each behind the next bench
    const hi = s.storeys; for (let row = 0; row < 3; row++) {
      g.save(); g.beginPath(); g.moveTo(-back.X, -back.T); g.lineTo(back.X, -back.T); for (let i = 20; i >= 0; i--) { const x = -back.X + i / 20 * back.X * 2; g.lineTo(x, line(row, x) + 1); } g.closePath(); g.clip();
      for (const p of crowd) if (p.row === row && Math.abs(p.x) * bs < W / 2 + 30) { const l = laugh > p.w * .7, o = !l && (ooh > p.w * .5 || hi > 3 + p.w * 5); put(pics.f[p.kind][l ? 2 : o ? 1 : 0], p.x, line(row, p.x) - 9 * p.s - (l ? Math.abs(Math.sin(time * 13 + p.p)) * 8 : o ? 3 : Math.sin(time * 1.600 + p.p)), p.s); } g.restore();
    }
    g.restore(); g.scale(cam, cam);
    if (s.gust) { g.strokeStyle = 'rgba(255,253,246,.75)'; g.lineWidth = 2.200; g.lineCap = 'round'; for (const k of streaks) { k.x += Math.sign(s.gust) * k.v * dt; g.beginPath(); g.moveTo(k.x, k.y); g.quadraticCurveTo(k.x + 26, k.y - 7, k.x + 54, k.y); g.stroke(); } }
    // trapeze: ropes, bar, and the next one on it
    const tx = s.trapX, up = Math.max(0, s.wait) * 220, by = -trap - 10; if (!s.over) {
      g.lineCap = 'round'; for (const [c, w] of [[Art.INK, 4.200], ['#d9b98a', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(tx * .2 + d * 24, by - 900); g.lineTo(tx + d * 24, by); } g.stroke(); } for (const [c, w] of [[Art.INK, 8], ['#e8c04c', 4.500]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(tx - 30, by); g.lineTo(tx + 30, by); g.stroke(); }
      // where it would land
      if (!s.drop && s.wait <= 0) { const h = trap - KINDS[s.hang].h - f.top, tt = Math.sqrt(2 * Math.max(0, h) / 950), lx = tx + Math.cos(s.phase) * SWING * s.town.swing * .16 * tt; g.fillStyle = 'rgba(58,42,48,.3)'; g.beginPath(); g.ellipse(lx, -f.top - 2, KINDS[s.hang].w * .3, 4.500, 0, 0, TAU); g.fill(); }
    }
    g.fillStyle = 'rgba(96,58,40,.3)'; g.beginPath(); g.ellipse(s.podium + 4, 60, 78, 13, 0, 0, TAU); g.fill();
    for (const d of dolls) if (d.z < 20) doll(d); put(pics.podium, s.podium, 0);
    // the tower
    f.forEach(({ x, y, w }, i) => { const lim = s.limit(i), n = s.stack[i + 1], a = clamp(w.d / lim, -1, 1) * .3 + (n ? clamp(n.d / s.limit(i + 1), -1, 1) * .08 : 0), dg = s.danger(i), won = s.over; w.sh = w.sh || 0; w.sv = (w.sv || 0) + (-(w.sh - w.v * .004) * 210 - (w.sv || 0) * 5.500) * dt; w.sh += w.sv * dt; w.sq = w.sq || 0; w.qv = (w.qv || 0) + (-w.sq * 320 - (w.qv || 0) * 9) * dt; w.sq += w.qv * dt;
      wopple(w.kind, x, -y, { a, sh: w.sh, sq: clamp(w.sq, -.4, .3), mood: won ? 4 : dg > .72 ? 2 : dg > .42 ? 1 : i === s.stack.length - 1 && i > 2 ? 4 : 0, pose: won ? 'cheer' : dg > .72 ? 'flail' : 'side', p: i * 2 });
      if (dg > .72 && !won) { const d = Math.sign(w.d); g.strokeStyle = '#c0392f'; g.lineWidth = 3; g.lineCap = 'round'; const K = KINDS[w.kind], ex = x + d * (K.w * .5 + 26 + Math.sin(time * 18) * 3), ey = -y - K.h * .5; g.beginPath(); for (const e of [-1, 0, 1]) { g.moveTo(ex, ey + e * 9); g.lineTo(ex + d * (e ? 7 : 10), ey + e * 13); } g.stroke(); } });
    if (!s.over) { const k = s.hang; if (s.wait < .7) wopple(k, tx, -trap + KINDS[k].h + 3 - up, { a: -Math.cos(s.phase) * .16, pose: 'up', mood: 0 }); } if (s.drop) wopple(s.drop.kind, s.drop.x, -s.drop.y, { pose: 'cheer', mood: 1, sq: .13 });
    for (const d of dolls) if (d.z >= 20) doll(d);
    gloves = gloves.filter(k => (k.t += dt) < .26); for (const k of gloves) { const e = k.t < .07 ? k.t / .07 : 1 - (k.t - .07) / .19, c = pics.glove; g.save(); g.translate(k.x - k.dir * (1 - e) * 58, -k.y); g.scale(k.dir, 1); g.globalAlpha = Math.min(1, e * 2); put(c, 0, 0, .95); g.restore(); }
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.g < 300 && b.vy > 70) b.vy = 70; const al = clamp((b.life - b.t) * 2.500, 0, 1); g.save(); g.globalAlpha = al * (b.dust ? .5 : 1); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; if (b.dust) { g.beginPath(); g.arc(0, 0, b.r * (1 + b.t * 2), 0, TAU); g.fill(); } else g.fillRect(-b.r, -b.r * .5 * Math.cos(b.a * 2), b.r * 2, b.r * Math.cos(b.a * 2)); g.restore(); } bits = bits.filter(b => b.t < b.life);
    for (const w of words) { w.t += dt; const e = Math.min(1, w.t * 7); text(w.s, clamp(w.x, -(W / 2 / cam) + 60, W / 2 / cam - 60), w.y - w.t * 26, w.px * (calm ? 1 : .6 + .4 * e + Math.sin(Math.min(1, w.t * 4) * Math.PI) * .16), w.c, clamp((w.life - w.t) * 3, 0, 1), w.r); } words = words.filter(w => w.t < w.life);
    g.restore();
  }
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
      if (e.e === 'poke') { Sound.play('poke'); const w = s.stack[e.i]; if (w) w.sv = (w.sv || 0) + e.dir * 4.200; const up = s.stack[e.i + 1]; if (up) up.sv = (up.sv || 0) - e.dir * 1.800; }
      if (e.e === 'land') { Sound.play('blob'); s.stack.forEach((w, i) => { w.qv = (w.qv || 0) - (i === e.i ? 4.600 : 2.600) * e.m; }); if (e.perfect) { word('Perfekt!', f.x, -f.top - 26, 34, '#2f7a4c'); Sound.play('ring'); ooh = 1.200; } if (e.s >= 5) { ooh = 1.400; Sound.play('ooh'); if (e.s > save.high) word(e.s + ' hoch!', f.x, -f.top - (e.perfect ? 62 : 26), 34, '#2b4a82'); } save.high = Math.max(save.high, e.s); bump('mS'); }
      if (e.e === 'miss') { e.bodies.forEach(doll0); if (e.pts) { laugh = Math.max(laugh, .5); word('Daneben! +' + num(e.pts), e.bodies[0].x, -90, 27, '#8f261e'); bump('mL'); } else word('Hoppla!', e.bodies[0].x, -90, 27, '#8f261e'); Sound.play('plopp'); }
      if (e.e === 'crash') { e.bodies.forEach(doll0); shake = Math.min(1, .25 + e.n * .12); Sound.play('fall'); const y = -Math.min(f.top + 60, 230);
        if (T.strict) { word('Buuh! Weniger Staunen', 0, y, 30, '#8f261e', 1.800); Sound.play('boo'); bump('mS'); } else { laugh = Math.min(2.600, .8 + e.n * .3); setTimeout(() => Sound.play('haha'), 160); word((s.finale ? 'Finale! ' : '') + '+' + num(e.pts) + ' Lacher', 0, y, e.pts > 15 ? 42 : 32, '#8f261e', 1.700); if (e.stale) word('Den Witz kennen sie schon', 0, y + 32, 22, '#6d5748', 1.900); const near = crowd.filter(p => Math.abs(p.x) * cam < W / 2 - 20); for (let i = 0; i < Math.min(6, 1 + e.n); i++) { const p = near.splice(Math.random() * near.length | 0, 1)[0]; if (p) words.push({ s: ['Ha!', 'Hihi!', 'Haha!', 'Hoho!'][i % 4], x: p.x, y: line(p.row, p.x) - 58, px: 21, c: '#c0392f', life: 1 + i * .12, t: -i * .09, r: rand(-.2, .2) }); } bump('mL'); if (e.pts > 15) confetti(0, y, 26); } }
      if (e.e === 'gust') { Sound.play('wind'); word(e.dir > 0 ? 'Windstoss nach rechts!' : 'Windstoss nach links!', 0, -Math.min(250, f.top + 90), 27, '#2b4a82', 1.500); streaks = Array.from({ length: 16 }, () => ({ x: -e.dir * rand(60, 460), y: rand(-480, 20), v: rand(330, 620) })); }
      if (e.e === 'end') { ended = time; Sound.play('win'); Sound.mood('calm'); confetti(-90, -330, 40); confetti(90, -330, 40); ooh = 2; if (e.bonus) word('Schlussapplaus!', 0, -Math.min(300, f.top + 40), 38, '#2f7a4c', 2.200); }
    }
    if (s.finale && !drummed) { drummed = true; Sound.play('drum'); Sound.mood('fight'); $('game').classList.add('fin'); word(T.strict ? 'Finale! Stehen bleiben!' : 'Finale! Lacher zählen doppelt', 0, -210, 29, '#c0392f', 2.200); }
    teach();
  }
  const num = v => String(Math.round(v)), bump = id => { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
  function hint(t) { const h = $('hint'); if (!t) { h.hidden = true; return; } if (h.textContent === t && !h.hidden) return; h.textContent = t; h.hidden = false; h.classList.remove('now'); void h.offsetWidth; h.classList.add('now'); }
  // the first show explains itself, one thing at a time
  function teach() {
    if (save.taught || sel) { if (!show.running && !show.over) hint(show.town.strict ? 'Hier darf nichts umfallen. Hör auf, bevor es zu hoch wird!' : show.town.wind ? 'Achtung, Windstösse! Halte mit Stupsen dagegen.' : show.town.sea ? 'Das Podest schwankt. Ziel gut!' : show.town.id === 'moos' ? 'Neu: Brumm ist breit. Ganz unten steht er am besten.' : ''); else if (hintT !== -1) { hint(''); hintT = -1; } return; }
    const s = show, n = s.stack.length, bad = s.stack.some((w, i) => s.danger(i) > .5);
    if (lesson === 0) hint('Tippe auf Hopp!, wenn der Schatten auf dem Podest liegt.'); if (lesson === 0 && n >= 2) lesson = 1;
    if (lesson === 1) hint(bad ? 'Er kippt! Tippe auf die Seite, zu der er fällt.' : 'Gut! Weiter stapeln: Je höher, desto mehr Staunen.'); if (lesson === 1 && (s.pokes || 0) > 2 && n >= 4) lesson = 2; if (lesson === 1 && s.falls) lesson = 3;
    if (lesson === 2) hint('Schön hoch! Jetzt schubs ihn um: Das Bergdorf will lachen.'); if (lesson === 2 && s.falls) lesson = 3;
    if (lesson === 3) { hint('Gelacht wird mehr, je höher der Turm war. Nochmal!'); if (!hintT) hintT = time + 5; if (time > hintT) { hint(''); lesson = 4; } }
    if (s.over) hint('');
  }
  const hop = () => { Sound.wake(); if (show && show.hop()) $('hop').classList.remove('call'); };
  function poke(i, dir) { const f = show.feet()[i]; if (!f || show.over) return; const K = KINDS[f.w.kind]; show.pokes = (show.pokes || 0) + 1; show.poke(i, dir); gloves.push({ x: f.x - dir * K.w * .46, y: f.y + K.h * .5, dir, t: 0 }); }
  cv.addEventListener('pointerdown', e => {
    Sound.wake(); if (!$('veil').hidden) return; if (screen === 'title') { for (const w of top5) if (w.box && Math.hypot(e.clientX - w.box[0], e.clientY - w.box[1]) < w.box[2] + 12) { w.sv += (e.clientX < w.box[0] ? 1 : -1) * 6; Sound.play('boing'); return; } return; }
    const x = (e.clientX - W / 2) / cam, h = (originY() - e.clientY) / cam, s = show, f = s.feet(); if (!s.drop && s.wait <= 0 && Math.hypot(x - s.trapX, h - s.trapY + 24) < 58) return hop();
    if (h < -46 || !f.length || h > f.top + 70) return; let i = f.findIndex(q => h < q.y + KINDS[q.w.kind].h * PACK); if (i < 0) i = f.length - 1; poke(i, x < f[i].x ? 1 : -1);
  });
  $('hop').addEventListener('pointerdown', e => { e.preventDefault(); hop(); }); $('hop').addEventListener('click', e => { if (e.detail === 0) hop(); });
  addEventListener('keydown', e => { if (screen !== 'game' || !$('veil').hidden || e.repeat) return; if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); hop(); } if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { let b = -1, v = -1; show.stack.forEach((w, i) => { const d = show.danger(i); if (d > v) { v = d; b = i; } }); if (b >= 0) poke(b, e.code === 'ArrowRight' ? 1 : -1); } });

  /* ---------- screens ---------- */
  function queue() { const c = $('queue').firstElementChild, q = c.getContext('2d'), p = pics.w[show.next][0], k = Math.min(186 / p.w, 156 / p.h) * 1.150; q.clearRect(0, 0, 186, 156); q.drawImage(p, 93 - p.w * k / 2, 78 - p.h * k / 2, p.w * k, p.h * k); $('who').textContent = `${KINDS[show.hang].name}: ${KINDS[show.hang].note}`; }
  let seen = ''; function hud() { const s = show, T = s.town, k = [Math.round(s.S), Math.round(s.L), Math.ceil(s.left)].join(); $('clock').firstElementChild.style.transform = `scaleX(${s.left / TIME})`; if (k === seen) return; seen = k; $('sec').textContent = s.finale ? 'Finale ' + Math.ceil(s.left) : Math.ceil(s.left) + ' s';
    for (const [id, v, m] of [['mS', s.S, T.gS], ['mL', s.L, T.gL]]) { const e = $(id); e.firstElementChild.style.transform = `scaleX(${m ? Math.min(1, v / m) : 0})`; e.classList.toggle('full', m > 0 && v >= m); e.querySelector('b:last-child').textContent = m ? `${num(v)} / ${m}` : 'verboten'; } }
  const open = i => i === 0 || save.stars[i - 1] > 0;
  function title() {
    screen = 'title'; document.body.dataset.screen = 'title'; Sound.mood('calm'); show = null; dolls = []; bits = []; words = []; tour(); if (!meadow || meadow.W !== W || Math.abs(meadow.H - H) > 2) paintMeadow();
  }
  function tour() {
    $('towns').innerHTML = TOWNS.map((t, i) => `<button data-i="${i}" class="${i === sel ? 'sel' : ''}" ${open(i) ? '' : 'disabled'} aria-label="${t.name}${open(i) ? '' : ', noch gesperrt'}" aria-pressed="${i === sel}"><i style="background:${css(t.hue, -8)}">${i + 1}</i><span class="stars">${stars(save.stars[i])}</span></button>`).join('');
    const t = TOWNS[sel]; $('info').innerHTML = `<h2>${t.name}<small>${t.kind}</small></h2><p>${t.taste}</p><div class="want"><span>Staunen ${t.gS}</span><span class="l">${t.gL ? 'Lachen ' + t.gL : 'Lachen verboten'}</span></div>`; $('shop').innerHTML = `<b>Zirkuswagen</b><span><i class="coin"></i>${save.coins}</span>`;
  }
  $('towns').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; sel = +b.dataset.i; Sound.wake(); Sound.play('tap'); const h = $('tour').offsetHeight; tour(); if ($('tour').offsetHeight !== h) paintMeadow(); $('towns').children[sel].focus({ preventScroll: true }); });
  async function start() {
    const T = TOWNS[sel]; Sound.wake(); Sound.play('go'); await wait(() => { if (!back || back.town !== T.id || back.W !== W || back.H !== H) paintTent(T); seat(); });
    show = new Show(T, save.up); dolls = []; bits = []; words = []; gloves = []; laugh = ooh = shake = 0; ended = 0; drummed = false; lesson = 0; hintT = 0; seen = ''; acc = 0; screen = 'game'; document.body.dataset.screen = 'game'; $('game').classList.remove('fin'); $('tname').textContent = T.name; $('hop').classList.add('call'); hint(''); measure(); cam = clamp(Math.min((field.bottom - field.top) / 452, (W - 8) / 306), .4, 1.750); queue(); hud(); confetti(0, -300, 30);
  }
  function sheet(html) { $('sheet').innerHTML = html; $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true }); }
  const shut = () => { $('veil').hidden = true; };
  function review(s, r) {
    const T = s.town, a = s.S / T.gS, b = T.gL ? s.L / T.gL : 9; if (T.strict && s.falls && r.stars < 3) return ['Skandal in der Manege', 'Der Turm fiel, und ein Monokel gleich mit. In Grosswoppel klatscht man nur, wenn alles steht.'];
    if (r.stars === 3) return T.strict ? ['Kein Wackler zu viel', 'Selbst der Bürgermeister vergass, auf die Uhr zu schauen. Grosswoppel verneigt sich.'] : s.falls > 4 ? ['Selten so gelacht', `${s.falls} Mal ging alles schief, und jedes Mal war es besser. Bitte bald wiederkommen!`] : ['Hoch hinaus, tief gelacht', `${s.best} Stockwerke Wopple, und am Ende tat uns allen der Bauch weh.`];
    if (b < a) return ['Hübsch, aber ernst', 'Der Turm war tadellos. Die Kuh in Reihe zwei hat trotzdem gegähnt. Mehr Pannen, bitte!']; if (s.best < 4) return ['Viel Gepurzel, wenig Turm', 'Wer staunen soll, muss den Kopf heben. Dazu kam es leider kaum.']; return ['Da geht noch was', `${s.best} Stockwerke sind ein Anfang. Unsere Hälse wären noch weiter gegangen.`];
  }
  function finish() {
    const s = show, r = s.result(), old = save.stars[sel], [h, p] = review(s, r), next = sel + 1; save.stars[sel] = Math.max(old, r.stars); save.coins += r.coins; save.shows++; save.taught = save.taught || lesson > 2 || save.shows > 2; persist(); Platform.score(save.stars.reduce((a, b) => a + b, 0) * 100 + save.high); if (r.stars) Sound.play('coin'); else Sound.play('lose');
    const news = !old && r.stars && next < TOWNS.length, all = !old && r.stars && next === TOWNS.length;
    sheet(`<h2>${['Naja …', 'Ganz nett!', 'Grosser Applaus!', 'Zugabe!'][r.stars]}</h2><div class="stars" role="img" aria-label="${r.stars} von 3 Sternen">${stars(r.stars)}</div><div class="press"><b>${s.town.paper}</b><p><em style="font-style:normal;font-size:20px">${h}</em><br>${p}</p></div>
      <dl class="sum"><div><dt>Staunen</dt><dd>${num(s.S)} von ${s.town.gS}</dd></div>${s.town.gL ? `<div><dt>Lachen</dt><dd>${num(s.L)} von ${s.town.gL}</dd></div>` : ''}<div><dt>Zuschauer</dt><dd>${r.seats}</dd></div><div class="tot"><dt>Kasse</dt><dd><i class="coin"></i>+${r.coins}</dd></div></dl>
      ${news ? `<p>Die Tournee geht weiter nach <b style="color:var(--red)">${TOWNS[next].name}</b>!</p>` : all ? '<p>Tournee geschafft! Alle fünf Städte haben deine Wopples gesehen.</p>' : r.stars ? '' : '<p>Für die Weiterreise brauchst du einen Stern.</p>'}
      <div class="two"><button id="re">Nochmal</button><button id="on" class="main">Weiter</button></div>`);
    $('re').onclick = () => { shut(); Platform.breakAd().then(start); }; $('on').onclick = () => { if (news) sel = next; const can = UPS.some(u => save.up[u.id] < u.cost.length && save.coins >= u.cost[save.up[u.id]]); Platform.breakAd().then(() => { shut(); title(); if (can) shop(); }); };
  }
  function shop(id) {
    sheet(`<h2>Zirkuswagen</h2><p class="purse"><i class="coin"></i>${save.coins}</p><div class="ups">${UPS.map(u => { const n = save.up[u.id], c = u.cost[n]; return `<div class="up"><h3>${u.name}<span class="pips" role="img" aria-label="Stufe ${n} von 4">${u.cost.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></h3><p>${u.note}</p><button id="u-${u.id}" data-u="${u.id}" ${c === undefined || c > save.coins ? 'disabled' : ''} aria-label="${u.name} kaufen">${c === undefined ? 'Voll' : `<i class="coin"></i>${c}`}</button></div>`; }).join('')}</div><button id="ok" class="main">Weiterfahren</button>`);
    if (id) { const b = $('u-' + id); if (!b.disabled) b.focus({ preventScroll: true }); } $('ok').onclick = () => { shut(); tour(); };
    $('sheet').querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { const u = UPS.find(q => q.id === b.dataset.u), c = u.cost[save.up[u.id]]; if (!(c <= save.coins)) return; save.coins -= c; save.up[u.id]++; persist(); Sound.play('coin'); const y = $('sheet').scrollTop; shop(u.id); $('sheet').scrollTop = y; }; });
  }
  $('play').onclick = start; $('shop').onclick = () => { Sound.wake(); Sound.play('tap'); shop(); };
  $('home').onclick = () => { if (!show.running || show.over) return title(); sheet('<h2>Vorstellung abbrechen?</h2><p>Das Publikum bekommt dann sein Geld zurück.</p><div class="two"><button id="no">Weiterspielen</button><button id="yes" class="main">Abbrechen</button></div>'); $('no').onclick = shut; $('yes').onclick = () => { shut(); title(); }; };
  const sound = () => { $('snd').innerHTML = Sound.on ? ICON.on : ICON.off; $('snd').setAttribute('aria-label', Sound.on ? 'Ton aus' : 'Ton an'); }; $('snd').onclick = () => { Sound.wake(); save.snd = Sound.toggle(); sound(); persist(); };

  let halt = false; function frame(t) {
    if (halt) return; requestAnimationFrame(frame); const dt = clamp((t - last) / 1000 || 0, 0, .05); last = t; if (Platform.paused || document.hidden || !pics) return; tick(dt);
  }
  function tick(dt) {
    time += dt; if (screen === 'title') return drawTitle(dt); if (!show || !back) return; const held = !$('veil').hidden;
    if (!held || show.over) { if (!show.over) { acc += dt; while (acc > 1 / 120) { show.step(1 / 120); acc -= 1 / 120; } } laugh = Math.max(0, laugh - dt); ooh = Math.max(0, ooh - dt); moveDolls(dt); react(); draw(dt); hud(); }
    if (show.over && ended && time > ended + 2.300) { ended = 0; finish(); }
  }
  let rt = 0; addEventListener('resize', () => { size(); clearTimeout(rt); rt = setTimeout(() => { if (screen === 'title') paintMeadow(); else if (show && (Math.abs(back.W - W) > 2 || Math.abs(back.H - H) > 60)) { paintTent(show.town); seat(); } }, 180); });
  Platform.pause(() => { Sound.pause(); persist(); }); Platform.resume(() => { last = performance.now(); Sound.resume(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.pause(); else Sound.resume(); });
  async function boot(d) {
    const old = (d && d.save) || await Platform.load(); if (old && old.v === 1) save = { ...save, ...old, up: { ...save.up, ...old.up } }; if (!save.snd) Sound.toggle(); sound(); Sound.allow(Platform.audio()); Platform.onAudio(v => Sound.allow(v));
    while (sel < TOWNS.length - 1 && save.stars[sel] && open(sel + 1)) sel++; size(); tour(); Platform.firstFrame(); try { await document.fonts.load('30px "Caveat Brush"'); await document.fonts.load('18px "Patrick Hand"'); } catch (e) { /* system font then */ }
    await wait(() => { paintFigures(); paintMeadow(); }); requestAnimationFrame(frame); Platform.ready();
  }
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ save })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  if (navigator.webdriver) window.T = { tick, poke, hop, start, title, shop, get show() { return show; }, get save() { return save; }, set sel(v) { sel = v; tour(); }, stop() { halt = true; } };
}
