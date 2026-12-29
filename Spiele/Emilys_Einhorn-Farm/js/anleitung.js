'use strict';
/* ---------- Emily erklärt: Sprechblase, zeigende Hand, Tutorial ---------- */
const PH = ['feed', 'wash', 'play', 'show', 'build', 'catch'], PHI = { feed: 'apfel', wash: 'schwamm', play: 'ball', show: 'show', build: 'park', catch: 'lasso', race: 'rennen', mal: 'pinsel', zwei: 'zwei' };
const PC = { feed: () => S.cnt.feed, wash: () => S.cnt.wash, play: () => S.cnt.play, show: () => S.shows, build: () => S.cnt.built, catch: () => S.cnt.caught, race: () => S.cnt.race, mal: () => S.cnt.mal, zwei: () => S.cnt.zwei };
const LOB = ['Super gemacht!', 'Toll, das hast du geschafft!', 'Prima!'];
const Gd = { on: false, tut: false, t: '', i: 0, base: 0, u: null, st: null, key: '', time: 0, lob: 0, ptx: '', idle: 9, cyc: 0, end: 0 };
const qType = q => ({ apfel: 'feed', beere: 'feed', watte: 'feed', schwamm: 'wash', ball: 'play', show: 'show', stab: 'show', buch: 'show', park: 'build', lasso: 'catch', rennen: 'race', pokal: 'race', pinsel: 'mal', zwei: 'zwei' })[q[2]];

/* Bilder */
const emB = m => mk('B' + m + Object.values(S.look).join(), 220, 250, g => { const u = new Path2D('M0,0L220,0L220,196Q206,246 108,246Q10,246 0,196Z'); g.save(); g.clip(u); drawEmily(g, S.look, 106, 350, 1.72, { t: 1, noShadow: 1, ohneStab: 1, mouth: m ? .75 : 0, eye: 'open' }); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = INK; g.lineWidth = 13; g.stroke(new Path2D('M220,196Q206,246 108,246Q10,246 0,196')); g.restore(); });
const handI = () => mk('hand', 200, 220, g => {
  g.translate(18, 14); g.scale(1.72, 1.72); g.rotate(-.32); g.translate(-12, 6);
  const F = [['roundRect', 14, 0, 21, 62, 10.5], ['roundRect', 14, 42, 62, 50, 20], ['roundRect', 33, 36, 18, 34, 9], ['roundRect', 48, 40, 17, 32, 8.5], ['roundRect', 62, 46, 15, 28, 7.5]], th = P2('M20,62C6,48 -6,46 -7,54C-8,62 6,70 14,86C22,96 34,90 34,80Z'), cu = ['roundRect', 22, 88, 48, 17, 6];
  const p = a => { const q = new Path2D(); q.roundRect(a[1], a[2], a[3], a[4], a[5]); return q; }; g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; F.forEach(a => g.stroke(p(a))); g.stroke(th); g.stroke(p(cu)); g.fillStyle = '#fff'; F.forEach(a => g.fill(p(a))); g.fill(th); g.fillStyle = '#e8356d'; g.fill(p(cu));
  for (const x of [34, 49, 63]) line(g, INK, 3.4, x, x === 34 ? 40 : 48, x, 64); quad(g, 'rgba(75,42,79,.25)', 4, 26, 80, 46, 88, 66, 76);
});

/* Sprechblase; o: tx, pips, lohn, done, act, tut */
function sagHtml(o) {
  const lk = o.tut ? `<span class="lk" aria-label="Lektion ${Gd.i + 1} von 6">${PH.map((p, i) => `<i class="${i < Gd.i ? 'ok' : i === Gd.i ? 'jetzt' : ''}">${img(PHI[p] === 'apfel' ? foodI('apfel') : icon(PHI[p]))}</i>`).join('')}</span>` : '';
  const pp = o.pips ? `<span class="pips" aria-label="${o.pips[0]} von ${o.pips[1]}">${o.pips[1] <= 9 ? Array.from({ length: o.pips[1] }, (_, i) => `<i class="${i < o.pips[0] ? 'on' : ''}"></i>`).join('') : `<b class="bar"><i style="width:${o.pips[0] / o.pips[1] * 100}%"></i></b>`}</span>` : '';
  return `<div class="sag ${o.done ? 'fertig' : ''} ${o.tut ? 'tut' : ''}"><img class="em" id="emS" src="${emB(0)}" alt="Emily"><button class="bl" ${o.id ? `id="${o.id}"` : ''} data-a="${o.act || 'gsay'}"><span>${esc(o.tx)}</span>${pp}${lk}</button>${o.lohn ? `<span class="lohn">${img(icon('taler'), 'Sterntaler')}${o.lohn}</span>` : ''}${o.tut ? '<button class="ov" data-a="gstop" aria-label="Tutorial beenden">×</button>' : ''}</div>`;
}
const gHtml = () => Gd.on && Gd.st && Gd.st.tx ? sagHtml({ tx: Gd.st.tx, tut: Gd.tut && !Gd.end, act: 'gsay' }) : '';

