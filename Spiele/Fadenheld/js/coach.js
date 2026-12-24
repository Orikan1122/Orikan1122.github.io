'use strict';
/* Fadenheld: the lessons of the first five levels. look() reads the state of a level and says what to do next; game.js draws it.
   say: key of the words. marks: circles to aim at (n: their number, done: already hit). demo: angle and speed of a shot that works, shown by a finger after `wait` seconds.
   press: the button to press now. wrong: the needle sits in a useless place and is let go again. lock: pulling now would spoil the lesson.
   zone and ghost: where something will land or should hang. link: a thread will go from the first needle to the open mark. flow: arrows run along the thread. */
const Coach = (() => {
  const kind = e => e ? (e.b.getUserData() || { k: 'boden' }).k : '', spot = (o, x, y) => { const p = o.b.getWorldPoint({ x, y }); return { x: p.x, y: p.y }; };
  const find = (s, k, f) => s.things.find(o => o.k === k && (!f || f(o.b.getPosition(), o.b.getAngle(), o)));
  // where a walking fly will be in t seconds
  const later = (f, t) => { const [a, b] = f.walk; let x = f.x + f.dir * (f.v || 1.1) * t; if (x > b) x = 2 * b - x; if (x < a) x = 2 * a - x; return x; };
  const more = s => s.calm > .8 ? 'cMore' : '';      // only when everything has come to rest
  const LESSON = {
    ziehen(s, t, miss, pulled) {
      const post = find(s, 'pfosten', (p, a, o) => o.x < 6 && Math.abs(a) < .2 && p.y < -1.2);
      if (!t) return { say: miss || (post ? 'c1' : more(s)), marks: post ? [spot(post, -.3, -.5)] : [], demo: post && [.34, 12], wait: .5, first: 1 };
      if (!t.a.b.isDynamic()) return { wrong: 'cMiss' };
      return s.pulling ? { say: 'cHold' } : pulled > 2.4 ? { say: more(s) } : { say: 'cPull', press: 'pull' };
    },
    warten(s, t, miss) {
      const Z = [2.300, 4.900], up = find(s, 'kiste', p => p.y < -4);
      if (!t) return { say: miss || (up ? 'c2' : more(s)), marks: up ? [spot(up, -up.w / 2, 0)] : [], demo: up && up.x < 8 && [.93, 13.5], wait: 6 };
      if (kind(t.a) !== 'kiste') return { wrong: 'cMiss' }; if (t.a.b.getPosition().y > -4) return { say: more(s) };
      const left = s.flies.filter(f => !f.ko), good = q => left.filter(f => { const x = later(f, q); return x > Z[0] && x < Z[1]; }).length >= Math.min(3, left.length), ok = good(1.150) && good(1.700);
      return s.pulling ? { say: 'cHold', zone: [...Z, ok] } : { say: ok ? 'c2now' : 'c2wait', zone: [...Z, ok], press: ok && 'pull' };
    },
    zwei(s, t, miss) {
      const sp = find(s, 'spule'), p = sp.b.getPosition(), A = { x: p.x - .8, y: p.y - .3, n: 1, r: .95 }, B = { x: 8.850, y: -2.050, n: 2, r: .95 }, fresh = p.x < 5.2, high = e => at(e).y < -3.4, at = e => e.b.getWorldPoint(e.l);
      if (!fresh) return t && t.b ? { say: s.pulling ? 'cHold' : 'c3d', press: !s.pulling && 'pull', flow: 1 } : { say: more(s) };
      if (!t) return { say: miss || 'c3a', marks: [A, { ...B, dim: 1 }], demo: [.02, 12], wait: 6 };
      const a = kind(t.a), b = kind(t.b);
      if (!t.b) return a === 'spule' ? { say: miss || 'c3b', marks: [{ ...A, done: 1 }, B], demo: [.44, 11], wait: 1.4, lock: 1, link: B } : a !== 'baum' ? { wrong: 'cMiss' } : high(t.a) ? { wrong: 'c3high' } : { say: miss || 'c3c', marks: [{ ...A, n: 2 }, { ...B, n: 1, done: 1 }], demo: [.02, 12], wait: 1.4, lock: 1, link: A };
      if (a === b || ![a, b].includes('spule') || ![a, b].includes('baum')) return { wrong: 'cMiss' }; if (b === 'baum' && high(t.b)) return { wrong: 'c3high' };
      return { say: s.pulling ? 'cHold' : 'c3d', press: !s.pulling && 'pull', flow: 1 };
    },
    kran(s, t, miss) {
      const sack = find(s, 'sack'), p = sack.b.getPosition(), R = s.rings[0], down = p.y > -2.500 && p.x > 6.700 && p.x < 8.400;
      if (!t) return { say: miss === 'cMiss' ? 'c4miss' : miss || (down ? 'c4' : more(s)), marks: [{ x: R.x, y: R.y, n: 1, r: .6, ring: 1 }, { ...spot(sack, 0, -.7), n: 2, r: 1 }], demo: down && [1.380, 12], wait: 6 };
      if (kind(t.a) !== 'sack') return { wrong: 'c4miss' }; if (!t.way.length) return { wrong: 'c4ring' };
      const ok = p.y < -5.200 && Math.abs(p.x - R.x) < 1 && Math.abs(sack.b.getLinearVelocity().x) < 2.200; return { say: ok ? 'c4snip' : s.pulling ? 'cHold' : 'c4pull', press: ok ? 'snip' : !s.pulling && 'pull', ghost: { x: R.x, y: -5.850, w: 1.900, h: 1.800, ok } };
    },
    schwung(s, t, miss) {
      const log = find(s, 'stamm'), x = log.b.getPosition().x;
      if (!t) return { say: miss || 'c5', marks: [{ ...spot(log, -1.200, 0), r: .9 }], demo: [.6, 13], wait: 6 };
      if (kind(t.a) !== 'stamm') return { wrong: 'cMiss' }; const ok = x < 4.050; return { say: ok ? 'c5snip' : s.pulling ? 'cHold' : 'c5pull', press: ok ? 'snip' : !s.pulling && 'pull' };
    },
  };
  return { look(s, miss = '', pulled = 0) { const f = LESSON[s.level.coach], t = s.active(); if (!f || s.over) return null; if (!t && s.left < 1) return { say: 'empty' }; const o = f(s, t, miss, pulled); return s.left < 1 && t && o.say === 'cMore' ? { say: 'emptyPull', press: 'snip' } : o; } };
})();
if (typeof module !== 'undefined') module.exports = Coach;
