'use strict';
/* ---------- Eingabe ---------- */
const ptr = { down: false, x: 0, y: 0, px: 0, py: 0, m: 0, id: null };
const wp = e => [e.clientX / s + (SC[scene].pan ? cam.x : 0), e.clientY / s];
cv.addEventListener('pointerdown', e => { if (scene !== 'title' && SC[scene].griff) { audio(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } return SC[scene].griff('d', ...wp(e), e.pointerId); } if (ptr.id !== null || scene === 'title') return; audio(); const [x, y] = wp(e); Object.assign(ptr, { down: true, x, y, px: e.clientX, py: e.clientY, m: 0, id: e.pointerId, t: now }); try { cv.setPointerCapture(e.pointerId); } catch (_) { } SC[scene].down?.(x, y); });
addEventListener('pointermove', e => {
  const f = C.food; if (f && f.held && e.pointerId === f.id) { const [x, y] = wp(e); f.mv += Math.hypot(x - f.x, y - f.y); f.x = x; f.y = y; return; }
  if (SC[scene].griff && ptr.id !== e.pointerId) return SC[scene].griff('m', ...wp(e), e.pointerId); if (e.pointerId !== ptr.id) return; const evs = e.getCoalescedEvents?.() || []; for (const q of evs.length ? evs : [e]) { const dx = q.clientX - ptr.px, dy = q.clientY - ptr.py; ptr.px = q.clientX; ptr.py = q.clientY; ptr.m += Math.hypot(dx, dy); if (SC[scene].pan && ptr.m > 9) { cam.x = clamp(cam.x - dx / s, 0, WW - VW); cam.vx = -dx / s * 40; } const [x, y] = wp(q); ptr.x = x; ptr.y = y; SC[scene].move?.(x, y, dx / s, dy / s); }
});
function pup(e) {
  const f = C.food; if (f && f.held && e.pointerId === f.id) { f.held = false; const M = SC.care.mouth(); if (f.mv < 26 || Math.hypot(f.x - M.x, f.y - M.y) < 150 * Math.max(1, C.sc * .7)) f.fly = 1; else { C.food = null; sfx.pop(); } return; }
  if (SC[scene].griff && ptr.id !== e.pointerId) return SC[scene].griff('u', 0, 0, e.pointerId); if (e.pointerId !== ptr.id) return; ptr.id = null; ptr.down = false; if (e.type === 'pointerup' && ptr.m < 12) SC[scene].tap?.(ptr.x, ptr.y); SC[scene].up?.();
}
addEventListener('pointerup', pup); addEventListener('pointercancel', pup);
$('bot').addEventListener('pointerdown', e => { const b = e.target.closest('[data-f]'); if (!b || C.eat || (C.food && C.food.fly)) return; audio(); const [x, y] = wp(e); C.food = { k: b.dataset.f, x, y, held: true, mv: 0, id: e.pointerId }; try { b.releasePointerCapture(e.pointerId); } catch (_) { } });
$('bot').addEventListener('dragstart', e => e.preventDefault()); addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); if (SC[scene].pan && $('veil').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) cam.vx = (e.key === 'ArrowLeft' ? -1 : 1) * 700; });
$('veil').addEventListener('pointerdown', e => { if (e.target === $('veil') && !$('sheet').classList.contains('s')) closeSheet(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; audio(); const d = b.dataset;
  if (b.id === 'go1' || b.id === 'go0') return start(b.id === 'go1'); if (b.id === 'bBook') { sfx.tap(); return book(); } if (b.id === 'bSet') { sfx.tap(); return setSheet(); }
  if (d.f && e.detail === 0 && !C.food && !C.eat) { const M = SC.care.mouth(); C.food = { k: d.f, x: VW / 2, y: VH - BOT, fly: 1 }; return; }
  if (d.tale) { sfx.tap(); closeSheet0(); return go('story', d.tale); }
  if (d.go) { sfx.tap(); if (d.go === scene) return; go(d.go); return; } if (d.tab) { sfx.tap(); setTab(d.tab); hud(); layout(); makeBg(); SC.care.ready(); return; }
  if (d.t) { sfx.tap(); C.tool = d.t; if (C.tab === 'spiel') { C.bubs = []; C.ball = d.t === 'ball' ? { st: 'rest', x: C.x + Math.min(VW * .36, 330), y: C.y - 26, r: 0 } : null; C.dir = 1; if (d.t === 'blasen') say('Tippe auf die Seifenblasen!'); } return hud(); }
  if (d.acc !== undefined) { C.u.acc = d.acc; C.hop = 1; sfx.happy(); star4(C.x, C.y - 190 * C.sc); save(); return hud(); } if (d.mane) { C.u.mane = MANES[d.mane]; resetPal(C.u); C.hop = 1; sfx.magic('r'); sprinkle('r', C.x, C.y - 150 * C.sc, 20, .7); save(); return hud(); }
  if (d.build) return build(d.build); if (d.cast) return cast(+d.cast); if (d.book) { sfx.tap(); return book(d.book); } if (d.uni) { const u = S.uni.find(u => u.id === +d.uni); closeSheet(); if (isFee(u)) { if (scene !== 'farm') go('farm'); return feeSheet(u); } return go('care', u); }
  if (d.mf) { MA.col = +d.mf; if (MA.wz === 'radier' || MA.wz === 'gesicht') MA.wz = 'stift'; sfx.tap(); return malWerk(); } if (d.mg) { MA.gr = +d.mg; if (MA.wz === 'eimer') MA.wz = 'stift'; sfx.tap(); return malWerk(); } if (d.mw) { MA.wz = d.mw; sfx.tap(); return malWerk(); } if (d.art) return malArt(d.art); if (d.bild) { closeSheet(); return frei(S.bilder[+d.bild]); }
  if (d.renn || d.bahn !== undefined) return rnWaehl(b, d);
  if (d.zwei) return zwTipp(+d.zwei); if (d.zwn !== undefined) { ZW.a.name = d.zwn; sfx.tap(); save(); document.querySelector('.zwn').outerHTML = zwNamen(); return; }
  if (d.team) { const u = S.uni.find(u => u.id === +d.team), i = Z.team.indexOf(u); if (i >= 0) Z.team.splice(i, 1); else { if (Z.team.length >= maxTeam()) { const o = Z.team.shift(), ob = document.querySelector(`[data-team="${o.id}"]`); ob?.classList.remove('on'); ob?.setAttribute('aria-pressed', 'false'); } Z.team.push(u); if (!Gd.on) say(MAG[u.m].n + '!'); } sfx.tap(); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); document.querySelector('[data-a=vorhang]').disabled = !Z.team.length; return; }
  if (d.look) { S.look[d.look] = +d.i; sfx.tap(); save(); hud(); return lookSheet(); } if (d.tog) { S[d.tog] = S[d.tog] ? 0 : 1; vol(); if (d.tog === 'voice') S.voice ? say('Prima!') : still(); sfx.tap(); save(); return setSheet(); }
  switch (d.a) {
    case 'zu': sfx.tap(); closeSheet(); break; case 'tales': tales(); break; case 'sPlay': sfx.tap(); SC.story.toggle(); break; case 'sNext': SC.story.jump(1); break; case 'sPrev': SC.story.jump(-1); break; case 'sEnd': sfx.tap(); if (SY.k === 'intro') { S.seen.intro = 1; go('farm'); tutAuto(); } else go('farm'); break; case 'quest': claimQ(); break; case 'rang': sfx.tap(); break; case 'gsay': if (Gd.key) say(Gd.key); Gd.idle = 9; break; case 'gstop': sfx.tap(); still(); gStop(); toast('Tippe auf die Sprechblase, wenn du Hilfe brauchst!'); break; case 'tut': tutStart(); break; case 'wsay': say('Male mit dem Finger Kreise um das Einhorn!'); break; case 'psay': say('Tippe auf den neuen Platz!'); break; case 'finale': finale(); break; case 'vorhang': startShow(); break; case 'garderobe': lookSheet(); break;
    case 'zwei': { const u = scene === 'care' ? C.u : null; sfx.tap(); closeSheet0(); zwWahl(u); break; } case 'zwheim': { nameIt(); const u = F.cu; sfx.tap(); closeSheet0(); go('farm'); zwWahl(u); break; } case 'zwnoch': sfx.tap(); closeSheet0(); go('farm'); zwWahl(); break; case 'zwlos': sfx.tap(); zwOrd(); closeSheet0(); go('zwei'); break; case 'zwsay': say(ZW.tx); break;
    case 'rnlos': sfx.tap(); if (RN.u) rnStart(); break; case 'rnnoch': sfx.tap(); onClose = null; closeSheet(); go('farm'); go('rennen'); break; case 'rsay': if (RN.tip) say(RN.tip.tx); break; case 'sprung': if (!e.detail) sprung(); break; case 'turbo': if (!e.detail) turbo(); break;
    case 'malen': if (Z.on && !Z.fin && !Z.bild) { sfx.tap(); malAuf('show'); } break; case 'feemal': malAuf('farm'); break; case 'malzu': sfx.tap(); still(); malZu(); break; case 'malrueck': malRueck(); break; case 'malfertig': malFertig(); break; case 'feewandel': wandeln(scene === 'care' ? C.u : FE.wer); break; case 'feeweiter': sfx.tap(); still(); if (FE.t > .4 && !FE.zu) { FE.zu = 1; FE.t = Math.max(FE.t, 18.6); feeSchluss(); } break; case 'feeshow': onClose = null; closeSheet(); Z.team = [FE.u, ...Z.team.filter(u => u !== FE.u)].slice(0, maxTeam()); go('show'); break;
    case 'nochshow': onClose = null; closeSheet(); SC.show.enter(); hud(); layout(); makeBg(); SC.show.ready(); break; case 'heim': nameIt(); onClose = null; closeSheet(); go('farm'); break; case 'nochmal': nameIt(); closeSheet(); break;
    case 'wuerfel': { const f = NAMES.filter(n => !S.uni.some(u => u.name === n)); $('uname').value = pick(f.length ? f : NAMES); nameIt(); break; }
    case 'lecker': if (F.cd <= 0 && F.w && F.w.st !== 'da' && !F.treat) { F.cd = 7; const w = F.w, side = w.x > VW / 2 ? -1 : 1; F.treat = { x: clamp(w.x + side * 170, 100, VW - 100), y: clamp(w.y + 20, gW() + 130, VH - BOT - 40), t: 0 }; sfx.pop(); hud(); } else sfx.no(); break;
    case 'neuwild': if (F.w && F.w.st !== 'da') { sprinkle(F.w.u.m, F.w.x, F.w.y - 80, 20); F.treat = null; F.w = wildUni(); sfx.magic(F.w.u.m); if (!Gd.on) say(MAG[F.w.u.m].n + '!'); } break;
    case 'ausbau': { const p = S.park[K.sel]; if (p && p.lv < 3 && pay(upC(p))) { p.lv++; p.new = now; closeSheet(); sfx.bau(); setTimeout(sfx.up, 400); const q = slot(K.sel); confetti(q.x, q.y - 90, 50, 90); save(); hud(); } break; }
    case 'umzug': K.mv = K.sel; closeSheet(); hud(); say('Tippe auf den neuen Platz!'); break; case 'neu1': setSheet(true); break;
    case 'neu2': { const v = S.voice, l = S.look; S = newState(); S.voice = v; S.look = l; bilderNeu = true; FR.b = null; rtm.clear(); Z.team = []; C.u = null; SC.farm.cx = K.cx = undefined; qWas = false; closeSheet(); save(); if (scene === 'farm') { SC.farm.enter(); hud(); } else go('farm'); break; }
  }
});
function nameIt() { const i = $('uname'); if (i && F.cu) { F.cu.name = i.value.trim() || F.cu.name; save(); } }

