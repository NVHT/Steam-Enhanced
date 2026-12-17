/*
 * Steam's native React tooltip component, found by SE.steam (client/shared/steam/ui.js).
 */
((SE) => {
  if (window.__seNativeTooltips) return;

  // React, ReactDOM and the tooltip, and the library divider's class (client/shared/steam/ui.js)
  const findComponents = () => SE.steam.get('tooltip');
  const findLibraryDivider = () => SE.steam.get('libraryDivider');

  let cachedApi = null;
  const resolve = () => {
    if (cachedApi) return cachedApi;
    const found = findComponents();
    if (!found) return null;
    cachedApi = {
      ...found, // React, DOM, Tooltip
      get libraryDivider() {
        return findLibraryDivider() || undefined;
      },
    };
    return cachedApi;
  };

  window.__seNativeTooltips = { resolve };
})(window.__se);
