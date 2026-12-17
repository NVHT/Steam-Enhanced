/*
 * SE.openGameMenu(app, event, { collectionId }): a game's right-click menu, Steam's own (so the
 * theme's layout of it too, client/library/game-menu.js), opened from a theme element as a cover
 * opens it. A cover (LibraryItemBox, sp.js) calls Steam's menu show function with the game menu
 * and its options: show(<GameMenu overview client launchSource … />, event, options()). The
 * three, and the launch source, are read from that call in the cover's module, by the names it
 * binds them to, on the first open. False when Steam's code no longer matches: the caller leaves
 * the event alone.
 */
((SE) => {
  const { run } = SE;
  window.__seOpenGameMenu?.destroy();

  // Steam's right-click menu and its show call (client/shared/steam/menus.js): looked for only on the first right click
  const parts = () => SE.steam.get('openGameMenu');

  const react = () => SE.steam.get('react');

  SE.openGameMenu = (app, event, { collectionId } = {}) => {
    const p = app && parts();
    const React = react();
    if (!p || !React) return false;
    const menu = React.createElement(p.menu, {
      overview: app,
      client: 'mostavailable',
      launchSource: p.launchSource,
      bInGamepadUI: false,
      strCollectionId: collectionId,
      ownerWindow: window,
    });
    return !!run(() => p.show(menu, event, p.options()));
  };

  window.__seOpenGameMenu = {
    destroy() {
      delete SE.openGameMenu;
      delete window.__seOpenGameMenu;
    },
  };
})(window.__se);
