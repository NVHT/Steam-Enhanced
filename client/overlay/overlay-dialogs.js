/*
 * The dialogs Steam opens from a game's overlay (Exit game? and the like): each is a window of its
 * own, kept unseen from the moment it's made until the theme has styled it and, where its dialog is
 * rebuilt, fitted and centred it (fitWindow, client/dialogs/dialog-art.js). Else Steam's look, the
 * loader's cover and the window growing all show first.
 *
 * `data-se-veil` on its <html> is there meanwhile: "fitting" while the window is being sized. The
 * loader (client/loader.js) then lifts its cover without the fade.
 */
((SE) => {
  window.__seOverlayDialogs?.destroy();

  const VEIL = 'data-se-veil';
  const SHOW_MS = 1500; // shown anyway by then
  const veiled = new Map(); // a dialog's window → shows it

  const veil = (win) => {
    const root = win.document.documentElement;
    root.setAttribute(VEIL, '');
    root.style.opacity = 0;
    const show = () => {
      observer.disconnect();
      clearTimeout(timer);
      veiled.delete(win);
      SE.run(() => {
        root.removeAttribute(VEIL);
        root.style.opacity = '';
      });
    };
    // Its own observer: SE.watch is for this window's page, not the dialog's
    const ready = () => root.hasAttribute('data-se-styled') && !root.getAttribute(VEIL);
    const observer = new MutationObserver(() => {
      // Two frames: laid out and drawn at its new size
      if (ready()) win.requestAnimationFrame(() => win.requestAnimationFrame(() => ready() && show()));
    });
    observer.observe(root, { attributes: true, attributeFilter: [VEIL, 'data-se-styled'] });
    const timer = setTimeout(show, SHOW_MS);
    veiled.set(win, show);
  };

  const forget = window.__seOverlayCardsParts.onWindowMade((entry) => {
    // Steam's classes for a dialog in a window of its own (sp.js)
    if (entry.window.document.documentElement.matches('.ModalDialogPopup.LegacyPopup')) veil(entry.window);
  });

  window.__seOverlayDialogs = {
    destroy() {
      forget();
      for (const show of [...veiled.values()]) show();
      delete window.__seOverlayDialogs;
    },
  };
})(window.__se);
