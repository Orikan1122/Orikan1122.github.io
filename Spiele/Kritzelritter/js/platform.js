'use strict';
/* Kritzelritter: the only place that talks to YouTube. Outside YouTube it falls back to this browser. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'kritzelritter.v2', OLD = 'kritzelritter.v1';  // the first version's save stays untouched
  let paused = false, fights = 0, busy = false, next = null, sent = -1; const onP = [], onR = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  if (yt) {
    yt.system.onPause(() => { paused = true; onP.forEach(f => f()); });
    yt.system.onResume(() => { paused = false; onR.forEach(f => f()); });
  }
  return {
    real: !!yt,
    get paused() { return paused; },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); },
    async load() {
      try { const d = yt ? await yt.game.loadData() : localStorage.getItem(KEY) || localStorage.getItem(OLD); return d ? JSON.parse(d) : null; } catch (e) { if (yt) warn(); return null; }
    },
    save(o) { const d = JSON.stringify(o); try { if (yt) push(d); else localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between a finished battle and the map, never in the first fights.
    async breakAd() { fights++; if (yt && fights > 2 && fights % 3 === 0) try { await yt.ads.requestInterstitialAd(); } catch (e) { /* no ad, no harm */ } },
  };
})();
