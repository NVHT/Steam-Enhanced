/*
 * Part of the overlay's cards (overlay-cards.js): Steam's own windows the overlay keeps, given the
 * theme's look here: the Web Browser (its tabs, address bar, find, zoom and pinning), the Game
 * Overview and Achievements (the bar's buttons while the theme's card is off). Each popup gets the tokens, fonts,
 * icons, focus ring and title bar (client/header/window-controls.css), overlay-browser.css (the
 * window's frame), client/shared/steam-design.css (Steam's design system) and its own sheet, its <html> marked `data-se-web`. Steam names them
 * `OverlayBrowser_<n>_…`, `GameOverview…` and `Achievements…` (sp.js).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { run } = SE;

  const MARK = 'data-se-web'; // on its <html>: the theme's look applies
  const BASE = 'core\\/(?:tokens|font|motion|icons-nav|icons-ui)\\.css|client\\/header\\/window-controls\\.css|client\\/overlay\\/overlay-browser\\.css|client\\/shared\\/steam-design\\.css';
  const WINDOWS = [ // Steam's window name's start → the sheets it gets, and what more runs there (→ its undo)
    ['OverlayBrowser_', new RegExp(`^(?:${BASE}|compat\\/extendium\\/extendium\\.css)$`)], // Extendium's bar sits in its address bar
    ['GameOverview', new RegExp(`^(?:${BASE}|client\\/overlay\\/overlay-game-overview\\.css)$`)],
    ['Achievements', new RegExp(`^(?:${BASE}|client\\/shared\\/achievement-tiers\\.css|client\\/shared\\/achievement-tip\\.css|client\\/overlay\\/overlay-achievements-window\\.css)$`), (ns, doc) => ns.cards.achievements.steamWindow(doc)],
  ];

  parts.browser = (ns) => {
    const styled = new Map(); // the browser's window → undoes the look there

    const style = (entry) => run(() => {
      const win = entry.window;
      const name = String(entry.GetName?.() || '');
      const [, sheets, more] = WINDOWS.find(([start]) => name.startsWith(start)) || [];
      if (!win || !sheets || styled.has(win)) return;
      const doc = win.document;
      const look = parts.styles({ sheets });
      doc.head.append(...look);
      doc.documentElement.setAttribute(MARK, '');
      const undoMore = (more && run(() => more(ns, doc))) || (() => {});
      const gone = () => styled.delete(win);
      win.addEventListener('pagehide', gone);
      styled.set(win, () => run(() => {
        win.removeEventListener('pagehide', gone);
        undoMore();
        look.forEach((node) => node.remove());
        doc.documentElement.removeAttribute(MARK);
      }));
    });
    const forget = parts.onWindowMade(style);
    // Its window may be open already (kept from the last game, or the theme reloaded)
    const pid = run(() => window.__seOverlayBar.instance()?.params.browserInfo.m_unPID);
    for (const owner of pid ? SE.owners() : []) {
      for (const entry of run(() => [...(owner.g_PopupManager?.GetPopups() || [])]) || []) {
        if (run(() => entry.browser_info.m_unPID) === pid) style(entry);
      }
    }

    return {
      destroy() {
        forget();
        for (const undo of styled.values()) undo();
        styled.clear();
      },
    };
  };
})(window.__se);
