/*
 * Game page › a game warmed before its page opens. Resting the pointer on a game (a cover, a game
 * list row, a shelf's art), or a keyboard's or controller's focus there, asks Steam for what its
 * page waits on: the details (registering loads them), the description and developers (its info
 * card holds until they're in), then the hero and logo loaded and decoded. The page's holds
 * (page-reveal.js) then end sooner on a first visit. Once per game a session; the last few
 * pictures kept decoded.
 */
((SE) => {
  window.__seGameWarm?.destroy();

  const { run } = SE;
  const DWELL_MS = 200; // at rest this long on a game: a press is likely, a pass across a grid isn't
  const KEEP = 6; // pictures kept decoded: three games' hero and logo (a hero is ~20 MB decoded)
  const SHORTCUT = 1073741824; // app_type of a non-Steam game: Steam has nothing to fetch for it

  const warmed = new Set(); // appids
  const waits = new Set(); // details still coming ({ cancel() })
  const kept = []; // decoded images, oldest first
  let target = null;
  let timer = 0;
  let destroyed = false;

  // The game an element was drawn for: Steam's (its props) or the theme's (data-appid)
  function appidAt(el) {
    const own = Number(el.closest?.('[data-appid]')?.dataset.appid);
    if (own) return own;
    const app = SE.appOf(el);
    return app && app.app_type !== SHORTCUT ? app.appid : 0;
  }

  // Loaded and decoded ahead of the page's own image of the same address
  function decodeAhead(url) {
    if (!url) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    img.decode().catch(() => { /* failed: the page tries its own copies */ });
    kept.push(img);
    if (kept.length > KEEP) kept.shift();
  }

  function warm(appid) {
    if (!appid || warmed.has(appid)) return;
    warmed.add(appid);
    const store = run(() => SE.global('appDetailsStore'));
    run(() => store?.GetDescriptions(appid));
    run(() => store?.GetAssociations(appid));
    // The art lists are whole once the details are in: Steam's current hero and logo, not the bare names
    let wait = null;
    let done = false;
    wait = SE.withArtDetails(appid, () => {
      done = true;
      if (wait) waits.delete(wait);
      if (destroyed) return;
      decodeAhead(SE.heroURLs(appid)[0]);
      decodeAhead(SE.logoURLs(appid)[0]);
    });
    if (!done) waits.add(wait);
  }

  function rest() {
    timer = 0;
    if (target?.isConnected) run(() => warm(appidAt(target)));
  }

  function onPoint(event) {
    if (event.target === target) return;
    target = event.target;
    clearTimeout(timer);
    timer = setTimeout(rest, DWELL_MS);
  }

  document.addEventListener('pointerover', onPoint, { capture: true, passive: true });
  document.addEventListener('focusin', onPoint, true);

  window.__seGameWarm = {
    destroy() {
      destroyed = true;
      document.removeEventListener('pointerover', onPoint, { capture: true });
      document.removeEventListener('focusin', onPoint, true);
      clearTimeout(timer);
      for (const wait of waits) wait.cancel();
      waits.clear();
      kept.length = 0;
      target = null;
      delete window.__seGameWarm;
    },
  };
})(window.__se);
