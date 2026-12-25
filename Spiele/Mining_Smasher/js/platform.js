'use strict';
/* Mining Smasher: the only place that talks to YouTube. Outside YouTube it falls back to this browser. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'miningsmasher.v1';
  let paused = false, fights = 0, busy = false, next = null, sent = -1, loaded = !yt, treat = false; const LANG = 'miningsmasher.lang'; const onP = [], onR = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (!loaded) return; if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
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
      if (!yt) try { const d = localStorage.getItem(KEY); return d ? JSON.parse(d) : null; } catch (e) { return null; }
      // YouTube: nothing is saved before the old save has come in, otherwise a bad connection could wipe it.
      for (let n = 0; n < 4; n++) try { const d = await yt.game.loadData(); loaded = true; try { return d ? JSON.parse(d) : null; } catch (e) { warn(); return null; } } catch (e) { warn(); await new Promise(f => setTimeout(f, 400 * (n + 1))); }
      return null;
    },
    save(o) { const d = JSON.stringify(o); try { if (yt) push(d); else localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    // On YouTube the language comes from YouTube alone and is not stored. Elsewhere the choice stays in this browser.
    keepLanguage(l) { if (!yt) try { localStorage.setItem(LANG, l); } catch (e) { /* fine */ } },
    async language() { if (!yt) try { return localStorage.getItem(LANG); } catch (e) { return null; } try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between two levels, never in the first ones.
    async breakAd() { fights++; if (treat) { treat = false; return; } if (yt && fights > 2 && fights % 3 === 0) try { await yt.ads.requestInterstitialAd(); } catch (e) { /* no ad, no harm */ } },
    /* A video the player asks for, against a reward. Resolves to true only if YouTube says the reward is earned.
       Outside YouTube there are no videos, so the button is not shown at all. Another shop (CrazyGames, Google Play) would be hooked in here. */
    canReward: () => !!(yt && yt.ads && yt.ads.requestRewardedAd),
    async reward(id) { try { const ok = await yt.ads.requestRewardedAd(id) === true; if (ok) treat = true; return ok; } catch (e) { return false; } },
  };
})();
