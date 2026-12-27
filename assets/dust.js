// Dust settles where things stand still. This keeps a little of it, per visitor: how long
// they've been here, on how many days, how often they came back, what they've reached.
// Nothing shows it. Rooms may ask (window.CIZOLE_DUST) and, at depth, say one more thing.
// Strings live in dust-data.js. If storage is unavailable this does nothing at all.
(() => {
  const KEY = 'cizole.dust';
  const TICK_MS = 15000;
  const PAGE_CAP_MIN = 20;                 // one open tab can't earn more than this
  const LONG_AWAY_MS = 5 * 60 * 1000;
  const STEPS = {
    minutes: [5, 12, 25],
    share: [1 / 3, 2 / 3, 1],              // of the open rooms, visited
    days: [2, 4],
    returns: [1, 3],
  };
  const ENDINGS_MAX = 4;
  const LEVELS = [1, 4, 8];                // points needed for level 1, 2, 3

  // storage has to work for any of this to exist
  let storageOk = true;
  try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (err) { storageOk = false; }

  const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const strs = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (err) { raw = null; }
    const s = raw && typeof raw === 'object' ? raw : {};
    return { v: 1, m: num(s.m), d: strs(s.d), r: num(s.r), e: strs(s.e), x: strs(s.x), lv: 0, o: s.o === 1 ? 1 : 0, ow: typeof s.ow === 'string' ? s.ow : '' };
  }
  const S = load();
  // another tab may have written since we loaded (the other window room invites that):
  // fold its record into ours before writing, so nothing anyone reached gets lost.
  function merge() {
    const cur = load();
    const union = (a, b) => [...new Set([...a, ...b])];
    S.m = Math.max(S.m, cur.m);
    S.r = Math.max(S.r, cur.r);
    S.d = union(S.d, cur.d).slice(-60);
    S.e = union(S.e, cur.e);
    S.x = union(S.x, cur.x);
    S.o = Math.max(S.o, cur.o);
    S.ow = S.ow || cur.ow;
  }
  function save() {
    if (storageOk) merge();
    S.lv = level();
    if (!storageOk) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (err) { /* full, or gone. memory still works. */ }
  }

  const countAt = (value, steps) => steps.filter(s => value >= s).length;
  function share() {
    const open = (window.CIZOLE_ROOMS || []).filter(r => !r.defunct);
    if (!open.length) return 0;
    const visited = window.CIZOLE_VISITED || [];
    return open.filter(r => visited.includes(r.slug)).length / open.length;
  }
  function points() {
    if (!storageOk) return 0;
    return countAt(S.m, STEPS.minutes) + countAt(share(), STEPS.share) + countAt(S.d.length, STEPS.days)
      + countAt(S.r, STEPS.returns) + Math.min(ENDINGS_MAX, S.e.length);
  }
  function level() {
    const p = points();
    return LEVELS.filter(need => p >= need).length;
  }

  // today, in the visitor's own calendar
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!S.d.includes(today)) { S.d.push(today); while (S.d.length > 60) S.d.shift(); }

  // time present: only while the tab is visible, only up to the cap for this page
  let pageMin = 0;
  setInterval(() => {
    if (document.hidden || pageMin >= PAGE_CAP_MIN) return;
    pageMin += TICK_MS / 60000;
    S.m += TICK_MS / 60000;
    save();
  }, TICK_MS);

  addEventListener('cizole:return', e => {
    if (e.detail && e.detail.awayMs >= LONG_AWAY_MS) { S.r += 1; save(); }
  });

  let newEchoThisLoad = false;
  window.CIZOLE_DUST = {
    get level() { return level(); },
    get points() { return points(); },
    get ok() { return storageOk; },        // false: nothing here can be remembered, so rooms shouldn't start anything
    reach(key) { if (storageOk && !S.e.includes(key)) { S.e.push(key); save(); } },
    has(key) { return S.e.includes(key); },
    seen(key) { return S.x.includes(key); },
    // run fn if the visitor is deep enough. a new echo runs at most once per page load, so the
    // layer trickles; an echo seen before runs whenever asked and the room decides how often.
    echo(key, lv, fn) {
      if (!storageOk || level() < lv) return false;
      const isNew = !S.x.includes(key);
      if (isNew && newEchoThisLoad) return false;
      if (isNew) { newEchoThisLoad = true; S.x.push(key); save(); }
      try { fn(); } catch (err) { /* a room's problem, not ours */ }
      return true;
    },
    flag(name) { return S[name]; },
    setFlag(name, value) { S[name] = value; save(); },
    label(url) {
      const p = (typeof url === 'string' ? url : (url && url.pathname) || '').replace(/index\.html?$/, '');
      const L = (window.CIZOLE_DUST_DATA || {}).labels || {};
      for (const k in L) if (p.endsWith(k)) return L[k];
      return '';
    },
    get data() { return window.CIZOLE_DUST_DATA || {}; },
  };
  save();
})();
