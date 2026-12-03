/*
 * What the stage reads from the library: its games, a collection's, a game's wide capsule and hours,
 * and the orders they're sorted in.
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { appStore, collectionStore, hours } = ns;

  const { run } = SE;

  /**
   * A game's wide capsule: its header copies (SE.headerURLs: Steam's own list first), then the
   * file Steam names for it (newer games keep theirs under a hashed path, so a bare header.jpg
   * can miss), then its hero art.
   */
  function wideURLs(app) {
    const s = appStore();
    const list = SE.headerURLs(app.appid, s);
    if (app.header_filename) list.push(`/assets/${app.appid}/${app.header_filename}`, `${ns.CDN(app.appid)}/${app.header_filename}`);
    list.push(...SE.heroURLs(app.appid, s));
    return [...new Set(list)];
  }

  // A collection's games, or null when Steam has no such collection. Falls back to the user
  // collection list if the lookup comes back empty.
  const collectionApps = (id) => {
    if (!id) return null;
    const c =
      run(() => collectionStore().GetCollection(id)) ||
      run(() => [...collectionStore().userCollections].find((col) => col?.id === id));
    return c ? run(() => [...c.visibleApps]) || [] : null;
  };
  const hoursText = (app) => {
    const { forever } = ns.playtimeOf(app);
    return forever ? hours(forever) : 'Not played';
  };

  const libraryGames = () => run(() => appStore().allApps.filter((a) => SE.isLibraryGame(a))) || [];

  // By name, or the last played first
  const sorted = (list, k) =>
    list.slice().sort(
      k === 'recent'
        ? (a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0)
        : (a, b) => String(a.sort_as || a.display_name || '').localeCompare(String(b.sort_as || b.display_name || ''))
    );

  Object.assign(ns, { collectionApps, hoursText, libraryGames, sorted, wideURLs });
})(window.__se);