/* Ablauf */
function tutStart() { closeSheet0(); Object.assign(Gd, { on: true, tut: true, i: 0, end: 0, lob: 3.4, ptx: 'Hallo! Ich bin Emily. Ich zeige dir, wie alles geht!', key: '', st: null }); S.tut = 0; if (scene !== 'farm') go('farm'); phase('feed'); say(Gd.ptx); hud(); }
function phase(t) { Gd.t = t; Gd.base = PC[t](); Gd.u = null; Gd.key = ''; if (t === 'build') { const has = new Set(S.park.filter(Boolean).map(p => p.k)), a = ATT.find(a => !has.has(a.k)); if (!a || S.park.every(Boolean)) return false; if (S.coins < a.c) coins(a.c - S.coins); } if (t === 'catch' && S.uni.length >= 30) return false; return true; }
function mini() { const q = quest(); if (!q) return; const t = qType(q); Object.assign(Gd, { on: true, tut: false, end: 0, lob: 0, st: null }); if (!phase(t)) Gd.on = false; }
function gStop() { Gd.on = false; Gd.st = null; Gd.key = ''; S.tut = 9; save(); hud(); }
function prep(u) { if (Gd.t === 'feed') u.hun = Math.min(u.hun, 72); if (Gd.t === 'wash') { if (scene === 'care') { if (!C.sp.some(a => a > 0)) { [0, 1, 2, 4].forEach(i => C.sp[i] = 1); u.cln = 50; } } else u.cln = Math.min(u.cln, 40); } }
const scr = (x, y) => [(x - (SC[scene].pan ? cam.x : 0)) * s, y * s];
function gStep() {
  if (Gd.lob > 0) return { tx: Gd.ptx }; const t = Gd.t, B = (tx, sel, o) => ({ tx, sel, art: 'tipp', ...o }), sh = !$('veil').hidden;
  if (sh) { const f = q => $('sheet').querySelector(q); if ((t === 'show' || t === 'mal') && f('[data-a=vorhang]')) return B('Tippe auf: Vorhang auf!', '#sheet [data-a=vorhang]'); if (t === 'zwei' && f('[data-a=zwlos]')) return B('Tippe hier!', '#sheet [data-a=zwlos]'); if (t === 'race' && f('[data-a=rnlos]')) return B('Wähle ein Einhorn. Dann tippe auf: Los geht’s!', '#sheet [data-a=rnlos]'); if (t === 'build' && f('[data-build]')) { const has = new Set(S.park.filter(Boolean).map(p => p.k)), a = ATT.find(a => !has.has(a.k) && a.c <= S.coins); return a ? B('Such dir etwas Schönes aus!', `#sheet [data-build="${a.k}"]`) : null; } const b = ['heim', 'zu'].find(q => f(`.btn[data-a=${q}]`)); return b ? B('Tippe hier!', `#sheet .btn[data-a=${b}]`) : null; }
  if (t === 'feed' || t === 'wash' || t === 'play') {
    if (scene !== 'care') {
      if (scene !== 'farm') return $('bot').querySelector('[data-go=farm]') ? B('Tippe auf die Scheune!', '#bot [data-go=farm]') : null;
      if (!Gd.u || !S.uni.includes(Gd.u)) { const k = { feed: 'hun', wash: 'cln', play: 'joy' }[t]; const E0 = S.uni.filter(u => !isFee(u)); if (!E0.length) S.uni[0].gest = 'uni'; Gd.u = (E0.length ? E0 : S.uni).sort((a, b) => a[k] - b[k])[0]; prep(Gd.u); } const r = rt(Gd.u); r.st = 'idle'; r.t = 2; cam.x = lerp(cam.x, clamp(r.x - VW / 2, 0, WW - VW), .08); const k = fs(r.d);
      return SC.farm.next ? { tx: Gd.key } : { tx: { feed: 'Dieses Einhorn hat Hunger. Tippe es an!', wash: 'Dieses Einhorn ist schmutzig. Tippe es an!', play: 'Dieses Einhorn will spielen. Tippe es an!' }[t], art: 'tipp', at: scr(r.x, fy(r.d) - 100 * k), r: 118 * k * s };
    }
    if (Gd.u !== C.u) { Gd.u = C.u; prep(C.u); } const tab = { feed: 'futter', wash: 'pflege', play: 'spiel' }[t]; if (C.tab !== tab) return B({ feed: 'Tippe auf den Apfel!', wash: 'Tippe auf den Schwamm!', play: 'Jetzt wird gespielt. Tippe auf den Ball!' }[t], `#bot [data-tab=${tab}]`);
    if (t === 'feed') { const m = SC.care.mouth(); return { tx: 'Zieh den Apfel zum Maul!', art: C.eat || C.food?.fly ? '' : 'zieh', sel: '#bot [data-f=apfel]', to: scr(m.x, m.y), bild: foodI('apfel') }; }
    if (t === 'wash') { const i = C.sp.findIndex(a => a > 0); return { tx: 'Rubbel die braunen Flecken weg!', art: i < 0 ? '' : 'reib', at: i < 0 ? null : scr(C.x + DIRT[i][0] * C.sc, C.y + DIRT[i][1] * C.sc), bild: icon('schwamm') }; }
    if (C.tool === 'blasen') return B('Tippe den grossen Ball an. Immer wieder!', '#bot [data-t=ball]'); const b = C.ball; return { tx: 'Tippe den grossen Ball an. Immer wieder!', art: b && b.st === 'rest' ? 'tipp' : '', at: b ? scr(b.x, b.y) : null, r: 44 * s, hell: 1 };
  }
  if (scene === 'care' || scene === 'story') return B('Geh zurück zur Farm!', '#bot [data-go=farm]');
  if (scene === 'zwei') return t === 'zwei' && ZW.tip ? { ...ZW.tip } : null;
  if (t === 'zwei' && scene === 'farm') return zwAlle().length ? B('Tippe auf die zwei Einhörner!', '#bot [data-a=zwei]') : null;
  if (scene === 'rennen') return t === 'race' ? (RN.tip ? { ...RN.tip } : null) : $('bot').querySelector('[data-go=farm]') ? B('Geh zurück zur Farm!', '#bot [data-go=farm]') : null;
  if (t === 'zwei') return $('bot').querySelector('[data-go=farm]') ? B('Geh zurück zur Farm!', '#bot [data-go=farm]') : null;
  if (t === 'race') return $('bot').querySelector('[data-go=rennen]') ? B('Heute ist ein Einhorn-Rennen. Tippe auf die Zielfahne!', '#bot [data-go=rennen]') : B('Geh zurück zur Farm!', '#bot [data-go=farm]');
  if (t === 'mal' && !feen().length) return null;
  if (t === 'mal' && scene === 'show' && Z.on) return Z.fin || Z.bild ? null : B('Tippe auf den Pinsel! Dann kannst du malen.', '#bot [data-a=malen]');
  if (t === 'show' || t === 'mal') {
    if (scene !== 'show') return B('Jetzt kommt die Zaubershow. Tippe auf das Zelt!', '#bot [data-go=show]'); if (!Z.on || Z.fin) return Z.fin ? { tx: 'Mein grosses Wunder! Alle Zauber auf einmal!', still: 1 } : null;
    if (Z.wow >= Z.need) return B('Jetzt tippe auf mich! Ich mache das grosse Wunder.', '#bot [data-a=finale]'); const fr = m => Z.team.findIndex(u => u.cd <= 0 && u.m !== m); if (Z.co) return { tx: CO[Z.co.key].n + '!', still: 1 };
    if (Z.orb) { const i = fr(Z.orb.m); return B('Schnell, jetzt das andere! Dann mischen sich die Zauber.', i < 0 ? '' : `#bot [data-cast="${i}"]`, { hell: 1, still: Z.n > 3 }); } const i = fr(''); return B(Object.keys(Z.seen).length ? 'Zaubere weiter, bis der Balken voll ist!' : 'Tippe ein Einhorn an. Dann zaubert es!', i < 0 ? '' : `#bot [data-cast="${i}"]`, { hell: 1 });
  }
  if (scene === 'show' && !Z.on) return B('Geh zurück zur Farm!', '#bot [data-go=farm]'); if (scene === 'show') return null;
  if (t === 'build') { if (scene !== 'park') return B('Mit Sterntalern bauen wir den Wunderpark. Tippe auf das Riesenrad!', '#bot [data-go=park]'); const c = cam.x + VW / 2, i = [...Array(12).keys()].filter(i => !S.park[i]).sort((a, b) => Math.abs(slot(a).x - c) - (a > 5 ? 60 : 0) - Math.abs(slot(b).x - c) + (b > 5 ? 60 : 0))[0], q = slot(i); if (Math.abs(q.x - c) > VW * .36) cam.x = lerp(cam.x, clamp(q.x - VW / 2, 0, WW - VW), .08); return { tx: 'Tippe auf ein Plus!', art: 'tipp', at: scr(q.x, q.y - 42 * q.k), r: 40 * q.k * s }; }
  if (scene !== 'wald') return B('Im Wald leben wilde Einhörner. Tippe auf die Tannen!', '#bot [data-go=wald]'); const w = F.w; if (!w || w.st === 'da') return { tx: 'Hurra! Das Einhorn mag dich!', still: 1 }; const k = SC.wald.sc(w.y); return { tx: w.tr ? 'Super! Noch ein Kreis!' : 'Male mit dem Finger Kreise um das Einhorn!', art: 'kreis', at: scr(w.x, w.y - 105 * k), r: [138 * k * s, 122 * k * s] };
}
function gTick(dt) {
  const H = $('hand'), R = $('ring'), D = $('dim'), Gh = $('ghost'), hide = () => { H.hidden = R.hidden = D.hidden = Gh.hidden = true; }; if (!started || scene === 'title' || scene === 'story' || scene === 'fee' || MA.offen) return hide();
  const e = $('emS'); if (e) { const o = sprech(), w = o && (now * 7 | 0) % 2 ? 1 : 0; if (e.dataset.m !== String(w)) { e.dataset.m = w; e.src = emB(w); } }
  let q = null; if (Gd.on) {
    if (Gd.lob > 0) { Gd.lob -= dt; if (Gd.lob <= 0) { if (sprech()) Gd.lob = .2; else if (Gd.end) { gStop(); return hide(); } } }
    else if (PC[Gd.t]() - Gd.base >= (Gd.t === 'play' ? 3 : 1) && $('veil').hidden && !(Gd.t === 'feed' && C.eat) && !(scene === 'show' && Z.on)) {
      if (!Gd.tut) { Gd.on = false; Gd.st = null; Gd.key = ''; hud(); return hide(); }
      do { Gd.i++; } while (Gd.i < 6 && !phase(PH[Gd.i])); S.tut = Gd.i; Gd.lob = 1.6; if (Gd.i >= 6) { Gd.end = 1; Gd.lob = 5; Gd.ptx = 'Jetzt kannst du alles! Deine nächste Aufgabe zeige ich dir immer hier oben.'; coins(30); confetti(cam.x + VW / 2, TOP + 60, 70, 220); sfx.up(); } else { Gd.ptx = LOB[Gd.i % 3]; confetti(cam.x + VW / 2, TOP + 40, 24, 120); } say(Gd.ptx, 1); save();
    }
    q = Gd.st = gStep(); const k = q?.tx || ''; Gd.time += dt; if (k !== Gd.key) { Gd.key = k; Gd.time = 0; Gd.cyc = 0; hud(); if (k && Gd.lob <= 0 && !q.still) say(k, 1); } else if (k && Gd.time > 13 && !q.still && !sprech() && Gd.lob <= 0) { Gd.time = 0; say(k); }
  } else if (scene === 'rennen') q = RN.tip; else if (scene === 'zwei') q = ZW.tip; else { const b = $('qb'); if (b && b.closest('.fertig') && $('veil').hidden) q = { sel: '#qb', art: 'tipp', hell: 1 }; }
  Gd.idle = ptr.down || C.food?.held ? 0 : Gd.idle + dt; if (!q || !q.art || Gd.idle < .8 || Gd.lob > 0) return hide();
  let x, y, w, h, el = null, rad = '50%'; if (q.sel !== undefined) { el = q.sel && document.querySelector(q.sel); if (!el || el.disabled) return hide(); const z = (el.querySelector('.d') || el).getBoundingClientRect(); if (!z.width) return hide(); x = z.left + z.width / 2; y = z.top + z.height / 2; w = z.width; h = z.height; if (!el.querySelector('.d')) rad = Math.min(30, h / 2) + 'px'; const kasten = el.closest('.in')?.getBoundingClientRect(); if (kasten && !el.closest('.unten') && (z.bottom > kasten.bottom - 4 || z.top < kasten.top)) el.scrollIntoView({ block: 'center' }); } else { if (!q.at) return hide(); [x, y] = q.at; w = h = Array.isArray(q.r) ? 0 : (q.r || 40) * 2; }
  Gd.cyc += dt; const c = Gd.cyc, unten = q.art === 'tipp' && y > innerHeight - 105, rechts = x > innerWidth - 74, P0 = (px, py, pr, al = 1) => { H.hidden = false; H.style.transform = `translate(${px - 14}px,${py - 10}px) scale(${rechts ? -pr : pr},${unten ? -pr : pr})`; H.style.opacity = al; };
  const inS = q.sel?.startsWith('#sheet'), ring = q.art === 'tipp' || q.art === 'zieh'; R.hidden = !ring; if (ring) { const pu = 7 + 5 * sin(c * 5); Object.assign(R.style, { left: x - w / 2 - pu + 'px', top: y - h / 2 - pu + 'px', width: w + pu * 2 + 'px', height: h + pu * 2 + 'px', borderRadius: rad }); }
  D.hidden = !(q.art === 'tipp' && !q.hell && !inS); if (!D.hidden) { const key = [x, y, w, h].map(v => Math.round(v / 3)).join(); if (D.dataset.k !== key) { D.dataset.k = key; Object.assign(D.style, { left: x - w / 2 - 8 + 'px', top: y - h / 2 - 8 + 'px', width: w + 16 + 'px', height: h + 16 + 'px', borderRadius: rad }); } }
  Gh.hidden = true;
  if (q.art === 'tipp') { const k = (c % 1.25) / 1.25, d = k < .35 ? 1 - ease(k / .35) : k < .55 ? 0 : ease((k - .55) / .45); P0(x + (6 + d * 24) * (rechts ? -1 : 1), y + (unten ? -14 - d * 30 : 8 + d * 30), .92 + d * .12); }
  else if (q.art === 'zieh') { const k = (c % 2.6) / 2.6, m = k < .16 ? 0 : k < .66 ? (k - .16) / .5 : 1, u = m * m * (3 - 2 * m), hx = lerp(x, q.to[0], u), hy = lerp(y, q.to[1], u) - sin(u * Math.PI) * 26, al = k > .84 ? 1 - (k - .84) / .16 : Math.min(1, k * 12); P0(hx + 8, hy + 12, k < .1 || k > .74 ? 1.04 : .94, al); if (k > .08 && k < .78) { Gh.hidden = false; if (Gh.dataset.b !== q.bild) { Gh.src = q.bild; Gh.dataset.b = q.bild; } Gh.style.transform = `translate(${hx - 32}px,${hy - 34}px)`; } }
  else if (q.art === 'reib') { const hx = x + sin(c * 7) * 30, hy = y + sin(c * 3.5) * 8; P0(hx + 16, hy + 14, .96); Gh.hidden = false; if (Gh.dataset.b !== q.bild) { Gh.src = q.bild; Gh.dataset.b = q.bild; } Gh.style.transform = `translate(${hx - 32}px,${hy - 32}px)`; }
  else if (q.art === 'kreis') { const a = c * 2.9 - 1.2; P0(x + cos(a) * q.r[0], y + sin(a) * q.r[1], .96); Gd.spur = [x, y, q.r, a]; }
}
/* Regenbogenspur der zeigenden Hand im Wald */
function gSpur(g) { if (!Gd.on || Gd.st?.art !== 'kreis' || Gd.idle < .8 || !Gd.spur) return; const [x, y, r, a] = Gd.spur; g.lineCap = 'round'; for (let j = 0; j < 6; j++) { g.beginPath(); g.ellipse(x / s, y / s, (r[0] + 8 - j * 5) / s, (r[1] + 8 - j * 5) / s, 0, a - 2.6, a); g.strokeStyle = rgba(RB[j], .85); g.lineWidth = 5.5 / s; g.stroke(); } }
function tutFrage() { S.tut = 9; sheet('Soll ich dir alles zeigen?', `<div class="mitte"><img class="por" src="${emB(1)}" alt="Emily"><p>Emily macht dir mit der Hand vor, wie man füttert, wäscht, spielt, zaubert, baut und Einhörner fängt.</p><div class="row"><button class="btn" data-a="tut">Ja, zeig es mir!</button><button class="btn pale" data-a="zu">Nein, danke</button></div></div>`, 's'); }
/* neu: gleich loslegen; wer schon gespielt hat, wird einmal gefragt; ein abgebrochenes Tutorial geht weiter */
function tutAuto() { if (S.tut === 9) return; if (S.tut === undefined && (S.quest > 2 || S.shows > 0)) return void setTimeout(() => { if (scene === 'farm' && $('veil').hidden) tutFrage(); }, 700); const i = S.tut || 0; tutStart(); if (i > 0 && i < 6) { Gd.i = i; phase(PH[i]); S.tut = i; hud(); } }
