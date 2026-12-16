/*
 * The overlay's cards (overlay-cards.css): eleven of the bar's buttons open a card over the bar
 * instead of Steam's window: Achievements, Notes, Clock, Guides, Discussions, Workshop, DLC, Media
 * (overlay-media.js), Friends (overlay-friends.js), Controller (overlay-controller.js) and Game
 * Recording (overlay-recording.js, in place of its video), each while the Cards setting has it
 * (overlay-cards; off, its button opens Steam's window). Settings keeps Steam's window; Web
 * Browser too, given the theme's look (overlay-browser.js). Two show side by side, in the toolbar's
 * order; more go on pages turned over the cards, and Minimize all folds them into chips over the bar.
 * Game Overview and Media each take a page alone, as wide as the bar. Guides and Discussions read the Community
 * through the companion plugin: without it their buttons open Steam's own windows, as without the
 * theme. Every card is drawn here, a field of theirs given the keys by a window of our own
 * (overlay-keys.js); a note is written in a window of our own over its card (overlay-window.js,
 * overlay-notes.js). Kept on screen, a card's panel is a window of our own Steam pins over the game,
 * beside the card (overlay-window.js `ownPanel`).
 *
 * The clock's text size and each kept window's opacity are written to Steam, which keeps them, and so
 * are the achievements you track and what you do in Notes; the cards left open, in any game and in
 * each (for Cards at start), are kept in the overlay's storage; nothing else is. The
 * cards leave while Steam's Game Recording video is open, and exist only with the bar (overlay-bar.js): without it every button is
 * Steam's again.
 */
