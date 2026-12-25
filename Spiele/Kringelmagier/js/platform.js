'use strict';
/* Kringelmagier: the only place that talks to YouTube or CrazyGames. Everywhere else it falls back to this browser.
   CrazyGames: index.html of that build loads their SDK and carries <meta name="ads" content="off|on">.
   "off" for the Basic Launch (ads are not allowed there), "on" for the Full Launch. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'kringelmagier.v1', meta = document.querySelector('meta[name="ads"]');
  let cg = null, ads = false, local = false, last = -1e9, skip = false, playing = false;
  let paused = false, fights = 0, busy = false, next = null, sent = -1; const onP = [], onR = [], onA = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } }, quiet = f => { try { return f(); } catch (e) { return undefined; } }, wait = ms => new Promise(r => setTimeout(r, ms));
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  if (yt) {
    yt.system.onPause(() => { paused = true; onP.forEach(f => f()); });
    yt.system.onResume(() => { paused = false; onR.forEach(f => f()); });
  }
  // CrazyGames: nothing works before init, and on any other website every call throws. So without a clear yes the game simply runs on its own.
  async function join() {
    const sdk = !yt && window.CrazyGames && window.CrazyGames.SDK; if (!sdk) return;
    try {
      const ok = await Promise.race([sdk.init().then(() => true), wait(6000)]); if (!ok || !['crazygames', 'local'].includes(sdk.environment)) return;
      cg = sdk; ads = !!meta && meta.content === 'on'; quiet(() => cg.game.loadingStart());
      const hear = s => onA.forEach(f => f(!(s && s.muteAudio))); quiet(() => hear(cg.game.settings)); quiet(() => cg.game.addSettingsChangeListener(hear));
    } catch (e) { cg = null; }
  }
  // Sound goes off when the ad really starts and comes back in every case. If nothing answers, the game goes on.
  function ad(kind) {
    return new Promise(done => {
      let open = true, on = false; const end = ok => { if (!open) return; open = false; clearTimeout(t); if (on) onR.forEach(f => f()); if (ok) last = Date.now(); done(ok); }, t = setTimeout(() => { if (!on) end(false); }, 9000);
      try { cg.ad.requestAd(kind, { adStarted() { on = true; onP.forEach(f => f()); }, adFinished() { end(true); }, adError(e) { if (e && (e.code === 'adsDisabled' || e.code === 'adblock')) ads = false; end(false); } }); } catch (e) { end(false); }
    });
  }
  return {
    get real() { return !!(yt || cg); }, get crazy() { return !!cg; },
    get paused() { return paused; },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); cg && quiet(() => cg.game.loadingStop()); },
    // is somebody walking right now, or looking at a menu?
    play(v) { if (v === playing) return; playing = v; cg && quiet(() => v ? cg.game.gameplayStart() : cg.game.gameplayStop()); },
    joy() { cg && quiet(() => cg.game.happytime()); },
    async load() {
      await join();
      try {
        let d; if (yt) d = await yt.game.loadData(); else if (cg) try { d = cg.data.getItem(KEY); } catch (e) { local = true; } if (!yt && (!cg || local)) d = localStorage.getItem(KEY); return d ? JSON.parse(d) : null;
      } catch (e) { if (yt) warn(); return null; }
    },
    save(o) { const d = JSON.stringify(o); try { if (yt) return void push(d); if (cg && !local) try { return void cg.data.setItem(KEY, d); } catch (e) { local = true; } localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    async language() { const l = s => String(s || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'; if (cg) return l(quiet(() => cg.user.systemInfo.locale)); if (!yt) return null; try { return l(await yt.system.getLanguage()); } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { onA.push(f); yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between two journeys, never in the first ones and never right after a video somebody chose to watch.
    async breakAd() { fights++; if (skip) { skip = false; return; } if (cg) { if (ads && fights > 2) await ad('midgame'); return; } if (yt && fights > 2 && fights % 3 === 0) try { await yt.ads.requestInterstitialAd(); } catch (e) { /* no ad, no harm */ } },
    // A video for a reward: only where ads are allowed, and not after every journey.
    get offer() { return !!cg && ads && Date.now() - last > 240000; },
    async reward() { const ok = cg && ads ? await ad('rewarded') : false; if (ok) skip = true; return ok; },
  };
})();
