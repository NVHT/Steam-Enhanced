/*
 * Steam's parts, part 1 of 6 (the bridge: core/runtime-steam.js SE.steam): its stores and the
 * library's data. Listed with stores, dialogs, menus, friends, services and ui.js ahead of every
 * feature; each only defines, nothing is looked up until asked.
 */
((SE) => {
  const { run, steam } = SE;
  const fnSource = (fn) => (typeof fn === 'function' ? run(() => Function.prototype.toString.call(fn)) || '' : '');

  steam.define('libraryArt', {
    note: 'Steam’s library art lists (GetHeaderImages): core/runtime-art.js',
    global: ['appDetailsStore', (s) => typeof s.GetHeaderImages === 'function'],
    module: {
      marks: ['GetHeaderImagesForAppId', 'BHasRecentlyLaunched'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v?.GetHeaderImages === 'function'),
    },
  });

  steam.define('whatsNewStore', {
    note: 'What’s New events (GetWhatsNewEvents): client/shared/news-feed.js',
    global: ['libraryEventStore', (s) => typeof s.GetWhatsNewEvents === 'function'],
    module: {
      marks: ['GetWhatsNewEvents', 'm_vecHomeBestEventsForUser'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v?.GetWhatsNewEvents === 'function'),
    },
  });

  steam.define('uiStore', {
    note: 'The library’s filters (SelectCollectionsAppFilterOption): client/library/ready-filter.js',
    global: ['uiStore', (s) => typeof s.SelectCollectionsAppFilterOption === 'function'],
    module: {
      marks: ['m_collectionsAppFilter'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v?.SelectCollectionsAppFilterOption === 'function'),
    },
  });

  /*
   * Steam's comparisons as its module build writes them (sort → compare, ties by name), over the
   * stores it keeps on window: that build only calls them inside its render
   */
  const BY_SORT = {
    4: (a, b) => b.minutes_playtime_forever - a.minutes_playtime_forever,
    5: (a, b) => b.rt_last_time_played - a.rt_last_time_played,
    9: (a, b) => (b.metacritic_score || 0) - (a.metacritic_score || 0),
    6: (a, b) => {
      const [x, y] = [a.GetCanonicalReleaseDate(), b.GetCanonicalReleaseDate()];
      const [ax, by] = [x === 0 && a.BIsUnreleased(), y === 0 && b.BIsUnreleased()];
      return ax && by ? 0 : ax ? -1 : by ? 1 : y - x;
    },
    8: (a, b) => (a.installed && !b.installed ? -1 : b.installed && !a.installed ? 1 : Number(b.size_on_disk || 0) - Number(a.size_on_disk || 0)),
    10: (a, b) => {
      const friends = SE.global('friendStore');
      return friends.GetFriendsInGame(b.appid).length - friends.GetFriendsInGame(a.appid).length;
    },
    2: (a, b) => {
      const cache = SE.global('appAchievementProgressCache');
      const pct = (app) => (cache.BGameHasAchievements(app.appid) ? cache.GetAchievementProgress(app.appid) : -1);
      return pct(b) - pct(a);
    },
    11: (a, b) => (a.review_score === b.review_score ? b.review_percentage - a.review_percentage : b.review_score - a.review_score),
    7: (a, b) => (b.rt_purchased_time || 0) - (a.rt_purchased_time || 0),
  };

  steam.define('sortCompare', {
    note: 'Steam’s comparison for a library sort order (sort → compare): client/library/sort-segments.js',
    module: {
      marks: ['.metacritic_score||0', '.CompareSortAs('],
      pick: (src, id, req) => {
        const found = steam.exportsOf(req, id).filter((value) => typeof value === 'function');
        return found.length === 1 ? found[0] : null;
      },
    },
    fallback: () => {
      if (!SE.global('appStore', (s) => typeof s.CompareSortAs === 'function')) return null;
      return (sort) => (a, b) => (BY_SORT[sort] && run(BY_SORT[sort], a, b)) || SE.global('appStore').CompareSortAs(a, b);
    },
  });

  // Told by its source text, never by calling exports to see
  steam.define('steamUIConfig', {
    note: 'Steam’s SteamUIConfig (DEV_MODE): client/shared/debug-report.js',
    module: {
      marks: ['DEV_MODE:!1', 'SteamUIConfig expected'],
      pick: (src, id, req) => {
        const fn = steam.exportsOf(req, id).find((v) => fnSource(v).includes('SteamUIConfig expected'));
        return fn ? run(() => fn(true)) : null;
      },
    },
  });
})(window.__se);
