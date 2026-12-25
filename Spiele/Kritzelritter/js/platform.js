'use strict';
/* Kritzelritter: the only place that talks to YouTube. Outside YouTube it falls back to this browser. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'kritzelritter.v2', OLD = 'kritzelritter.v1';  // the first version's save stays untouched
  // index.html#werbung shows a stand-in for the ad, to try out the offers outside YouTube
  const demo = !yt && location.hash === '#werbung', sleep = ms => new Promise(f => setTimeout(f, ms));
  let paused = false, fights = 0, busy = false, next = null, sent = -1, loaded = false, frozen = false, quiet = 0, noAds = 0; const onP = [], onR = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) {
    if (frozen) return; if (!loaded) return void late(d); if (paused) { next = null; return yt.game.saveData(d).catch(warn); }
    if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } });
  }
  // The save could not be read at the start: never write over a longer game that may still lie there.
  async function late(d) { next = d; if (busy) return; busy = true; try { const old = await yt.game.loadData(); loaded = true; if (old && (JSON.parse(old).secs || 0) > (JSON.parse(d).secs || 0)) frozen = true; } catch (e) { warn(); } busy = false; if (loaded && next !== null) { const n = next; next = null; push(n); } }
  if (yt) {
    yt.system.onPause(() => { paused = true; onP.forEach(f => f()); });
    yt.system.onResume(() => { paused = false; onR.forEach(f => f()); });
  }
  // Waits for an ad, but never longer than needed: if none appears within a few seconds the game goes on.
  async function shown(ad) { let done = false; const end = ad.then(() => { done = true; }, () => { done = true; }); for (let t = 0; !done && (paused || t < 4000); t += 200) await Promise.race([end, sleep(200)]); }
  function standIn() { return new Promise(f => { const e = document.createElement('div'); e.className = 'demoad'; e.innerHTML = '<b>Test</b><p></p><button class="can"></button><button class="quiet"></button>'; e.children[1].textContent = tr('Hier läuft auf YouTube die Werbung.'); e.children[2].textContent = tr('Bis zum Ende geschaut'); e.children[3].textContent = tr('Abgebrochen'); document.body.append(e); [2, 3].forEach(i => { e.children[i].onclick = () => { e.remove(); f(i === 2); }; }); }); }
  return {
    real: !!yt,
    get paused() { return paused; },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); },
    async load() {
      if (!yt) try { const d = localStorage.getItem(KEY) || localStorage.getItem(OLD); return d ? JSON.parse(d) : null; } catch (e) { return null; }
      for (const wait of [300, 1200, 0]) try { const d = await yt.game.loadData(); loaded = true; return d ? JSON.parse(d) : null; } catch (e) { warn(); if (loaded) return null; if (wait) await sleep(wait); }
      return null;
    },
    save(o) { const d = JSON.stringify(o); try { if (yt) push(d); else localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v < 1 || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between a finished battle and the map, never in the first fights and never right after a voluntary one.
    async breakAd() { if (quiet > 0) { quiet--; return; } fights++; if (yt && yt.ads && fights > 2 && fights % 3 === 0) try { await shown(yt.ads.requestInterstitialAd()); } catch (e) { /* no ad, no harm */ } },
    // Voluntary: the player asks for the ad and gets something for it. The id names the kind of reward and never changes.
    canReward: () => demo || !!(yt && yt.ads && yt.ads.requestRewardedAd) && noAds < 2,
    // true: watched to the end, false: stopped early, null: there was no ad
    async reward(id) { if (demo) return standIn(); try { const ok = await yt.ads.requestRewardedAd(id); noAds = 0; if (ok) quiet = 2; return !!ok; } catch (e) { noAds++; return null; } },
  };
})();
// older browsers draw rounded boxes by hand
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(+(Array.isArray(r) ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
