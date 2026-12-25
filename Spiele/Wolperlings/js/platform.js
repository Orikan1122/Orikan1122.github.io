'use strict';
/* Wolperlings: the only place that talks to YouTube. Outside YouTube it falls back to this browser. */
const Platform = (() => {
  const yt = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV ? ytgame : null, KEY = 'hatchmarch.v1';      // the first name of the game: kept, so that nobody loses a saved game
  let paused = false, fights = 0, asked = -9, refused = 0, rest = false, busy = false, next = null, sent = -1, loaded = false, frozen = false; const onP = [], onR = [];
  const warn = () => { try { yt.health.logWarning(); } catch (e) { /* nothing more to do */ } };
  // One save at a time; while one is on its way only the newest waits. On pause there is no time to wait.
  function push(d) { if (frozen) return; if (!loaded) return void late(d); if (paused) { next = null; return yt.game.saveData(d).catch(warn); } if (busy) { next = d; return; } busy = true; yt.game.saveData(d).catch(warn).then(() => { busy = false; if (next !== null) { const n = next; next = null; push(n); } }); }
  // The saved game could not be read at the start: look again before writing, and never write over a game that got further.
  async function late(d) {
    next = d; if (busy) return; busy = true;
    try { const old = await yt.game.loadData(), o = old ? JSON.parse(old) : null; loaded = true; if (o && far(o) > far(JSON.parse(next))) frozen = true; } catch (e) { warn(); }
    busy = false; if (loaded && next !== null) { const n = next; next = null; push(n); }
  }
  /* Outside YouTube the game is kept twice: in the storage of this page and in the database of the browser. If one copy is gone, the other one brings it back. */
  let db = null, there = false, writing = false, newest = null;
  const base = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('wolperlings', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { there = true; ok(r.result); }; r.onerror = r.onblocked = () => no(r.error); }).catch(e => { db = null; throw e; });
  const second = async (mode, f) => { const d = await base(); return new Promise((ok, no) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const inTime = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]).catch(() => null), read = s => { try { const d = JSON.parse(s); return d && d.v === 1 ? d : null; } catch (e) { return null; } };
  // What is known about the last save: kept by the page, kept by the database, and when. If neither works, the player has to know.
  const kept = { page: null, base: null, t: 0 }; let mine = 0, told = false, onFail = () => {};
  function copy(d) { if (writing) { newest = d; return; } writing = true; inTime(second('readwrite', s => s.put(d, KEY)), 4000).then(r => { writing = false; kept.base = r !== null; if (!kept.page && !kept.base && !told) { told = true; onFail(); } if (newest !== null) { const n = newest; newest = null; copy(n); } }); }
  // The newer copy counts. A copy without a time comes from an older version: then the one that got further.
  const far = d => d.s ? (d.s.region || 0) * 1e6 + (d.s.score || 0) : -1, better = (a, b) => !a ? b : !b ? a : a.t && b.t ? b.t > a.t ? b : a : far(b) > far(a) ? b : a;
  async function newestOf() { let a = null; try { a = read(localStorage.getItem(KEY)); } catch (e) { /* the second copy is left */ } return better(a, read(await inTime(second('readonly', s => s.get(KEY)), 900))); }
  const room = () => { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); return true; } catch (e) { return false; } };
  // The small window inside another app may forget everything when it is closed.
  const ua = navigator.userAgent, inApp = /; wv\)/.test(ua) || /iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua) && !navigator.standalone;
  /* The saved game as a code: packed, and written in letters that every messenger leaves alone. */
  const letters = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const through = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
  // A code can come from anybody: it may hold numbers and plain words, nothing that a page could take for markup.
  const plain = (v, n = 0) => n < 14 && (v === null || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' ? v.length < 200 && !/[<>"'&`\\]/.test(v) : typeof v === 'object' && Object.entries(v).every(([k, w]) => k !== '__proto__' && !/[<>"'&`\\]/.test(k) && plain(w, n + 1))));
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
      // YouTube takes a save only after the old one has been read, so a failed try is repeated.
      if (yt) { for (const ms of [300, 1200, 0]) { let d; try { d = await yt.game.loadData(); } catch (e) { warn(); if (ms) await new Promise(r => setTimeout(r, ms)); continue; } loaded = true; try { return d ? JSON.parse(d) : null; } catch (e) { warn(); return null; } } return null; }
      const d = await newestOf(); mine = (d && d.t) || 0; return d;
    },
    save(o) {
      if (yt) { try { push(JSON.stringify(o)); } catch (e) { /* the game goes on without a save */ } return; }
      mine = kept.t = Date.now(); const d = JSON.stringify({ ...o, t: mine }); try { localStorage.setItem(KEY, d); kept.page = true; } catch (e) { kept.page = false; } copy(d);
    },
    kept, fail(f) { onFail = f; },
    // Somebody played on in another tab: this one must not write its older game over it.
    async behind() { if (yt || self.claude) return false; const d = await newestOf(); return !!d && (d.t || 0) > mine; },
    // The game before this one stays, in case it was given up by mistake.
    stash(o) { if (!yt) inTime(second('readwrite', s => s.put(JSON.stringify({ ...o, t: Date.now() }), KEY + '.old')), 4000); },
    async stashed() { return yt ? null : read(await inTime(second('readonly', s => s.get(KEY + '.old')), 900)); },
    // Ask the browser not to clear this page away. Firefox would show a question for it, so it is left out there.
    hold() { if (!yt && !/firefox/i.test(ua)) try { navigator.storage.persist().catch(() => {}); } catch (e) { /* not offered here */ } },
    get fragile() { return !yt && !self.claude && (inApp || !there && !room()); },
    async toCode(o) { const b = new TextEncoder().encode(JSON.stringify(o)); return self.CompressionStream ? 'W1' + letters(await through(b, new CompressionStream('gzip'))) : 'W0' + letters(b); },
    async fromCode(s) { try { const m = String(s).replace(/\s+/g, '').match(/W([01])([\w-]{40,})/); if (!m) return null; let b = bytes(m[2]); if (m[1] === '1') b = await through(b, new DecompressionStream('gzip')); if (b.length > 3e6) return null; const d = read(new TextDecoder().decode(b)); return d && d.s && plain(d) ? d : null; } catch (e) { return null; } },
    async language() { if (!yt) return null; try { return (await yt.system.getLanguage()).toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } },
    audio: () => yt ? yt.system.isAudioEnabled() : true,
    onAudio(f) { yt && yt.system.onAudioEnabledChange(f); },
    // YouTube shows the highest score, so only a new best is sent.
    score(v) { v = Math.floor(v); if (!yt || !loaded || frozen || v <= sent || !Number.isSafeInteger(v)) return; sent = v; yt.engagement.sendScore({ value: v }).catch(warn); },
    /* Ads that somebody chooses to watch, for a gift. Offered at most after every third battle, and no more once YouTube has none to show here.
       Every kind of gift has its own fixed name, as YouTube asks for. True: watched to the end. False: not. Null: no ad came. */
    get gifts() { return !!(yt && yt.ads && yt.ads.requestRewardedAd) && refused < 2 && fights - asked > 2; },
    async gift(kind) { if (!yt) return null; asked = fights; try { const got = await yt.ads.requestRewardedAd(kind); refused = 0; rest = true; return got === true; } catch (e) { refused++; return null; } },
    // A full-screen ad only between a finished battle and the map, never in the first fights, and never right after one that was chosen.
    async breakAd() { fights++; if (rest) { rest = false; return; } if (yt && fights > 2 && fights % 3 === 0) try { await yt.ads.requestInterstitialAd(); } catch (e) { /* no ad, no harm */ } },
  };
})();
