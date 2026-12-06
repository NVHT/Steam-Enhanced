/*
 * Overlay: fitting to the screen, start and the API (`destroy()`).
 *
 * Part of client/overlay/ (see context.js).
 */
((SE) => {
  const ns = window.__seOverlayParts;
  if (!ns) return;
  const { ATTR, LOGO_ATTR, SCROLL_ATTR, SEL, TICK_MS, VIEW_ATTR, WINDOW_TICK_MS, achievementsCache, applyBackdrops, applyTrim, buildCard, caches, centerWidgets, checkNewScreenshot, enabled, flushSave, friendStore, friendsInGame, guidesCache, newsCache, readStats, recentCache, renderOverview, renderTabs, renderTime, replacedButtons, root, scheduleRender, screenshotsCache, setStat, setText, setView, syncToolbar } = ns;
  const { live } = ns;

  /* ---------- Fit to the screen ---------- */

  const BOTTOM_GAP = 32;
  const FIT_MIN = 160;

  const updateScrollHint = (wrap) => {
    const more = wrap.scrollHeight - wrap.clientHeight - wrap.scrollTop > 1;
    SE.attr(wrap, SCROLL_ATTR, more ? '' : null);
  };

  // The rail and drawer take the height left under the header, and the open
  // view scrolls inside the drawer, so the column never runs off the screen.
  const fitOverview = (body, wrap) => {
    const bodyTop = body.getBoundingClientRect().top;
    const bottom = Math.max(bodyTop + FIT_MIN, innerHeight - BOTTOM_GAP);
    SE.cssVar(body, '--se-ov-body-h', `${Math.floor(bottom - bodyTop)}px`);
    const top = wrap.getBoundingClientRect().top;
    SE.cssVar(wrap, '--se-ov-avail', `${Math.max(FIT_MIN, Math.floor(bottom - top))}px`);
    updateScrollHint(wrap);
  };

  // The overlay shortcut as Steam's hidden Back to game shows it ("(Shift+Tab)"), so a change in
  // Settings › In Game shows here too; Shift+Tab stays until Steam has drawn its own
  const renderBackKey = ({ back, backKey }) => {
    const key = document.querySelector(SEL.backKey)?.textContent.replace(/[()]/g, '').trim();
    if (!key || key === 'undefined') return; // Steam writes "(undefined)" before the setting loads
    setText(backKey, key);
    SE.attr(back, 'aria-keyshortcuts', key);
  };

  const render = () => {
    const host = document.querySelector(SEL.timeStats);
    if (!host) return;
    live.ui ||= buildCard();
    // React may replace the host; re-attach on the next tick when it does.
    if (live.ui.card.parentNode !== host) host.prepend(live.ui.card);
    if (live.ui.body.parentNode !== host) host.append(live.ui.body);

    const stats = readStats();
    const nativeLogo = document.querySelector(SEL.logo);
    const src = nativeLogo?.currentSrc || nativeLogo?.src || '';
    if (src && live.ui.logo.getAttribute('src') !== src) {
      live.ui.logo.src = src;
      applyTrim(live.ui.logo, src);
    }
    SE.attr(live.ui.logo, 'hidden', src ? null : '');
    SE.attr(live.ui.name, 'hidden', src || !stats.name ? '' : null);
    setText(live.ui.name, stats.name);
    // Only hide Steam's centred logo once ours has taken its place.
    SE.attr(root, LOGO_ATTR, src ? '' : null);

    setStat(live.ui.stats.session, stats.session);
    setStat(live.ui.stats.total, stats.total);
    setStat(live.ui.stats.recent, stats.recent);
    renderTime(live.ui.time);
    renderBackKey(live.ui.tabs);

    renderOverview(live.ui.overview, stats.appid);
    syncToolbar();
    const inGame = stats.appid ? friendsInGame(stats.appid).length : 0;
    const online = (SE.run(() => friendStore().allFriends) || []).filter(f => SE.run(() => f.persona.is_online)).length;
    renderTabs(live.ui.tabs, {
      achievements: live.achData?.total ? `${live.achData.unlocked} / ${live.achData.total} · ${Math.round((live.achData.unlocked / live.achData.total) * 100)}%` : '',
      friends: [inGame && SE.t.n(inGame, '{n} in game', '{n} in game'), SE.t.n(online, '{n} online', '{n} online')].filter(Boolean).join(' · '),
    });
    fitOverview(live.ui.body, live.ui.overview.wrap);
  };

  const teardown = () => {
    live.ui?.card.remove();
    live.ui?.body.remove();
    for (const replaced of replacedButtons) replaced.release();
    live.view = 'overview';
    SE.attr(live.ui?.overview.wrap, VIEW_ATTR, null);
    SE.attr(root, LOGO_ATTR, null);
  };

  function sync() {
    const on = enabled();
    SE.attr(root, ATTR, on ? '' : null);
    if (on) SE.run(render);
    else teardown();
  }

  // The overlay window exists (hidden) from game launch: warm every cache once at load, so the
  // column is filled the first time it opens; while it's open, sync keeps them fresh
  const prefetch = () => {
    if (!enabled()) return;
    const appid = readStats().appid;
    if (!appid) return;
    achievementsCache.get(appid);
    recentCache.get(appid);
    screenshotsCache.get(appid);
    guidesCache.get(appid);
    newsCache.get(appid);
    SE.run(checkNewScreenshot);
  };

  // The view each opening starts on ("Opens on", client/shared/settings/settings.js); Last view keeps it
  const openingView = () => SE.settings?.get('overlay-open') || 'overview';

  // Unlocks made while playing should show as soon as the overlay opens.
  const onVisibility = () => {
    if (document.visibilityState !== 'visible') {
      ns.releaseKeys();
      flushSave();
      ns.listState.tab = null; // the achievements list opens on its setting's tab again
      const view = openingView();
      return setView(view === 'last' ? live.view : view); // setView drops a view switched off
    }
    achievementsCache.expire();
    SE.run(checkNewScreenshot);
    sync();
  };
  document.addEventListener('visibilitychange', onVisibility);
  addEventListener('resize', scheduleRender);
  // The open view switched off in Views: back to the overview
  const offSettings = SE.settings?.on(() => setView(live.view));

  applyBackdrops();
  sync();
  // No Steam event covers the overlay's game stats, play time or toolbar state: 1 s while it's
  // shown, paused when hidden. Window centring needs 100 ms (the overlay can move its widgets
  // without a resize).
  const loop = SE.poll(sync, TICK_MS);
  const windowLoop = SE.poll(() => enabled() && centerWidgets(), WINDOW_TICK_MS);
  SE.run(prefetch);

  window.__seOverlay = {
    destroy() {
      loop.disconnect();
      windowLoop.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      removeEventListener('resize', scheduleRender);
      offSettings?.();
      ns.stopRender();
      ns.releaseKeys();
      teardown();
      applyBackdrops(true);
      for (const cache of caches) cache.clear();
      live.wrapObserver?.disconnect();
      live.wrapObserver = live.wrapObserved = null;
      live.wrapWidth = 0;
      live.ui = null;
      live.instance = null;
      SE.attr(root, ATTR, null);
    },
  };

  Object.assign(ns, { sync, updateScrollHint });
})(window.__se);
