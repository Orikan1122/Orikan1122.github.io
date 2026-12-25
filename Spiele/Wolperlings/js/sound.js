'use strict';
/* Wolperlings: all sound is made in code. Music is written here as chords, rhythms and a few rules for the tune,
   so it needs no files. Notes are placed a little ahead of time by tick(), which the game loop calls. */
const Sound = (() => {
  let ac = null, out, fx, mus, vox, room, noise, on = { sfx: true, music: true, audible: true, paused: false }, want = null, now = null, seed = 1;
  const rnd = n => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function wire(ctx) {
    ac = ctx; out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.connect(ac.destination);
    fx = ac.createGain(); mus = ac.createGain(); vox = ac.createGain(); fx.gain.value = 1.1; vox.gain.value = 2.2; mus.gain.value = 0; fx.connect(out); vox.connect(out); mus.connect(out);
    const n = ac.sampleRate, r = rnd(5); noise = ac.createBuffer(1, n, n); { const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; }
    // a small valley of echo
    const len = Math.floor(n * 1.1), ir = ac.createBuffer(1, len, n); for (let c = 0; c < 1; c++) { const d = ir.getChannelData(c); let s = 0; for (let i = 0; i < len; i++) { s += ((r() * 2 - 1) - s) * .35; d[i] = s * (1 - i / len) ** 2.6; } }
    room = ac.createConvolver(); room.buffer = ir; const g = ac.createGain(); g.gain.value = .55; room.connect(g); g.connect(out);
  }
  function unlock() { if (!ac) try { wire(new AudioContext()); } catch (e) { return; } if (ac.state === 'suspended' && !on.paused) ac.resume(); }

  /* ---------- one voice: an oscillator or noise with its own swell and fade ---------- */
  function tone(bus, t, f, d, v, o = {}) {
    const q = ac.createOscillator(), a = ac.createGain(), at = o.at || .004; q.type = o.type || 'sine'; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || d)); if (o.det) q.detune.value = o.det;
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + at); if (o.hold) a.gain.setValueAtTime(v, t + at + o.hold); a.gain.exponentialRampToValueAtTime(.0001, t + d);
    let e = q; if (o.lp || o.bp) { const l = ac.createBiquadFilter(); l.type = o.bp ? 'bandpass' : 'lowpass'; l.frequency.setValueAtTime(o.lp || o.bp, t); if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + d); l.Q.value = o.q || .7; q.connect(l); e = l; }
    if (o.vib) { const w = ac.createOscillator(), h = ac.createGain(); w.frequency.value = o.vib[0]; h.gain.value = o.vib[1]; w.connect(h).connect(q.frequency); w.start(t); w.stop(t + d + .02); }
    if (o.fm) { const w = ac.createOscillator(), h = ac.createGain(); w.frequency.value = f * o.fm[0]; h.gain.setValueAtTime(f * o.fm[1], t); h.gain.exponentialRampToValueAtTime(f * .01, t + d * (o.fm[2] || .5)); w.connect(h).connect(q.frequency); w.start(t); w.stop(t + d + .02); }
    e.connect(a); a.connect(bus); if (o.wet) { const w = ac.createGain(); w.gain.value = o.wet; a.connect(w).connect(room); } q.start(t); q.stop(t + d + .02);
  }
  function hiss(bus, t, d, v, f, o = {}) {
    const q = ac.createBufferSource(), a = ac.createGain(), l = ac.createBiquadFilter(); q.buffer = noise; q.loop = true; l.type = o.type || 'bandpass'; l.frequency.setValueAtTime(f, t); if (o.to) l.frequency.exponentialRampToValueAtTime(o.to, t + d); l.Q.value = o.q || 1;
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + (o.at || .003)); a.gain.exponentialRampToValueAtTime(.0001, t + d); q.connect(l).connect(a).connect(bus); if (o.wet) { const w = ac.createGain(); w.gain.value = o.wet; a.connect(w).connect(room); } q.start(t, (seed = (seed * 7 + 3) % 97) / 100); q.stop(t + d + .02);
  }

  /* ---------- instruments ---------- */
  const PLAY = {
    // hammered dulcimer: two strings, a bright strike
    dulcimer(b, t, m, d, v) { const f = hz(m); tone(b, t, f, .9 + d, v, { type: 'triangle', wet: .5 }); tone(b, t, f * 2.003, .45, v * .35, { wet: .3 }); tone(b, t, f * 1.003, .7, v * .5, { type: 'triangle' }); hiss(b, t, .03, v * .5, 3200, { q: 2 }); },
    bell(b, t, m, d, v) { const f = hz(m); tone(b, t, f, 1.6, v * .8, { fm: [3.5, 1.4, .35], wet: .8 }); tone(b, t, f * 2, .8, v * .18, { wet: .5 }); },
    flute(b, t, m, d, v) { const f = hz(m); tone(b, t, f, d * .96 + .08, v * .9, { at: .05, hold: Math.max(.01, d * .6), vib: [5.2, f * .006], wet: .6 }); tone(b, t, f * 2, d * .8 + .05, v * .14, { at: .05 }); hiss(b, t, .09, v * .16, f * 3, { q: 3, at: .02 }); },
    horn(b, t, m, d, v) { const f = hz(m); tone(b, t, f, d + .25, v, { type: 'sawtooth', at: .12, hold: d * .7, lp: f * 2.2, lpTo: f * 1.5, wet: .9 }); tone(b, t, f, d + .2, v * .5, { at: .1, hold: d * .7, det: 5, wet: .4 }); },
    pluck(b, t, m, d, v) { const f = hz(m); tone(b, t, f, .5, v, { type: 'triangle', lp: 2200 }); tone(b, t, f * 2, .28, v * .3, { type: 'triangle' }); },
    bass(b, t, m, d, v) { const f = hz(m); tone(b, t, f, d * .9 + .12, v * .62, { at: .012, hold: d * .3 }); tone(b, t, f * 2, d * .7 + .15, v * .34, { type: 'triangle', at: .008 }); tone(b, t, f * 4, .3, v * .13, { type: 'triangle', at: .006 }); },      // a phone cannot play the lowest tone, but the ear completes it from those above
    pad(b, t, m, d, v) { const f = hz(m); for (const q of [-6, 6]) tone(b, t, f, d + .6, v * .5, { type: 'triangle', at: d * .35, hold: d * .3, det: q, lp: 900, wet: .5 }); },
    drum(b, t, m, d, v) { tone(b, t, 118, .22, v * .85, { to: 46, glide: .12 }); tone(b, t, 330, .07, v * .3, { type: 'triangle', to: 150 }); hiss(b, t, .05, v * .4, 900, { q: .7 }); },
    tom(b, t, m, d, v) { tone(b, t, 190, .2, v * .8, { to: 95, glide: .12, wet: .2 }); hiss(b, t, .04, v * .3, 900); },
    shaker(b, t, m, d, v) { hiss(b, t, .06, v * .7, 6500, { type: 'highpass', at: .012 }); },
    wood(b, t, m, d, v) { tone(b, t, 880, .07, v * .7, { to: 620, wet: .25 }); hiss(b, t, .02, v * .4, 2400, { q: 4 }); },
  };

  /* ---------- the pieces ---------- */
  const MODE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10] };
  // Chords and tunes are written as steps of the scale: 7 is the home note, a number after the colon is the length in beats.
  // Each bar stands as "chord|tune". Eight bars make the first part, eight the second.
  const PIECE = {
    alp: { loud: 1.25, air: 'birds', root: 55, mode: 'major', bpm: 132, beats: 3, lead: 'dulcimer', second: 'flute', style: 'waltz', up: 12, tune: '0|4 7 9/0|11:2 9/4|8 11:.5 10:.5 8/4|6:2 4/4|6 8 11/4|13:2 11/0|9 11:.5 9:.5 8/0|7:3/3|10 12 14/3|12:2 10/0|9 11 14/0|11:2 9/4|8 9:.5 10:.5 11/4|13 11 8/0|9 8:.5 7:.5 4/0|7:3' },
    ice: { loud: 2, air: 'wind', root: 52, mode: 'lydian', bpm: 76, beats: 4, lead: 'bell', second: 'flute', style: 'arp', up: 12, pad: 1, tune: '0|4:2 9 8/1|10:3 8/0|9:2 7 4/4|8:4/5|9:2 12 11/1|10:3 12/0|11:2 9 8/0|7:4/5|12:2 9 12/2|11:3 9/1|10:2 8 10/0|9:4/5|7 9 12:2/2|13:2 11 9/4|8:2 6 8/0|7:4' },
    moor: { loud: 2.6, air: 'frogs', root: 50, mode: 'dorian', bpm: 92, beats: 3, lead: 'pluck', second: 'horn', style: 'roll', up: 12, pad: 1, tune: '0|4:2 7/0|9:1.5 8:.5 7/3|10 9:.5 8:.5 7/0|4:3/6|6:1.5 8:.5 10/3|12:2 10/0|9 8:.5 7:.5 6/0|7:3/2|11:2 9/6|10:1.5 9:.5 8/3|7 10 12/0|11:3/2|13:1.5 11:.5 9/6|10 8 6/4|8:1.5 6:.5 4/0|7:3' },
    night: { loud: 1.5, air: 'crickets', root: 57, mode: 'minor', bpm: 70, beats: 4, lead: 'bell', second: 'dulcimer', style: 'arp', up: 0, pad: 1, tune: '0|9 8:.5 7:.5 4:2/5|5 7 9:2/3|10 9:.5 8:.5 7:2/4|8:3 6/0|9 8:.5 7:.5 11:2/5|12:2 9 7/6|8:1.5 10:.5 8 6/0|7:4/5|12 11:.5 9:.5 7:2/6|13 12:.5 10:.5 8:2/2|11:2 13 11/0|9:4/5|7 9 12 14/6|13:2 10 8/4|11 8 6:2/0|7:4' },
    storm: { loud: 1.25, air: 'thunder', root: 52, mode: 'minor', bpm: 112, beats: 4, lead: 'flute', second: 'horn', style: 'drive', up: 12, tune: '0|7 7:.5 8:.5 9 11/0|9:1.5 8:.5 7:2/5|9 9:.5 11:.5 12 9/6|10:1.5 8:.5 6:2/0|7 9 11 14/0|11:1.5 9:.5 7:2/3|10 12:.5 10:.5 7 10/4|8:2 11:2/2|13:1.5 11:.5 9 11/6|10 8 10 13/5|12:1.5 9:.5 7 9/4|8:3 6/2|9 11 13:2/6|13 10:.5 8:.5 10:2/4|11 8 6 4/0|7:4' },
    scree: { loud: 1.45, air: 'pebbles', root: 48, mode: 'mixo', bpm: 100, beats: 4, lead: 'dulcimer', second: 'pluck', style: 'walk', up: 12, tune: '0|7:.5 9:.5 11 9:.5 7:.5 4/6|6:.5 8:.5 10 8:2/3|10:.5 9:.5 7 5 7/0|4:2 7:2/0|7:.5 9:.5 11 14 11/6|13:1.5 10:.5 8:2/4|8:.5 9:.5 8 6 4/0|7:4/3|12 12:.5 10:.5 7:2/0|11 11:.5 9:.5 7:2/6|10 10:.5 8:.5 6 8/3|10:3 8/3|12:.5 14:.5 12 10 7/0|9:.5 11:.5 9 7 4/4|6 8 11 8/0|7:4' },
  };
  /* What the land itself sounds like between the notes: quiet, and only on the map. x runs from 0 to 1 and makes each time a little different. */
  const AIR = {
    birds: (t, x) => { const f = 2100 + x * 900, n = 2 + Math.floor(x * 7) % 3; for (let i = 0; i < n; i++) tone(mus, t + i * (.13 + x * .05), f * (i % 2 ? 1.18 : 1), .1, .022, { to: f * (i % 2 ? .92 : 1.25), wet: .9 }); },
    wind: (t, x) => { hiss(mus, t, 3.4, .03, 500 + x * 300, { to: 900 + x * 500, q: 2.2, at: 1.5, wet: .5 }); },
    frogs: (t, x) => { for (const a of [0, .3, .42]) tone(mus, t + a, 150 + x * 60, .12, .035, { type: 'square', bp: 620, q: 3, vib: [38, 30], wet: .5 }); if (x > .5) for (let i = 0; i < 3; i++) tone(mus, t + 1 + i * .09, 380 + i * 120, .07, .025, { to: 700 + i * 130, wet: .4 }); },
    crickets: (t, x) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) tone(mus, t + k * .55 + i * .045, 4100 + x * 300, .035, .011, { type: 'triangle' }); if (x > .7) for (const a of [0, .42]) tone(mus, t + 1.9 + a, 392, .3, .03, { to: 360, at: .06, wet: .9 }); },
    thunder: (t, x) => { hiss(mus, t, 2.6, .05 + x * .03, 260, { type: 'lowpass', to: 120, at: .25, wet: .9 }); hiss(mus, t + .1, .9, .02, 900, { to: 400, at: .2, wet: .8 }); },
    pebbles: (t, x) => { for (let i = 0; i < 5; i++) { const a = i * .11 + i * i * .018; tone(mus, t + a, 1300 - i * 120 + x * 300, .04, .03, { type: 'triangle', to: 800, wet: .5 }); hiss(mus, t + a, .02, .03, 2600, { q: 3 }); } },
  };
  // After four rounds the same tune would begin again. It moves to another key first, and rests for eight bars in between.
  const KEYS = [0, 3, -2, 5, -4, 2], CYCLE = 72;
  const compose = p => p.tune.split('/').map(b => { const [ch, m] = b.split('|'); let t = 0; return { ch: +ch, notes: m.split(' ').map(q => { const [k, l = 1] = q.split(':').map(Number), n = [t, l, k]; t += l; return n; }) }; });
  const tunes = {};
  const pitch = (p, n) => p.root + MODE[p.mode][((n % 7) + 7) % 7] + 12 * Math.floor(n / 7);
  function bar(t0, tr) {
    const at = tr.bar % CYCLE, lap = Math.floor(tr.bar / CYCLE), rest = at >= 64 && !tr.fight, p = lap ? { ...tr.p, root: tr.p.root + KEYS[lap % KEYS.length] } : tr.p, beat = 60 / tr.bpm, B = p.beats, n = at % 16, round = Math.floor(at / 16) % 4, q = tr.tune[n], c = q.ch, F = tr.fight, note = (i, b, m, l, v, w = 0) => PLAY[i](mus, t0 + b * beat + w, m, l * beat, v), ch = k => pitch(p, c + k), low = pitch(p, c) - (pitch(p, c) - p.root > 5 ? 24 : 12);
    // the tune: first one instrument, then the other, then a round of rest with only a few answers
    const sing = !rest && (round === 3 ? n % 4 === 3 : true), who = round === 1 || (round === 2 && n > 7) ? p.second : p.lead;
    if (sing) for (const [b, l, k] of q.notes) note(who, b, pitch(p, k) + (who === 'horn' ? p.up - 12 : p.up), l, (who === 'horn' ? .05 : who === 'flute' ? .075 : .1) * p.loud, (Math.sin(tr.bar * 7 + b * 13) + 1) * .006);
    if (!F && (tr.bar * 5 + lap) % 7 === 3) { const x = Math.abs(Math.sin(tr.bar * 12.9)); AIR[p.air](t0 + x * beat, x); }
    if (rest) { if (n % 2 === 0) note('bass', 0, low, B, .13); [0, 2, 4, 7].forEach((k, i) => { if (i < B) note(p.lead === 'pluck' ? 'dulcimer' : p.lead === 'flute' ? 'bell' : p.lead, i, ch(k) + 12, .8, .05); }); return B * beat; }
    if (round === 2 && n % 2 === 0) note(p.second === 'horn' ? 'flute' : 'bell', 0, ch(4) + 12, B * .9, .03);
    if (p.pad || F) for (const k of [0, 2, 4]) note('pad', 0, ch(k), B, .035);
    if (p.style === 'waltz') { note('bass', 0, tr.bar % 2 ? low + 7 : low, 1, .2); for (const b of [1, 2]) for (const k of [0, 2, 4]) note('pluck', b, ch(k), .5, .05, k * .006); }
    if (p.style === 'arp') { note('bass', 0, low, 2, .17); [0, 2, 4, 7, 4, 2, 4, 2].forEach((k, i) => { if (i < B * 2) note('pluck', i * .5, ch(k), .5, i ? .05 : .065); }); }
    if (p.style === 'roll') { note('bass', 0, low, 1.5, .19); note('bass', 1.5, low + 7, 1, .12); [0, 4, 7, 4, 2, 4].forEach((k, i) => note('pluck', i * .5, ch(k), .5, .05)); }
    if (p.style === 'walk') { [0, 2, 4, 2].forEach((k, i) => note('bass', i, pitch(p, c + k) - 12 - (pitch(p, c) - p.root > 5 ? 12 : 0), .9, .16)); for (const b of [.5, 1.5, 2.5, 3.5]) for (const k of [0, 2, 4]) note('pluck', b, ch(k), .4, .042, k * .005); note('wood', 1, 0, 0, .05); note('wood', 3, 0, 0, .05); note('wood', 3.5, 0, 0, .03); }
    if (p.style === 'drive') { for (let i = 0; i < 8; i++) note('bass', i * .5, low + (i % 4 === 3 ? 7 : 0), .4, i % 4 ? .1 : .17); for (const k of [0, 2, 4]) note('pluck', 1, ch(k), .5, .05); for (const k of [0, 2, 4]) note('pluck', 3, ch(k), .5, .05); note('drum', 0, 0, 0, .14); note('tom', 2, 0, 0, .08); }
    if (F) {
      note('drum', 0, 0, 0, .3); if (B === 4) { note('drum', 2, 0, 0, .24); note('tom', 1, 0, 0, .13); note('tom', 3, 0, 0, .15); if (n % 4 === 3) note('tom', 3.5, 0, 0, .12); } else { note('tom', 1, 0, 0, .12); note('tom', 2, 0, 0, .12); if (n % 4 === 3) note('tom', 2.5, 0, 0, .12); }
      for (let i = 0; i < B * 2; i++) note('shaker', i * .5, 0, 0, i % 2 ? .035 : .055);
      if (F > 1) { if (n % 2 === 0) note('horn', 0, pitch(p, c) - 12, B * 1.6, .07); note('drum', B - .5, 0, 0, .2); }
    }
    return B * beat;
  }
  // name: a land, or null for silence. fight: 0 map, 1 battle, 2 giant
  function music(name, fight = 0) { want = name ? { name, fight } : null; }
  const same = (a, b) => (!a && !b) || (a && b && a.name === b.name && a.fight === b.fight);
  function tick(ahead = .45) {
    if (!ac || on.paused) return; const t = ac.currentTime, play = on.music && on.audible ? want : null;
    if (!same(play, now && now.key) && !(now && now.fade)) {
      if (now) { now.fade = t + .55; mus.gain.cancelScheduledValues(t); mus.gain.setValueAtTime(Math.max(.0001, mus.gain.value), t); mus.gain.exponentialRampToValueAtTime(.0001, t + .5); } else if (play) begin(play, t);
    }
    if (now && now.fade) { if (t > now.fade) { now = null; if (play) begin(play, t); } return; }
    if (now) while (now.next < t + ahead) { if (now.next < t - .1) now.next = t + .05; now.next += bar(now.next, now); now.bar++; }
  }
  function begin(key, t) {
    const p = PIECE[key.name]; now = { key: { ...key }, p, tune: tunes[key.name] ||= compose(p), bpm: p.bpm * (key.fight ? 1.18 : 1), fight: key.fight, bar: 0, next: t + .08 };
    mus.gain.cancelScheduledValues(t); mus.gain.setValueAtTime(.0001, t); mus.gain.exponentialRampToValueAtTime(key.fight ? 1.3 : 1.25, t + 1.2);
  }

  /* ---------- effects ---------- */
  const FX = {
    tap: t => { tone(fx, t, 620, .07, .2, { to: 440, type: 'triangle' }); hiss(fx, t, .018, .07, 2600, { q: 3 }); },
    place: t => { tone(fx, t, 230, .16, .22, { to: 120, glide: .09 }); hiss(fx, t, .07, .1, 700, { type: 'lowpass' }); tone(fx, t + .03, 520, .12, .16, { to: 760, type: 'triangle' }); hiss(fx, t, .035, .12, 1500, { q: 1 }); },
    step: t => { for (let i = 0; i < 3; i++) { tone(fx, t + i * .075, 130 - i * 8, .07, .13, { to: 70 }); hiss(fx, t + i * .075, .05, .6, 850, { q: .9 }); tone(fx, t + i * .075, 420 - i * 30, .05, .07, { type: 'triangle', to: 240 }); } },
    hit: t => { hiss(fx, t, .09, .3, 1300, { to: 400, q: .8 }); tone(fx, t, 180, .16, .32, { to: 58, glide: .1 }); hiss(fx, t, .03, .3, 2600, { q: .8 }); tone(fx, t, 620, .08, .2, { type: 'triangle', to: 260 }); },
    spit: t => { tone(fx, t, 300, .13, .13, { to: 820, glide: .06 }); hiss(fx, t, .1, .09, 1800, { to: 600 }); tone(fx, t + .19, 420, .11, .12, { to: 150 }); },
    lp: t => { tone(fx, t, 105, .5, .4, { to: 38, glide: .3, wet: .3 }); hiss(fx, t, .22, .22, 500, { type: 'lowpass', wet: .4 }); hiss(fx, t + .02, .1, .34, 1700, { q: .7 }); tone(fx, t, 440, .28, .24, { type: 'triangle', to: 165, wet: .3 }); PLAY.wood(fx, t + .02, 0, 0, .3); },
    heal: t => { [72, 76, 79, 84].forEach((m, i) => PLAY.bell(fx, t + i * .06, m, .2, .07)); },
    net: t => { hiss(fx, t, .2, .16, 700, { to: 3200, q: 1.2 }); [67, 71, 74].forEach((m, i) => PLAY.pluck(fx, t + .16 + i * .05, m, .2, .1)); },
    win: t => { [[67, 0, .16], [71, .15, .16], [74, .3, .16], [79, .45, .7]].forEach(([m, a, d]) => { PLAY.horn(fx, t + a, m, d, .08); PLAY.dulcimer(fx, t + a, m + 12, d, .08); }); [71, 74].forEach(m => PLAY.dulcimer(fx, t + .45, m, .6, .07)); PLAY.drum(fx, t + .45, 0, 0, .2); },
    horn: t => { PLAY.horn(fx, t, 50, .32, .13); PLAY.horn(fx, t + .3, 57, .9, .15); PLAY.horn(fx, t + .3, 62, .9, .07); },
    loss: t => { [[67, 0], [63, .24], [60, .48], [55, .74]].forEach(([m, a]) => PLAY.horn(fx, t + a, m, .24, .075)); },
    hatch: t => { for (let i = 0; i < 3; i++) hiss(fx, t + i * .09, .035, .17, 2600 + i * 500, { q: 2 }); [76, 79, 83, 88].forEach((m, i) => PLAY.bell(fx, t + .28 + i * .07, m, .3, .08)); },
    fling: t => { hiss(fx, t, .24, .18, 500, { to: 2600, q: 1.4 }); tone(fx, t, 160, .22, .13, { to: 340 }); tone(fx, t + .22, 140, .12, .2, { to: 70 }); hiss(fx, t, .24, .3, 900, { to: 2400, q: .8 }); tone(fx, t, 420, .2, .13, { type: 'triangle', to: 980 }); },
    vine: t => { tone(fx, t + .02, 540, .18, .14, { type: 'triangle', to: 1100, glide: .15 }); hiss(fx, t + .19, .06, .4, 1900, { q: .7 }); hiss(fx, t, .2, .16, 900, { to: 3600, q: 1.2 }); tone(fx, t + .02, 180, .18, .1, { type: 'triangle', to: 520, glide: .15 }); hiss(fx, t + .2, .05, .16, 2600, { q: .7 }); },
    venom: t => { for (let i = 0; i < 5; i++) tone(fx, t + i * .055 + (i % 2) * .02, 260 + i * 60, .07, .1, { to: 520 + i * 90 }); hiss(fx, t, .26, .05, 3200, { q: .6 }); },
    ice: t => { [88, 93, 91, 96].forEach((m, i) => PLAY.bell(fx, t + i * .035, m, .1, .05)); hiss(fx, t, .12, .07, 6000, { type: 'highpass' }); },
    rock: t => { hiss(fx, t, .75, .42, 170, { type: 'lowpass', q: 1.4, at: .1 }); for (let i = 0; i < 5; i++) { tone(fx, t + .08 + i * .12, 84 + (i % 2) * 14, .13, .2, { to: 44 }); tone(fx, t + .08 + i * .12, 560 - i * 40, .07, .16, { type: 'triangle', to: 330 }); hiss(fx, t + .08 + i * .12, .05, .3, 1100, { q: .8 }); } },
    bells: t => { [[62, 0], [69, .09], [66, .2], [74, .3]].forEach(([m, a]) => { PLAY.bell(fx, t + a, m, .28, .1); hiss(fx, t + a, .02, .06, 2600, { q: 4 }); }); },
    coin: t => { [79, 84, 91].forEach((m, i) => PLAY.dulcimer(fx, t + i * .06, m, .1, .08)); },
    star: t => { [72, 76, 79, 84, 88].forEach((m, i) => { PLAY.bell(fx, t + i * .07, m, .3, .08); }); PLAY.horn(fx, t + .3, 72, .5, .05); hiss(fx, t, .5, .05, 3000, { to: 9000, at: .3 }); },
  };
  let lastFx = {};
  function sfx(n) {
    if (!on.sfx || !on.audible || !ac || on.paused || !FX[n]) return; const t = ac.currentTime + .005; if (t - (lastFx[n] || -1) < .04) return; lastFx[n] = t; FX[n](t);
  }
  /* Every head has a voice of its own: whistle, caw, croak. Small ones are higher. */
  const VOICE = {
    whistlet: (t, k) => { tone(vox, t, 1500 * k, .13, .1, { to: 2300 * k, glide: .1, wet: .4 }); tone(vox, t + .16, 2300 * k, .16, .08, { to: 1800 * k, wet: .4 }); },
    boulderback: (t, k) => { tone(vox, t, 130 * k, .34, .16, { type: 'sawtooth', to: 95 * k, lp: 420, vib: [16, 9] }); },
    skydaw: (t, k) => { for (const a of [0, .17]) { tone(vox, t + a, 720 * k, .13, .19, { type: 'sawtooth', to: 520 * k, bp: 1500, q: 1.1, vib: [70, 80] }); hiss(vox, t + a, .1, .12, 1900); } },
    mossling: (t, k) => { [0, .1, .2].forEach((a, i) => tone(vox, t + a, (520 + i * 110) * k, .09, .1, { to: (680 + i * 110) * k })); },
    cragbuck: (t, k) => { tone(vox, t, 330 * k, .42, .1, { type: 'sawtooth', to: 270 * k, bp: 900, q: 1.1, vib: [13, 26], wet: .3 }); },
    spitnewt: (t, k) => { hiss(vox, t, .22, .12, 3400, { to: 1500, q: 1.2 }); tone(vox, t + .02, 380 * k, .18, .06, { to: 240 * k, type: 'triangle' }); },
    firncat: (t, k) => { tone(vox, t, 520 * k, .36, .09, { type: 'triangle', to: 380 * k, at: .05, vib: [7, 22], wet: .3 }); tone(vox, t, 1040 * k, .3, .03, { to: 780 * k, at: .05 }); },
    tatzel: (t, k) => { tone(vox, t, 110 * k, .5, .17, { type: 'sawtooth', to: 72 * k, lp: 600, vib: [24, 14], wet: .3 }); hiss(vox, t, .4, .08, 700, { to: 260 }); },
    zaghare: (t, k) => { [0, .07, .14].forEach(a => tone(vox, t + a, 880 * k, .05, .09, { to: 1250 * k, type: 'triangle' })); },
    bogtoad: (t, k) => { for (const a of [0, .24]) tone(vox, t + a, 150 * k, .18, .17, { type: 'square', to: 118 * k, bp: 480, q: 2.4, vib: [42, 34] }); },
    thornhog: (t, k) => { for (let i = 0; i < 4; i++) hiss(vox, t + i * .075, .05, .13, 1100 * k, { to: 700, q: 3 }); tone(vox, t + .3, 430 * k, .1, .06, { to: 560 * k }); },
    pincer: (t, k) => { for (let i = 0; i < 6; i++) hiss(vox, t + i * .042, .02, .15, 3300 * k, { q: 7 }); tone(vox, t + .26, 210 * k, .16, .09, { type: 'square', lp: 700, vib: [55, 40] }); },
    bellcow: (t, k) => { tone(vox, t, 165 * k, .62, .15, { type: 'sawtooth', to: 128 * k, lp: 620, at: .09, vib: [5, 5], wet: .35 }); tone(vox, t + .04, 330 * k, .5, .04, { type: 'triangle', to: 250 * k, at: .1, wet: .3 }); },
    giraffe: (t, k) => { tone(vox, t, 196 * k, .7, .12, { type: 'triangle', to: 262 * k, at: .12, vib: [4, 6], wet: .4 }); tone(vox, t + .06, 392 * k, .55, .035, { to: 520 * k, at: .12, wet: .4 }); hiss(vox, t + .5, .16, .05, 1500, { to: 700 }); },
    mandrake: (t, k) => { tone(vox, t, 640 * k, .16, .1, { type: 'triangle', to: 1150 * k, glide: .1, vib: [18, 40], wet: .35 }); tone(vox, t + .15, 1180 * k, .34, .11, { type: 'triangle', to: 560 * k, glide: .3, vib: [15, 60], wet: .4 }); hiss(vox, t + .02, .12, .03, 1800, { q: 2 }); },
    badger: (t, k) => { for (const [a, f, d] of [[0, 118, .13], [.17, 104, .13], [.34, 92, .26]]) { tone(vox, t + a, f * k, d, .15, { type: 'sawtooth', to: f * .8 * k, glide: d, vib: [30, 12], wet: .15 }); hiss(vox, t + a, d * .7, .035, 700, { q: 1.500 }); } },
    cavebat: (t, k) => { for (const [a, f] of [[0, 3100], [.06, 3700], [.13, 2900], [.2, 3500]]) tone(vox, t + a, f * k * .8, .06, .13, { type: 'triangle', to: f * k, wet: .5 }); hiss(vox, t, .24, .06, 4200, { q: 3 }); },
    kangaroo: (t, k) => { tone(vox, t, 150 * k, .26, .16, { type: 'triangle', to: 420 * k, glide: .16, vib: [22, 30], wet: .25 }); tone(vox, t + .24, 210 * k, .2, .1, { type: 'triangle', to: 520 * k, glide: .12, vib: [24, 30], wet: .25 }); for (const [a, f] of [[0, 380], [.24, 520]]) tone(vox, t + a, f * k, .2, .09, { type: 'triangle', to: f * 2.1 * k, glide: .14, vib: [22, 40], wet: .25 }); },
    weaver: (t, k) => { for (let i = 0; i < 5; i++) { hiss(vox, t + i * .055, .026, .5, 2500 * k + i * 260, { q: 5 }); tone(vox, t + i * .055, (980 + i * 90) * k, .045, .13, { type: 'triangle', to: 720 * k }); } },
  };
  function voice(c, late = 0) { if (!on.sfx || !on.audible || !ac || on.paused) return; const h = (c.look && c.look.h) || c.sp, z = ((c.look && c.look.z) || 1), k = (1 + ((c.id * 37) % 17 - 8) / 100) / z ** 1.5 * (c.evo && c.evo !== 'skill' ? .84 : 1); VOICE[h](ac.currentTime + .01 + late, k); }

  function set(o) { Object.assign(on, o); if (o.paused === true && ac) ac.suspend(); if (o.paused === false && ac) ac.resume(); if (!on.audible && ac) { fx.gain.value = vox.gain.value = 0; mus.gain.cancelScheduledValues(0); mus.gain.value = 0; now = null; } else if (ac) { fx.gain.value = 1.1; vox.gain.value = 2.2; } }
  return { unlock, sfx, voice, music, tick, set, state: () => ({ ctx: ac && ac.state, piece: now ? now.key.name + now.key.fight : null, fx: ac && fx.gain.value, mus: ac && mus.gain.value }), names: () => [Object.keys(PIECE), Object.keys(FX), Object.keys(VOICE)],
    // for tests only: play into an offline recording
    record(ctx, f) { const keep = [ac, out, fx, mus, vox, room, noise, now, want, lastFx]; now = want = null; lastFx = {}; wire(ctx); f({ bar, compose, PIECE, FX, VOICE, PLAY, mus, fx }); [ac, out, fx, mus, vox, room, noise, now, want, lastFx] = keep; },
  };
})();
