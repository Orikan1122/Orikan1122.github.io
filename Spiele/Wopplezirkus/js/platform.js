'use strict';
/* Wopplezirkus: the only place that talks to a games portal. YouTube Playables, CrazyGames, or just this browser.
   The portal's script tag is put into index.html by test/build.py; without one the game runs on its own. */
const Platform = (() => {
  const KEY = 'wopplezirkus.v1', yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null; let cg = !yt && window.CrazyGames && window.CrazyGames.SDK || null;
  let paused = false, busy = false, next = null, sent = -1, loaded = false, adMute = false, playing = false; const onP = [], onR = [], onA = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } }, call = (o, f, ...a) => { try { return o && o[f] && o[f](...a); } catch (e) { return undefined; } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  if (yt) {
    yt.system.onPause(() => { paused = true; document.body.classList.add('halt'); onP.forEach(f => f()); });
    yt.system.onResume(() => { paused = false; document.body.classList.remove('halt'); onR.forEach(f => f()); });
  }
  const audio = () => !adMute && (yt ? yt.system.isAudioEnabled() : cg ? !(cg.game.settings || {}).muteAudio : true), tell = () => onA.forEach(f => f(audio()));
  // while an ad is on its way nothing on the page can be pressed
  async function block(f) { document.body.inert = true; try { return await f(); } catch (e) { return false; } finally { document.body.inert = false; if (adMute) { adMute = false; tell(); } } }
  // CrazyGames keeps the save in the player's account; if that is switched off for the game, this browser keeps it
  let own = false; const shelf = f => { if (cg && !own) try { return f(cg.data); } catch (e) { own = true; } return f(localStorage); };
  let ads = !!yt, breaks = 0, since = 0, offered = false, duds = 0;
  const crazy = kind => new Promise(r => { const end = ok => r(ok); cg.ad.requestAd(kind, { adStarted() { adMute = true; tell(); }, adFinished() { ads = true; end(true); }, adError(e) { const c = e && e.code || ''; ads = !/^(adsDisabled|adblock)/.test(c) && (ads || c === 'adCooldown' || c === 'unfilled'); end(false); } }); });
  return {
    real: !!yt || !!cg, yt: !!yt,
    get paused() { return paused; }, get hidden() { return !yt && document.hidden; },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); call(cg && cg.game, 'loadingStop'); },
    // a save that could not be read must never be overwritten, so on YouTube nothing is saved before loading worked
    async load() {
      if (cg) { try { await cg.init(); if (cg.environment === 'disabled') cg = null; } catch (e) { cg = null; } call(cg && cg.game, 'loadingStart'); if (cg && cg.game.addSettingsChangeListener) call(cg.game, 'addSettingsChangeListener', tell); }
      for (let i = 0; i < (yt ? 4 : 1); i++) { let d; try { d = yt ? await yt.game.loadData() : shelf(s => s.getItem(KEY)); loaded = true; } catch (e) { if (yt) { warn(); await new Promise(r => setTimeout(r, 400 * (i + 1))); } continue; } try { return d ? JSON.parse(d) : null; } catch (e) { return null; } } return null;
    },
    save(o) { const d = JSON.stringify(o); try { if (yt) { if (loaded) push(d); } else shelf(s => s.setItem(KEY, d)); } catch (e) { /* the game goes on without a save */ } },
    // YouTube decides the language; CrazyGames only suggests one
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    locale() { const l = cg && cg.user && cg.user.systemInfo && cg.user.systemInfo.locale; return l ? String(l).toLowerCase().startsWith('de') ? 'de' : 'en' : null; },
    audio, onAudio(f) { onA.push(f); if (yt) yt.system.onAudioEnabledChange(tell); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || !loaded || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    playing(on) { if (on === playing) return; playing = on; call(cg && cg.game, on ? 'gameplayStart' : 'gameplayStop'); },
    joy() { call(cg && cg.game, 'happytime'); },
    // A full-screen ad only between two shows: never in the first ones, never right after a video was offered, on YouTube at every third break at most (CrazyGames keeps its own time).
    async breakAd() { breaks++; since++; if (offered) { offered = false; return; } if (breaks < 3 || !(yt || cg) || yt && since < 3) return; since = 0; await block(() => yt ? yt.ads.requestInterstitialAd() : crazy('midgame')); },
    // A video somebody asks for. Offered only where ads work at all, and no longer after two that did not come.
    offer(shows) { return offered = ads && duds < 2 && shows > 3 && shows % 3 === 0 && !!(yt ? yt.ads && yt.ads.requestRewardedAd : cg); },
    async video() { const ok = await block(() => yt ? yt.ads.requestRewardedAd('double-takings') : crazy('rewarded')); if (ok !== true) duds++; else duds = 0; return ok === true; },
  };
})();
