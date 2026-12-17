/*
 * Friends playing hover: tag the parts of Steam's popup over a game's friends icon in the
 * library list so client/friends/friend-hover.css can draw it in the theme's style.
 *
 * Steam gives the popup and its rows global class names (FriendStatusHover /
 * FriendStatusHoverRow) beside their hashed ones, so those are matched first. The hashed
 * names are a fallback, read once from the game list's code (SE.steam's friendHoverClasses).
 *
 * Loaded in every window: Steam can draw the popup in a window of its own, where only this
 * file (and core.js) runs.
 */
((SE) => {
  const { C } = SE;
  window.__seFriendHover?.destroy();

  const GLOBAL_HOVER = '.FriendStatusHover';
  const GLOBAL_ROW = '.FriendStatusHoverRow';
  const TOOLTIP_HOST_SELECTOR = `.${C.ToolTipCustom}, .${C.TextToolTip}`;
  const CLIENT_CHROME = `.${C.AppIconDownloading_Container}, .${C.FocusNavigationRoot_TitleBarControls}`;
  const ATTRS = [
    'data-se-fh',
    'data-se-fh-host',
    'data-se-fh-row',
    'data-se-fh-av',
    'data-se-fh-avbox',
    'data-se-fh-name',
    'data-se-fh-text',
    'data-se-fh-game',
    'data-se-fh-deco',
  ];

  /* Hashed classes (client/shared/steam/ui.js): one module scan */
  const hashed = () => SE.steam.get('friendHoverClasses');

  /* Elements that hold their own text, in document order */
  const textHolders = (root) => {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (el && el !== root && !out.includes(el)) out.push(el);
    }
    return out;
  };

  const tagRow = (row) => {
    SE.mark(row, 'data-se-fh-row');
    const avatar = row.querySelector('img');
    if (avatar) SE.mark(avatar, 'data-se-fh-av');
    // The boxes around the picture and the text, for friend-hover.css (as :has() rules, tried on
    // every element of every window)
    if (avatar && avatar.parentElement !== row) SE.mark(avatar.parentElement, 'data-se-fh-avbox');

    const [name, game] = textHolders(row);
    if (name) SE.mark(name, 'data-se-fh-name');
    if (game) SE.mark(game, 'data-se-fh-game');
    const textBox = name && [...row.children].find((child) => child !== name && child.contains(name));
    if (textBox) SE.mark(textBox, 'data-se-fh-text');

    /* Steam's status stripe, avatar frames and other empty leaves */
    for (const el of row.querySelectorAll('*')) {
      if (el === avatar || el.childElementCount || el.closest('svg')) continue;
      if (el.tagName !== 'IMG' && el.textContent.trim()) continue;
      SE.mark(el, 'data-se-fh-deco');
    }
  };

  /*
   * The popup has a window to itself when nothing else of the client is drawn in it. A popup
   * layer window (client/shared/popups/popup-layer.js) holds a copy at its own size: the card keeps its look.
   */
  // Each popup measured once it has a width, not on every observer pass; again once Steam sizes
  // its window (innerWidth changed since)
  const wide = new WeakMap(); // hover → { at: innerWidth when measured, wide: fills most of it }
  const isWide = (hover) => {
    const known = wide.get(hover);
    if (known?.at === innerWidth) return known.wide;
    const width = hover.getBoundingClientRect().width;
    if (!width) return false;
    wide.set(hover, { at: innerWidth, wide: width >= innerWidth * 0.6 });
    return wide.get(hover).wide;
  };
  const ownsWindow = (hover) =>
    !document.documentElement.classList.contains('se-layer-document') &&
    !document.querySelector(CLIENT_CHROME) &&
    isWide(hover);

  const findHovers = () => {
    const found = [...document.querySelectorAll(GLOBAL_HOVER)];
    if (found.length) return { hovers: found, row: GLOBAL_ROW };
    /*
     * Only scan for the hashed names where a popup can be: inside a tooltip, or in a window of
     * its own. Context menus and toasts never pay for the scan.
     */
    if (!document.querySelector(TOOLTIP_HOST_SELECTOR) && document.querySelector(CLIENT_CHROME)) {
      return { hovers: [], row: GLOBAL_ROW };
    }
    const cls = hashed();
    return cls
      ? { hovers: [...document.querySelectorAll(`.${cls.hover}`)], row: `.${cls.row}, ${GLOBAL_ROW}` }
      : { hovers: [], row: GLOBAL_ROW };
  };

  const update = () => {
    if (!document.body) return;
    const { hovers, row } = findHovers();
    for (const hover of hovers) {
      SE.mark(hover, 'data-se-fh');
      SE.mark(hover.closest(TOOLTIP_HOST_SELECTOR) || hover, 'data-se-fh-host');
      for (const el of hover.querySelectorAll(row)) tagRow(el);
    }
    SE.attr(document.documentElement, 'data-se-fh-window', hovers.some(ownsWindow) ? '' : null);
  };

  const watcher = SE.watch(update, { throttle: 100 });
  update();

  window.__seFriendHover = {
    destroy() {
      watcher.disconnect();
      SE.unmark(document.documentElement, 'data-se-fh-window');
      for (const el of document.querySelectorAll(ATTRS.map(name => `[${name}]`).join(','))) {
        for (const name of ATTRS) SE.unmark(el, name);
      }
    },
  };
})(window.__se);
