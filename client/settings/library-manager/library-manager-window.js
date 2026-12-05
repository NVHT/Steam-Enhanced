/*
 * Library Manager opens in › Window (Theme settings › Millennium, `library-manager-open`):
 * Millennium's drawer in a Steam popup window of its own. Millennium mounts the drawer as its
 * state component (the drawer's context provider, which reads the plugin and theme lists itself)
 * around the drawer. Both are read once from the main window's drawer and rendered again in the
 * popup (millennium-window.js's popup runtime), the drawer opened there (its context's openMenu) and
 * the window closed with it. Ctrl+2, Millennium's shortcut, opens the window instead of the main
 * window's drawer while Window is chosen. The theme's Library Manager files run in the popup too
 * (client/loader.js, by its title); [data-se-lm-window] on its <html> lets library-manager.css fill it.
 *   window.__seLibraryManagerWindow  { open() → whether it opened (false: the drawer as before), destroy() }
 */
((SE) => {
  window.__seLibraryManagerWindow?.destroy();

  const TITLE = 'Library Manager'; // client/loader.js picks the popup's files by it
  let handle = null;

  const chosen = () => SE.settings?.get('library-manager-open') === 'window';

  // Millennium's state component and drawer, and the drawer's context, from the main window's drawer:
  // the context provider is the fiber whose value can open the drawer; its child is the drawer, its
  // parent the state
  function drawerParts() {
    const el = document.querySelector('.MillenniumDesktopSidebar');
    for (let fiber = SE.liveFiber(el), depth = 0; fiber && depth < 10; fiber = fiber.return, depth++) {
      const value = fiber.memoizedProps?.value;
      // The provider's type: its context (React 19), or an object holding it (older React)
      const context = fiber.type?._context || (fiber.type?.$$typeof && fiber.type);
      if (!context || typeof value?.openMenu !== 'function' || !('isOpen' in value)) continue;
      const drawer = fiber.child?.type;
      const state = fiber.return?.type;
      return typeof drawer === 'function' && typeof state === 'function' ? { context, drawer, state } : null;
    }
    return null;
  }

  function open() {
    if (handle) return true;
    const runtime = window.__seMillenniumWindow?.popupRuntime?.();
    const parts = drawerParts();
    if (!runtime?.React || typeof runtime.showModal !== 'function' || !parts) return false;
    const { React } = runtime;
    const { context, drawer, state } = parts;
    let result = null;

    // Inside Millennium's state: opens the drawer at once, and closes the window once it closes
    // (its close button, Ctrl+2 in the window, a click outside it)
    function Opener() {
      const value = React.useContext(context);
      const opened = React.useRef(false);
      const markWindow = React.useCallback((node) => {
        node?.ownerDocument?.documentElement.setAttribute('data-se-lm-window', '');
      }, []);
      React.useEffect(() => {
        if (value.isOpen) opened.current = true;
        else if (!opened.current) value.openMenu();
        else result?.Close();
      }, [value.isOpen]);
      return React.createElement('div', { ref: markWindow, style: { display: 'contents' } }, React.createElement(drawer));
    }

    const release = () => {
      if (handle === result) handle = null;
    };
    try {
      result = runtime.showModal(React.createElement(state, null, React.createElement(Opener)), window, TITLE, {
        bForcePopOut: true,
        bNeverPopOut: false,
        bHideMainWindowForPopouts: false,
        popupWidth: 1180,
        popupHeight: 780,
        strTitle: TITLE,
        fnOnClose: release,
      }, undefined, { bHideActions: false });
    } catch {
      return false; // Steam's popup refused: the drawer as before
    }
    if (typeof result?.Close !== 'function') return false;
    handle = result;
    result.ClosedPromise?.then?.(release, release);
    return true;
  }

  // Ctrl+2 while Window is chosen: the window, ahead of Millennium's own handler on the document
  const onKey = (event) => {
    if (!event.ctrlKey || event.altKey || event.shiftKey || event.key !== '2' || !chosen()) return;
    if (!open()) return; // no window: Millennium opens its drawer as before
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  addEventListener('keydown', onKey, true);

  // Another place chosen while the window is up: it closes
  const offSettings = SE.settings?.on(() => {
    if (!chosen()) handle?.Close();
  });

  window.__seLibraryManagerWindow = {
    open: () => chosen() && open(),
    destroy() {
      removeEventListener('keydown', onKey, true);
      offSettings?.();
      handle?.Close();
      handle = null;
      delete window.__seLibraryManagerWindow;
    },
  };
})(window.__se);
