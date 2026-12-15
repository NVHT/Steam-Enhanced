/*
 * Part of the overlay's cards (overlay-cards.js): the Web Browser button keeps Steam's own window
 * (its tabs, address bar, find, zoom and pinning), given the theme's look here: its popup gets the
 * tokens, fonts, icons, focus ring and title bar (client/header/window-controls.css) and
 * overlay-browser.css, its <html> marked `data-se-web`. Steam names it `OverlayBrowser_<n>_…` (sp.js).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { run } = SE;

  const WINDOW = 'OverlayBrowser_';
  const MARK = 'data-se-web'; // on its <html>: the theme's look applies
  const SHEETS = /^(?:core\/(?:tokens|font|motion|icons-nav|icons-ui)\.css|client\/header\/window-controls\.css|client\/overlay\/overlay-browser\.css)$/;

  parts.browser = () => {
    const styled = new Map(); // the browser's window → undoes the look there

    const style = (entry) => run(() => {
      const win = entry.window;
      if (!win || styled.has(win) || !String(entry.GetName?.() || '').startsWith(WINDOW)) return;
      const doc = win.document;
      const look = parts.styles({ sheets: SHEETS });
      doc.head.append(...look);
      doc.documentElement.setAttribute(MARK, '');
      const gone = () => styled.delete(win);
      win.addEventListener('pagehide', gone);
      styled.set(win, () => run(() => {
        win.removeEventListener('pagehide', gone);
        look.forEach((node) => node.remove());
        doc.documentElement.removeAttribute(MARK);
      }));
    });
    const forget = parts.onWindowMade(style);
    // Its window may be open already (kept from the last game, or the theme reloaded)
    const pid = run(() => window.__seOverlayBar.instance().params.browserInfo.m_unPID);
    for (const owner of SE.owners()) {
      for (const entry of run(() => [...owner.g_PopupManager.GetPopups()]) || []) {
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
