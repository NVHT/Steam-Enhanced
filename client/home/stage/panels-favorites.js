/*
 * Board panels of games (board.js adds them to its list): Favorites, Recent games, Recently added, Your games (chosen in a
 * picker, localStorage se-home-fav-pick), and one for each collection
 * chosen in the Panels menu (stage-settings.js), its games as wide capsules, three
 * down (six or more in a portrait window, by its height) and 3, 6 or 9 across by the panel's width, in pages (paged.js). A capsule opens the game's
 * page; its chip is the covers' (client/library/cover-state.css, their Status chips and Show chips
 * settings): Play or Install; resting on it opens the game's hover card (game-card.js); a right click is Steam's own game menu
 * (SE.openGameMenu). Its ⋯ menu: the order (the Library's
 * ten, SE.sortOrder), the corner's value on or off: what the order sorts by, nothing for
 * Alphabetical; only the installed ones, or all; a collection's own page. Favorites and Recently
 * added are on the board by default (board.js), the rest once turned on in the Panels menu.
 *   ns.collectionPanel.typeOf(id)  a collection's panel type; .idOf(type) back, '' for another panel's
 *   ns.collectionPanel.make(type)  its panel, as FAVORITES_PANELS holds Favorites'
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { imgTag, ownPanel, paged } = ns;

  const GAP = 8; // stage-panels.css: between capsules (--se-space-2)
  // A portrait window has the height for more
  const rowsMost = () => (innerHeight > innerWidth ? Math.max(6, Math.floor(innerHeight / 320)) : 3);
  const CAPSULE_W = 150; // at least this wide
  const CAPSULE_MOST = 260; // and about this at most: a bigger screen gets more across, not bigger ones
  const SHAPE = 215 / 460; // Steam's wide capsule
  // Steam's ESortOption (SE.sortOrder)
  const ALPHABETICAL = '1';
  const LAST_PLAYED = '5';
  const DATE_ADDED = '7';
  const BATCH = 108; // capsules drawn at first, and more as the last nears: a collection can hold thousands
  const KEEP_MS = 5000; // the board repaints on every Home change: the capsules are made at most this often

  const minutes = (app) => ns.playtimeOf(app).forever;
  // The games in an order; null with none to read (Steam's collections not in yet, or this one deleted)
  function gamesOf(all, sort, installed) {
    if (!all) return null;
    const apps = installed ? all.filter(isReady) : all;
    // Without Steam's comparisons, found by a scan of its modules: only the other orders need them
    if (sort === LAST_PLAYED) return ns.sorted(apps, 'recent');
    if (sort === DATE_ADDED) return ns.sorted(apps, 'added');
    const compare = sort === ALPHABETICAL ? null : SE.sortOrder.compare(sort);
    return (compare && SE.run(() => apps.sort(compare))) || ns.sorted(apps, 'az');
  }

  // The covers' chip settings (client/library/cover-state.js draws those)
  const showChips = () => SE.settings?.get('cover-chips') !== 'off';
  const SHORTCUT = 1073741824; // k_EAppType_Shortcut: a non-Steam game, nothing to install
  const isReady = (app) => app.app_type === SHORTCUT || SE.isInstalled(app);
  const COMING_SOON = 13; // Steam's display_status: nothing to play or install yet
  const CHIPS = { ready: 'Play', install: 'Install', update: 'Downloading' };
  const queuedApps = () => {
    const feed = SE.downloadFeed;
    const ids = (SE.run(() => feed.queue()) || []).map((item) => Number(item.appid));
    const active = Number(feed?.overview?.update_appid) || 0;
    return { active, all: new Set([...ids, active]) };
  };
  function chipHTML(app, queued) {
    if (Number(app.display_status) === COMING_SOON) return '';
    const state = queued.all.has(app.appid) ? 'update' : isReady(app) ? 'ready' : 'install';
    const label = SE.esc(`${CHIPS[state]} ${app.display_name || ''}`);
    // The game downloading now keeps its chip in view, as on covers
    const active = app.appid === queued.active ? ' data-active' : '';
    return `<button type="button" class="se-cover-chip" data-state="${state}"${active} aria-label="${label}" data-se-tip="${CHIPS[state]}" data-se-tip-dir="top"${state === 'update' ? ' disabled' : ''}></button>`;
  }

  // Steam's own progress, as its covers say it (rounded down): -1 with none to get (it asks for a
  // missing one)
  const achievementsOf = (app) => {
    const progress = SE.global('appAchievementProgressCache', (c) => typeof c.GetAchievementProgress === 'function');
    return SE.run(() => (progress.BGameHasAchievements(app.appid) ? Math.floor(progress.GetAchievementProgress(app.appid)) : -1));
  };
  const friendsIn = (app) =>
    SE.run(() => SE.global('friendStore', (f) => typeof f.GetCountFriendsInGame === 'function').GetCountFriendsInGame(app.appid)) || 0;
  const DATE = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const dated = (time) => (time > 0 ? { text: DATE.format(time * 1000) } : null);
  const scored = (score) => (score > 0 ? { text: String(score), tone: score >= 70 ? 'good' : score >= 50 ? 'mixed' : 'bad' } : null);

  // What each order sorts by, as a collection's List view says it (Steam's ESortOption); null: nothing
  // to say. Alphabetical has no value of its own
  const worded = (order, extra) => (app) => SE.sortLabel.of(order, app, null, extra?.(app));
  const VALUES = {
    2: worded(2, (app) => ({ ach: achievementsOf(app) })),
    4: (app) => (minutes(app) ? { text: ns.hours(minutes(app)) } : null),
    5: (app) => (app.rt_last_time_played ? { text: SE.day(app.rt_last_time_played) } : null),
    6: (app) => dated(SE.run(() => app.GetCanonicalReleaseDate())),
    7: (app) => dated(app.rt_purchased_time),
    8: (app, drives) => (SE.isInstalled(app) ? SE.sortLabel.of(8, app, null, { drives }) : null),
    9: (app) => scored(app.metacritic_score),
    10: (app) => (friendsIn(app) ? { text: `${friendsIn(app)} playing` } : null),
    11: worded(11),
  };

  function valueHTML(app, sort, drives) {
    const label = VALUES[sort]?.(app, drives);
    if (!label) return '';
    const tone = label.fill === '100%' ? 'done' : label.tone;
    return `<span class="se-hs-cap-value"${tone ? ` data-tone="${tone}"` : ''}${label.fill ? ` style="--se-tag-fill: ${label.fill}"` : ''}>${SE.esc(label.text)}</span>`;
  }

  const capsuleHTML = (app, urls, value, queued) => {
    const name = SE.esc(app.display_name || '');
    return (
      // data-se-uninstalled: Dim uninstalled games (options/library/dim-uninstalled.css)
      `<div class="se-hs-cap" data-app="${app.appid}"${isReady(app) ? '' : ' data-se-uninstalled'}>` +
      `<button type="button" class="se-hs-cap-open" aria-label="${name}"><span>${name}</span>` +
      `${urls.length ? imgTag(urls, 'se-hs-cap-img') : ''}</button>` +
      (queued ? chipHTML(app, queued) : '') +
      value +
      '</div>'
    );
  };

  const capsuleH = (W, cols) => Math.floor(((W - GAP * (cols - 1)) / cols) * SHAPE);
  const rowsH = (rows, row) => rows * row + (rows - 1) * GAP;
  const acrossMost = (W) => Math.max(1, Math.floor((W + GAP) / (CAPSULE_W + GAP)));

  const CHECK_MS = 2000;
  const followed = new Set(); // the panels following what they show, each its stop

  /*
   * A panel of games, as the board's panel `type`: collection `id`'s, or source()'s. title(), desc() and
   * link({ button(), refresh }) for the board's menus, words for an empty one, order its own sort.
   */
  function gamesPanel(type, { id, source = () => ns.collectionApps(id), title, desc, words, link, order: own = ALPHABETICAL }) {
    const panel = () => ns.boardLayout().panels.find((p) => p.type === type);

    // capsules: a game's { id, html, art } (art: its picture's addresses)
    const cache = { at: 0, sig: '', apps: null, capsules: [], drawn: 0 };
    let limit = BATCH;
    const refresh = () => {
      cache.apps = null;
      ns.schedule();
    };
    let shown = null; // the panel's element, for its ⋯ button
    const links = () => link?.({ button: () => shown?.querySelector('[data-panel-menu]'), refresh }) || null;
    function read() {
      const { sort, hours, installed } = panel()?.opts || { sort: own, hours: 'on', installed: 'off' };
      const chips = showChips();
      const sig = `${sort}|${hours}|${installed}|${chips}`;
      if (cache.sig !== sig) limit = BATCH;
      if (cache.apps && cache.sig === sig && cache.drawn === limit && Date.now() - cache.at < KEEP_MS) return cache;
      const apps = gamesOf(source(), sort, installed === 'on');
      const queued = chips ? queuedApps() : null;
      const drives = SE.sortLabel.drives(apps || []);
      const capsules = (apps || []).slice(0, limit).map((app) => {
        const urls = ns.wideURLs(app);
        const html = capsuleHTML(app, urls, hours === 'on' ? valueHTML(app, sort, drives) : '', queued);
        return { id: String(app.appid), html, art: urls.join() };
      });
      return Object.assign(cache, { at: Date.now(), sig, apps, capsules, drawn: limit });
    }

    /*
     * What the panel shows changes with nothing on Home changing. A download: Steam's feed (the active
     * one's progress goes straight to its chip). A game added, removed, installed, or friends starting
     * one: polled, since Steam tells none of them to a window's script; a pass only when one changed.
     * Off the board the poll rests and the feed is let go at its next word; a paint follows both again.
     */
    const stateSig = () => {
      const sort = panel()?.opts.sort;
      const games = (source() || [])
        .map((app) => `${app.appid}${SE.isInstalled(app) ? 'i' : ''}${sort === '10' ? friendsIn(app) : ''}`)
        .join();
      return `${title()}|${games}`;
    };

    let following = null;
    function stopFollowing() {
      following?.poll?.disconnect();
      following?.unsubscribe?.();
      following = null;
      followed.delete(stopFollowing);
      ns.gameCard.leave();
    }

    function follow(entry) {
      if (following) return;
      following = { state: stateSig(), queue: null };
      followed.add(stopFollowing);
      const onDownloads = () => {
        if (!entry.el.isConnected) {
          stopFollowing();
          return;
        }
        const { active, all } = queuedApps();
        const queue = `${active}|${[...all].sort().join()}`;
        if (following.queue !== null && queue !== following.queue) refresh();
        following.queue = queue;
        const chip = active && entry.el.querySelector(`[data-app="${active}"] > .se-cover-chip`);
        const percent = Number(SE.downloadFeed.overview?.overall_percent_complete);
        if (chip && Number.isFinite(percent)) SE.cssVar(chip, '--se-chip-progress', `${percent}%`);
      };
      following.unsubscribe = SE.downloadFeed?.subscribe(onDownloads);
      following.poll = SE.poll(() => {
        const state = stateSig();
        if (state === following.state) return;
        following.state = state;
        refresh();
      }, CHECK_MS, { active: () => entry.el.isConnected });
    }

    const rowsFor = (cols) => Math.min(rowsMost(), Math.ceil((read().apps?.length || 0) / cols) || rowsMost());
    const across = (W) =>
      Math.min(Math.max(Math.ceil(((panel()?.span || 4) / 4) * 3), Math.ceil((W + GAP) / (CAPSULE_MOST + GAP))), acrossMost(W));

    function fitGames(entry, { W, H }) {
      if (!(W > 0 && H > 0)) return;
      let cols = across(W);
      // A shorter panel: smaller capsules, more across, before fewer rows
      while (cols < acrossMost(W) && rowsH(rowsFor(cols), capsuleH(W, cols)) > H + 1) cols++;
      const row = Math.min(capsuleH(W, cols), H);
      // As many rows as fit: more than rowsMost beside a taller panel
      const rows = Math.max(1, Math.floor((H + 1 + GAP) / (row + GAP)));
      paged.place(entry, { W, cols, rows, row, gap: GAP });
    }

    function paintGames(cell) {
      const entry = ownPanel(cell, 'se-hs-favs se-hs-paged', (el, self) => {
        el.innerHTML = paged.html(title(), { prev: 'Previous games', next: 'More games', back: 'Back to the first' });
        paged.wire(self);
        const appOf = (e) => {
          const id = e.target.closest('[data-app]')?.dataset.app;
          return id && self.apps.find((app) => String(app.appid) === id);
        };
        el.addEventListener('click', (e) => {
          if (paged.onClick(self, e)) return;
          if (e.target.closest('.se-hs-start')) {
            links()?.run();
            return;
          }
          const app = appOf(e);
          if (!app) return;
          const state = e.target.closest('.se-cover-chip')?.dataset.state;
          if (state === 'ready') SE.runGame(app);
          // Steam's install dialog
          else if (state === 'install') SE.steamCall('URL', 'ExecuteSteamURL', `steam://install/${app.appid}`);
          else SE.navigate(`/library/app/${app.appid}`);
        });
        const { gameCard } = ns;
        const onEnter = (e) => {
          const app = appOf(e);
          if (app) gameCard.enter(e.target.closest('[data-app]'), app);
          else gameCard.leave();
        };
        el.addEventListener('pointerover', onEnter);
        el.addEventListener('pointerleave', gameCard.leave);
        el.addEventListener('focusin', (e) => e.target.matches(':focus-visible') && onEnter(e));
        el.addEventListener('focusout', gameCard.leave);
        el.addEventListener('pointerdown', gameCard.leave);
        el.querySelector('.se-news-track').addEventListener('scroll', gameCard.leave, { passive: true });
        el.addEventListener('contextmenu', (e) => {
          gameCard.leave();
          const app = appOf(e);
          if (!app || !SE.openGameMenu?.(app, e, { collectionId: id })) return;
          e.preventDefault();
          e.stopPropagation();
        });
      }, type);
      shown = entry.el;
      // A collection renamed, or Steam's collections in since
      const name = title();
      SE.setText(entry.el.querySelector('.se-hs-nh'), name);
      SE.attr(entry.el.querySelector('[data-panel-menu]'), 'aria-label', `${name} settings`);
      SE.attr(cell, 'aria-label', name);
      const { apps, capsules, sig } = read();
      entry.apps = apps || [];
      entry.total = entry.apps.length;
      const none = panel()?.opts.installed === 'on' ? words.notInstalled : words.none;
      // Steam's collections are in (Favorites always exists), and this one isn't among them
      const missing = ns.collectionApps('favorite') ? words.gone : 'Loading games…';
      // Nothing yet: a button for it, where the panel has one (words.start, its link's)
      const start = apps && words.start && !source()?.length ? `<button type="button" class="se-hs-start">${words.start}</button>` : '';
      paged.fill(entry, capsules, {
        empty: `<span class="se-hs-empty">${SE.esc(apps ? none : missing)}${start}</span>`,
        art: '.se-hs-cap-img',
        onMove: ns.gameCard.leave,
        onNear: (near) => {
          if (!near || limit >= entry.total) return;
          limit += BATCH;
          ns.schedule();
        },
      });
      follow(entry);
      // Another order: from the first page again
      if (entry.order && entry.order !== sig) paged.toStart(entry);
      entry.order = sig;
      return { entry, grid: entry.el.querySelector('.se-news-track'), fit: fitGames };
    }

    return {
      get name() {
        return title();
      },
      get desc() {
        return desc();
      },
      span: 4,
      opts: {
        // The first is the default (board.js panelOpts)
        sort: [own, ...SE.sortOrder.ids.filter((order) => order !== own)].map((order) => [order]),
        hours: [['on', 'On'], ['off', 'Off']],
        installed: [['off', 'Off'], ['on', 'On']],
      },
      labels: { sort: 'Sort by', hours: 'Sort value', installed: 'Installed only' },
      icons: { hours: 'corner-value', installed: 'drive' },
      // The Library's own orders, in the menu's place (board.js)
      lists: { sort: () => SE.sortOrder.rows() },
      link: links,
      brief: () => String(read().apps?.length || ''),
      ideal: (width, most) => {
        const cols = across(width);
        return Math.min(most, rowsH(rowsFor(cols), capsuleH(width, cols)));
      },
      share: 0.5, // of the room under the header, as What's New beside it (boardShare)
      paint: paintGames,
    };
  }

  ns.stopGamePanels = () => [...followed].forEach((stop) => stop());

  /* ---------- Your games: chosen in the picker ---------- */

  const PICKS_KEY = 'se-home-fav-pick';
  const libraryIn = () => Boolean(SE.run(() => SE.appStore().allApps.length));
  const appById = (id) => SE.run(() => SE.appStore().GetAppOverviewByAppID(Number(id)));
  const chosenGames = () => (libraryIn() ? (SE.picker.read(PICKS_KEY) || []).map(appById).filter(Boolean) : null);

  // The whole library to tick, what's chosen first
  function chooseGames(button, refresh) {
    if (!button) return;
    const library = ns.sorted(ns.libraryGames(), 'az'); // once: the search filters it at each letter
    // Read as a row is drawn, not for the whole library
    const row = (app) => ({
      id: String(app.appid),
      name: app.display_name,
      get sub() {
        return ns.hoursText(app);
      },
      get img() {
        return SE.coverURLs(app, SE.appStore());
      },
    });
    SE.picker.open(button, {
      key: PICKS_KEY,
      title: 'Choose games',
      placeholder: 'Search your library',
      empty: 'Loading games…',
      clearable: true,
      defaults: () => [],
      onChange: refresh,
      items: (q) => {
        const chosen = new Set(SE.picker.read(PICKS_KEY) || []);
        const found = library.filter((app) => !q || String(app.display_name || '').toLowerCase().includes(q));
        const mine = found.filter((app) => chosen.has(String(app.appid)));
        const rest = found.filter((app) => !chosen.has(String(app.appid)));
        return [
          { label: 'Chosen', rows: mine.map(row) },
          { label: mine.length ? 'Library' : '', rows: rest.map(row) },
        ];
      },
    });
  }

  /* ---------- Their place on the board (board.js) ---------- */

  ns.FAVORITES_PANELS = {
    fav: gamesPanel('fav', {
      id: 'favorite',
      title: () => 'Favorites',
      desc: () => 'Your favorite games as capsules',
      words: { none: 'No favorites yet: right-click a game to add it', notInstalled: 'None of your favorites is installed' },
    }),
    recent: gamesPanel('recent', {
      source: () => (libraryIn() ? ns.recentApps() : null),
      order: LAST_PLAYED,
      title: () => 'Recent games',
      desc: () => 'What you played last',
      words: { none: 'No games played yet', notInstalled: 'None of your recent games is installed' },
    }),
    added: gamesPanel('added', {
      source: () => (libraryIn() ? ns.addedApps() : null),
      order: DATE_ADDED,
      title: () => 'Recently added',
      desc: () => 'The newest games in your library',
      words: { none: 'No games added yet', notInstalled: 'None of your newest games is installed' },
    }),
    picks: gamesPanel('picks', {
      source: chosenGames,
      title: () => 'Your games',
      desc: () => 'Games you choose yourself',
      words: { none: 'No games chosen yet', notInstalled: 'None of your games is installed', start: 'Choose games' },
      link: ({ button, refresh }) => ({ name: 'Choose games', icon: 'plus', run: () => chooseGames(button(), refresh) }),
    }),
  };

  // Encoded: the type goes into attributes and selectors, and an id can be any text
  const PREFIX = 'col-';
  const typeOf = (id) => PREFIX + encodeURIComponent(id);
  const idOf = (type) => {
    if (typeof type !== 'string' || !type.startsWith(PREFIX)) return '';
    return SE.run(() => decodeURIComponent(type.slice(PREFIX.length))) || '';
  };

  function make(type) {
    const id = idOf(type);
    const count = () => ns.collectionApps(id)?.length;
    return gamesPanel(type, {
      id,
      title: () => ns.collectionName(id) || 'Collection',
      desc: () => (count() == null ? 'Collection' : `Collection · ${count().toLocaleString()} ${count() === 1 ? 'game' : 'games'}`),
      words: { gone: 'This collection is gone', none: 'No games in this collection yet', notInstalled: 'None of these games is installed' },
      link: () =>
        (ns.collectionName(id)
          ? { name: 'Open collection', icon: 'folder', run: () => SE.navigate(`/library/collection/${encodeURIComponent(id)}`) }
          : null),
    });
  }

  ns.collectionPanel = { typeOf, idOf, make };
})(window.__se);
