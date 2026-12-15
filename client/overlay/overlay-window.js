/*
 * Part of the overlay's cards (overlay-cards.js): the cards' shared parts (styles overlay-window.css):
 * a head's menus, search field and Keep on screen; the windows of our own a card uses. Kept on screen,
 * a card's panel is a window of our own over the game (`ownPanel`); what's written at length is typed
 * in a window of our own laid over the card's part (`overWindow`, Notes' editor), since only a window
 * of its own gets the keys you type in a game.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const ATTR = 'data-se-ov-window'; // on the window's <html>: panel (a card's kept on screen), editor (`overWindow`)
  const PANEL_MIN = { width: 200, height: 48 };
  const GRIP = 18; // the corner a window is sized by, in its own pixels
  const LOOK_MS = 50; // how often a window still being made or placed is looked at
  const SHOW_MS = 1500; // a window that won't take its place is shown anyway
  // Steam puts a new window in its old place a moment after showing it: asked for again, this often at most
  const NUDGES = 5;
  // A window of our own: Steam's EPopupCreationFlags see-through, no taskbar button, no shadow
  const OWN_FLAGS = 256 | 8 | 16384;
  const OWN_UP_MS = 200; // a new overlay window is shown, and takes the keys, only once it's up

  // The window whose popup manager makes the overlay's windows (Steam's shared page)
  const ownerOf = () => [...SE.owners()].find((owner) => run(() => owner.g_PopupManager)) || null;

  /*
   * A window of our own in the game's overlay, as Steam's popup manager makes its own there: `box` its
   * { width, height, left, top } in the screen's pixels; its <html> and <body> see-through and unscrolled,
   * with `look`'s styles too. Its window, or null.
   */
  parts.overlayWindow = (name, box, look = {}) => {
    // Steam takes an overlay window's place in CSS pixels and scales them itself (STEAM-NOTES.md)
    const css = (n) => Math.round(n / (devicePixelRatio || 1));
    const dimensions = { width: Math.max(1, css(box.width)), height: Math.max(1, css(box.height)), left: css(box.left), top: css(box.top) };
    const owner = ownerOf();
    const Popups = run(() => owner.g_PopupManager.constructor);
    const info = run(() => window.__seOverlayBar.instance()?.params.browserInfo);
    if (!Popups?.CreatePopup || !info) return null;
    const made = run(() => Popups.CreatePopup(name, {
      title: '',
      dimensions,
      eCreationFlags: OWN_FLAGS,
      target_browser: info,
      owner_window: owner,
    }));
    const win = made?.popup;
    if (!win) return null;
    const styles = { background: 'transparent', overflow: 'hidden', ...look };
    for (const node of [win.document.documentElement, win.document.body]) {
      for (const [prop, value] of Object.entries(styles)) node.style.setProperty(prop, value, 'important');
    }
    return win;
  };
  // Runs `fn` once a new overlay window is up; returns its timer
  parts.whenUp = (fn) => setTimeout(() => run(fn), OWN_UP_MS);
  // Shown and given the keys, as Steam lets a new overlay window have them: asked all three ways (STEAM-NOTES.md)
  parts.giveKeys = (win) => {
    const steam = win.SteamClient.Window;
    steam.ShowWindow();
    steam.BringToFront();
    steam.SetKeyFocus(true);
  };
  // Steam gives a window of our own no title, so the loader took it for a desktop window: Settings' look and all
  const desktopLook = (doc, on) => {
    const sheets = doc.getElementById('se-sheets');
    if (sheets) sheets.disabled = !on;
  };

  /*
   * Runs `fn` with each window Steam makes for this game's overlay (its popup record), before
   * anything is drawn in it. Returns the cancel.
   */
  parts.onWindowMade = (fn) => {
    const manager = run(() => ownerOf().g_PopupManager);
    const created = run(() => manager.AddPopupCreatedCallback((entry) => run(() => {
      const pid = entry.browser_info?.m_unPID;
      if (pid && pid === window.__seOverlayBar.instance()?.params.browserInfo.m_unPID) fn(entry); // else another game's
    })));
    // The manager lives in Steam's shared page, which outlives the game's overlay
    const forget = () => {
      removeEventListener('pagehide', forget);
      run(() => created?.Unregister?.());
    };
    addEventListener('pagehide', forget);
    return forget;
  };

  // The theme's look for a window of our own: spec.sheets (its files), the options' and `spec.words()`
  const styles = (spec) => {
    const links = el('style');
    links.textContent = [...(window.__seClient?.sheets || [])]
      .filter(([file]) => spec.sheets.test(file)).map(([, url]) => `@import url("${url}");`).join('\n');
    const options = el('style');
    options.textContent = document.getElementById('se-options')?.textContent || '';
    const words = el('style');
    words.textContent = spec.words?.() || '';
    return [links, options, words];
  };
  parts.styles = styles; // for a window of Steam's too (overlay-browser.js)

  /*
   * A button's menu in such a window: `menu` holds its buttons, hidden until `show(true)`;
   * `closed()` runs when Escape closes it.
   */
  parts.menu = (doc, opener, menu, closed) => {
    const items = () => [...menu.querySelectorAll('button')];
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    opener.setAttribute('aria-haspopup', 'menu');
    const show = (on) => {
      if (menu.hidden === !on) return;
      menu.hidden = !on;
      opener.setAttribute('aria-expanded', String(on));
      if (on) (items().find((item) => item.getAttribute('aria-checked') === 'true') || items()[0])?.focus();
    };
    menu.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      const all = items();
      if (event.key === 'Escape') {
        show(false);
        closed();
      } else if (step && all.length) all[(all.indexOf(doc.activeElement) + step + all.length) % all.length].focus();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    const outside = (event) => {
      if (!menu.contains(event.target) && !opener.contains(event.target)) show(false);
    };
    doc.addEventListener('pointerdown', outside, true);
    return { show, drop: () => run(() => doc.removeEventListener('pointerdown', outside, true)) };
  };

  /*
   * A labelled pick and its menu of choices (Media's game, order and export settings, Friends' status):
   * `set(items, current)` with items { id, name }, `picked(id)` on a choice.
   */
  parts.choice = ({ button, icon }, label, picked) => {
    const box = el('div', 'se-ov-choice');
    const menu = el('div', 'se-ov-menu');
    const name = el('span');
    const opener = button('se-ov-pick se-ov-sort', '', () => {
      menus.show(menu.hidden);
      if (!menu.hidden) place();
    });
    opener.append(el('span', 'se-ov-choice-label', label), name, icon('chevron'));
    box.append(opener, menu);
    const menus = parts.menu(document, opener, menu, () => opener.focus());
    /*
     * Kept inside the card, whose edge clips it: below the pick, else above it where there's more
     * room, its right edge on the pick's when it would run past the card's; read once, as it opens
     */
    const place = () => {
      delete menu.dataset.up;
      delete menu.dataset.end;
      menu.style.maxHeight = '';
      const bound = (box.closest('.se-ov-card') || document.documentElement).getBoundingClientRect();
      const at = opener.getBoundingClientRect();
      const { width, height } = menu.getBoundingClientRect();
      const gap = 12; // the menu's 4px offset, and 8px kept from the card's edge
      const below = bound.bottom - at.bottom - gap;
      const above = at.top - bound.top - gap;
      const up = height > below && above > below;
      if (up) menu.dataset.up = '';
      if (at.left + width > bound.right - 8) menu.dataset.end = '';
      if (height > (up ? above : below)) menu.style.maxHeight = `${Math.max(120, up ? above : below)}px`;
    };
    let drawn = '';
    return {
      node: box,
      set(items, current) {
        SE.setText(name, items.find((one) => one.id === current)?.name || '');
        const sig = JSON.stringify([items, current]);
        if (sig === drawn) return;
        drawn = sig;
        menu.replaceChildren(...items.map((one) => {
          const item = button('se-ov-menu-item', '', () => {
            menus.show(false);
            opener.focus();
            picked(one.id);
          });
          item.setAttribute('role', 'menuitemradio');
          item.setAttribute('aria-checked', String(one.id === current));
          item.title = one.name; // whole, where the menu cuts it
          item.append(el('span', null, one.name));
          return item;
        }));
      },
      drop: menus.drop,
    };
  };

  // Such a window's search field: what's typed goes to `typed`, the X (unless `bare`) or Escape clears it
  parts.searchField = ({ button, icon }, label, typed, { bare = false } = {}) => {
    const node = el('label', 'se-ov-search');
    const input = el('input');
    input.type = 'text';
    input.spellcheck = false;
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    const clear = button('se-ov-search-clear', t('Clear search'), () => {
      input.value = '';
      input.focus();
      typed('');
    });
    clear.append(icon('close-sm'));
    input.addEventListener('input', () => typed(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !input.value) return;
      event.preventDefault();
      event.stopPropagation();
      clear.click();
    });
    node.append(icon('search'), input, ...(bare ? [] : [clear]));
    return { node, input, clear };
  };

  /*
   * A card's Keep on screen and how see-through Steam's window `name` is there, shown while it's kept:
   * `press(on)` keeps it or lets it go; `isPinned()` when it isn't Steam's to tell. Returns
   * `{ nodes, update() }`.
   */
  parts.keepControls = (ns, name, press, isPinned) => {
    const { overlay, button, icon, slider, setSlider } = ns;
    const pinned = isPinned || (() => !!run(() => overlay().BWindowPinned(name)));
    const opacity = () => run(() => overlay().GetPinnedWindowOpacity(name)) || 1;
    const see = slider('', t('Opacity'), 10, 100, (value) => {
      run(() => overlay().SetPinnedWindowOpacity(name, value / 100));
      ns.sync();
    });
    const seeText = el('span', 'se-ov-card-count');
    const look = el('div', 'se-ov-look');
    look.append(el('span', 'se-ov-look-name', see.title), see, seeText);
    const pin = button('se-ov-pick se-ov-pin', t('Keep on screen'), () => press(!pinned()));
    pin.append(icon('pin'), el('span', null, t('Keep on screen')));
    return {
      nodes: [look, pin],
      update() {
        const on = pinned();
        pin.setAttribute('aria-pressed', String(on));
        look.hidden = !on;
        setSlider(see, Math.round(opacity() * 100));
        SE.setText(seeText, `${Math.round(opacity() * 100)}%`);
      },
    };
  };

  /*
   * A panel kept over the game in a window of our own (overlay-keys.js), pinned through its own
   * SteamClient as Steam pins its widget windows, so it stays once the overlay closes. spec: `name`
   * (the window's), `window` (Steam's window whose opacity setting is the panel's), `own` (its box's
   * class) and `box` (the class of the part drawn in), `sheets` (the theme files it takes), `words()`
   * (CSS text, optional), `placeKey` (localStorage, the screen's pixels), `width` / `height` (CSS px it
   * starts at), `start(scale)` (where it starts out, [left, top] in the screen's pixels), `fit` (as tall
   * as what it shows, `'both'` as wide too; else sized by its corner), `made(win)` (optional, returns its undo).
   * Returns `{ follow(on), close() }`: `follow` on every pass (on: it's kept and the bar's there) gives
   * the part to draw in, or null.
   */
  parts.ownPanel = (ns, spec) => {
    let own = null; // its window
    let upWait = 0;
    let panel = null; // { win, node, styles, sizes, undo, size }
    let place = null; // where it was last seen, in the screen's pixels
    let wanted = null; // the saved place it's moved to once up, null once it's there: nothing's saved before
    let upAt = 0;
    const opacity = () => run(() => ns.overlay().GetPinnedWindowOpacity(spec.window)) || 1;

    const open = () => {
      if (own && !own.closed) return;
      const scale = devicePixelRatio || 1;
      const read = run(() => JSON.parse(localStorage.getItem(spec.placeKey)));
      const saved = Array.isArray(read) && read.length >= 2 && read.every(Number.isFinite) ? read : null;
      const [x, y, w, h] = saved || spec.start(scale);
      const width = Math.round(spec.fit || !w ? spec.width * scale : w);
      const height = Math.round(spec.fit || !h ? spec.height * scale : h);
      // On this screen, whatever the last one's size was
      const edge = (at, from, room, size) => Math.round(Math.max(from, Math.min(at, from + room - size)));
      const left = edge(x, screenX * scale, innerWidth * scale, width);
      const top = edge(y, screenY * scale, innerHeight * scale, height);
      own = parts.overlayWindow(spec.name, { width, height, left, top }, { margin: '0' });
      if (!own) {
        SE.debug.note(`${spec.name} window not made`, 'overlay');
        return;
      }
      const win = own;
      win.document.body.append(el('div', spec.own));
      place = saved;
      wanted = saved ? [left, top, width, height] : [];
      upAt = Infinity;
      // Up, then pinned by its own SteamClient, as Steam's pinned windows are
      upWait = parts.whenUp(() => {
        win.SteamClient.Window.ShowWindow();
        win.SteamClient.Overlay.SetWindowPinned(true);
        upAt = performance.now();
        moveTo(win);
      });
    };
    // CreatePopup's place doesn't hold for an overlay window: moved there as it's read, in the same units
    const moveTo = async (win) => {
      if (!wanted?.length) return;
      const spot = SE.windowPlace(win, true);
      await run(() => spot.read())?.catch(() => null);
      if (win !== own || !wanted) return;
      if (!spec.fit && wanted.length === 4) spot.size(wanted[2], wanted[3]);
      spot.move(wanted[0], wanted[1]);
    };
    // Where it's been dragged or sized, kept for next time: read while the overlay is open, the only time it moves
    const notePlace = async (win) => {
      const at = await run(() => SE.windowPlace(win, true).read())?.catch(() => null); // closed meanwhile
      if (!at || win !== own) return;
      const now = (spec.fit ? [at.x, at.y] : [at.x, at.y, at.width, at.height]).map(Math.round);
      // Not saved until it's reached the saved place (or gave up on it): its first place isn't yours
      if (wanted) {
        const there = wanted.slice(0, 2).every((n, i) => Math.abs(n - now[i]) < 2);
        if (!there && performance.now() - upAt < SHOW_MS) return;
        wanted = null;
      }
      if (place?.every((n, i) => n === now[i])) return;
      place = now;
      run(() => localStorage.setItem(spec.placeKey, JSON.stringify(now)));
    };
    const drop = () => {
      if (!panel) return;
      const { win, node, styles, sizes, undo } = panel;
      panel = null;
      run(undo);
      run(() => sizes?.disconnect());
      run(() => {
        for (const part of [node, ...styles]) part.remove();
        const html = win.document.documentElement;
        html.removeAttribute(ATTR);
        html.style.opacity = '';
        desktopLook(win.document, true);
      });
    };
    const close = () => {
      clearTimeout(upWait);
      drop();
      const win = own;
      own = null;
      run(() => win?.close());
    };
    const build = (win, frame) => {
      const doc = win.document;
      const node = el('div', spec.box);
      const look = styles(spec);
      doc.head.append(...look);
      desktopLook(doc, false);
      doc.documentElement.setAttribute(ATTR, 'panel');
      frame.append(node);
      let sizes = null;
      if (spec.fit) {
        // As big as what it shows
        sizes = new win.ResizeObserver(([entry]) => {
          const box = entry.borderBoxSize[0];
          const width = spec.fit === 'both' ? Math.ceil(box.inlineSize) : spec.width;
          const height = Math.ceil(box.blockSize);
          if (!width || !height || !panel || panel.size === `${width} ${height}`) return;
          panel.size = `${width} ${height}`;
          const scale = win.devicePixelRatio || 1;
          run(() => SE.windowPlace(win, true).size(width * scale, height * scale));
        });
        sizes.observe(node);
      } else {
        run(() => win.SteamClient.Window.SetResizeGrip(GRIP, GRIP));
        run(() => win.SteamClient.Window.SetMinSize(PANEL_MIN.width, PANEL_MIN.height));
      }
      panel = { win, node, styles: look, sizes, undo: spec.made?.(win), size: '' };
    };

    const follow = (on) => {
      if (on) open();
      else if (own) close();
      const win = (own && !own.closed && own) || null;
      if (panel && (panel.win !== win || !panel.node.isConnected)) drop();
      const frame = win && run(() => win.document.querySelector(`.${spec.own}`));
      if (!frame) return null;
      if (!panel) build(win, frame);
      win.document.documentElement.style.opacity = opacity();
      if (run(() => ns.overlay().overlay_active)) notePlace(win);
      return panel.node;
    };
    return { follow, close };
  };

  /*
   * A window of our own laid over a part of the overlay's page and given the keys, for writing at
   * length (Notes' editor): the page itself never gets them (STEAM-NOTES.md, key focus in the overlay).
   * See-through round its box, unseen until it's in place, so the page's part shows till then. spec:
   * `name`, `own` (its box's class), `sheets`, `words()` (optional), `made(win, box)` (draws in it before
   * it's up; returns its undo, run while it's still there) and `up(win)` (once it has the keys). Returns `{ follow(part), close() }`:
   * `follow` on every pass with the page's part it covers (null closes it) gives its box once it's up
   * and in place, else null.
   */
  parts.overWindow = (ns, spec) => {
    let own = null; // { win, box, wait, undo, bars, upAt, shown, key, tries, settled }
    let look = 0;

    const close = () => {
      clearTimeout(look);
      if (!own) return;
      const { win, wait, undo, bars } = own;
      own = null;
      clearTimeout(wait);
      run(undo);
      run(bars);
      run(() => win.close());
    };
    /*
     * Where the page's part is, in the screen's pixels: [left, top, width, height]. Read again only once
     * it's resized, the window is or the cards' nodes changed (a card added or dropped beside it moves
     * it): follow runs on every pass, which reads no geometry.
     */
    let seen = null; // { part, at, drop }
    const forget = () => {
      if (seen) run(seen.drop);
      seen = null;
    };
    const placeOf = (part) => {
      if (seen?.part !== part) {
        forget();
        const mine = { part, at: null };
        const stale = () => { mine.at = null; };
        const sizes = new ResizeObserver(stale);
        sizes.observe(part);
        const moves = SE.watch(stale, { scope: '.se-ov-cards', ignore: (node) => part.contains(node), sync: true });
        addEventListener('resize', stale);
        mine.drop = () => {
          sizes.disconnect();
          moves.disconnect();
          removeEventListener('resize', stale);
        };
        seen = mine;
      }
      if (!seen.at) {
        const rect = part.getBoundingClientRect();
        const scale = devicePixelRatio || 1;
        seen.at = [screenX + rect.left, screenY + rect.top, rect.width, rect.height].map((n) => Math.round(n * scale));
      }
      return seen.at;
    };
    const open = ([left, top, width, height]) => {
      const win = parts.overlayWindow(spec.name, { left, top, width, height }, { margin: '0' });
      if (!win) {
        SE.debug.note(`${spec.name} window not made`, 'overlay');
        return;
      }
      const doc = win.document;
      doc.documentElement.style.opacity = 0; // seen once it's in place
      doc.documentElement.setAttribute(ATTR, 'editor');
      desktopLook(doc, false);
      doc.head.append(...styles(spec));
      const box = el('div', spec.own);
      doc.body.append(box);
      const mine = { win, box, upAt: 0, shown: false, key: '', tries: 0, settled: false, bars: window.__seScrollbars?.attach(doc) };
      mine.undo = run(() => spec.made(win, box));
      mine.wait = parts.whenUp(() => {
        parts.giveKeys(win);
        mine.upAt = performance.now();
        spec.up?.(win);
        ns.sync();
      });
      own = mine;
    };
    // CreatePopup's place doesn't hold for an overlay window: moved there as it's read, in the same units
    const settle = async (mine, want) => {
      const spot = SE.windowPlace(mine.win, true);
      const has = await run(() => spot.read())?.catch(() => null);
      if (own !== mine || !has) return;
      const there = [has.x, has.y, has.width, has.height].every((n, i) => Math.abs(n - want[i]) < 2);
      if (!mine.shown && (there || performance.now() - mine.upAt > SHOW_MS)) {
        mine.shown = true;
        mine.win.document.documentElement.style.opacity = '';
        ns.sync();
      }
      mine.settled = there || mine.tries++ >= NUDGES;
      if (mine.settled) return;
      spot.size(want[2], want[3]);
      spot.move(want[0], want[1]);
      clearTimeout(look);
      look = setTimeout(ns.sync, LOOK_MS);
    };

    const follow = (part) => {
      if (own?.win.closed) close(); // gone with the overlay
      if (!part) forget();
      const at = part && placeOf(part);
      if (!at?.[2] || !at[3]) { // none, or put away (the recording's video is open)
        close();
        return null;
      }
      if (!own) open(at);
      const mine = own;
      if (!mine?.upAt) return null;
      const key = at.join();
      if (mine.key !== key) Object.assign(mine, { key, tries: 0, settled: false });
      // Settled without being shown (Steam never placed it): looked at again till SHOW_MS shows it, never moved
      if (!mine.settled || !mine.shown) settle(mine, at);
      return mine.shown ? mine.box : null;
    };
    return {
      follow,
      close() {
        close();
        forget();
      },
    };
  };
})(window.__se);
