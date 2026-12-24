'use strict';
/* Wopplezirkus: the rules of the wobbling tower. No drawing in here, so it can be tested on its own.
   x runs to the right, heights run upwards from the top of the podium. */
const KINDS = {
  wopp:   { name: 'Wopp',   w: 56, h: 47, m: 1,    laugh: 1, tall: 1, note: 'der Verlässliche' },
  brumm:  { name: 'Brumm',  w: 78, h: 54, m: 1.7,  laugh: 1, tall: 1, note: 'breit, gut ganz unten' },
  kicher: { name: 'Kicher', w: 50, h: 42, m: .7,   laugh: 2, tall: 1, note: 'fällt doppelt lustig' },
  stelz:  { name: 'Stelz',  w: 46, h: 80, m: 1,    laugh: 1, tall: 2, note: 'zählt doppelt, wackelt mehr' },
};
const TOWNS = [
  { id: 'hinter', name: 'Hinterwoppel', kind: 'Bergdorf', taste: 'Hier will man lachen. Bau hoch und lass es krachen!', gS: 15, gL: 45, kinds: ['wopp'], swing: 1.35, price: 1, hue: [8, 62, 62], paper: 'Hinterwoppler Bote' },
  { id: 'moos', name: 'Moosbad', kind: 'Kurort', taste: 'Die Kurgäste wollen staunen. Ein kleiner Lacher darf sein.', gS: 75, gL: 10, kinds: ['wopp', 'wopp', 'brumm'], swing: 1.5, price: 1.3, hue: [162, 34, 56], paper: 'Moosbader Kurblatt' },
  { id: 'wind', name: 'Windegg', kind: 'Passhöhe', taste: 'Es zieht durchs Zelt! Man mag Kunst und Klamauk.', gS: 65, gL: 60, kinds: ['wopp', 'wopp', 'brumm', 'kicher'], swing: 1.65, wind: 1, price: 1.6, hue: [212, 46, 62], paper: 'Windegger Wetterhahn' },
  { id: 'hafen', name: 'Schaukelhafen', kind: 'Zirkusschiff', taste: 'Der Boden schwankt mit. Die Matrosen lachen laut.', gS: 65, gL: 95, kinds: ['wopp', 'brumm', 'kicher', 'stelz'], swing: 1.75, sea: 1, price: 2, hue: [32, 72, 62], paper: 'Schaukelhafener Möwe' },
  { id: 'gross', name: 'Grosswoppel', kind: 'Grossstadt', taste: 'Nur Perfektion zählt. Jede Panne kostet Staunen!', gS: 100, gL: 0, strict: 1, kinds: ['wopp', 'wopp', 'brumm', 'stelz'], swing: 1.9, price: 2.8, hue: [286, 34, 58], paper: 'Grosswoppler Tagblatt' },
];
const UPS = [
  { id: 'tent', name: 'Grösseres Zelt', note: 'mehr Zuschauer, mehr Eintritt', cost: [30, 80, 170, 320] },
  { id: 'calm', name: 'Training', note: 'der Turm steht ruhiger', cost: [40, 100, 200, 360] },
  { id: 'glit', name: 'Glitzerkostüme', note: 'mehr Staunen', cost: [35, 90, 180, 340] },
  { id: 'nana', name: 'Bananenschalen', note: 'mehr Lacher beim Umfallen', cost: [35, 90, 180, 340] },
];
const SEATS = [20, 32, 48, 70, 100];
const TIME = 45, FINALE = 8, PACK = .93, PODIUM = 92, SWING = 112;

