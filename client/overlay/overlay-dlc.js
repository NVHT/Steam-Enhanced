/*
 * Part of the overlay's cards (overlay-cards.js): the DLC card, in place of Steam's DLC button, whose
 * window is the game's DLC page on the Store in a browser (styles overlay-dlc.css).
 *
 * The game's DLC as covers, All / Yours / Not yours, the one picked told in full beside them. Yours
 * have Steam's own install switch (SetDLCEnabled, as Properties › DLC); the rest their price, a
 * wishlist heart and their Store page in the overlay's browser. What's yours comes from the game's
 * app details (vecDLC, followed while the card is open); prices, art, words and DLC not out yet from
 * the Store (IStoreQueryService/Query by the game as parent: its CORS lets Steam's windows ask). The
 * search field takes the keys through a window of our own (overlay-keys.js `catchKeys`).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const API = 'https://api.steampowered.com/';
  const ART = 'https://shared.cloudflare.steamstatic.com/store_item_assets/';
  const STORE_S = 3600; // the Store's list of a game's DLC, kept this long
  const WISH_S = 600;
  const QUERY_MAX = 100;
  const MUSIC = 11; // the Store's item type for a soundtrack
  const STEAMID64_BASE = 76561197960265728n;
  const TYPED_MS = 250;
  const SIZE_MIN = 1024 * 1024; // below this a size is no content of its own (an edition's DLC kept in the game's files)

  // The Store's words come with HTML entities; read in an inert document, never run
  // A sale's last day (SE.day reads a coming day as "Today")
  const ENDS = new Intl.DateTimeFormat(window.__seI18n?.locale, { month: 'short', day: 'numeric' });
  const plain = (html) => (html ? new DOMParser().parseFromString(html, 'text/html').body.textContent.trim() : '');

  parts.dlc = (ns) => {
    const { button, icon, draw, kept, client, overlay } = ns;
    const openPage = (url) => run(() => overlay().AddWebPageRequest(url)); // in the overlay's browser
    const country = () => run(() => SE.global('App').m_CurrentUser.strCountryCode) || 'US';
    const selfId = () => {
      const account = Number(run(() => ns.self().accountid)) || 0;
      return account ? String(BigInt(account) + STEAMID64_BASE) : '';
    };

    /* ---------- What Steam and the Store have ---------- */

    // Games whose last Store query failed: kept() answers [] then, which looks like no DLC on the Store
    const storeFailed = new Set();
    const storeItems = (appid) => kept(`dlc ${appid}`, STORE_S, () => askStore(appid).then((items) => {
      storeFailed.delete(appid);
      return items;
    }, (err) => {
      storeFailed.add(appid);
      throw err;
    }));
    // A page at a time (the Store answers QUERY_MAX at most) until one comes short
    const askStore = async (appid) => {
      const language = await Promise.resolve(run(() => client().Settings.GetCurrentLanguage())).catch(() => '');
      const items = [];
      // At most 30 pages (3000 DLC): a Store that ignored start would otherwise be asked forever
      for (let n = 0; n < 30; n++) {
        const page = await askPage(appid, language, items.length);
        items.push(...page.items);
        if (page.items.length < QUERY_MAX || items.length >= page.total) break;
      }
      return items;
    };
    const askPage = async (appid, language, start) => {
      const input = {
        query: {
          start,
          count: QUERY_MAX,
          // Soundtracks, software and videos sold for the game aren't DLC to the Store
          filters: { parent_appids: [appid], type_filters: { include_dlc: true, include_music: true, include_software: true, include_videos: true } },
        },
        // It answers nothing without a country and the Steam realm
        context: { language: /^[a-z]+$/.test(language) ? language : 'english', country_code: country(), steam_realm: 1 },
        data_request: { include_basic_info: true, include_assets: true, include_release: true },
      };
      const answer = await fetch(`${API}IStoreQueryService/Query/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`, { credentials: 'omit' });
      if (!answer.ok) throw new Error(`Store query: ${answer.status}`);
      const response = (await answer.json())?.response;
      const items = response?.store_items || [];
      return { items, total: Number(response?.metadata?.total_matching_records) || Infinity };
    };

    // Asked signed in, so a private wishlist answers too
    const wishlist = () => kept('dlc wishlist', WISH_S, async () => {
      const steamid = selfId();
      if (!steamid) return [];
      const answer = await SE.steamService('GetWishlist', 'CWishlist_GetWishlist_Request', (ask) => ask.set_steamid(steamid));
      return (answer.items || []).map((item) => item.appid);
    });

    // The game's app details while the card is open: what you own and what's installed, as it changes
    const detailsStore = () => SE.global('appDetailsStore', (s) => typeof s.RegisterForAppData === 'function');
    let held = null; // { appid, handle }
    let details = null;
    const follow = (appid) => {
      if (held?.appid === appid) return;
      run(() => held?.handle?.unregister());
      details = null;
      held = { appid, handle: null };
      let now = true; // its first answer comes inside this call, in the middle of a draw
      held.handle = run(() => detailsStore().RegisterForAppData(appid, (got) => {
        details = got || null;
        if (!now) ns.sync();
      }));
      now = false;
    };
    const letGoDetails = () => {
      run(() => held?.handle?.unregister());
      held = null;
      details = null;
    };

    // A DLC's art: the Store's current header, then the names Steam and the bare folders keep
    const artOf = (id, item, mine) => {
      const assets = item?.assets;
      const format = assets?.asset_url_format;
      return [...new Set([
        format && assets.header ? ART + format.replace('${FILENAME}', assets.header) : '',
        mine?.strHeaderFilename ? `${ART}steam/apps/${id}/${mine.strHeaderFilename}` : '',
        `${ART}steam/apps/${id}/header.jpg`,
      ].filter(Boolean))];
    };

    const entryOf = (id, item, mine) => {
      const offer = item?.best_purchase_option;
      const ends = (offer?.active_discounts || []).map((one) => Number(one.discount_end_date) || 0).filter(Boolean);
      return {
        id,
        name: mine?.strName || item?.name || '',
        owned: !!mine && (mine.rtPurchaseDate > 0 || mine.strState !== 'notinstalled'),
        bought: Number(mine?.rtPurchaseDate) || 0,
        state: mine?.strState || '',
        enabled: !!mine?.bEnabled,
        size: Number(mine?.lDiskUsageBytes) || 0,
        music: item?.type === MUSIC,
        onStore: !!item || !!mine?.bAvailableOnStore,
        price: offer?.formatted_final_price || '',
        was: offer?.discount_pct > 0 ? offer.formatted_original_price || '' : '',
        off: Number(offer?.discount_pct) || 0,
        ends: ends.length ? Math.min(...ends) : 0,
        free: !!item?.is_free,
        soon: item?.is_coming_soon ? plain(item.release?.custom_release_date_message) || t('Coming soon') : '',
        out: Number(item?.release?.steam_release_date) || 0,
        blurb: plain(item?.basic_info?.short_description),
        art: artOf(id, item, mine),
      };
    };

    // Yours first, newest bought first; then the rest, newest out first, those not out yet last
    const rank = (a, b) =>
      Number(b.owned) - Number(a.owned) ||
      (a.owned ? b.bought - a.bought : Number(!!a.soon) - Number(!!b.soon) || b.out - a.out) ||
      a.name.localeCompare(b.name);

    const listOf = (items) => {
      const mine = new Map((Array.isArray(details?.vecDLC) ? details.vecDLC : []).map((one) => [Number(one.unAppID), one]));
      const all = new Map();
      for (const item of items) {
        const id = Number(item?.appid ?? item?.id);
        if (id) all.set(id, entryOf(id, item, mine.get(id)));
      }
      for (const [id, one] of mine) if (!all.has(id)) all.set(id, entryOf(id, null, one));
      return [...all.values()].sort(rank);
    };

    /* ---------- What you do here ---------- */

    const TABS = [
      { id: 'all', name: () => t('All'), keep: () => true },
      { id: 'mine', name: () => t('Yours'), keep: (one) => one.owned },
      { id: 'rest', name: () => t('Not yours'), keep: (one) => !one.owned },
    ];
    const view = { appid: 0, tab: 'all', pick: 0 };
    const viewFor = (appid) => {
      if (view.appid !== appid) Object.assign(view, { appid, tab: 'all', pick: 0 });
      return view;
    };
    const search = { shown: '', wait: 0 };
    const typed = (words) => {
      clearTimeout(search.wait);
      search.wait = setTimeout(() => {
        search.shown = words.trim().toLocaleLowerCase();
        ns.sync();
      }, TYPED_MS);
    };

    // A heart pressed: shown at once, put back when Steam refuses it; pressed again only once Steam answered
    const wishing = new Map(); // appid → on
    const wishSent = new Set(); // appids whose change Steam hasn't answered yet
    const toggleWish = async (id, on) => {
      if (wishSent.has(id)) return;
      wishSent.add(id);
      wishing.set(id, on);
      ns.sync();
      try {
        await SE.steamService(on ? 'AddToWishlist' : 'RemoveFromWishlist', on ? 'CWishlist_AddToWishlist_Request' : 'CWishlist_RemoveFromWishlist_Request', (ask) => ask.set_appid(id));
        ns.forget('dlc wishlist');
      } catch (err) {
        SE.debug.note(err, 'DLC wishlist');
        wishing.set(id, !on); // what the heart showed before the press
      }
      wishSent.delete(id);
      ns.sync();
    };
    // A switch pressed shows its new side at once, pending until Steam's details flip (or it gives up)
    const PENDING_MS = 15000;
    const pending = new Map(); // dlc appid → { on, wait }
    const install = (appid, one) => {
      const on = !(pending.get(one.id)?.on ?? one.enabled);
      clearTimeout(pending.get(one.id)?.wait);
      pending.set(one.id, { on, wait: setTimeout(() => {
        pending.delete(one.id);
        ns.sync();
      }, PENDING_MS) });
      run(() => client().Apps.SetDLCEnabled(appid, one.id, on));
      ns.sync();
    };
    const letGoPending = () => {
      for (const one of pending.values()) clearTimeout(one.wait);
      pending.clear();
    };

    /* ---------- Parts ---------- */

    // Steam's own word for a DLC's state (Properties › DLC), the theme's when it has none
    const stateWord = (one) =>
      ns.word(`#AppProperties_Dlc_State_${one.state}`, one.state === 'notinstalled' ? t('Not installed') : t('Installed'));

    const artBox = (one, className) => {
      const box = el('span', `se-ov-dlc-art ${className}`);
      box.setAttribute('aria-hidden', 'true');
      box.append(icon('puzzle'), SE.art.img(one.art, '', null, { lazy: true })); // none loads: the icon shows
      return box;
    };

    const priceOf = (one, className) => {
      const node = el('span', `se-ov-dlc-price ${className || ''}`.trim());
      if (one.soon) node.append(el('span', 'se-ov-dlc-soon', one.soon));
      else if (one.free && !one.price) node.append(el('b', null, t('Free')));
      else if (one.price) {
        if (one.off) node.append(el('small', 'se-ov-dlc-off', `−${one.off}%`));
        if (one.was) node.append(el('s', null, one.was));
        node.append(el('b', null, one.price));
      }
      return node;
    };

    // Its name without the game's on a tile (the side has it whole)
    const tile = (one, game) => {
      const node = button('se-ov-dlc-tile', one.name, () => {
        view.pick = one.id;
        ns.sync();
      });
      node.dataset.id = one.id;
      node.setAttribute('aria-current', String(one.id === view.pick));
      const line = one.owned ? el('span', 'se-ov-dlc-mine') : priceOf(one);
      if (one.owned) line.append(icon('check'), one.music ? t('Owned') : stateWord(one));
      node.append(artBox(one, ''), el('b', null, SE.dlcName(one.name, game)), line);
      return node;
    };

    // The side's parts, drawn into its box apart from the grid (a pick draws only them)
    const side = (appid, one, wished) => {
      const node = el('div');
      const meta = [one.music ? t('Soundtrack') : t('DLC')];
      if (one.owned && one.bought) meta.push(t('Added {day}', { day: SE.day(one.bought) }));
      else if (one.out && !one.soon) meta.push(SE.day(one.out));
      const about = el('div', 'se-ov-dlc-about');
      about.append(el('b', null, one.name), el('span', null, meta.join(' · ')));
      node.append(artBox(one, 'se-ov-dlc-big'), about);
      if (one.blurb) node.append(el('p', 'se-ov-dlc-blurb', one.blurb));
      const acts = el('div', 'se-ov-dlc-acts');
      if (one.owned && !one.music) {
        const words = el('span', 'se-ov-dlc-state');
        words.append(el('b', null, [stateWord(one), one.size >= SIZE_MIN ? SE.bytes(one.size) : ''].filter(Boolean).join(' · ')));
        const toggle = button('se-ov-switch', t('Install {name}', { name: one.name }), () => install(appid, one));
        const wanted = pending.get(one.id);
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-checked', String(wanted ? wanted.on : one.enabled));
        if (wanted) toggle.setAttribute('aria-busy', 'true');
        acts.dataset.kind = 'switch';
        acts.append(words, toggle);
      } else if (!one.owned && one.onStore) {
        const heart = button('se-ov-tool se-ov-dlc-heart', wished ? t('On your wishlist') : t('Add to wishlist'), () => toggleWish(one.id, !wished));
        heart.setAttribute('aria-pressed', String(wished));
        if (wishSent.has(one.id)) heart.setAttribute('aria-busy', 'true');
        heart.append(icon('heart'));
        const store = button('se-ov-pick se-ov-go', '', () => openPage(`https://store.steampowered.com/app/${one.id}/`));
        store.append(icon('store'), el('span', null, t('Store page')));
        acts.append(priceOf(one, 'se-ov-dlc-big-price'), heart, store);
      }
      if (one.off && one.ends && !one.owned) node.append(el('p', 'se-ov-dlc-ends', t('Offer ends {day}', { day: ENDS.format(new Date(one.ends * 1000)) })));
      if (acts.childNodes.length) node.append(acts);
      return [...node.childNodes];
    };

    /* ---------- The card ---------- */

    let letGo = null; // the search field's key window
    const card = {
      window: 'DLC',
      title: t('DLC'),
      whole: true,
      tall: true,
      load: async (appid) => ({ items: await storeItems(appid), wishes: await wishlist() }),
      tools(c) {
        const find = parts.searchField(ns, t('Search DLC'), typed, { bare: true });
        letGo = parts.catchKeys(find.input); // this page never gets the keys (overlay-keys.js)
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [find.node, close];
      },
      closed() {
        letGo?.();
        letGo = null;
        clearTimeout(search.wait);
        search.shown = '';
        letGoDetails();
        letGoPending();
      },
      destroy() {
        card.closed();
      },
      draw(c, appid) {
        follow(appid);
        const v = viewFor(appid);
        const wishes = new Set(c.data.wishes || []);
        for (const [id, on] of wishing) {
          if (on) wishes.add(id);
          else wishes.delete(id);
        }
        const list = listOf(c.data.items || []);
        for (const one of list) {
          const wanted = pending.get(one.id);
          if (wanted && wanted.on === one.enabled) {
            clearTimeout(wanted.wait);
            pending.delete(one.id);
          }
        }
        const noStore = storeFailed.has(appid);
        const found = search.shown ? list.filter((one) => one.name.toLocaleLowerCase().includes(search.shown)) : list;
        const shown = found.filter(TABS.find((tab) => tab.id === v.tab).keep);
        const picked = shown.find((one) => one.id === v.pick) || shown[0] || null;
        v.pick = picked?.id || 0;
        const installed = list.filter((one) => one.owned && !one.music && one.state !== 'notinstalled');
        const key = [v.tab, search.shown, !!picked, details ? 1 : 0, noStore,
          list.map((one) => [one.id, one.owned, one.state, one.enabled, one.size, one.price, one.off])];
        // A change Steam reports draws the grid again where it was; a new tab or search from its top.
        // Read only when it's drawn again, never on the passes that change nothing. A pick only marks
        // its tile and draws the side
        const sig = JSON.stringify(key);
        const same = c.list === `${v.tab}\n${search.shown}`;
        const at = sig !== c.sig && same ? c.body.querySelector('.se-ov-dlc-grid')?.scrollTop || 0 : 0;
        c.sig = sig;
        c.list = `${v.tab}\n${search.shown}`;
        draw(c.body, key, () => {
          const noStoreWords = t('The Store didn’t answer: prices and DLC you don’t own are missing');
          const missing = noStore ? el('p', 'se-ov-dlc-missing', noStoreWords) : null;
          if (!list.length) return [el('p', 'se-ov-empty', !details ? t('Loading…') : noStore ? noStoreWords : t('This game has no DLC'))];
          const tabs = el('div', 'se-seg');
          tabs.setAttribute('role', 'group');
          tabs.setAttribute('aria-label', t('Show'));
          for (const tab of TABS) {
            const node = button('', '', () => {
              v.tab = tab.id;
              ns.sync();
            });
            node.setAttribute('aria-pressed', String(tab.id === v.tab));
            node.append(tab.name(), el('b', null, found.filter(tab.keep).length.toLocaleString()));
            tabs.append(node);
          }
          const bar = el('div', 'se-ov-dlc-bar');
          bar.append(tabs);
          if (installed.length) {
            const size = installed.reduce((sum, one) => sum + one.size, 0);
            const n = installed.length.toLocaleString();
            bar.append(el('span', 'se-ov-dlc-total', size >= SIZE_MIN
              ? t.n(installed.length, '{n} installed · {size}', '{n} installed · {size}', { n, size: SE.bytes(size) })
              : t('Installed · {n}', { n })));
          }
          const grid = el('div', 'se-ov-dlc-grid');
          const game = SE.gameName(appid);
          grid.append(...(shown.length ? shown.map((one) => tile(one, game)) : [el('p', 'se-ov-empty', t('Nothing found'))]));
          const main = el('div', 'se-ov-dlc-main');
          main.append(...[bar, missing, grid].filter(Boolean));
          return picked ? [main, el('div', 'se-ov-dlc-side')] : [main];
        });
        if (picked) {
          for (const tile of c.body.querySelectorAll('.se-ov-dlc-grid > [data-id]')) SE.attr(tile, 'aria-current', String(Number(tile.dataset.id) === v.pick));
          const box = c.body.querySelector(':scope > .se-ov-dlc-side');
          const wished = wishes.has(picked.id);
          if (box) draw(box, [picked, wished, wishSent.has(picked.id), pending.get(picked.id)?.on], () => side(appid, picked, wished), true);
        }
        const grid = c.body.querySelector('.se-ov-dlc-grid');
        if (grid && at && grid.scrollTop !== at) grid.scrollTop = at;
      },
    };
    return card;
  };
})(window.__se);
