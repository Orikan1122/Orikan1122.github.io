'use strict';
/* ---------- Spielstand ---------- */
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NAMES = 'Rosalie,Stella,Flöckchen,Mirabella,Luna,Fridolin,Perla,Zimtstern,Blümchen,Aurora,Kleeblatt,Melodie,Funkel,Himbeere,Pusteblume,Marzipan,Wölkchen,Saphira,Glitzer,Honigmond,Vanilla,Komet,Polly,Kristallo,Nordlicht,Samtpfote,Tautropfen,Sonnenschein,Lavendel,Schnuppe,Zuckerperle,Karamell,Mondschein,Libella,Pfirsich,Silberhuf,Tinka,Morgenrot,Kirschblüte,Wirbelwind,Amalia,Bonbon,Sternenstaub'.split(',');
const RAR = ['', 'Glitzer-Einhorn', 'Legendäres Einhorn'], SAVE = 'emilys-einhorn-farm-1';
let uid = 1;
function mkUni(m, rar = 0, name) { const used = new Set(S ? S.uni.map(u => u.name) : []), free = NAMES.filter(n => !used.has(n)); return { id: uid++, m, rar, name: name || pick(free.length ? free : NAMES), sty: Math.random() * 3 | 0, seed: Math.round(rnd(100)), lv: 1, xp: 0, hun: 70, cln: 70, joy: 70, acc: '', fav: pick(Object.keys(FOOD)) }; }
let S = null, fresh = true, bootTs = 0;
function newState() {
  S = null; uid = 1; const a = mkUni('r', 0, 'Rosalie'), b = mkUni('s', 0, 'Stella'); a.sty = 0; b.sty = 2; a.hun = 34; a.fav = 'apfel'; b.cln = 30; b.hun = 62; b.joy = 40; b.fav = 'keks';
  return { v: 1, ts: 0, coins: 40, uni: [a, b], park: Array(12).fill(null), combos: {}, alb: { r0: 1, s0: 1 }, shows: 0, quest: 0, cnt: { feed: 0, wash: 0, play: 0, caught: 0, wish: 0, triple: 0, built: 0, race: 0, rwin: 0, mal: 0, zwei: 0 }, bilder: [], rn: { n: 0, pk: [0, 0, 0], f: 0 }, qe: 0, look: { hair: 0, skin: 0, coat: 0, hat: 0 }, snd: 1, mus: 1, voice: 0, seen: {} };
}
function loadLocal() { try { const j = JSON.parse(localStorage.getItem(SAVE)); if (j && j.v === 1) return j; } catch (e) { } return null; }
function adopt(j) { S = j; S.rn = S.rn || { n: 0, pk: [0, 0, 0], f: 0 }; S.qe = S.qe || 0; S.cnt.race = S.cnt.race || 0; S.cnt.rwin = S.cnt.rwin || 0; S.cnt.mal = S.cnt.mal || 0; S.cnt.zwei = S.cnt.zwei || 0; S.bilder = S.bilder || []; uid = Math.max(0, ...S.uni.map(u => u.id)) + 1; const mins = S.ts ? clamp((Date.now() - S.ts) / 6e4, 0, 600) : 0; S.uni.forEach(u => { decay(u, mins, 25); }); S.park.forEach(p => { if (p) p.t += mins * 60; }); fresh = false; }
function decay(u, min, lo = 0) { if (isFee(u)) { u.hun = u.cln = u.joy = 100; return; } u.hun = Math.max(Math.min(u.hun, lo), u.hun - 2.4 * min); u.cln = Math.max(Math.min(u.cln, lo), u.cln - 1.3 * min); u.joy = Math.max(Math.min(u.joy, lo), u.joy - 1.8 * min); }
const PROBE = (location.search + location.hash).match(/probe=(fee|zwei)/)?.[1];
let dbDoc = null, dbBild = null, bilderNeu = false, dbBusy = false, dbDirty = false, dbLast = 0, started = false;
function save() { if (!S || !started || PROBE) return; S.ts = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { } dbDirty = true; pushDb(); }
async function pushDb(force) { if (!dbDoc || dbBusy || !dbDirty || (!force && Date.now() - dbLast < 12000)) return; dbBusy = true; dbDirty = false; dbLast = Date.now(); try { await dbDoc.set({ ts: S.ts, json: JSON.stringify({ ...S, bilder: undefined }) }); } catch (e) { } if (bilderNeu && dbBild) { bilderNeu = false; try { await dbBild.set({ ts: S.ts, json: JSON.stringify(S.bilder) }); } catch (e) { } } dbBusy = false; }
async function cloud0() {
  if (PROBE) return; try {
    const C = window.claude; if (!C?.use) return; const [db, user] = await Promise.all([C.use('db'), C.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const d = db.doc('data/users/' + id + '/farm'), s = await d.get();
    if (s.metadata?.fromCache && !s.exists) return;
    if (s.exists) { const r = s.data(); let j = null; try { j = JSON.parse(r.json); } catch (e) { } if (j && j.v === 1 && (fresh || r.ts > bootTs)) { const v = S.voice, bi = S.bilder; let cb = null; try { const q = await db.doc('data/users/' + id + '/bilder').get(); if (q.exists) cb = JSON.parse(q.data().json); } catch (e) { } adopt(j); S.bilder = Array.isArray(cb) && cb.length ? cb : bi || []; S.voice = started ? v : S.voice; rtm.clear(); if (started) { closeSheet(); go('farm'); } hud(); } }
    dbBild = db.doc('data/users/' + id + '/bilder'); if (S.bilder.length) bilderNeu = true; dbDoc = d;
  } catch (e) { }
}

/* ---------- Ton ---------- */
let AC = null, mg = null, sg = null;
function audio() { if (AC) { AC.state === 'suspended' && AC.resume().catch(() => { }); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); mg = AC.createGain(); sg = AC.createGain(); const l = AC.createDynamicsCompressor(); mg.connect(l); sg.connect(l); l.connect(AC.destination); vol(); setInterval(music, 240); } catch (e) { } }
function vol() { if (!AC) return; mg.gain.value = S.mus ? (scene === 'story' ? .045 : .16) : 0; sg.gain.value = S.snd ? .5 : 0; }
function tone(f, d = .25, o = {}) { if (!AC || !S.snd && !o.mus) return; const t = AC.currentTime + (o.at || 0), a = AC.createOscillator(), v = AC.createGain(); a.type = o.w || 'sine'; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(o.v || .3, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + d); a.connect(v); v.connect(o.mus ? mg : sg); a.start(t); a.stop(t + d + .05); }
function noise(d = .2, o = {}) { if (!AC || !S.snd) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = b; f.type = o.f || 'bandpass'; f.frequency.value = o.hz || 1200; v.gain.value = o.v || .25; s.connect(f); f.connect(v); v.connect(sg); s.start(AC.currentTime + (o.at || 0)); }
const sfx = {
  tap() { tone(660, .09, { v: .16, w: 'triangle' }); }, coin() { tone(988, .1, { v: .2 }); tone(1319, .3, { v: .2, at: .08 }); }, no() { tone(300, .18, { v: .18, w: 'triangle', to: 220 }); },
  bite() { noise(.09, { hz: 1800, v: .5 }); noise(.09, { hz: 1500, v: .45, at: .16 }); noise(.08, { hz: 1700, v: .4, at: .32 }); }, scrub() { noise(.07, { hz: 2600 + rnd(900), v: .12 }); }, boing() { tone(260, .28, { to: 620, v: .3, w: 'triangle' }); }, pop() { tone(700 + rnd(300), .08, { to: 1500, v: .2 }); },
  happy() { [659, 784, 1047].forEach((f, i) => tone(f, .28, { at: i * .09, v: .22, w: 'triangle' })); }, neigh() { tone(900, .5, { to: 520, v: .12, w: 'sawtooth' }); for (let i = 0; i < 5; i++) tone(860 - i * 60, .08, { at: i * .08, v: .1, w: 'triangle' }); },
  up() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .45, { at: i * .1, v: .25, w: 'triangle' })); }, magic(m) { const f = MAG[m].no; [1, 1.25, 1.5, 2].forEach((k, i) => tone(f * k, .55, { at: i * .06, v: .17 })); }, combo(a, b) { const A = MAG[a].no / 2, B = MAG[b].no / 2;[A, B, A * 1.5, B * 1.5, A * 2, B * 2, A * 3].forEach((f, i) => tone(f, 1, { at: i * .08, v: .17, w: i % 2 ? 'triangle' : 'sine' })); noise(1, { hz: 5200, v: .06 }); },
  crowd() { for (let i = 0; i < 22; i++) noise(.05, { hz: 1400 + rnd(1500), v: .16, at: rnd(1.4) }); [0, .05, .1].forEach((d, i) => tone(330 + i * 60, .7, { at: d, to: 520 + i * 60, v: .05, w: 'sawtooth' })); }, bau() { [0, .16, .32].forEach(d => { noise(.06, { hz: 700, v: .5, at: d }); tone(180, .08, { at: d, v: .3, w: 'triangle' }); }); }
};
const CH = [[262, 330, 392], [220, 262, 330], [175, 262, 349], [196, 294, 392]]; let ms = 0, mn = 0;
function music() { track(); if (trk.n) return; if (!AC || !S.mus || document.hidden || AC.state !== 'running') return; const step = scene === 'wald' ? 2 : 1; mn++; if (mn % step) return; const c = CH[(ms >> 3) % 4], i = ms % 8, hi = [0, 1, 2, 1, 2, 0, 1, 2][i]; if (i === 0) tone(c[0] / 2, 1.6, { mus: 1, v: .4, w: 'triangle' }); tone(c[hi] * (i > 3 ? 4 : 2), .7, { mus: 1, v: scene === 'show' ? .34 : .26 }); if (scene === 'show' && i % 2 === 0) tone(c[2], .25, { mus: 1, v: .22, w: 'triangle' }); ms++; }
let sayN = 0, voEnd = 0, voSrc = [], vg = null, sprichtGeraet = 0;
const sprech = () => AC && AC.currentTime < voEnd || now < sprichtGeraet;
function still() { sayN++; voSrc.forEach(q => { try { q.stop(); } catch (e) { } }); voSrc = []; voEnd = 0; sprichtGeraet = 0; try { window.speechSynthesis?.cancel(); } catch (e) { } }
/* sagt einen Satz (oder mehrere) mit Emilys Aufnahmen; nach: wartet, bis der laufende Satz fertig ist */
async function say(t, nach) {
  if (!S || !S.voice || !started || !t) return; const L = [].concat(t); const V = L.map(x => VO[x]); if (!nach) still(); const n = ++sayN;
  if (AC && V.every(Boolean)) {
    await Promise.all([...new Set(V.map(v => v[0]))].map(loadBuf)); if (n !== sayN || !S.voice) return; if (V.some(v => !bufs.get(v[0])?.b)) return;
    if (!vg) { vg = AC.createGain(); vg.gain.value = 1; vg.connect(AC.destination); } let at = Math.max(AC.currentTime + .03, nach ? voEnd + .12 : 0); voSrc = voSrc.filter(q => q.bis > AC.currentTime);
    for (const v of V) { const q = AC.createBufferSource(); q.buffer = bufs.get(v[0]).b; q.connect(vg); q.start(at, v[1], v[2]); q.bis = at + v[2]; voSrc.push(q); at += v[2] + .08; } voEnd = at - .08; return;
  }
  try { const y = window.speechSynthesis; if (!y) return; const u = new SpeechSynthesisUtterance(L.join(' ')); u.lang = 'de-DE'; const v = y.getVoices().filter(v => /^de/i.test(v.lang)); if (v.length) u.voice = v.find(q => /natural|premium|enhanced|google|anna|petra/i.test(q.name)) || v[0]; u.rate = .95; u.pitch = 1.1; sprichtGeraet = now + L.join(' ').length * .075; y.speak(u); } catch (e) { }
}

