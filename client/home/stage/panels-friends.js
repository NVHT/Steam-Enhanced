/*
 * A board panel (board.js adds it to its list): Friend activity, what your friends did over the past
 * week, from Steam's activity feed (the client's appActivityStore, the feed a game page's Activity
 * shows, read for every game at once), in pages (paged.js).
 *
 * A row is the friend's picture, their name and its age (in the accent while it's new since your last
 * look) over what they did ("started Vampire Survivors and unlocked 7 achievements"), and a picture
 * of one shape: the screenshot, or the game's wide art. A friend's back-to-back posts in one game make
 * one row. The friend's picture carries their presence, shows their card on hover (the Friends
 * dock's) and opens their profile; the rest opens the achievements compared, the screenshot, or the
 * game. Cards on hover: a row's achievements, its screenshot larger, else the game's own (game-card.js); a
 * friend's other games.
 *
 * Its ⋯ menu turns kinds of post on and off; a right click on a row hides that friend (localStorage
 * se-home-factivity-hidden), the ⋯ menu shows them again. Not on the board until turned on in the
 * Panels menu.
 *
 * Last session's newest rows are kept (se-home-factivity-kept, as news-feed.js keeps What's New's) and
 * shown at a start while the feed loads, and when it can't be read, until it has come in.
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { imgTag, ownPanel, paged } = ns;
  const { esc, navigate, run, t } = SE;

  // Run again (a dev reload): the last run's card, menu and poll go
  ns.stopFriendPanel?.();

  const DAY_S = 86400;
  const SINCE_S = 7 * DAY_S;
  const MOST = 150; // rows kept
  const MERGE_S = 6 * 3600; // a friend's posts in one game this close together are one row
  const KEEP_MS = 5000; // the board repaints on every Home change: the feed is read at most this often
  const REFETCH_MS = 5 * 60000;
  const ACTIVITY_URL = 'https://steamcommunity.com/my/home/';

  const panel = () => ns.panelOf('factivity');

  /* ---------- Games ---------- */

  const appOf = ns.appById;

  // A game you own opens in the library; any other on its store page
  function openGame(appid) {
    if (!appid) return;
    if (appOf(appid)) navigate(`/library/app/${appid}`);
    else SE.openPage(`https://store.steampowered.com/app/${appid}/`);
  }

  // Games the library doesn't name (a friend's wishlist) come from Steam's store item cache, each asked
  // for once
  const storeCache = () => SE.global('StoreItemCache', (c) => typeof c.GetApp === 'function');
  const asked = new Set();
  function requestGames(appids) {
    const cache = storeCache();
    const missing = [...new Set(appids)].filter((id) => !asked.has(id) && !run(() => cache.GetApp(id)));
    if (!cache || !missing.length) return;
    missing.forEach((id) => asked.add(id));
    Promise.resolve(run(() => cache.QueueMultipleAppRequests(missing, { include_assets: true })))
      .then(refresh)
      .catch(() => { /* no store item: the row says "a game" */ });
  }

  function gameOf(appid) {
    const app = appOf(appid);
    if (app) return { name: app.display_name || '', art: ns.wideURLs(app) };
    const item = run(() => storeCache().GetApp(appid));
    const art = run(() => item.GetAssets().GetHeaderURL()) || run(() => item.GetAssets().GetSmallCapsuleURL());
    return { name: run(() => item.GetName()) || '', art: [art, `${ns.CDN(appid)}/header.jpg`].filter(Boolean) };
  }

  // A game for the board's own card (game-card.js)
  function cardGame(appid) {
    const { name, art } = gameOf(appid);
    return appOf(appid) || { appid, display_name: name || t('A game'), art };
  }

  /* ---------- Friends ---------- */

  const friendStore = () => SE.global('g_FriendsUIApp', (a) => a.FriendStore)?.FriendStore;
  const AWAY_STATES = new Set([3, 4]); // EPersonaState: Away, Snooze

  // A row's friend; a kept row's name and picture stand in until the friends list has them
  function friendOf(row) {
    const id = row.actor;
    const player = id ? run(() => friendStore().GetPlayer(id)) : null;
    const status = (player && run(() => SE.friendStatus(player))) || { name: '', state: 'offline', avatar: '' };
    const away = AWAY_STATES.has(run(() => player.persona.m_ePersonaState));
    return {
      id: id || 0,
      sid: row.sid,
      name: status.name || row.who?.name || t('A friend'),
      avatar: status.avatar || row.who?.avatar || '',
      // online, away, offline; in game: ingame, or ingame-away
      state: status.state === 'ingame' && away ? 'ingame-away' : status.state,
    };
  }

  // Friends hidden here, by account id
  const HIDDEN_KEY = 'se-home-factivity-hidden';
  function hiddenFriends() {
    try {
      return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY))?.friends || []);
    } catch {
      return new Set(); /* storage refused or unreadable: no one is hidden */
    }
  }
  function hideFriends(friends) {
    run(() => (friends.size
      ? localStorage.setItem(HIDDEN_KEY, JSON.stringify({ friends: [...friends] }))
      : localStorage.removeItem(HIDDEN_KEY)));
    refresh();
  }

  /* ---------- Reading the feed ---------- */

  // Steam's user news types (EUserNewsType) the panel shows, each with the ⋯ menu's setting for it
  const ACHIEVEMENT = 2;
  const PURCHASE = 3;
  const WISHLIST = 9;
  const RECOMMENDATION = 10;
  const SCREENSHOT = 13;
  const VIDEO = 14;
  const FIRST_PLAY = 30;
  const KIND = {
    [ACHIEVEMENT]: 'achievements',
    [PURCHASE]: 'purchases',
    [WISHLIST]: 'wishlists',
    [RECOMMENDATION]: 'recommended',
    [SCREENSHOT]: 'shots',
    [VIDEO]: 'shots',
    [FIRST_PLAY]: 'firstplays',
  };
  const KINDS = {
    achievements: t('Achievements'),
    firstplays: t('First plays'),
    purchases: t('New games'),
    wishlists: t('Wishlists'),
    recommended: t('Recommendations'),
    shots: t('Screenshots and videos'),
  };
  const MERGES = new Set([ACHIEVEMENT, SCREENSHOT, FIRST_PLAY]);
  const kindsOff = () => Object.keys(KINDS).filter((kind) => panel()?.opts[kind] === 'off');

  const FEED = 0; // every game's activity, not one game's
  const activityStore = () => SE.global('appActivityStore', (s) => typeof s.GetAppActivity === 'function');
  let fetchedAt = -Infinity;
  let fetched = false; // once: until then an empty feed is one still loading

  // Steam says when it's in, so the rows don't wait for the board's next look
  function fetchFeed(store) {
    if (performance.now() - fetchedAt < REFETCH_MS) return;
    fetchedAt = performance.now();
    Promise.resolve(run(() => store.FetchLatestActivity(FEED)))
      .catch(() => { /* Steam's request failed: asked again in REFETCH_MS */ })
      .then(() => {
        fetched = true;
        refresh();
      });
  }

  // An event's games: new-game and wishlist events carry a list, the others one game
  const appsOf = (ev) =>
    (run(() => ev.GetFilteredAppIds?.()) || run(() => ev.GetAppIds?.()) || [run(() => ev.appid)])
      .map(Number)
      .filter(Boolean);

  // Newest first, a friend's first play, achievements and screenshots in one game join the row above
  // them while they're within MERGE_S of it
  function mergeRows(events) {
    const rows = [];
    for (const { ev, actor, apps, t } of events) {
      const type = ev.eEventType;
      const last = rows.at(-1);
      const joins =
        MERGES.has(type) && last?.merges && last.actor === actor && last.apps[0] === apps[0] && last.oldest - t <= MERGE_S;
      const row = joins
        ? last
        : { key: String(ev.unUniqueID), actor, sid: run(() => ev.steamIDActor.ConvertTo64BitString()) || '', apps, t, types: new Set(), ach: [], shots: [], merges: MERGES.has(type) };
      row.types.add(type);
      row.oldest = t;
      if (type === ACHIEVEMENT) row.ach.push(...(run(() => ev.achievements) || []));
      if (type === SCREENSHOT) row.shots.push(...(run(() => ev.screenshots) || []));
      if (!joins) rows.push(row);
    }
    return rows.slice(0, MOST);
  }

  /*
   * The newest rows, kept in localStorage for the next start: only this account's, in this language
   * (achievements are named in it), and the week's. Written once the feed is in, and only when they
   * change
   */
  const KEPT_KEY = 'se-home-factivity-kept';
  const KEPT_MOST = 24;
  let keptText = run(() => localStorage.getItem(KEPT_KEY)) || '';
  const keptRead = run(() => JSON.parse(keptText));
  let kept = keptRead && Array.isArray(keptRead.rows) ? keptRead : { who: '', rows: [] };
  // Whose and which language's; '' before Steam has signed in
  const whose = () => {
    const id = run(() => SE.global('App').m_CurrentUser.strSteamID);
    return id ? `${id}-${run(() => SE.news.language()) ?? 0}` : '';
  };

  function keep(who, items) {
    const rows = items.slice(0, KEPT_MOST).map(({ row, friend }) => ({
      key: row.key, actor: row.actor, sid: row.sid, apps: row.apps, t: row.t, types: [...row.types],
      // A name the friends list didn't have yet stays out, not saved as the stand-in
      who: { name: friend.name === t('A friend') ? '' : friend.name, avatar: friend.avatar },
      names: row.apps.map((id) => gameOf(id).name),
      ach: row.ach.map(({ strName, strDescription, strImage, flAchieved }) => ({ strName, strDescription, strImage, flAchieved })),
      shots: row.shots.map(({ preview_url, file_url, file_description, publishedfileid }) => ({ preview_url, file_url, file_description, publishedfileid })),
    }));
    const text = JSON.stringify({ who, rows });
    if (text === keptText) return;
    keptText = text;
    kept = { who, rows };
    try {
      localStorage.setItem(KEPT_KEY, text);
    } catch { /* storage refused: the next start waits for the feed */ }
  }

  // Last session's rows for a start, without the friends hidden since or the kinds turned off
  function keptRows(who, offKinds, hidden, since) {
    if (!who || kept.who !== who) return [];
    return kept.rows
      .filter((row) => row.t >= since && !hidden.has(row.actor) && row.types.some((type) => !offKinds.includes(KIND[type])))
      .map((row) => ({ ...row, types: new Set(row.types) }));
  }

  // The longest the panel waits on Steam's feed (no store, or a fetch that never answers): then it says so
  const WAIT_MS = 15000;
  let firstRead = null;
  const cache = { at: -Infinity, off: '', rows: [], items: [], loading: true, failed: false };
  function read() {
    firstRead ??= performance.now();
    const offKinds = kindsOff();
    const off = offKinds.join();
    if (cache.off === off && performance.now() - cache.at < KEEP_MS) return cache;
    const store = activityStore();
    if (store) fetchFeed(store);
    const model = store && run(() => store.GetAppActivity(FEED));
    const self = run(() => store.m_CMInterface.steamid.GetAccountID());
    const hidden = hiddenFriends();
    const since = Date.now() / 1000 - SINCE_S;
    const events = [];
    for (const day of (model && run(() => model.appActivityByDay)) || []) {
      for (const ev of run(() => day.events) || []) {
        const kind = KIND[ev.eEventType];
        if (!kind || ev.bIsGameActivity || ev.rtEventTime < since || offKinds.includes(kind)) continue;
        const actor = run(() => ev.steamIDActor.GetAccountID());
        if ((self && actor === self) || hidden.has(actor)) continue;
        const apps = appsOf(ev);
        if (apps.length) events.push({ ev, actor, apps, t: ev.rtEventTime });
      }
    }
    events.sort((a, b) => b.t - a.t);
    const who = whose();
    const settled = Boolean(model && fetched);
    let rows = mergeRows(events);
    const waiting = !rows.length && !settled;
    if (waiting) rows = keptRows(who, offKinds, hidden, since);
    requestGames(rows.flatMap((row) => row.apps).filter((id) => !appOf(id)));
    const items = rows.map(rowItem);
    if (settled && who) keep(who, items);
    const loading = waiting && performance.now() - firstRead < WAIT_MS;
    return Object.assign(cache, { at: performance.now(), off, rows, items, loading, failed: waiting && !loading });
  }

  function refresh() {
    cache.at = -Infinity;
    ns.schedule();
  }

  /* ---------- A row ---------- */

  // A translated phrase as markup: its words escaped, then its {places} filled with markup
  const fillHTML = (text, vars) => esc(text).replace(/\{(\w+)\}/g, (all, key) => (key in vars ? vars[key] : all));

  // What they did, the game in bold
  function sentence(row, game) {
    const g = `<b>${esc(game.name || t('a game'))}</b>`;
    const others = row.apps.length - 1;
    const more = `<span class="se-hs-fothers" data-card="more">${esc(t.n(others, '{n} more', '{n} more'))}</span>`;
    const { types, ach, shots } = row;
    if (types.has(PURCHASE)) return others > 0 ? fillHTML(t('got {game} and {more}'), { game: g, more }) : fillHTML(t('got {game}'), { game: g });
    if (types.has(WISHLIST)) return others > 0 ? fillHTML(t('wishlisted {game} and {more}'), { game: g, more }) : fillHTML(t('wishlisted {game}'), { game: g });
    if (types.has(RECOMMENDATION)) return fillHTML(t('recommended {game}'), { game: g });
    if (types.has(VIDEO)) return fillHTML(t('shared a video of {game}'), { game: g });
    const parts = types.has(FIRST_PLAY) ? [fillHTML(t('started {game}'), { game: g })] : [];
    // The game named in the first part only
    const named = !parts.length;
    const achievement = `<b>${esc(ach[0]?.strName || '')}</b>`;
    if (ach.length === 1) {
      parts.push(named
        ? fillHTML(t('unlocked {achievement} in {game}'), { achievement, game: g })
        : fillHTML(t('unlocked {achievement}'), { achievement }));
    } else if (ach.length) {
      parts.push(named
        ? fillHTML(t.n(ach.length, 'unlocked {n} achievement in {game}', 'unlocked {n} achievements in {game}'), { game: g })
        : esc(t.n(ach.length, 'unlocked {n} achievement', 'unlocked {n} achievements')));
    }
    if (shots.length) {
      parts.push(!parts.length
        ? fillHTML(t.n(shots.length, 'shared a screenshot of {game}', 'shared {n} screenshots of {game}'), { game: g })
        : esc(t.n(shots.length, 'shared a screenshot', 'shared {n} screenshots')));
    }
    // Nothing said yet (an achievement or screenshot post whose list came empty): that they played it
    return parts.length ? parts.reduce((a, b) => fillHTML(t('{a} and {b}'), { a, b })) : fillHTML(t('played {game}'), { game: g });
  }

  // Its age, as What's New has it: without "ago"
  const ageOf = (time) => SE.ago(time, { bare: true });

  function rowItem(row) {
    const friend = friendOf(row);
    const game = gameOf(row.apps[0]);
    game.name ||= row.names?.[0] || '';
    const shot = row.shots[0]?.preview_url;
    const urls = shot ? [shot, ...game.art] : game.art;
    const card = row.ach.length ? 'ach' : shot ? 'shot' : 'game';
    const text = sentence(row, game);
    const plain = esc(friend.name) + ' ' + text.replace(/<[^>]+>/g, '');
    const html =
      `<div class="se-hs-item" data-key="${esc(row.key)}">` +
      `<button type="button" class="se-hs-iicon" data-profile aria-label="${esc(t('{name}’s profile', { name: friend.name }))}">` +
      `${friend.avatar ? `<img src="${esc(friend.avatar)}" alt="" draggable="false">` : `<span>${esc(SE.initials(friend.name))}</span>`}</button>` +
      // No title: the client shows one as its own tooltip, over the hover cards
      `<button type="button" class="se-hs-fmain" aria-label="${plain}">` +
      `<span class="se-hs-ftext"><span class="se-hs-fwho"><b>${esc(friend.name)}</b><span class="se-hs-fage"></span></span>` +
      `<span class="se-hs-fline">${text}</span></span>` +
      `<span class="se-hs-fpic" data-card="${card}">${urls.length ? imgTag(urls, 'se-hs-fart') : ''}</span>` +
      '</button></div>';
    return { id: row.key, html, art: urls.join(), row, friend };
  }

  /*
   * New since your last look: the newest post's time is kept as the panel shows (localStorage
   * se-home-factivity-seen). A look begins when the panel paints after a minute without (Home left, or
   * the window away).
   */
  const SEEN_KEY = 'se-home-factivity-seen';
  const LOOK_MS = 60000;
  let lookSeen = 0;
  let paintedAt = -Infinity;
  let savedSeen = 0;
  function seenAt(rows) {
    if (performance.now() - paintedAt > LOOK_MS) {
      lookSeen = Number(run(() => localStorage.getItem(SEEN_KEY))) || Date.now() / 1000 - DAY_S;
    }
    paintedAt = performance.now();
    const newest = rows[0]?.t || 0;
    if (newest > lookSeen && newest !== savedSeen) {
      savedSeen = newest;
      run(() => localStorage.setItem(SEEN_KEY, String(newest)));
    }
    return lookSeen;
  }

  /* ---------- Hover cards (client/shared/popups/popup-layer.js) ---------- */

  const CARD_MOST = 8;
  const cardHead = (name, note) => `<div class="se-hs-fcard-head">${esc(name)}<span>${esc(note)}</span></div>`;
  const cardFoot = (rest) => (rest > 0 ? `<div class="se-hs-fcard-foot">${esc(t.n(rest, '+{n} more', '+{n} more'))}</div>` : '');

  function achCard(row) {
    const list = row.ach.slice(0, CARD_MOST).map((a) => {
      const tier = SE.rarity.tierOf(a.flAchieved);
      const pct = typeof a.flAchieved === 'number' ? `<span>${SE.rarity.fmtPct(a.flAchieved)}%</span>` : '';
      const mark = tier ? ` data-se-tier="${tier.id}"` : '';
      return (
        `<div class="se-hs-fcard-row"><img src="${esc(a.strImage)}" alt=""${mark}>` +
        `<span class="se-hs-fcard-text"><b>${esc(a.strName)}</b><span>${esc(a.strDescription || '')}</span></span>` +
        // The tier's name only while the Rarity tiers setting is on
        `${tier || pct ? `<span class="se-hs-fcard-rare"${mark}>${tier ? esc(tier.name) : ''}${pct}</span>` : ''}</div>`
      );
    });
    return cardHead(gameOf(row.apps[0]).name || t('Achievements'), t.n(row.ach.length, '{n} unlocked', '{n} unlocked')) + list.join('') + cardFoot(row.ach.length - CARD_MOST);
  }

  function shotCard(row) {
    const [shot] = row.shots;
    return (
      `<img class="se-hs-fcard-shot" src="${esc(shot.file_url || shot.preview_url)}" alt="">` +
      (shot.file_description ? `<div class="se-hs-fcard-caption">${esc(shot.file_description)}</div>` : '') +
      cardFoot(row.shots.length - 1)
    );
  }

  // A friend's other games: their wishlist or new games past the first
  function moreCard(row) {
    const others = row.apps.slice(1);
    const list = others.slice(0, CARD_MOST).map((id, n) => {
      const game = gameOf(id);
      game.name ||= row.names?.[n + 1] || '';
      return (
        `<div class="se-hs-fcard-row"><span class="se-hs-fpic">${game.art.length ? imgTag(game.art, 'se-hs-fart') : ''}</span>` +
        `<span class="se-hs-fcard-text"><b>${esc(game.name || t('A game'))}</b></span></div>`
      );
    });
    return cardHead(t('Also'), t.n(others.length, '{n} more', '{n} more')) + list.join('') + cardFoot(others.length - CARD_MOST);
  }

  const CARDS = { ach: achCard, shot: shotCard, more: moreCard };
  /*
   * Where a card goes: over or under "N more", beside a picture, whichever side has the room. Never
   * over what's pointed at, where the layer's keeping it in the window would push it: the pointer
   * would be off it, the card close and open again, over and over (the board is at the window's foot).
   */
  function cardSpot(r, more) {
    const gap = SE.px('--se-space-3');
    return (w, h) => {
      if (more && r.top - gap - h >= 0) return { left: r.left, top: r.top - gap - h };
      if (more && r.bottom + gap + h <= innerHeight) return { left: r.left, top: r.bottom + gap };
      const left = r.left - gap - w;
      return { left: left >= 0 ? left : r.right + gap, top: r.top + r.height / 2 - h / 2 };
    };
  }

  const cards = SE.layer?.hover({
    // motion.css: the tier sparkles' se-twinkle keyframes (and reduced motion) live there
    sheets: ['core/motion.css', 'client/shared/achievement-tiers.css', 'client/home/stage/stage-panels.css'],
    place: (node) => cardSpot(node.getBoundingClientRect(), node.dataset.card === 'more'),
    draw: (node, row) => (container) => {
      const card = document.createElement('div');
      card.className = 'se-hs-fcard';
      card.toggleAttribute('data-shot', node.dataset.card === 'shot');
      card.addEventListener('error', SE.art.onError, true);
      card.addEventListener('load', SE.art.onLoad, true);
      card.innerHTML = CARDS[node.dataset.card](row);
      container.append(card);
    },
  });

  const friendCard = () => window.__seFriendsDockParts?.friendCard;
  function dropCards() {
    cards?.leave();
    SE.gameCard?.leave();
    friendCard()?.dropFor();
  }

  /* ---------- The panel ---------- */

  let menu = null;

  // A row's right-click menu: its friend, hidden
  function onMenu(e, item) {
    if (!item?.friend.id || !SE.layer?.menu) return;
    e.preventDefault();
    e.stopPropagation();
    dropCards();
    const { id, name, sid } = item.friend;
    const r = e.target.getBoundingClientRect();
    // From the keyboard's menu key the event has no pointer: the menu opens under the row
    const at = e.clientX || e.clientY ? { left: e.clientX, top: e.clientY } : { left: r.left, top: r.bottom };
    menu?.release();
    menu = SE.layer.menu([
      { label: t('View profile'), icon: '--se-icon-friends', run: () => openProfile(sid) },
      { label: t('Hide {name}’s activity', { name }), hint: t('Back from the panel’s ⋯ menu'), icon: '--se-icon-eye-off', run: () => hideFriends(hiddenFriends().add(id)) },
    ], at);
  }

  const openProfile = (sid) => sid && SE.openPage(`https://steamcommunity.com/profiles/${sid}/`);

  function openRow({ row, friend }) {
    const shot = row.shots[0]?.publishedfileid;
    if (row.ach.length && friend.sid) SE.openPage(`https://steamcommunity.com/profiles/${friend.sid}/stats/${row.apps[0]}/compare`);
    else if (shot) SE.openPage(`https://steamcommunity.com/sharedfiles/filedetails/?id=${shot}`);
    else openGame(row.apps[0]);
  }

  function wire(el, self) {
    const itemOf = (e) => self.items?.get(e.target.closest('[data-key]')?.dataset.key);
    el.addEventListener('click', (e) => {
      if (paged.onClick(self, e)) return;
      const item = itemOf(e);
      if (!item) return;
      dropCards();
      if (e.target.closest('[data-profile]')) openProfile(item.friend.sid);
      else if (e.target.closest('.se-hs-fmain')) openRow(item);
    });
    el.addEventListener('contextmenu', (e) => onMenu(e, itemOf(e)));
    el.addEventListener('mouseover', (e) => {
      const item = itemOf(e);
      if (!item) return;
      const avatar = e.target.closest('[data-profile]');
      if (avatar && item.friend.id) friendCard()?.showFor(avatar, item.friend.id);
      const node = e.target.closest('[data-card]');
      if (node?.dataset.card === 'game') SE.gameCard?.enter(node, cardGame(item.row.apps[0]));
      else if (node && node !== cards?.node) cards?.enter(node, item.row);
    });
    el.addEventListener('mouseout', (e) => {
      if (cards?.left(e)) cards.leave();
      friendCard()?.leaveFor(e);
    });
    el.querySelector('.se-news-track').addEventListener('scroll', dropCards, { passive: true });
  }

  // Five down (more in a portrait window, by its height), and across by the panel's width
  const ROW = 52;
  const GAP = 12; // stage-panels.css: between rows (--se-space-3)
  const COL_GAP = 24; // and between columns (--se-space-5)
  const ROW_W = 290; // a row at least this wide
  const rowsMost = () => paged.rowsMost(5, 200);
  const across = (W) => Math.max(1, Math.min(Math.ceil((panel()?.span || 4) / 2), Math.floor((W + COL_GAP) / (ROW_W + COL_GAP))));

  function fitRows(entry, { W, H }) {
    if (!(W > 0 && H > 0)) return;
    const rows = paged.fits(H, ROW, GAP);
    paged.place(entry, { W, cols: across(W), rows, row: ROW, gap: COL_GAP });
  }

  const WAITING = `<span class="se-hs-empty se-hs-fwait" role="status" aria-label="${esc(t('Loading friend activity'))}">${'<i></i>'.repeat(5)}</span>`;
  const emptyText = (failed) =>
    (failed ? t("Steam's friend activity didn't load")
      : kindsOff().length || hiddenFriends().size ? t('Nothing to show from the friends and kinds turned on') : t('Nothing from your friends this week'));

  /*
   * Until Steam's activity store is there (a start on Home): no event says so. Kept while the feed
   * loads (at most WAIT_MS), not while the first panel drawn stays: the board makes a new one
   * (a page turned), and a poll held to the old one stopped for good, the panel left loading
   */
  let waitPoll = null;
  function waitForFeed() {
    waitPoll ??= SE.poll(refresh, 1000, { active: () => cache.loading });
  }
  function stopWaiting() {
    waitPoll?.disconnect();
    waitPoll = null;
  }

  function paintActivity(cell) {
    const entry = ownPanel(cell, 'se-hs-friends se-hs-paged', (el, self) => {
      el.innerHTML = paged.html(t('Friend activity'), { prev: t('Newer activity'), next: t('Older activity'), back: t('Back to the newest') });
      paged.wire(self);
      wire(el, self);
    });
    const { rows, items, loading, failed, off } = read();
    entry.items = new Map(items.map((item) => [item.id, item]));
    entry.total = rows.length;
    if (loading) waitForFeed();
    else stopWaiting();
    paged.fill(entry, items, {
      empty: loading ? WAITING : `<span class="se-hs-empty">${esc(emptyText(failed))}</span>`,
      art: '.se-hs-fart',
      onMove: dropCards,
    });
    // Kinds turned on or off: from the first page again
    paged.restartOn(entry, off);
    // What changes by the minute, written alone: the rows keep their place and pictures
    const seen = seenAt(rows);
    for (const { id, row, friend } of items) {
      const node = entry.drawn.get(id)?.node;
      if (!node) continue;
      SE.setText(node.querySelector('.se-hs-fage'), ageOf(row.t));
      SE.attr(node, 'data-new', row.t > seen ? '' : null);
      SE.attr(node.firstElementChild, 'data-state', friend.state);
    }
    return { entry, grid: entry.el.querySelector('.se-news-track'), fit: fitRows };
  }

  ns.dropHoverCards = dropCards; // every card the board's panels open, the game card too (stage-rest.js)
  ns.stopFriendPanel = () => {
    stopWaiting();
    dropCards();
    menu?.release();
    menu = null;
  };

  /* ---------- Its place on the board (board.js) ---------- */

  function links() {
    const hidden = hiddenFriends().size;
    const list = [{ name: t('View all activity'), icon: 'activity', run: () => SE.openPage(ACTIVITY_URL) }];
    if (hidden) {
      list.push({ name: t.n(hidden, 'Show {n} hidden friend', 'Show {n} hidden friends'), icon: 'restore', run: () => hideFriends(new Set()) });
    }
    return list;
  }

  ns.FRIENDS_PANELS = {
    factivity: {
      name: t('Friend activity'),
      desc: t('What your friends did this week'),
      span: 4,
      opts: paged.switches(KINDS),
      labels: KINDS,
      icons: { achievements: 'trophy', firstplays: 'play', purchases: 'gift', wishlists: 'heart', recommended: 'thumb', shots: 'photo' },
      brief: () => String(read().rows.length || ''),
      link: links,
      ideal: (width, most) => Math.min(most, paged.height(Math.min(rowsMost(), Math.ceil(read().rows.length / across(width)) || rowsMost()), ROW, GAP)),
      share: 0.5, // of the room under the header, as the panels beside it (boardShare)
      paint: paintActivity,
    },
  };
})(window.__se);
