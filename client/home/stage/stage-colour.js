/*
 * Game colours on Home (Appearance › Game colours): the stage and the board in the featured game's
 * colours, the game page's own (client/game-page/game-colour.js colourTokens). Set on those two
 * boxes alone, never on the window: the stage changes game every few seconds, and a palette swap
 * restyles everything it's set over (KNOWN-AND-LEFT.md, Game colours' switch cost).
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { live } = ns;

  /*
   * Tokens core/tokens.css derives on :root, where they keep the palette's accent: the ones Home's
   * stylesheets read, derived again here (the same formulas as there)
   */
  const DERIVED = [
    ['--se-accent', 'var(--se-color-accent)'],
    ['--se-accent-strong', 'color-mix(in srgb, var(--se-accent) 55%, transparent)'],
    ['--se-eyebrow-color', 'var(--se-accent)'],
    ['--se-focus-outline', '2px solid var(--se-accent)'],
    ['--se-install', 'color-mix(in srgb, var(--se-accent) 62%, var(--se-bg-ink))'],
    ['--se-install-fill', 'linear-gradient(180deg, color-mix(in srgb, var(--se-install) 72%, var(--se-accent) 28%), var(--se-install))'],
    ['--se-install-ink', 'oklch(from var(--se-accent) .80 calc(c * 1.4) h)'],
  ];

  const set = new Map(); // box → the token names set on it
  let primed = null; // the first paint's wait (SE.afterLayout)

  function paintBox(box, tokens) {
    const names = new Set(tokens.map(([name]) => name));
    for (const name of set.get(box) || []) {
      if (!names.has(name)) SE.cssVar(box, name, null);
    }
    for (const [name, value] of tokens) SE.cssVar(box, name, value);
    set.set(box, names);
  }

  /** The game on show's colours, or the palette's; the next game's read ahead. */
  function paintColour() {
    if (!live.stage || !live.apps.length) return;
    const colours = window.__seGamePageParts?.colourTokens;
    if (!colours) return;
    // The first call reads the palette's surfaces (a computed style): once Steam has laid Home out
    if (!primed) {
      primed = SE.afterLayout(document.documentElement, () => {
        primed.ready = true;
        paintColour();
      });
    }
    if (!primed.ready) return;
    const own = colours(live.apps[live.selected]?.appid, paintColour);
    const next = live.apps[(live.selected + 1) % live.apps.length];
    colours(next.appid, () => { /* kept for its turn */ });
    const tokens = own ? [...own, ...DERIVED] : [];
    const boxes = [live.stage, live.stage.parentElement?.querySelector(':scope > .se-hs-board')].filter(Boolean);
    for (const box of [...set.keys()]) {
      if (!boxes.includes(box)) set.delete(box);
    }
    for (const box of boxes) paintBox(box, tokens);
  }

  /** destroy(): the palette's colours back on both boxes. */
  function stopColour() {
    primed?.cancel();
    primed = null;
    for (const box of set.keys()) paintBox(box, []);
    set.clear();
  }

  Object.assign(ns, { paintColour, stopColour });
})(window.__se);
