'use strict';
/* Wolperwurf: landscape, creatures and captains, taken from Wolperlings. Everything is painted once in code, kept, and then only moved. */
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
    const t = (o.t || 0) + c.id * .37, k = s / 96, fly = c.traits.includes('fly'), lift = fly ? 11 + Math.sin(t * 3.4) * 4 : 0, z = o.zoom || (o.big ? Math.max(1, Math.min(5, Math.ceil(px(g) * k * 2) / 2)) : step(px(g) * k));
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
    dune: { sky: [['#8fc3e0', 0], ['#f6e3bd', .55], ['#fbeccb', 1]], sun: 1, cloud: '#fff8e8', far: [34, 40, 78], near: [28, 44, 66], hill: [40, 52, 70], pine: [96, 26, 40], trees: 0, floor: [42, 58, 74], lane: [[44, 62, 78], [40, 58, 80]], chk: [36, 50, 68], tuft: [66, 40, 40], deco: 'stone', rock: [24, 42, 62], hills: [], map: [] },
    lava: { sky: [['#4a2f45', 0], ['#a8504a', .55], ['#f3a45c', 1]], sun: .7, cloud: '#8b6a70', far: [350, 18, 42], near: [346, 22, 30], hill: [10, 24, 30], pine: [20, 14, 24], trees: .25, floor: [6, 18, 40], lane: [[10, 20, 46], [8, 18, 48]], chk: [8, 20, 36], tuft: [16, 80, 52], deco: 'glut', rock: [344, 14, 34], hills: [], map: [] },
  };
  let K = LAND.alp, bio = 'alp'; const use = b => { bio = LAND[b] ? b : 'alp'; K = LAND[bio]; };
  const near2 = (H, i) => [H[0] + rnd(i) * 16 - 4, H[1], H[2] + rnd(i + 2) * 11 - 3];
  // what lies about: flowers, ice, reeds, glowing mushrooms, bent grass, stones
  function deco(b, x, y, k, i, team = 0) {
    const d = K.deco; if (d === 'bloom') return bloom(b, x, y, k, team);
    if (d === 'glut') { const w = k * (1 + rnd(i) * .7); b.wash(`M${x - w} ${y} L${x - w * .6} ${y - w * .9} L${x + w * .1} ${y - w * 1.2} L${x + w} ${y} Z`, [350, 14, 24], { line: .9 }).strokes(`M${x - w * .5} ${y - w * .1} L${x - w * .1} ${y - w * .5} L${x + w * .1} ${y - w * .9} M${x - w * .1} ${y - w * .5} L${x + w * .5} ${y - w * .1}`, 'hsl(24 96% 58%)', k * .28, .95); return; }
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
    b.light(base - S * .7, base); const n = Math.max(3, Math.round(W / (S * .62))), snow = !['moor', 'scree', 'dune', 'lava'].includes(bio);
    for (let i = 0; i <= n; i++) peakOn(b, W * (i + .15 + jit(i + 3, .2)) / n, base + 3, S * (.42 + rnd(i) * .1), S * (.38 + rnd(i + 8) * .16), K.far, i + 2, snow);
    for (let i = 0; i <= n; i++) peakOn(b, W * (i + .62 + jit(i, .16)) / n, base + 4, S * (.38 + rnd(i + 4) * .12), S * (.4 + rnd(i * 3) * .24), K.near, i + 20, snow);
    for (let i = 0; i < Math.max(2, W / (bio === 'storm' ? 90 : 190)); i++) cloudOn(b, W * ((i * .41 + .16) % 1), base * (.2 + rnd(i + 2) * .26), S * .0068 * (.6 + rnd(i) * .5));
    b.light(base - S * .2, base + 6).wash(`M-8 ${base + 8} V${base - S * .09} Q${W * .2} ${base - S * .2} ${W * .42} ${base - S * .08} T${W * .8} ${base - S * .1} T${W + 8} ${base - S * .08} V${base + 8} Z`, K.hill, { line: 1 });
  }
  const zfit = (W, H, dpr, max = 1.05e6) => Math.min(dpr, Math.sqrt(max / (W * H)));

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

  // side -1 ends at x, 1 begins at x, 0 sits around it
  const tagW = (g, txt, h) => { g.font = `400 ${h * 1.02}px "Patrick Hand", sans-serif`; return Math.max(h * 1.2, g.measureText(txt).width + h * .55); };
  function tag(g, x, y, txt, bg, h, side = 0) {
    const w = tagW(g, txt, h), light = bg === PAPER || bg === SPUR, R = [h * .5, h * .38, h * .52, h * .36]; x += side * w / 2; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, R); g.fillStyle = bg; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, h * .085); g.stroke(); g.fillStyle = light ? INK : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + h * .06);
  }
  // a creature that fills a box of w by h
  function portrait2(g, c, w, h) { const s = h * .66, zoom = step(px(g) * s / 96), q = span(c, zoom), f = Math.min(1.35, w * .96 / ((q.r - q.l) * s), h * .93 / (q.h * s)); creature(g, c, w / 2 - (q.l + q.r) / 2 * s * f, h * .95, s * f, { noShadow: true, zoom: step(px(g) * s * f / 96) }); }
  const sharp = zd => Math.min(3, Math.ceil(zd * 2) / 2);
  return { captain, bust, portrait2, creature, tag, tagW, sparkle, stars, weather, scene, prop, mark, lively, work, hurry, idle, keep, use, pennon, pineOn, peakOn, tuft, bloom, deco, cloudOn, vista, near2, rnd, jit, sharp, px, step, zfit, PROPS, MARKS, LAND, TEAM, INK, PAPER, get K() { return K; }, get bio() { return bio; } };
})();
