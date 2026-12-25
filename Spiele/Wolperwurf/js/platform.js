'use strict';
/* Wolperwurf: the only place that talks to YouTube. Outside YouTube it falls back to this browser.
   The rules it follows: developers.google.com/youtube/gaming/playables (integration, monetization and stability requirements). */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'wolperwurf.v1';
  let paused = false, busy = false, next = null, sent = -1, newest = null, dry = 0, watched = false, loaded = !yt; const onP = [], onR = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } }, rest = ms => new Promise(k => setTimeout(k, ms));
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (!loaded) return; if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  if (yt) {
    yt.system.onPause(() => { paused = true; if (next !== null) push(next); onP.forEach(f => f()); });
    yt.system.onResume(() => { paused = false; onR.forEach(f => f()); });
    addEventListener('error', () => { try { yt.health.logError(); } catch (e) { /* nothing more to do */ } }); addEventListener('unhandledrejection', () => { try { yt.health.logError(); } catch (e) { /* nothing more to do */ } });
  }
  /* Rewarded ads. The player asks for one by pressing a button that names the reward, and only `true` from YouTube pays it out.
     One fixed name per reward; it is never changed and holds nothing about the player.
     On a normal web page there are no ads. With ?ads=test at the end of the address an empty stand-in runs instead, to try the offers out. */
  const REWARD = { cave: 'wolperwurf-double-cave-coins', revive: 'wolperwurf-comeback-half-health' }, trial = !yt && /[?&]ads=test\b/.test(location.search);
  return {
    real: !!yt, trial,
    get paused() { return paused; },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); },
    // YouTube accepts a save only after loading has worked once, so a failed load is tried again. Until then nothing is written: a bad connection must not wipe the old game.
    async load() {
      if (newest) return JSON.parse(newest);
      for (let i = 0; i < 3; i++) try { const d = yt ? await yt.game.loadData() : localStorage.getItem(KEY); loaded = true; return d ? JSON.parse(d) : null; } catch (e) { if (!yt || e instanceof SyntaxError) return null; warn(); await rest(400 * (i + 1)); } return null;
    },
    save(o) { const d = newest = JSON.stringify(o); try { if (yt) push(d); else localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || !loaded || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between two games, and not if the player has just watched one by choice.
    async breakAd() { if (watched) { watched = false; return; } if (yt) try { await yt.ads.requestInterstitialAd(); } catch (e) { /* no ad, no harm */ } },
    // Is it worth offering one? After a request that found no ad, the offers rest for five minutes.
    offers: () => trial || !!yt && !!yt.ads && typeof yt.ads.requestRewardedAd === 'function' && Date.now() > dry,
    // 'yes' = earned, 'no' = stopped too early, 'none' = there was no ad
    async reward(what) {
      if (trial) { await rest(1600); return 'yes'; } if (!yt || !REWARD[what]) return 'none';
      try { const ok = await yt.ads.requestRewardedAd(REWARD[what]); watched = watched || ok === true; return ok === true ? 'yes' : 'no'; } catch (e) { dry = Date.now() + 3e5; warn(); return 'none'; }
    },
  };
})();