class Show {
  constructor(town, up = {}, rnd = Math.random) {
    this.town = town; this.up = { tent: 0, calm: 0, glit: 0, nana: 0, ...up }; this.rnd = rnd;
    this.stack = []; this.S = 0; this.L = 0; this.t = 0; this.left = TIME; this.running = false; this.over = false;
    this.phase = 0; this.wait = 0; this.drop = null; this.lastFall = 0; this.best = 0; this.falls = 0; this.ev = [];
    this.gust = 0; this.gustT = 5; this.bag = []; this.hang = this.pick(); this.next = this.pick(); this.k = 1.5 + this.up.calm * .28; this.trapY = 250;
  }
  pick() { if (!this.bag.length) { this.bag = [...this.town.kinds]; for (let i = this.bag.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop(); }
  get finale() { return this.running && this.left <= FINALE; }
  get podium() { return this.town.sea ? Math.sin(this.t * .8) * 15 : 0; }
  get trapX() { return Math.sin(this.phase) * SWING; }
  get storeys() { return this.stack.reduce((n, w) => n + KINDS[w.kind].tall, 0); }
  width(i) { return i < 0 ? PODIUM : KINDS[this.stack[i].kind].w; }
  limit(i, kind = this.stack[i].kind) { return (KINDS[kind].w + this.width(i - 1)) * .215; }
  // foot of every Wopple: x and height
  feet() { let x = this.podium, y = 0; const o = []; for (const w of this.stack) { x += w.d; o.push({ x, y, w }); y += KINDS[w.kind].h * PACK; } o.top = y; o.x = x; return o; }
  hop() { if (this.over || this.drop || this.wait > 0) return false; this.running = true; this.drop = { kind: this.hang, x: this.trapX, y: this.trapY - KINDS[this.hang].h, vx: Math.cos(this.phase) * SWING * this.town.swing * .16, vy: 0 }; this.hang = this.next; this.next = this.pick(); this.wait = .75; this.ev.push({ e: 'hop' }); return true; }
  // dir +1 pushes to the right. Everybody above rides along but lags behind a little.
  poke(i, dir) { const w = this.stack[i]; if (!w || this.over) return false; w.v += dir * 20 / Math.sqrt(KINDS[w.kind].m); w.j = dir; const a = this.stack[i + 1]; if (a) a.v -= dir * 6; this.ev.push({ e: 'poke', i, dir }); return true; }
  wow(v) { this.S += v * (1 + this.up.glit * .15); }
  crash(from, dir) {
    const f = this.feet(), gone = this.stack.slice(from), n = gone.length, high = this.storeys; let sum = 0, st = this.stack.slice(0, from).reduce((a, w) => a + KINDS[w.kind].tall, 0);
    for (const w of gone) { st += KINDS[w.kind].tall; sum += st * KINDS[w.kind].laugh; }
    const stale = n === this.lastFall; let pts = sum * .9 * (1 + this.up.nana * .15) * (stale ? .5 : 1) * (this.finale ? 2 : 1); this.lastFall = n; this.falls++;
    if (this.town.strict) { this.S *= .72; pts = 0; } this.L += pts;
    const bodies = gone.map((w, k) => ({ kind: w.kind, x: f[from + k].x, y: f[from + k].y, vx: dir * (50 + 26 * k + this.rnd() * 40), vy: 30 + this.rnd() * 90 }));
    this.stack.length = from; for (const w of this.stack) w.v += (this.rnd() - .5) * 14; this.ev.push({ e: 'crash', n, high, pts, stale, dir, bodies });
  }
  land() {
    const q = this.drop, f = this.feet(), n = this.stack.length, lim = (KINDS[q.kind].w + this.width(n - 1)) * .215, off = q.x - f.x; this.drop = null;
    if (Math.abs(off) > lim * 1.15) {
      const dir = Math.sign(off), touch = Math.abs(off) < lim * 2.4; if (touch && n) this.stack[n - 1].v -= dir * 13; const pts = this.town.strict ? 0 : 1.5 * KINDS[q.kind].laugh; this.L += pts; if (this.town.strict) this.S *= .92;
      this.ev.push({ e: 'miss', pts, touch, dir, bodies: [{ kind: q.kind, x: q.x, y: Math.max(0, f.top), vx: dir * (touch ? 90 : 20) + q.vx, vy: touch ? 150 : -120 }] }); return;
    }
    const perfect = Math.abs(off) < lim * .24; this.stack.push({ kind: q.kind, d: off * .8, v: q.vx * .1, j: 0 });
    if (perfect) for (const w of this.stack) { w.d *= .55; w.v *= .3; } else for (const w of this.stack) w.v += (this.rnd() - .5) * 9 * KINDS[q.kind].m;
    const s = this.storeys; if (s > this.best) this.best = s; this.wow(s * .5 + (perfect ? 2.5 : 0)); this.ev.push({ e: 'land', perfect, s, m: KINDS[q.kind].m, i: n });
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.phase += dt * this.town.swing * (this.finale ? 1.15 : 1); if (this.wait > 0) this.wait -= dt;
    this.trapY = Math.max(300, this.feet().top + 150);
    if (this.running) { this.left -= dt; if (this.left <= 0) return this.end(); }
    if (this.town.wind) { this.gustT -= dt; if (this.gustT < 0) { this.gustT = 5 + this.rnd() * 3; this.gust = (this.rnd() < .5 ? -1 : 1) * 1.7; this.ev.push({ e: 'gust', dir: Math.sign(this.gust) }); } if (this.gust) { this.gust -= Math.sign(this.gust) * dt * 1.1; if (Math.abs(this.gust) < .03) this.gust = 0; } }
    const st = this.stack, n = st.length, G = .5, sea = this.town.sea ? Math.sin(this.t * .8) * 9.6 : 0; let sumM = 0, sumMX = 0; const x = []; let c = 0; for (const w of st) x.push(c += w.d);
    for (let i = n - 1; i >= 0; i--) {
      const w = st[i], K = KINDS[w.kind]; sumM += K.m; sumMX += K.m * x[i]; const base = i ? x[i - 1] : 0, over = Math.max(-140, Math.min(140, sumMX - sumM * base));
      const hum = Math.sin(this.t * (1.7 + i * .13) + i * 2.1) * (4 + n * 1.4) * (K.tall > 1 ? 1.7 : 1);
      w.v += (-this.k * w.d + G * over - .85 * w.v + hum + this.gust * 5 * (i + 1) / Math.max(1, n) * 1.6 + (i ? 0 : sea * .5)) * dt; w.d += w.v * dt;
    }
    for (let i = 0; i < n; i++) if (Math.abs(st[i].d) > this.limit(i)) { this.crash(i, Math.sign(st[i].d)); break; }
    if (this.drop) { const q = this.drop; q.vy -= 950 * dt; q.y += q.vy * dt; q.x += q.vx * dt; if (q.y <= this.feet().top) this.land(); }
    if (this.running) { const s = this.storeys; if (s > 2) this.wow(Math.pow(s - 2, 1.35) * .3 * dt); }
  }
  end() { this.left = 0; this.over = true; const s = this.storeys, bonus = s > 2 ? s * 1.5 : 0; this.wow(bonus); this.ev.push({ e: 'end', s, bonus }); }
  danger(i) { const w = this.stack[i]; return Math.min(1, Math.abs(w.d + w.v * .25) / this.limit(i)); }
  result() {
    const { gS, gL } = this.town, f = (Math.min(this.S, gS) + Math.min(this.L, gL)) / (gS + gL), stars = f >= .995 ? 3 : f >= .8 ? 2 : f >= .5 ? 1 : 0, seats = SEATS[this.up.tent];
    const extra = Math.min(.5, Math.max(0, (this.S + this.L) / (gS + gL) - 1) * .5); return { f, stars, seats, coins: Math.round(seats * this.town.price * (.35 + f * .9 + extra)), extra };
  }
}
if (typeof module !== 'undefined') module.exports = { Show, KINDS, TOWNS, UPS, SEATS, TIME, FINALE, PACK, PODIUM, SWING };
