'use strict';
/* Fadenheld: the only place that talks to YouTube. Outside YouTube it falls back to this browser. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'fadenheld.v1';
  let paused = false, open = !yt, fights = 0, busy = false, next = null, sent = -1; const onP = [], onR = [];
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
    // YouTube takes a save only after the old one has been read. If reading fails, nothing is written, so that no progress is lost.
    async load() {
      if (!yt) try { const d = localStorage.getItem(KEY); return d ? JSON.parse(d) : null; } catch (e) { return null; }
      for (let i = 1; i < 4; i++) try { const d = await yt.game.loadData(); open = true; try { return d ? JSON.parse(d) : null; } catch (e) { warn(); return null; } } catch (e) { warn(); await new Promise(r => setTimeout(r, 300 * i)); }
      return null;
    },
    save(o) { const d = JSON.stringify(o); try { if (!open) return; if (yt) push(d); else localStorage.setItem(KEY, d); } catch (e) { /* the game goes on without a save */ } },
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    // A full-screen ad only between two levels, never in the first ones. The next level waits for it, but not for ever.
    async breakAd() { fights++; if (yt && fights > 2 && fights % 3 === 0) try { await Promise.race([yt.ads.requestInterstitialAd(), new Promise(r => setTimeout(r, 8000))]); } catch (e) { /* no ad, no harm */ } },
    /* An ad that the player asks for, with a button that says so. true: watched, give the reward. false: broken off. null: there is none right now.
       The name of the reward stays the same for ever and says nothing about the player. */
    async reward(name) { if (!yt) return true; try { return await yt.ads.requestRewardedAd(name) === true; } catch (e) { return null; } },
  };
})();