/* ---------- Bilder für Knöpfe ---------- */
const urls = {};
function mk(key, w, h, d) { if (!urls[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; d(c.getContext('2d')); urls[key] = c.toDataURL(); } return urls[key]; }
const icon = n => mk('i' + n, 110, 110, g => { g.translate(55, 55); g.scale(1.5, 1.5); ICON[n](g); });
const magI = m => mk('m' + m, 100, 100, g => magIcon(g, m, 50, 50, 44));
const foodI = f => mk('f' + f, 110, 110, g => { g.translate(55, 55); g.scale(1.5, 1.5); FOOD[f].d(g); });
const coI = k => mk('c' + k, 220, 220, g => { g.translate(110, 112); g.scale(.6, .6); CO[k].d(g, 2.2); });
const attI = k => mk('a' + k, 220, 220, g => { g.translate(110, 208); g.scale(.82, .82); AM[k].d(g, 1.3, 1); });
const uniI = u => isFee(u) ? feeI(u) : uniI0(u), headI = u => isFee(u) ? feeK(u) : headI0(u);
const uniI0 = u => mk(['u', u.m, u.rar, u.sty, u.lv >= 8 ? 3 : u.lv >= 5 ? 2 : u.lv >= 3 ? 1 : 0, u.acc, u.mane || ''].join(), 220, 220, g => drawUni(g, u, 116, 204, .82, 1, { t: 1.2 - (u.seed || 0), noShadow: 1 }));
const headI0 = u => mk(['h', u.m, u.rar, u.sty, u.lv >= 8, u.acc, u.mane || ''].join(), 150, 150, g => drawUni(g, u, 32, 210, .9, 1, { t: 1.2 - (u.seed || 0), noShadow: 1 }));
const emI = () => mk('e' + Object.values(S.look).join(), 130, 130, g => drawEmily(g, S.look, 65, 206, 1.12, { t: 1, noShadow: 1 }));
const img = (src, a = '') => `<img src="${src}" alt="${a}">`;
const preis = n => `<span class="p">${img(icon('taler'), 'Sterntaler')}${n}</span>`;

/* ---------- Aufgaben von Emily ---------- */
const nC = () => Object.keys(S.combos).length, nP = () => S.park.filter(Boolean).length, mL = () => Math.max(...S.uni.map(u => u.lv));
const Q = [
  ['Gib einem Einhorn etwas zu essen!', 'farm', 'apfel', () => S.cnt.feed, 1, 15], ['Ein Einhorn ist schmutzig. Wasche es!', 'farm', 'schwamm', () => S.cnt.wash, 1, 15], ['Spiel Ball mit einem Einhorn!', 'farm', 'ball', () => S.cnt.play, 3, 15],
  ['Zeig deine erste Zaubershow!', 'show', 'show', () => S.shows, 1, 20], ['Baue etwas Schönes im Wunderpark!', 'park', 'park', nP, 1, 20], ['Fang ein neues Einhorn im Zauberwald!', 'wald', 'lasso', () => S.cnt.caught, 1, 25],
  ['Mische in der Show einen neuen Zauber!', 'show', 'stab', nC, 2, 25], ['Fang noch zwei Einhörner!', 'wald', 'lasso', () => S.cnt.caught, 3, 40], ['Mische drei Zauber auf einmal!', 'show', 'stab', () => S.cnt.triple, 1, 40], ['Baue drei Sachen im Wunderpark!', 'park', 'park', nP, 3, 40],
  ['Füttere ein Einhorn, bis es Stufe drei schafft!', 'farm', 'apfel', mL, 3, 50], ['Erfülle drei Wünsche vom Publikum!', 'show', 'show', () => S.cnt.wish, 3, 60], ['Entdecke sechs Zauber-Mischungen!', 'show', 'stab', nC, 6, 70], ['Baue fünf Sachen im Wunderpark!', 'park', 'park', nP, 5, 80],
  ['Fang sechs Einhörner ein!', 'wald', 'lasso', () => S.cnt.caught, 6, 90], ['Bei Stufe fünf wachsen Flügel. Schaffst du das?', 'farm', 'beere', mL, 5, 120], ['Entdecke zwölf Zauber-Mischungen!', 'show', 'stab', nC, 12, 150], ['Zeig acht Zaubershows!', 'show', 'show', () => S.shows, 8, 150],
  ['Finde ein Glitzer-Einhorn!', 'wald', 'lasso', () => S.uni.filter(u => u.rar).length, 1, 180], ['Entdecke achtzehn Zauber-Mischungen!', 'show', 'stab', nC, 18, 250], ['Baue neun Sachen im Wunderpark!', 'park', 'park', nP, 9, 300], ['Bringe ein Einhorn auf Stufe acht!', 'farm', 'watte', mL, 8, 350],
  ['Entdecke alle Zauber-Mischungen!', 'show', 'buch', nC, 28, 600], ['Baue das Einhorn-Schloss!', 'park', 'park', () => S.park.some(p => p && p.k === 'schloss') ? 1 : 0, 1, 600], ['Finde ein legendäres Einhorn!', 'wald', 'lasso', () => S.uni.filter(u => u.rar === 2).length, 1, 800]
];
/* Renn-Aufgaben schieben sich ab einer bestimmten Stelle dazwischen; so stimmt die Zählung alter Spielstände weiter */
const QE = [[6, ['Mach bei einem Einhorn-Rennen mit!', 'rennen', 'rennen', () => S.cnt.race, 1, 25]], [9, ['Gewinne ein Einhorn-Rennen!', 'rennen', 'pokal', () => S.cnt.rwin, 1, 50]], [13, ['Hol einen Pokal im Schneeland!', 'rennen', 'pokal', () => S.rn.pk[1] ? 1 : 0, 1, 80]], [17, ['Hol einen Pokal auf der Regenbogenbahn!', 'rennen', 'pokal', () => S.rn.pk[2] ? 1 : 0, 1, 150]], [21, ['Gewinne zehn Einhorn-Rennen!', 'rennen', 'pokal', () => S.cnt.rwin, 10, 300]], [22, ['Bringe ein Einhorn auf Stufe zehn. Dann passiert ein Wunder!', 'farm', 'watte', mL, 10, 400]], [22, ['Male in der Show ein Bild für die Fee!', 'show', 'pinsel', () => S.cnt.mal, 1, 200]]];
/* Zusammenziehen kommt als Aufgabe, sobald es zum ersten Mal zwei gleiche gibt; S.zq: erledigt */
const QZ = ['Zieh zwei gleiche Einhörner zusammen!', 'farm', 'zwei', () => S.cnt.zwei, 1, 60], qZ = () => !S.zq && S.quest >= 6 && (S.cnt.zwei || zwAlle().length);
const qEx = () => { if (qZ()) return QZ; const x = QE[S.qe]; return x && S.quest >= x[0] ? x[1] : null; }, quest = () => qEx() || Q[S.quest], qWeiter = () => { if (qZ()) S.zq = 1; else qEx() ? S.qe++ : S.quest++; };
const questImg = q => FOOD[q[2]] ? foodI(q[2]) : icon(q[2]);
let qWas = false;
function questHtml() {
  const g = gHtml(); if (g) return g; const q = quest(); if (!q) return sagHtml({ tx: rang() + '!', act: 'rang' });
  const n = Math.min(q[3](), q[4]), d = n >= q[4]; return sagHtml({ tx: d ? 'Geschafft! Hol dir deine Sterntaler.' : q[0], pips: q[4] > 1 && !d ? [n, q[4]] : null, lohn: q[5], done: d, id: 'qb', act: 'quest' });
}
function rang() { const s = nC() + S.shows + nP() * 2 + S.cnt.rwin; return ['Emily, Chefin und Wunderkünstlerin', 'Emily, funkelnde Wunderkünstlerin', 'Emily, berühmte Wunderkünstlerin', 'Emily, Königin der Wunder'][s < 15 ? 0 : s < 40 ? 1 : s < 75 ? 2 : 3]; }
function checkQ() { const q = quest(), d = !!q && q[3]() >= q[4]; if (d && Gd.on && Gd.tut) { qWeiter(); coins(q[5]); return; } if (d && !qWas) { sfx.happy(); if (scene !== 'show' && scene !== 'wald' && scene !== 'rennen' && scene !== 'zwei') say('Geschafft! Hol dir deine Sterntaler.', 1); } qWas = d; }
function claimQ() { const q = quest(); if (!q) return; if (q[3]() < q[4]) { sfx.tap(); mini(); hud(); return; } qWeiter(); qWas = false; coins(q[5]); confetti(cam.x + VW / 2, TOP + 40, 40, 160); sfx.up(); save(); hud(); const n = quest(); if (n) setTimeout(() => { if (!Gd.on && VO[n[0]]) say(n[0]); }, 500); }
let shownC = -1;
function coins(n) { S.coins += n; if (n > 0) sfx.coin(); hudC(); }
function hudC() { if (shownC !== S.coins) { shownC = S.coins; $('cv').textContent = S.coins; const c = $('coin'); c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); } }
function pay(n) { if (S.coins < n) { sfx.no(); say('Dafür brauchst du mehr Sterntaler.'); toast('Mehr Sterntaler gibt es in der Zaubershow!'); return false; } S.coins -= n; hudC(); return true; }

