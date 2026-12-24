'use strict';
/* Wolperwurf: watercolour engine (shared with Wolperlings, Kritzelritter, Fadenheld and the others). Shapes are drawn as washes and pencil lines, then given paper grain,
   uneven pigment and wobbly edges once. The finished picture is kept and only moved afterwards. */
const Paint = (() => {
  const N = 256, M = N - 1, TAU = Math.PI * 2;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // seamless soft noise, -.5 to .5
  function field(seed, scales) {
    const r = rng(seed), o = new Float32Array(N * N); let sum = 0;
    for (const [cell, amp] of scales) {
      const k = N / cell, v = Float32Array.from({ length: k * k }, r); sum += amp;
      for (let y = 0; y < N; y++) { const fy = y / cell, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % k) * k, b = ((y0 + 1) % k) * k;
        for (let x = 0; x < N; x++) { const fx = x / cell, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), i = x0 % k, j = (x0 + 1) % k; o[y * N + x] += amp * ((v[a + i] * (1 - sx) + v[a + j] * sx) * (1 - sy) + (v[b + i] * (1 - sx) + v[b + j] * sx) * sy); } }
    }
    for (let i = 0; i < o.length; i++) o[i] = o[i] / sum - .5; return o;
  }
  const BIG = field(3, [[64, 1], [32, .8], [16, .45]]), GRAIN = field(9, [[4, .6], [2, 1]]), DX = field(21, [[64, 1], [32, .7], [8, .28]]), DY = field(33, [[64, 1], [32, .7], [8, .28]]);
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const hsl = (h, dl = 0, ds = 0, dh = 0, a = 1) => `hsl(${(h[0] + dh + 360) % 360} ${Math.max(0, Math.min(100, h[1] + ds))}% ${Math.max(3, Math.min(98, h[2] + dl))}% / ${a})`;
  const PENCIL = [58, 42, 48];

  // A sheet has a colour layer and a pencil layer that share one coordinate system.
  function sheet(w, h, z, ox = 0, oy = 0) {
    const C = canvas(w * z, h * z), P = canvas(w * z, h * z), g = C.getContext('2d', { willReadFrequently: true }), l = P.getContext('2d', { willReadFrequently: true });
    for (const c of [g, l]) { c.setTransform(z, 0, 0, z, ox * z, oy * z); c.lineJoin = c.lineCap = 'round'; } l.strokeStyle = l.fillStyle = `rgb(${PENCIL})`;
    let last = null, H0 = -96, H1 = 2; const both = f => { f(g); f(l); }, path = d => typeof d === 'string' ? new Path2D(d) : d;
    const b = {
      C, P, g, l, z, light(a, c) { H0 = a; H1 = c; return b; },
      grad(H, o = {}) { const { dl = 0, ds = 0, dh = 0, a = 1 } = o, q = g.createLinearGradient(0, H0, 0, H1); q.addColorStop(0, hsl(H, dl + 12, ds - 4, dh + 5, a)); q.addColorStop(.55, hsl(H, dl + 3, ds, dh, a)); q.addColorStop(1, hsl(H, dl - 5, ds + 5, dh - 7, a)); return q; },
      // one painted area: pigment gathers at its rim, a pencil line goes round it
      wash(d, H, o = {}) {
        const p = path(d), { line = 2, rim = .42 } = o; last = p;
        l.save(); l.globalCompositeOperation = 'destination-out'; l.fill(p); l.restore();
        g.fillStyle = typeof H === 'string' ? H : b.grad(H, o); g.fill(p);
        if (H.coat) { g.save(); g.clip(p); H.coat(g); g.restore(); }
        if (rim) { g.save(); g.clip(p); g.globalCompositeOperation = 'multiply'; g.strokeStyle = typeof H === 'string' ? `rgba(120,100,140,${rim * .6})` : hsl(H, 4, 8, -8, rim); g.lineWidth = 4.4; g.stroke(p); g.lineWidth = 1.8; g.stroke(p); g.restore(); }
        if (line) { l.lineWidth = line; l.stroke(p); } return b;
      },
      into(f, p = last) { g.save(); g.clip(p); l.save(); l.clip(p); f(); g.restore(); l.restore(); return b; },
      shade(d, a = .34, col = '122,104,176') { return b.into(() => { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(${col},${a})`; g.fill(path(d)); g.globalCompositeOperation = 'source-over'; }); },
      glaze(d, col, a = 1) { return b.into(() => { g.globalAlpha = a; g.fillStyle = col; g.fill(path(d)); g.globalAlpha = 1; }); },
      lift(d, a = .4) { return b.glaze(d, '#fffdf4', a); },
      strokes(d, col, w = 1.2, a = .6) { return b.into(() => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.stroke(path(d)); g.globalAlpha = 1; }); },
      ln(d, w = 1.7, a = .85) { l.globalAlpha = a; l.lineWidth = w; l.stroke(path(d)); l.globalAlpha = 1; return b; },
      ink(d, a = 1) { l.globalAlpha = a; l.fill(path(d)); l.globalAlpha = 1; return b; },
      dot(x, y, r, H, o) { const p = new Path2D(); p.ellipse(x, y, r, o && o.ry || r, 0, 0, TAU); return b.wash(p, H, o); },
      tf(x, y, rot, sx, sy, f) { both(c => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); }); const k = [H0, H1]; f(); [H0, H1] = k; both(c => c.restore()); return b; },
      clear() { last = null; },
    };
    return b;
  }
  function bounds(b, pad) {
    const k = 8, w = Math.ceil(b.C.width / k), h = Math.ceil(b.C.height / k), c = canvas(w, h), t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(b.C, 0, 0, w, h); t.drawImage(b.P, 0, 0, w, h); const d = t.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return { x: 0, y: 0, w: 1, h: 1 }; x0 = Math.max(0, x0 * k - pad | 0); y0 = Math.max(0, y0 * k - pad | 0); return { x: x0, y: y0, w: Math.min(b.C.width, (x1 + 1) * k + pad | 0) - x0, h: Math.min(b.C.height, (y1 + 1) * k + pad | 0) - y0 };
  }
  // Pigment, grain, wobble. Returns the finished picture.
  function finish(b, o = {}) {
    const { amp = 1.5, seed = 0, line = .92, halo = 0, wet = 1.35 } = o, z = b.z, box = o.crop ? bounds(b, (halo + amp + 3) * z) : { x: 0, y: 0, w: b.C.width, h: b.C.height }, W = box.w, H = box.h, A = b.g.getImageData(box.x, box.y, W, H), Q = b.l.getImageData(box.x, box.y, W, H), s = A.data, q = Q.data, out = new ImageData(W, H), d = out.data, f = Math.max(.35, 1.15 / z), AMP = amp * z * 2.6, r = rng(seed + 1), ox = r() * N | 0, oy = r() * N | 0;
    for (let y = 0, i = 0; y < H; y++) { const ny = (y * f + oy) & M, gy = (y + oy) & M;
      for (let x = 0; x < W; x++, i += 4) {
        const n = ny * N + ((x * f + ox) & M), gr = GRAIN[gy * N + ((x + ox) & M)], sx = x + DX[n] * AMP, sy = y + DY[n] * AMP; let x0 = sx | 0, y0 = sy | 0; if (sx < 0 || sy < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
        const tx = sx - x0, ty = sy - y0, w0 = (1 - tx) * (1 - ty), w1 = tx * (1 - ty), w2 = (1 - tx) * ty, w3 = tx * ty, p = (y0 * W + x0) * 4, a0 = s[p + 3] * w0, a1 = s[p + 7] * w1, a2 = s[p + W * 4 + 3] * w2, a3 = s[p + W * 4 + 7] * w3, a = a0 + a1 + a2 + a3, la = (q[p + 3] * w0 + q[p + 7] * w1 + q[p + W * 4 + 3] * w2 + q[p + W * 4 + 7] * w3) / 255 * line * (1 + gr * .75);
        if (a < 1 && la < .01) continue; const D = 1 + wet * BIG[n] + .24 * gr, k = Math.min(1, la), v = a > 0 ? 1 / a : 0;
        for (let c = 0; c < 3; c++) { const col = (s[p + c] * a0 + s[p + 4 + c] * a1 + s[p + W * 4 + c] * a2 + s[p + W * 4 + 4 + c] * a3) * v, m = 255 - (255 - col) * D; d[i + c] = (a > 0 ? m : PENCIL[c]) * (1 - k) + PENCIL[c] * k; }
        d[i + 3] = Math.max(a, k * 255);
      } }
    const c = canvas(W, H), g = c.getContext('2d'); g.putImageData(out, 0, 0); c.ox = box.x; c.oy = box.y; if (!halo) return c;
    // a rim of bare paper, like a figure cut out of the painting
    const m = canvas(W, H), h = m.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fffdf6'; h.fillRect(0, 0, W, H);
    const e = canvas(W, H), t = e.getContext('2d'), R = halo * z; t.shadowColor = 'rgba(70,52,84,.32)'; t.shadowBlur = 2.2 * z; t.shadowOffsetY = 1.4 * z; const ring = canvas(W, H), u = ring.getContext('2d'); for (let i = 0; i < 20; i++) u.drawImage(m, Math.cos(i / 20 * TAU) * R, Math.sin(i / 20 * TAU) * R); t.drawImage(ring, 0, 0); t.shadowColor = 'transparent'; t.drawImage(c, 0, 0); e.ox = box.x; e.oy = box.y; return e;
  }
  return { sheet, finish, canvas, hsl, rng, field, BIG, GRAIN, N, TAU };
})();
if (typeof module !== 'undefined') module.exports = Paint;