/* ---------- Schleife ---------- */
let last = 0, tk = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; tickFrame(dt);
}
function tickFrame(dt) {
  now += dt; const Sc = SC[scene]; Sc.step(dt); stepP(dt); if (Sc.pan && !ptr.down) { cam.x = clamp(cam.x + cam.vx * dt, 0, WW - VW); cam.vx *= Math.exp(-dt * 4); }
  if (banT > 0 && (banT -= dt) <= 0) $('banner').innerHTML = '';
  const S2 = SC[scene], z = s * dpr, g = G, cx = S2.pan ? cam.x : 0; g.setTransform(1, 0, 0, 1, 0, 0); const q = z * bgQ; g.drawImage(bgC, cx * q, 0, VW * q, VH * q, 0, 0, cv.width, cv.height); g.setTransform(z, 0, 0, z, -cx * z, 0); S2.draw(g); for (const f of fxs) f.draw(g); for (const p of parts) drawP(g, p); gSpur(g); S2.over?.(g); gTick(dt); malTick();
  tk += dt; if (tk > 1 && started) { tk = 0; S.uni.forEach(u => decay(u, 1 / 60, 12)); if (scene === 'care') { C.u.cln = 100 - C.sp.reduce((a, b) => a + b, 0) * 12.5; } checkQ(); if ($('veil').hidden && !MA.offen) { showLv(); hud(); wunder(); } if ((now | 0) % 10 === 0) save(); }
}
function start(v) { S.voice = v ? 1 : 0; started = true; $('title').hidden = true; audio(); vol(); preload(); if (!S.seen.intro) return go('story', 'intro'); sfx.up(); go('farm'); tutAuto(); if (PROBE) toast('Probe-Spiel: Hier wird nichts gespeichert.'); }
addEventListener('resize', () => { resize(); SC[scene].ready?.(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && started) { save(); pushDb(true); } else last = performance.now(); });
$('hand').src = handI(); document.querySelectorAll('[data-ic]').forEach(i => i.src = icon(i.dataset.ic));
function boot(d) {
  const l = loadLocal(); if (d && d.S) { adopt(d.S); } else if (l && !PROBE) adopt(l); else S = newState(); if (PROBE) { S.seen = { intro: 1 }; S.tut = 9; S.quest = 8; S.coins = 300; const u = S.uni[0]; if (PROBE === 'zwei') { const v = mkUni('r', 0), w = mkUni('s', 1), x = mkUni('r', 0); v.sty = 1; w.sty = 1; S.uni.push(v, w, x, mkUni('b')); u.lv = 3; } else { u.lv = 9; u.xp = need(9) - 1; u.hun = 30; } }
  bootTs = S.ts || 0;
  resize(); requestAnimationFrame(frame); if (d && d.on) { S.seen.intro = 1; start(d.S.voice); } cloud0(); 
  document.fonts?.ready.then(() => { layout(); });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, on: started })); if (hot?.ready) hot.ready(boot); else boot(hot?.data);
