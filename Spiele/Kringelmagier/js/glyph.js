'use strict';
/* Kringelmagier: reads a drawn stroke. Knows eight signs, one stroke each. No page access, so it can be tested alone.
   Four forms:    strich (line), kreis (circle), dach (roof ^), zack (zigzag)
   Four elements: feuer (triangle), eis (icicle V), wind (spiral), wald (loop, like a vine)
   It almost never refuses: a messy sign still works, only weaker. How clean it was comes back as q. */
const Glyph = (() => {
  const FORMS = ['strich', 'kreis', 'dach', 'zack'], ELEMS = ['feuer', 'eis', 'wind', 'wald'], TAU = Math.PI * 2;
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
  // ---- a small network, trained on 260000 deliberately messy strokes, says which sign it is most likely meant to be
  const KEYS = [...FORMS, ...ELEMS], NET = [[[-1,108,-44,-77,-64,-25,93,-76,-16,-122,21,-34,-121,-18,-231,-143,-99,-50,118,85,62,20,52,-139,68,73,-70,-29,52,37,-134,22,13,2,42,4],[-44,-26,54,51,24,-50,70,13,50,18,89,36,103,8,-68,-44,87,79,-39,50,6,85,-74,-51,-44,-39,51,-103,16,8,19,18,-24,-18,-2,-17],[147,-9,35,-22,-44,-59,-95,186,66,69,-103,-125,-25,28,175,151,44,-102,13,-12,2,-86,-30,51,-13,5,-80,8,-39,-23,25,59,-39,-42,-72,39],[-48,-2,39,-19,2,27,13,-78,38,5,2,70,-3,-1,10,-93,-21,37,-3,-37,-48,-37,-7,8,-27,15,-6,53,-46,-5,-36,14,-11,15,13,19],[14,39,-120,19,-73,-40,6,93,23,55,19,-103,8,26,-138,28,68,-89,33,86,127,77,52,-150,59,77,-8,-68,168,39,3,105,-36,-69,-132,28],[85,19,17,-51,-13,-26,-40,-17,14,-42,-82,-58,-25,-5,66,30,-23,-80,55,1,-21,-98,-17,17,-31,-21,-26,52,-77,-8,-67,2,-54,10,-14,35],[59,128,-18,266,52,21,224,-12,-47,-87,178,-93,17,-43,50,72,-19,91,-231,-51,1,-278,-9,-30,-1,-49,48,-174,328,221,-122,-16,-69,-23,93,112],[-2,32,72,52,6,43,-74,31,-23,-84,-7,-6,-32,-6,46,1,-22,-20,112,233,21,4,-23,-32,35,18,3,14,80,42,6,9,11,41,-36,6],[34,-3,15,94,-6,26,-74,32,-15,52,-63,-9,-15,-4,-92,-194,-14,-105,-3,-41,-1,11,39,-29,32,-6,0,18,35,-11,-66,-5,20,21,-26,30],[-69,-15,-41,-1,11,12,56,-41,44,127,27,49,-1,-7,82,15,6,77,-4,-30,-92,29,-63,200,56,22,7,21,-8,-2,262,56,-2,-50,28,-6],[-81,21,10,22,4,14,5,-33,7,63,8,42,-14,11,8,1,16,18,7,31,-70,20,-47,82,21,20,2,-21,-1,23,117,41,18,-24,9,-4],[183,-45,37,75,49,-17,-103,228,-18,101,-102,-94,70,111,144,175,104,-98,-79,-43,-25,10,-47,93,-102,-70,-5,-80,3,-55,40,61,-79,-11,-97,-54],[177,-45,9,97,18,-50,-144,183,62,104,-124,-134,118,100,135,158,93,-156,-108,-93,21,0,-68,58,-91,-19,0,-22,54,-78,39,46,39,-58,-59,121],[5,-99,-19,-4,-6,85,-10,1,27,-4,-18,-65,-15,21,-5,-9,-5,-33,9,30,-10,3,-10,21,-22,-13,1,-2,6,25,-6,7,37,64,13,3],[-4,-62,44,-2,69,-18,2,-6,-11,-6,12,-19,41,50,-1,-13,-28,60,-25,-31,52,-11,99,8,-12,112,-27,7,-9,9,-17,-3,-7,-3,-14,-17],[19,25,98,12,70,26,23,-10,-21,-10,73,-44,34,17,-12,-71,-35,-51,-46,-119,-14,24,-64,72,-43,-3,72,-14,-1,-49,-32,-92,-83,-135,46,89],[-33,-39,48,-58,24,-12,-33,-123,-12,73,-29,131,-10,48,-120,-94,4,-90,131,-14,-127,-14,-89,198,-43,-68,-41,351,-72,-6,70,48,-91,-75,-9,85],[-19,-127,54,-72,12,-59,-27,49,59,63,-5,99,94,82,-9,23,74,67,-18,-41,-73,63,-84,23,-42,-75,43,-15,-77,-36,57,31,-8,-60,-55,10],[2,36,-55,-2,29,21,28,-1,12,6,-62,15,10,0,20,-14,-16,8,-2,18,19,0,-2,-1,8,-5,-39,14,-6,5,-7,8,-59,6,12,-9],[5,-27,-6,-16,-26,-24,-30,-45,-41,36,23,7,-46,-4,-7,-23,51,-14,-62,7,10,0,-44,-23,30,-12,0,-24,38,3,20,-72,-10,22,12,19],[0,3,-8,-7,30,-14,-5,14,37,-4,-40,18,21,-26,-13,12,-33,-18,-19,-38,-23,15,7,-23,-10,-11,-43,-26,7,-8,15,-1,-9,-101,44,60],[12,27,-58,12,-123,68,7,11,129,-26,11,12,40,-65,-12,18,-78,-65,-6,-15,-11,13,-84,45,27,-62,62,11,18,10,27,-35,-27,-25,-24,23],[-17,-8,15,-24,-1,-29,-3,-3,-10,11,-17,29,15,-46,6,8,-17,2,22,-13,28,-17,9,-2,-1,-14,-4,5,19,-32,-8,-17,-5,-138,16,66],[6,-10,8,10,-110,83,7,14,107,-42,-23,26,45,-73,-4,-12,-87,-59,24,-17,27,0,-7,20,12,-24,99,17,5,-2,-2,41,-2,-37,8,-17],[13,-1,25,20,6,-9,6,-11,-12,-40,0,0,5,-29,9,-13,4,-4,8,-3,3,5,8,-3,19,2,-12,4,-15,-31,-40,-2,44,-122,14,57],[9,19,108,-24,30,26,4,-9,5,4,11,-17,7,4,9,-19,-12,-15,-22,-23,47,-19,53,40,-81,11,5,-5,5,-22,-44,23,26,34,70,-57],[-1,-18,0,16,14,-8,7,11,16,-30,-9,15,-49,-23,-2,-10,0,-19,-3,0,-29,0,-7,0,-19,-14,32,-3,-17,-4,0,2,-3,-91,-26,13],[-9,-11,110,5,56,12,20,18,-5,-15,-37,-9,14,41,16,-5,13,-27,4,-39,51,25,100,70,-91,43,-22,-20,43,-7,-34,49,-12,-4,18,-39],[1,29,15,6,3,8,-31,-18,-7,-6,11,42,-27,3,-19,-7,53,16,-6,-23,5,-14,-4,-22,20,-9,44,-22,17,1,-15,26,21,-66,-40,-6],[5,-18,78,10,86,6,21,32,-17,7,20,20,-3,36,10,-40,10,-8,13,-27,40,10,101,37,-55,-26,-10,-3,10,-6,-53,46,-18,-34,37,-42],[25,40,9,6,-16,43,-7,4,-34,5,29,50,-15,4,39,26,25,3,25,-17,-9,26,1,-16,49,19,39,7,22,33,37,-2,7,-53,-28,-51],[-12,41,3,23,19,11,20,3,-9,21,3,18,1,43,-17,26,31,7,24,20,-43,36,59,17,-39,-62,-32,9,28,-11,-17,11,18,17,15,8],[4,56,22,-17,-15,11,14,-15,-47,5,-5,41,-10,-10,-6,1,49,16,28,-17,19,-3,-17,-25,40,26,23,14,-18,-8,16,2,0,-11,-38,2],[28,17,8,1,7,-64,-14,-3,-47,40,5,1,-109,38,28,-10,48,-10,5,39,-21,-2,19,-19,-9,-65,-18,-26,21,10,39,10,-18,-6,62,-6],[8,47,-5,6,-8,63,1,6,-4,-42,-18,72,8,-10,-6,-16,47,-20,-26,7,4,-7,-7,37,39,-13,-26,-14,5,-14,0,3,12,16,-24,4],[-22,28,-38,8,14,-76,-39,-2,-59,23,-5,48,-136,33,35,7,86,19,-4,23,7,4,-10,-44,-8,-65,-1,-6,25,2,79,15,11,3,114,9],[-7,63,32,-4,-11,11,-1,0,-7,8,-11,70,27,1,0,0,62,1,-23,-29,26,-4,8,-3,15,17,-38,-14,-6,-44,10,2,-29,17,-25,6],[27,29,25,-1,30,-60,16,-2,-28,49,-5,24,-41,37,-19,-4,36,-7,-14,20,21,44,0,21,-62,-39,-22,-3,25,0,29,-38,20,9,30,8],[2,52,28,-4,18,33,8,9,-48,8,12,26,21,-27,-1,18,23,14,-33,19,2,8,-12,10,11,-15,-79,10,11,-25,-4,-18,-55,-16,-20,35],[14,44,85,8,44,-20,-6,9,9,-1,5,18,-37,46,3,17,-2,-22,-3,30,28,5,89,41,-61,-34,13,-27,11,6,11,-56,27,-1,2,-13],[0,4,15,-11,-3,45,-1,8,8,-46,51,12,41,-12,16,-23,20,-6,3,-33,-30,13,7,-21,8,-30,-77,-12,-5,13,-26,-21,-86,6,-31,13],[-8,-7,94,-9,42,26,22,20,44,7,9,-43,-28,57,15,23,-2,-42,9,31,71,2,63,61,-60,8,-5,-2,10,-25,-50,-68,-15,-4,7,-27],[-22,15,38,-7,13,23,-33,-26,4,0,45,6,-14,-24,10,29,-5,40,22,-27,11,-10,10,-16,0,15,-27,-5,-7,27,-12,-22,-129,18,-27,-17],[-2,-21,126,11,21,26,23,-18,87,-30,-4,2,4,-10,12,23,28,-18,-28,74,32,7,67,78,-80,46,61,-2,-9,3,-71,-109,3,-15,41,0],[26,-38,0,1,28,-10,3,23,33,10,18,24,-19,-35,-5,-24,-16,6,-11,-25,-8,-8,9,16,31,-12,37,14,28,1,-29,30,-167,6,4,-87],[18,-32,65,21,-102,74,9,-18,97,-34,-14,19,52,-41,15,-23,-21,-39,-8,2,15,25,-11,-10,-10,-1,83,26,37,-5,-42,-169,-61,-2,-9,-7],[1,-29,-31,4,17,-24,-27,-19,-18,1,9,15,-24,-22,10,5,-40,-11,-8,-17,8,5,-3,-5,-9,-9,13,6,-12,-17,17,-15,-36,-19,21,-134],[-14,42,-81,-16,-98,69,12,23,51,-15,5,22,80,-46,33,33,-92,-60,-15,4,-23,-7,-47,15,43,-64,55,16,-13,13,11,-36,-3,-12,-35,-53],[13,-6,-40,-5,16,-29,-9,-9,22,-2,-17,31,3,-10,10,4,-12,-5,27,3,9,-5,5,-18,9,13,21,-18,-5,17,18,11,25,-71,46,-64],[-2,-4,-43,-4,-18,-31,12,4,-65,35,36,3,-4,1,0,-8,9,-25,0,16,-21,-7,15,6,67,-98,-45,-37,-16,19,34,34,37,5,40,-47]],[-137,-87,28,-103,-34,-50,10,-104,48,58,-9,84,34,-13,-29,0,48,41,81,24,-40,115,49,4,-60,-39,-26,-5,-83,-38,63,3,-13,-28,-24,-1],[[12,-194,73,74,-95,69,216,-39],[80,-192,149,-14,-157,117,-5,21],[-25,150,-103,-160,66,97,5,-2],[-25,-293,194,34,178,134,-76,-41],[-100,12,-4,-68,9,140,1,15],[-55,28,68,-122,29,2,-49,23],[106,-93,53,-64,86,15,-237,173],[-149,-166,27,198,-30,1,162,-92],[21,34,63,84,-54,-127,20,-46],[-136,106,-175,144,3,-58,-23,107],[-3,-135,56,11,-15,50,-175,122],[-22,138,-83,-151,134,-105,-63,-4],[-122,47,114,75,61,-135,-40,-39],[-50,-33,-59,48,-54,104,107,-30],[-66,-20,8,-5,152,-49,173,-225],[-66,-89,-67,144,187,-77,131,-148],[-95,5,-139,225,-11,55,108,-44],[-82,114,-17,-100,80,30,-152,-86],[153,184,-62,-125,-190,-145,39,92],[32,-25,-2,105,-186,31,-78,128],[27,-86,-15,136,-69,85,-26,-102],[-30,317,-118,156,-163,-133,-91,-31],[136,-51,-112,91,-39,55,-84,48],[-49,-36,-100,-45,98,-173,94,234],[101,-125,83,73,-59,-116,-35,103],[68,-115,-65,69,-148,59,-28,54],[-128,43,111,30,10,-56,-36,-23],[-15,16,-59,-257,-78,-108,113,288],[51,-265,91,115,278,13,-222,-55],[103,-182,39,-53,125,30,-104,64],[-132,86,-154,79,45,-90,-8,164],[-41,-73,-40,211,-72,2,94,22],[22,59,45,-121,150,75,-100,-127],[37,33,47,-148,41,55,-54,-162],[64,-63,-34,-167,103,50,-82,60],[3,-82,-75,-21,87,-20,82,125]],[44,116,-34,-8,7,-53,-63,-23]], HID = NET[1].length;
  function guess(v) {
    const h = NET[1].map((b, j) => { let s = b; for (let i = 0; i < v.length; i++) s += v[i] * NET[0][i][j]; return Math.tanh(s / 100); }), z = NET[3].map((b, k) => { let s = b; for (let j = 0; j < HID; j++) s += h[j] * NET[2][j][k]; return s / 100; });
    const m = Math.max(...z), e = z.map(x => Math.exp(x - m)), S = e.reduce((a, b) => a + b, 0); return e.map(x => x / S);
  }
  // what a sign counts as while the player has not learned it yet
  const LIKE = { eis: 'dach', wald: 'kreis', wind: 'kreis', feuer: 'kreis', zack: 'strich' };
  // Returns { k, q, p, ideal, ... } or null for a mere tap. k is the sign, q 0..1 how clean it is, ideal the clean shape with as many points as p.
  // known: the signs that can be cast. hope: signs that would make sense right now, with a weight, for close calls.
  function read(raw, known = KEYS, hope = {}) {
    const f = look(raw); if (!f) return null; const P = guess(numbers(f)); let k = null, best = 0; KEYS.forEach((s, i) => { const v = P[i] * (hope[s] || 1); if (v > best) { best = v; k = s; } });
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
    if (k === 'zack') return [{ x: .5, y: -1 }, { x: -.8, y: .16 }, { x: .8, y: -.16 }, { x: -.5, y: 1 }];
    if (k === 'kreis') return Array.from({ length: 41 }, (_, i) => ({ x: Math.sin(i / 40 * TAU) * .9, y: -Math.cos(i / 40 * TAU) * .9 }));
    if (k === 'wind') return Array.from({ length: 70 }, (_, i) => { const t = i / 69, a = t * TAU * 2.1 + .4, r = .1 + t * .88; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; });
    // wald: up from the left, round, down to the right
    return Array.from({ length: 61 }, (_, i) => { const a = (i / 30 - 1) * Math.PI; return { x: (a * .42 - Math.sin(a)) * .74, y: -Math.cos(a) * .88 }; });
  };
  return { FORMS, ELEMS, look, numbers, read, shape, resample, smooth };
})();
if (typeof module !== 'undefined') module.exports = Glyph;