/* ---------- Freundschaft ---------- */
const need = l => 22 + (l - 1) * 20;
function xp(u, n) { if (u.lv >= 10) return; u.xp += n; if (u.xp >= need(u.lv)) { u.xp -= need(u.lv); u.lv++; resetPal(u); lvUp.push(u); } }
const lvUp = [];
const LVT = { 2: 'Der Zauber wird stärker!', 3: 'Das Horn funkelt jetzt!', 4: 'Der Zauber wird noch stärker!', 5: 'Es sind Flügel gewachsen!', 6: 'Der Zauber ist riesig!', 7: 'Der Zauber wird noch grösser!', 8: 'Die Hufe sind jetzt aus Gold!', 9: 'Bald passiert ein Wunder!' };
function showLv() { if (!lvUp.length || !$('veil').hidden) return; const u = lvUp.shift(); if (u.lv >= 10) return; sfx.up(); say(u.lv === 9 ? 'Bald passiert ein Wunder!' : u.lv === 5 ? 'Es sind Flügel gewachsen!' : 'Juhu, eine neue Stufe!'); sheet(`${esc(u.name)} ist Stufe ${u.lv}!`, `<div class="mitte"><img class="por" src="${uniI(u)}" alt=""><p>${LVT[u.lv] || ''}</p><button class="btn" data-a="zu">Juhu!</button></div>`, 's'); confetti(cam.x + VW / 2, VH * .4, 50, 200); save(); }

