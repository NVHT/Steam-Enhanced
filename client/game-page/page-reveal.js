/*
 * Game page › the page shown in two steps instead of as Steam builds it (layout.css):
 *
 *   the hero  the art held (data-se-art-wait) until it's loaded, the logo (data-se-logo-wait)
 *             until it's loaded and trimmed (play-bar.js; a game opened before keeps its trim, so
 *             it's at once); each fades in: the logo used to change size as its trim landed
 *   the bar   the play bar held (data-se-bar-wait) until the hero shows
 *   the band  the band and everything under it held (data-se-gp-wait) until the hero shows and
 *             the band can be laid out whole (its fade starts a step after the bar's): the description in, the band measured (layout.js) and, for a game with
 *             achievements, their banner drawn. Steam fills the page in parts over a second or
 *             more; shown as they came, How Long To Beat drew across the page and the cards below
 *             were pushed down as each section landed.
 *
 * A non-Steam game or mod waits only for what it has: art and a logo of its own, and a plugin's
 * description and achievements (Steam Cartridges); Steam has none for it, and each of those waited
 * out the cap on an empty page.
 *
 * A part that never comes (Steam's data late or missing) waits WAIT_MS at most. Each wait is per
 * game: Steam reuses the page for the next game, and keeps a page you left mounted.
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { appIdOf, CONTAINER, LOGO, logoSettled, schedule } = ns;
  const { live } = ns;
  const { C, mark, unmark } = SE;

  const WAIT_MS = 1500;
  const HEADER = `.${C.AppDetailsOverviewPanel_Header}`;
  // The hero itself: Steam's blurred copies come before it and load after it
  const ART = `img.${C.ImgSrc}:not(.${C.ImgBlur})`;
  // The info card's own box (layout.js INFO): Steam suspends it while the game's details load
  const INNER = `:scope > .${C.AppGameInfoContainer} > .${C.ConciseContainer_Container} > .${C.InnerContainer}`;
  const PAGE = `.${C.AppDetailsMain}`;
  const BAR = `${CONTAINER} > .${C.InPage}`;
  // Each held box → its holds by mark → [the game it waits for, since, the timer that looks again
  // at the cap, what it waited for at the last look (the profiler's Game pages scenario reads it)]
  live.revealWaits = new Map();

  // Held from the first pass that sees `el` for this game; released once `waitsFor()` names
  // nothing left (''), or at the cap
  function hold(el, attr, waitsFor) {
    const app = appIdOf(el);
    let holds = live.revealWaits.get(el);
    if (!holds) live.revealWaits.set(el, (holds = new Map()));
    let wait = holds.get(attr);
    if (!wait || wait[0] !== app) {
      if (wait) clearTimeout(wait[2]);
      // A look at the cap: a part that never comes makes no change for a pass to see
      wait = [app, performance.now(), setTimeout(schedule, WAIT_MS)];
      holds.set(attr, wait);
      mark(el, attr);
    }
    if (!el.hasAttribute(attr)) return;
    wait[3] = waitsFor();
    if (!wait[3] || performance.now() - wait[1] >= WAIT_MS) {
      clearTimeout(wait[2]);
      unmark(el, attr);
    }
  }

  // A non-Steam game or a mod, as Steam tells one
  const ownApp = (el) => Boolean(SE.run(() => SE.appStore().GetAppOverviewByAppID(appIdOf(el)).BIsModOrShortcut()));

  const loaded = (img) => Boolean(img?.complete && img.naturalWidth);

  // Steam's top capsule component (sp.js), above the art: bHasLogoImage is false for a game with
  // no logo art, and turns false once every logo source failed; the logo then never comes
  // (bHasHeaderImage: the same for the art). Read from the art, so not before Steam has a game's
  // images; a non-Steam game may have no art at all, and its sources are known at once
  const heroState = (header, own) =>
    SE.fromProps(header.querySelector(own ? `.${C.TopCapsule}` : ART), 24, (p, fiber) => {
      const state = fiber.stateNode?.state;
      return state && typeof state === 'object' && 'bHasLogoImage' in state ? state : undefined;
    });

  // Steam adds the logo after the art and draws it only once it marks it Loaded (display: none
  // until then, sp.css): it's waited for, unless Steam has none to draw
  function logoWaitsFor(header) {
    const logo = header.querySelector(LOGO);
    if (!logo) return heroState(header, ownApp(header))?.bHasLogoImage === false ? '' : 'no logo';
    if (!logo.classList.contains(C.Loaded) || !loaded(logo)) return 'logo loading';
    return logoSettled(logo) ? '' : 'logo trim';
  }

  function artWaitsFor(header) {
    if (loaded(header.querySelector(ART))) return '';
    return ownApp(header) && heroState(header, true)?.bHasHeaderImage === false ? '' : 'art loading';
  }

  // The hero first: the bar and the band wait while their page's art or logo is still held
  const heroShown = (el) => !el.closest(PAGE)?.querySelector(HEADER)?.matches('[data-se-art-wait], [data-se-logo-wait]');

  // The game's details in (they bring the description: the info card holds more than its cover)
  // and the band measured; the details say whether it has achievements, and then the band waits
  // for their banner. Read from Steam's details store (SE.libraryArt): the play bar's row's props
  // don't carry them
  const ACH_SHOWN = '[data-se-sec="achievements"] .se-ach-banner, [data-se-sec="achievements"][data-se-ach-ready]';

  function ownBandWaitsFor(c) {
    const inner = c.querySelector(INNER);
    const text = SE.run(() => SE.global('appDetailsStore').GetAppData(appIdOf(c)).descriptionsData.strSnippet);
    if (text && !(inner?.childElementCount > 1)) return 'description';
    if (inner && !c.hasAttribute('data-se-no-cover') && !live.bandH.has(c)) return 'band size';
    const ach = c.querySelector('[data-se-sec="achievements"]')?.firstElementChild;
    return !ach || c.querySelector(ACH_SHOWN) ? '' : 'achievements';
  }

  function bandWaitsFor(c) {
    if (!heroShown(c)) return 'hero';
    if (ownApp(c)) return ownBandWaitsFor(c);
    if (!(c.querySelector(INNER)?.childElementCount > 1)) return 'description';
    if (!live.bandH.has(c)) return 'band size';
    const app = appIdOf(c);
    let details = null;
    try {
      details = app ? SE.libraryArt?.()?.GetAppDetails?.(app) : null;
    } catch { /* Steam's store changed: the band waits for the cap */ }
    if (!details) return 'details';
    if (!(details?.achievements?.nTotal > 0)) return '';
    return c.querySelector(ACH_SHOWN) ? '' : 'achievements';
  }

  function placeReveal() {
    for (const [el, holds] of live.revealWaits) {
      if (el.isConnected) continue;
      for (const [, wait] of holds) clearTimeout(wait[2]);
      live.revealWaits.delete(el);
    }
    for (const header of document.querySelectorAll(HEADER)) {
      hold(header, 'data-se-art-wait', () => artWaitsFor(header));
      hold(header, 'data-se-logo-wait', () => logoWaitsFor(header));
    }
    for (const bar of document.querySelectorAll(BAR)) hold(bar, 'data-se-bar-wait', () => (heroShown(bar) ? '' : 'hero'));
    for (const c of document.querySelectorAll(CONTAINER)) hold(c, 'data-se-gp-wait', () => bandWaitsFor(c));
  }

  // An art or logo image loading: a pass to see the hero whole (the page's own load listener)
  function onRevealLoad(event) {
    if (event.target.matches?.(`${HEADER} ${ART}, ${LOGO}`)) schedule();
  }

  /** destroy(): the looks at the cap stop. */
  function stopReveal() {
    for (const [, holds] of live.revealWaits) for (const [, wait] of holds) clearTimeout(wait[2]);
    live.revealWaits.clear();
  }

  Object.assign(ns, { onRevealLoad, placeReveal, stopReveal });
})(window.__se);
