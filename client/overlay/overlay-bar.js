/*
 * The overlay's bar (overlay-bar.css): the game's logo, the time, this session and the play time on
 * the left, Back to game and Exit game on the right, Steam's own toolbar between them in the
 * theme's icons. Before Back to game: Debug mode's error count and, while dev reload is on, the
 * profiler and element picker buttons.
 *
 * Nothing of Steam's moves in the page. Its toolbar is placed by CSS; its clock, session line, Exit
 * and Back to game only turn invisible, as the space between them sets the Game Recording timeline's
 * width. The timeline is a window of its own, over this one, left as Steam draws it.
 *
 * Steam's overlay stays as it is while any part is missing, with its toolbar as a list, in a
 * window too narrow for the bar (overlay-bar.css) and with Restyle the overlay off.
 */
((SE) => {
  window.__seOverlayBar?.destroy();
  const { C, el, t } = SE;

  const ATTR = 'data-se-ov';
  const OURS = '.se-ov-side';
  const TICK_MS = 1000;
  const TOOL_PX = 34; // a toolbar button and its gap, as narrow as they get before a figure goes
  // Steam's windows by its toolbar's names; one that isn't here keeps Steam's icon
  const TOOLS = new Set([
    'GameOverview', 'Achievements', 'Notes', 'Timer', 'Guides', 'Discussions', 'Workshop', 'DLC', 'Screenshots',
    'FriendsList', 'Browser', 'Controller', 'SoundtrackPlayer', 'AIContentReport', 'Timeline', 'Settings',
  ]);
  const TOOLBAR = `.${C.ToolbarContainer}`;
  const SEL = Object.freeze({
    clock: `.${C.TimeStats} .${C.CurrentTime}`,
    date: `.${C.TimeStats} .${C.CurrentDate}`,
    exit: `.${C.TimeStats} .${C.ExitGameBtn}`,
    back: `.${C.BackToGameBtn}`,
    backKey: `.${C.KBShortcut}`,
  });
  const root = document.documentElement;
  const find = (sel) => document.querySelector(sel);

  // Steam's overlay for this window: its store lives in the window that owns SteamUIStore
  const instanceOf = () => {
    for (const win of SE.owners()) {
      const list = SE.run(() => win.SteamUIStore?.WindowStore?.OverlayWindows);
      const own = Array.isArray(list) && list.find((inst) => SE.run(() => inst.BrowserWindow) === window);
      if (own) return own;
    }
    return null;
  };
  const overlayOf = () => SE.run(() => instanceOf()?.DesktopOverlay) || null;

  const sessionText = (overlay) => {
    const start = Number(SE.run(() => overlay.time_session_start)) || 0;
    if (!start) return '–';
    const minutes = Math.max(0, Math.floor((Date.now() / 1000 - start) / 60));
    const h = Math.floor(minutes / 60);
    return h ? t('{h} h {min} min', { h, min: minutes % 60 }) : t('{n} min', { n: minutes });
  };

  const timeOf = (minutes) =>
    minutes < 60 ? t('{n} min', { n: Math.round(minutes || 0) }) : t('{n} h', { n: (minutes / 60).toLocaleString(undefined, { maximumFractionDigits: 1 }) });

  // Each button marked with its window (overlay-bar.css draws its icon). Only some carry the name as
  // a class, so it's read from Steam's props; Minimize windows has none
  const markTools = (toolbar, overlay) => {
    for (const node of toolbar.querySelectorAll(`.${C.ToolbarButton}`)) {
      const known = node.getAttribute('data-se-ov-tool');
      if (known && known !== 'Minimize' && known !== 'Restore') continue;
      const name = known ? '' : SE.fromProps(node, 14, (props) => props.windowType) || '';
      if (!name) SE.attr(node, 'data-se-ov-tool', overlay.has_minimized_windows ? 'Restore' : 'Minimize');
      else if (TOOLS.has(name)) SE.attr(node, 'data-se-ov-tool', name);
    }
  };

  const button = (className, icon, press) => {
    const node = el('button', className);
    node.type = 'button';
    const glyph = el('span', `se-ov-icon ${icon}`);
    glyph.setAttribute('aria-hidden', 'true');
    const label = el('span', 'se-ov-label');
    node.append(glyph, label);
    // Looked up at each press: Steam may have drawn its button again
    node.addEventListener('click', () => find(press)?.click());
    return { node, label };
  };

  // part: its choice in the In the bar setting (settings-schema-areas.js overlay-bar-parts), which hides it
  const stat = (label, part) => {
    const node = el('div', 'se-ov-stat');
    node.dataset.seOvPart = part;
    const value = el('b');
    node.append(el('span', null, label), value);
    return { node, value };
  };

  /*
   * The dev hotkeys (core/core.js) in the game's overlay, while dev/live-reload.json is on: its page
   * never gets a key, so while the overlay shows, a one-pixel see-through window of our own holds
   * them (overlay-keys.js's way) and runs each Ctrl+Shift press for the page: its own core.js hands
   * them over through `__seDevKeysTo`. A click into one of Steam's widgets or a card's field takes the
   * keys, as any window does; the overlay shown again gives them back.
   */
  const devKeys = () => {
    let on = false;
    let win = null;
    let wait = 0;
    const close = () => {
      clearTimeout(wait);
      const was = win;
      win = null;
      SE.run(() => was?.close());
    };
    const open = () => {
      const parts = window.__seOverlayCardsParts;
      if (!on || document.visibilityState !== 'visible' || (win && !win.closed) || !parts?.overlayWindow) return;
      const scale = devicePixelRatio || 1;
      const made = parts.overlayWindow('SteamEnhancedDevKeys', { width: 1, height: 1, left: Math.round(screenX * scale), top: Math.round(screenY * scale) }, { opacity: '0' });
      if (!made) return;
      win = made;
      const run = (code) => window.__seDevHotkeys?.run(code);
      made.__seDevKeysTo = run;
      // Where its core.js isn't there to hand them over
      made.addEventListener('keydown', (event) => {
        if (!event.ctrlKey || !event.shiftKey || event.metaKey) return;
        event.preventDefault();
        run(event.code);
      });
      const box = el('input');
      made.document.body.append(box);
      wait = parts.whenUp(() => {
        parts.giveKeys(made);
        box.focus();
      });
    };
    const shown = () => (document.visibilityState === 'visible' ? open() : close());
    document.addEventListener('visibilitychange', shown);
    window.__seDevHotkeys?.whenDev(() => {
      on = true;
      open();
    });
    return {
      destroy() {
        on = false;
        document.removeEventListener('visibilitychange', shown);
        close();
      },
    };
  };

  // Debug mode's count of errors kept for its report (core/runtime.js SE.debug): a notice, nothing to press
  const errorBadge = () => {
    const node = el('span', 'se-ov-errors');
    node.setAttribute('role', 'status');
    const draw = () => {
      const count = (SE.debug?.on && Number(SE.run(() => SE.debug.count?.())) || 0);
      node.hidden = !count;
      if (!count) return;
      SE.setText(node, String(count));
      SE.attr(node, 'title', t.n(count, '{n} error kept for the debug report', '{n} errors kept for the debug report'));
    };
    const off = SE.run(() => SE.debug?.subscribe?.(draw));
    const offSettings = SE.settings?.on(draw); // Debug mode turned on or off
    draw();
    return {
      node,
      destroy() {
        if (typeof off === 'function') SE.run(off);
        offSettings?.();
      },
    };
  };

  let playtimeHidden = () => false; // no room for it beside the rest
  const createView = (toolbar) => {
    const sizes = SE.scopedVars('se-ov-sizes', [TOOLBAR, '.se-ov-start']);
    const back = button('se-ov-back', 'se-ov-icon-play', SEL.back);
    const key = el('kbd');
    back.label.append(t('Back to game'), key);
    const time = stat(t('Time'), 'time');
    const session = stat(t('This session'), 'session');
    const total = stat(t('Play time'), 'playtime');
    const recent = stat(t('Last two weeks'), 'recent');
    const exit = button('se-ov-exit', 'se-ov-icon-power', SEL.exit);
    const start = el('div', 'se-ov-side se-ov-start');
    const logo = el('div', 'se-ov-logo');
    logo.dataset.seOvPart = 'logo';
    const stats = el('div', 'se-ov-stats');
    stats.append(time.node, session.node, total.node, recent.node);
    start.append(logo, stats);
    const end = el('div', 'se-ov-side se-ov-end');
    const dev = devKeys();
    const errors = errorBadge();
    end.append(errors.node, back.node, exit.node);

    let logoOf = 0;
    const drawLogo = (appid) => {
      if (!appid || appid === logoOf) return;
      logoOf = appid;
      const name = () => logo.replaceChildren(el('span', null, SE.gameName(appid)));
      logo.replaceChildren(SE.art.img(SE.logoURLs(appid), 'se-ov-logo-img', name));
    };

    // Steam reads the play time only while someone asks for it
    let unwatch = null;
    const drawPlaytime = ({ node, value }, minutes) => {
      node.hidden = !Number.isFinite(minutes);
      if (!node.hidden) SE.setText(value, timeOf(minutes));
    };

    const sync = () => {
      const overlay = overlayOf();
      const whole =
        SE.settings?.get('overlay') !== 'off' && toolbar.matches(`.${C.LocationBottom}`) &&
        overlay && find(SEL.clock) && find(SEL.exit) && find(SEL.back);
      SE.attr(root, ATTR, whole ? '' : null);
      if (!whole) return;
      SE.setText(time.value, find(SEL.clock).textContent);
      SE.attr(time.node, 'title', find(SEL.date)?.textContent || null);
      SE.setText(session.value, sessionText(overlay));
      unwatch ??= SE.run(() => overlay.WatchPlaytime()) || null;
      drawPlaytime(total, overlay.playtime_forever);
      drawPlaytime(recent, overlay.playtime_last_two_weeks);
      SE.setText(exit.label, find(SEL.exit).textContent); // "Stop streaming" in Remote Play Together
      // Steam writes "(undefined)" before the shortcut setting loads
      const keys = find(SEL.backKey)?.textContent.replace(/[()]/g, '').trim();
      SE.setText(key, keys && keys !== 'undefined' ? keys : '');
      drawLogo(Number(overlay.appid) || 0);
      markTools(toolbar, overlay);
      sizes.set('--se-ov-tools', `${toolbar.querySelectorAll(`.${C.ToolbarButton}`).length * TOOL_PX}px`);
    };

    // The toolbar's middle keeps clear of both sides, whatever their words' length; the left one drops
    // its last figures where the rest leaves it no room. Whether Play time is one of them is read here,
    // as a figure or their row changes size, never on a pass (Game Overview asks on each)
    let wrapped = false;
    const resized = new ResizeObserver(() => {
      sizes.set('--se-ov-start', `${start.offsetWidth}px`);
      sizes.set('--se-ov-end', `${end.offsetWidth}px`);
      // Turned off in In the bar (no offsetParent) counts too: Game Overview shows it then
      const first = [...stats.children].find((node) => node.offsetParent);
      wrapped = !total.node.hidden && (!total.node.offsetParent || total.node.offsetTop > first.offsetTop);
    });
    for (const node of [start, end, stats, time.node, session.node, total.node]) resized.observe(node);
    playtimeHidden = () => wrapped;

    document.body.append(start, end);
    sync();
    // A press on Minimize windows turns its icon
    const onPress = () => setTimeout(sync);
    toolbar.addEventListener('click', onPress);
    // No Steam event covers the clock, the session or a toolbar without that button
    const loop = SE.poll(sync, TICK_MS);
    const offSettings = SE.settings?.on(sync);

    return {
      destroy() {
        playtimeHidden = () => false;
        loop.disconnect();
        toolbar.removeEventListener('click', onPress);
        SE.run(() => unwatch?.());
        offSettings?.();
        dev.destroy();
        errors.destroy();
        resized.disconnect();
        sizes.clear();
        SE.attr(root, ATTR, null);
        for (const node of toolbar.querySelectorAll('[data-se-ov-tool]')) node.removeAttribute('data-se-ov-tool');
        start.remove();
        end.remove();
      },
    };
  };

  // Steam takes its toolbar away under a game's own dialogs and the on-screen keyboard: ours goes too
  const mounted = SE.mount(
    'Overlay bar',
    () => document.querySelectorAll(TOOLBAR),
    createView,
    { sync: true, scope: TOOLBAR, ignore: SE.inside(OURS) }
  );

  window.__seOverlayBar = {
    instance: instanceOf, // the cards' too (overlay-cards.js), as are the next two
    timeOf,
    playtimeHidden: () => playtimeHidden(),
    destroy() {
      mounted.destroy();
      delete window.__seOverlayBar;
    },
  };
})(window.__se);
