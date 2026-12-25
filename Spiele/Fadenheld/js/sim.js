'use strict';
/* Fadenheld: the physics. No drawing in here, so levels can also be tested without a screen.
   Units are metres, y points down, the ground is y = 0. The solid bodies run in planck.js (Box2D); needle and thread are our own. */
const Sim = (() => {
  const P = typeof planck !== 'undefined' ? planck : require('./planck.min.js'), V = P.Vec2;
  const DT = 1 / 120, GRAV = 14, NG = 9, VMAX = 17, TENSION = 105, REEL = 4.2;
  // d density, f friction, r bounce, stick: a needle holds in it
  const MAT = {
    pfosten: { d: .5, f: .5, r: 0, stick: 1 }, brett: { d: .45, f: .5, r: 0, stick: 1 }, kiste: { d: .75, f: .5, r: .05, stick: 1 }, sack: { d: 1.15, f: .6, r: 0, stick: 1 },
    spule: { d: 1, f: .9, r: .05, stick: 1 }, keil: { d: .8, f: .62, r: 0, stick: 1 }, stamm: { d: 2.2, f: .5, r: .05, stick: 1 }, dose: { d: .3, f: .4, r: .05, stick: 0 }, topf: { d: 1.3, f: .28, r: 0, stick: 0 },
    baum: { f: .8, r: 0, stick: 1 }, wippe: { d: .5, f: .55, r: 0, stick: 1 }, bock: { f: .5, r: 0, stick: 0 }, rampe: { f: .7, r: 0, stick: 1 }, sims: { f: .16, r: 0, stick: 1 }, stein: { f: .8, r: 0, stick: 0 }, turm: { f: .8, r: 0, stick: 0 }, ast: { f: .1, r: 0, stick: 1 }, magnet: { f: .5, r: 0, stick: 1 }, gitter: { d: 1, f: .2, r: 0, stick: 0 }, fluegel: { f: .5, r: 0, stick: 1 }, heu: { d: .4, f: .9, r: .1, stick: 1 }, kugel: { d: 1.7, f: .5, r: .05, stick: 1 },
    eis: { f: .012, r: 0, stick: 0 }, scholle: { d: .6, f: .02, r: 0, stick: 0 }, schlitten: { d: 1.6, f: .1, r: 0, stick: 1 }, zapfen: { d: 1.3, f: .4, r: 0, stick: 0 }, ballon: { f: 0, r: 0, stick: 0 }, gewicht: { d: 1.9, f: .5, r: .02, stick: 0 }, tramp: { f: .4, r: .96, stick: 0 },
    boden: { f: .85, r: 0, stick: 1 }, riese: { f: .3, r: .25, stick: 0 },
  };
  const hyp = Math.hypot;
  // distance from a point to a piece of thread
  const near = (a, b, x, y) => { const dx = b.x - a.x, dy = b.y - a.y, q = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return hyp(a.x + dx * q - x, a.y + dy * q - y); };

  function make(level) {
    const world = new P.World({ gravity: V(0, GRAV), allowSleep: true }), S = { level, world, things: [], flies: [], rings: (level.rings || []).map(([x, y]) => ({ x, y, lit: 0 })), giants: [], needles: [], threads: [], left: level.needles, used: 0, t: 0, events: [], streak: 0, best: 0, pulling: false, tens: 0, rage: 0, over: null, calm: 0, last: null, order: [] };
    const say = (t, o = {}) => S.events.push({ t, ...o });
    const hero = S.hero = { x: level.hero[0], y: level.hero[1] }, hand = S.hand = { x: hero.x + .5, y: hero.y - 1.25 };
    const ground = world.createBody(); ground.createFixture(P.Edge(V(-30, 0), V(40, 0)), { friction: MAT.boden.f }); ground.setUserData({ k: 'boden' });
    const hb = world.createBody({ type: 'static', position: V(hero.x, hero.y - .75) }); hb.createFixture(P.Circle(V(0, 0), .62), { friction: .2, restitution: .3 }); hb.setUserData({ k: 'held' });

    for (const o of level.things) {
      const m = MAT[o.k], still = !m.d || o.fix || o.k === 'zapfen' || !!o.bal && o.k !== 'ballon', b = world.createBody({ type: o.k === 'fluegel' ? 'kinematic' : still ? 'static' : 'dynamic', fixedRotation: o.k === 'zapfen', position: V(o.x, o.y), angle: o.a || 0, angularDamping: o.r ? .03 : .4, linearDamping: o.k === 'sack' ? .3 : .02, awake: false });
      if (o.k === 'fluegel') { for (let i = 0; i < 2; i++) b.createFixture(P.Box(o.r, .17, V(0, 0), i * Math.PI / 2), { friction: m.f }); b.setAngularVelocity(o.om); b.setAwake(true); const q = { ...o, b, still: true }; b.setUserData(q); S.things.push(q); continue; }
      const shape = o.k === 'zapfen' ? P.Polygon([V(-o.w / 2, -o.h / 2), V(o.w / 2, -o.h / 2), V(.06, o.h / 2), V(-.06, o.h / 2)]) : o.r ? P.Circle(V(0, 0), o.r) : o.k === 'bock' ? P.Polygon([V(-o.w / 2, o.h / 2), V(o.w / 2, o.h / 2), V(.12, -o.h / 2), V(-.12, -o.h / 2)]) : o.k === 'keil' ? P.Polygon([V(-o.w / 2, o.h / 2), V(o.w / 2, o.h / 2), V(o.w / 2, -o.h / 2), V(o.w / 2 - .12, -o.h / 2)]) : P.Box(o.w / 2, o.h / 2);
      b.createFixture(shape, { density: m.d || 0, friction: o.f ?? m.f, restitution: m.r, isSensor: o.k === 'ballon' });
      const q = { ...o, b, still }; b.setUserData(q); S.things.push(q);
      if (o.k === 'wippe') world.createJoint(P.RevoluteJoint({ localAnchorA: V(o.x, o.y), localAnchorB: V(0, 0), collideConnected: true }, ground, b));
      if (o.hang) q.ropes = o.hang.map(([ax, ay, lx, ly]) => { const wp = b.getWorldPoint(V(lx, ly)); world.createJoint(P.RopeJoint({ maxLength: hyp(wp.x - ax, wp.y - ay), localAnchorA: V(ax, ay), localAnchorB: V(lx, ly), collideConnected: true }, ground, b)); return { ax, ay, lx, ly }; });
    }
    // a hovering fly swings between two points, or circles: air: [x0, y0, x1, y1] or [x, y, r], beat: seconds for one round, off: 0 to 1
    const airAt = (o, t) => { const a = (t / (o.beat || 3) + (o.off || 0)) * Math.PI * 2; if (o.air.length === 3) return [o.air[0] + Math.cos(a) * o.air[2], o.air[1] + Math.sin(a) * o.air[2]]; const q = .5 - .5 * Math.cos(a); return [o.air[0] + (o.air[2] - o.air[0]) * q, o.air[1] + (o.air[3] - o.air[1]) * q]; };
    level.flies && level.flies.forEach((o, i) => {
      const b = world.createBody({ type: o.air ? 'kinematic' : 'dynamic', position: o.air ? V(...airAt(o, 0)) : V(o.x, o.y - .33), fixedRotation: true, linearDamping: .05 });
      b.createFixture(P.Polygon([V(-.3, -.22), V(-.2, -.32), V(.2, -.32), V(.3, -.22), V(.3, .2), V(.18, .33), V(-.18, .33), V(-.3, .2)]), { density: .85, friction: o.walk ? .15 : .95, restitution: 0 });
      const q = { ...o, k: 'fliege', i, b, dir: o.dir || 1, press: 0, panic: 0, ph: i * 1.7 }; b.setUserData(q); S.flies.push(q);
    });
    (level.giants || []).forEach((o, i) => {
      const b = world.createBody({ type: 'static', position: V(o.x, 0) }), q = { ...o, k: 'riese', i, b, hit: 0, sleep: true, t: 0 };
      b.createFixture(P.Box(o.w / 2, 1.2, V(0, -1.2), 0), { friction: .5 }); b.createFixture(P.Circle(V(0, -o.head), 1.05), { friction: .2, restitution: .3 }); b.setUserData(q); S.giants.push(q);
    });

    if (level.unicorn) { const b = world.createBody({ type: 'kinematic', position: V(level.unicorn.x, -1) }); b.createFixture(P.Box(1.05, .8), { isSensor: true }); S.horn = { k: 'einhorn', b, x: level.unicorn.x, home: level.unicorn.x, st: 'ruhe', t: level.unicorn.first || 5, hits: 0, ran: 0, load: null }; b.setUserData(S.horn); }

    // bosses that move by themselves: boar and giant walk, the queen hovers, the dragon crosses the sky, the basket drifts
    if (level.boss) {
      const o = level.boss, tall = o.k === 'wanderer', x = o.walk ? o.walk[1] : o.air ? airAt(o, 0)[0] : o.k === 'drache' ? 14 : 6, y = o.walk ? 0 : o.air ? airAt(o, 0)[1] : o.k === 'drache' ? o.ys[0] : o.y, b = world.createBody({ type: 'kinematic', position: V(x, y) });
      if (o.k === 'eber') b.createFixture(P.Box(.95, .62, V(0, -.68), 0), { friction: .3, restitution: .35 }); else if (tall) { b.createFixture(P.Box(1.05, 1.2, V(0, -1.2), 0), { friction: .3, restitution: .2 }); b.createFixture(P.Circle(V(0, -3.45), 1.05), { friction: .2, restitution: .35 }); } else if (o.k === 'koenigin') b.createFixture(P.Circle(V(0, 0), .95), { friction: .2, restitution: .4 }); else if (o.k === 'korb') b.createFixture(P.Box(1.3, .5, V(0, .1), 0), { friction: .3 }); else b.createFixture(P.Box(1.3, .5), { isSensor: true });
      S.boss = { ...o, b, x, y, st: 'los', dir: -1, t: 0, hits: 0, need: o.hits, sp: o.v || 2, n: 0, busy: 0 }; if (o.k === 'korb') S.boss.bal = [[-1.05, -2.3], [0, -2.5], [1.05, -2.3], [-.55, -3.25], [.55, -3.25], [-1.6, -3.1], [1.6, -3.1]].map(([bx, by], i) => ({ bx, by, i })); b.setUserData(S.boss);
    }

    // ---- hits
    const dead = new Set(), bumps = [], loose = [], blows = [], reel = level.reel || REEL;
    world.on('post-solve', (c, imp) => {
      let n = 0; for (const v of imp.normalImpulses) n += v || 0; const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody();
      for (const [me, it] of [[A, B], [B, A]]) {
        const f = me.getUserData(), o = it.getUserData(); if (!f) continue;
        if (f.k === 'fliege' && !f.ko) { if (o && o.k === 'fliege') continue; const limit = it.isDynamic() ? .62 : 1.5; if (n > limit) dead.add(f); else if (it.isDynamic() && n > .11) f.press += DT * 2; }
        if (f.k === 'riese' && it.isDynamic() && n > 3 && it.getPosition().y < -f.head - .1) bumps.push([f, it]);
        if (n > 1.6 && it.isDynamic() && !me.isDynamic() || n > 2.4 && me.isDynamic() && it.isDynamic()) { const p = c.getWorldManifold(null); say('thud', { n, k: (o && o.k) || '', x: p && p.points[0] ? p.points[0].x : it.getPosition().x, y: p && p.points[0] ? p.points[0].y : it.getPosition().y }); }
        if (f.k === 'zapfen' && !f.fell && it.isDynamic() && n > .35) loose.push(f); if (f.k === 'zapfen' && f.fell && (!o || o.k !== 'fliege') && n > .5) f.crack = true;
        if (S.boss && f === S.boss && it.isDynamic() && n > 2 && (f.k === 'koenigin' || f.k === 'wanderer' || it.getPosition().y < -1.25)) blows.push(it);
        if (f.k === 'held' && it.isDynamic() && n > .5) say('bonk');
      }
    });
    function ko(f, by) {
      if (f.ko) return; const p = f.b.getPosition(), v = f.b.getLinearVelocity(); f.ko = true; f.x = p.x; f.y = p.y; S.streak++; S.best = Math.max(S.best, S.streak); say('ko', { x: p.x, y: p.y, vx: v.x, vy: v.y, i: f.i, hat: f.hat, n: S.streak, by }); world.destroyBody(f.b); if (S.flies.every(q => q.ko)) S.over = 'win';
    }
    function bump(g) {
      if (S.over || g.hit > 0) return; g.hit = .9; S.rage++; S.streak++; S.best = Math.max(S.best, S.streak); S.order.push(g.i); say('riese', { i: g.i, rage: S.rage, x: g.x, y: -g.head });
      if (S.rage >= level.rage) { S.brawl = 3; say('brawl'); } else { S.row = 3.1; S.rowBy = g.i; } for (const q of S.giants) { q.sleep = false; }
    }

    // an icicle comes off, a balloon bursts, and what it carried falls
    function drop(o) { if (o.fell || o.gone) return; o.fell = true; o.still = false; o.b.setDynamic(); o.b.setAwake(true); say('klirr', { x: o.b.getPosition().x, y: o.b.getPosition().y }); }
    function remove(o) { o.gone = true; world.destroyBody(o.b); S.things.splice(S.things.indexOf(o), 1); }
    function pop(o) { if (o.gone) return; say('pop', { x: o.x, y: o.y, c: o.c }); remove(o); if (S.things.some(q => q.k === 'ballon' && q.bal === o.bal)) return; for (const q of S.things) if (q.bal === o.bal && q.k !== 'ballon' && !q.free) { q.free = true; q.still = false; q.b.setDynamic(); q.b.setAwake(true); } }
    function popFly(f) { if (!f.bal || f.ko) return; f.bal = 0; f.air = null; f.b.setDynamic(); f.b.setLinearVelocity(V(0, 0)); f.b.setAwake(true); say('pop', { x: f.x, y: f.y - 1, c: f.i }); }
    function popBoss(q) { if (q.gone) return; q.gone = true; const u = S.boss; u.hits++; S.streak++; S.best = Math.max(S.best, S.streak); say('pop', { x: u.x + q.bx, y: u.y + q.by, c: q.i, n: S.streak }); if (u.hits >= u.need) { u.st = 'stuerzt'; u.t = 0; } }

    // ---- needle and thread
    // magnets and wind bend the flight of a needle
    const pullers = S.things.filter(o => o.k === 'magnet'), winds = level.wind || [];
    function bend(x, y) { let ax = 0, ay = NG; for (const o of pullers) { const dx = o.x - x, dy = o.y - y, d = hyp(dx, dy) || 1; if (d < o.R) { const q = o.s * (1 - d / o.R * .6); ax += dx / d * q; ay += dy / d * q; } } for (const w of winds) if (x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1) { ax += w.ax || 0; ay += w.ay || 0; } return [ax, ay]; }
    const at = e => e.b ? e.b.getWorldPoint(e.l) : e, active = () => S.threads.find(t => t.live);
    function pathOf(t) { return [at(t.a), ...t.way, t.b ? at(t.b) : hand]; }
    const len = q => { let s = 0; for (let i = 1; i < q.length; i++) s += hyp(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y); return s; };
    S.pathOf = pathOf; S.active = active; S.len = len;
    S.canShoot = () => !S.over && S.left > 0 && !S.needles.some(n => n.fly);
    S.shoot = (vx, vy) => {
      if (!S.canShoot()) return false; const t = active(); if (t && t.b) t.live = false; else if (t && (t.pulled || level.solo)) S.snip(); S.left--; S.used++; S.streak = 0; S.pulling = false;
      const n = { x: hand.x, y: hand.y, vx, vy, a: Math.atan2(vy, vx), fly: true, way: [], trail: [[hand.x, hand.y]], age: 0 }; S.needles.push(n); S.last = n; say('shoot'); return true;
    };
    S.pull = on => { const t = active(); if (on && !t) return false; if (on && !S.pulling) { S.jerk = .14; say('pull', { two: !!t.b }); t.pulled = true; } S.pulling = !!(on && t); return true; };
    S.snip = () => { const t = active(); if (!t) return false; S.pulling = false; const p = pathOf(t); S.threads.splice(S.threads.indexOf(t), 1); say('snip', { path: p.map(q => ({ x: q.x, y: q.y })) }); if (t.a.b) t.a.b.setAwake(true); if (t.b && t.b.b) t.b.b.setAwake(true); return true; };
    // takes back the last needle of the thread: the second one, or the thread itself
    S.undo = () => { const t = active(); if (!t) return; S.pulling = false; if (t.b) { t.b = null; t.way.length = t.first; t.len = len(pathOf(t)) + .02; return; } say('loose', { path: pathOf(t).map(q => ({ x: q.x, y: q.y })) }); S.threads.splice(S.threads.indexOf(t), 1); };
    function land(n, body, x, y) {
      n.fly = false; const u = body.getUserData(), l = body.getLocalPoint(V(x, y)); n.b = body; n.l = l; n.la = n.a - body.getAngle(); n.stuck = true; const end = { b: body, l, n }, t = active();
      if (t && !t.b) { t.b = end; t.first = t.way.length; t.way.push(...n.way); t.len = len(pathOf(t)) + .02; }
      else S.threads.push({ a: end, way: n.way.slice().reverse(), b: null, live: true, len: 0 });
      const c = active(); c.len = len(pathOf(c)) + .02; say('stick', { x, y, k: u ? u.k : 'boden', two: !!c.b });
      if (body.isDynamic()) body.applyLinearImpulse(V(n.vx * .02, n.vy * .02), V(x, y), true);
    }
    function lose(n, x, y, nx, ny) { const k = 2 * (n.vx * nx + n.vy * ny); n.fly = false; n.lost = true; n.x = x; n.y = y; n.vx = (n.vx - k * nx) * .3; n.vy = (n.vy - k * ny) * .3 - 1.5; n.spin = 9; say('klonk', { x, y }); }
    function fly(n) {
      const x0 = n.x, y0 = n.y, [ax, ay] = bend(x0, y0); n.vx += ax * DT; n.vy += ay * DT; const x1 = x0 + n.vx * DT, y1 = y0 + n.vy * DT; n.a = Math.atan2(n.vy, n.vx); n.age += DT;
      let best = null; world.rayCast(V(x0, y0), V(x1, y1), (f, p, no, fr) => { const u = f.getBody().getUserData(); if (u && u.k === 'held') return -1; if (u && (u.k === 'fliege' && (u.ko || !u.hat && u.stung) || u.k === 'zapfen' && u.fell || u.k === 'drache' || n.skip === f.getBody())) return -1; best = { b: f.getBody(), u, x: p.x, y: p.y, nx: no.x, ny: no.y }; return fr; });
      for (const r of S.rings) if (!n.way.includes(r)) { const dx = x1 - x0, dy = y1 - y0, q = Math.max(0, Math.min(1, ((r.x - x0) * dx + (r.y - y0) * dy) / (dx * dx + dy * dy || 1))); if (hyp(x0 + dx * q - r.x, y0 + dy * q - r.y) < (level.eye || .62)) { n.way.push(r); r.lit = 1; say('ring', { x: r.x, y: r.y }); } }
      for (const f of S.flies) if (f.bal && !f.ko && near({ x: x0, y: y0 }, { x: x1, y: y1 }, f.x, f.y - 1) < .46) popFly(f);
      if (S.boss && S.boss.bal) for (const q of S.boss.bal) if (!q.gone && near({ x: x0, y: y0 }, { x: x1, y: y1 }, S.boss.x + q.bx, S.boss.y + q.by) < .55) popBoss(q);
      if (best) {
        const u = best.u, m = u && MAT[u.k];
        if (u && u.k === 'zapfen') { drop(u); n.skip = best.b; n.vx *= .99; n.vy *= .99; n.x = x1; n.y = y1; return; }
        if (u && u.k === 'ballon') { pop(u); n.x = x1; n.y = y1; return; }
        if (u && u.k === 'tramp' && (n.jumps = (n.jumps || 0) + 1) < 6) { const k = 1.96 * (n.vx * best.nx + n.vy * best.ny); n.vx -= k * best.nx; n.vy -= k * best.ny; n.x = best.x + best.nx * .02; n.y = best.y + best.ny * .02; u.t = .3; n.trail.push([n.x, n.y]); say('boing', { x: n.x, y: n.y }); return; }
        if (S.boss && u === S.boss) { lose(n, best.x, best.y, best.nx, best.ny); say('hat', { x: best.x, y: best.y }); return; }
        if (u && u.k === 'fliege') { if (u.hat) { lose(n, best.x, best.y, best.nx, best.ny); say('hat', { x: best.x, y: best.y }); return; }  u.stung = true; dead.add(u); n.vx *= .82; n.vy *= .82; }
        else if (u && u.k === 'einhorn') { lose(n, best.x, best.y, best.nx, best.ny); say('hat', { x: best.x, y: best.y }); return; }
        else if (!u || m.stick && !u.iron) { n.x = best.x; n.y = best.y; land(n, best.b, best.x, best.y); return; }
        else { lose(n, best.x, best.y, best.nx, best.ny); return; }
      }
      n.x = x1; n.y = y1; if ((n.trail.length < 90) && n.age * 1000 % 28 < DT * 1000) n.trail.push([x1, y1]);
      if (x1 > 22 || x1 < -14 || y1 > 1) { n.fly = false; n.gone = true; say('miss'); }
    }
    // the thread only ever pulls. It is solved once per step, before the bodies.
    function solve(t) {
      const p = pathOf(t), L = len(p); let target = t.len, max = 400;
      if (t.live && S.pulling) { const min = t.b ? .7 : level.min || 1.5; if (L > min) { t.len = Math.max(min, Math.max(t.len - reel * DT, L - .5)); target = t.len; } max = TENSION * (S.jerk > 0 ? 1.9 : 1); }
      if (t.live && S.pulling && L > target - .01) t.tight = true;
      if (L <= target) { t.pull = 0; return; }
      const ends = [[t.a, p[1]]]; if (t.b) ends.push([t.b, p[p.length - 2]]); let K = 0, rate = 0; const E = [];
      for (const [e, q] of ends) { const b = e.b, w = at(e), d = hyp(w.x - q.x, w.y - q.y) || 1, ux = (w.x - q.x) / d, uy = (w.y - q.y) / d; if (!b.isDynamic()) { if (b.isKinematic()) { const v = b.getLinearVelocityFromWorldPoint(w); rate += v.x * ux + v.y * uy; } continue; } const c = b.getWorldCenter(), rx = w.x - c.x, ry = w.y - c.y, cr = rx * uy - ry * ux, im = 1 / b.getMass(), ii = b.getInertia() > 0 ? 1 / b.getInertia() : 0, v = b.getLinearVelocity(), o = b.getAngularVelocity(); K += im + ii * cr * cr; rate += (v.x - o * ry) * ux + (v.y + o * rx) * uy; E.push([b, w, ux, uy]); }
      if (!K) { t.pull = 0; return; }
      const imp = Math.max(0, Math.min(max * DT, (rate + Math.min(t.live && S.pulling ? (S.jerk > 0 ? 1.2 : 1) * reel : 9, .16 / DT * (L - target))) / K)); t.pull = imp / DT; for (const [b, w, ux, uy] of E) b.applyLinearImpulse(V(-ux * imp, -uy * imp), V(w.x, w.y), true);
    }

    // a thread that has been pulled tight catches hovering flies, cuts icicles and bursts balloons
    function catchAir() {
      for (const t of S.threads.slice()) { if (!t.tight) continue; const p = pathOf(t); if (len(p) < t.len - .12) continue; const on = (x, y, r) => { for (let i = 1; i < p.length; i++) if (near(p[i - 1], p[i], x, y) < r) return true; return false; };
        for (const f of S.flies) { if (!f.air || f.ko) continue; if (on(f.x, f.y, .36)) { f.caught = true; dead.add(f); } else if (f.bal && on(f.x, f.y - 1, .42)) popFly(f); }
        for (const o of S.things.slice()) { if (o.k === 'zapfen' && !o.fell && on(o.x, o.y, .34)) drop(o); if (o.k === 'ballon' && on(o.x, o.y, o.r)) pop(o); }
        const u = S.boss; if (!u) continue; if (u.bal) for (const q of u.bal) if (!q.gone && on(u.x + q.bx, u.y + q.by, .5)) popBoss(q);
        if ((u.k === 'drache' && u.st === 'los' || u.k === 'koenigin' && u.st === 'los' && !(u.free > 0)) && (on(u.x, u.y, .62) || on(u.x - .9 * (u.dir || 1) * -1, u.y, .4))) { S.threads.splice(S.threads.indexOf(t), 1); if (t.live) S.pulling = false; for (const e of [t.a, t.b]) if (e && e.n) e.n.free = true; if (u.k === 'drache') blow(u); else { u.st = 'fest'; u.t = 3; say('verheddert', { x: u.x, y: u.y }); } }
      }
    }
    function blow(u) {
      if (S.over || u.st === 'taumelt' || u.st === 'stuerzt') return; u.hits++; S.streak++; S.best = Math.max(S.best, S.streak); u.st = 'taumelt'; u.t = u.k === 'drache' ? 1.1 : 1.9; say('blow', { x: u.x, y: u.k === 'wanderer' ? -4 : u.k === 'eber' ? -1.4 : u.y, n: u.hits }); if (u.hits >= u.need) { u.st = 'stuerzt'; u.t = 0; }
    }
    function lead(u) {
      u.t += u.st === 'taumelt' || u.st === 'fest' ? -DT : DT; u.free = Math.max(0, (u.free || 0) - DT); let x = u.x, y = u.y, run = 0;
      if (u.st === 'stuerzt') { if (u.k !== 'eber' && u.k !== 'wanderer') { u.vy = (u.vy || -2) + 12 * DT; y = Math.min(u.k === 'korb' ? -.6 : -.7, y + u.vy * DT); } if (u.t > (u.k === 'korb' || u.k === 'drache' || u.k === 'koenigin' ? 1.3 : .3) && !S.over) { S.over = 'win'; say('besiegt', { x, y }); } }
      else if (u.st === 'taumelt' || u.st === 'fest') { if (u.t <= 0) { u.st = 'los'; u.free = 1.5; u.sp *= 1.12; if (u.k === 'drache') u.n++; } }
      else if (u.walk) { if (u.rest > 0) u.rest -= DT; else { run = u.dir * u.sp; x += run * DT; if (x < u.walk[0] && u.dir < 0 || x > u.walk[1] && u.dir > 0) { u.dir *= -1; u.rest = u.pause || .6; say('schnaub', { x }); } } }
      else if (u.k === 'koenigin') { u.pt = (u.pt || 0) + DT * u.sp / 2; const q = airAt(u, u.pt); x += (q[0] - x) * .06; y += (q[1] - y) * .06; }
      else if (u.k === 'korb') { u.pt = (u.pt || 0) + DT; x = 6.1 + Math.sin(u.pt * .7) * 1.5; y += (u.y0 = u.b0 === undefined ? (u.b0 = u.y) : u.b0, u.b0 + u.hits * .22 + Math.sin(u.pt * 1.3) * .25 - y) * .03; }
      else if (u.k === 'drache') { x += u.dir * u.sp * DT; const yy = u.ys[Math.min(u.hits, u.ys.length - 1)] + Math.sin(u.t * 2.2) * .45; y += (yy - y) * .03; if (x < -4.5 && u.dir < 0 || x > 14.5 && u.dir > 0) { u.dir *= -1; say('schnaub', { x }); } }
      u.run = run; if (u.b.isKinematic()) { const p = u.b.getPosition(); u.b.setLinearVelocity(V((x - p.x) / DT, (y - p.y) / DT)); } u.x = x; u.y = y;
    }
    // the unicorn: waits, scrapes its hoof, charges. Wood in its way gets stuck on the horn; otherwise it runs the tailor over
    function gallop(u) {
      u.t -= DT; let v = 0; const wood = o => o.k === 'kiste' && !o.gone, tip = u.x - 2.1;
      if (u.st === 'ruhe') { if (u.t <= 0) { u.st = 'scharrt'; u.t = 1.5; say('scharrt', { x: u.x }); } }
      else if (u.st === 'scharrt') { if (u.t <= 0) { u.st = 'rennt'; u.t = 9; say('rennt', { x: u.x }); } }
      else if (u.st === 'rennt') {
        v = -8.5; const hit = S.things.find(o => { if (!wood(o)) return false; const p = o.b.getPosition(); return p.y > -2.3 && p.x < u.x - .4 && p.x + o.w * .55 > tip; });
        if (hit) { const p = hit.b.getPosition(); u.hits++; u.load = { w: hit.w, h: hit.h, n: hit.n }; hit.gone = true; S.threads = S.threads.filter(t => t.a.b !== hit.b && !(t.b && t.b.b === hit.b)); for (const n of S.needles) if (n.b === hit.b) { n.gone = true; n.stuck = false; } if (!active()) S.pulling = false; world.destroyBody(hit.b); S.things.splice(S.things.indexOf(hit), 1); S.streak++; S.best = Math.max(S.best, S.streak); u.st = 'steckt'; u.t = 2.2; say('horn', { x: p.x, y: p.y, n: u.hits }); if (u.hits >= level.unicorn.hits) { u.st = 'zahm'; S.over = 'win'; say('zahm', { x: u.x }); } }
        else if (tip < hero.x + .5) { u.st = 'weiter'; u.ran++; S.left = Math.max(0, S.left - 1); S.hop = .9; say('umgerannt'); }
      }
      else if (u.st === 'weiter') { v = -8.5; if (u.x < -3.5) { u.x = 14; u.st = 'kommt'; } }
      else if (u.st === 'steckt') { if (u.t <= 0) { u.st = 'zurueck'; u.load = null; say('plopp', { x: u.x - 2.1, y: -1.1 }); } }
      else if (u.st === 'zurueck') { v = 4; if (u.x >= u.home) { u.x = u.home; u.st = 'ruhe'; u.t = level.unicorn.wait || 4; v = 0; } }
      else if (u.st === 'kommt') { v = -5; if (u.x <= u.home) { u.x = u.home; u.st = 'ruhe'; u.t = level.unicorn.wait || 4; v = 0; } }
      u.x += v * DT; u.v = v; u.b.setTransform(V(u.x, -1), 0);
    }

    S.step = () => {
      if (level.hang) { const t = active(); for (const o of S.things) if (!o.still && o.k === 'sack') o.b.setLinearDamping(t && t.a.b === o.b ? level.hang : 0); }      // a lesson: the sack on the thread hangs still instead of swinging about
      S.t += DT; S.hop = Math.max(0, (S.hop || 0) - DT); S.jerk = Math.max(0, (S.jerk || 0) - DT);
      for (const n of S.needles) { if (n.fly) fly(n); else if (n.lost) { n.vy += GRAV * DT; n.x += n.vx * DT; n.y += n.vy * DT; n.a += n.spin * DT; if (n.y > -.05) { n.y = -.05; n.vx = n.vy = n.spin = 0; } } }
      for (const t of S.threads) solve(t);
      for (const f of S.flies) if (!f.ko && f.walk) { const p = f.b.getPosition(), v = f.b.getLinearVelocity(); if (p.x > f.walk[1]) f.dir = -1; if (p.x < f.walk[0]) f.dir = 1; if (Math.abs(v.y) < 1.2) f.b.setLinearVelocity(V(f.dir * (f.v || 1.1), v.y)); f.b.setAwake(true); }
      for (const f of S.flies) if (!f.ko && f.air) { const p = f.b.getPosition(), q = airAt(f, S.t); f.b.setLinearVelocity(V((q[0] - p.x) / DT, (q[1] - p.y) / DT)); }
      if (S.horn && !(S.over === 'win')) gallop(S.horn);
      if (S.boss) lead(S.boss);
      if (winds.length) for (const o of S.things) if (o.k === 'heu') { const p = o.b.getPosition(), [ax, ay] = bend(p.x, p.y); if (ax || ay !== NG) o.b.applyForceToCenter(V(ax * o.b.getMass(), (ay - NG) * o.b.getMass()), true); }
      world.step(DT, 10, 6);
      for (const f of S.flies) if (!f.ko) { if (f.press > .3) dead.add(f); f.press = Math.max(0, f.press - DT); const p = f.b.getPosition(); if (p.x < -3 || p.x > 14 || p.y > 2) dead.add(f); f.x = p.x; f.y = p.y; }
      for (const o of S.things) if (o.k === 'keil' && !o.loose && hyp(o.b.getPosition().x - o.x, o.b.getPosition().y - o.y) > .5) { o.loose = true; o.b.getFixtureList().setFriction(.04); for (const q of S.things) if (q === o || q.k === 'spule') q.b.getFixtureList().setFilterData({ groupIndex: -5, categoryBits: 1, maskBits: 65535 }); }
      catchAir();
      for (const f of dead) ko(f, f.caught ? 'faden' : ''); dead.clear();
      for (const [g] of bumps) bump(g); bumps.length = 0; for (const o of loose) drop(o); loose.length = 0; if (blows.length && S.boss.st !== 'taumelt' && !(S.boss.free > 0 && S.boss.hits)) blow(S.boss); blows.length = 0;
      for (const o of S.things.slice()) { if (o.crack) { const p = o.b.getPosition(); say('splitter', { x: p.x, y: p.y }); remove(o); } if (o.k === 'tramp') o.t = Math.max(0, (o.t || 0) - DT); }
      for (const g of S.giants) g.hit = Math.max(0, g.hit - DT);
      for (const r of S.rings) r.lit = Math.max(0, r.lit - DT * .8);
      if (S.row > 0) { S.row -= DT; if (S.row <= 0) { for (const g of S.giants) g.sleep = true; say('snore'); } }
      if (S.brawl > 0) { S.brawl -= DT; if (S.brawl <= 0) { S.over = 'win'; say('knockout'); } }
      const wait = S.threads.some(t => t.tight) && S.flies.some(f => f.air && !f.ko) || S.boss && (S.boss.st !== 'los' || S.boss.k === 'drache' && S.threads.some(t => t.tight) || S.boss.bal && S.threads.some(t => t.tight)) || S.horn && S.things.some(o => o.k === 'kiste' && o.b.getPosition().y > -2.3), busy = S.needles.some(n => n.fly) || S.pulling || wait && S.idle < (S.boss ? 13 : 7) || S.row > 0 || S.brawl > 0 || S.things.some(o => !o.still && o.b.isAwake() && hyp(o.b.getLinearVelocity().x, o.b.getLinearVelocity().y) > .25);
      S.calm = busy ? 0 : S.calm + DT; const act = active(), use = act && (!S.horn || [act.a, act.b].some(e => e && (e.b.getUserData() || {}).k === 'kiste')); S.idle = S.left === 0 && !use && !S.needles.some(n => n.fly) && !(S.row > 0) ? (S.idle || 0) + DT : 0; if (!S.over && (S.idle > 1 && S.calm > 1.2 || S.idle > 14)) S.over = 'lose';
    };
    // where a needle would fly, up to the first thing it meets; three small steps for each dot
    S.trace = (vx, vy, n = 26) => {
      const o = [], h = DT * 2; let x = hand.x, y = hand.y, jumps = 0;
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) {
        const [ax, ay] = bend(x, y); vx += ax * h; vy += ay * h; const nx = x + vx * h, ny = y + vy * h; let hit = null;
        world.rayCast(V(x, y), V(nx, ny), (f, p, no, fr) => { const u = f.getBody().getUserData(); if (u && (u.k === 'held' || u.k === 'zapfen' || u.k === 'ballon' || u.k === 'drache')) return -1; hit = { x: p.x, y: p.y, u, nx: no.x, ny: no.y }; return fr; });
        if (hit && hit.u && hit.u.k === 'tramp' && ++jumps < 6) { const q = 1.96 * (vx * hit.nx + vy * hit.ny); vx -= q * hit.nx; vy -= q * hit.ny; x = hit.x + hit.nx * .02; y = hit.y + hit.ny * .02; continue; }
        if (hit) { o.push({ x: hit.x, y: hit.y, hit: true, stick: !hit.u || !hit.u.iron && !!(MAT[hit.u.k] && MAT[hit.u.k].stick) }); return o; } x = nx; y = ny; } o.push({ x, y }); }
      return o;
    };
    return S;
  }
  return { make, DT, VMAX, NG, MAT };
})();
if (typeof module !== 'undefined') module.exports = Sim;
