/*
 * Continues millennium-window.js (see its header), listed before it: Steam's React, its modal
 * manager and its dialog frame, found once per window, and a theme dialog drawn in that frame.
 * The base reads these from window.__seMillenniumWindowParts. No listeners.
 */
((SE) => {
  const isComponent = (value) => typeof value === 'function' || Boolean(value?.$$typeof);

  // Steam's modal managers by window (SE.steam's modalManagers), when this window's opens legacy popups
  const managerRegistry = (registry) => typeof SE.run(() => registry.get(window))?.ShowLegacyPopupModal === 'function';

  // Found once per window: React and the modal managers never change after the client loads.
  let runtimeParts = null;

  function findRuntime(requireManager = true, onMissing = null) {
    const React = runtimeParts?.React || SE.steam.get('react');
    let modalManagers = runtimeParts?.modalManagers;
    if (React && requireManager && !modalManagers) {
      const registry = SE.steam.get('modalManagers');
      if (managerRegistry(registry)) modalManagers = registry;
    }
    if (React) runtimeParts = { React, modalManagers };
    const manager = modalManagers?.get(window);

    if (!React || (requireManager && !manager)) {
      onMissing?.(!React ? 'Steam React runtime was not found.' : 'Registered Library popup manager was not found.');
      return null;
    }

    return {
      React,
      modalManagers,
      showModal(element, owner, title, options, browser, actions) {
        let handle;
        const content = React.cloneElement(element, { closeModal: () => handle?.Close() });
        handle = manager.ShowLegacyPopupModal(
          title,
          content,
          { ...options, browserContext: browser || owner.browserInfo },
          actions
        );
        return handle;
      },
    };
  }

  // Steam's dialog frame, ModalPosition (client/shared/steam/dialogs.js)
  const modalFrame = () => SE.steam.get('modalFrame');

  // Opens a dialog in this window: Millennium's showModal (Steam's, never popped out), else the
  // window's own modal manager, as Steam's showModal does for an in-window dialog
  function showInWindow(element, onClosed) {
    const show = window.MILLENNIUM_API?.showModal;
    if (typeof show === 'function') return show(element, window, { bNeverPopOut: true, fnOnClose: onClosed });
    const manager = findRuntime()?.modalManagers?.get(window);
    if (typeof manager?.ShowModal !== 'function') throw new Error('No modal manager in the main window.');
    const handle = manager.ShowModal(element);
    handle?.ClosedPromise?.then?.(onClosed, onClosed);
    return handle;
  }

  /*
   * A theme dialog over the main window in Steam's frame (the dim, Esc and a click outside
   * close it): build(box, close) fills the theme's box once React has placed it and returns its
   * destroy, run when the dialog goes. → { close() }, or null when Steam's parts weren't found
   */
  function themeDialog(className, build) {
    const React = findRuntime(false)?.React;
    const Frame = React && modalFrame();
    if (!Frame) return null;
    let handle = null;
    let gone = false; // Steam closed it
    let wanted = false; // close() came before Steam handed the handle
    const close = () => {
      wanted = true;
      if (handle && !gone) SE.run(() => handle.Close());
    };
    const Host = () => {
      const ref = React.useRef(null);
      React.useEffect(() => {
        const destroy = SE.run(() => build(ref.current, close));
        return () => SE.run(() => destroy?.());
      }, []);
      return React.createElement('div', { ref, className, role: 'dialog', 'aria-modal': 'true' });
    };
    const element = React.createElement(Frame, { onEscKeypress: close, bHideCloseIcon: true }, React.createElement(Host));
    try {
      window.__seFriendsDock?.prepareModal?.();
      Promise.resolve(showInWindow(element, () => { gone = true; })).then(
        (result) => {
          handle = result;
          if (wanted && !gone) SE.run(() => result?.Close());
        },
        (error) => {
          gone = true;
          console.warn('[Steam Enhanced] Theme dialog:', error);
        }
      );
    } catch (error) {
      console.warn('[Steam Enhanced] Theme dialog:', error);
      return null;
    }
    return { close };
  }

  window.__seMillenniumWindowParts = { findRuntime, isComponent, modalFrame, showInWindow, themeDialog };
})(window.__se);
