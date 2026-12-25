'use strict';
/* Wopplezirkus: the rules of the wobbling tower. No drawing in here, so it can be tested on its own.
   x runs to the right, heights run upwards from the top of the podium. */
if (typeof require !== 'undefined' && typeof KINDS === 'undefined') Object.assign(globalThis, require('./levels.js'));
// FIRST: this share of both goals together is the first star
const FIRST = .8, FINALE = 8, PACK = .93, SWING = 112, BASES = { drum: 92, barrel: 58, ball: 76 };

// what an artist is like after n lessons: hum = own wobble, k = pull to the middle, lim = how far he may lean,
// top = the same for whoever stands on him, kick = seconds between two fidgets, fear = extra wobble per place upwards, show = effect on the crowd
function traits(kind, n = 0) {
  n = Math.min(5, n); const K = KINDS[kind], ease = v => v + (1 - v) * .11 * n;
  return { hum: (K.tall > 1 ? 1.7 : 1) * (1 - .07 * n), k: (K.grip ? 2 : ease(K.soft || 1)) * (1 + .04 * n), lim: (K.grip ? 1.3 : ease(K.slip || 1)) * (1 + .012 * n), top: ease(K.round || 1), kick: K.kick ? K.kick * (1 + .16 * n) : 0, power: 17 * (1 - .1 * n), fear: (K.fear || 0) * (1 - .12 * n), show: 1 + .06 * n, star: K.star || 0 };
}
class Show {
  constructor(town, up = {}, rnd = Math.random) {
    this.mode = town.mode || ''; this.town = this.mode ? { ...town } : town; this.up = { tent: 0, calm: 0, glit: 0, nana: 0, ...up }; this.art = up.art || {}; this.rnd = rnd; this.base = town.base || 'drum';
    this.stack = []; this.S = 0; this.L = 0; this.t = 0; this.left = town.time; this.running = false; this.over = false;
    this.phase = 0; this.wait = 0; this.drop = null; this.lastFall = 0; this.best = 0; this.falls = 0; this.ev = []; this.picked = 0;
    this.misses = 0; this.landed = 0; this.perfects = 0; this.pies = 0; this.birds = 0; this.sizes = []; this.finaleFall = 0; this.bertaFell = 0;
    this.gust = 0; this.gustT = 5; this.pie = null; this.pieT = town.pie || 0; this.bird = null; this.birdT = town.bird || 0; this.bag = [];
    for (const [i, c] of [...(town.start || '')].entries()) this.stack.push(this.fresh({ w: 'wopp' }[c], [5, 8, 7][i % 3], 0));
    if (this.mode) { this.stage = 1; this.wish = 'S'; this.got = 0; this.points = 0; this.hearts = 3; this.goal = this.need(); }
    this.hang = this.pick(); this.next = this.pick(); this.k = 1.5 + this.up.calm * .15; this.trapY = Math.max(300, this.feet().top + 150);
  }
  fresh(kind, d, v) { return { kind, d, v, j: 0, z: 0, zd: 0, c: 0, T: traits(kind, this.art[kind] | 0) }; }
  pick() { const n = this.picked++; if (this.town.gala && this.mode !== 'free' && (n === 2 || n > 2 && n % 11 === 2)) return 'berta'; if (!this.bag.length) { this.bag = [...this.town.kinds]; for (let i = this.bag.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop(); }
  get finale() { return !this.mode && this.running && this.left <= FINALE; }
  get podium() { return (this.town.sea ? Math.sin(this.t * .8) * 15 : 0) + (this.base === 'ball' ? Math.sin(this.t * 1.100) * 19 : 0); }
  get heave() { return (this.town.sea ? Math.sin(this.t * .8) * 4.800 : 0) + (this.base === 'ball' ? Math.sin(this.t * 1.100) * 7 : 0); }
  get trapX() { return Math.sin(this.phase) * SWING; }
  get storeys() { return this.stack.reduce((n, w) => n + KINDS[w.kind].tall, 0); }
  width(i) { return i < 0 ? BASES[this.base] : KINDS[this.stack[i].kind].w; }
  limit(i) { const w = this.stack[i], u = this.stack[i - 1]; return (KINDS[w.kind].w + this.width(i - 1)) * .215 * w.T.lim * (u ? u.T.top : 1); }
  get fame() { return this.stack.reduce((n, w) => n + KINDS[w.kind].tall * (w.T.show - 1) + w.T.star * w.T.show, 0); }
  // the one on the trapeze and the one behind him change places
  swap() { if (this.over || this.hang === this.next) return false; [this.hang, this.next] = [this.next, this.hang]; this.ev.push({ e: 'swap' }); return true; }
  // foot of every Wopple: x and height
  feet() { let x = this.podium, y = 0; const o = []; for (const w of this.stack) { x += w.d; o.push({ x, y, w }); y += KINDS[w.kind].h * PACK; } o.top = y; o.x = x; return o; }
  hop() { if (this.over || this.drop || this.wait > 0) return false; this.running = true; this.drop = { kind: this.hang, x: this.trapX, y: this.trapY - KINDS[this.hang].h, vx: Math.cos(this.phase) * SWING * this.town.swing * .16, vy: 0 }; this.hang = this.next; this.next = this.pick(); this.wait = .75; this.ev.push({ e: 'hop' }); return true; }
  // dir +1 pushes to the right. Everybody above rides along but lags behind a little.
  poke(i, dir) {
    const w = this.stack[i]; if (!w || this.over) return false; this.running = true; w.v += dir * 20 / Math.sqrt(KINDS[w.kind].m); w.j = dir; if (w.zd) this.ev.push({ e: 'wake', i }); w.z = w.zd = 0; w.c = -.9; const a = this.stack[i + 1]; if (a) a.v -= dir * 6;
    if (this.bird && this.bird.w === w && this.bird.t > .400) { this.birds++; this.shoo(); } this.ev.push({ e: 'poke', i, dir }); return true;
  }
  shoo() { this.ev.push({ e: 'shoo', dir: this.bird.dir, w: this.bird.w }); this.bird = null; this.birdT = this.town.bird; }
  catchPie() { if (!this.pie || this.over) return false; const p = this.piePos(); this.pies++; if (this.town.strict) this.wow(2.500); else this.joke(2.500); this.ev.push({ e: 'catch', x: p.x, y: p.y }); this.pie = null; this.pieT = this.town.pie; return true; }
  piePos() { const p = this.pie, f = this.feet().find(q => q.w === p.w), tx = f ? f.x : p.lx, ty = f ? f.y + KINDS[p.w.kind].h * .5 : p.ly; p.lx = tx; p.ly = ty; const u = Math.min(1, p.t / 1.600); return { x: tx - p.dir * 300 * (1 - u), y: ty + 74 * 4 * u * (1 - u) * .6 + 30 * (1 - u), u }; }
  wow(v) { v *= 1 + this.up.glit * .13; this.S += v; if (this.wish === 'S') this.got += v; }
  joke(v) { this.L += v; if (this.wish === 'L') this.got += v; }
  /* endless: the crowd wishes for wonder or laughter in turn; every wish that comes true buys time and makes the next one harder */
  need() { const n = this.stage; return Math.round((this.wish === 'S' ? 26 + n * 9 + n * n * .5 : 34 + n * 12 + n * n * .7) / 5) * 5; }
  nextStage() {
    this.stage++; this.left = Math.min(75, this.left + Math.max(11, 25 - this.stage * .8)); const same = this.stage > 5 && !this.twice && this.rnd() < .35; this.twice = same; if (!same) this.wish = this.wish === 'S' ? 'L' : 'S'; this.got = 0; this.goal = this.need(); const T = this.town, n = this.stage; T.swing = Math.min(2.200, 1.55 + n * .03);
    let news = ''; if (n > 2 && n % 2) { const all = ['wind', 'bird', 'pie', 'dark'], many = n > 12 ? 3 : n > 6 ? 2 : 1, now = []; while (now.length < many) { const q = all.splice(this.rnd() * all.length | 0, 1)[0]; now.push(q); } for (const q of ['wind', 'bird', 'pie', 'dark']) { const on = now.includes(q); if (on && !T[q]) news = q; T[q] = on ? { wind: Math.min(1.600, .9 + n * .03), bird: Math.max(4, 8 - n * .2), pie: Math.max(3.500, 8 - n * .25), dark: 1 }[q] : 0; } if (T.pie) this.pieT = T.pie; else this.pie = null; if (T.bird) this.birdT = T.bird; else if (this.bird) { this.ev.push({ e: 'shoo', dir: this.bird.dir, w: null }); this.bird = null; } if (!T.wind) this.gust = 0; }
    this.ev.push({ e: 'stage', n, wish: this.wish, news });
  }
  // record stage: everybody counts his floor times his own value
  value() { let st = 0, v = 0; for (const w of this.stack) { st += KINDS[w.kind].tall; v += st * worth(w.kind, this.art[w.kind]); } return Math.round(v); }
  crash(from, dir) {
    const f = this.feet(), gone = this.stack.slice(from), n = gone.length, high = this.storeys; let sum = 0, st = this.stack.slice(0, from).reduce((a, w) => a + KINDS[w.kind].tall, 0);
    for (const w of gone) { st += KINDS[w.kind].tall; sum += st * KINDS[w.kind].laugh * w.T.show; if (w.kind === 'berta') this.bertaFell++; }
    const stale = n === this.lastFall; let pts = sum * .9 * (1 + this.up.nana * .13) * (stale ? .5 : 1) * (this.finale ? 2 : 1); this.lastFall = n; this.falls++; this.sizes.push(n); if (this.finale) this.finaleFall = Math.max(this.finaleFall, n);
    if (this.town.strict) { this.S *= .72; pts = 0; } this.joke(pts);
    const bodies = gone.map((w, k) => ({ kind: w.kind, x: f[from + k].x, y: f[from + k].y, vx: dir * (50 + 26 * k + this.rnd() * 40), vy: 30 + this.rnd() * 90 }));
    this.stack.length = from; for (const w of this.stack) w.v += (this.rnd() - .5) * 14; if (this.mode === 'free') this.hearts--; this.ev.push({ e: 'crash', n, high, pts, stale, dir, bodies }); if (this.mode === 'free' && !this.hearts) this.end();
  }
  land() {
    const q = this.drop, f = this.feet(), n = this.stack.length, lim = (KINDS[q.kind].w + this.width(n - 1)) * .215 * (n ? this.stack[n - 1].T.top : 1), off = q.x - f.x; this.drop = null;
    if (Math.abs(off) > lim * 1.15) {
      const dir = Math.sign(off), touch = Math.abs(off) < lim * 2.4; this.misses++; if (touch && n) this.stack[n - 1].v -= dir * 13; const pts = this.town.strict ? 0 : 1.5 * KINDS[q.kind].laugh; this.joke(pts); if (this.town.strict) this.S *= .92;
      this.ev.push({ e: 'miss', pts, touch, dir, bodies: [{ kind: q.kind, x: q.x, y: Math.max(0, f.top), vx: dir * (touch ? 90 : 20) + q.vx, vy: touch ? 150 : -120 }] }); return;
    }
    const perfect = Math.abs(off) < lim * .24; this.landed++; this.stack.push(this.fresh(q.kind, off * .8, q.vx * .1));
    if (perfect) { this.perfects++; for (const w of this.stack) { w.d *= .55; w.v *= .3; } } else for (const w of this.stack) w.v += (this.rnd() - .5) * 9 * KINDS[q.kind].m;
    const s = this.storeys; if (s > this.best) this.best = s; if (this.mode === 'free') { this.points = Math.max(this.points, this.value()); this.town.swing = Math.min(2.100, 1.45 + s * .025); } this.wow(s * .5 + (perfect ? 2.5 : 0)); this.ev.push({ e: 'land', perfect, s, m: KINDS[q.kind].m, i: n });
  }
  // birds that pull and cakes that fly
  trouble(dt) {
    const st = this.stack, any = () => st[this.rnd() * st.length | 0];
    if (this.town.bird) { const b = this.bird; if (!b) { this.birdT -= dt; if (this.birdT < 0 && st.length > 1) { this.bird = { w: any(), dir: this.rnd() < .5 ? -1 : 1, t: 0, sit: false }; this.ev.push({ e: 'bird' }); } } else if (!st.includes(b.w)) { this.ev.push({ e: 'shoo', dir: b.dir, w: null }); this.bird = null; this.birdT = this.town.bird; } else { b.t += dt; if (b.t > 1.100) { b.sit = true; b.w.v += b.dir * 21 * dt; } } }
    if (this.town.pie) { const p = this.pie; if (!p) { this.pieT -= dt; if (this.pieT < 0 && st.length > 1) { this.pie = { w: any(), dir: this.rnd() < .5 ? -1 : 1, t: 0 }; this.ev.push({ e: 'throw' }); } } else { p.t += dt; const q = this.piePos(); if (q.u >= 1) { const hit = st.includes(p.w); if (hit) { p.w.v += p.dir * 24 / Math.sqrt(KINDS[p.w.kind].m); p.w.z = p.w.zd = 0; if (!this.town.strict) this.joke(1); } this.ev.push({ e: 'splat', hit, x: q.x, y: q.y, w: p.w }); this.pie = null; this.pieT = this.town.pie; } } }
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.phase += dt * this.town.swing * (this.finale ? 1.15 : 1); if (this.wait > 0) this.wait -= dt;
    this.trapY = Math.max(300, this.feet().top + 150); if (!this.running && this.stack.length) return;
    if (this.running) { if (this.mode !== 'free') this.left -= dt; if (this.left <= 0) return this.end(); this.trouble(dt); if (this.mode === 'endless' && this.got >= this.goal) this.nextStage(); }
    const st = this.stack, n = st.length, G = .5;
    if (this.town.wind) { if (this.running) this.gustT -= dt; if (this.gustT < 0) { this.gustT = 5 + this.rnd() * 3; this.gust = (this.rnd() < .5 ? -1 : 1) * 1.7 * this.town.wind; this.ev.push({ e: 'gust', dir: Math.sign(this.gust) }); } if (this.gust) { this.gust -= Math.sign(this.gust) * dt * 1.1; if (Math.abs(this.gust) < .03) this.gust = 0; } }
    let sumM = 0, sumMX = 0; const x = []; let c = 0; for (const w of st) x.push(c += w.d);
    for (let i = n - 1; i >= 0; i--) {
      const w = st[i], K = KINDS[w.kind]; sumM += K.m; sumMX += K.m * x[i]; const base = i ? x[i - 1] : 0, over = Math.max(-140, Math.min(140, sumMX - sumM * base));
      const hum = Math.sin(this.t * (1.7 + i * .13) + i * 2.1) * (4 + n * 1.4) * w.T.hum * (1 + w.T.fear * i);
      if (K.sleepy) { w.z += dt; if (w.z > 4.500) { if (!w.zd) { w.zd = Math.sign(w.d) || 1; this.ev.push({ e: 'sleep', i }); } w.v += w.zd * 19 * dt; } }
      if (w.T.kick) { w.c += dt; if (w.c > w.T.kick) { w.c = 0; const q = this.rnd() < .5 ? -1 : 1; w.v += q * w.T.power; if (st[i + 1]) st[i + 1].v -= q * w.T.power * .4; if (i) st[i - 1].v -= q * w.T.power * .3; this.ev.push({ e: 'kick', i, dir: q }); } }
      w.v += (-this.k * w.T.k * w.d + G * over - .85 * w.v + hum + this.gust * 8 * (i + 1) / Math.max(1, n) + (i ? 0 : this.heave)) * dt; w.d += w.v * dt;
    }
    for (let i = 0; i < n; i++) if (Math.abs(st[i].d) > this.limit(i)) { this.crash(i, Math.sign(st[i].d)); break; }
    if (this.drop) { const q = this.drop; q.vy -= 950 * dt; q.y += q.vy * dt; q.x += q.vx * dt; if (q.y <= this.feet().top) this.land(); }
    if (this.running) { const s = this.storeys; if (s > 2) this.wow(Math.pow(s - 2 + this.fame, 1.35) * .3 * dt); }
  }
  end() { if (this.over) return; this.left = 0; this.over = true; this.pie = this.bird = null; const s = this.storeys, bonus = s > 2 && !this.mode ? s * 1.5 : 0; this.wow(bonus); if (this.mode === 'endless') this.points = Math.round(this.S + this.L); this.ev.push({ e: 'end', s, bonus }); }
  danger(i) { const w = this.stack[i]; return Math.min(1, Math.abs(w.d + w.v * .25) / this.limit(i)); }
  // the order for the third star: how far it is, and whether it is done or lost
  order() {
    const [o, n] = this.town.do, max = this.sizes.length ? Math.max(...this.sizes) : 0, end = this.over, r = (have, need, done, lost) => ({ have, need, done, lost: !!lost });
    switch (o) {
      case 'high': return r(Math.min(n, this.best), n, this.best >= n); case 'perfect': return r(Math.min(n, this.perfects), n, this.perfects >= n); case 'exact': return r(0, 0, this.sizes.includes(n)); case 'big': return r(Math.min(n, max), n, max >= n);
      case 'clean': return r(0, 0, end && !this.misses && this.landed > 4, this.misses > 0); case 'stand': return r(Math.min(n, this.storeys), n, end && this.storeys >= n); case 'once': return r(0, 0, end && this.falls < 2 && this.landed > 3, this.falls > 1);
      case 'pies': return r(Math.min(n, this.pies), n, this.pies >= n); case 'birds': return r(Math.min(n, this.birds), n, this.birds >= n); case 'finale': return r(Math.min(n, this.finaleFall), n, this.finaleFall >= n); default: return r(0, 0, this.bertaFell > 0);
    }
  }
  // takings on the record stages
  purse() { return Math.round(this.points * (this.mode === 'free' ? .6 : .13) * (1 + this.up.tent * .12)); }
  result() {
    const { gS, gL } = this.town, f = (Math.min(this.S, gS) + Math.min(this.L, gL)) / (gS + gL), task = this.order().done, stars = f >= .995 ? task ? 3 : 2 : f >= FIRST ? 1 : 0, seats = SEATS[this.up.tent];
    const extra = Math.min(.5, Math.max(0, (this.S + this.L) / (gS + gL) - 1) * .5), tip = task ? .25 : 0; return { f, stars, seats, task, coins: Math.round(seats * this.town.price * (.35 + f * .9 + extra + tip)) };
  }
}
if (typeof module !== 'undefined') module.exports = { Show, traits, FINALE, PACK, SWING, BASES };
