'use strict';
/* Kritzelritter: the joust. Two riders race towards each other, one single stroke per pass.
   Cross his red line to turn his lance aside, reach the golden gap to score. The nearer he is, the shorter the way. */
const Joust = env => {
  const { L, W, Body, Art, Scene, say, spark, scraps, dust, text, rand, clamp } = env, FAR = 116, NEAR = 15, SPOTS = [[2, -103], [-3, -88], [7, -78], [-7, -66], [0, -57]], AIMS = [[[26, -92], [-14, -100]], [[27, -70], [-14, -84]], [[26, -84], [-13, -66]], [[27, -62], [-13, -72]]]; let J = null;
  const lenOf = Strokes.len, el = id => document.getElementById(id);
  function rider(f, dir) { const b = Body.make(FAR * -dir, dir, 1, { sw: 52 }); b.home = b.x; b.hold = 'reiten'; b.lift = -31; for (let i = 0; i < 50; i++) Body.step(b, 1 / 60, 400); return { f: { ...f, gear: { ...f.gear, waffe: 'lanze' } }, b, dir, x: b.x, on: true, hurt: 0 }; }
  function start(land) {
    const s = env.s, foe = L.enemy(land * 12 + 7, s.crown), me = L.hero(s); foe.name = W.RIDERS[land]; foe.look = { ...foe.look, coat: [(land * 67 + 8) % 360, 52, 44], beard: land % 3 === 1 ? 'stache' : foe.look.beard }; foe.k = 1; if (foe.gear.schild < 0) { foe.gear.schild = 0; foe.shield = 1; } me.shield = me.shieldMax; foe.shield = Math.max(1, foe.shieldMax);
    J = { land, A: rider(me, 1), B: rider(foe, -1), pass: 0, pts: [0, 0], phase: 'in', t: 0, clean: true, skill: clamp(.25 + land * .055 + s.crown * .1, 0, .95), ink: 118 + me.more * .5, slowmo: 1, first: !s.seen.joust, hoof: 0 }; s.seen.joust = 1;
    J.T = (2.5 - land * .045) * (1 + L.burgV(s, 'stall') / 100); hud(); return J;
  }
  function hud() { for (const [id, q, i] of [['hudA', J.A, 0], ['hudB', J.B, 1]]) { const e = el(id); e.q = null; e.innerHTML = `<div class="jp"><h3></h3><b>${J.pts[i]}</b></div>`; e.querySelector('h3').textContent = i ? q.f.name : L.RANKS[L.rankOf(env.s)]; } ink(); }
  function ink() { const e = el('inks'); if (e.k !== 'lanze' || e.f !== J) { e.k = 'lanze'; e.f = J; e.innerHTML = `<div class="ink on" style="--c:#3d66ad">${tr('Lanze')}<span><s></s></span></div><button id="flee" class="quiet">${tr('Aufgeben')}</button>`; el('flee').onclick = () => { if (J.phase !== 'end') finish(false, true); }; } e.querySelector('s').style.width = J.left / J.ink * 100 + '%'; }
  function nextPass() {
    J.pass++; J.phase = 'ride'; J.t = 0; J.left = J.ink; J.line = null; J.done = false; J.gapHit = null; J.cut = null; J.touch = null; J.slowmo = 1; const spot = SPOTS[Math.floor(rand() * SPOTS.length)], aim = AIMS[Math.floor(rand() * AIMS.length)]; J.gap = { dx: spot[0], dy: spot[1] }; J.aim = aim; J.dur = J.T * (J.first && J.pass === 1 ? 1.5 : 1); J.swap = J.land > 5 && rand() < .5 ? .45 + rand() * .15 : 0;
    for (const q of [J.A, J.B]) { q.x = q.b.x = q.b.home = -FAR * q.dir; q.b.ctl = 1; q.b.act = null; q.b.mood = 'idle'; for (let i = 0; i < 40; i++) Body.step(q.b, 1 / 60, 400); }
    env.hint(J.pass === 1 ? tr('Ein einziger Strich: Kreuze die rote Linie und zieh weiter in die goldene Lücke!') : J.pass > 3 ? tr('Gleichstand! Der nächste Treffer entscheidet.') : ''); Sound.play('horn'); say(0, -128, J.pass > 3 ? tr('Entscheidung!') : tr('Durchgang ') + J.pass, '#453026', 11, 3, 1.300); ink();
  }
  const at = t => { const k = t / J.dur; return FAR - (FAR - NEAR) * (k * .82 + k * k * .18); }, gapPos = () => ({ x: J.B.x - J.gap.dx, y: J.gap.dy + J.B.bob }), redPts = () => J.aim.map(([x, y]) => ({ x: J.A.x + x, y: y + J.A.bob }));
  const near = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
  const cross = (a, b, c, d) => { const r = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (!r) return false; const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / r, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
  const pen = {
    down(p) { if (J.phase === 'ride' && !J.line && !J.done) J.line = [p]; },
    move(p) {
      if (J.phase !== 'ride' || !J.line || J.done) return; const a = J.line[J.line.length - 1]; let d = Math.hypot(p.x - a.x, p.y - a.y); if (d < 1.200) return; if (d > J.left) { p = { x: a.x + (p.x - a.x) * J.left / d, y: a.y + (p.y - a.y) * J.left / d }; d = J.left; } J.line.push(p); J.left -= d;
      const R = redPts(); if (!J.cut && cross(a, p, R[0], R[1])) { J.cut = p; J.cutT = env.T; Sound.play('parry'); spark(p.x, p.y, 12); say(p.x, p.y - 12, tr('Abgewehrt!'), '#2f7a4c', 9, 18, .8); }
      const G2 = gapPos(); if (!J.gapHit && near(G2, a, p) < 7.5) { const o = near(G2, a, p); J.gapHit = { o }; Sound.gap(o < 3.5 ? 4 : 2); spark(G2.x, G2.y, 11, '#ffe27a'); } else if (!J.gapHit && !J.touch && J.B.x - 14 < p.x && p.x < J.B.x + 14 && p.y < -45 && p.y > -112) J.touch = Math.hypot(p.x - J.B.b.p.haB.x, p.y - J.B.b.p.haB.y) < 13 ? 'shield' : 'body'; if (J.touch === 'shield' && Math.hypot(p.x - J.B.b.p.haB.x, p.y - J.B.b.p.haB.y) > 14 && p.x > J.B.x - 14) J.touch = 'body'; ink(); if (J.left <= .5) pen.up();
    },
    up() { if (!J || !J.line || J.done) return; if (lenOf(J.line) < 8) { J.line = null; J.left = J.ink; ink(); return; } J.done = true; J.doneT = env.T; const r = Strokes.read(J.line); J.straight = r && r.id === 'stich'; },
  };
  // the riders meet
  function clash() {
    if (J.line && !J.done) pen.up(); J.phase = 'clash'; J.t = 0; J.slowmo = .3; const { A, B } = J; let mine = 0, his = 0; if (J.gapHit) mine = J.gapHit.o < 3.6 && J.straight ? 3 : 2; else if (J.touch === 'body') mine = 1; if (!J.cut) his = rand() < J.skill * .22 ? 3 : rand() < .25 + J.skill * .45 ? 2 : 1; if (J.first && J.pass === 1 && his === 3) his = 2; J.res = [mine, his]; J.pts[0] += mine; J.pts[1] += his; if (his) J.clean = false;
    const G2 = gapPos(), P = mine ? G2 : { x: B.x - 6, y: -118 }, Q = his ? { x: A.x + 3, y: -80 } : { x: A.x + 14, y: -122 }; A.b.act = { kind: 'sword', pt: P }; B.b.act = { kind: 'sword', pt: Q }; env.cam.sh = 5 + mine * 2; Sound.play(mine ? 'shield' : 'whoosh'); if (mine || his) Sound.play('cheer');
    for (const [q, pts, at2] of [[B, mine, G2], [A, his, { x: A.x + 2, y: -78 }]]) { const d = -q.dir; if (!pts) continue; q.hurt = 1.2; spark(at2.x, at2.y, 12 + pts * 5, pts > 2 ? '#ffe27a' : '#fff6c9'); scraps(at2.x, at2.y, `hsl(${q.f.look.coat[0]} ${q.f.look.coat[1]}% ${q.f.look.coat[2]}%)`, 8 + pts * 6, d, -.4, 120); if (pts === 3) { q.on = false; q.b.ctl = 0; q.b.act = null; q.b.hold = 'ruhe'; Body.shove(q.b, ['head', 'chest', 'hip'], d * 300, -300); Body.shove(q.b, ['ftF', 'ftB', 'haF', 'haB'], d * 120, -380); say(at2.x, -128, tr('Vom Pferd!'), '#b8791a', 15, 8, 1.900); Sound.play('boing'); setTimeout(() => Sound.play('fall'), 900); } else { Body.shove(q.b, ['head', 'chest'], d * 190 * pts, -40); say(at2.x, at2.y - 20, pts === 2 ? tr('Treffer! 2') : tr('Gestreift! 1'), q === B ? '#b8791a' : '#c0392f', 10, 16, 1.200); } }
    if (!mine) say(B.x, -120, J.touch === 'shield' ? tr('Nur der Schild') : tr('Daneben!'), '#6d5748', 9, 12, 1.100); hud();
  }
  function finish(won, gaveUp) { J.phase = 'end'; J.t = gaveUp ? 1 : 0; J.won = won; J.unhorsed = !J.B.on; env.hint(''); Sound.play(won ? 'win' : 'lose'); if (won) { if (J.A.on) J.A.b.mood = 'win'; say(0, -132, tr('Gewonnen!'), '#b8791a', 15, 3, 1.900); } }
  function tick(dt) {
    const { A, B } = J; J.t += dt; if (J.phase === 'in') { if (J.t > .3) nextPass(); } else if (J.phase === 'ride') { if (J.swap && J.t / J.dur > J.swap && !J.gapHit) { J.swap = 0; const o = SPOTS.filter(q => q[1] !== J.gap.dy), n = o[Math.floor(rand() * o.length)]; J.gap = { dx: n[0], dy: n[1] }; say(B.x, -124, tr('Er duckt sich weg!'), '#c0392f', 8, 6, .8); } if (J.t >= J.dur) clash(); else { A.x = -at(J.t); B.x = at(J.t); } }
    else if (J.phase === 'clash') { J.slowmo = Math.min(1, J.slowmo + dt * 1.500); const v = (FAR - NEAR) * 1.180 / J.dur; A.x += v * dt; B.x -= v * dt; if (J.t > .28) { A.b.act = B.b.act = null; } if (J.t > 1.350) { if (!A.on || !B.on) finish(A.on && !B.on || A.on === B.on && J.pts[0] > J.pts[1]); else if (J.pass >= 3 && J.pts[0] !== J.pts[1]) finish(J.pts[0] > J.pts[1]); else if (J.pass >= 6) finish(true); else nextPass(); } }
    else if (J.phase === 'end') { if (J.won && A.on) A.x += (0 - A.x) * (1 - Math.exp(-dt * 2)); if (J.t > 1.800 && !J.told) { J.told = true; env.result(J); } }
    J.hoof += dt; if (J.phase === 'ride' && J.hoof > .13) { J.hoof = 0; Sound.play('hoof'); if (rand() < .6) dust(A.x - 18, 1); if (rand() < .6) dust(B.x + 18, 1); }
    const n = Math.max(1, Math.ceil(dt / .0085)); for (const q of [A, B]) { q.hurt -= dt; if (q.on) { q.b.x = q.b.home = q.x; const old = q.px === undefined ? q.x : q.px, dx = q.x - old; if (Math.abs(dx) < 60) for (const k of Body.NAMES) { q.b.p[k].x += dx; } } q.px = q.x; for (let i = 0; i < n; i++) if (dt > 1e-5) Body.step(q.b, dt / n, q.on ? 400 : 78); }
  }
  function draw() {
    const { A, B } = J, T = env.T, g = env.g, go = J.phase === 'end' ? J.won && Math.abs(A.x) > 4 ? .5 : 0 : 1; env.world(true, W.LANDS[J.land].theme); env.top();
    const unit = (q, y, col) => { g.fillStyle = 'rgba(70,52,84,.2)'; g.beginPath(); g.ellipse(q.x, y + 1.500, 30, 4, 0, 0, Math.PI * 2); g.fill(); g.save(); g.translate(0, y); q.bob = Art.horse(g, col, env.kz(), q.x, 0, q.dir, T + (q === B ? .7 : 0), 1, go); const f = () => { g.save(); g.translate(0, q.on ? q.bob * .8 : 0); Art.knight(g, env.kitOf(q.f), { ...q.f, down: q.on ? 0 : 9 }, q.b, { ex: q.on ? q.hurt > 0 ? 'au' : 'ok' : 'ko' }); g.restore(); }; f(); g.restore(); };
    unit(B, -5, B.f.look.coat); Scene.rail(g, env.kz()); if (J.phase === 'ride') { g.fillStyle = 'rgba(255,250,236,.22)'; g.fillRect(-400, -400, 800, 800); } unit(A, 6, A.f.look.coat);
    if (J.phase === 'ride') { const R = redPts(); if (J.cut) { g.globalAlpha = clamp(1 - (T - J.cutT) * 1.500, .2, 1); env.brush(R, '#9a8a7c', 2.400, [5, 4]); g.globalAlpha = 1; } else { const mid = { x: (R[0].x + R[1].x) / 2, y: (R[0].y + R[1].y) / 2 }; env.brush([R[0], mid, R[1]], '#c9302a', 3.200, [6, 4]); env.arrow([R[0], mid, { x: R[1].x - .1, y: R[1].y }, R[1]], '#c9302a'); }
      const q = gapPos(), k = 1 + Math.sin(T * 7) * .08; g.beginPath(); g.arc(q.x, q.y, 7.200 * k, 0, Math.PI * 2); g.fillStyle = J.gapHit ? '#f3c94f' : 'rgba(255,226,120,.45)'; g.fill(); g.strokeStyle = '#fffdf6'; g.lineWidth = 3.600; g.stroke(); g.strokeStyle = '#e0a020'; g.lineWidth = 2; g.stroke(); if (J.first && J.pass === 1) { text(q.x, q.y - 14, tr('Treffen'), '#a8700f', 8); if (!J.cut) text(R[0].x + 6, R[0].y - 12, tr('Abwehren'), '#c0392f', 8); }
      if (J.line && J.line.length > 1) { env.swell(J.line, '#3d66ad'); env.arrow(J.line, '#3d66ad'); } }
  }
  return { start, tick, draw, pen, get J() { return J; }, end() { J = null; } };
};