/* ---------- Fenster ---------- */
let onClose = null;
function sheet(t, body, cls = '', cb = null, x = true) { const e = $('sheet'); e.className = cls; e.innerHTML = `<div class="awn"></div>${x && cls !== 's' ? '<button class="x" data-a="zu" aria-label="Schliessen">×</button>' : ''}<h2 id="sh2">${t}</h2><div class="in">${body}</div>`; $('veil').hidden = false; onClose = cb; e.querySelector('.btn')?.focus({ preventScroll: true }); }
function closeSheet() { if ($('veil').hidden) return; $('veil').hidden = true; const c = onClose; onClose = null; c && c(); }
function closeSheet0() { onClose = null; closeSheet(); }
let banT = 0;
function banPos(q) { const o = q || scene === 'show', f = scene === 'fee', b = $('banner'); b.className = o ? 'oben' : ''; b.style.top = o ? $('hud').getBoundingClientRect().height + 8 + 'px' : f ? '4%' : ''; }
function banner(t, sup) { banPos(); $('banner').innerHTML = (sup ? `<span>${esc(sup)}</span>` : '') + `<p>${esc(t)}</p>`; banT = 2.6; }
function toast(t) { banPos(); $('banner').innerHTML = `<span>${esc(t)}</span>`; banT = 2.4; }
