'use strict';
/* Kritzelritter: reads the shape of a stroke. Straight, curved, cornered, circling: every shape is a sword technique. */
const Strokes = (() => {
  const TAU = Math.PI * 2, deg = a => a * 180 / Math.PI, turn = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return l; };
  function even(p, n) { const L = len(p) / (n - 1), o = [p[0]]; let need = L, i = 1, a = p[0]; while (o.length < n - 1 && i < p.length) { const b = p[i], d = Math.hypot(b.x - a.x, b.y - a.y); if (d >= need && d > 0) { const k = need / d; a = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; o.push(a); need = L; } else { need -= d; a = b; i++; } } while (o.length < n) o.push(p[p.length - 1]); return o; }
  const smooth = p => p.map((q, i) => i && i < p.length - 1 ? { x: (p[i - 1].x + q.x * 2 + p[i + 1].x) / 4, y: (p[i - 1].y + q.y * 2 + p[i + 1].y) / 4 } : q);
  const dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  // sharp corners: the direction flips within a short stretch
  function corners(p) { const n = p.length, w = 4, a = []; for (let i = 0; i < n; i++) { const lo = Math.max(0, i - w), hi = Math.min(n - 1, i + w); a.push(i < 3 || i > n - 4 ? 0 : Math.abs(deg(turn(dir(p[lo], p[i]), dir(p[i], p[hi]))))); } const o = []; for (let i = 3; i < n - 3; i++) { if (a[i] < 50) continue; let top = true; for (let k = -4; k <= 4; k++) if (k && a[i + k] !== undefined && (a[i + k] > a[i] || a[i + k] === a[i] && k < 0)) top = false; if (!top) continue; const near = Math.abs(deg(turn(dir(p[i - 2], p[i]), dir(p[i], p[i + 2])))); if (near > 38) o.push(i); } return o; }
  function crossings(p) { let c = 0; for (let i = 1; i < p.length; i++) for (let j = i + 2; j < p.length; j++) { const a = p[i - 1], b = p[i], d = p[j - 1], e = p[j], r = (b.x - a.x) * (e.y - d.y) - (b.y - a.y) * (e.x - d.x); if (!r) continue; const t = ((d.x - a.x) * (e.y - d.y) - (d.y - a.y) * (e.x - d.x)) / r, u = ((d.x - a.x) * (b.y - a.y) - (d.y - a.y) * (b.x - a.x)) / r; if (t > 0 && t < 1 && u > 0 && u < 1) c++; } return c; }
  /* Returns the technique and where its first corner lies (0 to 1). null: too short to tell. */
  function read(pts) {
    const L = len(pts); if (pts.length < 2 || L < 12) return null;
    const p = smooth(even(pts, 60)), n = p.length, xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), D = Math.hypot(x1 - x0, y1 - y0) || 1;
    const C = Math.hypot(p[0].x - p[n - 1].x, p[0].y - p[n - 1].y), straight = C / len(p), closed = C < D * .34, c = corners(p), out = (id) => ({ id, corner: c.length ? c[0] / (n - 1) : 1, L });
    if (straight > .955) return out('stich');
    // the whole turning, corners included: loops betray circles, spirals and eights
    let P = 0, N = 0; for (let i = 1; i < n - 1; i++) { const d = deg(turn(dir(p[i - 1], p[i]), dir(p[i], p[i + 1]))); if (d > 0) P += d; else N -= d; }
    const X = crossings(p); if (c.length <= 4 && X > 0 && X < 3 && Math.min(P, N) > 165 && Math.abs(P - N) < 210) return out('acht'); if (c.length <= 1 && Math.abs(P - N) > 500 && !(closed && c.length)) return out('kreisel');
    // how far does it turn between the corners?
    let pos = 0, neg = 0; const s = 3; for (let i = s; i < n - s; i += s) { if (c.some(k => Math.abs(k - i) <= 4)) continue; const d = deg(turn(dir(p[i - s], p[i]), dir(p[i], p[i + s]))); if (Math.abs(d) < 3) continue; if (d > 0) pos += d; else neg -= d; } const all = pos + neg, net = Math.abs(pos - neg);
    if (c.length === 0) { if (net > 262) return out('wirbel'); if (Math.min(pos, neg) > 38) return out('schlange'); return out('bogen'); }
    if (closed && c.length <= 2 && all > 150) return out('herz');
    if (c.length === 1) return out('haken'); if (c.length === 2) return out('blitz');
    if (c.length >= 3 && c.length <= 6 && X >= 3) return out('stern'); return out('saege');
  }
  return { read, len, even };
})();
if (typeof module !== 'undefined') module.exports = Strokes;
