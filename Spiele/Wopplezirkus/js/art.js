'use strict';
/* Wopplezirkus: every picture is painted here once, with the watercolour engine in paint.js. */
const Art = (() => {
  const { sheet, finish, rng, TAU } = Paint, el = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
  const RED = [6, 68, 54], GOLD = [44, 82, 62], CREAM = [40, 62, 90], WOOD = [28, 42, 52], WHITE = '#fffdf6', INK = '#3a2a30';
  const SKIN = { wopp: [208, 58, 64], brumm: [272, 36, 62], kicher: [338, 66, 72], stelz: [36, 84, 62], klebi: [138, 42, 54], schnarch: [188, 40, 60], berta: [38, 40, 90], flutsch: [190, 66, 72], bibber: [74, 44, 64], kuller: [12, 72, 60], zappel: [51, 88, 58] };
  const PAD = 24;
  const star = (x, y, r) => { let s = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * .45 : r; s += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`; } return s + 'z'; };
  const body = (w, h) => `M${-w * .5} ${-h * .4}C${-w * .53} ${-h * .84} ${-w * .33} ${-h} 0 ${-h}C${w * .33} ${-h} ${w * .53} ${-h * .84} ${w * .5} ${-h * .4}C${w * .47} ${-h * .08} ${w * .26} 0 0 0C${-w * .26} 0 ${-w * .47} ${-h * .08} ${-w * .5} ${-h * .4}Z`;
  // moods: 0 calm, 1 worried, 2 panic, 3 dizzy, 4 proud, 5 asleep
  function face(b, x, y, s, mood) {
    const e = 8.2 * s, r = mood === 2 ? 7 * s : mood === 1 ? 6.3 * s : 5.8 * s;
    if (mood === 5) b.ln(`M${x - e - 5 * s} ${y}q${5 * s} ${5 * s} ${10 * s} 0M${x + e - 5 * s} ${y}q${5 * s} ${5 * s} ${10 * s} 0`, 2.3 * s, 1);
    else if (mood === 4) { b.ln(`M${x - e - 5 * s} ${y}q${5 * s} ${-7 * s} ${10 * s} 0M${x + e - 5 * s} ${y}q${5 * s} ${-7 * s} ${10 * s} 0`, 2.3 * s, 1); }
    else for (const d of [-1, 1]) {
      b.dot(x + d * e, y, r, WHITE, { line: 1.7 * s, rim: .2 });
      if (mood === 3) b.ln(`M${x + d * e - 3.4 * s} ${y - 3.4 * s}l${6.8 * s} ${6.8 * s}m0 ${-6.8 * s}l${-6.800 * s} ${6.8 * s}`, 2 * s, 1);
      else b.ink(el(x + d * e + (mood === 1 ? 1.6 * s : d * -.8 * s), y + (mood === 1 ? 2 * s : 0), mood === 2 ? 2.1 * s : 3 * s));
    }
    if (mood === 1 || mood === 2) b.ln(`M${x - e - 6 * s} ${y - 9 * s}l${8 * s} ${-3.5 * s}M${x + e + 6 * s} ${y - 9 * s}l${-8 * s} ${-3.5 * s}`, 2 * s, 1);
    const m = y + 10.500 * s;
    if (mood === 0) b.ln(`M${x - 5.5 * s} ${m - 1}q${5.5 * s} ${6 * s} ${11 * s} 0`, 2.1 * s, 1);
    if (mood === 1) b.ln(`M${x - 6 * s} ${m + 1}q${3 * s} ${-4 * s} ${6 * s} 0t${6 * s} 0`, 2.1 * s, 1);
    if (mood === 2) b.dot(x, m + 2 * s, 4.6 * s, [355, 60, 36], { ry: 5.6 * s, line: 1.8 * s });
    if (mood === 3) { b.wash(`M${x - 6 * s} ${m - 1}h${12 * s}q0 ${7 * s} ${-6 * s} ${7 * s}t${-6 * s} ${-7 * s}z`, [355, 60, 36], { line: 1.8 * s }); b.wash(`M${x} ${m + 1 * s}q${6 * s} 0 ${5 * s} ${8 * s}q${-5 * s} ${2 * s} ${-5 * s} ${-8 * s}z`, [350, 70, 70], { line: 1.300 * s }); }
    if (mood === 5) b.dot(x + 1.500 * s, m + s, 3.200 * s, [355, 50, 36], { ry: 3.800 * s, line: 1.700 * s });
    if (mood === 4) b.wash(`M${x - 7 * s} ${m - 2 * s}h${14 * s}q0 ${9 * s} ${-7 * s} ${9 * s}t${-7 * s} ${-9 * s}z`, [355, 60, 40], { line: 1.8 * s });
  }
  function wopple(kind, mood, z) {
    const K = KINDS[kind], w = K.w, h = K.h, H = SKIN[kind], b = sheet(w + PAD * 2, h + PAD * 2, z, w / 2 + PAD, h + PAD).light(-h, 0), B = kind === 'kuller' ? el(0, -h / 2, w / 2, h / 2) : body(w, h), P = new Path2D(B);
    // hair sits behind and to the sides, because somebody has to stand on top
    if (kind === 'kicher') for (const d of [-1, 1]) for (const [x, y, r] of [[.5, .74, 8], [.62, .58, 7], [.42, .9, 6.5]]) b.dot(d * w * x, -h * y, r, [102, 48, 52], { line: 1.6 });
    if (kind === 'stelz') for (const d of [-1, 1]) b.wash(`M${d * w * .34} ${-h * .9}q${d * 14} -7 ${d * 13} 7q${d * -5} 2 ${d * -10} 3z`, [18, 66, 42], { line: 1.6 });
    if (kind === 'zappel') for (const d of [-1, 1]) b.wash(`M${d * w * .3} ${-h * .92}l${d * 13} -11l${d * -1} 9l${d * 13} -4l${d * -5} 8l${d * 11} 3l${d * -14} 9z`, [14, 74, 50], { line: 1.700 });
    if (kind === 'flutsch') for (const d of [-1, 1]) b.wash(`M${d * w * .44} ${-h * .62}q${d * 15} -12 ${d * 15} 1q${d * -1} 9 ${d * -15} 8z`, [190, 60, 60], { line: 1.700 });
    if (kind === 'schnarch') { b.wash(`M${w * .1} ${-h * .97}Q${w * .5} ${-h * 1.16} ${w * .62} ${-h * .62}Q${w * .42} ${-h * .72} ${w * .3} ${-h * .7}z`, [232, 44, 62], { line: 1.8 }); b.dot(w * .62, -h * .56, 5, WHITE, { line: 1.600 }); }
    if (kind === 'berta') for (const d of [-1, 1]) { b.wash(`M${d * w * .36} ${-h * .84}q${d * 17} 2 ${d * 15} -19q${d * -3} 8 ${d * -18} 8z`, [42, 34, 76], { line: 1.8 }); b.wash(`M${d * w * .42} ${-h * .7}q${d * 20} -8 ${d * 21} 4q${d * -8} 9 ${d * -20} 5z`, H, { line: 1.8 }); }
    b.wash(B, H, { line: 2.2 });
    b.into(() => {
      if (kind === 'wopp') { b.wash(`M${-w} ${-h * .4}Q0 ${-h * .26} ${w} ${-h * .4}V9H${-w}z`, WHITE, { line: 1.8, rim: .2 }); for (let i = -4; i < 5; i++) b.wash(`M${i * 13 - 3} ${-h * .42}h6.500l${i * -1.500} ${h * .5}h-6.500z`, RED, { line: 0 }); }
      if (kind === 'brumm') { b.wash(`M${-w} ${-h * .32}L${-w * .3} ${-h * .3}Q0 ${-h * .2} ${w * .28} ${-h * .62}L${w * .46} ${-h * .9}L${w} ${-h}V9H${-w}z`, [38, 72, 58], { line: 1.8 }); const r = rng(5); for (let i = 0; i < 13; i++) { const x = (r() - .5) * w * .9, y = -r() * h * .3 - 2; b.ln(el(x, y, 2.6 + r() * 1.500, 2.1), 1.8, .7); } }
      if (kind === 'kicher') { b.wash(`M${-w} ${-h * .32}Q0 ${-h * .2} ${w} ${-h * .32}V9H${-w}z`, [196, 52, 62], { line: 1.8 }); for (const x of [-15, 0, 15]) b.dot(x, -h * .12, 3.4, GOLD, { line: 1.300 }); }
      if (kind === 'flutsch') { b.wash(`M${-w} ${-h * .34}Q0 ${-h * .22} ${w} ${-h * .34}V9H${-w}z`, [48, 84, 66], { line: 1.8 }); for (const [x, y, r] of [[-20, .1, 6], [-9, .03, 7], [4, .06, 6], [16, .02, 7], [23, .16, 5]]) b.dot(x, -h * y, r, WHITE, { line: 1.300, rim: .25 }); for (const [x, y] of [[-w * .4, .62], [w * .4, .7]]) b.dot(x, -h * y, 3.200, WHITE, { line: 1, rim: .2 }); }
      if (kind === 'bibber') { b.wash(`M${-w} ${-h * .3}Q0 ${-h * .2} ${w} ${-h * .3}V9H${-w}z`, [26, 40, 48], { line: 1.8 }); for (let i = -2; i < 3; i++) b.ln(`M${i * 12} ${-h * .28}V6`, 1.300, .5); }
      if (kind === 'kuller') { b.wash(`M-9 ${-h - 4}Q${w * .16} ${-h / 2} -9 9H${-w}V${-h - 4}z`, CREAM, { line: 1.700 }); b.wash(`M-20 ${-h - 4}Q${-w * .42} ${-h / 2} -20 9H${-w}V${-h - 4}z`, [208, 56, 56], { line: 1.700 }); b.wash(`M18 ${-h - 4}Q${w * .56} ${-h / 2} 18 9H${w}V${-h - 4}z`, GOLD, { line: 1.700 }); }
      if (kind === 'zappel') { b.wash(`M${-w} ${-h * .28}l8 -7l9 9l9 -9l9 9l9 -9l9 9l9 -9l9 9l9 -9l9 9l9 -9l9 9V9H${-w}z`, [268, 34, 36], { line: 1.8 }); b.wash(`M2 ${-h * .27}l-9 11h6l-3 9l11 -12h-6l4 -8z`, GOLD, { line: 1.300 }); }
      if (kind === 'klebi') { b.wash(`M${-w} ${-h * .3}q7 -5 14 1t14 0t14 -1t14 1t14 0t14 -1t14 1t14 0V9H${-w}z`, [52, 78, 58], { line: 1.8 }); for (const [x, l] of [[-19, 9], [-6, 14], [9, 8], [20, 12]]) b.wash(`M${x - 3.500} ${-h * .5}v${l}q3.500 6 7 0v${-l}z`, [138, 52, 70], { line: 1.300 }); }
      if (kind === 'schnarch') { b.wash(`M${-w} ${-h * .36}Q0 ${-h * .24} ${w} ${-h * .36}V9H${-w}z`, [232, 44, 62], { line: 1.8 }); for (let i = 0; i < 7; i++) b.wash(star((i - 3) * 9 + 2, -h * .14 + (i % 2) * 7 - 3, 3.600), GOLD, { line: .900 }); b.wash(`M${-w * .55} ${-h * .86}Q0 ${-h * 1.02} ${w * .55} ${-h * .86}V${-h * 1.300}H${-w * .55}z`, [232, 44, 62], { line: 1.800 }); }
      if (kind === 'berta') { b.wash(`M${-w * .5} ${-h * .9}Q${-w * .1} ${-h * 1.100} ${-w * .12} ${-h * .62}Q${-w * .3} ${-h * .4} ${-w * .6} ${-h * .55}z`, [20, 36, 38], { line: 1.500 }); b.wash(`M${w * .2} ${-h * .3}Q${w * .36} ${-h * .42} ${w * .6} ${-h * .32}V9H${w * .12}z`, [20, 36, 38], { line: 1.500 }); }
      if (kind === 'stelz') { b.wash(`M${-w} ${-h * .5}Q0 ${-h * .43} ${w} ${-h * .5}V9H${-w}z`, [172, 40, 48], { line: 1.8 }); for (let i = -2; i < 3; i++) b.wash(`M${i * 11 - 2} ${-h * .52}h4l0 ${h * .6}h-4z`, CREAM, { line: 0 }); b.ln(`M0 ${-h * .47}V-3`, 1.500, .6); }
    }, P);
    b.into(() => { b.g.globalCompositeOperation = 'multiply'; b.g.fillStyle = 'rgba(110,84,150,.3)'; b.g.fill(new Path2D(`M${w * .2} ${-h * 1.1}Q${w * .42} ${-h * .4} ${-w * .1} 4H${w}V${-h * 1.100}z`)); b.g.globalCompositeOperation = 'source-over'; b.g.fillStyle = 'rgba(255,253,244,.5)'; b.g.fill(new Path2D(el(-w * .27, -h * .82, w * .1, h * .07))); }, P);
    b.ln(B, 2.3, 1);
    const fy = kind === 'stelz' ? -h * .75 : kind === 'brumm' ? -h * .66 : -h * .68, s = kind === 'kicher' ? .92 : kind === 'berta' ? 1.250 : 1;
    if (kind === 'berta') { b.dot(0, fy + 17, 22, [350, 52, 80], { ry: 12, line: 2 }); for (const d of [-1, 1]) b.ink(el(d * 12, fy + 11, 2)); }
    face(b, 0, fy + (kind === 'berta' ? -2 : kind === 'kuller' ? 6 : 0), s, kind === 'bibber' && mood === 0 ? 1 : mood);
    if (kind === 'bibber') { b.wash(`M${-w * .5} ${-h * .38}Q0 ${-h * .2} ${w * .5} ${-h * .38}v8Q0 ${-h * .04} ${-w * .5} ${-h * .38 + 8}z`, RED, { line: 1.700 }); b.wash(`M${w * .2} ${-h * .25}l9 2l-2 14l-9 -2z`, RED, { line: 1.500 }); b.wash(`M${w * .4} ${-h * .92}q5 7 0 9q-6 -1 0 -9z`, [200, 70, 74], { line: 1.200 }); }
    if (kind === 'berta') { b.wash(`M${-w * .4} ${-h * .3}Q0 ${-h * .1} ${w * .4} ${-h * .3}v6Q0 ${-h * .02} ${-w * .4} ${-h * .3 + 6}z`, RED, { line: 1.600 }); b.wash(`M-8 ${-h * .16}h16l3 11h-22z`, GOLD, { line: 1.800 }); }
    if (kind === 'brumm') b.wash(`M0 ${fy + 7}Q-7 ${fy + 3} -15 ${fy + 9}Q-18 ${fy + 8} -19 ${fy + 4}Q-19 ${fy + 14} -10 ${fy + 13}Q-3 ${fy + 13} 0 ${fy + 9}Q3 ${fy + 13} 10 ${fy + 13}Q19 ${fy + 14} 19 ${fy + 4}Q18 ${fy + 8} 15 ${fy + 9}Q7 ${fy + 3} 0 ${fy + 7}z`, [20, 40, 24], { line: 1.300 });
    if (kind === 'kicher') { b.dot(0, fy + 5, 5.2, RED, { line: 1.7 }); b.wash(Array.from({ length: 7 }, (_, i) => el(-19.500 + i * 6.500, -h * .3 + (3 - Math.abs(3 - i)) * .9, 4.6, 4)).join(''), WHITE, { line: 1.500, rim: .2 }); }
    if (kind === 'wopp') b.wash(`M-7 ${-h * .34}l7 3.500l7 -3.500v8l-7 -3l-7 3z`, GOLD, { line: 1.500 });
    if (kind === 'stelz') b.dot(0, -h * .5, 3.6, GOLD, { line: 1.500 });
    const c = finish(b, { amp: .55, seed: kind.length * 7 + mood, halo: 2, wet: .8 }); c.w = w + PAD * 2; c.h = h + PAD * 2; c.ax = w / 2 + PAD; c.ay = h + PAD; return c;
  }
  // people in the seats: 0 watching, 1 amazed, 2 laughing
  const FOLK = ['cow', 'marmot', 'lady', 'bear', 'goat', 'cap'];
  function folk(kind, mood, z, dim) {
    const b = sheet(72, 78, z, 36, 60).light(-34, 14), COL = { cow: CREAM, marmot: [28, 48, 56], lady: [24, 56, 78], bear: [18, 38, 44], goat: [50, 16, 82], cap: [22, 50, 72] }[kind], COAT = { cow: [208, 40, 56], marmot: [130, 28, 50], lady: [330, 44, 60], bear: [44, 60, 58], goat: [262, 28, 58], cap: [12, 52, 54] }[kind];
    b.wash('M-24 18Q-24 -5 0 -6Q24 -5 24 18z', COAT);
    if (kind === 'cow' || kind === 'goat') { b.wash(kind === 'cow' ? 'M-15 -36q-10 -2 -9 -12q3 6 13 6zM15 -36q10 -2 9 -12q-3 6 -13 6z' : 'M-9 -38q-2 -12 -11 -15q9 -2 16 13zM9 -38q2 -12 11 -15q-9 -2 -16 13z', [42, 30, 74]); b.wash('M-16 -29q-13 -4 -14 4q6 5 14 1zM16 -29q13 -4 14 4q-6 5 -14 1z', COL); }
    if (kind === 'marmot' || kind === 'bear') { b.dot(-13, -38, 6, COL); b.dot(13, -38, 6, COL); }
    if (kind === 'lady') b.wash('M-20 -14Q-24 -44 0 -44Q24 -44 20 -14z', [24, 50, 34]);
    b.dot(0, -23, 18, COL, { ry: 19 });
    if (kind === 'cow') { b.glaze('M2 -44Q22 -40 19 -22Q8 -20 2 -44z', Paint.hsl([20, 34, 38]), .8); b.dot(0, -14, 11, [350, 48, 80], { ry: 7.500, line: 1.500 }); }
    if (kind === 'marmot') b.wash('M-3.500 -9h7v6h-7z', WHITE, { line: 1.200, rim: .1 });
    if (kind === 'goat') b.wash('M-5 -6q5 14 10 0z', [50, 12, 88], { line: 1.500 });
    if (kind === 'lady') b.wash('M-27 -33Q0 -44 27 -33Q14 -38 13 -44Q0 -56 -13 -44Q-14 -38 -27 -33z', [48, 74, 60]);
    if (kind === 'cap') b.wash('M-18 -31Q-17 -46 0 -46Q17 -46 18 -31Q26 -30 25 -27H-18z', [212, 36, 44]);
    if (mood === 2) b.ln('M-11 -24q4 -6 8 0M3 -24q4 -6 8 0', 2.2, 1); else for (const x of [-7, 7]) { if (mood === 1) b.dot(x, -26, 5, WHITE, { line: 1.500, rim: .1 }); b.ink(el(x, -26, 2.300)); }
    if (mood === 0) b.ln('M-5 -14q5 4 10 0', 2, 1); if (mood === 1) b.dot(0, -12, 3.800, [355, 50, 34], { ry: 4.800, line: 1.500 }); if (mood === 2) b.wash('M-8 -16h16q-1 10 -8 10t-8 -10z', [355, 56, 40], { line: 1.600 });
    if (mood === 1) b.dot(-20, 0, 5, COL, { line: 1.500 }), b.dot(20, 0, 5, COL, { line: 1.500 });
    const c = finish(b, { amp: .6, seed: kind.length + mood, wet: .9 }), g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(96,52,66,${dim})`; g.fillRect(0, 0, c.width, c.height); c.w = 72; c.h = 78; c.ax = 36; c.ay = 60; return c;
  }
  // inside of the tent: x from -X to X, y from -T (roof) to B (sawdust), podium top at 0
  function tent(town, X, T, B, z) {
    const b = sheet(X * 2, T + B, z, X, T).light(-T, 40), H = town.hue, n = 18, fan = X * 2.6, top = -T - 140, r = rng(town.name.length);
    b.wash(`M${-X} ${-T}H${X}V${B}H${-X}z`, town.gala ? [45, 82, 70] : CREAM, { line: 0, rim: 0 });
    for (let i = 0; i < n; i += 2) { const a = -fan + i / n * fan * 2, c = a + fan * 2 / n; b.wash(`M0 ${top}L${a} 0H${c}z`, H, { line: 1.600, rim: .3 }); }
    b.g.save(); b.g.globalCompositeOperation = 'multiply'; let q = b.g.createLinearGradient(0, -T, 0, 0); q.addColorStop(0, 'rgba(120,70,110,.62)'); q.addColorStop(.55, 'rgba(168,110,120,.2)'); q.addColorStop(1, 'rgba(120,64,84,.42)'); b.g.fillStyle = q; b.g.fillRect(-X, -T, X * 2, T + 20); b.g.restore();
    // two beams of light that meet at the podium
    for (const d of [-1, 1]) { b.g.fillStyle = 'rgba(255,244,196,.26)'; b.g.fill(new Path2D(`M${d * 250} ${-T}L${d * 300} ${-T}L${d * -96} 100L${d * 96} 100z`)); }
    for (const d of [-1, 1]) { b.light(-T, 60).wash(`M${d * 176 - 7} ${-T}h14V34h-14z`, WOOD, { line: 2 }); for (let y = -T + 20; y < 20; y += 62) b.wash(`M${d * 176 - 7} ${y}l14 -12v14l-14 12z`, H, { line: 1.300 }); }
    for (const [y, sag] of [[-505, 60], [-300, 44]]) for (const [x0, x1] of [[-176, 176], [176, 528], [-528, -176]]) {
      b.ln(`M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`, 1.800, .8); const m = 11;
      for (let i = 1; i < m; i++) { const t = i / m, x = x0 + (x1 - x0) * t, yy = y + sag * 4 * t * (1 - t); b.light(yy, yy + 22).wash(`M${x - 11} ${yy - 1}h22l-11 23z`, [RED, GOLD, [196, 46, 58], [104, 34, 54]][(i + (y & 3)) % 4], { line: 1.500 }); }
    }
    // benches
    [[-96, 40], [-56, 42], [-14, 48]].forEach(([y, h], i) => b.light(y, y + h).wash(`M${-X} ${y}Q0 ${y + 14} ${X} ${y}V${y + h}Q0 ${y + h + 14} ${-X} ${y + h}z`, [14 + i * 3, 34, 38 + i * 4], { line: 1.800 }));
    // sawdust, then the ring
    b.light(20, B).wash(`M${-X} 44Q0 20 ${X} 44V${B}H${-X}z`, [38, 56, 70], { line: 0 });
    for (let i = 0; i < 260; i++) { const x = (r() - .5) * X * 2, y = 56 + r() * (B - 56), s = 5 + r() * 16; b.g.strokeStyle = r() < .5 ? 'rgba(150,100,52,.3)' : 'rgba(255,240,200,.45)'; b.g.lineWidth = 1.500; b.g.stroke(new Path2D(`M${x} ${y}q${s / 2} ${r() * 4 - 2} ${s} 0`)); }
    b.g.fillStyle = 'rgba(255,246,206,.42)'; b.g.fill(new Path2D(el(0, 84, 190, 36)));
    b.light(20, 56).wash(`M${-X} 44Q0 14 ${X} 44V68Q0 38 ${-X} 68z`, RED, { line: 2.200 }); for (let x = -X + 30; x < X; x += 58) { const y = 56 - 15 * (1 - (x / X) ** 2); b.wash(star(x, y, 8.500), GOLD, { line: 1.300 }); }
    return finish(b, { amp: 1.100, seed: town.name.length, line: .72, wet: .95 });
  }
  function podium(z) {
    const b = sheet(150, 100, z, 75, 20).light(0, 62), p = 'M-46 3L-60 58Q0 72 60 58L46 3z'; b.wash(p, [212, 52, 50], { line: 2.200 });
    b.into(() => { for (let i = -3; i < 4; i++) b.wash(`M${i * 15} 0L${i * 19.500 + 9} 34L${i * 15 + 15} 0z`, GOLD, { line: 1.400 }); b.g.globalCompositeOperation = 'multiply'; b.g.fillStyle = 'rgba(80,64,140,.34)'; b.g.fill(new Path2D('M22 0L30 72H70V0z')); b.g.globalCompositeOperation = 'source-over'; }, new Path2D(p)); b.ln(p, 2.200, 1);
    b.wash('M-60 54Q0 68 60 54v7Q0 76 -60 61z', RED, { line: 1.800 }); b.light(-10, 10).wash(el(0, 3, 47, 9), CREAM, { line: 2.200 });
    const c = finish(b, { amp: .8, seed: 4, halo: 2.200 }); c.w = 150; c.h = 100; c.ax = 75; c.ay = 20; return c;
  }
  // the title: a tent in the meadow under the mountains
  function meadow(W, H, z, hz, s, m) {
    const b = sheet(W, H, z), r = rng(12); b.light(0, hz).wash(`M0 0H${W}V${H}H0z`, [200, 48, 80], { line: 0, rim: 0 });
    const cloud = (x, y, s) => { b.g.globalAlpha = .85; b.g.fillStyle = '#fffdf6'; for (const [a, c, q] of [[-26, 2, 15], [-8, -7, 21], [15, -3, 18], [32, 4, 12]]) b.g.fill(new Path2D(el(x + a * s, y + c * s, q * s * 1.200, q * s * .8))); b.g.globalAlpha = 1; };
    cloud(m - 130, H * .17, 1.200); cloud(m + 150, H * .24, 1); cloud(m + 10, H * .06, .9); if (W > 700) { cloud(m - 420, H * .1, 1.500); cloud(m + 430, H * .12, 1.400); }
    const low = (H - hz) / 3, range = (y, amp, st, Hu, sd) => { const q = rng(sd); let d = `M-20 ${hz + 40}L-20 ${y}`; const pk = []; for (let x = -20; x < W + st; x += st) { const px = x + st * (.4 + q() * .2), py = y - amp * (.45 + q() * .55); pk.push([px, py]); d += `L${px} ${py}L${x + st} ${y - amp * q() * .2}`; } b.light(y - amp, hz).wash(d + `V${hz + 40}z`, Hu, { line: 1.600, rim: .25 }); return pk; };
    for (const [x, y] of range(hz - 30, hz * .3, 130, [222, 26, 70], 8)) b.wash(`M${x} ${y}L${x - 17} ${y + 27}l9 -4l6 8l7 -7l9 5z`, WHITE, { line: 1.200, rim: .1 });
    range(hz + 4, hz * .12, 170, [150, 26, 56], 5);
    b.light(hz - 20, H).wash(`M0 ${hz + 8}Q${W * .3} ${hz - 24} ${W * .55} ${hz + 4}T${W} ${hz - 8}V${H}H0z`, [96, 40, 62], { line: 1.800 }); b.wash(`M0 ${hz + low}Q${W * .35} ${hz + low * .6} ${W * .6} ${hz + low}T${W} ${hz + low * .7}V${H}H0z`, [88, 44, 56], { line: 1.500 });
    // fir trees
    for (let i = 0; i < W / 46; i++) { const x = r() * W, y = hz + 4 + r() * 14, q = .6 + r() * .5; if (Math.abs(x - m) < 165 * s) continue; b.light(y - 50 * q, y).wash(`M${x} ${y - 52 * q}l${13 * q} ${24 * q}h${-6 * q}l${10 * q} ${20 * q}h${-34 * q}l${10 * q} ${-20 * q}h${-6 * q}z`, [152, 34, 36], { line: 1.500 }); }
    // the tent
    const ty = hz + 40, w = 158 * s, roof = 92 * s, wall = 74 * s, y0 = ty - wall, top = y0 - roof;
    b.g.fillStyle = 'rgba(60,70,60,.28)'; b.g.fill(new Path2D(el(m, ty + 2, w * 1.100, 13 * s))); b.light(y0, ty);
    const wd = `M${m - w * .86} ${y0}H${m + w * .86}V${ty}Q${m} ${ty + 12 * s} ${m - w * .86} ${ty}z`; b.wash(wd, CREAM, { line: 2 }); b.into(() => { for (let i = -6; i < 6; i += 2) b.wash(`M${m + i * w * .145} ${y0}h${w * .145}v${wall + 20}h${-w * .145}z`, RED, { line: 1.200 }); }, new Path2D(wd));
    b.wash(`M${m} ${y0 + 8 * s}Q${m - 8 * s} ${ty - 20 * s} ${m - 30 * s} ${ty + 9 * s}Q${m} ${ty + 13 * s} ${m + 30 * s} ${ty + 9 * s}Q${m + 8 * s} ${ty - 20 * s} ${m} ${y0 + 8 * s}z`, [340, 30, 26], { line: 1.800 });
    const rd = `M${m} ${top}Q${m - w * .3} ${y0 - roof * .3} ${m - w} ${y0}Q${m} ${y0 + 18 * s} ${m + w} ${y0}Q${m + w * .3} ${y0 - roof * .3} ${m} ${top}z`; b.light(top, y0 + 10).wash(rd, CREAM, { line: 2.200 });
    b.into(() => { for (let i = -5; i < 5; i += 2) { const a = i / 5 * w * 1.04, c = (i + 1) / 5 * w * 1.040; b.wash(`M${m} ${top - 4}Q${m + a * .3} ${y0 - roof * .3} ${m + a} ${y0 + 20 * s}H${m + c}Q${m + c * .3} ${y0 - roof * .3} ${m} ${top - 4}z`, RED, { line: 1.300 }); } b.g.globalCompositeOperation = 'multiply'; b.g.fillStyle = 'rgba(110,84,150,.26)'; b.g.fill(new Path2D(`M${m + 10} ${top}Q${m + w * .3} ${y0 - 20} ${m + w * .4} ${y0 + 30}H${m + w * 1.1}V${top}z`)); b.g.globalCompositeOperation = 'source-over'; }, new Path2D(rd)); b.ln(rd, 2.200, 1);
    for (let i = 0; i < 11; i++) { const t = (i + .5) / 11, x = m - w + 2 * w * t, y = y0 + 36 * s * t * (1 - t); b.wash(`M${x - w / 11} ${y - 2}h${2 * w / 11}q0 ${13 * s} ${-w / 11} ${13 * s}t${-w / 11} ${-13 * s}z`, i % 2 ? GOLD : [208, 46, 58], { line: 1.400 }); }
    b.ln(`M${m} ${top + 2}V${top - 30 * s}`, 2.600, 1); b.wash(`M${m} ${top - 30 * s}q${15 * s} -6 ${30 * s} 3q${-9 * s} ${7 * s} ${2 * s} ${14 * s}q${-16 * s} -7 ${-32 * s} 0z`, GOLD, { line: 1.600 });
    for (let i = 0; i < 130; i++) { const x = r() * W, y = ty + 24 + r() * (H - ty - 24); b.g.strokeStyle = 'rgba(52,98,58,.4)'; b.g.lineWidth = 1.600; b.g.stroke(new Path2D(`M${x} ${y}q-2 -6 -5 -8M${x} ${y}q0 -7 2 -10M${x} ${y}q3 -5 7 -6`)); if (i % 6 === 0) b.dot(x + 9, y - 6, 3, i % 4 ? WHITE : GOLD, { line: 1 }); }
    const c = finish(b, { amp: 1, seed: 6, line: .8 }); c.ty = ty; c.m = m; return c;
  }
  // a white glove that gives the nudge, pointing right
  function glove(z) { const b = sheet(84, 56, z, 64, 28).light(-16, 16); b.wash('M-60 -9Q-46 -14 -38 -10V11Q-48 14 -60 9z', RED); b.wash('M-40 -12Q-24 -19 -14 -10L9 -8Q17 -6 16 -1Q15 4 8 4H-6Q-3 8 -7 12Q-14 19 -28 16Q-40 14 -40 11z', WHITE, { line: 2.200, rim: .3 }); b.ln('M-8 4H-18M-7 11H-17M-30 -7q8 -3 12 3', 1.700); const c = finish(b, { amp: .6, seed: 3, halo: 1.500 }); c.w = 84; c.h = 56; c.ax = 64; c.ay = 28; return c; }
  // a pigeon, sitting (0) or flying (1), looking left
  function bird(up, z) { const b = sheet(70, 60, z, 36, 40).light(-24, 6), G = [222, 14, 66]; if (up) b.wash('M2 -16Q0 -38 20 -37Q14 -24 16 -12z', [222, 16, 56], { line: 1.700 }); b.wash('M-10 -18Q-14 -30 -22 -29Q-31 -28 -29 -20Q-28 -4 -8 -1Q10 1 28 -13Q14 -14 6 -19Q-2 -23 -10 -18z', G, { line: 2 }); b.into(() => b.wash('M-32 -17Q-20 -11 -12 -17V-7H-32z', [160, 30, 50], { line: 0 })); if (!up) b.wash('M-4 -14Q8 -20 24 -12Q12 -2 0 -6z', [222, 16, 54], { line: 1.600 }); b.wash('M-29 -24l-9 3l9 2z', GOLD, { line: 1.400 }); b.ink(el(-23.500, -24, 2)); if (!up) b.ln('M-6 -1v7M2 -1v7', 2, 1); const c = finish(b, { amp: .5, seed: 2 + up, halo: 1.600 }); c.w = 70; c.h = 60; c.ax = 36; c.ay = 40; return c; }
  function pie(z) { const b = sheet(64, 52, z, 32, 28).light(-18, 12); b.wash('M-22 2H22L16 14H-16z', [30, 58, 56], { line: 2 }); b.wash('M-25 3q-4 -8 5 -10q0 -9 10 -8q4 -8 12 -4q9 -3 11 6q9 0 9 9q6 5 -1 8q-6 3 -11 -1q-6 4 -12 0q-6 4 -12 0q-7 4 -11 0z', WHITE, { line: 1.800, rim: .35 }); b.dot(1, -17, 5, RED, { line: 1.500 }); const c = finish(b, { amp: .5, seed: 5, halo: 1.600 }); c.w = 64; c.h = 52; c.ax = 32; c.ay = 28; return c; }
  function cream(z) { const b = sheet(56, 44, z, 28, 22).light(-14, 14); b.wash('M-20 -2q-6 -12 6 -12q8 -8 16 -1q12 -2 14 8q8 6 0 12q2 9 -6 8q-3 6 -8 0q-8 7 -12 -1q-12 3 -10 -8z', WHITE, { line: 1.700, rim: .35 }); const c = finish(b, { amp: .5, seed: 6 }); c.w = 56; c.h = 44; c.ax = 28; c.ay = 22; return c; }
  // other things to stand on: a barrel and a big ball
  function barrel(z) { const b = sheet(110, 100, z, 55, 20).light(0, 62), p = 'M-29 3Q-46 32 -29 62Q0 70 29 62Q46 32 29 3z'; b.wash(p, WOOD, { line: 2.200 }); b.into(() => { for (const x of [-18, -6, 7, 19]) b.ln(`M${x} 0Q${x * 1.500} 32 ${x} 68`, 1.500, .6); for (const y of [15, 45]) b.wash(`M-50 ${y}Q0 ${y + 9} 50 ${y}v8Q0 ${y + 17} -50 ${y + 8}z`, [212, 14, 52], { line: 1.700 }); b.g.globalCompositeOperation = 'multiply'; b.g.fillStyle = 'rgba(80,64,140,.3)'; b.g.fill(new Path2D('M14 0Q30 30 16 72H60V0z')); b.g.globalCompositeOperation = 'source-over'; }, new Path2D(p)); b.ln(p, 2.200, 1); b.light(-10, 10).wash(el(0, 3, 29, 7), [32, 46, 66], { line: 2.200 }); const c = finish(b, { amp: .8, seed: 4, halo: 2.200 }); c.w = 110; c.h = 100; c.ax = 55; c.ay = 20; return c; }
  function ball(z) { const b = sheet(90, 90, z, 45, 45).light(-34, 34), p = el(0, 0, 33); b.wash(p, CREAM, { line: 2.200 }); b.into(() => { for (let i = 0; i < 6; i += 2) { const a = i / 6 * TAU, c = a + TAU / 6; b.wash(`M0 0L${Math.cos(a) * 50} ${Math.sin(a) * 50}L${Math.cos(a + .52) * 60} ${Math.sin(a + .52) * 60}L${Math.cos(c) * 50} ${Math.sin(c) * 50}z`, [RED, [212, 52, 50], GOLD][i / 2], { line: 1.700 }); } b.wash(star(0, 0, 11), CREAM, { line: 1.600 }); }, new Path2D(p)); b.ln(p, 2.200, 1); const c = finish(b, { amp: .7, seed: 8, halo: 2.200 }); c.w = 90; c.h = 90; c.ax = 45; c.ay = 45; return c; }
  return { bird, pie, cream, barrel, ball, wopple, folk, FOLK, tent, podium, meadow, glove, SKIN, INK, star };
})();
