/*
 * A board panel (board.js adds it to its list): Favorites, your favorite games as wide capsules, three
 * down (six or more in a portrait window, by its height) and 3, 6 or 9 across by the panel's width, in pages (paged.js). A capsule opens the game's
 * page; its chip is the covers' (client/library/cover-state.css, their Status chips and Show chips
 * settings): Play or Install; resting on it opens the game's hover card (game-card.js); a right click is Steam's own game menu
 * (SE.openGameMenu). Its ⋯ menu: the order (the Library's
 * ten, SE.sortOrder), the corner's value on or off: what the order sorts by, nothing for
 * Alphabetical; only the installed ones, or all. Not on the board until turned on in the Panels menu.
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { imgTag, ownPanel, paged } = ns;
  const { live } = ns;

  const GAP = 8; // stage-panels.css: between capsules (--se-space-2)
  // A portrait window has the height for more
  const rowsMost = () => (innerHeight > innerWidth ? Math.max(6, Math.floor(innerHeight / 320)) : 3);
  const CAPSULE_W = 150; // at least this wide
  const CAPSULE_MOST = 260; // and about this at most: a bigger screen gets more across, not bigger ones
  const SHAPE = 215 / 460; // Steam's wide capsule
  const ALPHABETICAL = '1'; // Steam's ESortOption (SE.sortOrder)
  const KEEP_MS = 5000; // the board repaints on every Home change: the capsules are made at most this often

  const panel = () => ns.boardLayout().panels.find((p) => p.type === 'fav');

  const minutes = (app) => ns.playtimeOf(app).forever;
  // Null until Steam has its collections
  function favorites(sort, installed) {
    const all = ns.collectionApps('favorite');
    if (!all) return null;
    const apps = installed ? all.filter(isReady) : all;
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

  // capsules: a game's { id, html, art } (art: its picture's addresses)
  const cache = { at: 0, sig: '', apps: null, capsules: [] };
  function read() {
    const { sort, hours, installed } = panel()?.opts || { sort: ALPHABETICAL, hours: 'on', installed: 'off' };
    const chips = showChips();
    const sig = `${sort}|${hours}|${installed}|${chips}`;
    if (cache.apps && cache.sig === sig && Date.now() - cache.at < KEEP_MS) return cache;
    const apps = favorites(sort, installed === 'on');
    const queued = chips ? queuedApps() : null;
    const drives = SE.sortLabel.drives(apps || []);
    const capsules = (apps || []).map((app) => {
      const urls = ns.wideURLs(app);
      const html = capsuleHTML(app, urls, hours === 'on' ? valueHTML(app, sort, drives) : '', queued);
      return { id: String(app.appid), html, art: urls.join() };
    });
    return Object.assign(cache, { at: Date.now(), sig, apps, capsules });
  }

  /*
   * What the panel shows changes with nothing on Home changing. A download: Steam's feed (the active
   * one's progress goes straight to its chip). A game added, removed, installed, or friends starting
   * one: polled, since Steam tells none of them to a window's script; a pass only when one changed.
   * Off the board the poll rests and the feed is let go at its next word; a paint follows both again.
   */
  const CHECK_MS = 2000;
  const stateSig = () => {
    const sort = panel()?.opts.sort;
    return (ns.collectionApps('favorite') || [])
      .map((app) => `${app.appid}${SE.isInstalled(app) ? 'i' : ''}${sort === '10' ? friendsIn(app) : ''}`)
      .join();
  };

  function stopFollowing() {
    live.favorites?.poll?.disconnect();
    live.favorites?.unsubscribe?.();
    live.favorites = null;
    ns.gameCard.leave();
  }

  function follow(entry) {
    if (live.favorites) return;
    const following = (live.favorites = { state: stateSig(), queue: null });
    const refresh = () => {
      cache.apps = null;
      ns.schedule();
    };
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

  // The capsules: the ones that didn't change stay, one that did keeps its loaded picture
  function drawCapsules(entry, track, capsules, empty) {
    const before = entry.drawn || new Map(); // id → { html, art, node }
    if (!capsules.length) {
      if (entry.empty === empty) return;
      entry.empty = empty;
      entry.drawn = new Map();
      track.innerHTML = `<span class="se-hs-empty">${SE.esc(empty)}</span>`;
      paged.drawn(entry);
      return;
    }
    entry.empty = null;
    const drawn = new Map();
    const holder = document.createElement('template');
    for (const { id, html, art } of capsules) {
      const old = before.get(id);
      let node = old?.node;
      if (!old || old.html !== html) {
        holder.innerHTML = html;
        node = holder.content.firstElementChild;
        const picture = old?.art === art && old.node.querySelector('.se-hs-cap-img');
        if (picture) node.querySelector('.se-hs-cap-img')?.replaceWith(picture);
      }
      drawn.set(id, { html, art, node });
    }
    entry.drawn = drawn;
    const nodes = [...drawn.values()].map(({ node }) => node);
    const { children } = track;
    if (children.length === nodes.length && nodes.every((node, i) => node === children[i])) return;
    ns.gameCard.leave();
    // Only the ones in another place are moved: a panel on a later page stays there
    nodes.forEach((node, i) => {
      if (children[i] === node) return;
      if (children[i] && !nodes.includes(children[i])) children[i].replaceWith(node);
      else track.insertBefore(node, children[i] || null);
    });
    while (children.length > nodes.length) track.lastElementChild.remove();
    paged.drawn(entry);
  }

  const capsuleH = (W, cols) => Math.floor(((W - GAP * (cols - 1)) / cols) * SHAPE);
  const rowsFor = (cols) => Math.min(rowsMost(), Math.ceil((read().apps?.length || 0) / cols) || rowsMost());
  const rowsH = (rows, row) => rows * row + (rows - 1) * GAP;
  const acrossMost = (W) => Math.max(1, Math.floor((W + GAP) / (CAPSULE_W + GAP)));
  const across = (W) =>
    Math.min(Math.max(Math.ceil(((panel()?.span || 4) / 4) * 3), Math.ceil((W + GAP) / (CAPSULE_MOST + GAP))), acrossMost(W));

  function fitFavorites(entry, { W, H }) {
    if (!(W > 0 && H > 0)) return;
    let cols = across(W);
    // A shorter panel: smaller capsules, more across, before fewer rows
    while (cols < acrossMost(W) && rowsH(rowsFor(cols), capsuleH(W, cols)) > H + 1) cols++;
    const row = Math.min(capsuleH(W, cols), H);
    // As many rows as fit: more than rowsMost beside a taller panel
    const rows = Math.max(1, Math.floor((H + 1 + GAP) / (row + GAP)));
    paged.place(entry, { W, cols, rows, row, gap: GAP });
  }

  function paintFavorites(cell) {
    const entry = ownPanel(cell, 'se-hs-favs se-hs-paged', (el, self) => {
      el.innerHTML = paged.html('Favorites', { prev: 'Previous favorites', next: 'More favorites', back: 'Back to the first' });
      paged.wire(self);
      const appOf = (e) => {
        const id = e.target.closest('[data-app]')?.dataset.app;
        return id && self.apps.find((app) => String(app.appid) === id);
      };
      el.addEventListener('click', (e) => {
        if (paged.onClick(self, e)) return;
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
        if (!app || !SE.openGameMenu?.(app, e, { collectionId: 'favorite' })) return;
        e.preventDefault();
        e.stopPropagation();
      });
    });
    const { apps, capsules, sig } = read();
    entry.apps = apps || [];
    entry.total = entry.apps.length;
    const track = entry.el.querySelector('.se-news-track');
    const none = panel()?.opts.installed === 'on' ? 'None of your favorites is installed' : 'No favorites yet: right-click a game to add it';
    drawCapsules(entry, track, capsules, apps ? none : 'Loading favorites…');
    follow(entry);
    // Another order: from the first page again
    if (entry.order && entry.order !== sig) paged.toStart(entry);
    entry.order = sig;
    return { entry, grid: track, fit: fitFavorites };
  }

  ns.stopFavorites = stopFollowing;

  /* ---------- Its place on the board (board.js) ---------- */

  ns.FAVORITES_PANELS = {
    fav: {
      name: 'Favorites',
      desc: 'Your favorite games as capsules',
      span: 4,
      opts: {
        sort: SE.sortOrder.ids.map((id) => [id]),
        hours: [['on', 'On'], ['off', 'Off']],
        installed: [['off', 'Off'], ['on', 'On']],
      },
      labels: { sort: 'Sort by', hours: 'Sort value', installed: 'Installed only' },
      icons: { hours: 'corner-value', installed: 'drive' },
      // The Library's own orders, in the menu's place (board.js)
      lists: { sort: () => SE.sortOrder.rows() },
      brief: () => String(read().apps?.length || ''),
      ideal: (width, most) => {
        const cols = across(width);
        return Math.min(most, rowsH(rowsFor(cols), capsuleH(width, cols)));
      },
      share: 0.5, // of the room under the header, as What's New beside it (boardShare)
      paint: paintFavorites,
    },
  };
})(window.__se);
