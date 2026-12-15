/*
 * Part of the overlay's cards (overlay-cards.js): the Workshop card, in place of Steam's Workshop
 * button, whose window is the game's Workshop on the Community in a browser (styles
 * overlay-workshop.css; Browse and Collections in overlay-workshop-browse.js).
 *
 * Yours: what you subscribe to, as Properties › Workshop has it: each on or off for this PC, dragged
 * into another load order, filtered and sorted, the items one needs and you lack called out; the one
 * picked told in full beside them (its latest change note, what it needs, the author's versions).
 * What you subscribe to comes from Steam's client (Apps.GetSubscribedWorkshopItems, followed while
 * the card is open), the rest from Steam's PublishedFile service. Steam has no call to choose an
 * author's version (it takes the one made for your branch): they're shown, never picked. The search
 * field takes the keys through a window of our own (overlay-keys.js `catchKeys`).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const TYPED_MS = 250;
  const WEEK_S = 7 * 86400;
  const NOTES_S = 3600;
  const EOK = 1; // Steam's EResult
  const GAME_MANAGED = 15; // EWorkshopFileType: an item the game keeps itself, which Steam's list leaves out
  const TEXT_MAX = 255; // a collection's name, as Steam's own field takes it

  parts.workshop = (ns, kit) => {
    const { button, icon, draw, kept, client, overlay } = ns;
    const openPage = (url) => run(() => overlay().AddWebPageRequest(url)); // in the overlay's browser
    const openFile = (id) => openPage(`https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`);
    const nowS = () => Date.now() / 1000;
    const steamWord = (name, plain) => ns.word(`#${name}`, plain);

    /* ---------- What you subscribe to ---------- */

    // `all` as Steam lists it, load order and all; `items` without what the game keeps itself, as shown
    const mine = { appid: 0, all: null, items: null, failed: false, asking: false, again: false, handle: null };
    const detailsOf = new Map(); // `${id} ${time_updated}` → the client's details of an item
    const subscribing = new Map(); // id → on, shown at once until Steam's list agrees
    const fetchMine = async (appid) => {
      if (mine.asking) {
        mine.again = true;
        return;
      }
      mine.asking = true;
      try {
        const items = (await client().Apps.GetSubscribedWorkshopItems(appid)) || [];
        const keyOf = (item) => `${item.publishedfileid} ${item.time_updated}`;
        const need = items.filter((item) => !detailsOf.has(keyOf(item))).map((item) => item.publishedfileid);
        if (need.length) {
          const got = new Map(((await client().Apps.GetSubscribedWorkshopItemDetails(appid, need)) || []).map((d) => [String(d.publishedfileid), d]));
          for (const item of items) if (got.has(String(item.publishedfileid))) detailsOf.set(keyOf(item), got.get(String(item.publishedfileid)));
        }
        for (const item of items) item.details = detailsOf.get(keyOf(item)) || null;
        if (mine.appid === appid) {
          Object.assign(mine, { all: items, items: items.filter((item) => item.details?.file_type !== GAME_MANAGED), failed: false });
          const have = new Set(mine.items.map((item) => String(item.publishedfileid)));
          for (const [id, on] of subscribing) if (have.has(id) === on) subscribing.delete(id);
        }
      } catch (err) {
        SE.debug.note(err, 'Workshop items');
        if (mine.appid === appid && !mine.items) mine.failed = true;
      }
      mine.asking = false;
      if (mine.again) {
        mine.again = false;
        fetchMine(mine.appid);
      }
      ns.sync();
    };
    // The game's list while the card is open, asked again whenever Steam says it changed
    const follow = (appid) => {
      if (mine.appid === appid) return;
      letGoMine();
      Object.assign(mine, { appid, all: null, items: null, failed: false });
      mine.handle = run(() => client().Apps.RegisterForWorkshopChanges((changed) => {
        if (!changed || Number(changed) === mine.appid) fetchMine(mine.appid);
      }));
      fetchMine(appid);
    };
    const letGoMine = () => {
      run(() => mine.handle?.unregister());
      Object.assign(mine, { appid: 0, all: null, items: null, failed: false, handle: null });
      subscribing.clear();
    };
    const mineIds = () => new Set((mine.items || []).map((item) => String(item.publishedfileid)));
    const isMine = (id, have = mineIds()) => (subscribing.has(String(id)) ? subscribing.get(String(id)) : have.has(String(id)));

    // Any Workshop file's details (GetDetails), asked once for every id not known yet; null when none came
    const files = new Map();
    const askingFiles = new Set();
    const fileOf = (id) => files.get(String(id)) || null;
    const want = (ids) => {
      const need = [...new Set(ids.map(String))].filter((id) => id !== '0' && !files.has(id) && !askingFiles.has(id));
      if (!need.length) return;
      for (const id of need) askingFiles.add(id);
      SE.steamService('GetDetails', 'CPublishedFile_GetDetails_Request', (ask) => {
        ask.set_publishedfileids(need);
        ask.set_includetags(true);
        ask.set_includeadditionalpreviews(true);
        ask.set_includechildren(true);
        ask.set_includevotes(true);
        ask.set_short_description(true);
        ask.set_strip_description_bbcode(true);
        ask.set_language(kit.steamLanguage());
      })
        .then((answer) => {
          for (const file of answer.publishedfiledetails || []) if (file.result === EOK) files.set(String(file.publishedfileid), file);
        })
        .catch((err) => SE.debug.note(err, 'Workshop details'))
        .finally(() => {
          for (const id of need) {
            askingFiles.delete(id);
            if (!files.has(id)) files.set(id, null); // not asked again while the card's open
          }
          ns.sync();
        });
    };
    const titleOf = (id) => {
      const file = fileOf(id);
      return file ? kit.filtered(file, file.title || '') : '';
    };

    // An item's latest change note (GetChangeHistory), once per update
    const notes = new Map(); // `${id} ${updated}` → { when, words, total }
    const noteOf = (one) => {
      const key = `${one.id} ${one.updated}`;
      if (!notes.has(key)) {
        notes.set(key, null);
        kept(`workshop notes ${key}`, NOTES_S, () => SE.steamService('GetChangeHistory', 'CPublishedFile_GetChangeHistory_Request', (ask) => {
          ask.set_publishedfileid(one.id);
          ask.set_total_only(false);
          ask.set_startindex(0);
          ask.set_count(1);
          ask.set_language(kit.steamLanguage());
        })).then((answer) => {
          const last = answer?.changes?.[0];
          notes.set(key, last ? { when: Number(last.timestamp) || 0, words: (last.change_description || '').trim(), total: Number(answer.total) || 0 } : false);
          ns.sync();
        });
      }
      return notes.get(key);
    };

    /* ---------- What you do here ---------- */

    const setOn = (appid, ids, on) => {
      const set = new Set(ids);
      for (const item of mine.items || []) if (set.has(String(item.publishedfileid))) item.disabled_locally = !on;
      run(() => client().Apps.SetWorkshopItemsDisabledLocally(appid, ids, !on));
      ns.sync();
    };
    const subscribe = (appid, ids, on) => {
      for (const id of ids) {
        subscribing.set(String(id), on);
        run(() => client().Apps.SubscribeWorkshopItem(appid, String(id), on));
      }
      ns.sync();
    };
    // From one load order place to another, as Steam's ReorderSubscribedItems: its whole list (what the
    // game keeps itself holds places too) moved and numbered again from 0, the places sent its indexes
    const move = (appid, from, to) => {
      const list = [...(mine.all || [])].sort((a, b) => a.load_order - b.load_order);
      const at = list.findIndex((item) => item.load_order === from);
      const into = list.findIndex((item) => item.load_order === to);
      if (at < 0 || into < 0) return;
      list.splice(into, 0, ...list.splice(at, 1));
      list.forEach((item, n) => { item.load_order = n; });
      run(() => client().Apps.MoveWorkshopItemLoadOrder(appid, at, into));
      ns.sync();
    };
    // Find Best Load Order, as Steam's: each item after what it needs, otherwise in the order subscribed
    const bestOrder = (appid) => {
      const list = [...(mine.all || [])].sort((a, b) => a.time_subscribed - b.time_subscribed);
      const byId = new Map(list.map((item) => [String(item.publishedfileid), item]));
      const seen = new Set();
      const order = [];
      const visit = (item) => {
        if (seen.has(item)) return;
        seen.add(item); // before what it needs: a loop of items needing each other ends here
        for (const id of item.details?.children || []) if (byId.has(String(id))) visit(byId.get(String(id)));
        order.push(item);
      };
      list.forEach(visit);
      order.forEach((item, at) => { item.load_order = at; });
      run(() => client().Apps.SetWorkshopItemsLoadOrder(appid, order.map((item) => item.publishedfileid)));
      ns.sync();
    };

    /* ---------- Shared parts (Browse and Collections too) ---------- */

    const artBox = (url, className) => {
      const box = el('span', `se-ov-ws-art ${className || ''}`.trim());
      box.setAttribute('aria-hidden', 'true');
      box.append(icon('workshop'), SE.art.img(url ? [url] : [], '', null, { lazy: true })); // none loads: the icon shows
      return box;
    };
    const switchOf = (label, on, press) => {
      const node = button('se-ov-switch', label, press);
      node.setAttribute('role', 'switch');
      node.setAttribute('aria-checked', String(on));
      return node;
    };
    // A heading over a part of the side, as the windows' (overlay-window.css)
    const heading = (words) => el('h3', 'se-ov-ws-heading', words);
    // A button's menu: a row runs and closes it (`many`: one of several ticked); `node` a part of its
    // own. Its listener is dropped when the body's drawn again (dropMenus)
    const menus = [];
    const menuOf = (opener, rows, className) => {
      const box = el('div', `se-ov-ws-drop ${className || ''}`.trim());
      const menu = el('div', 'se-ov-menu');
      const handle = parts.menu(document, opener, menu, () => opener.focus());
      for (const row of rows) {
        if (row.node) {
          menu.append(row.node);
          continue;
        }
        const item = button('se-ov-menu-item', '', () => {
          handle.show(false);
          opener.focus();
          row.run();
        });
        item.setAttribute('role', row.checked == null ? 'menuitem' : row.many ? 'menuitemcheckbox' : 'menuitemradio');
        if (row.checked != null) item.setAttribute('aria-checked', String(row.checked));
        item.append(el('span', null, row.name));
        menu.append(item);
      }
      opener.addEventListener('click', () => handle.show(menu.hidden));
      menus.push(handle);
      box.append(opener, menu);
      return box;
    };
    const dropMenus = () => {
      for (const handle of menus.splice(0)) handle.drop();
    };
    // A picker's button: what's chosen and a chevron, what it picks in its tooltip
    const pickButton = (label, words) => {
      const node = button('se-ov-pick se-ov-sort', '', () => {});
      node.title = label;
      node.append(el('span', null, words), icon('chevron'));
      return node;
    };
    const goButton = (words, iconName, press) => {
      const node = button('se-ov-pick se-ov-go', '', press);
      node.append(icon(iconName), el('span', null, words));
      return node;
    };
    const pageButton = (id) => goButton(t('Workshop page'), 'external', () => openFile(id));

    /* ---------- Yours ---------- */

    const SHOWS = [
      { id: 'all', name: () => t('All'), keep: () => true },
      { id: 'on', name: () => t('On'), keep: (one) => one.on },
      { id: 'off', name: () => t('Off'), keep: (one) => !one.on },
      { id: 'missing', name: () => t('Missing required items'), keep: (one) => one.missing.length > 0 },
      { id: 'updated', name: () => t('Updated this week'), keep: (one) => one.updated > nowS() - WEEK_S },
    ];
    const SORTS = [
      { id: 'order', word: 'LoadOrder', plain: 'Load Order', by: (a, b) => a.order - b.order },
      { id: 'name', word: 'Name', plain: 'Name', by: (a, b) => a.title.localeCompare(b.title, window.__seI18n?.locale) },
      { id: 'subscribed', word: 'Subscribed', plain: 'Date Subscribed', by: (a, b) => b.subscribed - a.subscribed },
      { id: 'updated', word: 'Updated', plain: 'Last Updated', by: (a, b) => b.updated - a.updated },
      { id: 'size', word: 'Size', plain: 'Size', by: (a, b) => b.size - a.size },
    ];
    const sortName = (sort) => steamWord(`AppProperties_Workshop_Subscription_Sort_${sort.word}`, sort.plain);

    const view = { appid: 0, tab: 'mine', show: 'all', sort: 'order', pick: '', pickAt: 0, grip: '' };
    const search = { words: '', shown: '', wait: 0 };
    const typed = (words) => {
      clearTimeout(search.wait);
      search.wait = setTimeout(() => {
        search.words = words.trim();
        search.shown = search.words.toLocaleLowerCase();
        ns.sync();
      }, TYPED_MS);
    };

    const entryOf = (item, have) => {
      const d = item.details || {};
      const id = String(item.publishedfileid);
      const needs = (d.children || []).map(String);
      return {
        id,
        order: Number(item.load_order) || 0,
        on: !item.disabled_locally,
        title: kit.filtered(d, d.title || '') || id,
        art: d.preview_url || '',
        blurb: kit.filtered(d, d.short_description || ''),
        tags: (d.tags || []).map(String),
        size: Number(item.file_size ?? d.file_size) || 0,
        subscribed: Number(item.time_subscribed) || 0,
        updated: Number(item.time_updated) || 0,
        needs,
        missing: needs.filter((child) => !have.has(child)),
        snapshots: d.author_snapshots || [],
        latest: String(d.manifestid ?? ''),
        used: String(item.manifestid ?? ''),
      };
    };

    const metaOf = (one) => {
      const node = el('span', 'se-ov-ws-meta');
      if (one.missing.length) {
        const first = titleOf(one.missing[0]);
        node.dataset.tone = 'bad';
        node.textContent = one.missing.length === 1 && first ? t('Needs {name}', { name: first }) : t.n(one.missing.length, 'Needs {n} item', 'Needs {n} items');
      } else if (one.updated > nowS() - WEEK_S) {
        node.dataset.tone = 'new';
        node.textContent = t('Updated {when}', { when: SE.ago(one.updated) });
      } else node.textContent = [one.tags[0], SE.bytes(one.size)].filter(Boolean).join(' · ');
      return node;
    };

    /*
     * Dragged by its grip into another place, as in Properties › Workshop (only while every item is
     * shown in load order). The rows' places are read once as the drag starts and held against the
     * list's scroll; the line marks where it would land. Held near the list's top or bottom edge, the
     * list scrolls, faster the nearer.
     */
    const EDGE = 48; // px from the list's edge where a drag scrolls it
    const EDGE_SPEED = 16; // px a frame at the very edge
    const startDrag = (event, appid, list, from) => {
      if (event.button !== 0) return;
      const grip = event.currentTarget;
      const box = grip.closest('.se-ov-ws-rows');
      const row = grip.closest('.se-ov-ws-row');
      if (!box || !row) return;
      event.preventDefault();
      const frame = box.getBoundingClientRect();
      const start = box.scrollTop;
      const places = [...box.querySelectorAll('.se-ov-ws-row')].map((one) => {
        const r = one.getBoundingClientRect();
        return { top: r.top - frame.top + start, mid: r.top - frame.top + start + r.height / 2, bottom: r.bottom - frame.top + start };
      });
      const line = el('div', 'se-ov-ws-line');
      box.append(line);
      row.dataset.dragged = '';
      let at = from;
      let lastY = event.clientY;
      let frameId = 0;
      const place = () => {
        const y = lastY - frame.top + box.scrollTop;
        const found = places.findIndex((place) => y < place.mid);
        at = found < 0 ? places.length : found;
        const edge = at < places.length ? places[at].top : places[places.length - 1].bottom;
        line.style.transform = `translateY(${edge}px)`;
      };
      const step = () => {
        const near = lastY < frame.top + EDGE ? lastY - frame.top - EDGE : lastY > frame.bottom - EDGE ? lastY - frame.bottom + EDGE : 0;
        frameId = 0;
        if (!near) return;
        const before = box.scrollTop;
        box.scrollTop += Math.sign(near) * Math.ceil(EDGE_SPEED * Math.min(1, Math.abs(near) / EDGE));
        if (box.scrollTop === before) return; // at its end
        place();
        frameId = requestAnimationFrame(step);
      };
      const moved = (e) => {
        lastY = e.clientY;
        place();
        if (!frameId) frameId = requestAnimationFrame(step);
      };
      const end = (apply) => {
        cancelAnimationFrame(frameId);
        grip.removeEventListener('pointermove', moved);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('lostpointercapture', lost);
        line.remove();
        delete row.dataset.dragged;
        const to = at > from ? at - 1 : at;
        if (apply && to !== from) move(appid, list[from].order, list[to].order);
      };
      const up = () => end(true);
      const lost = () => end(false);
      grip.setPointerCapture(event.pointerId);
      grip.addEventListener('pointermove', moved);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('lostpointercapture', lost);
      moved(event);
    };

    const rowOf = (appid, one, list, at, drag) => {
      const node = el('div', 'se-ov-ws-row');
      node.dataset.id = one.id;
      node.setAttribute('aria-current', String(one.id === view.pick));
      if (subscribing.get(one.id) === false) node.setAttribute('aria-busy', 'true'); // leaving: Steam's list drops it next
      if (drag) {
        const grip = button('se-ov-ws-grip', t('Move {name}', { name: one.title }), () => {});
        grip.append(icon('grip'));
        grip.addEventListener('pointerdown', (event) => startDrag(event, appid, list, at));
        // The keyboard's way: up and down a place at a time, the grip keeping the focus
        grip.addEventListener('keydown', (event) => {
          const to = at + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] || 0);
          if (to === at || to < 0 || to >= list.length) return;
          event.preventDefault();
          view.grip = one.id;
          move(appid, list[at].order, list[to].order);
        });
        node.append(grip);
      }
      const pick = button('se-ov-ws-pickrow', '', () => {
        view.pick = one.id;
        ns.sync();
      });
      const words = el('span', 'se-ov-ws-words');
      words.append(el('b', null, one.title), metaOf(one));
      pick.append(el('span', 'se-ov-ws-order', String(one.order + 1)), artBox(one.art), words);
      const toggle = switchOf(one.title, one.on, () => setOn(appid, [one.id], !one.on));
      toggle.title = steamWord(one.on ? 'AppProperties_Workshop_DisableLocally' : 'AppProperties_Workshop_EnableLocally', one.on ? 'Disable Locally' : 'Enable Locally');
      node.append(pick, toggle);
      return node;
    };

    // The author's versions: Steam uses the one made for your branch, marked here, and none is chosen
    const versionsOf = (one) => {
      const branch = (s) => (s.game_branch_min === s.game_branch_max ? s.game_branch_min : `${s.game_branch_min} – ${s.game_branch_max}`) || '';
      const all = [
        { name: steamWord('AppProperties_Workshop_Snapshot_Latest', 'Latest Version'), when: one.updated, manifest: one.latest },
        ...one.snapshots.map((s) => ({ name: branch(s), when: Number(s.timestamp) || 0, manifest: String(s.manifestid ?? '') })),
      ];
      const box = el('div', 'se-ov-ws-versions');
      for (const v of all) {
        const line = el('div', 'se-ov-ws-version');
        line.append(el('b', null, v.name), el('span', null, v.when ? SE.day(v.when) : ''));
        if (v.manifest && v.manifest === one.used) line.append(el('small', 'se-ov-ws-chip', t('In use')));
        box.append(line);
      }
      box.append(el('p', 'se-ov-ws-quiet', t('Steam uses the version made for your game’s branch.')));
      return box;
    };

    // What an item needs: each subscribed, or a Subscribe here
    const needsOf = (appid, ids, have) => {
      const box = el('div', 'se-ov-ws-needs');
      for (const id of ids) {
        const line = el('div', 'se-ov-ws-need');
        line.append(artBox(fileOf(id)?.preview_url || '', 'se-ov-ws-art-sm'), el('b', null, titleOf(id) || t('Loading…')));
        if (isMine(id, have)) {
          const done = el('span', 'se-ov-ws-done');
          done.append(icon('check'), steamWord('AppDetails_Subscribed', 'Subscribed'));
          line.append(done);
        } else {
          line.dataset.missing = '';
          const sub = button('se-ov-pick se-ov-ws-sub', '', () => subscribe(appid, [id], true));
          sub.textContent = steamWord('AppDetails_SubscribeToItem', 'Subscribe');
          line.append(sub);
        }
        box.append(line);
      }
      return box;
    };

    // The side's parts, drawn into its box apart from the list (a pick draws only them)
    const mineSide = (appid, one, have) => {
      const node = el('div');
      const about = el('div', 'se-ov-ws-about');
      about.append(el('b', null, one.title), el('span', null, [one.tags.slice(0, 2).join(', '), SE.bytes(one.size)].filter(Boolean).join(' · ')));
      node.append(artBox(one.art, 'se-ov-ws-big'), about);
      if (one.blurb) node.append(el('p', 'se-ov-ws-blurb', one.blurb));
      const note = noteOf(one);
      if (note) {
        const box = el('div', 'se-ov-ws-note');
        const top = el('div', 'se-ov-ws-note-top');
        top.append(el('b', null, t('Updated {when}', { when: SE.ago(note.when || one.updated) })));
        if (note.total) {
          const all = button('se-ov-ws-link', '', () => openPage(`https://steamcommunity.com/sharedfiles/filedetails/changelog/${one.id}`));
          all.textContent = t.n(note.total, '{n} change note', '{n} change notes');
          top.append(all);
        }
        box.append(top);
        if (note.words) box.append(el('p', null, note.words));
        node.append(box);
      }
      if (one.needs.length) node.append(heading(t('Depends on')), needsOf(appid, one.needs, have));
      if (one.snapshots.length) node.append(heading(t('Versions')), versionsOf(one));
      const acts = el('div', 'se-ov-ws-acts');
      const drop = button('se-ov-pick se-ov-ws-unsub', '', () => subscribe(appid, [one.id], false));
      drop.disabled = subscribing.get(one.id) === false;
      drop.append(icon('trash'), el('span', null, steamWord('AppProperties_Workshop_Unsubscribe', 'Unsubscribe')));
      acts.append(drop, pageButton(one.id));
      node.append(acts);
      return [...node.childNodes];
    };

    const minePane = (appid) => {
      const have = mineIds();
      const all = (mine.items || []).map((item) => entryOf(item, have));
      want(all.flatMap((one) => one.missing.slice(0, 1)));
      const show = SHOWS.find((one) => one.id === view.show);
      const sort = SORTS.find((one) => one.id === view.sort);
      const found = search.shown
        ? all.filter((one) => one.title.toLocaleLowerCase().includes(search.shown) || one.tags.some((tag) => tag.toLocaleLowerCase().includes(search.shown)))
        : all;
      const list = found.filter(show.keep).sort(sort.by);
      // The one picked gone from the list (unsubscribed): the row now in its place
      const at = list.findIndex((one) => one.id === view.pick);
      const picked = list[at] || (view.pick && !have.has(view.pick) ? list[Math.min(view.pickAt, list.length - 1)] : list[0]) || null;
      view.pick = picked?.id || '';
      view.pickAt = Math.max(0, list.indexOf(picked));
      if (picked) want(picked.needs);
      const drag = view.sort === 'order' && view.show === 'all' && !search.shown;
      const missing = all.filter((one) => one.missing.length).length;
      const key = [view.show, view.sort, search.shown, !!picked, mine.items ? 1 : 0, mine.failed,
        all.map((one) => [one.id, one.order, one.on, one.updated, one.size, one.missing, isMine(one.id, have)]),
        all.flatMap((one) => one.missing.slice(0, 1)).map(titleOf)];
      return {
        key,
        list: '.se-ov-ws-rows',
        same: `${view.show}\n${view.sort}\n${search.shown}`,
        pick: view.pick,
        side: picked && {
          key: [picked, noteOf(picked), isMine(picked.id, have), picked.needs.map((id) => [titleOf(id), isMine(id, have), fileOf(id)?.preview_url])],
          rows: () => mineSide(appid, picked, have),
        },
        rows: () => {
          if (!mine.items) return [el('p', 'se-ov-empty', mine.failed ? t('Steam didn’t answer') : t('Loading…'))];
          if (!all.length) {
            const none = el('div', 'se-ov-ws-none');
            none.append(el('p', 'se-ov-empty', t('You don’t subscribe to anything for this game yet')));
            none.append(goButton(t('Browse the Workshop'), 'workshop', () => {
              view.tab = 'browse';
              ns.sync();
            }));
            return [none];
          }
          const bar = el('div', 'se-ov-ws-bar');
          bar.append(
            menuOf(pickButton(t('Show'), show.name()), SHOWS.map((one) => ({
              name: one.name(), checked: one.id === view.show, run: () => { view.show = one.id; ns.sync(); },
            }))),
            menuOf(pickButton(t('Sort by'), sortName(sort)), SORTS.map((one) => ({
              name: sortName(one), checked: one.id === view.sort, run: () => { view.sort = one.id; ns.sync(); },
            }))),
          );
          const on = all.filter((one) => one.on).length;
          bar.append(el('span', 'se-ov-ws-total', t('{on} on · {off} off · {size}', {
            on: on.toLocaleString(), off: (all.length - on).toLocaleString(), size: SE.bytes(all.reduce((sum, one) => sum + one.size, 0)),
          })));
          const ids = list.map((one) => one.id);
          const more = button('se-ov-tool', t('More'), () => {});
          more.append(icon('more'));
          bar.append(menuOf(more, [
            { name: steamWord('AppProperties_Workshop_ResetLoadOrder', 'Find Best Load Order'), run: () => bestOrder(appid) },
            { name: steamWord('AppProperties_Workshop_EnableAll', 'Enable Filtered'), run: () => setOn(appid, ids, true) },
            { name: steamWord('AppProperties_Workshop_DisableAll', 'Disable Filtered'), run: () => setOn(appid, ids, false) },
            { name: steamWord('AppProperties_Workshop_SaveFilteredToCollection', 'Save Filtered to Collection'), run: () => browse.startSave(ids) },
          ], 'se-ov-ws-drop-end'));
          const main = el('div', 'se-ov-ws-main');
          main.append(bar);
          if (missing && view.show !== 'missing') {
            const alert = el('div', 'se-ov-ws-alert');
            alert.append(icon('warning'), el('span', null, t.n(missing, '{n} item needs you', '{n} items need you')));
            const them = button('se-ov-ws-link', '', () => {
              view.show = 'missing';
              ns.sync();
            });
            them.textContent = t('Show them');
            alert.append(them);
            main.append(alert);
          }
          const rows = el('div', 'se-ov-ws-rows');
          rows.append(...(list.length ? list.map((one, at) => rowOf(appid, one, list, at, drag)) : [el('p', 'se-ov-empty', t('Nothing found'))]));
          main.append(rows);
          return picked ? [main, el('div', 'se-ov-ws-side')] : [main];
        },
      };
    };

    /* ---------- The card ---------- */

    const browse = parts.workshopBrowse({
      ns, kit, view, search, mineIds, isMine, subscribe, steamWord, want, fileOf, titleOf, artBox, switchOf, heading,
      menuOf, pickButton, goButton, pageButton, needsOf, openFile, TEXT_MAX,
    });
    const TABS = [
      { id: 'mine', name: () => t('Yours'), count: () => (mine.items ? mine.items.length.toLocaleString() : '') },
      { id: 'collections', name: () => t('Collections'), count: browse.collectionCount },
      { id: 'browse', name: () => t('Browse'), count: () => '' },
    ];

    let letGo = null; // the search field's key window
    const card = {
      window: 'Workshop',
      title: t('Workshop'),
      whole: true,
      tall: true,
      tools(c) {
        const tabs = el('div', 'se-seg se-ov-ws-tabs');
        tabs.setAttribute('role', 'group');
        tabs.setAttribute('aria-label', t('Show'));
        c.tabs = TABS.map((tab) => {
          const node = button('', '', () => {
            view.tab = tab.id;
            ns.sync();
          });
          const count = el('b');
          node.append(tab.name(), count);
          tabs.append(node);
          return { tab, node, count };
        });
        const find = parts.searchField(ns, t('Search the Workshop'), typed, { bare: true });
        letGo = parts.catchKeys(find.input); // this page never gets the keys (overlay-keys.js)
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [tabs, find.node, close];
      },
      closed() {
        letGo?.();
        letGo = null;
        clearTimeout(search.wait);
        Object.assign(search, { words: '', shown: '' });
        dropMenus();
        letGoMine();
        browse.closed();
        for (const [id, file] of files) if (!file) files.delete(id); // asked again next time
      },
      destroy() {
        card.closed();
      },
      draw(c, appid) {
        follow(appid);
        if (view.appid !== appid) {
          Object.assign(view, { appid, tab: 'mine', show: 'all', sort: 'order', pick: '', pickAt: 0 });
          browse.reset();
        }
        for (const { tab, node, count } of c.tabs) {
          SE.attr(node, 'aria-pressed', String(tab.id === view.tab));
          SE.setText(count, tab.count());
          count.hidden = !count.textContent;
        }
        const pane = view.tab === 'mine' ? minePane(appid) : view.tab === 'browse' ? browse.browsePane(appid) : browse.collectionsPane(appid);
        // A change Steam reports draws the list again where it was; another tab, filter or search from
        // its top. Read only when it's drawn again, never on the passes that change nothing. A pick
        // only marks its row and draws the side
        const sig = JSON.stringify([view.tab, pane.key]);
        const list = `${view.tab}\n${pane.same}`;
        const at = sig !== c.sig && c.list === list ? c.body.querySelector(pane.list)?.scrollTop || 0 : 0;
        c.sig = sig;
        c.list = list;
        draw(c.body, [view.tab, pane.key], () => {
          dropMenus();
          browse.redrawn();
          return pane.rows();
        });
        c.node.dataset.tab = view.tab;
        if (pane.side) {
          for (const row of c.body.querySelectorAll(`${pane.list} > [data-id]`)) SE.attr(row, 'aria-current', String(row.dataset.id === pane.pick));
          const side = c.body.querySelector(':scope > .se-ov-ws-side');
          if (side) draw(side, pane.side.key, pane.side.rows, true);
        }
        const box = c.body.querySelector(pane.list);
        if (box && at && box.scrollTop !== at) box.scrollTop = at;
        if (view.grip) {
          c.body.querySelector(`.se-ov-ws-row[data-id="${CSS.escape(view.grip)}"] .se-ov-ws-grip`)?.focus();
          view.grip = '';
        }
      },
    };
    return card;
  };
})(window.__se);
