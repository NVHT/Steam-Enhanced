/*
 * The native Library switch: opens Steam's own Library list beside the page when it can.
 */
((SE) => {
  const ns = window.__seDownloadsParts;
  if (!ns) return;
  const { live } = ns;

  // Steam's router (client/shared/steam/ui.js); a miss is retried now and then, not every frame
  const NATIVE_RETRY_MS = 30000;
  let nativeSwitch;
  let nativeRetryAt = 0;

  function enableNativeLibrary(page) {
    if (live.restoreLibraryRoute || performance.now() < nativeRetryAt) return;
    nativeRetryAt = performance.now() + NATIVE_RETRY_MS;
    const router = SE.steam.get('router');
    const React = SE.steam.get('react');
    const prototype = router?.Switch.prototype;
    const render = prototype?.render;
    if (typeof render !== 'function' || !React?.cloneElement) return;

    function withLibrary() {
      const output = render.call(this);
      const routes = this.props.children;
      if (!Array.isArray(routes) || routes.length !== 2) return output;
      const [downloads, library] = routes;
      if (downloads?.props?.path !== '/library/downloads' ||
          library?.type !== router.Route || library.props.path !== '/library') return output;
      nativeSwitch = this;
      const location = this.props.location;
      const path = location?.pathname || SE.run(() => SE.mainWindow()?.LocationPathName);
      if (path !== '/library/downloads' && path !== '/library/downloads/') return output;

      return React.createElement('div', { className: 'se-dl-native-layout' },
        React.createElement('div', { className: 'se-dl-native-list' },
          React.cloneElement(library, {
            location,
            computedMatch: { path: '/library', url: '/library', isExact: false, params: {} },
          })
        ),
        React.createElement('div', { className: 'se-dl-native-content' }, output)
      );
    }

    prototype.render = withLibrary;
    live.restoreLibraryRoute = () => {
      live.restoreLibraryRoute = undefined; // the list can be asked for again (Beside Downloads back on)
      nativeRetryAt = 0;
      if (prototype.render === withLibrary) {
        prototype.render = render;
        nativeSwitch?.forceUpdate();
      }
    };
    // Reloading the theme on Downloads needs one render of the mounted switch.
    for (let fiber = SE.liveFiber(page); fiber; fiber = fiber.return) {
      if (fiber.type === router.Switch && fiber.stateNode?.props?.children?.[0]?.props?.path === '/library/downloads') {
        fiber.stateNode.forceUpdate();
        break;
      }
    }
  }

  Object.assign(ns, { enableNativeLibrary });
})(window.__se);