((SE) => {
  window.__seOverlayCards?.destroy();
  const { C, el, run, t } = SE;

  const TOOLBAR = `.${C.ToolbarContainer}`;
  const OURS = '.se-ov-cards';
  const TICK_MS = 1000;
  const RELOAD_MS = 30000; // an open card asks Steam again this often
  const PER_PAGE = 2; // cards side by side over the bar: a third goes to a page of its own
  const CLOSED = 0; // Steam's EWindowVisibility
  const SHOWN = 1;
  const FRIENDS = 'FriendsList';
  const PLACED_MS = 400;
  const EDGE_PX = 80; // less of a window than this on screen can't be dragged back
  const PLUGIN = 'steam-enhanced-companion';
  const ASK_MS = [0, 1000, 3000, 8000]; // Millennium's bridge can come up after the page
  const wide = matchMedia('(min-width: 1240px)'); // overlay-bar.css's

  const instance = () => window.__seOverlayBar?.instance();
  const overlay = () => run(() => instance()?.DesktopOverlay) || null;
  /*
   * The friends window opens where it last was on the desktop, which can be past the game's screen.
   * Steam brings its other overlay windows back from there (moved to the middle), never this one.
   */
  const intoView = async () => {
    try {
      const ov = overlay();
      const popup = ov?.BWindowVisible(FRIENDS) && ov.GetPopupForWindow(FRIENDS);
      if (!popup) return;
      const place = SE.windowPlace(popup, true);
      const { x, y, width, height } = await place.read();
      // The game's screen, in the screen's pixels as the place is (overlay-window.js `ownPanel` too)
      const scale = devicePixelRatio || 1;
      const [left, top, w, h] = [screenX * scale, screenY * scale, innerWidth * scale, innerHeight * scale];
      if (x < left + w - EDGE_PX && x + width > left + EDGE_PX && y < top + h - EDGE_PX && y >= top) return;
      if (height > h) place.size(width, h);
      place.move(left + Math.max(0, (w - width) / 2), top + Math.max(0, (h - height) / 2));
    } catch (err) {
      SE.debug.note(err, 'friends window place');
    }
  };
  const openWindow = (name) => {
    try {
      // Steam puts a new window in its old place a moment after showing it
      if (name === FRIENDS) setTimeout(intoView, PLACED_MS);
      const ov = overlay();
      const popup = ov.BWindowVisible(name) && ov.GetPopupForWindow(name);
      if (popup) {
        popup.SteamClient.Window.ShowWindow();
        ov.BringWindowToFront(name);
        return;
      }
      // Steam does nothing for a window it counts as open, even when that window is gone
      ov.SetWindowVisibility(name, CLOSED);
      ov.SetWindowVisibility(name, SHOWN);
    } catch (err) {
      SE.debug.note(err, `${name} window`);
    }
  };

  // Steam's shared context answers every call; this window's own SteamClient doesn't
  const client = () => {
    for (const win of SE.owners()) if (run(() => win.SteamUIStore)) return win.SteamClient;
    return null;
  };

  const icon = (name) => {
    const node = el('span', `se-ov-icon se-ov-icon-${name}`);
    node.setAttribute('aria-hidden', 'true');
    return node;
  };
  const button = (className, label, press) => {
    const node = el('button', className);
    node.type = 'button';
    if (label) {
      node.title = label;
      node.setAttribute('aria-label', label);
    }
    node.addEventListener('click', press);
    return node;
  };
  const textOf = (name, line) => {
    const node = el('span', 'se-ov-row-text');
    node.append(el('b', null, name), el('span', null, line));
    return node;
  };
  // A card's heading, every card's, a head it builds itself too
  const headingOf = (def) => {
    const node = el('h2', 'se-ov-heading');
    node.append(el('span', null, def.title));
    return node;
  };

  // A card's rows, drawn again only when what they show changed; a `bare` box (a strip, a heading) shows nothing when empty
  const drawn = new WeakMap(); // body → what it shows
  const draw = (body, key, rows, bare = false) => {
    const sig = JSON.stringify(key);
    if (drawn.get(body) === sig) return;
    drawn.set(body, sig);
    const list = rows();
    body.replaceChildren(...(list.length || bare ? list : [el('p', 'se-ov-empty', t('Nothing here yet'))]));
  };

  /* ---------- Shared ---------- */

  const word = (token, plain) => SE.steamWord(token) || plain;

  const slider = (className, label, min, max, onInput) => {
    const node = el('input', `se-ov-range ${className}`);
    node.type = 'range';
    Object.assign(node, { min, max, title: label });
    node.setAttribute('aria-label', label);
    node.addEventListener('input', () => onInput(Number(node.value)));
    return node;
  };
  const setSlider = (node, value) => {
    if (Number(node.value) !== value) node.value = value;
    node.style.setProperty('--se-ov-at', (node.value - node.min) / (node.max - node.min));
  };

  /* ---------- Friends ---------- */

  const AWAY = new Set([3, 4]); // EPersonaState: Away, Snooze
  const friendStore = () => run(() => SE.global('g_FriendsUIApp', (a) => a.FriendStore).FriendStore);
  let connect = ''; // what lets a friend join the game you're in, as Steam's chat asks for it

  // As Steam's own Invite: to your lobby, else with the game's connect words
  const self = () => run(() => friendStore().self.persona);
  const lobby = () => run(() => Number(self().m_game_lobby_id) && self().m_game_lobby_id) || '';
  const connectWords = () => connect || run(() => self().connect_string) || '';
  const invite = (player, appid) => {
    if (lobby()) run(() => friendStore().InviteToLobby(player, appid, lobby()));
    else run(() => friendStore().InviteToGame(player, appid, connectWords()));
  };
  const canInvite = () => !!(lobby() || connectWords());
  const invited = new Set(); // asked this session: the button rests
  const inviteFriend = (friend, appid) => {
    invite(friend.player, appid);
    invited.add(friend.id);
    sync();
  };
  const inviteButton = (friend, appid) => {
    const ask = button('se-ov-tool', t('Invite'), () => inviteFriend(friend, appid));
    ask.disabled = invited.has(friend.id);
    ask.append(icon('invite'));
    return ask;
  };
  const chatButton = (friend) => {
    const chat = button('se-ov-tool', t('Chat with {name}', { name: friend.name }), () =>
      run(() => friend.player.OpenChatDialog(instance().params.browserInfo)));
    chat.append(icon('bubble'));
    return chat;
  };

  // What lets a friend join, asked of Steam when Game Overview loads
  const askConnect = async (appid) => {
    connect = (await Promise.resolve(run(() => client().WebChat.GetPrivateConnectString(appid))).catch(() => '')) || '';
  };

  const friendsIn = (appid) =>
    (run(() => friendStore().FriendGroupStore.GetGameGroup(appid).member_list) || [])
      .filter((player) => player?.persona && !player.is_blocked);

  const friendOf = (player, appid) => {
    const p = player.persona;
    const here = run(() => p.m_unGamePlayedAppID) === appid;
    const online = !!run(() => p.is_online);
    const state = run(() => p.is_ingame) ? 'ingame' : online ? 'online' : 'offline';
    const away = online && AWAY.has(p.m_ePersonaState);
    const line = here
      ? run(() => p.GetCurrentGameStatus()) || t('In this game')
      : state === 'ingame'
        ? run(() => p.GetCurrentGameName()) || t('In a game')
        : away ? t('Away') : online ? t('Online') : t('Offline');
    return {
      player, here, online, state, away, line,
      id: player.accountid,
      name: run(() => player.display_name) || p.m_strPlayerName || '',
      avatar: run(() => p.avatar_url_medium) || '',
    };
  };

  // Their picture in its status ring, put in `node`
  const withFace = (node, friend) => {
    const art = el('img', 'se-ov-avatar');
    art.alt = '';
    if (friend.avatar) art.src = friend.avatar;
    node.dataset.state = friend.state;
    if (friend.away) node.dataset.away = '';
    node.append(art);
    return node;
  };

  // What Steam's servers answer is kept as long as Steam keeps it; a failure is asked again
  const answers = new Map(); // name → { at, promise }
  const kept = (name, seconds, ask) => {
    const now = Date.now() / 1000;
    const hit = answers.get(name);
    if (hit && now - hit.at < seconds) return hit.promise;
    const promise = ask().catch((err) => {
      SE.debug.note(err, `${name}`);
      answers.delete(name);
      return [];
    });
    answers.set(name, { at: now, promise });
    return promise;
  };

  /* ---------- Opening and closing ---------- */

  const ns = {
    // Steam's window stays when its card is turned off (Cards) or the plugin it needs is missing
    leftToSteam: (name) => [...CARD_KEYS.keys()].some((def) => def.window === name && !chosen(def)) || (companion === false && [...READ_BY_PLUGIN].some((def) => def.window === name)),
    overlay, client, openWindow, button, icon, headingOf, slider, setSlider, word, textOf, draw, kept, forget: (name) => answers.delete(name), self: () => run(() => friendStore().self), sync: () => sync(),
    // Game Overview's, which has a part of every other card
    show: (def) => show(def), hide: (def) => hide(def), isOpen: (def) => open.has(def), openInstead, timeOf: window.__seOverlayBar.timeOf,
    friendStore, friendsIn, friendOf, withFace, chatButton, inviteButton, canInvite, askConnect, wasInvited: (friend) => invited.has(friend.id),
    cards: {},
  };
  const friends = ns.cards.friends = window.__seOverlayCardsParts.friends(ns);
  const media = ns.cards.media = window.__seOverlayCardsParts.media(ns);
  const achievements = ns.cards.achievements = window.__seOverlayCardsParts.achievements(ns);
  const notes = window.__seOverlayCardsParts.notes(ns);
  const overview = window.__seOverlayCardsParts.overview(ns);
  const guides = ns.cards.guides = window.__seOverlayCardsParts.guides(ns, overview.guideKit);
  const discussions = window.__seOverlayCardsParts.discussions(ns, overview.guideKit);
  const workshop = window.__seOverlayCardsParts.workshop(ns, overview.guideKit);
  const dlc = window.__seOverlayCardsParts.dlc(ns);
  const READ_BY_PLUGIN = new Set([guides, discussions]);
  // Whether the companion plugin answers: null until known, its cards shown meanwhile
  let companion = null;
  let askWait = 0;
  const askCompanion = (left = ASK_MS) => {
    askWait = setTimeout(async () => {
      const on = await Promise.resolve(window.__sePluginRpc?.call(PLUGIN, 'Version', [])).then(Boolean, () => false);
      if (on || left.length === 1) {
        companion = on;
        // A card kept from the last game that reads through the plugin: Steam's window is its button's now
        if (!on && [...READ_BY_PLUGIN].some((def) => open.has(def))) {
          for (const def of READ_BY_PLUGIN) drop(def);
          sync();
        }
      } else askCompanion(left.slice(1));
    }, left[0]);
  };
  askCompanion();
  const clock = window.__seOverlayCardsParts.clock(ns);
  const recording = window.__seOverlayCardsParts.recording(ns);
  const browser = window.__seOverlayCardsParts.browser(ns); // Steam's window, styled: no card
  const controller = window.__seOverlayCardsParts.controller(ns);
  const CARDS = [overview, achievements, notes, clock, guides, discussions, workshop, dlc, media, friends, controller, recording]; // the toolbar's order
  // Each card's choice in the Cards setting (settings-schema-areas.js overlay-cards): one turned off is Steam's window again
  const CARD_KEYS = new Map([
    [overview, 'overview'], [achievements, 'achievements'], [notes, 'notes'], [clock, 'clock'], [guides, 'guides'], [discussions, 'discussions'],
    [workshop, 'workshop'], [dlc, 'dlc'], [media, 'media'], [friends, 'friends'], [controller, 'controller'], [recording, 'recording'],
  ]);
  const chosen = (def) => {
    const on = SE.settings?.get('overlay-cards');
    return !Array.isArray(on) || on.includes(CARD_KEYS.get(def));
  };
  const TALL = [notes, clock, achievements, guides, discussions, workshop, dlc, media, friends, controller, recording]; // as tall as the room over the bar
  const open = new Map(); // card → { node, body, count, data, at }, in the order they were opened
  let host = null; // the cards' row, there while the toolbar is

  /*
   * Pages: two cards to a page, Game Overview and Media each alone on one. A card goes to the first
   * page with room, else starts a new one, so a closed card's place is the next one's. Cards off the
   * page showing, or all of them minimized, are kept as they are, out of the page (an editor or key
   * window following one sees it gone), and drawn again when they come back.
   */
  let at = 0; // the page showing
  let minimized = false; // Minimize all: each card a chip over the bar
  const pagesOf = () => {
    const pages = [];
    for (const def of open.keys()) {
      const room = !def.alone && pages.find((page) => !page[0].alone && page.length < PER_PAGE);
      if (room) room.push(def);
      else pages.push([def]);
    }
    return pages.map((page) => CARDS.filter((def) => page.includes(def))); // the toolbar's order on a page
  };
  const turnTo = (def) => {
    at = Math.max(0, pagesOf().findIndex((page) => page.includes(def)));
    minimized = false;
  };

  // Over the cards: the pages and Minimize all; minimized, the chips and Restore all
  const nav = el('div', 'se-ov-cards-nav');
  const pager = el('div', 'se-ov-cards-pager');
  const prev = button('se-ov-tool se-ov-cards-prev', t('Previous page'), () => {
    at -= 1;
    sync();
  });
  const next = button('se-ov-tool se-ov-cards-next', t('Next page'), () => {
    at += 1;
    sync();
  });
  prev.append(icon('chevron'));
  next.append(icon('chevron'));
  const pageNo = el('span', 'se-ov-cards-page');
  pager.append(prev, pageNo, next);
  const minimize = button('se-ov-cards-btn', '', () => {
    minimized = true;
    sync();
  });
  minimize.append(icon('minus'), el('span', null, t('Minimize all')));
  nav.append(pager, minimize);
  const tray = el('div', 'se-ov-cards-tray');
  const restore = button('se-ov-cards-btn se-ov-cards-restore', '', () => {
    minimized = false;
    sync();
  });
  restore.append(icon('restore'), el('span', null, t('Restore all')));
  let chipsOf = '';
  const drawTray = () => {
    const defs = CARDS.filter((def) => open.has(def));
    const key = defs.map((def) => def.window).join();
    if (key === chipsOf) return;
    chipsOf = key;
    tray.replaceChildren(...defs.map((def) => {
      const chip = button('se-ov-cards-btn se-ov-cards-chip', '', () => {
        turnTo(def);
        sync();
      });
      chip.dataset.seOvTool = def.window; // its bar button's icon (overlay-bar.css)
      chip.append(el('span', null, def.title));
      return chip;
    }), restore);
  };

  // Its window's name as a class, else as overlay-bar.js marks it (Guides has no class)
  const isFor = (node, def) => node.classList.contains(def.window) || node.getAttribute('data-se-ov-tool') === def.window;
  const steamButton = (def) => [...document.querySelectorAll(`${TOOLBAR} .${C.ToolbarButton}`)].find((node) => isFor(node, def));

  const load = (def, card, appid, gameid) => {
    if (!def.load || card.asking || performance.now() - card.at < RELOAD_MS) return;
    card.asking = true;
    Promise.resolve()
      .then(() => def.load(appid, gameid))
      .then((data) => { card.data = data; })
      .catch((err) => {
        SE.debug.note(err, `${def.window} card`);
        card.data ??= [];
      })
      .finally(() => {
        card.asking = false;
        card.at = performance.now();
        sync();
      });
  };

  const build = (def) => {
    const node = el('section', 'se-ov-card');
    node.dataset.card = def.window;
    node.setAttribute('aria-label', def.title);
    const head = el('header', 'se-ov-card-head');
    const count = el('span', 'se-ov-card-count');
    const card = { node, count, data: def.load ? null : [], at: -Infinity, asking: false };
    head.append(headingOf(def), ...(def.whole ? def.tools(card) : [count]));
    const body = el('div', 'se-ov-card-body');
    body.append(el('p', 'se-ov-empty', t('Loading…')));
    node.append(head, body);
    card.body = body;
    return card;
  };

  function sync() {
    if (!restored) startCards();
    const on = host && document.documentElement.hasAttribute('data-se-ov');
    if (on && wide.matches) {
      // Steam's own Game Overview, Clock or Notes window, opened by Steam (or left pinned over the game): the card in its place
      for (const def of [overview, clock, notes]) {
        if (!chosen(def) || !run(() => overlay().BWindowVisible(def.window))) continue;
        run(() => overlay().SetWindowPinned(def.window, false));
        run(() => overlay().SetWindowVisibility(def.window, CLOSED));
        if (!open.has(def)) place(def);
      }
    }
    if (!open.size) minimized = false;
    const pages = pagesOf();
    at = Math.min(Math.max(at, 0), Math.max(0, pages.length - 1));
    const shown = minimized ? [] : pages[at] || [];
    // Lit: its card showing; marked: open on another page or minimized (overlay-bar.css)
    for (const def of CARDS) {
      const node = steamButton(def);
      SE.attr(node, 'aria-expanded', on ? String(shown.includes(def)) : null);
      SE.attr(node, 'data-se-ov-away', on && open.has(def) && !shown.includes(def) ? '' : null);
    }
    guides.keep(on && wide.matches);
    achievements.keep(on && wide.matches);
    notes.keep(on && wide.matches);
    clock.keep(on && wide.matches);
    if (!on) return;
    const ov = overlay();
    const appid = Number(ov?.appid) || 0;
    keep(appid);
    const video = !!ov?.timeline_expanded;
    if (document.visibilityState === 'visible') overview.visit(appid);
    host.hidden = video || !open.size;
    SE.attr(host, 'data-minimized', minimized ? '' : null);
    if (minimized) drawTray();
    pager.hidden = pages.length < 2;
    prev.disabled = at === 0;
    next.disabled = at >= pages.length - 1;
    SE.setText(pageNo, t('{page} / {pages}', { page: (at + 1).toLocaleString(window.__seI18n?.locale), pages: pages.length.toLocaleString(window.__seI18n?.locale) }));
    const want = minimized ? [tray] : [nav, ...shown.map((def) => open.get(def).node)];
    if (want.length !== host.childElementCount || want.some((node, i) => host.children[i] !== node)) host.replaceChildren(...want);
    SE.attr(document.documentElement, 'data-se-ov-cards', host.hidden || minimized ? null : shown.includes(overview) ? 'alone' : shown.includes(media) ? 'media' : TALL.some((def) => shown.includes(def)) ? 'tall' : '');
    if (host.hidden || !appid) return;
    for (const def of shown) {
      const card = open.get(def);
      load(def, card, appid, String(ov.gameid));
      if (card.data) run(() => def.draw(card, appid, String(ov.gameid)));
    }
  }

  const drop = (def) => {
    open.get(def)?.node.remove();
    open.delete(def);
  };
  // A card opened: on its page, turned to (sync puts it in the row)
  const place = (def) => {
    open.set(def, build(def));
    turnTo(def);
  };
  const show = (def) => {
    place(def);
    sync();
  };
  const hide = (def) => {
    drop(def);
    def.closed?.();
    sync();
  };
  // One of Steam's own windows in the card's place (Game Overview's Players)
  function openInstead(def, name) {
    hide(def);
    openWindow(name);
  }

  // Ahead of Steam's own handler; its window, when it's open, stays its button's to close
  const onClick = (event) => {
    const pressed = host && event.target.closest?.(`${TOOLBAR} .${C.ToolbarButton}`);
    const def = pressed && CARDS.find((one) => isFor(pressed, one));
    if (!def || !chosen(def) || pressed.disabled || (!def.whole && pressed.classList.contains(C.Toggled))) return;
    if (!wide.matches || !document.documentElement.hasAttribute('data-se-ov') || overlay()?.timeline_expanded) return;
    if (companion === false && READ_BY_PLUGIN.has(def)) return; // Steam's handler opens its own window
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!open.has(def)) show(def);
    else if (pressed.getAttribute('aria-expanded') === 'true') hide(def);
    else {
      turnTo(def); // on another page, or minimized: back to it
      sync();
    }
  };

  /*
   * The cards a game's overlay (a game starts a new one) opens with, as Cards at start says: none,
   * as you left them in any game (KEPT_KEY) or in this one (GAMES_KEY, the last GAMES games), or
   * the ones you chose. The open cards, their page and Minimize all are kept whatever it says, so
   * switching it finds them; written only as they change, and only once the start's cards are in.
   */
  const KEPT_KEY = 'se-ov-cards-open';
  const GAMES_KEY = 'se-ov-cards-games'; // [[appid, state], …], the last played first
  const GAMES = 50;
  const read = (key) => run(() => JSON.parse(localStorage.getItem(key)));
  const gamesKept = () => {
    const games = read(GAMES_KEY);
    return Array.isArray(games) ? games.filter((entry) => Array.isArray(entry)) : [];
  };
  let restored = false;
  let keptAs = '';
  const keep = (appid) => {
    if (!restored) return;
    const state = { open: [...open.keys()].map((def) => def.window), at, minimized };
    const now = JSON.stringify([appid, state]);
    if (now === keptAs) return;
    keptAs = now;
    run(() => localStorage.setItem(KEPT_KEY, JSON.stringify(state)));
    if (!appid) return;
    const games = [[appid, state], ...gamesKept().filter(([id]) => id !== appid)].slice(0, GAMES);
    run(() => localStorage.setItem(GAMES_KEY, JSON.stringify(games)));
  };
  // As you left this game waits for the game's appid; the rest come in at once
  const startCards = () => {
    const start = SE.settings?.get('overlay-cards-start');
    const appid = Number(run(() => overlay().appid)) || 0;
    if (start === 'game' && !appid) return;
    restored = true;
    const kept = start === 'last' ? read(KEPT_KEY) : start === 'game' ? gamesKept().find(([id]) => id === appid)?.[1] : null;
    const picked = start === 'choice' ? SE.settings.get('overlay-cards-start-list') : [];
    const names = start === 'choice'
      ? CARDS.filter((def) => picked.includes(CARD_KEYS.get(def))).map((def) => def.window)
      : Array.isArray(kept?.open) ? kept.open : [];
    for (const name of names) {
      const def = CARDS.find((one) => one.window === name);
      if (def && chosen(def) && !open.has(def)) open.set(def, build(def));
    }
    at = Number(kept?.at) || 0;
    minimized = !!kept?.minimized;
  };

  const mounted = SE.mount(
    'Overlay cards',
    () => document.querySelectorAll(TOOLBAR),
    () => {
      host = el('div', 'se-ov-cards');
      host.hidden = true;
      document.body.append(host); // sync fills it
      sync();
      // Opening the recording's video lights the toolbar's button: the cards leave before that paints
      const lit = SE.watch(sync, { scope: TOOLBAR, attributes: ['class'], sync: true });
      // No Steam event covers friends' states and clips together
      const loop = SE.poll(sync, TICK_MS);
      return {
        destroy() {
          loop.disconnect();
          lit.disconnect();
          host.remove();
          host = null;
          sync();
          SE.attr(document.documentElement, 'data-se-ov-cards', null);
        },
      };
    },
    { sync: true, scope: TOOLBAR, ignore: SE.inside(OURS) }
  );

  // The overlay opened again: what changed while playing is asked for at once
  const onShown = () => {
    if (document.visibilityState !== 'visible') sync(); // a window kept on screen takes its place in the game
    if (document.visibilityState !== 'visible') return;
    for (const card of open.values()) card.at = -Infinity;
    achievements.stale();
    sync();
    intoView();
  };
  // A card turned off in the Cards setting leaves at once
  const offSettings = SE.settings?.on(() => {
    for (const def of [...open.keys()]) if (!chosen(def)) hide(def);
  });
  window.addEventListener('click', onClick, true);
  document.addEventListener('visibilitychange', onShown);

  window.__seOverlayCards = {
    destroy() {
      window.removeEventListener('click', onClick, true);
      offSettings?.();
      document.removeEventListener('visibilitychange', onShown);
      clearTimeout(askWait);
      mounted.destroy();
      notes.destroy();
      guides.destroy();
      discussions.destroy();
      workshop.destroy();
      dlc.destroy();
      media.destroy();
      friends.destroy();
      achievements.destroy();
      clock.destroy();
      recording.destroy();
      browser.destroy();
      controller.destroy();
      for (const def of open.keys()) def.closed?.(); // what an open card holds (Game Overview's key window)
      open.clear();
      delete window.__seOverlayCards;
    },
  };
})(window.__se);
