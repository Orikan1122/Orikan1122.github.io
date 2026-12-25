'use strict';
/* Zyklopp: the only place that talks to YouTube. Outside YouTube it falls back to this browser.
   YouTube wants: the SDK before every other script, cloud saves only, its own pause, mute and language, no page visibility and no
   navigator.language. All of that is kept apart here: what stands under "browser only" never runs inside YouTube. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'zyklopp.v1', wait = ms => new Promise(r => setTimeout(r, ms));
  // One name for each kind of reward. It stays the same for ever and holds nothing about the player.
  const REWARD = { coins: 'zyklopp-double-day-coins-1' };
  let paused = false, read = false, days = 0, busy = false, next = null, sent = -1, rested = false; const onP = [], onR = [];
  const turn = v => { if (paused === v) return; paused = v; (v ? onP : onR).forEach(f => f()); };
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  if (yt) {
    yt.system.onPause(() => turn(true)); yt.system.onResume(() => turn(false));
    const bad = () => { try { yt.health.logError(); } catch (e) { /* nothing more to do */ } }; addEventListener('error', bad); addEventListener('unhandledrejection', bad);
    // nothing may be played while YouTube has paused the game
    for (const k of ['pointerdown', 'click', 'keydown']) addEventListener(k, e => { if (paused) e.stopPropagation(); }, true);
  } else document.addEventListener('visibilitychange', () => turn(document.hidden));      // browser only
  async function load() {
    if (!yt) { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }      // browser only
    // Three tries. As long as the old save could not be read, nothing is written over it.
    for (let i = 0; i < 3; i++) { let d; try { d = await yt.game.loadData(); read = true; } catch (e) { warn(); await wait(400 * (i + 1)); continue; } try { return d ? JSON.parse(d) : null; } catch (e) { warn(); return null; } } return null;
  }
  // A video that the player asks for with a button of its own. 'yes': watched, 'no': left early, 'none': there is no video.
  async function video(k) { if (!yt) return 'none'; try { const ok = await yt.ads.requestRewardedAd(REWARD[k]); rested = rested || ok; return ok ? 'yes' : 'no'; } catch (e) { return 'none'; } }
  // A full-screen ad only between two days, never in the first ones and not right after a video. If none answers, the game goes on.
  async function breakAd() { days++; if (!yt || !yt.ads || days < 3 || days % 3) return; if (rested) { rested = false; return; } try { await Promise.race([yt.ads.requestInterstitialAd(), wait(5000)]); } catch (e) { /* no ad, no harm */ } }
  return {
    real: !!yt, load, video, breakAd,
    get paused() { return paused; },
    get videos() { return !!(yt && yt.ads && yt.ads.requestRewardedAd); },
    pause: f => onP.push(f), resume: f => onR.push(f),
    firstFrame() { yt && yt.game.firstFrameReady(); },
    ready() { yt && yt.game.gameReady(); },
    save(o) { const d = JSON.stringify(o); try { if (!yt) localStorage.setItem(KEY, d); else if (read) push(d); } catch (e) { /* the game goes on without a save */ } },
    async language() { if (!yt) return (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en'; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score: the most days survived. It is the same number as in the save, and only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
  };
})();
