'use strict';
/* Kritzelritter: all sounds and the music are made on the spot, no files. */
const Sound = (() => {
  let ac = null, out = null, mus = null, nz = null, on = true, allowed = true, held = false; const LOUD = .17;
  const vol = () => { if (out) out.gain.setTargetAtTime(on && allowed ? .5 : 0, ac.currentTime, .02); };
  function wake() { if (held) return; if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on && allowed ? .5 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); mus = ac.createGain(); mus.gain.value = LOUD; mus.connect(out); nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nextT = ac.currentTime + .1; setInterval(band, 120); } catch (e) { ac = null; } if (ac && ac.state === 'suspended') ac.resume(); }
  function tone(f, o = {}) { const { t = 0, d = .2, type = 'sine', v = .3, to = f, a = .004, dst = out } = o, s = ac.currentTime + t, q = ac.createOscillator(), e = ac.createGain(); q.type = type; q.frequency.setValueAtTime(f, s); q.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d); e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(v, s + a); e.gain.exponentialRampToValueAtTime(.0008, s + d); q.connect(e); e.connect(dst); q.start(s); q.stop(s + d + .05); }
  function hiss(o = {}) { const { t = 0, d = .2, f = 1200, to = f, q = 1, v = .3, type = 'bandpass', a = .005 } = o, s = ac.currentTime + t, n = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); n.buffer = nz; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); b.frequency.exponentialRampToValueAtTime(to, s + d); e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(v, s + a); e.gain.exponentialRampToValueAtTime(.0008, s + d); n.connect(b); b.connect(e); e.connect(out); n.start(s, Math.random() * .5); n.stop(s + d + .05); }
  const clang = (k = 1, v = .16) => { for (const [m, d] of [[1, .5], [2.76, .32], [5.4, .2], [8.9, .1]]) tone(520 * k * m, { d, v: v / Math.sqrt(m), type: 'triangle' }); hiss({ d: .05, f: 5200, v: .22 }); };
  const FX = {
    whoosh: () => hiss({ d: .24, f: 500, to: 2600, q: 1.600, v: .3, a: .08 }),
    armour: () => clang(.8 + Math.random() * .4), shield: () => { clang(.42, .22); tone(120, { d: .16, to: 70, v: .4 }); },
    hit: () => { tone(190, { d: .14, to: 70, v: .5, type: 'triangle' }); hiss({ d: .09, f: 900, v: .4 }); },
    rip: () => { hiss({ d: .28, f: 2600, to: 900, q: .8, v: .4 }); tone(150, { d: .2, to: 60, v: .4 }); },
    parry: () => { clang(1.500, .24); clang(2.020, .14); }, boing: () => { for (let i = 0; i < 5; i++) tone(210 - i * 18, { t: i * .055, d: .07, to: 330 - i * 26, v: .22, type: 'triangle' }); },
    fall: () => { tone(110, { d: .32, to: 38, v: .7 }); hiss({ d: .2, f: 300, v: .5, type: 'lowpass' }); }, klonk: () => { tone(640, { d: .12, v: .14, type: 'triangle' }); tone(1410, { d: .07, v: .07 }); },
    cheer: () => { for (let i = 0; i < 5; i++) hiss({ t: i * .05, d: .8 + Math.random() * .4, f: 700 + Math.random() * 900, q: 2.500, v: .14, a: .12 }); for (let i = 0; i < 3; i++) tone(480 + Math.random() * 260, { t: .1 + i * .13, d: .3, to: 720 + Math.random() * 200, v: .035, type: 'sawtooth' }); },
    aww: () => tone(330, { d: .8, to: 180, v: .06, type: 'sawtooth', a: .1 }), tick: () => tone(980, { d: .05, v: .13, type: 'triangle' }), go: () => { tone(392, { d: .16, v: .16, type: 'sawtooth' }); tone(588, { t: .1, d: .3, v: .16, type: 'sawtooth' }); },
    draw: () => hiss({ d: .06, f: 3200, v: .05 }), coin: () => { tone(988, { d: .08, v: .14, type: 'triangle' }); tone(1319, { t: .07, d: .3, v: .14, type: 'triangle' }); }, tap: () => tone(520, { d: .05, v: .1, type: 'triangle' }), no: () => tone(180, { d: .16, to: 130, v: .18, type: 'triangle' }),
    thunder: () => { hiss({ d: .7, f: 1800, to: 90, q: .5, v: .8, type: 'lowpass' }); hiss({ d: .08, f: 5200, v: .4 }); tone(70, { d: .7, to: 32, v: .6 }); }, combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .055, d: .22, v: .16, type: 'triangle' })), bell: () => { for (const [f, v] of [[440, .3], [884, .16], [1325, .1], [2210, .05]]) tone(f, { d: 1.500, v }); }, horn: () => { tone(294, { d: .3, v: .14, type: 'sawtooth' }); tone(440, { t: .28, d: .7, v: .16, type: 'sawtooth' }); }, hoof: () => tone(150 + Math.random() * 40, { d: .06, to: 70, v: .3, type: 'triangle' }), fire: () => hiss({ d: .5, f: 420, to: 1500, q: .6, v: .5, a: .06 }),
    anvil1: () => clang(1.150 + Math.random() * .3, .13), bellow: () => hiss({ d: .34, f: 240, to: 700, q: .7, v: .4, a: .12 }), sizzle: () => hiss({ d: 1.100, f: 5200, to: 2400, q: .5, v: .2, a: .02 }), grunt: () => { for (let i = 0; i < 2; i++) { tone(120, { t: i * .16, d: .13, to: 74, v: .3, type: 'sawtooth' }); hiss({ t: i * .16, d: .12, f: 420, v: .3 }); } }, screech: () => { tone(1500, { d: .34, to: 760, v: .13, type: 'sawtooth', a: .02 }); tone(1180, { t: .05, d: .3, to: 640, v: .09, type: 'square', a: .02 }); hiss({ d: .3, f: 2600, to: 1500, q: 2, v: .16 }); }, flap: () => hiss({ d: .24, f: 260, to: 620, q: .8, v: .4, a: .07 }), snort: () => hiss({ d: .3, f: 900, to: 300, q: .8, v: .4, a: .03 }),
    anvil: () => { clang(1.300, .16); setTimeout(() => ac && clang(1.350, .12), 170); }, win: () => [[587, 0], [587, .12], [587, .24], [659, .36], [587, .54], [698, .66], [784, .84]].forEach(([f, t], i) => { const d = i > 5 ? 1 : .19; tone(f, { t, d, v: .12, type: 'sawtooth' }); tone(f / 2, { t, d, v: .11, type: 'triangle' }); if (i > 5) { tone(f * 1.26, { t, d, v: .07, type: 'triangle' }); tone(f * 1.5, { t, d, v: .06, type: 'triangle' }); } }),
    lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, { t: i * .24, d: i > 2 ? .9 : .24, v: .12, type: 'triangle' })),
  };
  /* ---------- the music: an own little tournament tune in 6/8. Three equal strokes and a jump, that is the motif, like the strokes in the fight.
     Steps of the scale, 0 is the home note; the number after the colon is the length in eighths. In front of the bar stands the step of its chord. */
  const TUNE = {
    A: '0|4 4 4 5:2 4/-1|6:2 5 3:3/3|3 3 3 4:2 3/0|2:2 1 0:3/0|4 4 4 5:2 4/-1|6:2 7 8:3/3|7 5 3 4 3 1/0|0 0 0 0:3',
    B: '0|7:2 7 9:2 7/-1|8:2 6 3:3/3|5:2 5 7:2 5/0|4:2 2 0:3/0|4 5 6 7:2 4/-1|6 7 8 8:2 6/4|8 6 4 5 3 1/0|0 0 0 0:3',
  }, BARS = Object.fromEntries(Object.entries(TUNE).map(([k, v]) => [k, v.split('/').map(b => { const [c, n] = b.split('|'); let at = 0; return { c: +c, n: n.split(' ').map(q => { const [i, l = 1] = q.split(':').map(Number), o = { i, l, at }; at += l; return o; }) }; })]));
  const BRIGHT = [0, 2, 4, 5, 7, 9, 10], DARK = [0, 2, 3, 5, 7, 8, 10];
  // eighth: seconds, form: part and who plays it, drum: strokes of a bar (2 loud, 1 soft)
  const MOOD = {
    calm: { e: .25, form: [['A', 'lute'], ['A', 'pipe'], ['B', 'pipe'], ['A', 'duo'], ['B', 'lute'], ['A', '']], scale: BRIGHT, key: 0, arp: .1, drum: '000000', v: 1 },
    fight: { e: .158, form: [['A', 'reed'], ['A', 'reed'], ['B', 'reed'], ['A', 'both'], ['B', 'pipe'], ['A', '']], scale: BRIGHT, key: 0, arp: .07, drum: '201211', drone: 1, v: 1 },
    boss: { e: .168, form: [['A', 'horn'], ['B', 'reed'], ['A', 'both'], ['B', 'horn']], scale: DARK, key: -5, arp: .07, drum: '202121', drone: 1.3, low: 1, v: 1 },
    joust: { e: .142, form: [['A', 'horn'], ['B', 'horn'], ['A', 'both'], ['B', 'pipe']], scale: BRIGHT, key: 2, arp: .06, drum: '211211', v: 1 },
    forge: { e: .27, form: [['A', ''], ['A', 'lute'], ['B', 'lute']], scale: DARK, key: -2, arp: .1, drum: '000000', v: 1.1 },
  };
  let mood = 'calm', bar = 0, nextT = 0, shift = 0;
  // one note of an instrument: t is the moment on the clock of the sound card, d its length
  function play1(kind, f, t, d, v) {
    const q = ac.createOscillator(), e = ac.createGain(), end = t + d; let last = e; e.gain.setValueAtTime(0, t);
    if (kind === 'lute') { q.type = 'triangle'; e.gain.linearRampToValueAtTime(v, t + .006); e.gain.exponentialRampToValueAtTime(.0006, t + Math.max(.55, d * 1.4)); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * 2.003; g.gain.setValueAtTime(v * .35, t); g.gain.exponentialRampToValueAtTime(.0005, t + .22); o.connect(g); g.connect(mus); o.start(t); o.stop(t + .25); }
    else {
      const a = kind === 'pipe' ? .035 : .02, hold = Math.max(t + a + .01, end - .05); e.gain.linearRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, hold); e.gain.linearRampToValueAtTime(0, end + .03);
      if (kind === 'pipe') q.type = 'sine'; else { q.type = 'sawtooth'; const b = ac.createBiquadFilter(); b.type = kind === 'reed' ? 'bandpass' : 'lowpass'; b.frequency.value = kind === 'reed' ? 1250 : kind === 'drone' ? 420 : 900; b.Q.value = kind === 'reed' ? .9 : .6; e.connect(b); last = b; }
      if (kind === 'pipe') { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * 2; g.gain.value = .14; o.connect(g); g.connect(e); o.start(t); o.stop(end + .05); }
      if (d > .3 && kind !== 'drone') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 5.4; g.gain.setValueAtTime(0, t + .12); g.gain.linearRampToValueAtTime(f * .009, t + .3); o.connect(g); g.connect(q.frequency); o.start(t + .12); o.stop(end + .05); }
    }
    q.frequency.value = f; q.connect(e); last.connect(mus); q.start(t); q.stop(end + (kind === 'lute' ? .9 : .05));
  }
  function drum(t, loud, deep) { const q = ac.createOscillator(), e = ac.createGain(); q.frequency.setValueAtTime(deep ? 105 : loud ? 150 : 210, t); q.frequency.exponentialRampToValueAtTime(deep ? 48 : loud ? 62 : 110, t + .12); e.gain.setValueAtTime(loud ? .62 : .24, t); e.gain.exponentialRampToValueAtTime(.001, t + (deep ? .3 : .16)); q.connect(e); e.connect(mus); q.start(t); q.stop(t + .34); const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nz; b.type = 'bandpass'; b.frequency.value = loud ? 1500 : 2600; g.gain.setValueAtTime(loud ? .14 : .09, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); n.connect(b); b.connect(g); g.connect(mus); n.start(t, Math.random() * .5); n.stop(t + .08); }
  function oneBar(t) {
    const M = MOOD[mood], [part, who] = M.form[(bar >> 3) % M.form.length], B = BARS[part][bar % 8], e = M.e, V = M.v, hz = (i, o = 0) => 392 * Math.pow(2, (M.scale[((i % 7) + 7) % 7] + 12 * (Math.floor(i / 7) + o) + M.key + shift) / 12);
    [0, 4, 7, 9, 7, 4].forEach((k, i) => play1('lute', hz(B.c + k, -1), t + i * e, e, (i ? M.arp : M.arp * 1.5) * V)); play1('lute', hz(B.c, -2), t, e * 3, .26 * V); play1('lute', hz(B.c + 4, -2), t + e * 3, e * 3, .18 * V);
    if (M.drone) { play1('drone', hz(0, -2), t, e * 6, .12 * M.drone); play1('drone', hz(4, -2), t, e * 6, .08 * M.drone); }
    for (const n of B.n) { const s = t + n.at * e, d = n.l * e * .94; if (who === 'lute') play1('lute', hz(n.i), s, d, .26 * V); if (who === 'pipe' || who === 'duo' || who === 'both') play1('pipe', hz(n.i), s, d, .2 * V); if (who === 'duo' && n.l > 1) play1('lute', hz(n.i - 2), s, d, .14 * V); if (who === 'reed' || who === 'both') play1('reed', hz(n.i, who === 'both' ? -1 : 0), s, d, .2); if (who === 'horn') play1('horn', hz(n.i, -1), s, d, .26); }
    const last = bar % 8 === 7; for (let i = 0; i < 6; i++) { const k = last && M.drum[0] !== '0' ? '222201'[i] : M.drum[i]; if (k !== '0') drum(t + i * e, k === '2', M.low && !i); }
    bar++; return e * 6;
  }
  function band() { if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05; while (nextT < ac.currentTime + .3) nextT += oneBar(Math.max(nextT, ac.currentTime + .01)); }
  // another scene: the old music fades out quickly and the new one starts from the top
  function scene(m) { if (!MOOD[m]) m = 'calm'; if (m === mood) return; mood = m; bar = 0; if (!ac) return; const old = mus, t = ac.currentTime; old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t, .1); setTimeout(() => old.disconnect(), 900); mus = ac.createGain(); mus.gain.value = LOUD; mus.connect(out); nextT = t + .12; }
  // each gap in a stroke rings one step higher
  const gap = n => { if (!(ac && ac.state === 'running' && on && allowed)) return; const f = [659, 784, 988, 1175, 1319][Math.min(4, n - 1)]; tone(f, { d: .28, v: .2, type: 'triangle' }); tone(f * 2, { t: .02, d: .18, v: .07 }); };
  return { wake, gap, play(n) { if (ac && ac.state === 'running' && on && allowed && FX[n]) try { FX[n](); } catch (e) { /* silence is fine */ } }, mood: scene, place(k) { shift = [0, 2, -2, 3, -4, 5, 0, -1, 2, -3, 1, -2][k % 12]; }, get on() { return on; }, toggle() { on = !on; vol(); return on; }, allow(v) { allowed = v; vol(); }, pause() { held = true; ac && ac.suspend(); }, resume() { held = false; ac && ac.resume(); } };
})();
