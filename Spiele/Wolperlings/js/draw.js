'use strict';
/* Wolperlings: puts the paintings on screen. Everything is painted once in code, kept, and then only moved. */
const Draw = (() => {
  const { sheet, finish, hsl } = Paint, TAU = Math.PI * 2, INK = '#3a2a30', TEAM = ['#3d66ad', '#c2456a', '#a8802c'], PAPER = '#fffaf0', SPUR = '#ffd27a';
  const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, jit = (n, a) => (rnd(n) - .5) * 2 * a;
  const store = new Map(), jobs = [];
  function keep(key, make) { let v = store.get(key); if (v) { store.delete(key); store.set(key, v); return v; } v = make(); store.set(key, v); if (store.size > 420) store.delete(store.keys().next().value); return v; }
  // waiting pictures get a few milliseconds per frame, so nothing stutters
  let budget = 5; const hurry = n => { budget = n; }, idle = () => !jobs.length, work = () => { const e = performance.now() + budget; while (jobs.length && performance.now() < e) jobs.shift()(); };
  const px = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };
  const step = z => Math.max(.5, Math.min(3.25, Math.ceil(z * 4) / 4));
  const seedOf = c => (c.sp.length * 31 + c.traits.join('').length * 17 + Math.round(c.hue[0])) % 997;

  /* ---------- creatures ---------- */
  const POSE = { a: { walk: 0, flap: -.22 }, b: { walk: 0, flap: .34 }, l: { walk: .9, flap: .1 }, r: { walk: -.9, flap: -.1 } };
  function picture(c, team, mood, z, pose) {
    const k = c.look || {}, key = [c.sp, c.traits, c.evo, c.rare, c.hue.map(Math.round), k.h, k.p, k.m && k.m.map(Math.round), k.w, k.z, team, mood ? 1 : 0, z].join('|'), make = p => () => {
      const b = sheet(222, 206, z, 122, 184); Beasts.draw(b, c, { ...POSE[p], team, mood }); const q = finish(b, { seed: seedOf(c) + (p === 'b' ? 3 : 0), halo: 1.5, crop: true }); return { c: q, x: q.ox / z - 122, y: q.oy / z - 184, w: q.width / z, h: q.height / z };
    };
    if (store.has(key + pose)) return keep(key + pose); const first = keep(key + 'a', make('a'));
    if (pose !== 'a' && !store.has(key + pose + '?')) { store.set(key + pose + '?', 1); jobs.push(() => { keep(key + pose, make(pose)); store.delete(key + pose + '?'); }); } return first;
  }
  // x, y = where the feet are; s = height of about one creature
  function creature(g, c, x, y, s, o = {}) {
    const t = (o.t || 0) + c.id * .37, k = s / 96, fly = Logic.has(c, 'fly'), lift = fly ? 11 + Math.sin(t * 3.4) * 4 : 0, z = o.zoom || (o.big ? Math.max(1, Math.min(5, Math.ceil(px(g) * k * 2) / 2)) : step(px(g) * k));
    const pose = o.walk ? ['l', 'a', 'r', 'a'][Math.floor(t * 9) & 3] : o.t ? (fly ? Math.floor(t * 6) : Math.floor(t * 1.7)) & 1 ? 'b' : 'a' : 'a', p = picture(c, o.team, o.mood, z, pose);
    g.save(); g.translate(x, y);
    if (!o.noShadow) {
      g.fillStyle = 'rgba(84,62,104,.2)'; g.beginPath(); g.ellipse(2 * k, 0, 36 * k, 7.5 * k, 0, 0, TAU); g.fill();
      if (o.team !== undefined) { g.strokeStyle = TEAM[o.team]; g.globalAlpha *= .8; g.lineWidth = 2.6 * k; g.beginPath(); g.ellipse(0, 0, 36 * k, 8 * k, 0, .3, TAU + .1); g.stroke(); g.lineWidth = 1.1 * k; g.beginPath(); g.ellipse(.8 * k, .8 * k, 37.5 * k, 8.8 * k, 0, 2, TAU + 1.2); g.stroke(); g.globalAlpha /= .8; }
    }
    g.scale(o.flip ? -k : k, k); g.translate(0, -lift - (o.walk ? Math.abs(Math.sin(t * 14)) * 3.5 : 0)); const br = 1 + Math.sin(t * 2.6) * .013; g.scale(1 / br, br); if (o.lean) g.rotate(o.lean);
    if (c.rare > 6 && !o.big) rays(g, t, o.noShadow ? .8 : 1); if (c.rare > 3 && !o.big) { const a = keep('glow' + c.rare, () => { const q = Paint.canvas(160, 160), h = q.getContext('2d'), f = h.createRadialGradient(80, 80, 8, 80, 80, 80), H = RANK[c.rare]; f.addColorStop(0, H + 'b0'); f.addColorStop(.55, H + '4d'); f.addColorStop(1, H + '00'); h.fillStyle = f; h.fillRect(0, 0, 160, 160); return q; }), R = 62 + Math.sin(t * 1.8) * 3 + (c.rare - 4) * 5; g.drawImage(a, -R, -44 - R, R * 2, R * 2); }
    g.drawImage(p.c, p.x, p.y, p.w, p.h);
    if (c.rare > 6 && !o.big) halo(g, c, t);
    if (c.rare > 2 && !o.big) for (let i = 0; i < Math.min(3, c.rare - 1); i++) { const q = (t * .6 + i / 3) % 1; sparkle(g, [-26, 36, 2][i], [-66, -34, -98][i], Math.sin(q * Math.PI) * 8); }
    if (o.ice) { const e = keep('ice' + z, () => { const b = sheet(130, 130, z, 62, 118), I = [196, 60, 78]; b.wash('M-48 3 L-54 -44 L-26 -92 L18 -104 L56 -58 L50 3 Q0 9 -48 3 Z', I, { line: 1.7 }).glaze('M-54 -44 L-26 -92 L-14 -46 L-20 6 L-50 6 Z', '#ffffff', .5).glaze('M18 -104 L56 -58 L30 -40 Z', hsl([212, 60, 62]), .45).ln('M-26 -92 L-14 -46 L-20 4 M-14 -46 L30 -40 L56 -58 M30 -40 L34 4 M18 -104 L30 -40', 1.2, .7).lift('M-44 -44 L-28 -74 L-24 -70 L-38 -40 Z', .8); return finish(b, {}); }); g.globalAlpha *= .7; g.drawImage(e, -62, -118, 130, 130); }
    g.restore();
  }
  // The divine ones: rays in all colours behind them, and a ring of light above the head.
  const HEAVEN = ['#ffb199', '#ffe27a', '#b8e6a0', '#a5dcf7', '#d9b8f5'];
  function rays(g, t, k) {
    const a = keep('heaven', () => { const q = Paint.canvas(240, 240), h = q.getContext('2d'); h.translate(120, 120); for (let i = 0; i < 10; i++) { h.rotate(TAU / 10); const f = h.createLinearGradient(0, -30, 0, -116); f.addColorStop(0, HEAVEN[i % 5]); f.addColorStop(.45, HEAVEN[i % 5]); f.addColorStop(1, HEAVEN[i % 5] + '00'); h.fillStyle = f; h.beginPath(); h.moveTo(-7, -20); h.lineTo(-20, -116); h.lineTo(20, -116); h.lineTo(7, -20); h.fill(); } return q; });
    g.save(); g.translate(0, -44); g.scale(k, k); g.globalAlpha *= .8 + Math.sin(t * 1.500) * .12; g.rotate(t * .22); g.drawImage(a, -84, -84, 168, 168); g.restore();
  }
  // Where the head ends: the picture is looked at once for each of them, because every kind is built differently.
  const tops = new Map();
  function topOf(c) {
    const key = [c.id, c.sp, c.look && c.look.h, c.traits, c.evo].join(); let p = tops.get(key); if (p) return p;
    const q = Paint.canvas(160, 200), h = q.getContext('2d', { willReadFrequently: true }); creature(h, Object.assign(Object.create(c), { rare: Math.min(c.rare, 6) }), 80, 180, 80, { t: 0 }); const D = h.getImageData(0, 0, 160, 200).data; let n = 0, sum = 0, top = -1;
    for (let j = 0; j < 200 && (top < 0 || j < top + 12); j++) for (let i = 0; i < 160; i++) if (D[(j * 160 + i) * 4 + 3] > 200) { if (top < 0) top = j; n++; sum += i; } p = n ? [(sum / n - 80) / 80, (180 - top) / 80] : [0, 1]; if (n) { if (tops.size > 60) tops.clear(); tops.set(key, p); } return p;
  }
  function halo(g, c, t) {
    const p = topOf(c), y = -p[1] * 96 - 5 + Math.sin(t * 2.200) * 1.800, x = p[0] * 96; g.save(); g.translate(x, y); g.lineWidth = 9.500; g.strokeStyle = '#fffdf2'; g.beginPath(); g.ellipse(0, 0, 19, 6.500, -.06, 0, TAU); g.stroke(); g.lineWidth = 6.800; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4.600; g.strokeStyle = '#ffd95e'; g.stroke(); g.lineWidth = 1.500; g.strokeStyle = '#fffbe0'; g.beginPath(); g.ellipse(-1, -.8, 19, 6.500, -.06, 2.600, 4.700); g.stroke(); g.restore();
  }
  // A picture of one creature in a square of side z. Wings, horns and tails differ, so each kind is measured once and then made to fit.
  const spans = new Map(); let probe;
  function span(c, zoom) {
    const key = [c.sp, c.look && c.look.h, c.traits, c.evo, c.rare].join(); if (spans.has(key)) return spans.get(key);
    if (!probe) { probe = document.createElement('canvas'); probe.width = probe.height = 120; probe = probe.getContext('2d', { willReadFrequently: true }); }
    probe.clearRect(0, 0, 120, 120); creature(probe, c, 60, 96, 48, { noShadow: true, zoom }); const d = probe.getImageData(0, 0, 120, 120).data; let l = 120, r = 0, top = 120;
    for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) if (d[(y * 120 + x) * 4 + 3] > 215) { if (x < l) l = x; if (x > r) r = x; if (y < top) top = y; }
    const q = r > l ? { l: (l - 60) / 48, r: (r - 59) / 48, h: (97 - top) / 48 } : { l: -.6, r: .6, h: 1.1 }; spans.set(key, q); return q;
  }
  function portrait(g, c, z) {
    const s = z * (c.evo ? .56 : .66), zoom = step(px(g) * s / 96), q = span(c, zoom), f = Math.min(1, z * .97 / ((q.r - q.l) * s), z * .91 / (q.h * s));
    creature(g, c, z / 2 - (q.l + q.r) / 2 * s * f, z * .93, s * f, { noShadow: true, zoom });
  }
  function sparkle(g, x, y, r) { g.fillStyle = '#fff6b8'; g.strokeStyle = 'rgba(150,104,20,.7)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .28 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); if (r > 2) g.stroke(); }
  const RANK = ['#b5a48f', '#4f9a45', '#3a70cc', '#8a56b5', '#cf9220', '#c4405f', '#149d98', '#ffd45e'], METAL = [['#c8834c', '#5b3416'], ['#cdd6e0', '#4d5a6b'], ['#ffc93c', '#6b4a10'], ['#a8f0ff', '#6a3fb0']];
  // n = stars earned, 1 to 12: three each of bronze, silver, gold and crystal
  function stars(g, x, y, n, r) {
    const top = Math.floor((n - 1) / 3), k0 = (n - 1) % 3, show = top ? 3 : k0 + 1;
    g.lineJoin = 'round'; g.lineWidth = Math.max(1.6, r * .38);
    for (let i = 0; i < show; i++) { const M = METAL[i <= k0 ? top : top - 1], q = x + (i - (show - 1) / 2) * r * 2.1; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? r * .48 : r; g.lineTo(q + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.strokeStyle = M[1]; g.stroke(); g.fillStyle = M[0]; g.fill(); }
  }
  function egg(g, x, y, s, hue) {
    const z = step(px(g) * s / 60), e = keep(['egg', hue.map(Math.round), z].join(), () => {
      const b = sheet(56, 66, z, 28, 60).light(-54, 0), H = [hue[0], hue[1] * .7, Math.min(84, hue[2] + 22)]; b.wash('M-20 -20 Q-20 -54 0 -54 Q20 -54 20 -20 Q19 0 0 0 Q-19 0 -20 -20 Z', H).shade('M-24 -20 Q-10 -2 22 -14 L20 6 L-22 6 Z', .3).lift('M-12 -40 Q-8 -49 0 -50 Q-7 -42 -9 -32 Z', .7);
      b.glaze('M-8 -36 a4.500 5 0 1 0 .1 0 M10 -28 a5 6 0 1 0 .1 0 M4 -48 a3 3 0 1 0 .1 0 M-6 -16 a4 4 0 1 0 .1 0 M9 -10 a2.500 2.500 0 1 0 .1 0 M-14 -22 a2 2.500 0 1 0 .1 0', hsl([hue[0], hue[1], hue[2]]), .85); return finish(b, { halo: 1.4 });
    });
    g.drawImage(e, x - 28 * s / 60, y - 60 * s / 60, 56 * s / 60, 66 * s / 60);
  }

  /* ---------- the lands: one palette each, the same brushwork ---------- */
  const LAND = {
    alp: { sky: [['#86bfe2', 0], ['#bfe0ea', .55], ['#fbeed2', 1]], sun: 1, cloud: '#fffefa', far: [230, 24, 80], near: [236, 28, 66], hill: [112, 30, 66], pine: [148, 32, 40], trees: 1, floor: [92, 38, 68], lane: [[86, 48, 71], [80, 48, 73]], chk: [92, 46, 60], tuft: [96, 42, 36], deco: 'bloom',
      map: ['#a9cfe6', '#dbe9e6', '#fbf1da', '#f6dfc4'], hills: [[118, 28, 74], [100, 28, 78], [86, 28, 82], [72, 28, 85]], fog: '255,250,240', meadow: [84, 48, 72], forest: [104, 34, 62], peak: [44, 20, 78], lake: [198, 56, 68], rock: [236, 20, 64] },
    ice: { sky: [['#7fb3dc', 0], ['#bcdcf0', .5], ['#eef6fa', 1]], sun: 1, cloud: '#ffffff', far: [212, 34, 84], near: [208, 34, 72], hill: [202, 34, 86], pine: [184, 20, 52], trees: .8, floor: [204, 34, 86], lane: [[200, 46, 84], [196, 40, 88]], chk: [206, 52, 76], tuft: [208, 40, 62], deco: 'shard',
      map: ['#8fc0e4', '#c9e2f2', '#eef5fa', '#dfeaf4'], hills: [[206, 34, 84], [204, 34, 87], [202, 30, 90], [208, 28, 91]], fog: '244,250,255', meadow: [202, 36, 88], forest: [196, 26, 78], peak: [212, 26, 82], lake: [196, 58, 80], rock: [212, 30, 72] },
    moor: { sky: [['#a9b7a6', 0], ['#ccd0b4', .5], ['#ece2bf', 1]], sun: .5, cloud: '#eef0e0', far: [150, 12, 72], near: [148, 14, 58], hill: [92, 22, 50], pine: [120, 22, 30], trees: .7, floor: [70, 26, 50], lane: [[72, 30, 55], [62, 28, 58]], chk: [84, 28, 46], tuft: [50, 42, 32], deco: 'reed',
      map: ['#b3c0b0', '#d3d6bc', '#e9e1c2', '#d8cfa8'], hills: [[110, 16, 64], [92, 18, 66], [76, 22, 68], [62, 26, 68]], fog: '236,236,214', meadow: [74, 32, 60], forest: [110, 26, 46], peak: [60, 14, 62], lake: [96, 24, 46], rock: [150, 12, 54] },
    night: { sky: [['#1d2350', 0], ['#39407e', .5], ['#7a6aa4', 1]], sun: 0, moon: 1, cloud: '#7f86b8', far: [240, 28, 44], near: [244, 32, 33], hill: [216, 30, 27], pine: [206, 34, 20], trees: 1, floor: [196, 26, 34], lane: [[186, 28, 42], [192, 27, 45]], chk: [198, 30, 37], tuft: [168, 40, 62], deco: 'glow',
      map: ['#232a5c', '#404787', '#5b5a92', '#3f4a78'], hills: [[230, 28, 38], [222, 28, 36], [214, 28, 34], [206, 28, 33]], fog: '70,72,130', meadow: [184, 28, 46], forest: [196, 30, 34], peak: [240, 18, 48], lake: [226, 46, 38], rock: [242, 24, 40] },
    storm: { sky: [['#5f7488', 0], ['#94a5ae', .5], ['#dcdccb', 1]], sun: 0, cloud: '#c3ccd0', far: [214, 14, 64], near: [216, 18, 50], hill: [88, 20, 50], pine: [160, 22, 32], trees: .6, floor: [66, 30, 60], lane: [[60, 40, 66], [54, 40, 68]], chk: [70, 36, 57], tuft: [56, 44, 36], deco: 'bent',
      map: ['#7d90a0', '#aebabc', '#d9d9c6', '#c9c6a6'], hills: [[130, 14, 62], [96, 18, 64], [72, 24, 67], [58, 28, 69]], fog: '226,228,218', meadow: [62, 40, 67], forest: [100, 26, 52], peak: [210, 10, 66], lake: [204, 30, 54], rock: [218, 14, 52] },
    scree: { sky: [['#9db8cc', 0], ['#e3cfc0', .55], ['#f8e0bc', 1]], sun: 1, cloud: '#fff4e6', far: [18, 22, 74], near: [14, 26, 58], hill: [32, 24, 62], pine: [120, 20, 36], trees: .35, floor: [30, 24, 68], lane: [[32, 30, 74], [28, 28, 77]], chk: [26, 30, 65], tuft: [58, 34, 38], deco: 'stone',
      map: ['#b4c4d0', '#e2d2c4', '#f6e4c8', '#e6c8a4'], hills: [[20, 22, 72], [26, 26, 75], [32, 30, 78], [36, 34, 79]], fog: '255,244,230', meadow: [34, 34, 76], forest: [74, 24, 58], peak: [18, 20, 66], lake: [186, 40, 58], rock: [14, 24, 54] },
  };
  let K = LAND.alp, bio = 'alp'; const use = b => { bio = LAND[b] ? b : 'alp'; K = LAND[bio]; };
  const near2 = (H, i) => [H[0] + rnd(i) * 16 - 4, H[1], H[2] + rnd(i + 2) * 11 - 3];
  // what lies about: flowers, ice, reeds, glowing mushrooms, bent grass, stones
  function deco(b, x, y, k, i, team = 0) {
    const d = K.deco; if (d === 'bloom') return bloom(b, x, y, k, team);
    if (d === 'shard') { b.wash(`M${x - k} ${y} L${x - k * .7} ${y - k * 1.5} L${x} ${y - k * (2 + rnd(i))} L${x + k * .5} ${y - k * 1.2} L${x + k * .9} ${y} Z`, [198, 62, 80], { line: .9 }).glaze(`M${x - k} ${y} L${x - k * .7} ${y - k * 1.5} L${x} ${y - k * 3} L${x - k * .1} ${y} Z`, '#ffffff', .55); }
    else if (d === 'reed') { if (i % 2) { const p = new Path2D(); p.ellipse(x, y, k * 2.6, k * .9, 0, 0, TAU); b.wash(p, [104, 24, 42], { line: .7 }).lift(`M${x - k * 1.6} ${y - k * .1} q${k} ${-k * .5} ${k * 2} 0 q${-k} ${k * .3} ${-k * 2} 0`, .4); } else { b.ln(`M${x} ${y} Q${x - 1} ${y - k * 1.6} ${x + 1} ${y - k * 3}`, 1.1, .8); b.dot(x + 1, y - k * 3.2, k * .32, [24, 46, 32], { line: .8, ry: k * .9 }); } }
    else if (d === 'glow') { const q = b.g.createRadialGradient(x, y - k, 1, x, y - k, k * 3.6); q.addColorStop(0, 'rgba(150,240,230,.5)'); q.addColorStop(1, 'rgba(150,240,230,0)'); b.g.fillStyle = q; b.g.fillRect(x - k * 4, y - k * 5, k * 8, k * 8); b.wash(`M${x - k * .3} ${y} V${y - k * 1.1} H${x + k * .3} V${y} Z`, [180, 30, 82], { line: .8 }).wash(`M${x - k} ${y - k} Q${x - k * .8} ${y - k * 2.2} ${x} ${y - k * 2.2} Q${x + k * .8} ${y - k * 2.2} ${x + k} ${y - k} Z`, [176, 72, 72], { line: .9 }); }
    else if (d === 'bent') { b.g.strokeStyle = hsl(K.tuft, 14, 0, 0, .8); b.g.lineWidth = k * .22; b.g.stroke(new Path2D(`M${x} ${y} Q${x - k} ${y - k * 1.6} ${x - k * 3} ${y - k * 1.5} M${x + k} ${y} Q${x} ${y - k * 1.2} ${x - k * 1.8} ${y - k * .9}`)); }
    else { const w = k * (1 + rnd(i) * .8); b.wash(`M${x - w} ${y} L${x - w * .8} ${y - w * .8} L${x - w * .1} ${y - w * 1.15} L${x + w * .7} ${y - w * .7} L${x + w} ${y} Z`, [24, 16, 60 + rnd(i) * 14], { line: 1 }).shade(`M${x} ${y - w * 1.2} L${x + w * 1.2} ${y} H${x + w * .1} Z`, .32); }
  }

  /* ---------- things in the landscape ---------- */
  function pineOn(b, x, y, s, H, n = 0) {
    b.wash(`M${x - s * .05} ${y} L${x - s * .04} ${y - s * .24} H${x + s * .05} L${x + s * .06} ${y} Z`, [24, 30, 38], { line: 1 });
    [[.12, .36, .4], [.34, .29, .38], [.56, .21, .42]].forEach(([o, w, h], i) => { const q = y - s * o, W = s * w, T = q - s * h, j = k => jit(n * 7 + i * 5 + k, s * .025); b.wash(`M${x - W} ${q + j(1)} L${x - W * .68} ${q - s * .05} L${x - W * .5} ${q + s * .03 + j(2)} L${x - W * .2} ${q - s * .03} L${x + j(3)} ${q + s * .04} L${x + W * .26} ${q - s * .03} L${x + W * .55} ${q + s * .03} L${x + W * .7} ${q - s * .045} L${x + W} ${q + j(4)} Q${x + W * .34} ${q - s * h * .5} ${x} ${T} Q${x - W * .36} ${q - s * h * .5} ${x - W} ${q + j(1)} Z`, H, { line: Math.min(1.3, s * .035) }).shade(`M${x} ${T} L${x + W * 1.2} ${q + s * .1} H${x + W * .1} Z`, .34); });
  }
  const tuft = (b, x, y, s, col) => { b.g.strokeStyle = col; b.g.lineWidth = s * .16; b.g.stroke(new Path2D(`M${x - s * .5} ${y - s * .8} Q${x - s * .2} ${y - s * .3} ${x} ${y} Q${x} ${y - s * .6} ${x + s * .1} ${y - s * 1.1} M${x} ${y} Q${x + s * .3} ${y - s * .5} ${x + s * .6} ${y - s * .7}`)); };
  function bloom(b, x, y, r, team) { const H = team ? [340, 70, 66] : [222, 66, 60]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57 + jit(x, .3); b.dot(x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .6, r * .52, H, { line: .7, rim: .3, ry: r * .44 }); } b.dot(x, y, r * .3, [46, 90, 70], { line: .6 }); }
  function peakOn(b, x, y, w, h, H, n, snow = true) {
    const p = (k, a) => jit(n * 13 + k, a), L = x - w, R = x + w, T = y - h, d = `M${L} ${y} L${x - w * .62} ${y - h * .42 + p(1, h * .04)} L${x - w * .42} ${y - h * .5} L${x - w * .14} ${T + h * .08} L${x} ${T} L${x + w * .12} ${T + h * .1} L${x + w * .3} ${y - h * .62 + p(2, h * .05)} L${x + w * .52} ${y - h * .5} L${x + w * .74} ${y - h * .22} L${R} ${y} Z`;
    b.wash(d, H, { line: 1.3 }).shade(`M${x} ${T - 2} L${x + w * .06} ${y - h * .7} L${x - w * .08} ${y - h * .48} L${x + w * .1} ${y - h * .26} L${x} ${y + 2} H${R + 4} V${T} Z`, .36).strokes(`M${x - w * .3} ${y - h * .5} L${x - w * .42} ${y - h * .2} M${x - w * .12} ${y - h * .6} L${x - w * .22} ${y - h * .22} M${x + w * .3} ${y - h * .5} L${x + w * .38} ${y - h * .2} M${x - w * .55} ${y - h * .32} L${x - w * .66} ${y - h * .12}`, hsl(H, -24), 1.1, .5);
    if (snow) b.glaze(`M${x - w * .44} ${y - h * .5} L${x - w * .3} ${y - h * .56} L${x - w * .22} ${y - h * .48} L${x - w * .1} ${y - h * .62} L${x + w * .02} ${y - h * .5} L${x + w * .12} ${y - h * .66} L${x + w * .24} ${y - h * .54} L${x + w * .36} ${y - h * .62} L${x + w * .3} ${T - 9} H${x - w * .3} Z`, '#fffdf8', .96).shade(`M${x} ${T} L${x + w * .06} ${y - h * .7} L${x} ${y - h * .5} L${x + w * .5} ${y - h * .5} L${x + w * .3} ${T} Z`, .2);
  }
  const cloudOn = (b, x, y, s, col = K.cloud) => b.wash(`M${x - 34 * s} ${y} Q${x - 36 * s} ${y - 13 * s} ${x - 20 * s} ${y - 12 * s} Q${x - 14 * s} ${y - 27 * s} ${x + 3 * s} ${y - 21 * s} Q${x + 18 * s} ${y - 27 * s} ${x + 22 * s} ${y - 12 * s} Q${x + 38 * s} ${y - 12 * s} ${x + 35 * s} ${y} Q${x} ${y + 5 * s} ${x - 34 * s} ${y} Z`, col, { line: 0, rim: .12 }).shade(`M${x - 40 * s} ${y - 4 * s} Q${x} ${y + 2 * s} ${x + 40 * s} ${y - 5 * s} V${y + 9 * s} H${x - 40 * s} Z`, .13);
  // sky, two ranges, forest edge. base = height of the horizon
  function vista(b, W, base, S, dusk = false) {
    const g = b.g, q = g.createLinearGradient(0, 0, 0, base); (dusk ? [['#7fa6d8', 0], ['#c9c6e6', .5], ['#fbd9c4', .85], ['#fdeed4', 1]] : K.sky).forEach(([c, p]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(-9, -9, W + 18, base + 12);
    const sx = W * .8, sy = base * .34, sun = (c, k) => { const u = g.createRadialGradient(sx, sy, 2, sx, sy, S * .42); u.addColorStop(0, `rgba(${c},${k})`); u.addColorStop(1, `rgba(${c},0)`); g.fillStyle = u; g.fillRect(0, 0, W, base); };
    if (K.sun) { sun('255,238,170', .95 * K.sun); b.dot(sx, sy, S * .09, [45, 92, 74], { line: 0, rim: .25 }); }
    if (K.moon) { g.fillStyle = '#fff8dc'; for (let i = 0; i < W * base / 700; i++) { g.globalAlpha = .4 + rnd(i) * .6; g.beginPath(); g.arc(rnd(i * 3 + 1) * W, rnd(i * 5 + 2) * base * .8, .5 + rnd(i * 7) * .9, 0, TAU); g.fill(); } g.globalAlpha = 1; sun('220,226,255', .55); b.dot(sx, sy, S * .1, [48, 60, 88], { line: 0, rim: .3 }).glaze(`M${sx - S * .03} ${sy - S * .03} a${S * .02} ${S * .02} 0 1 0 .1 0 M${sx + S * .035} ${sy + S * .02} a${S * .014} ${S * .014} 0 1 0 .1 0`, '#d8cfae', .8); }
    b.light(base - S * .7, base); const n = Math.max(3, Math.round(W / (S * .62))), snow = bio !== 'moor' && bio !== 'scree';
    for (let i = 0; i <= n; i++) peakOn(b, W * (i + .15 + jit(i + 3, .2)) / n, base + 3, S * (.42 + rnd(i) * .1), S * (.38 + rnd(i + 8) * .16), K.far, i + 2, snow);
    for (let i = 0; i <= n; i++) peakOn(b, W * (i + .62 + jit(i, .16)) / n, base + 4, S * (.38 + rnd(i + 4) * .12), S * (.4 + rnd(i * 3) * .24), K.near, i + 20, snow);
    for (let i = 0; i < Math.max(2, W / (bio === 'storm' ? 90 : 190)); i++) cloudOn(b, W * ((i * .41 + .16) % 1), base * (.2 + rnd(i + 2) * .26), S * .0068 * (.6 + rnd(i) * .5));
    b.light(base - S * .2, base + 6).wash(`M-8 ${base + 8} V${base - S * .09} Q${W * .2} ${base - S * .2} ${W * .42} ${base - S * .08} T${W * .8} ${base - S * .1} T${W + 8} ${base - S * .08} V${base + 8} Z`, K.hill, { line: 1 });
  }
  const zfit = (W, H, dpr, max = 1.05e6) => Math.min(dpr, Math.sqrt(max / (W * H)));

  /* ---------- title ---------- */
  function title(g, W, H, s, y) {
    use('alp');
    const z = zfit(W, H, px(g)), p = keep(['title', W, H, z].join(), () => {
      const b = sheet(W + 12, H + 12, z, 6, 6), S = Math.min(W * .9, H * .5); vista(b, W, y - s * .5, S, true); b.light(y - s, H).wash(`M-9 ${y - s * .56} H${W + 9} V${H + 9} H-9 Z`, [122, 26, 64], { line: 0, rim: 0 });
      b.wash(`M-9 ${H + 9} V${y - s * .52} Q${W * .3} ${y - s * .98} ${W * .62} ${y - s * .42} Q${W * .85} ${y - s * .12} ${W + 9} ${y - s * .58} V${H + 9} Z`, [116, 34, 58], { line: 1.3 }); const n = Math.max(7, Math.round(W / 58));
      for (let i = 0; i < n; i++) pineOn(b, W * ((i + .5 + jit(i, .4)) / n), y - s * (.34 + .16 * Math.sin(i * 2.1)), s * (.46 + rnd(i * 5) * .3), [150 + rnd(i) * 14, 34, 42 + rnd(i + 2) * 10], i);
      b.wash(`M-9 ${H + 9} V${y - s * .1} Q${W * .5} ${y - s * .42} ${W + 9} ${y - s * .06} V${H + 9} Z`, [84, 46, 66], { line: 1.3 }).wash(`M-9 ${H + 9} V${y + s * .36} Q${W * .45} ${y + s * .12} ${W + 9} ${y + s * .42} V${H + 9} Z`, [88, 46, 60], { line: 1.2 });
      for (let i = 0; i < W * (H - y) / 900; i++) { const a = rnd(i * 3.1) * W, c = y + s * .1 + rnd(i * 7.7) * (H - y); if (i % 3) tuft(b, a, c, 9, hsl([96, 44, 38], 0, 0, 0, .75)); else bloom(b, a, c, 5.5, a > W / 2 ? 1 : 0); } return finish(b, { amp: 1.7, seed: 4 });
    }); g.drawImage(p, -6, -6, W + 12, H + 12);
  }

  /* ---------- battlefield ---------- */
  function field(g, W, H, F, t, o) {
    use(o.biome);
    const { LANES, CELLS } = Logic, cw = F.w / CELLS, lh = F.h / LANES, z = zfit(W, H, px(g)), p = keep(['field', bio, W, H, F.x | 0, F.y | 0, F.w | 0, F.h | 0, o.wild ? 1 : 0, o.arena ? 1 : 0, z].join(), () => {
      const b = sheet(W + 12, H + 12, z, 6, 6), S = Math.max(110, Math.min(300, F.y * 1.5)), top = F.y; vista(b, W, top - 2, S); if (o.arena) stand(b, W, top, S);
      const n = Math.round(W / Math.max(24, S * .17)); for (let i = 0; i <= n; i++) if (rnd(i * 11 + 3) < K.trees) pineOn(b, W * (i + jit(i, .35)) / n, top + 3 + rnd(i * 2) * 5, S * (.24 + rnd(i * 5) * .14), near2(K.pine, i), i);
      b.light(top, H).wash(`M-9 ${top + 1} Q${W * .3} ${top - 3} ${W * .6} ${top + 2} T${W + 9} ${top} V${H + 9} H-9 Z`, K.floor, { line: 1.1 });
      for (let l = 0; l < LANES; l++) {
        const y = top + l * lh, r = k => jit(l * 11 + k, 1.6), x0 = F.x + 1, x1 = F.x + F.w - 1; b.light(y - lh * .3, y + lh * 1.3);
        b.wash(`M${x0 + r(1)} ${y + 3 + r(2)} Q${F.x + F.w * .25} ${y + 1.5 + r(3)} ${F.x + F.w * .5} ${y + 3 + r(4)} T${x1} ${y + 2.5 + r(5)} L${x1 + r(6)} ${y + lh - 2.5} Q${F.x + F.w * .7} ${y + lh - 1 + r(7)} ${F.x + F.w * .45} ${y + lh - 3} T${x0} ${y + lh - 2} Z`, K.lane[l % 2], { line: 1.1, rim: .5 });
        for (let x = l % 2; x < CELLS; x += 2) b.glaze(`M${F.x + x * cw + r(x)} ${y - 2} h${cw} l${r(x + 3)} ${lh + 4} h${-cw} Z`, hsl(K.chk), .38);
        for (let q = 0; q < 16; q++) { const a = F.x + 8 + rnd(l * 31 + q) * (F.w - 16), c = y + 13 + rnd(l * 17 + q * 3) * (lh - 20); if (q % 4) tuft(b, a, c, 7.5, hsl(K.tuft, 0, 0, 0, .7)); else deco(b, a, c, 4, q + l * 7, o.wild ? q % 8 ? 1 : 0 : a > F.x + F.w / 2 ? 1 : 0); }
      }
      const side = F.x - 26; if (side > 30) {
        b.light(top, H); for (const s of [0, 1]) for (let i = 0, m = side * F.h / 2600; i < m; i++) { const a = rnd(i * 5.3 + s * 40) * side + (s ? F.x + F.w + 26 : 0), c = top + 12 + rnd(i * 3.7 + s * 9) * (F.h - 14); if (i % 4) tuft(b, a, c, 9, hsl(K.tuft, 0, 0, 0, .65)); else deco(b, a, c, 5, i, s); }
        for (const s of [0, 1]) { const m = Math.round(side * F.h / 11000), T = [...Array(m).keys()].map(i => [side * (.08 + .8 * rnd(i * 2.9 + s * 21)), top + F.h * (.18 + .8 * (i + .5) / m), i]); for (const [a, c, i] of T) { const h = Math.min(92, F.h * .3) * (.8 + rnd(i * 5) * .4); b.light(c - h, c); if (rnd(i * 5 + s) < K.trees) pineOn(b, s ? W - a : a, c, h, near2(K.pine, i), i + s * 9); else deco(b, s ? W - a : a, c, 11, i); } }
      }
      for (const s of [0, 1]) {
        const w = Math.max(9, Math.min(17, F.w * .036)), X = s ? F.x + F.w + 1 : F.x - w - 1, T = [[218, 46, 60], [342, 50, 60], [36, 50, 58]][s ? (o.wild ? 2 : 1) : 0], m = Math.round(F.h / 22), ph = (F.h + 10) / m; b.light(top - 20, H);
        for (let i = 0; i < m; i++) { const y = top - 6 + i * ph, j = k => jit(i * 9 + s * 50 + k, 1.3); b.wash(`M${X + j(1)} ${y + 1} L${X + w + j(2)} ${y + j(3)} L${X + w + j(4)} ${y + ph - 1.5} L${X + j(5)} ${y + ph - 1} Z`, T, { line: 1.1, dl: i % 2 ? 4 : -3 }).strokes(`M${X + 2} ${y + ph * .35} h${w - 4} M${X + 3} ${y + ph * .65} h${w - 7}`, hsl(T, -20), .9, .5); }
      } return finish(b, { amp: 1.6, seed: 8 });
    }); g.drawImage(p, -6, -6, W + 12, H + 12);
    if (o.boss) giant(g, F, t, o.boss, o.hop || 0);
    if (o.mark) { const y = F.y + o.mark.lane * lh, q = .5 + Math.sin(t * 6) * .5, C = { rock: '150,92,48', stomp: '196,52,72', frost: '52,140,196', gust: '92,104,150' }[o.mark.kind]; g.fillStyle = `rgba(${C},${.16 + q * .12})`; g.beginPath(); g.roundRect(F.x + 2, y + 4, F.w - 4, lh - 8, [10, 7, 12, 8]); g.fill(); g.strokeStyle = `rgba(${C},.95)`; g.lineWidth = 3; g.setLineDash([10, 7]); g.lineDashOffset = t * 26; g.stroke(); g.setLineDash([]); const e = Math.min(15, lh * .21) * (1 + q * .12), X = F.x + F.w / 2, Y = y + 6 + e; g.fillStyle = `rgb(${C})`; g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, e, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(X - e * .14, Y - e * .62, e * .28, e * .72, e * .14); g.fill(); g.beginPath(); g.arc(X, Y + e * .46, e * .17, 0, TAU); g.fill(); }
    if (o.zone) for (const [l, x] of o.zone) { const a = F.x + x * cw, b = F.y + l * lh, q = .5 + Math.sin(t * 5) * .16, on = o.cur && o.cur[0] === l && o.cur[1] === x; g.beginPath(); g.roundRect(a + 3, b + 4, cw - 6, lh - 8, [9, 6, 11, 7]); g.fillStyle = `rgba(255,250,240,${(on ? .3 : .1) + q * .6})`; g.fill(); g.strokeStyle = TEAM[0]; g.lineWidth = on ? 5 : 2.6; g.stroke(); }
  }

  // The arena: wooden rows full of spectators, with pennants above.
  function stand(b, W, top, S) {
    const h = Math.min(S * .34, top * .62), R = Math.max(4.5, h * .15), wood = [28, 38, 52], y0 = top - h; b.light(y0, top);
    for (let row = 0; row < 3; row++) {
      const y = y0 + h * (.3 + row * .27); for (let i = 0, n = Math.ceil(W / (R * 2.5)) + 1; i < n; i++) { const x = (i + (row % 2) * .5 + jit(i + row * 31, .14)) * R * 2.5 - R, H = [[24, 46, 48], [36, 30, 78], [212, 26, 56], [96, 30, 46], [346, 40, 62], [262, 24, 58]][Math.floor(rnd(i * 3 + row * 17) * 6)], k = R * (.86 + rnd(i + row * 9) * .3), up = rnd(i * 7 + row) * R * .4;
        b.wash(`M${x - k} ${y + k} Q${x - k * 1.1} ${y - k * 1.1 - up} ${x} ${y - k * 1.15 - up} Q${x + k * 1.1} ${y - k * 1.1 - up} ${x + k} ${y + k} Z`, H, { line: .8, rim: .3 }); if (i % 3) b.wash(`M${x - k * .8} ${y - k * .8 - up} l${k * .15} ${-k * .75} l${k * .5} ${k * .45} Z M${x + k * .8} ${y - k * .8 - up} l${-k * .15} ${-k * .75} l${-k * .5} ${k * .45} Z`, H, { line: .7, rim: 0 }); b.ink(`M${x - k * .38} ${y - k * .35 - up} a${k * .13} ${k * .15} 0 1 0 .1 0 Z M${x + k * .34} ${y - k * .35 - up} a${k * .13} ${k * .15} 0 1 0 .1 0 Z`); }
      b.wash(`M-9 ${y + R * .55} Q${W * .5} ${y + R * .3} ${W + 9} ${y + R * .6} V${y + h * .27} H-9 Z`, wood, { line: 1.1, dl: row * 3 }).strokes(Array.from({ length: Math.ceil(W / 46) + 1 }, (_, i) => `M${i * 46 + jit(i + row, 9)} ${y} v${h * .4}`).join(' '), hsl(wood, -20), 1, .5);
    }
    const n = Math.max(6, Math.round(W / 34)), sag = x => y0 - h * .1 + Math.sin(x / W * Math.PI * Math.max(2, Math.round(W / 260))) ** 2 * h * .3; let d = `M-9 ${sag(0)} `; for (let i = 0; i <= 40; i++) d += `L${W * i / 40} ${sag(W * i / 40)} `; b.ln(d, 1.4, .9);
    for (let i = 0; i < n; i++) { const x = W * (i + .5) / n, y = sag(x), w = W / n * .34; b.wash(`M${x - w} ${sag(x - w)} L${x + w} ${sag(x + w)} L${x} ${y + w * 2} Z`, [[218, 56, 56], [44, 82, 62], [346, 56, 58], [150, 36, 48]][i % 4], { line: 1 }); }
  }
  // A giant stands behind its own creatures at the right edge and looks down the lanes.
  function giant(g, F, t, c, hop) {
    const s = Math.min(F.h * .74, F.w * .62), x = F.x + F.w + s * .17, y = F.y + F.h * .86 - Math.sin(hop * Math.PI) * s * .16; g.save(); g.beginPath(); g.rect(0, 0, F.x + F.w + Math.max(17, F.w * .036) + 400, 9999); g.clip(); g.globalAlpha = .7;      // pale like something far away, so the small ones in front stay readable
    creature(g, c, x, y, s, { t: t || .01, flip: true, mood: true, big: true, lean: hop ? Math.sin(hop * Math.PI) * -.1 : 0 }); g.restore();
  }
  // A few flakes, sparks or gusts drifting by. Nothing depends on them.
  function weather(g, W, H, t, land, top = 0) {
    if (!t) return; use(land); const n = Math.min(46, Math.round(W * H / 14000)); g.save();
    for (let i = 0; i < n; i++) {
      const a = rnd(i * 3.1), b = rnd(i * 7.3 + 1), v = .5 + rnd(i * 5.7);
      if (bio === 'ice') { const x = ((a + Math.sin(t * .5 + i) * .02 + t * .01) % 1) * W, y = top + ((b + t * .045 * v) % 1) * (H - top); g.globalAlpha = .9; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 1.2 + v * 1.6, 0, TAU); g.fill(); }
      else if (bio === 'night') { if (i % 2) continue; const x = (a + Math.sin(t * .3 * v + i) * .04) * W, y = top + (b + Math.cos(t * .37 * v + i * 2) * .04) * (H - top), q = .5 + Math.sin(t * 2.2 * v + i * 3) * .5; g.globalAlpha = q * .9; g.fillStyle = '#e9ff9a'; g.beginPath(); g.arc(x, y, 1.9, 0, TAU); g.fill(); g.globalAlpha = q * .22; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
      else if (bio === 'storm') { if (i % 3) continue; const x = W * 1.2 - ((a + t * .34 * v) % 1) * W * 1.5, y = top + b * (H - top); g.globalAlpha = .5; g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 18, y - 7, x + 36, y + 6, x + 62, y - 1); g.stroke(); }
      else if (bio === 'moor') { if (i % 5) continue; const x = ((a + t * .012 * v) % 1.3 - .15) * W, y = top + b * (H - top), R = 70 + v * 60, q = g.createRadialGradient(x, y, 4, x, y, R); q.addColorStop(0, 'rgba(240,242,226,.26)'); q.addColorStop(1, 'rgba(240,242,226,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
      else if (bio === 'scree') { if (i % 3) continue; const x = ((a + t * .02 * v) % 1) * W, y = top + b * (H - top); g.globalAlpha = .35; g.fillStyle = '#fff3df'; g.beginPath(); g.arc(x, y, 1.6 + v, 0, TAU); g.fill(); }
    } g.restore();
  }
  // the land as a small picture, for the start of a region
  function scene(g, W, H, land) {
    use(land); const z = Math.min(3, px(g)), p = keep(['scene', bio, W, H, z].join(), () => {
      const b = sheet(W + 12, H + 12, z, 6, 6), y = H * .66, S = H * 1.05; vista(b, W, y, S); for (let i = 0; i < 9; i++) if (rnd(i * 7 + 1) < K.trees) pineOn(b, W * (i + .5 + jit(i, .3)) / 9, y + 5 + rnd(i) * 7, H * (.26 + rnd(i * 5) * .14), near2(K.pine, i), i);
      b.light(y, H).wash(`M-9 ${H + 9} V${y + 4} Q${W * .4} ${y - 4} ${W + 9} ${y + 6} V${H + 9} Z`, K.lane[0], { line: 1.2 }); for (let i = 0; i < 34; i++) { const a = rnd(i * 3.3) * W, c = y + 13 + rnd(i * 5.1) * (H - y - 8); if (i % 3) tuft(b, a, c, 7, hsl(K.tuft, 0, 0, 0, .7)); else deco(b, a, c, 5, i, i % 2); } return finish(b, { amp: 1.4, seed: 6 });
    }); g.drawImage(p, -6, -6, W + 12, H + 12);
  }
  // a place on the map, seen from close by: for the page on which something is decided there
  function closeup(g, W, H, land, what, c) { scene(g, W, H, land); use(land); const z = Math.min(3.25, px(g) * 2), R = H * (what === 'mark' ? .27 : .4), x = W * .5, y = H * (what === 'mark' ? .74 : .72); if (what === 'mark') { mark(R, z)(g, x, y); lively(g, x, y, R, 3); } else { house(what, '', R, z)(g, x, y); if (what === 'stray' && c) creature(g, c, x, y + R * .4, R * 1.150, { noShadow: true, flip: true }); } }
  // a rock on its way down the lane
  function rock(g, x, y, R, a) {
    const z = step(px(g) * R / 30), p = keep('rock' + z, () => { const b = sheet(70, 70, z, 35, 35).light(-30, 30); b.wash('M-28 6 L-25 -14 L-10 -28 L10 -27 L27 -12 L29 8 L16 26 L-8 29 L-24 20 Z', [22, 20, 60], { line: 1.6 }).shade('M-30 8 Q0 20 32 -4 L30 32 L-30 32 Z', .36).lift('M-20 -12 L-8 -24 L6 -23 L-6 -12 Z', .4).ln('M-10 -8 L2 2 L-4 14 M10 -14 L16 -2', 1.2, .6); return finish(b, { halo: 1.2 }); });
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(p, -35 * R / 30, -35 * R / 30, 70 * R / 30, 70 * R / 30); g.restore();
  }

  /* ---------- map ---------- */
  /* Where every tile is. A map that would get too small to tap keeps the size `least` and is moved under the window instead:
     at(i) is its place on the whole map, xy(i) on the screen, cam how far it has been moved. */
  function layout(rect, flip, least = 0, top = 0) {
    const { COLS, ROWS } = Logic, long = (ROWS - 1) * 1.5 + 2.4, wide = (COLS + .5) * Math.sqrt(3);
    const r = Math.max(least, Math.min((flip ? rect.w : rect.h) / long, (flip ? rect.h : rect.w) / wide)), sq = Math.sqrt(3) * r;
    const a0 = (COLS + .5) * sq, b0 = (ROWS - 1) * 1.5 * r + 2 * r, w = flip ? b0 : a0, h = flip ? a0 : b0, ox = rect.x + (rect.w - w) / 2, oy = rect.y + (rect.h - h) / 2;
    const at = i => { const c = i % COLS, w2 = Math.floor(i / COLS), a = sq / 2 + c * sq + (w2 % 2 ? sq / 2 : 0), q = r + w2 * 1.5 * r; return flip ? [h2 - q, a] : [a, q]; }, h2 = b0;
    const L = { r, flip, rect, w, h, ox, oy, at, cam: { x: 0, y: 0 }, xy: i => { const [x, y] = at(i); return [ox + L.cam.x + x, oy + L.cam.y + y]; }, to: (x, y) => [ox + L.cam.x + x, oy + L.cam.y + y] };
    const over = [Math.max(0, (w - rect.w) / 2), Math.max(0, (h - rect.h) / 2)]; L.moves = over[0] > 1 || over[1] > 1; const pad = L.moves ? r * .7 : 0;
    L.clamp = c => ({ x: Math.max(-over[0] - (over[0] ? pad : 0), Math.min(over[0] + (over[0] ? pad : 0), c.x)), y: Math.max(-over[1] - (over[1] ? pad : 0), Math.min(over[1] + (over[1] ? pad + top : 0), c.y)) });
    L.centre = i => { const [x, y] = at(i); return L.clamp({ x: rect.x + rect.w / 2 - ox - x, y: rect.y + rect.h / 2 - oy - y }); }; return L;
  }
  const hexPath = (g, x, y, r, flip) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (flip ? 0 : Math.PI / 6); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
  function tile(ty, own, v, r, flip, z) {
    return keep(['tile', bio, ty, own, v, r.toFixed(1), flip, z].join(), () => {
      const R = r * 1.2, b = sheet(R * 2, R * 2, z, R, R).light(-r, r), n = v * 40 + ty.length * 9 + own * 7; let d = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (flip ? 0 : Math.PI / 6), q = r * (.965 + jit(n + i, .022)); d += `${i ? 'L' : 'M'}${Math.cos(a) * q} ${Math.sin(a) * q} `; }
      const H = K[ty]; b.wash(d + 'Z', H, { line: Math.max(.7, r * .028), rim: .5 }); if (own >= 0) b.glaze(d + 'Z', own ? 'rgb(238,150,176)' : 'rgb(140,172,232)', ty === 'lake' ? .34 : .56);
      if (ty === 'lake') { b.g.strokeStyle = 'rgba(255,255,255,.85)'; b.g.lineWidth = r * .06; for (let q = 0; q < 4; q++) { const x = -r * .4 + rnd(n + q) * r * .7, y = -r * .45 + q * r * .3; b.g.stroke(new Path2D(`M${x - r * .24} ${y} q${r * .12} ${-r * .12} ${r * .24} 0 t${r * .24} 0`)); } b.ln(`M${-r * .5} ${r * .52} q${r * .2} ${-r * .1} ${r * .4} 0`, 1, .4); }
      else for (let q = 0; q < 6; q++) { const a = rnd(n + q * 3) * TAU, e = r * (.2 + rnd(n + q) * .52), x = Math.cos(a) * e, y = Math.sin(a) * e; if (own >= 0 && q < 4 && ty !== 'peak') bloom(b, x, y, r * .13, own); else if (q === 5 && ty === 'meadow' && bio !== 'alp') deco(b, x, y, r * .13, n); else tuft(b, x, y, r * .2, hsl(bio === 'alp' ? [H[0] + 8, 40, 38] : K.tuft, 0, 0, 0, .65)); }
      return finish(b, { amp: Math.min(1.2, r * .03), seed: n });
    });
  }
  function prop(key, r, z, w, h, ox, oy, f, halo = 1.1) { const k = r / 30, zz = step(z * k); const c = keep(['prop', key, zz].join(), () => { const b = sheet(w, h, zz, ox, oy).light(-oy, h - oy); f(b); return finish(b, { halo, amp: .9, seed: key.length * 5 }); }); return (g, x, y) => g.drawImage(c, x - ox * k, y - oy * k, w * k, h * k); }
  const FLAG = [[218, 60, 54], [342, 60, 56], [40, 30, 84]];
  const pennon = (b, x, y, h, T) => b.ln(`M${x} ${y} V${y - h}`, 1.6, 1).wash(`M${x} ${y - h} Q${x + h * .3} ${y - h * 1.1} ${x + h * .62} ${y - h * .92} L${x + h * .48} ${y - h * .76} L${x + h * .64} ${y - h * .58} Q${x + h * .3} ${y - h * .66} ${x} ${y - h * .52} Z`, T, { line: 1 });
  const DARK = [230, 26, 34], LIT = [46, 94, 66], STONE = {
    alp: { wall: [34, 22, 82], glass: DARK, spire: 0 },
    ice: { wall: [202, 42, 86], glass: [214, 50, 52], spire: 9, front: b => { for (const [x, l] of [[-27, 7], [-23, 10], [-18, 6], [-13, 8], [14, 7], [18, 10], [23, 7], [27, 9]]) b.wash(`M${x - 1.700} -13 L${x} ${-13 + l} L${x + 1.700} -13 Z`, [196, 60, 90], { line: .7, rim: .2 }); b.wash('M-33 19 L-30 7 L-26 13 L-24 20 Z M25 20 L28 10 L31 5 L34 19 Z', [198, 62, 82], { line: 1 }); } },
    moor: { wall: [28, 34, 48], glass: LIT, spire: -3, behind: b => { b.ln('M-31 18 V-4 M-27 19 V-8 M31 18 V-4 M27 19 V-7', 3, .9); }, front: b => { b.strokes('M-26 -8 V14 M-22 -10 V14 M-17 -8 V14 M17 -8 V14 M22 -10 V14 M26 -8 V14 M-10 -6 V14 M10 -6 V14', hsl([28, 34, 28]), 1.2, .6); for (const [x, y, r] of [[-24, 16, 5], [-14, 18, 4], [20, 17, 5], [27, 16, 4]]) b.dot(x, y, r, [92, 34, 38], { line: .8, ry: r * .6 }); } },
    night: { wall: [252, 24, 46], glass: LIT, spire: 7, front: b => { b.wash('M-14 -1 q2 -3 4 0 v4 h-4 Z M10 -1 q2 -3 4 0 v4 h-4 Z', LIT, { line: .9 }); b.g.fillStyle = 'rgba(255,226,130,.32)'; for (const [x, y] of [[-20, -5], [20, -5], [-12, 1], [12, 1]]) { b.g.beginPath(); b.g.arc(x, y, 7, 0, TAU); b.g.fill(); } } },
    storm: { wall: [214, 12, 60], glass: DARK, spire: 2, behind: (b, T) => { pennon(b, -26, -14, 26, T); pennon(b, 24, -14, 26, T); }, front: b => b.strokes('M-24 -6 h8 M-24 2 h8 M-24 10 h8 M16 -6 h8 M16 2 h8 M16 10 h8', hsl([214, 14, 38]), 1.4, .5) },
    scree: { wall: [28, 46, 66], glass: DARK, spire: -7, front: b => { b.strokes('M-27 -4 h14 M-27 6 h14 M13 -4 h14 M13 6 h14 M-10 -2 h20', hsl([24, 44, 44]), 1.2, .6); b.wash('M-32 20 L-30 12 L-23 11 L-20 20 Z M21 20 L23 12 L30 11 L33 20 Z', [22, 20, 58], { line: 1 }); } },
  };
  const PROPS = {
    /* events */
    trader(b) {
      const C = [38, 50, 88], R = [352, 58, 54], W = [26, 46, 42]; b.ln('M17 8 L29 12 M-19 8 V13', 2, .9).wash('M-21 11 V0 H18 V11 Z', W).strokes('M-21 4 H18 M-21 8 H18', hsl(W, -18), 1, .7); b.wash('M-22 1 Q-23 -22 -2 -23 Q19 -22 19 1 Z', C); for (const x of [-15, -4, 7]) b.glaze(`M${x - 3} 3 Q${x - 4} -22 ${x + (x + 2) * -.1} -25 h5 Q${x + 4} -20 ${x + 4} 3 Z`, hsl(R), .85); b.shade('M4 -24 H22 V3 H6 Q12 -10 4 -24 Z', .22).wash('M-13 1 Q-13 -13 -2 -14 Q8 -13 8 1 Z', [24, 30, 26]);
      b.dot(-7, -2, 3.400, [44, 84, 58], { line: .9 }).dot(0, -1.500, 3.200, [96, 42, 50], { line: .9 }).dot(4.500, -3, 2.400, [200, 60, 66], { line: .8 }); for (const x of [-12, 9]) { b.dot(x, 13, 6.500, W, { line: 1.4 }).dot(x, 13, 2, [44, 60, 60], { line: .8 }).ln(`M${x} 7 V19 M${x - 6} 13 H${x + 6} M${x - 4} 9 l8 8 M${x + 4} 9 l-8 8`, .9, .7); } b.ln('M19 -2 V-9', 1.3).wash('M16.500 -9 h5 l1 7 h-7 Z', LIT, { line: 1 });
    },
    shrine(b) {
      const S = [34, 18, 78]; b.wash('M-13 18 L-9 11 H9 L13 18 Q0 21 -13 18 Z', S).wash('M-6 12 V-7 H6 V12 Z', S).shade('M1 -8 H8 V14 H1 Z', .3).wash('M-12 -6 V-22 H12 V-6 Q0 -4 -12 -6 Z', S).shade('M4 -23 H14 V-4 H4 Z', .28).wash('M-7 -8 V-15 Q0 -23 7 -15 V-8 Z', [30, 40, 26]); b.g.fillStyle = 'rgba(255,214,110,.75)'; b.g.beginPath(); b.g.arc(0, -12, 5.500, 0, TAU); b.g.fill();
      b.wash('M-1.500 -8 V-12 H1.500 V-8 Z', [44, 50, 92], { line: .8 }).wash('M0 -18 Q2.600 -14.500 0 -12 Q-2.600 -14.500 0 -18 Z', [38, 96, 62], { line: .7 }).wash('M-17 -20 L0 -36 L17 -20 Q0 -16 -17 -20 Z', [22, 46, 44]).strokes('M-10 -23 q3 3 6 0 t6 0 t6 0 M-5 -28 q3 3 5 0 t5 0', hsl([22, 46, 28]), 1, .6).wash('M0 -44 L2 -39.500 L6.500 -39 L3 -36 L4 -31.500 L0 -34 L-4 -31.500 L-3 -36 L-6.500 -39 L-2 -39.500 Z', [46, 90, 64], { line: 1 }); for (const [x, y, t] of [[-13, 15, 0], [-17, 18, 1], [14, 15, 1], [18, 18, 0]]) bloom(b, x, y, 3.600, t);
    },
    slide(b) {
      const N = [208, 26, 93]; b.wash('M4 4 L9 -10 L22 -5 L18 9 Z', [26, 50, 44]).strokes('M7 -4 L20 1', hsl([26, 50, 28]), 1.2, .7).wash('M11 -7 l5 2 l-3 8 l-5 -2 Z', [44, 60, 58], { line: .9 }); b.wash('M-27 17 Q-25 2 -14 0 Q-8 -12 2 -5 Q8 -2 9 3 Q22 2 27 17 Q0 22 -27 17 Z', N).shade('M-28 12 Q0 22 28 10 V24 H-28 Z', .3).lift('M-20 6 Q-12 -4 -4 -5 Q-10 0 -16 8 Z', .8); for (const [x, y, r] of [[-17, 13, 5], [16, 14, 4.500], [-3, 9, 3.600], [6, 15, 3]]) b.wash(`M${x - r} ${y + r * .6} L${x - r * .7} ${y - r * .6} L${x + r * .2} ${y - r} L${x + r} ${y} L${x + r * .7} ${y + r * .7} Z`, [24, 14, 58], { line: 1 });
      b.ln('M-22 -14 L-12 6', 2, .95).wash('M-26 -22 Q-20 -25 -18 -20 L-17 -12 L-24 -10 Z', [214, 14, 62], { line: 1.1 });
    },
    stray(b) { for (const [x, y, s] of [[-19, 16, 13], [-11, 18, 10], [18, 17, 13], [11, 19, 9]]) tuft(b, x, y, s, hsl(K.tuft, -4)); b.wash('M-24 18 Q0 10 24 18 Q0 24 -24 18 Z', [84, 34, 46], { line: 0, rim: .2 }); },
    feast(b) {
      const W = [28, 44, 46]; b.wash('M-1.800 18 V-30 H1.800 V18 Z', W).ln('M-24 -8 Q-12 -14 0 -28 Q12 -14 24 -8', 1.1, .8); for (const [x, y, h] of [[-19, -10, 352], [-12, -15, 44], [-6, -21, 214], [6, -21, 150], [12, -15, 352], [19, -10, 44]]) b.wash(`M${x - 2.800} ${y} h5.600 l-2.800 6.500 Z`, [h, 62, 56], { line: .8 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.dot(Math.cos(a) * 5.500, -31 + Math.sin(a) * 5.500, 2.700, i % 2 ? [104, 40, 42] : [[352, 62, 60], [46, 90, 66], [222, 60, 64]][(i >> 1) % 3], { line: .8 }); }
      b.wash('M-22 7 L-19 3 H19 L22 7 Z', [30, 44, 60]).ln('M-17 7 V18 M17 7 V18', 2.200, .9).wash('M-14 3 Q-14 -4 -6 -4 Q1 -4 1 3 Z', [46, 84, 64], { line: 1.1 }).glaze('M-6 -4 L-3 3 H1 Q1 -3 -6 -4 Z', '#fff3c4', .9).wash('M7 3 V-4 H13 V3 Z', [204, 30, 74], { line: 1 }).ln('M13 -2 q4 0 0 4', 1.200, .9);
    },
    ruin(b) {
      const S = [36, 16, 76], col = (x, h, w) => { b.wash(`M${x - w} 17 V${17 - h} l${w * .5} -3 l${w * .6} 3 l${w * .5} -2 l${w * .4} 2 V17 Z`, S).shade(`M${x + 1} ${14 - h} H${x + w + 2} V19 H${x + 1} Z`, .3).strokes(`M${x - w * .45} ${19 - h} V15 M${x + w * .2} ${19 - h} V15`, hsl(S, -20), 1, .5).wash(`M${x - w - 2} 18 V14 H${x + w + 2} V18 Z`, S, { line: 1.1 }); };
      col(-17, 32, 5); col(1, 20, 5); col(18, 27, 5); b.wash('M-24 -15 L-9 -19 L-8 -14 L-23 -10 Z', S).shade('M-24 -11 L-8 -15 V-12 L-23 -8 Z', .3); b.tf(8, 15, -.25, 1, 1, () => b.wash('M-8 -4 H8 V3 H-8 Z', S).ln('M-4 -4 V3 M3 -4 V3', .8, .5)); b.wash('M-20 -8 Q-26 -2 -21 6 Q-25 11 -18 15 Q-14 8 -17 3 Q-13 -3 -16 -9 Z', [110, 36, 40], { line: .9 }).wash('M20 -6 Q26 1 21 8 Q17 4 18 -2 Z', [110, 36, 44], { line: .9 });
    },
    trail(b) {
      const G = [K.pine[0], K.pine[1], Math.max(16, K.pine[2] - 8)]; b.wash('M-6 12 Q-14 4 -7 -4 Q-9 -16 4 -18 Q16 -24 21 -10 Q31 -4 25 6 Q24 15 9 14 Z', G).shade('M-8 8 Q10 18 28 2 V18 H-8 Z', .34).strokes('M-2 -6 l-2 5 M6 -12 l-2 5 M14 -13 l1 5 M20 -4 l1 5 M10 8 l-2 4', hsl(G, -14), 1.200, .6).wash('M1 4 Q2 -7 11 -7 Q20 -6 19 5 Q10 9 1 4 Z', [250, 30, 14], { line: 0 }); b.g.fillStyle = 'rgba(255,220,90,.35)'; for (const x of [7, 14]) { b.g.beginPath(); b.g.arc(x, -1, 4, 0, TAU); b.g.fill(); } for (const x of [7, 14]) b.wash(`M${x - 2.600} -1 Q${x} -4 ${x + 2.600} -1 Q${x} 1.500 ${x - 2.600} -1 Z`, LIT, { line: 0, rim: 0 }).ink(`M${x} -2.500 q1 1.500 0 3 q-1 -1.500 0 -3 Z`);
      for (const [x, y, s] of [[-10, 15, 1], [-18, 10, .9], [-22, 17, 1]]) { b.dot(x, y, 2.800 * s, [30, 30, 28], { line: 0, ry: 2.200 * s }); for (const d of [-2.800, 0, 2.800]) b.dot(x + d * s, y - 3.400 * s - (d ? 0 : 1), 1.100 * s, [30, 30, 28], { line: 0 }); }
    },
    hermit(b) {
      const W = [28, 34, 56]; b.wash('M-15 17 V0 Q0 -5 15 0 V17 Q0 21 -15 17 Z', W).shade('M4 -4 H18 V20 H4 Z', .28).strokes('M-12 5 H12 M-12 10 H12 M-9 15 H10', hsl(W, -18), 1, .5).wash('M-23 4 Q-14 -20 2 -26 Q15 -18 23 4 Q12 -2 0 -1 Q-12 -2 -23 4 Z', [44, 42, 56]).shade('M2 -26 Q16 -18 24 5 Q14 -2 4 -1 Q10 -12 2 -26 Z', .32).strokes('M-16 -4 Q-8 -16 0 -22 M-8 -3 Q-4 -14 2 -22 M4 -3 Q5 -14 3 -22 M12 -4 Q9 -14 4 -21', hsl([40, 40, 34]), 1.200, .6).wash('M-5 18 V8 Q0 2 5 8 V18 Z', [36, 60, 30]).wash('M8 5 h5 v5 h-5 Z', LIT, { line: 1 }).ln('M-20 18 V-4 Q-19 -9 -15 -7', 2, .95); b.dot(-16.500, -4, 2, LIT, { line: .8 }); b.wash('M4 -26 V-31 H9 V-23 Z', [24, 16, 60], { line: 1 });
    },
    forest: (b, v) => [[-13, -4, 27], [12, -6, 29], [-1, 8, 33], [16, 11, 24], [-17, 12, 25]].forEach(([x, y, s], i) => pineOn(b, x + jit(v * 9 + i, 3), y, s * (.92 + rnd(v + i) * .2), near2(K.pine, i * 3 + v), i + v * 6)),
    peak: (b, v) => { const sn = bio !== 'moor' && bio !== 'scree'; peakOn(b, 9, 16, 19, 27, [K.rock[0] - 4, K.rock[1], K.rock[2] + 6], v + 4, sn); peakOn(b, -4, 17, 25, 43 + v * 4, K.rock, v + 9, sn); },
    castle(b, own) {
      const Y = STONE[bio], S = Y.wall, T = FLAG[own], R = [T[0], T[1], T[2]], W = Y.glass, up = Y.spire; if (Y.behind) Y.behind(b, T); b.wash('M-20 17 V-10 H20 V17 Q0 21 -20 17 Z', S).shade('M4 -12 H24 V22 H4 Z', .28).ln('M-15 -3 h5 M-6 2 h5 M8 -2 h5 M-14 8 h4 M10 9 h5 M6 4 h4', .9, .5);
      for (const x of [-20, 20]) b.wash(`M${x - 8} 17 V-15 H${x + 8} V17 Q${x} 20 ${x - 8} 17 Z`, S).shade(`M${x + 1} -16 H${x + 9} V20 H${x + 1} Z`, .3).wash(`M${x - 11} -14 L${x} ${-37 - up} L${x + 11} -14 Q${x} -10 ${x - 11} -14 Z`, R).shade(`M${x + 1} ${-38 - up} L${x + 13} -12 H${x + 2} Z`, .32).strokes(`M${x - 6} -18 q3 3 6 0 t6 0 M${x - 4} -24 q2 2 4 0 t4 0`, hsl(R, -20), .9, .6).wash(`M${x - 2.500} -7 q2.500 -4 5 0 v6 h-5 Z`, W, { line: 1 }).ln(`M${x - 5} 4 h4 M${x + 1} 9 h4`, .8, .5);
      b.wash('M-10 -8 V-20 H-6 V-17 H-2 V-20 H2 V-17 H6 V-20 H10 V-8 Z', S).wash('M-7 18 V6 Q0 -3 7 6 V18 Z', [24, 40, 34]).ln('M0 2 V18 M-7 10 H7', 1, .7); pennon(b, 0, -18, 19, T); if (Y.front) Y.front(b);
    },
    fort(b, own) { const S = STONE[bio].wall, T = FLAG[own]; b.wash('M-12 17 L-9 -13 H9 L12 17 Q0 21 -12 17 Z', S).shade('M2 -14 H12 L16 20 H3 Z', .3).ln('M-8 -5 h5 M2 -1 h5 M-9 6 h5 M1 9 h6 M-4 1 h4', .9, .5).wash('M-14 -11 L-14 -17 H-9 V-14 H-4 V-17 H4 V-14 H9 V-17 H14 V-11 Q0 -7 -14 -11 Z', S).wash('M-12 -17 L0 -38 L12 -17 Q0 -13 -12 -17 Z', T).shade('M1 -39 L15 -15 H2 Z', .32).strokes('M-6 -21 q3 3 6 0 t6 0 M-4 -27 q2 2 4 0 t4 0', hsl(T, -20), .9, .6).wash('M-3.500 17 V9 Q0 4 3.500 9 V18 Z', [24, 40, 34]).wash('M-2.500 -4 q2.500 -4 5 0 v5 h-5 Z', STONE[bio].glass, { line: 1 }); },
    pasture(b, own) {
      const W = [26, 42, 46], T = own < 0 ? [30, 16, 62] : FLAG[own]; b.wash('M-18 15 V-1 L-4 -13 L10 -1 V15 Z', W).strokes('M-18 3 H10 M-18 7 H10 M-18 11 H10', hsl(W, -18), 1, .7).shade('M-2 -14 H14 V18 H-2 Z', .26).wash('M-23 2 L-4 -17 L15 2 L11 6 L-4 -9 L-19 6 Z', T).ln('M-15 -4 l3 3 M-10 -9 l3 3 M2 -9 l-3 3 M8 -4 l-3 3', .9, .6);
      for (const [x, y] of [[-14, -5], [-7, -12], [4, -9], [9, -3]]) b.dot(x, y, 1.8, [220, 8, 64], { line: .8 }); b.wash('M-9 15 V5 H0 V15 Z', [22, 44, 28]).wash('M3 5 h5 v5 h-5 Z', [48, 80, 72], { line: 1 }); b.wash('M10 16 Q9 3 18 1 Q27 3 26 16 Q18 19 10 16 Z', [46, 78, 64]).strokes('M13 14 Q14 7 17 3 M17 15 Q18 8 18 3 M22 14 Q22 7 19 3 M11 10 H25', hsl([38, 70, 40]), 1, .7); if (own >= 0) pennon(b, -4, -14, 17, T);
    },
    camp(b) {
      const C = [38, 48, 80]; b.wash('M-28 18 L-5 -21 L19 18 Q-4 23 -28 18 Z', C).shade('M-4 -22 L22 20 H4 Z', .28).strokes('M-22 12 L-8 -11 M-15 15 L-6 -6 M4 -3 L13 13', hsl(C, -16), 1, .5).wash('M-14 19.500 L-5 -8 L3 20 Q-6 21.500 -14 19.500 Z', [26, 38, 28]).wash('M-5 -8 L-14 19.500 L-18 19 Z', [38, 40, 88], { line: 1.100 }).ln('M-5 -21 L-9 -28 M-5 -21 L-1 -28 M-28 18 l-4 2 M19 18 l3 2', 1.800, .95); pennon(b, -5, -20, 17, FLAG[0]);
      b.wash('M17 21 L31 17 L32 20 L18 24 Z M18 17 L32 21 L31 24 L17 20 Z', [24, 40, 40], { line: 1.100 }).wash('M18 17 Q16 9 23 1 Q24 6 28 8 Q33 13 30 18 Q24 21 18 17 Z', [18, 88, 58], { line: 1.200 }).wash('M21 17 Q20 12 24 8 Q28 12 27 17 Q24 19 21 17 Z', [46, 94, 66], { line: 0 });
    },
    beast(b) {
      const S = [K.rock[0], Math.max(10, K.rock[1]), Math.min(66, K.rock[2])]; b.wash('M-37 21 Q-42 2 -31 -12 Q-27 -27 -10 -31 Q4 -37 18 -28 Q32 -22 35 -4 Q41 10 36 21 Q0 28 -37 21 Z', S).shade('M12 -32 Q32 -24 36 -4 Q42 12 37 23 H16 Q26 -8 12 -32 Z', .3).strokes('M-28 -10 l-5 12 M-20 -24 l-6 8 M26 -14 l6 12 M30 4 l3 10 M4 -31 l5 5', hsl(S, -20), 1.300, .55).glaze('M-31 -12 Q-27 -27 -10 -31 Q4 -37 18 -28 Q4 -30 -8 -25 Q-20 -22 -25 -10 Z', bio === 'ice' || bio === 'scree' ? '#ffffff' : hsl([98, 38, 52]), .75);
      b.wash('M-22 22 Q-27 -12 -2 -19 Q23 -13 21 22 Q0 26 -22 22 Z', [262, 24, 20]).glaze('M-14 23 Q-16 0 -1 -7 Q14 0 13 23 Z', hsl([266, 30, 34]), .5); for (const [x, y, a, k] of [[-31, 21, -.3, .8], [29, 22, .35, .75], [20, 25, -.1, .6]]) b.tf(x, y, a, k, k, () => b.wash('M-10 -2 Q-13 -6 -9.500 -7 Q-7 -7 -6.500 -3.500 H6.500 Q7 -7 9.500 -7 Q13 -6 10 -2 Q13 2 9.500 3 Q7 3 6.500 -.5 H-6.500 Q-7 3 -9.500 3 Q-13 2 -10 -2 Z', [44, 30, 92], { line: 1.300 }));
    },
    nest(b, rest) {
      const W = [28, 40, 44]; b.wash('M-23 7 Q-20 -2 0 -2 Q20 -2 23 7 Q22 19 0 20 Q-22 19 -23 7 Z', [28, 38, 34]);
      if (!rest) [[-9, 6, 8.500, [200, 46, 80]], [9, 6, 8.500, [26, 60, 80]], [0, 4, 10, [96, 40, 78]]].forEach(([x, y, r, H]) => b.wash(`M${x - r * .8} ${y - r * .4} Q${x - r * .7} ${y - r * 1.9} ${x} ${y - r * 1.900} Q${x + r * .7} ${y - r * 1.900} ${x + r * .8} ${y - r * .4} Q${x + r * .7} ${y + r * .7} ${x} ${y + r * .7} Q${x - r * .7} ${y + r * .7} ${x - r * .8} ${y - r * .4} Z`, H).glaze(`M${x - 3} ${y - r} a1.700 1.900 0 1 0 .1 0 M${x + 3} ${y - r * 1.400} a1.300 1.500 0 1 0 .1 0`, hsl(H, -26), .7));
      b.wash('M-26 7 L-21 9 Q0 18 21 9 L26 6 L23 12 L27 15 L20 17 Q12 23 0 22 Q-12 23 -20 17 L-28 16 L-23 12 Z', W).ln('M-24 10 Q0 21 24 10 M-20 15 Q0 22 21 14 M-14 11 l8 7 M-3 13 l7 6 M8 12 l6 6 M-10 18 l9 -4 M6 20 l10 -6 M-26 5 l-4 -4 M26 5 l5 -3 M-22 18 l-5 4', 1, .8);
    },
    spring(b) { b.wash('M-23 8 Q-22 -5 0 -6 Q22 -5 23 8 Q21 18 0 19 Q-21 18 -23 8 Z', [30, 10, 78]).ln('M-19 13 l4 -5 M-9 18 l2 -5 M4 18 l1 -5 M14 16 l-3 -5 M20 10 l-4 -2 M-21 3 l5 2', 1, .6).wash('M-16 6 Q-15 -2 0 -2 Q15 -2 16 6 Q14 13 0 13 Q-14 13 -16 6 Z', [190, 62, 66]).lift('M-10 3 q5 -3 10 0 q-5 2 -10 0 M2 8 q4 -2 8 0 q-4 2 -8 0', .8); for (const [x, y, s] of [[-17, -9, 1], [16, -9, .8], [1, -20, 1.2]]) b.wash(`M${x} ${y - 6 * s} Q${x + 5 * s} ${y} ${x} ${y + 4 * s} Q${x - 5 * s} ${y} ${x} ${y - 6 * s} Z`, [192, 66, 72], { line: 1 }).lift(`M${x - 1.500 * s} ${y - 1} a1.200 1.600 0 1 0 .1 0`, .8); },
    cache(b) { const W = [26, 50, 44]; b.wash('M-15 14 V-1 Q-15 -11 -6 -11 H7 Q16 -11 16 -1 V14 Q0 17 -15 14 Z', W).shade('M4 -12 H20 V18 H4 Z', .26).strokes('M-15 5 H16 M-15 10 H16 M-12 -6 H13', hsl(W, -18), 1, .7).ln('M-15 0 H16', 1.4).wash('M-11 -11 V14.500 h4 V-11 Z M8 -11 V15 h4 V-10 Z', [44, 40, 58], { line: 1 }).wash('M-3 -3 h7 v7 q-3.500 3 -7 0 Z', [46, 80, 62]).ink('M.5 -.5 a1.100 1.200 0 1 0 .1 0 Z'); },
  };
  // One great sight in every land.
  const MARKS = {
    alp(b) {
      const R = [K.rock[0], 14, 60]; pineOn(b, -36, 8, 38, near2(K.pine, 1), 1); b.wash('M-46 20 Q-50 -20 -32 -40 L-20 -60 L-6 -54 L6 -64 L24 -52 L36 -30 Q50 -8 46 20 Q0 28 -46 20 Z', R).shade('M10 -66 L30 -50 Q52 -20 48 24 H8 Q20 -20 10 -66 Z', .32).strokes('M-34 -26 l-6 20 M-26 -40 l-6 22 M26 -34 l8 22 M34 -14 l3 18 M-22 -8 l-6 16 M22 -4 l4 16', hsl(R, -20), 1.400, .5).glaze('M-34 -40 L-20 -62 L-6 -56 L6 -66 L26 -52 L30 -44 Q18 -52 6 -54 Q-8 -46 -20 -50 Q-28 -46 -34 -40 Z', hsl([98, 40, 50]), .9);
      b.wash('M-7 -54 Q-3 -36 -9 -12 Q-14 4 -13 14 H13 Q14 2 9 -12 Q4 -36 8 -56 Q0 -50 -7 -54 Z', [200, 60, 88], { line: 1.100 }).strokes('M-3 -48 Q-1 -20 -6 10 M2 -50 Q2 -20 1 12 M6 -46 Q4 -20 7 10', '#ffffff', 1.800, .95).wash('M-28 16 Q-24 7 0 7 Q26 7 29 16 Q22 25 0 25 Q-24 25 -28 16 Z', [198, 58, 70]).lift('M-16 14 q8 -4 16 0 q-8 3 -16 0 M4 19 q6 -3 12 0 q-6 2 -12 0', .85); for (const [x, y] of [[-18, 9], [-8, 8], [9, 8], [18, 10]]) b.dot(x, y, 4, '#ffffff', { line: 0, rim: .2 }); pineOn(b, 34, -36, 22, near2(K.pine, 4), 4); pineOn(b, 38, 18, 34, near2(K.pine, 7), 7);
    },
    ice(b) {
      const I = [200, 52, 84]; b.wash('M-46 20 Q-50 -10 -36 -30 L-26 -52 L-14 -40 L-2 -62 L12 -44 L24 -54 L34 -30 Q50 -8 46 20 Q0 28 -46 20 Z', I).shade('M2 -62 L14 -44 L26 -54 L36 -30 Q52 -6 48 24 H10 Q22 -20 2 -62 Z', .3).glaze('M-36 -30 L-26 -52 L-20 -46 L-30 -10 L-40 16 L-46 16 Q-48 -10 -36 -30 Z M-2 -62 L4 -54 L-4 -30 L-10 -36 Z', '#ffffff', .7).ln('M-26 -52 L-20 -20 L-34 6 M-2 -62 L2 -36 M24 -54 L22 -28 L36 0', 1.200, .5);
      b.wash('M-20 21 Q-24 -16 0 -24 Q24 -16 20 21 Q0 25 -20 21 Z', [222, 56, 30]).glaze('M-12 22 Q-14 -6 0 -13 Q14 -6 12 22 Z', hsl([206, 84, 62]), .55); for (const [x, l] of [[-14, 12], [-8, 17], [-2, 13], [5, 19], [11, 13], [16, 9]]) b.wash(`M${x - 2.400} ${-20 + Math.abs(x) * .55} L${x} ${-20 + Math.abs(x) * .55 + l} L${x + 2.400} ${-20 + Math.abs(x) * .55} Z`, [196, 64, 92], { line: .8, rim: .2 }); for (const [x, y, k] of [[-38, 22, 1], [36, 23, 1.200], [27, 24, .8]]) b.tf(x, y, 0, k, k, () => b.wash('M-7 0 L-5 -14 L0 -22 L5 -12 L7 0 Z', [190, 66, 78], { line: 1.100 }).glaze('M-7 0 L-5 -14 L0 -22 L-1 0 Z', '#ffffff', .55));
    },
    moor(b) {
      const W = [26, 30, 40]; b.wash('M-44 20 Q-34 8 0 8 Q36 8 44 20 Q30 28 0 28 Q-34 28 -44 20 Z', [100, 26, 40]).lift('M-28 18 q8 -3 16 0 q-8 3 -16 0 M12 22 q8 -3 16 0 q-8 3 -16 0', .4).ln('M-17 20 L-14 -4 M17 21 L13 -4 M-4 22 L-3 -4 M-16 8 L14 2', 3, .95).wash('M-24 -2 L-20 -28 L18 -31 L24 -4 Q0 2 -24 -2 Z', W).shade('M4 -32 H26 V0 H6 Z', .3).strokes('M-20 -9 L22 -11 M-19 -16 L21 -18 M-18 -23 L19 -25', hsl(W, -16), 1.200, .6);
      b.wash('M-32 -22 Q-14 -36 -8 -58 Q-2 -68 6 -64 Q0 -60 6 -52 Q18 -36 33 -26 Q14 -30 0 -28 Q-16 -28 -32 -22 Z', [340, 22, 34]).shade('M6 -52 Q18 -36 34 -25 Q16 -30 6 -29 Q8 -42 6 -52 Z', .34).strokes('M-18 -28 Q-6 -40 -2 -54 M-4 -29 Q0 -42 1 -54 M12 -30 Q8 -42 4 -52', hsl([340, 22, 20]), 1.200, .6); b.g.fillStyle = 'rgba(255,214,110,.4)'; b.g.beginPath(); b.g.arc(9, -15, 12, 0, TAU); b.g.fill(); b.wash('M4 -21 H14 V-10 H4 Z', LIT, { line: 1.200 }).ln('M9 -21 V-10 M4 -15.500 H14', 1).wash('M-14 -3 V-17 Q-9 -22 -4 -17 V-3 Z', [24, 40, 22]).ln('M-40 20 Q-41 2 -38 -8 M-36 22 Q-35 8 -36 0 M39 21 Q41 6 38 -4', 1.400, .85).dot(-38, -11, 1.800, [24, 46, 30], { line: .9, ry: 5 }).dot(38, -7, 1.800, [24, 46, 30], { line: .9, ry: 5 });
    },
    night(b) {
      for (const [x, y, k, h] of [[-26, 20, .62, 286], [27, 22, .72, 196], [2, 20, 1.120, 176]]) b.tf(x, y, x * .003, k, k, () => { b.wash('M-8 0 Q-4 -20 -7 -40 L8 -40 Q5 -20 10 0 Q0 4 -8 0 Z', [190, 24, 84]).shade('M2 -42 H12 V4 H3 Q6 -20 2 -42 Z', .28).strokes('M-3 -36 V-4 M2 -36 V-6', hsl([190, 24, 62]), 1.100, .6).wash('M-20 -37 Q0 -27 22 -38 Q12 -46 0 -45 Q-12 -45 -20 -37 Z', [h, 40, 86], { line: 1.100 }).wash('M-30 -37 Q-30 -66 0 -70 Q31 -66 32 -38 Q16 -46 0 -45 Q-16 -45 -30 -37 Z', [h, 62, 62]).shade('M-32 -40 Q0 -54 34 -40 L34 -30 H-32 Z', .28).lift('M-20 -52 Q-14 -64 0 -65 Q-10 -60 -15 -50 Z', .6); b.into(() => { b.g.fillStyle = 'rgba(235,255,250,.92)'; for (const [p, q, r] of [[-14, -52, 5], [6, -60, 4.600], [18, -49, 5.200], [-2, -49, 3.200], [-24, -43, 3]]) { b.g.beginPath(); b.g.ellipse(p, q, r, r * .8, 0, 0, 7); b.g.fill(); } }); }); for (const [x, k] of [[-12, 1], [15, .8], [38, 1.100], [-41, .9]]) b.tf(x, 26, 0, k, k, () => b.wash('M-1.500 0 V-6 H1.500 V0 Z', [190, 24, 84], { line: .8 }).wash('M-5.500 -5 Q-5 -12 0 -12 Q5 -12 5.500 -5 Z', [176, 62, 70], { line: .9 }));
    },
    storm(b) {
      const S = [34, 18, 76]; b.wash('M-40 22 Q-20 8 6 10 Q32 10 42 22 Q0 30 -40 22 Z', [78, 34, 54]).wash('M-19 18 L-12 -36 H12 L19 18 Q0 23 -19 18 Z', S).shade('M2 -37 H14 L22 21 H4 Z', .32).ln('M-12 -20 h6 M2 -10 h7 M-14 -2 h6 M5 4 h7 M-9 8 h6', 1, .5).wash('M-16 -34 Q-13 -54 0 -57 Q13 -54 16 -34 Q0 -29 -16 -34 Z', [18, 40, 40]).strokes('M-11 -38 Q-8 -48 -2 -53 M-3 -36 Q-2 -46 0 -54 M6 -36 Q6 -46 3 -53', hsl([18, 40, 26]), 1.100, .6).wash('M-6 20 V6 Q0 -1 6 6 V20 Z', [24, 42, 30]).wash('M-3.500 -14 q3.500 -5 7 0 v7 h-7 Z', LIT, { line: 1 }).ln('M-34 22 V10 M-28 23 V12 M-36 14 H-25 M28 23 V12 M34 22 V11 M26 16 H37', 1.700, .8);
    },
    scree(b) {
      const S = [26, 34, 62]; b.wash('M-46 22 L-42 -4 L-36 -10 L-38 -30 L-26 -50 L-6 -60 L14 -58 L32 -44 L38 -22 L34 -8 L42 2 L46 22 L22 24 L20 4 L24 -14 L14 -32 L-2 -36 L-16 -28 L-20 -10 L-16 6 L-20 24 Z', S).shade('M14 -60 L34 -44 L42 -20 L36 -8 L48 24 L22 26 L20 4 L26 -14 L16 -32 L2 -37 Z', .3).strokes('M-38 -6 h14 M-36 -28 L-22 -24 M-24 -48 L-16 -32 M-4 -58 L-2 -40 M16 -56 L12 -38 M34 -40 L20 -28 M36 -8 h-12 M-44 10 h22 M44 10 h-20', hsl(S, -22), 1.400, .55).glaze('M-26 -50 L-6 -60 L14 -58 L20 -54 Q4 -56 -6 -52 Q-20 -46 -30 -36 Z', '#fff2d8', .6);
      for (const [x, y, w] of [[0, 22, 10], [1, 14, 7.500], [-1, 7.500, 5.500], [0, 2.500, 3.500]]) b.dot(x, y, w, [28, 14, 66], { line: 1.100, ry: w * .42 }); b.strokes('M-33 2 l4 -5 l4 5 M30 0 l3 -5 l4 5', hsl([352, 60, 46]), 1.600, .85); for (const x of [-32, 33, 14]) deco(b, x, 26, 5, x);
    },
  };
  // A captain, on the map and on his page. `h` is the height of the figure.
  const captain = (g, k, x, y, h, z) => prop('cap-' + k, h / 78 * 30, z || sharp(px(g)), 104, 100, 50, 74, b => Captains.draw(b, k))(g, x, y - h * .26);
  // The round picture of a captain. The circle is painted and not made by the page, because some browsers lose the map behind a rounded canvas.
  function bust(g, k, z) { const r = z / 2 - z * .03; g.save(); g.beginPath(); g.arc(z / 2, z / 2, r, 0, TAU); g.fillStyle = '#eef4dc'; g.fill(); g.clip(); captain(g, k, z / 2, z * 1.5, z * 1.5, 1); g.restore(); g.beginPath(); g.arc(z / 2, z / 2, r, 0, TAU); g.strokeStyle = '#8d7a68'; g.lineWidth = z * .05; g.stroke(); }
  // the battle horn
  const horn = (g, x, y, r) => prop('horn', r, sharp(px(g)), 76, 64, 38, 34, b => { const H = [34, 42, 78], Y = [44, 86, 58]; b.ln('M-24 -14 Q-4 -40 22 -14', 1.800, .85).wash('M-30 -19 Q-29 19 4 21 Q28 22 33 -9 L15 -14 Q12 4 1 4 Q-16 4 -22 -21 Z', H).shade('M-28 -6 Q-22 24 6 21 Q28 21 33 -9 L26 -11 Q22 13 4 13 Q-18 12 -28 -6 Z', .26).strokes('M-24 -4 Q-14 12 2 13 M18 -6 Q14 8 6 10', hsl([28, 40, 52]), 1.200, .5).wash('M12 -15 Q23 -21 35 -11 Q31 -3 13 -9 Z', [24, 30, 30], { line: 1.300 }); b.wash('M-31.500 -23 L-20.500 -25 L-20 -18 L-30.500 -15.500 Z', Y, { line: 1.200 }).wash('M-15 7 L-10 -1 L-4 2 L-7 12.500 Z', Y, { line: 1.200 }).wash('M10 12.500 L7 2.500 L12 -1.500 L20 5.500 Z', Y, { line: 1.200 }); })(g, x, y);
  const mark = (r, z) => prop('mark' + bio, r, z, 124, 124, 62, 88, b => MARKS[bio](b));
  // What moves on a landmark: water, mill sails, light.
  function lively(g, x, y, r, t) {
    const k = r / 30; g.save(); g.translate(x, y); g.scale(k, k);
    if (bio === 'alp') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([7, 13]); for (const [d, a] of [[-4, 0], [1, 7], [5, 14]]) { g.lineDashOffset = -t * 46 - a; g.beginPath(); g.moveTo(d, -48); g.quadraticCurveTo(d * .6, -18, d * 1.500, 12); g.stroke(); } }
    if (bio === 'storm') { g.translate(0, -38); g.rotate(t * 1.100); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.fillStyle = '#f7ecd2'; g.strokeStyle = INK; g.lineWidth = 1.300; g.beginPath(); g.moveTo(1, -5); g.lineTo(9, -9); g.lineTo(8, -34); g.lineTo(1, -34); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -36); g.stroke(); g.lineWidth = .8; for (const q of [-14, -20, -27]) { g.beginPath(); g.moveTo(1, q); g.lineTo(8.500, q); g.stroke(); } } g.fillStyle = '#8a5a3a'; g.beginPath(); g.arc(0, 0, 3.500, 0, TAU); g.fill(); g.stroke(); }
    if (bio === 'night') { const q = g.createRadialGradient(0, -34, 4, 0, -34, 58), a = .3 + Math.sin(t * 1.300) * .07; q.addColorStop(0, `rgba(150,255,240,${a})`); q.addColorStop(1, 'rgba(150,255,240,0)'); g.fillStyle = q; g.fillRect(-60, -94, 120, 120); }
    if (bio === 'night' || bio === 'ice') for (let i = 0; i < 6; i++) { const q = (t * .45 + i / 6) % 1, a = (rnd(i * 7) - .5) * 70, b = -10 - rnd(i * 3) * 50 - q * 12; g.globalAlpha = Math.sin(q * Math.PI); sparkle(g, a, b, bio === 'ice' ? 4.500 : 3.200); }
    if (bio === 'moor') for (let i = 0; i < 4; i++) { const q = (t * .22 + i / 4) % 1; g.globalAlpha = (1 - q) * .5; g.fillStyle = '#e8ead8'; g.beginPath(); g.arc(6 + Math.sin(q * 5 + i) * 5, -66 - q * 30, 3 + q * 7, 0, TAU); g.fill(); }
    if (bio === 'scree') for (let i = 0; i < 3; i++) { const q = (t * .16 + i / 3) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .5; g.fillStyle = '#f3dcb8'; g.beginPath(); g.arc(-34 + q * 74, 16 - Math.sin(q * 9) * 3, 5 + q * 3, 0, TAU); g.fill(); } g.restore();
  }
  // One puff of the fog that lies over unknown country.
  const puff = (v, r, z) => prop('puff' + bio + v, r, z, 128, 116, 64, 60, b => { const C = K.cloud; let d = ''; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = 43 + jit(v * 13 + i, 6), m = a + TAU / 22, u = 53 + jit(v * 7 + i, 5); d += `${i ? '' : `M${Math.cos(a) * q} ${Math.sin(a) * q * .92} `}Q${Math.cos(m) * u} ${Math.sin(m) * u * .92} ${Math.cos(a + TAU / 11) * (43 + jit(v * 13 + (i + 1) % 11, 6))} ${Math.sin(a + TAU / 11) * (43 + jit(v * 13 + (i + 1) % 11, 6)) * .92} `; } b.wash(d + 'Z', C, { line: 0, rim: v < 0 ? .22 : 0 }); if (v < 0) b.shade('M-60 20 Q0 40 60 16 V60 H-60 Z', .16); }, 0);
  const curl = (r, z) => prop('curl' + bio, r, z, 90, 60, 45, 30, b => { b.wash('M-44 -30 H44 V30 H-44 Z', 'rgba(0,0,0,0)', { line: 0, rim: 0 }); b.ln('M-30 8 q-2 -14 12 -14 q10 0 9 9 q-1 7 -8 6 M-8 4 q4 -16 20 -13 q12 3 9 13 q-3 7 -9 4 M20 12 q8 3 14 -2', 1.500, .3); }, 0);
  /* The map lies on three sheets as large as the map itself: the ground, what stands on it, and the fog. Each is painted anew only when something on it changes;
     moving the map is only moving the sheets. The landscape behind stays where it is. */
  const world = {}, EDGE = 2.400;
  function onSheet(name, key, L, zd, f) {
    const w = world[name] || (world[name] = { c: document.createElement('canvas') }), m = L.r * EDGE; if (w.key !== key) { w.key = key; w.n = (w.n || 0) + 1; w.c.width = Math.round((L.w + 2 * m) * zd); w.c.height = Math.round((L.h + 2 * m) * zd); const q = w.c.getContext('2d'); q.setTransform(zd, 0, 0, zd, m * zd, m * zd); f(q); } return w.c;
  }
  function map(g, W, H, s, L, t, o) {
    use(s.biome); const zd = px(g), z = sharp(zd), { r, xy } = L, sees = i => Logic.sees(s, i), base = [bio, zd, r, L.flip, L.w, s.tiles].join(), m = r * EDGE, [mx, my] = L.to(-m, -m), show = c => g.drawImage(c, mx, my, L.w + 2 * m, L.h + 2 * m);
    // As long as nothing changes and the map stands still, one finished picture is enough.
    const sheets = [onSheet('land', base + s.land, L, zd, q => soil(q, s, L, z)), onSheet('things', base + s.sites.map(k => [k.i, k.type, k.owner, k.rest || 0, k.foes ? k.tier : 0, k.ev || '', k.been || 0]), L, zd, q => things(q, s, L, z)), s.known ? fogSheet(s, L, zd, z, t) : null], key = [base, W, H, mx.toFixed(1), my.toFixed(1), world.land.key.length, world.land.n, world.things.n, s.known ? world.fog.n : 0, o.can ? Object.keys(o.can) : '', o.path || '', o.sel ?? ''].join('|');
    if (still.key !== key) {
      still.key = key; const c = still.c || (still.c = document.createElement('canvas')), w = Math.round(W * zd), h = Math.round(H * zd); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext('2d', { alpha: false }), lay = v => q.drawImage(v, mx, my, L.w + 2 * m, L.h + 2 * m); q.setTransform(zd, 0, 0, zd, 0, 0); ground(q, W, H, zd); lay(sheets[0]);
      if (o.can) { q.save(); q.strokeStyle = PAPER; q.lineWidth = Math.max(1.8, r * .085); q.setLineDash([r * .2, r * .2]); q.lineCap = 'round'; for (const i in o.can) { const [x, y] = xy(+i); if (x < -r || y < -r || x > W + r || y > H + r) continue; hexPath(q, x, y, r * .8, L.flip); q.stroke(); } q.restore(); }
      if (o.path) { q.strokeStyle = PAPER; q.lineWidth = r * .18; q.lineJoin = q.lineCap = 'round'; q.setLineDash([r * .02, r * .34]); q.beginPath(); o.path.forEach((i, k) => { const [x, y] = xy(i); q[k ? 'lineTo' : 'moveTo'](x, y); }); q.stroke(); q.setLineDash([]); }
      if (o.sel != null) { const [x, y] = xy(o.sel); hexPath(q, x, y, r * .94, L.flip); q.strokeStyle = PAPER; q.lineWidth = r * .14; q.stroke(); }
      lay(sheets[1]); if (sheets[2]) lay(sheets[2]);
    }
    g.drawImage(still.c, 0, 0, W, H);
    const near = i => { const [x, y] = xy(i); return x > -r * 2 && y > -r && x < W + r * 2 && y < H + r * 3; };
    if (t) for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i] === 'lake' && sees(i) && near(i)) ripple(g, ...xy(i), r, t + i);
    for (const k of s.sites) { if (!sees(k.i) || !near(k.i)) continue; const [x, y] = xy(k.i); if (k.type === 'mark' && t) lively(g, x, y, r, t); if (k.type === 'event' && (k.ev === 'stray' || k.foes)) creature(g, k.ev === 'stray' ? k.d.c : k.foes[0], x, y + r * .42, r * (k.ev === 'stray' ? .95 : 1.25), { t: t || .01, flip: true, mood: !!k.foes }); if ((k.type === 'event' && !k.foes) || (k.type === 'mark' && !k.been)) hint(g, x + r * .62, y - r * (k.type === 'mark' ? 1.500 : .72), r * .3, t, k.type === 'mark'); }
    for (const k of s.sites) if (k.type === 'nest' && !k.rest && k.foes && sees(k.i) && near(k.i)) {
      const [x, y] = xy(k.i); if (k.alpha) { const c = k.foes.find(q => q.alpha); if (!c) continue; shine(g, x, y + r * .05, r, t || 1); creature(g, c, x, y + r * .5, r * 1.35, { t: t || .01, flip: true, mood: true }); crowned(g, c, x, y + r * .5, r * 1.35, true); continue; }
      const n = Math.max(...k.foes.map(c => c.rare)); if (n > 2) gem(g, x + r * .6, y - r * .5, r * .27, n, t || 0);
    }
    const fort = s.sites.find(k => k.type === 'castle' && k.owner === 1), hold = fort ? Logic.towers(s).length : 0; if (hold && near(fort.i)) { const [x, y] = xy(fort.i); shields(g, x, y + r * .74, r, hold); }
    const lair = s.boss && s.sites.find(k => k.type === 'castle' && k.owner === 1); if (lair) { const [x, y] = xy(lair.i); creature(g, s.boss.c, x + r * (L.flip ? .2 : 1.05), y + r * .75, r * 2.3, { t: t || .01, flip: true, mood: true }); }
    const den = s.boss && s.sites.find(k => k.type === 'beast'); if (den && near(den.i)) { const [x, y] = xy(den.i), z2 = r * 1.95; shine(g, x, y + r * .05, r * 1.15, t || 1); creature(g, s.boss.c, x, y + r * .72, z2, { t: t || .01, flip: true, mood: true }); crowned(g, s.boss.c, x, y + r * .72, z2, true); }
    // `o.moved` says where a rival still is while the march of the others is shown
    for (const v of Logic.packs(s)) { const at = o.moved ? o.moved.get(v) ?? -1 : v.rest ? -1 : v.pos; if (at >= 0 && sees(at)) hero(g, ...xy(at), r, 1, v.foes, t, z); }
    const me = Logic.chief(s), two = Logic.mate(s), both = two && two.pos === s.pos && !o.hideHero;
    // On the same tile the other captain stands behind, without his team.
    if (two) { const [x, y] = xy(two.pos); if (both) captain(g, two.k, x - r * .98, y + r * .36, r * 1.3, z); else hero(g, x, y, r * .94, 0, Logic.deck(s, two.deck).filter(c => !c.ko), t, z, 0, two.k, true); }
    if (!o.hideHero) { const [x, y] = xy(s.pos); hero(g, x + (both ? r * .22 : 0), y, r, 0, Logic.squad(s), t, z, 0, me && me.k); }
    if (o.mover) hero(g, o.mover.x, o.mover.y, r, o.mover.team, o.mover.team ? o.mover.foes : Logic.squad(s), t, z, 1, o.mover.team ? null : me && me.k);
    if (gone) lifting(g, t, show); if (t && bio !== 'night') shadows(g, W, H, t); if (t && bio !== 'storm') birds(g, W, H, t);
  }
  // Roots around the feet of whoever is held, and the vine that brought them.
  const roots = (g, x, y, size, k) => { g.save(); g.translate(x, y); g.scale(1, k); prop('roots', size * .3, sharp(px(g)), 130, 74, 65, 56, b => {
    const G = [104, 42, 38], arc = (P, w, C) => Beasts.vine(b, P, w, C), lf = (a, c, r, s, dk) => Beasts.leaf(b, a, c, r, s, dk);
    arc([[-44, 10], [-36, -8], [-20, -19], [2, -17], [16, -7], [18, 7]], 8, [110, 40, 30]); arc([[44, 11], [38, -10], [22, -25], [2, -28], [-10, -20], [-9, -11]], 8.500, G); lf(-34, -9, -.8, .36, true); lf(32, -17, .7, .42); arc([[-30, 14], [-18, -2], [0, -6], [20, -3], [34, 9]], 8, G); arc([[-46, 14], [-50, 0], [-42, -9], [-36, -4]], 6, G); arc([[46, 14], [53, 2], [47, -7], [40, -3]], 6, [110, 40, 30]); lf(-8, -6, -.3, .4); lf(14, -5, .5, .36); lf(-22, 2, -1.200, .32, true);
  }, .4)(g, 0, 0); g.restore(); };
  function vine(g, x0, y0, x1, y1, size) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.abs(x1 - x0) * .16, go = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); }; g.save(); g.lineCap = 'round'; go(size * .13, INK); go(size * .085, '#4c8a37'); go(size * .025, '#8cc46a');
    for (const [q, s] of [[.3, 1], [.62, -1], [1, 0]]) { const u = 1 - q, a = u * u * x0 + 2 * u * q * mx + q * q * x1, c = u * u * y0 + 2 * u * q * my + q * q * y1, r = size * (s ? .1 : .14); g.fillStyle = '#5f9e42'; g.strokeStyle = INK; g.lineWidth = 1.500; g.beginPath(); g.ellipse(a, c + s * r * .9, r, r * .55, s * .7, 0, TAU); g.fill(); g.stroke(); } g.restore();
  }
  // The leader of a nest wears a crown, on the map and in battle.
  function crown(g, x, y, R) {
    g.save(); g.lineJoin = 'round'; g.beginPath(); for (const [a, b] of [[-1, .55], [-1.15, -.55], [-.5, -.05], [0, -.95], [.5, -.05], [1.15, -.55], [1, .55]]) g.lineTo(x + a * R, y + b * R); g.closePath(); g.fillStyle = '#ffd257'; g.strokeStyle = INK; g.lineWidth = Math.max(1.4, R * .2); g.stroke(); g.fill();
    g.fillStyle = '#c2456a'; for (const a of [-.55, 0, .55]) { g.beginPath(); g.arc(x + a * R, y + R * .22, R * .14, 0, TAU); g.fill(); } g.restore();
  }
  const crowned = (g, c, x, y, size, flip) => { const p = topOf(c); crown(g, x + p[0] * size * (flip ? -1 : 1), y - p[1] * size + size * .02, size * .19); };
  // Its nest shines from afar.
  function shine(g, x, y, r, t) {
    g.save(); const q = g.createRadialGradient(x, y, r * .2, x, y, r * 1.25); q.addColorStop(0, 'rgba(255,214,96,.75)'); q.addColorStop(.6, 'rgba(255,206,84,.35)'); q.addColorStop(1, 'rgba(255,206,84,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 1.25, 0, TAU); g.fill();
    g.translate(x, y); g.rotate(t * .25); g.fillStyle = 'rgba(255,238,170,.75)'; for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); const l = r * (1.02 + Math.sin(t * 1.800 + i * 2) * .1); g.beginPath(); g.moveTo(-r * .06, -r * .55); g.lineTo(0, -l); g.lineTo(r * .06, -r * .55); g.fill(); } g.restore();
  }
  // a star in the colour of the best creature that lives there, from epic on
    function gem(g, x, y, R, n, t) { g.save(); g.translate(x, y); const k = 1 + Math.sin(t * 2.400 + x) * .1; g.scale(k, k); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, q = i % 2 ? R * .42 : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.strokeStyle = PAPER; g.lineWidth = R * .55; g.stroke(); g.strokeStyle = INK; g.lineWidth = R * .2; g.stroke(); g.fillStyle = RANK[n]; g.fill(); g.restore(); }
  // One shield by the castle for every tower that still guards it.
  function shields(g, x, y, r, n) { for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * r * .5, R = r * .24; g.beginPath(); g.moveTo(a, y - R); g.quadraticCurveTo(a + R * .7, y - R * .75, a + R, y - R * .8); g.quadraticCurveTo(a + R * 1.05, y + R * .55, a, y + R * 1.15); g.quadraticCurveTo(a - R * 1.05, y + R * .55, a - R, y - R * .8); g.quadraticCurveTo(a - R * .7, y - R * .75, a, y - R); g.closePath(); g.fillStyle = '#c2456a'; g.strokeStyle = PAPER; g.lineWidth = r * .13; g.stroke(); g.strokeStyle = INK; g.lineWidth = r * .05; g.stroke(); g.fill(); g.strokeStyle = PAPER; g.lineWidth = r * .06; g.beginPath(); g.moveTo(a, y - R * .5); g.lineTo(a, y + R * .6); g.moveTo(a - R * .5, y - R * .05); g.lineTo(a + R * .5, y - R * .05); g.stroke(); } }
  // little waves on the water
  function ripple(g, x, y, r, t) { g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = r * .055; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (t * .28 + i / 3) % 1, a = x + (rnd(i * 3 + Math.floor(t * .28 + i / 3) * 7) - .5) * r * .9, b = y - r * .42 + i * r * .42, w = r * (.12 + q * .16); g.globalAlpha = Math.sin(q * Math.PI) * .8; g.beginPath(); g.moveTo(a - w, b); g.quadraticCurveTo(a - w * .5, b - r * .09, a, b); g.quadraticCurveTo(a + w * .5, b + r * .09, a + w, b); g.stroke(); } g.restore(); }
  // a small sign over places that wait for a decision
  function hint(g, x, y, R, t, star) { y += Math.sin((t || 0) * 2.600 + x) * R * .22; g.fillStyle = star ? '#ffd76a' : PAPER; g.strokeStyle = INK; g.lineWidth = R * .17; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.stroke(); g.fillStyle = star ? '#7a4a12' : '#8a3a1c'; g.font = `400 ${R * 1.700}px "Caveat Brush", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(star ? '★' : '?', x, y + R * .1); }
  // shadows of clouds passing over the country
  function shadows(g, W, H, t) { const c = keep('cloudshade', () => { const q = Paint.canvas(240, 150), h = q.getContext('2d'); for (const [x, y, R] of [[80, 80, 62], [140, 70, 70], [180, 90, 50], [110, 96, 54]]) { const f = h.createRadialGradient(x, y, 4, x, y, R); f.addColorStop(0, 'rgba(66,56,104,.13)'); f.addColorStop(1, 'rgba(66,56,104,0)'); h.fillStyle = f; h.fillRect(0, 0, 240, 150); } return q; }); for (let i = 0; i < 2; i++) { const w = 260 + rnd(i * 5) * 120, x = ((rnd(i * 3) + t * (.008 + rnd(i) * .006)) % 1) * (W + w * 2) - w, y = rnd(i * 9 + 2) * H * .9; g.drawImage(c, x - w / 2, y - w * .31, w, w * .62); } }
  function birds(g, W, H, t) { const q = (t * .035) % 1; if (q > .45) return; const n = Math.floor(t * .035), x0 = W * (q / .45 * 1.300 - .15), y0 = H * (.2 + rnd(n) * .5); g.save(); g.strokeStyle = bio === 'night' ? 'rgba(230,226,255,.7)' : 'rgba(58,42,48,.75)'; g.lineWidth = 1.700; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = x0 - Math.abs(i - 2) * 15, y = y0 + (i - 2) * 11 + Math.sin(t + i) * 3, f = Math.sin(t * 7 + i) * 3; g.beginPath(); g.moveTo(x - 6, y - 2 - f); g.quadraticCurveTo(x - 2, y - 4, x, y); g.quadraticCurveTo(x + 2, y - 4, x + 6, y - 2 - f); g.stroke(); } g.restore(); }
  // Fog fades where somebody has just been.
  let gone = null; const still = {};
  function fogSheet(s, L, zd, z, t) {
    const place = [bio, zd, L.r, L.flip, L.w, s.tiles.length].join(), key = place + '/' + s.known.join(''), old = world.fog && world.fog.key; if (old && old !== key && old.split('/')[0] === place && t) { const c = Paint.canvas(world.fog.c.width, world.fog.c.height); c.getContext('2d').drawImage(world.fog.c, 0, 0); gone = { c, t }; }
    return onSheet('fog', key, L, zd, q => {
      const next = Logic.near, open = i => next(i).some(n => s.known[n]) || next(i).length < 6, off = (i, k) => { const [x, y] = L.at(i); return [x + jit(i + k, L.r * .14), y + jit(i * 3 + k, L.r * .14)]; };
      s.known.forEach((v, i) => { if (!v && open(i)) puff(-1 - i % 4, L.r, z)(q, ...off(i, 1)); }); s.known.forEach((v, i) => { if (!v && !open(i)) puff(i % 4, L.r * 1.080, z)(q, ...off(i, 5)); }); s.known.forEach((v, i) => { if (!v && rnd(i * 11 + 4) < .2) curl(L.r, z)(q, ...off(i, 9)); });
    });
  }
  function lifting(g, t, show) { const k = t ? (t - gone.t) / .6 : 1; if (k >= 1 || k < 0) return void (gone = null); g.save(); g.globalAlpha = 1 - k; show(gone.c); g.restore(); }
  const sharp = zd => Math.min(3, Math.ceil(zd * 2) / 2);
  const wood = (v, r, z) => prop('forest' + bio + v, r, z, 72, 66, 36, 44, b => PROPS.forest(b, v), .8), alp = (v, r, z) => prop('peak' + bio + v, r, z, 76, 72, 38, 50, b => PROPS.peak(b, v), .8), house = (type, a, r, z) => prop(type + a + (type === 'castle' || type === 'fort' || type === 'trail' || type === 'stray' ? bio : ''), r, z, 80, 84, 40, 56, b => PROPS[type](b, a));
  // paint the map pieces while the title is still showing
  function warm(L, zd, land = 'alp', s = null) {
    const z = sharp(zd), { r, flip } = L, q = f => jobs.push(() => { use(land); f(); }); for (const v of [0, 1, 2]) for (const [ty, own] of [['meadow', -1], ['forest', -1], ['peak', -1], ['lake', -1], ['meadow', 0], ['meadow', 1]]) q(() => tile(ty, own, v, r, flip, z));
    for (const v of [0, 1]) { q(() => wood(v, r, z)); q(() => alp(v, r, z)); } for (const [k, a] of [['castle', 0], ['castle', 1], ['fort', 1], ['pasture', -1], ['nest', false], ['spring', undefined], ['cache', undefined], ...(s ? s.sites.filter(k => k.type === 'event').map(k => [k.ev, '']) : [])]) q(() => house(k, a, r, z));
    if (s && s.sites.some(k => k.type === 'mark')) q(() => mark(r, z)); if (s && s.known) { for (let v = 0; v < 4; v++) { q(() => puff(-1 - v, r, z)); q(() => puff(v, r * 1.080, z)); } q(() => curl(r, z)); }
  }
  function ground(g, W, H, zd) {
    const bz = zfit(W, H, zd, 5e5);
    g.drawImage(keep(['ground', bio, W, H, bz].join(), () => { const b = sheet(W + 12, H + 12, bz, 6, 6), G = b.g, q = G.createLinearGradient(0, 0, 0, H); K.map.forEach((c, i) => q.addColorStop([0, .3, .62, 1][i], c)); G.fillStyle = q; G.fillRect(-9, -9, W + 18, H + 18); const S = Math.min(W * .9, 420); b.light(0, H * .5); for (let i = 0; i < W / (S * .42) + 1; i++) peakOn(b, S * .42 * (i + jit(i, .2)), H * .34, S * .34, S * (.26 + rnd(i) * .14), K.far, i + 5, bio !== 'moor' && bio !== 'scree'); [.3, .44, .6, .78].forEach((h, i) => { const y = H * h, a = H * .035; b.light(y - a, y + H * .2).wash(`M-9 ${H + 9} V${y + jit(i, a)} Q${W * .22} ${y - a * 1.6} ${W * .48} ${y} T${W + 9} ${y + jit(i + 5, a)} V${H + 9} Z`, K.hills[i], { line: .8 }); }); const fog = G.createLinearGradient(0, H * .06, 0, H * .5); fog.addColorStop(0, `rgba(${K.fog},.1)`); fog.addColorStop(1, `rgba(${K.fog},.5)`); G.fillStyle = fog; G.fillRect(-9, -9, W + 18, H + 18); cloudOn(b, W * .16, H * .1, S * .0055); cloudOn(b, W * .8, H * .07, S * .007); return finish(b, { amp: 1.7, seed: 12, line: .5 }); }), -6, -6, W + 12, H + 12);
  }
  const orderOf = (s, L) => [...s.tiles.keys()].sort((a, b) => L.at(a)[1] - L.at(b)[1]);
  function soil(g, s, L, z) {
    const { r, at: xy, flip } = L, order = orderOf(s, L); for (const i of order) { const [x, y] = xy(i), R = r * 1.2, ty = s.tiles[i]; g.drawImage(tile(ty, s.land[i], i % 3, r, flip, z), x - R, y - R, R * 2, R * 2); }
    g.lineCap = 'round'; for (const i of order) if (s.land[i] >= 0) { const [x, y] = xy(i); for (const m of Logic.near(i)) if (s.land[m] !== s.land[i]) { const [a, b] = xy(m), q = Math.atan2(b - y, a - x), e = r * .5, d = r * .8, X = x + Math.cos(q) * d, Y = y + Math.sin(q) * d; g.strokeStyle = TEAM[s.land[i]]; g.globalAlpha = .85; g.lineWidth = r * .11; g.beginPath(); g.moveTo(X - Math.sin(q) * e, Y + Math.cos(q) * e); g.quadraticCurveTo(X + Math.cos(q) * jit(i, r * .05), Y + Math.sin(q) * jit(m, r * .05), X + Math.sin(q) * e, Y - Math.cos(q) * e); g.stroke(); g.globalAlpha = 1; } }
  }
  function things(g, s, L, z) {
    const { r, at: xy } = L, order = orderOf(s, L);
    for (const i of order) {
      const [x, y] = xy(i), ty = s.tiles[i], k = Logic.siteAt(s, i), v = i % 2;
      if (ty === 'forest') wood(v, r, z)(g, x, y); if (ty === 'peak') alp(v, r, z)(g, x, y);
      if (k && k.type === 'event') { house(k.ev, '', r, z)(g, x, y); continue; }
      if (k && k.type === 'mark') { mark(r, z)(g, x, y); continue; }
      if (k) { const a = k.type === 'nest' ? !!k.rest : k.owner; house(k.type, a, r, z)(g, x, y); if (a === true) recover(g, x + r * .46, y - r * .34, r * .42, k.rest); if (k.tier > 0 && k.foes && !k.rest) for (let q = 0; q < k.tier; q++) { g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = r * .05; g.beginPath(); g.arc(x + (q - (k.tier - 1) / 2) * r * .3, y + r * .78, r * .1, 0, TAU); g.fill(); g.stroke(); } }
    }
  }
  // how many turns an empty nest still needs, and how far it has come
  function recover(g, x, y, R, left) {
    const all = Logic.REST, q = Math.max(.06, 1 - left / all); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = R * .16; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.stroke();
    g.lineCap = 'butt'; g.strokeStyle = '#e0d3bd'; g.lineWidth = R * .3; g.beginPath(); g.arc(x, y, R * .74, 0, TAU); g.stroke(); g.strokeStyle = '#3f9160'; g.beginPath(); g.arc(x, y, R * .74, -Math.PI / 2, -Math.PI / 2 + TAU * q); g.stroke();
    g.fillStyle = INK; g.font = `400 ${R * 1.25}px "Patrick Hand", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(left, x, y + R * .08);
  }
  // somebody has moved in: rings around the place
  function glow(g, x, y, r, k) { g.save(); for (const d of [0, .35]) { const q = Math.max(0, Math.min(1, k * 1.35 - d)); if (!q || q === 1) continue; g.globalAlpha = 1 - q; g.strokeStyle = '#fffdf4'; g.lineWidth = r * .2 * (1 - q) + 1; g.beginPath(); g.arc(x, y, r * (.5 + q * 1.1), 0, TAU); g.stroke(); g.strokeStyle = '#3f9160'; g.lineWidth *= .5; g.stroke(); } g.restore(); }
  // Somebody on the map: the first creature of the team, and beside it the captain. Only the one in charge carries the flag.
  function hero(g, x, y, r, team, sq, t, z, walk = 0, cap = null, idle2 = false) {
    if (cap) { const hop = walk ? Math.abs(Math.sin(t * 11)) * r * .1 : 0, c = sq && sq[0]; if (!idle2) prop('flag' + team, r, z, 40, 60, 8, 54, b => pennon(b, 0, 2, 46, FLAG[team]))(g, x + r * .66, y + r * .5); if (c) creature(g, c, x + r * .36, y + r * .5, r * 1.12, { t: t || .01, team, walk }); return captain(g, cap, x - r * .42, y + r * .6 - hop, r * 1.5, z); }
    prop('flag' + team, r, z, 40, 60, 8, 54, b => pennon(b, 0, 2, 46, FLAG[team]))(g, x + r * .36, y + r * .5); const c = sq && sq[0]; if (c) creature(g, c, x - r * .12, y + r * .5, r * 1.35, { t: t || .01, team, flip: team === 1, walk, mood: team === 1 });
  }

  // side -1 ends at x, 1 begins at x, 0 sits around it
  const tagW = (g, txt, h) => { g.font = `400 ${h * 1.02}px "Patrick Hand", sans-serif`; return Math.max(h * 1.2, g.measureText(txt).width + h * .55); };
  function tag(g, x, y, txt, bg, h, side = 0) {
    const w = tagW(g, txt, h), light = bg === PAPER || bg === SPUR, R = [h * .5, h * .38, h * .52, h * .36]; x += side * w / 2; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, R); g.fillStyle = bg; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, h * .085); g.stroke(); g.fillStyle = light ? INK : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + h * .06);
  }
  return { captain, bust, horn, hurry, idle, portrait, glow, crowned, roots, vine, INK, PAPER, SPUR, TEAM, RANK, creature, egg, stars, title, map, layout, field, tag, tagW, work, warm, weather, scene, closeup, rock };
})();
