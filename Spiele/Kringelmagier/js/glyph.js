'use strict';
/* Kringelmagier: reads a drawn stroke. Knows nine signs, one stroke each. No page access, so it can be tested alone.
   Four forms:    strich (line), kreis (circle), dach (roof ^), zack (zigzag)
   Five elements: feuer (triangle), eis (icicle V), wind (spiral), wald (loop, like a vine), schwer (star, for gravity)
   It almost never refuses: a messy sign still works, only weaker. How clean it was comes back as q. */
const Glyph = (() => {
  const FORMS = ['strich', 'kreis', 'dach', 'zack'], ELEMS = ['feuer', 'eis', 'wind', 'wald', 'schwer'], TAU = Math.PI * 2;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function resample(p, n) {
    let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]);
    const step = L / (n - 1), out = [{ x: p[0].x, y: p[0].y }]; let acc = 0, prev = p[0];
    for (let i = 1; i < p.length; i++) {
      let d = dist(prev, p[i]);
      while (acc + d >= step && d > 0 && out.length < n) {
        const t = (step - acc) / d, q = { x: prev.x + (p[i].x - prev.x) * t, y: prev.y + (p[i].y - prev.y) * t };
        out.push(q); prev = q; d = dist(prev, p[i]); acc = 0;
      }
      acc += d; prev = p[i];
    }
    while (out.length < n) out.push({ x: p[p.length - 1].x, y: p[p.length - 1].y });
    return { p: out, L };
  }
  function smooth(p, times) {
    for (let k = 0; k < times; k++) p = p.map((q, i) => i && i < p.length - 1 ? { x: (p[i - 1].x + 2 * q.x + p[i + 1].x) / 4, y: (p[i - 1].y + 2 * q.y + p[i + 1].y) / 4 } : q);
    return p;
  }
  function offChord(p, i, j) { // farthest point from the line i-j
    const a = p[i], b = p[j], c = dist(a, b) || 1e-6; let m = 0, at = i;
    for (let k = i + 1; k < j; k++) { const d = Math.abs((b.x - a.x) * (a.y - p[k].y) - (a.x - p[k].x) * (b.y - a.y)) / c; if (d > m) { m = d; at = k; } }
    return { m, at, c };
  }
  function corners(p, eps) { // Ramer-Douglas-Peucker, returns indices
    const keep = [0, p.length - 1], go = (i, j) => { const o = offChord(p, i, j); if (o.m > eps && j - i > 1) { keep.push(o.at); go(i, o.at); go(o.at, j); } };
    go(0, p.length - 1); return keep.sort((a, b) => a - b);
  }
  const turn = (a, b, c) => { let d = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  function crossing(p) { // the biggest loop the stroke closes with itself
    let best = null;
    for (let i = 0; i < p.length - 3; i++) for (let j = i + 2; j < p.length - 1; j++) {
      const a = p[i], b = p[i + 1], c = p[j], d = p[j + 1], r = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (Math.abs(r) < 1e-9) continue;
      const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / r, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / r;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (!best || j - i > best.j - best.i)) best = { i, j };
    }
    return best;
  }
  function hull(p) {
    const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y), half = q => { const h = []; for (const c of q) { while (h.length > 1 && (h[h.length - 1].x - h[h.length - 2].x) * (c.y - h[h.length - 2].y) - (h[h.length - 1].y - h[h.length - 2].y) * (c.x - h[h.length - 2].x) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
    return half(s).concat(half(s.reverse()));
  }
  const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;
  // How much of the shape its largest inner triangle fills: triangle 1, square .5, any ellipse .41. Stretching does not change it.
  function threeness(p) {
    const h = hull(p), A = area(h) || 1e-6; let m = 0, t = null;
    for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) for (let k = j + 1; k < h.length; k++) { const q = Math.abs((h[j].x - h[i].x) * (h[k].y - h[i].y) - (h[k].x - h[i].x) * (h[j].y - h[i].y)) / 2; if (q > m) { m = q; t = [h[i], h[j], h[k]]; } }
    return { r: m / A, t, A };
  }

  // ---- what a stroke looks like, in numbers that do not depend on its size or place
  function look(raw) {
    const pts = raw.filter((q, i) => !i || dist(q, raw[i - 1]) > .5); if (pts.length < 2) return null;
    const N = 64, rs = resample(pts, N); if (rs.L < 22) return null; const p = smooth(rs.p, 2), xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), D = Math.hypot(x1 - x0, y1 - y0) || 1;
    let len = 0; for (let i = 1; i < N; i++) len += dist(p[i - 1], p[i]); const chord = dist(p[0], p[N - 1]), far = offChord(p, 0, N - 1), dev = far.m / Math.max(chord, D * .05), a = p[0], b = p[N - 1];
    let W = 0, A = 0; for (let i = 2; i < N - 2; i++) { const t = turn(p[i - 1], p[i], p[i + 1]); W += t; A += Math.abs(t); }
    const X = crossing(p), T = threeness(p), c = corners(p, D * .085); let pos = 0, neg = 0; for (let i = 1; i < c.length - 1; i++) { const t = turn(p[c[i - 1]], p[c[i]], p[c[i + 1]]); if (t > 0) pos += t; else neg -= t; }
    return { p, x0, y0, x1, y1, D, L: rs.L, len, chord, far, dev, W, A, X, T, c, pos, neg, w: Math.abs(W) / TAU, same: Math.abs(W) / Math.max(A, 1e-6), gap: chord / D, tail1: X ? X.i / N : 0, tail2: X ? 1 - (X.j + 1) / N : 0, vx: (p[far.at].x - (a.x + b.x) / 2) / D, vy: (p[far.at].y - (a.y + b.y) / 2) / D };
  }
  function numbers(f) {
    const cap = (v, m) => Math.min(v, m) / m, cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2, v = [f.chord / f.len, cap(f.dev, 2), cap(f.w, 3.5), f.same, f.gap, cap(f.A / TAU, 3.5), f.T.r, f.tail1 * 2, f.tail2 * 2, f.X ? (f.X.j - f.X.i) / 64 : 0, f.X ? 1 : 0, cap(f.pos / Math.PI, 3), cap(f.neg / Math.PI, 3), f.vx * 2, f.vy * 2, (f.x1 - f.x0 - f.y1 + f.y0) / (f.x1 - f.x0 + f.y1 - f.y0 + 1), Math.min(f.c.length, 9) / 9, area(hull(f.p)) / (f.D * f.D) * 2];
    for (let i = 0; i < 16; i++) { const q = f.p[Math.round(i * 4.2)]; v.push((q.x - cx) / f.D * 2, (q.y - cy) / f.D * 2); } return v;
  }
  // ---- a small network, trained on 480000 deliberately messy strokes, says which sign it is most likely meant to be
  const KEYS = [...FORMS, ...ELEMS], NET = [[[170,-129,-10,34,-11,-117,137,69,52,-106,-106,-49,9,45,-44,-80,-65,132,-54,7,0,197,101,75,103,-56,25,126,47,166,-59,-26,-77,122,-162,22,-68,-98,90,-34],[-46,-67,8,-60,66,27,-28,14,-14,29,-14,-96,-5,55,-31,48,-53,-4,33,-23,-60,-95,57,-39,-20,-1,76,63,-46,-33,-26,41,90,22,-54,-43,-3,7,40,69],[-31,26,-56,-39,-27,161,-78,-33,14,108,76,197,-16,-101,28,-44,65,-205,-165,-21,75,130,-172,-22,92,60,-113,-162,-46,-15,-77,-53,62,27,56,44,-51,64,-17,-92],[14,17,21,15,-78,-60,-20,29,3,-64,-17,4,0,-17,29,0,66,142,-17,0,-23,-33,12,50,20,19,-115,62,8,24,-10,-1,7,-1,6,-51,23,-29,12,-56],[83,-76,-97,-72,109,59,22,-104,29,82,116,-113,145,95,-46,57,-133,88,-45,-19,129,60,-72,-92,56,70,76,59,10,44,-134,-62,39,82,-79,132,-131,-181,-19,-13],[20,19,-53,14,-13,5,-9,-29,27,44,-61,277,-34,-161,-29,-89,27,-176,-66,94,-41,39,45,-42,-43,15,57,-109,18,55,33,17,8,57,-26,-25,-130,62,-24,-140],[145,-105,240,-8,-28,75,-91,243,6,19,-37,-194,358,-12,-215,-12,-143,62,48,290,-237,-252,-12,-28,-260,58,-88,-216,57,22,94,-71,-31,70,-22,-4,-99,-280,30,97],[38,-61,103,-34,-23,-76,0,-98,30,34,11,-6,42,84,-5,-23,-28,26,-48,-2,37,20,-24,-287,26,32,-3,18,25,14,0,-39,13,15,-26,30,-126,-24,38,70],[69,-66,-246,-22,47,17,21,-21,-2,23,21,-6,31,-247,5,-25,-18,64,6,-22,50,19,-26,74,20,13,-4,15,38,30,-29,-16,-25,-1,-12,14,-71,-75,42,110],[-36,211,49,202,-136,15,5,-16,-12,-12,-55,-13,13,43,12,-1,61,10,140,10,-31,-60,-15,30,-33,-27,41,-9,-30,-48,7,41,-12,-65,154,-42,80,-22,-79,-153],[15,81,-24,155,-114,17,-7,-34,-6,5,-38,23,3,-58,5,-10,14,39,111,-17,-5,-5,-10,-15,27,3,24,9,15,-44,58,-4,-3,-11,75,-11,-34,2,-55,-40],[-7,0,77,-31,19,226,-94,-55,-64,56,71,106,-19,32,54,29,-67,-112,33,-55,-14,-108,-167,-19,-29,67,30,-156,-67,-44,-33,-8,46,74,97,-2,-47,85,-34,20],[-17,8,-45,-8,35,212,-137,33,-23,99,70,87,12,-4,22,32,-57,-94,34,-6,181,-73,-123,-34,-88,77,26,-184,-30,-44,-49,-1,87,87,45,23,72,71,-107,13],[7,18,3,8,14,1,3,-1,-4,0,-10,6,-16,1,-7,95,-9,-14,-27,-18,-17,11,-5,1,-3,-14,-3,3,34,-12,1,-18,-1,-3,-6,5,-3,-25,16,12],[-1,2,9,4,-71,-3,43,3,45,-19,1,6,-9,3,7,5,12,-14,63,-16,19,-7,1,12,-21,-7,-26,3,-71,-16,-95,-51,-13,-19,-5,25,-2,-10,-29,1],[47,19,10,121,-4,-9,2,-21,-112,-25,60,-26,-52,35,-43,-32,-10,-26,-30,40,45,-46,15,89,-82,-152,-2,-15,2,-19,43,-24,-31,-12,-8,-54,32,28,-42,133],[-16,137,-168,-43,-56,-232,-56,-168,-28,56,44,22,-7,-156,53,-29,106,26,-115,4,8,234,104,13,56,29,-147,141,-1,-64,113,8,-44,-186,136,-51,-20,18,-95,-191],[-174,71,-14,-34,8,6,-109,-61,-88,51,107,-39,-98,61,86,103,77,6,-3,-44,40,-17,-42,-13,-8,-1,2,-48,-86,-97,89,79,80,-120,64,-6,26,59,-65,72],[23,-34,5,-14,25,13,-6,-21,10,-22,-7,-2,18,-14,-29,-33,-33,-19,-35,-4,-13,16,90,-28,19,-3,3,-12,-15,25,-18,14,19,-106,54,34,0,29,71,8],[-7,-3,32,-15,38,9,44,12,-8,54,-18,27,-20,-7,-36,-10,6,60,-2,42,-38,-23,-3,14,54,-69,-42,-24,-2,40,49,101,39,48,19,70,-25,11,-58,-6],[-7,-13,-10,-6,10,10,25,7,-27,-42,15,15,16,-31,31,-39,16,1,9,35,76,-36,22,4,11,4,19,20,-28,-2,-15,27,-5,-25,12,2,22,-9,-17,8],[-23,-7,-20,-24,-58,3,-101,16,-40,-68,-61,-13,32,-14,-6,17,1,28,-69,21,-31,10,-33,-54,3,8,55,6,41,-16,25,30,-106,-20,28,116,-26,4,1,-18],[2,5,-18,-2,28,38,27,21,4,-57,13,0,-25,-54,16,-32,25,-4,8,50,59,6,3,-24,17,10,0,17,-2,1,2,-18,9,39,-20,-22,50,-29,-52,8],[-11,-29,-24,64,-51,-21,-149,2,-101,-122,-66,-10,5,48,50,-9,1,-40,-60,-36,36,12,6,9,-19,70,23,-8,-16,-38,-29,-38,-153,-25,-18,-13,-8,12,6,12],[-25,13,13,-6,-19,6,15,8,-17,-47,25,-18,-39,-36,47,-24,7,6,2,66,49,-24,-58,3,-20,11,-7,1,13,-37,18,-11,4,50,-53,10,35,-8,-51,-6],[27,17,11,85,40,-9,-45,8,-14,-26,30,6,-14,12,17,-15,-9,-57,-4,-34,27,3,13,13,-47,65,-21,-6,2,-74,-89,-93,-20,-23,-60,-153,23,-1,-19,26],[22,15,-11,10,-5,-45,21,-1,40,-7,29,13,-5,-16,40,1,-10,0,-13,-33,-10,20,-35,-20,-15,-1,-1,8,-13,-36,15,20,-2,37,-47,-2,10,-61,-23,-28],[10,31,7,55,49,9,32,24,30,11,82,8,-2,9,54,17,-30,-49,-2,-17,50,-7,48,21,-26,56,2,8,6,-38,-80,-86,30,-21,-40,-145,3,-13,13,6],[3,23,1,24,19,6,-3,2,34,24,-1,-4,-15,27,33,-25,-17,0,-9,-14,-21,2,-58,19,-33,3,6,-16,-29,12,1,20,-14,34,13,-4,9,-32,-23,0],[-34,51,9,24,43,-10,31,6,36,23,44,-9,12,-28,25,-26,-7,-26,5,16,21,-17,14,40,-13,65,25,1,44,-57,-20,-79,3,-21,-14,-81,40,-15,59,-22],[-24,-9,22,5,-19,-10,-20,36,20,1,-5,-13,-7,6,38,-88,-16,6,9,-30,-37,0,-28,-17,-21,13,14,-3,-68,45,-12,24,15,-7,32,24,15,20,-15,-18],[-18,-22,-18,23,42,15,-2,25,21,8,45,12,-5,-10,30,18,-32,-18,1,0,-24,-1,-32,2,21,-1,18,10,37,-17,64,1,2,4,47,-36,49,-15,47,12],[-15,-29,-3,-1,-25,1,-39,24,15,11,14,12,-6,-9,63,-144,-25,32,12,6,6,-6,-24,-6,-18,18,6,4,-89,33,7,17,1,-12,43,-7,-15,10,4,27],[25,-9,22,28,92,-9,33,-13,-22,44,66,-4,23,10,17,-3,-34,9,33,14,-47,10,13,15,32,8,-24,-12,23,72,103,29,77,29,-3,13,-18,15,-15,-14],[-3,-8,-5,6,-4,17,-12,-19,-2,24,1,-2,19,-11,25,-141,-51,9,-2,17,21,-13,46,12,-2,2,7,20,-100,26,-13,38,6,-5,6,37,9,-6,4,-7],[1,-39,7,30,96,25,44,-5,33,46,64,-9,-5,-7,17,7,-28,24,7,44,-51,-1,-7,-9,16,-9,7,-16,-1,80,113,-7,49,-2,55,18,13,-1,-49,-9],[-2,-5,-24,-2,0,30,4,-28,-11,-26,3,-20,1,4,32,-95,-21,-23,15,14,-12,6,79,-22,23,-9,-8,-9,-38,-6,-14,16,-8,3,3,12,-14,-2,-13,2],[-16,4,13,-10,42,4,22,-11,38,25,33,14,10,-11,39,-39,4,14,-7,7,-27,-4,-10,-11,-10,-20,-1,5,18,29,28,-19,19,-4,25,-44,19,2,-32,-17],[6,10,0,-7,-27,9,-9,4,-30,34,5,-3,-25,-7,54,-52,-24,20,5,16,15,-8,42,-9,27,12,-1,4,2,-24,6,1,0,3,-26,-5,31,-26,-7,2],[-9,-10,9,-18,23,1,3,46,40,13,29,21,16,3,37,-16,-18,-18,31,3,16,-5,17,-16,19,-53,8,-20,46,-62,-39,-36,27,-4,-40,-71,-8,-1,6,5],[22,20,-7,-9,-27,-9,-6,-14,-19,-28,39,4,3,-28,43,40,-24,-3,5,26,33,-20,16,1,13,-25,-22,-9,7,-40,7,-13,13,55,-25,-3,43,-12,-19,-7],[8,48,-9,-58,58,-26,6,-1,82,13,73,-18,-35,14,34,27,-19,-51,-8,-10,41,2,8,-36,-60,-78,15,9,-5,-95,-92,-65,6,-39,-88,-131,28,-2,1,12],[-24,10,35,-12,4,-24,3,-37,-11,-39,12,-23,-42,-30,33,-24,12,-23,-5,49,-13,3,-13,-6,16,6,20,-7,-37,-45,-2,8,21,55,-37,24,26,-32,3,-3],[18,18,9,-32,66,-7,-17,-8,-9,6,16,22,26,-3,35,6,-10,-57,-13,-31,33,-10,26,-15,-29,-92,-16,11,2,-86,-92,-138,-37,-25,-70,-156,59,-7,-2,25],[-6,15,76,-15,37,14,14,-73,7,-78,19,-5,-33,-79,28,-39,18,6,8,6,-28,4,-19,-15,-24,6,7,-6,6,-10,-15,11,4,25,-12,-24,59,-31,58,-22],[30,9,1,-93,-46,-1,-39,27,-97,-106,-11,31,-13,20,57,-16,5,-44,-71,-27,45,16,12,-49,-42,-68,48,10,0,-15,-29,-58,-167,-33,10,-46,62,0,84,17],[-4,-29,20,7,10,21,8,-18,34,-57,27,-7,8,-29,-31,-13,15,-2,25,-57,-70,-4,-35,-5,-9,-8,4,10,21,33,-8,24,10,-8,-6,25,-19,-26,44,4],[-37,-4,-33,-25,-63,-1,-133,33,-90,-34,-60,-15,20,-11,-28,-14,-19,-24,-43,23,-20,-3,-36,-33,25,57,39,4,-8,23,48,20,-96,-11,33,112,24,-36,61,-28],[17,-19,-47,17,10,-19,26,27,16,-2,-17,13,26,12,41,-34,-3,13,-25,-117,-62,11,-65,-14,-22,34,-5,-26,-18,52,21,12,8,-82,48,7,5,13,-7,11],[-35,-20,29,91,45,26,4,1,-2,38,-13,24,-4,-4,-37,-1,-2,35,-3,41,-37,-16,5,49,50,10,-54,-2,41,20,63,97,51,40,27,111,14,-14,-36,-12]],[-98,76,-65,-2,33,-80,-31,-121,0,-20,-31,12,-132,70,75,125,87,39,48,-86,-12,-7,96,49,78,-4,156,105,-112,28,72,104,71,-36,-25,-21,110,83,-36,13],[[88,-135,76,1,-157,138,-144,38,-36],[-57,111,-142,-82,43,-148,21,168,73],[-8,67,105,-96,120,164,-16,-244,-114],[89,43,-45,-156,35,41,-191,86,51],[2,-44,-68,228,-56,45,-18,-17,-35],[-59,-158,82,316,47,100,74,-241,61],[134,26,-149,-85,8,149,-113,84,-103],[99,-167,197,-145,91,112,-54,-145,-73],[111,16,-143,-14,21,69,-46,2,-63],[-68,-95,-88,136,-62,69,140,18,84],[-142,-38,-117,120,-55,93,127,16,-18],[-22,17,-9,-201,-84,42,157,-214,237],[59,-354,46,22,356,19,-205,-23,-130],[20,93,4,122,65,15,-117,-163,-105],[-38,190,-52,-152,54,-98,102,-57,-9],[-97,196,-31,86,85,-38,-147,-137,28],[-36,123,-136,-162,36,-78,156,27,125],[23,203,15,-59,15,48,-131,78,-148],[-60,109,-20,-8,16,105,-165,-87,124],[33,-212,-25,-75,253,-4,-123,83,-2],[-86,148,46,65,-137,18,126,-184,-50],[138,239,-29,-142,-151,-70,245,-12,-218],[121,121,-25,-276,-27,103,-90,34,48],[92,127,-2,-121,113,88,44,-102,-107],[54,240,-119,70,-148,-162,188,-53,-113],[-101,-83,28,181,-134,-47,162,-60,43],[93,112,31,181,-116,-103,-272,-99,150],[103,311,-42,-63,-273,-76,-111,243,-122],[51,-83,106,-30,-95,-1,20,115,-61],[122,22,60,-112,-134,123,-25,-120,-64],[-39,109,20,-283,111,-47,-84,72,18],[-88,202,71,-71,87,-114,-43,-113,-32],[-63,-22,-164,132,-99,123,90,-92,128],[80,-134,94,120,-191,168,39,-110,118],[-111,-29,-84,34,103,-124,-10,166,67],[-17,-144,133,237,-109,-182,21,48,45],[-40,228,-65,-66,52,-72,-16,-52,-17],[-69,211,-87,-15,-245,-31,205,-66,106],[83,-37,154,-49,-43,-6,-24,-121,-55],[-66,115,36,47,118,30,-61,-142,-27]],[51,140,-31,15,-49,-83,-94,-15,-2]], HID = NET[1].length;
  function guess(v) {
    const h = NET[1].map((b, j) => { let s = b; for (let i = 0; i < v.length; i++) s += v[i] * NET[0][i][j]; return Math.tanh(s / 100); }), z = NET[3].map((b, k) => { let s = b; for (let j = 0; j < HID; j++) s += h[j] * NET[2][j][k]; return s / 100; });
    const m = Math.max(...z), e = z.map(x => Math.exp(x - m)), S = e.reduce((a, b) => a + b, 0); return e.map(x => x / S);
  }
  // what a sign counts as while the player has not learned it yet
  const LIKE = { eis: 'dach', wald: 'kreis', wind: 'kreis', feuer: 'kreis', schwer: 'kreis', zack: 'strich' };
  // a star in one go: either the five long lines across, or along its outline
  const starPath = (turn, dir, outline) => Array.from({ length: outline ? 11 : 6 }, (_, i) => { const a = turn + dir * i * (outline ? TAU / 10 : TAU * 2 / 5), r = outline && i % 2 ? .46 : 1; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; });
  // Returns { k, q, p, ideal, ... } or null for a mere tap. k is the sign, q 0..1 how clean it is, ideal the clean shape with as many points as p.
  // known: the signs that can be cast. hope: signs that would make sense right now, with a weight, for close calls.
  function read(raw, known = KEYS, hope = {}) {
    const f = look(raw); if (!f) return null; const P = guess(numbers(f)); let k = null, best = 0; KEYS.forEach((s, i) => { const v = P[i] * (hope[s] || 1); if (v > best) { best = v; k = s; } });
    if (f.dev < .035 && f.chord > f.len * .97) k = 'strich'; // dead straight: the finer numbers are only rounding noise there
    let meant = k; if (!known.includes(k)) { k = LIKE[k] && known.includes(LIKE[k]) ? LIKE[k] : known.reduce((a, b) => P[KEYS.indexOf(b)] > P[KEYS.indexOf(a)] ? b : a); } const o = grade(k, f); if (k !== meant) o.q = Math.min(o.q, .45); return { ...o, k, sure: best, meant };
  }
  // how clean the stroke is as this sign, and what it should have looked like
  function grade(k, f) {
    const { p, D, W } = f, n = p.length, a = p[0], b = p[n - 1], base = { p, x0: f.x0, y0: f.y0, x1: f.x1, y1: f.y1, cx: (f.x0 + f.x1) / 2, cy: (f.y0 + f.y1) / 2, r: Math.max(f.x1 - f.x0, f.y1 - f.y0) / 2, a, b, L: f.L }, give = (q, ideal, more) => ({ ...base, q: clamp(q, .1, 1), ideal: resample(ideal, n).p, ...more });
    if (k === 'strich') { // the two points that are farthest apart, in drawing order
      let i0 = 0, i1 = n - 1, m = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = dist(p[i], p[j]); if (d > m) { m = d; i0 = i; i1 = j; } } const off = Math.max(...p.map(q => Math.abs((p[i1].x - p[i0].x) * (p[i0].y - q.y) - (p[i0].x - q.x) * (p[i1].y - p[i0].y)) / (m || 1))) / (m || 1); return give(1.03 - off * 4 - Math.max(0, f.len / (m || 1) - 1.03) * .8, [p[i0], p[i1]], { a: p[i0], b: p[i1] });
    }
    if (k === 'kreis' || k === 'feuer') {
      const body = f.X && (f.X.j - f.X.i) / n > .6 ? p.slice(f.X.i, f.X.j + 2) : p, cx = body.reduce((s, q) => s + q.x, 0) / body.length, cy = body.reduce((s, q) => s + q.y, 0) / body.length, dir = W >= 0 ? 1 : -1, open = Math.max(0, f.gap - .1), over = 1 - body.length / n;
      if (k === 'kreis') { const R = body.map(q => Math.hypot(q.x - cx, q.y - cy)), m = R.reduce((x, y) => x + y, 0) / R.length || 1, sd = Math.sqrt(R.reduce((x, y) => x + (y - m) ** 2, 0) / R.length) / m, s = Math.atan2(a.y - cy, a.x - cx); return give(1.06 - sd * 2.5 - open * .55 - over * .5, Array.from({ length: 65 }, (_, i) => ({ x: cx + Math.cos(s + dir * i / 64 * TAU) * m, y: cy + Math.sin(s + dir * i / 64 * TAU) * m })), { cx, cy, r: m }); }
      const T = threeness(body), ang = q => Math.atan2(q.y - cy, q.x - cx), s = ang(a), t = (T.t || [a, p[n >> 1], b]).map(q => ({ q, o: ((ang(q) - s) * dir % TAU + TAU) % TAU })).sort((x, y) => x.o - y.o).map(o => o.q), i = t.findIndex(q => dist(q, a) < D * .22), v = i >= 0 ? [...t.slice(i), ...t.slice(0, i)] : t; return give(.5 + (T.r - .64) * 2 - open * .6 - over * .4, [...v, v[0]], { cx, cy });
    }
    if (k === 'dach' || k === 'eis') {
      const s = k === 'dach' ? -1 : 1; let at = n >> 1, m = -1e9; for (let i = 3; i < n - 3; i++) { const v = s * p[i].y; if (v > m) { m = v; at = i; } } const t = p[at], l1 = dist(a, t) || 1, l2 = dist(t, b) || 1, bend = Math.max(offChord(p, 0, at).m / l1, offChord(p, at, n - 1).m / l2), even = Math.min(l1, l2) / Math.max(l1, l2);
      return give(1.05 - bend * 3 - Math.max(0, .75 - even) * .8, [a, t, b], { top: t });
    }
    if (k === 'schwer') { // lay clean stars of both kinds over the stroke and keep the one that fits best
      const cx = base.cx, cy = base.cy, w = f.x1 - f.x0, h = f.y1 - f.y0, a0 = Math.atan2(a.y - cy, a.x - cx); let best = null;
      for (const kind of [0, 1, 2]) for (const dir of [1, -1]) for (let o = -3; o < 4; o++) {
        let q = starPath(a0 + o * .13, dir, kind > 0); if (kind === 2) q = [...starPath(a0 + o * .13 - dir * TAU / 10, dir, 1).slice(1, 11), starPath(a0 + o * .13 - dir * TAU / 10, dir, 1)[1]]; const xs = q.map(v => v.x), ys = q.map(v => v.y), qx = Math.min(...xs), qy = Math.min(...ys), qw = Math.max(...xs) - qx, qh = Math.max(...ys) - qy, m = Math.sqrt(w * h / (qw * qh)), sx = clamp(w / qw, m * .78, m * 1.28), sy = clamp(h / qh, m * .78, m * 1.28);
        q = resample(q.map(v => ({ x: cx + (v.x - qx - qw / 2) * sx, y: cy + (v.y - qy - qh / 2) * sy })), n).p; let e = 0; for (let i = 0; i < n; i++) e += dist(q[i], p[i]); e /= n * D; if (!best || e < best.e) best = { e, q };
      } return give(1.13 - best.e * 4.2, best.q);
    }
    if (k === 'zack') { let c = f.c; const short = i => dist(p[c[i]], p[c[i + 1]]) < D * .13; c = [...c]; while (c.length > 4 && short(0)) c.splice(1, 1); while (c.length > 4 && short(c.length - 2)) c.splice(c.length - 2, 1); let e = 0; for (let i = 1; i < c.length; i++) e = Math.max(e, offChord(p, c[i - 1], c[i]).m / D); return give((c.length > 3 ? 1.07 : .85) - e * 5, c.map(i => p[i])); }
    if (k === 'wind') { // a clean spiral grows by the same step with every bit of angle
      const mid = { x: base.cx, y: base.cy }, inner = dist(a, mid) < dist(b, mid) ? a : b, uneven = c => { const P = (inner === a ? p : [...p].reverse()).slice(6); let t = 0, last = null; const A = P.map(q => { const g = Math.atan2(q.y - c.y, q.x - c.x); if (last !== null) { let d = g - last; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; t += d; } last = g; return Math.abs(t); }), R = P.map(q => dist(q, c)), m = P.length, ma = A.reduce((x, y) => x + y, 0) / m, mr = R.reduce((x, y) => x + y, 0) / m, k1 = A.reduce((s, x, i) => s + (x - ma) * (R[i] - mr), 0) / (A.reduce((s, x) => s + (x - ma) ** 2, 0) || 1), sd = Math.sqrt(A.reduce((s, x, i) => s + (R[i] - mr - k1 * (x - ma)) ** 2, 0) / m) / D; return sd; }, sd = Math.min(uneven(inner), uneven(mid), uneven({ x: (inner.x + mid.x) / 2, y: (inner.y + mid.y) / 2 }));
      return give(1.03 - sd * 5.2 - Math.max(0, 1.7 - f.w) * .7 - Math.max(0, .9 - f.same) * 1.5, smooth(p, 5));
    }
    if (!f.X) return give(.35, smooth(p, 6)); const loop = p.slice(f.X.i, f.X.j + 2), lx = loop.reduce((s, q) => s + q.x, 0) / loop.length, ly = loop.reduce((s, q) => s + q.y, 0) / loop.length, R = loop.map(q => dist(q, { x: lx, y: ly })), m = R.reduce((x, y) => x + y, 0) / R.length || 1, sd = Math.sqrt(R.reduce((s, x) => s + (x - m) ** 2, 0) / R.length) / m, t0 = Math.min(f.tail1, f.tail2), t1 = Math.max(f.tail1, f.tail2);
    return give(1.18 - sd * .75 - Math.max(0, .14 - t0) * 2.2 - Math.max(0, t1 - t0 - .08) * 1.1 - Math.max(0, .85 - f.same) * 1.2, smooth(p, 6));
  }

  // The signs as they should be drawn, in a box from -1 to 1. Used for the page at the bottom, the guide hand and the icons.
  const shape = k => {
    if (k === 'strich') return [{ x: -1, y: 0 }, { x: 1, y: 0 }];
    if (k === 'dach') return [{ x: -.95, y: .7 }, { x: 0, y: -.75 }, { x: .95, y: .7 }];
    if (k === 'eis') return [{ x: -.8, y: -.8 }, { x: 0, y: .85 }, { x: .8, y: -.8 }];
    if (k === 'feuer') return [{ x: 0, y: -.85 }, { x: .95, y: .75 }, { x: -.95, y: .75 }, { x: 0, y: -.85 }];
    if (k === 'schwer') return starPath(TAU * .35, 1, 0).map(q => ({ x: q.x * .98, y: q.y * .98 + .07 }));
    if (k === 'zack') return [{ x: .5, y: -1 }, { x: -.8, y: .16 }, { x: .8, y: -.16 }, { x: -.5, y: 1 }];
    if (k === 'kreis') return Array.from({ length: 41 }, (_, i) => ({ x: Math.sin(i / 40 * TAU) * .9, y: -Math.cos(i / 40 * TAU) * .9 }));
    if (k === 'wind') return Array.from({ length: 70 }, (_, i) => { const t = i / 69, a = t * TAU * 2.1 + .4, r = .1 + t * .88; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; });
    // wald: up from the left, round, down to the right
    return Array.from({ length: 61 }, (_, i) => { const a = (i / 30 - 1) * Math.PI; return { x: (a * .42 - Math.sin(a)) * .74, y: -Math.cos(a) * .88 }; });
  };
  return { FORMS, ELEMS, look, numbers, read, shape, resample, smooth };
})();
if (typeof module !== 'undefined') module.exports = Glyph;
