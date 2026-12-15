/*
 * Part of the overlay's cards (overlay-cards.js): the Achievements card, in the overlay's own page
 * (styles overlay-achievements.css): the latest unlock and each rarity's count beside the whole list,
 * which can be searched (overlay-keys.js), sorted and compared with a friend. Tracked ones are Steam's
 * own pinned achievements (its window has them too): first in the list, and all there is of the panel
 * kept on screen, a window of our own (overlay-keys.js) Steam pins over the game. Nothing else is written.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const NAME = 'Achievements'; // Steam's window: closed when left open; its opacity setting is the panel's
  const CLOSED = 0; // Steam's EWindowVisibility
  const PANEL_W = 320;
  const PANEL_MIN_H = 48; // where its height starts, before it's fitted
  const PANEL_EDGE = 24; // where it starts out, from the screen's corner
  const OWN = 'SteamEnhancedPanel';
  const KEPT_KEY = 'se-ov-achs-kept';
  const PLACE_KEY = 'se-ov-achs-place';
  const SHEETS = /^(?:core\/|client\/(?:shared\/achievement-tiers|overlay\/overlay-(?:cards|window|achievements))\.css$)/;
  const RELOAD_MS = 30000; // asked again this often, for progress Steam doesn't tell of
  const PAGE = 60; // rows drawn, and as many more each time the list nears its end
  const ON_SCREEN = 5; // most tracked ones kept on screen
  const CLOSEST = 3; // kept on screen while none is tracked
  const DAY_S = 86400;
  const STEAMID64_BASE = 76561197960265728n; // an account number's 64-bit Steam ID, less the number

  const progressOf = (a) => (a.flMaxProgress > 1 ? Math.min(1, Math.max(0, a.flCurrentProgress / a.flMaxProgress)) : 0);
  const pctOf = (a) => (Number.isFinite(a.flAchieved) ? a.flAchieved : null);
  // Group achievements (the setting): Rarity only while there are tiers
  const groupMode = () => {
    const mode = SE.settings?.get('ach-groups') || 'off';
    return mode === 'tier' && !SE.rarity.tierOf(50) ? 'off' : mode;
  };
  const pctText = (pct) => `${SE.rarity.fmtPct(pct)}%`;
  const stepsOf = (now, max) => `${Math.floor(now).toLocaleString()} / ${Math.floor(max).toLocaleString()}`;
  const newestFirst = (a, b) => b.rtUnlocked - a.rtUnlocked;
  const commonFirst = (a, b) => (pctOf(b) || 0) - (pctOf(a) || 0);

  parts.achievements = (ns) => {
    const { overlay, button, icon, client, kept, draw, textOf } = ns;

    /* ---------- What an achievement looks like ---------- */

    // An achievement's icon with its rarity's effects, as on the game page; `host` takes the rarity
    const artOf = (host, a) => {
      const tier = SE.rarity.tierOf(pctOf(a));
      const art = el('span', 'se-ov-ach-icon');
      const img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      if (a.strImage) img.src = a.strImage;
      art.append(img);
      if (tier) {
        host.dataset.seTier = tier.id;
        if (!a.bAchieved) host.dataset.seTierLocked = '';
        art.append(SE.rarity.fx(tier, !a.bAchieved));
      }
      return art;
    };
    const row = (a) => {
      const node = el('div', 'se-ov-row se-ov-ach');
      const text = textOf(a.strName || '', a.strDescription || '');
      const side = el('span', 'se-ov-ach-side');
      if (pctOf(a) !== null) side.append(el('b', null, pctText(pctOf(a))));
      if (a.bAchieved) {
        if (a.rtUnlocked) side.append(el('span', null, SE.day(a.rtUnlocked, { recent: true })));
      } else if (progressOf(a) > 0) {
        side.append(el('span', null, stepsOf(a.flCurrentProgress, a.flMaxProgress)));
        const meter = el('i', 'se-ov-meter');
        meter.style.setProperty('--se-ov-done', SE.percent(progressOf(a), 1));
        text.append(meter);
      }
      node.append(artOf(node, a), text, side);
      return node;
    };

    // The card's big tile: the latest unlock, or the game mastered
    const leadTile = (art, eyebrow, title, rarity, text, foot) => {
      const node = el('div', 'se-ov-lead');
      const head = el('div', 'se-ov-lead-head');
      const names = el('div', 'se-ov-lead-names');
      names.append(el('span', 'se-ov-lead-eyebrow', eyebrow), el('b', null, title));
      if (rarity) names.append(el('span', null, rarity));
      head.append(art(node), names);
      node.append(head);
      if (text) node.append(el('p', null, text));
      if (foot) node.append(el('span', 'se-ov-lead-foot', foot));
      return node;
    };
    const latestTile = (a) => leadTile(
      (node) => artOf(node, a),
      t('Latest unlock'), a.strName || '',
      [SE.rarity.tierOf(pctOf(a))?.name, pctOf(a) !== null && pctText(pctOf(a))].filter(Boolean).join(' · '),
      a.strDescription,
      a.rtUnlocked ? t('Unlocked {when}', { when: SE.day(a.rtUnlocked, { recent: true }) }) : ''
    );
    // Mastered, as the game page's banner has it
    const CUP = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4';
    const masteredTile = (total, got) => {
      const dated = got.filter((a) => a.rtUnlocked > 0); // newest first
      const last = dated[0]?.rtUnlocked;
      const days = last ? Math.round((last - dated.at(-1).rtUnlocked) / DAY_S) : 0;
      const when = last ? t('Completed {day}', { day: SE.day(last) }) : t('Completed');
      const node = leadTile(
        () => {
          const emblem = el('span', 'se-ov-emblem');
          emblem.setAttribute('aria-hidden', 'true');
          emblem.innerHTML = `<svg viewBox="0 0 24 24"><path d="${CUP}"/></svg>${'<i class="se-ach-spark"></i>'.repeat(4)}`;
          return emblem;
        },
        t('Mastered'), t('All {total} achievements unlocked', { total }), '',
        days > 0 ? `${when} · ${t.n(days, '{n} day after your first unlock', '{n} days after your first unlock')}` : when
      );
      node.dataset.mastered = '';
      return node;
    };
    // A tile a rarity: how many of its achievements are unlocked
    const tiersBox = (list) => {
      const box = el('div', 'se-ov-achs-tiers');
      for (const tier of SE.rarity.TIERS) {
        const all = list.filter((a) => SE.rarity.tierOf(pctOf(a)) === tier);
        if (!all.length) continue;
        const got = all.filter((a) => a.bAchieved).length;
        const node = el('span', 'se-ov-achs-tier');
        node.dataset.seTier = tier.id;
        if (!got) node.dataset.seTierLocked = '';
        node.setAttribute('role', 'img');
        node.title = t('{tier}: {got} of {total}', { tier: tier.name, got, total: all.length });
        node.setAttribute('aria-label', node.title);
        const tile = el('span', 'se-ov-ach-icon');
        tile.append(icon('trophy'), SE.rarity.fx(tier, !got));
        const n = el('span', null, got < all.length ? `/${all.length}` : null);
        n.prepend(el('b', null, got));
        node.append(tile, n);
        box.append(node);
      }
      return box;
    };

    /* ---------- What Steam has ---------- */

    const load = async (appid) => {
      const answer = await client().Apps.GetMyAchievementsForApp(String(appid));
      return answer?.result === 1 ? answer.data?.rgAchievements || [] : [];
    };
    const ofPlayer = (appid, steamid) =>
      SE.steamService('GetUserAchievements', 'CPlayer_GetUserAchievements_Request', (ask) => {
        ask.set_appid(appid);
        ask.set_steamid(steamid);
      });
    // A player's 64-bit Steam ID, from the account number the friend list keeps on every player
    const idOf = (player) => {
      const account = Number(run(() => player.accountid)) || 0;
      return account ? String(BigInt(account) + STEAMID64_BASE) : run(() => player.persona.m_steamid.ConvertTo64BitString()) || '';
    };
    const selfId = () => idOf(ns.self()) || run(() => SE.global('g_FriendsUIApp').CMInterface.steamid.ConvertTo64BitString()) || '';
    /*
     * Each achievement's set (the game's own, a DLC's) and key on Steam's servers, by its name, and
     * whether you can earn it. Null when Steam doesn't answer: then they are one list.
     */
    const setsOf = async (appid) => {
      const [all, mine] = await Promise.all([
        kept(`achievements ${appid}`, DAY_S, () => SE.steamService('GetGameAchievements', 'CPlayer_GetGameAchievements_Request', (ask) => {
          ask.set_appid(appid);
          ask.set_language(window.__seI18n.lang);
        })),
        kept(`achievement sets ${appid}`, 600, () => ofPlayer(appid, selfId())),
      ]);
      if (!all.achievements?.length) return null;
      const sets = new Map([[0, { id: 0, order: -1, name: t('Base game') }]]);
      for (const one of all.groups || []) {
        const id = one.groupid || 0;
        if (id) sets.set(id, { id, order: one.order || 0, name: one.localized_name || '', dlc: !!one.dlcappid, archived: !!one.archived });
      }
      const open = new Set((mine.groups || []).filter((one) => one.is_achievable).map((one) => one.groupid || 0));
      return new Map(all.achievements.map((one) => {
        const set = sets.get(one.groupid || 0) || sets.get(0);
        return [one.internal_name, {
          key: one.internal_key || 0,
          set,
          text: one.localized_desc || '',
          // Steam counts the same: not those of a DLC you don't own, nor retired ones. Not told: all
          earnable: !open.size || (open.has(set.id) && !set.archived && !one.archived),
        }];
      }));
    };

    // Steam's own list of pinned achievements, kept with your account
    const pinsKey = (appid) => `SortedAchievements_${appid}`;
    const pinsOf = async (appid) => {
      // A game nothing was ever pinned in has no key: Steam rejects with "Not found", an empty list
      const saved = await client().Storage.GetString(pinsKey(appid)).catch((err) => {
        if (String(err?.message ?? err) === 'Not found') return '';
        throw err;
      });
      const list = JSON.parse(saved || '[]');
      return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
    };

    const game = { appid: 0, list: null, pins: [], version: 0, sig: '', at: -Infinity, asking: false, again: false, hunters: undefined };
    // sort `first`: what's closest to done, and the newest unlocks
    const ui = { tab: 'todo', sort: 'first', query: '', most: PAGE, shown: new Set(), folded: new Set(), friend: null, side: 'all' };
    const refresh = () => {
      if (game.asking) {
        game.again = true;
        return;
      }
      const { appid, pins: before } = game;
      const without = (what, none) => (err) => {
        SE.debug.note(err, what);
        return none;
      };
      game.asking = true;
      Promise.all([
        load(appid),
        setsOf(appid).catch(without('achievement sets', null)),
        pinsOf(appid).catch(without('pinned achievements', before)),
      ]).then(([all, sets, pins]) => {
        if (game.appid !== appid) return;
        const list = all
          .map((a) => {
            const more = sets?.get(a.strID);
            return { ...a, key: more?.key, set: more?.set || null, strDescription: a.strDescription || more?.text || '', earnable: more?.earnable !== false };
          })
          .filter((a) => a.bAchieved || a.earnable);
        if (game.pins === before) game.pins = pins; // else one was tracked meanwhile
        const sig = JSON.stringify([list, game.pins]);
        if (sig !== game.sig) Object.assign(game, { list, sig, version: game.version + 1 });
      }).catch((err) => {
        SE.debug.note(err, 'achievements');
        game.list ??= [];
      }).finally(() => {
        game.asking = false;
        game.at = performance.now();
        if (game.again) {
          game.again = false;
          refresh();
        }
        ns.sync();
      });
    };
    const tick = (appid) => {
      if (!appid) return;
      if (game.appid !== appid) {
        Object.assign(game, { appid, list: null, pins: [], sig: '', version: game.version + 1, at: -Infinity, again: game.asking, hunters: undefined });
        Object.assign(ui, { tab: 'todo', query: '', most: PAGE, friend: null });
        ui.shown.clear();
        ui.folded.clear();
      }
      if (!game.asking && performance.now() - game.at > RELOAD_MS) refresh();
    };
    const tracked = (a) => game.pins.includes(a.strID);
    // Steam's list read again first: one that can't be read is never written over (it holds Steam's own pins)
    const track = async (a) => {
      const { appid } = game;
      const on = !tracked(a);
      const now = await pinsOf(appid).catch((err) => SE.debug.note(err, 'pinned achievements'));
      if (!now || game.appid !== appid) return;
      const pins = [...now.filter((id) => id !== a.strID), ...(on ? [a.strID] : [])];
      Object.assign(game, { pins, version: game.version + 1 });
      run(() => client().Storage.SetString(pinsKey(appid), JSON.stringify(pins)));
      ns.sync();
    };

    // One you track, you've seen
    const secret = (a) => !a.bAchieved && a.bHidden && !SE.rarity.reveal() && !ui.shown.has(a.strID) && !tracked(a);
    const closestFirst = (a, b) =>
      tracked(b) - tracked(a) || (secret(b) ? 0 : progressOf(b)) - (secret(a) ? 0 : progressOf(a)) || commonFirst(a, b);
    const ORDERS = {
      first: (a, b) => a.bAchieved - b.bAchieved || (a.bAchieved ? newestFirst(a, b) : closestFirst(a, b)),
      common: commonFirst,
      rare: (a, b) => commonFirst(b, a),
      name: (a, b) => secret(a) - secret(b) || (a.strName || '').localeCompare(b.strName || ''),
    };
    const orderName = (sort) => ({
      common: t('Most common first'),
      rare: t('Rarest first'),
      name: t('By name'),
    })[sort] || (ui.tab === 'got' ? t('Newest first') : t('Closest first'));

    const note = (text) => el('p', 'se-ov-achs-note', text);
    // Kept on screen: the tracked ones, else those closest to done
    const panelRows = (all) => {
      const todo = all.filter((a) => !a.bAchieved);
      const pins = todo.filter(tracked).sort(closestFirst);
      const shown = pins.length ? pins.slice(0, ON_SCREEN) : todo.filter((a) => !secret(a)).sort(closestFirst).slice(0, CLOSEST);
      if (shown.length) return shown.map(row);
      return [note(all.length && !todo.length ? t('All {total} achievements unlocked', { total: all.length }) : t('Nothing here yet'))];
    };

    /* ---------- The card, in the overlay's page ---------- */

    let letGo = () => {}; // what the card holds: its search's key window, its menus
    const keep = parts.keepControls(ns, NAME, (on) => {
      pinnedOwn = on;
      run(() => (on ? localStorage.setItem(KEPT_KEY, '1') : localStorage.removeItem(KEPT_KEY)));
      ns.sync(); // the panel opens beside the card, which stays open
    }, () => pinnedOwn);

    // Built into the card's box the first time it's drawn
    const make = (box) => {
      const root = el('div', 'se-ov-achs');
      const changed = (change) => {
        Object.assign(ui, { most: PAGE }, change);
        list.scrollTop = 0;
        update();
      };

      /* The head: search, the friend compared with */

      const head = el('header', 'se-ov-window-head');
      const count = el('span', 'se-ov-card-count');
      const { node: search, input, clear } = parts.searchField(ns, t('Search'), (query) => changed({ query }));
      input.value = ui.query;
      const keys = parts.catchKeys(input); // this page never gets the keys (overlay-keys.js)

      const menuItem = (press, ...nodes) => {
        const item = button('se-ov-menu-item', '', press);
        item.setAttribute('role', 'menuitem');
        item.append(...nodes);
        return item;
      };
      const nameOf = (player) => run(() => player.display_name) || run(() => player.persona.m_strPlayerName) || '';
      const faceOf = (player) => {
        const face = el('img', 'se-ov-avatar');
        face.alt = '';
        const url = run(() => player.persona.avatar_url_medium);
        if (url) face.src = url;
        return face;
      };
      const friendBox = el('div', 'se-ov-achs-drop');
      const friendMenu = el('div', 'se-ov-menu');
      const friendName = el('span');
      const friendButton = button('se-ov-pick', '', () => {
        friends.show(friendMenu.hidden);
        if (!friendMenu.hidden) listFriends();
      });
      friendButton.append(icon('friends'), friendName);
      friendBox.append(friendButton, friendMenu);
      const friends = parts.menu(document, friendButton, friendMenu, () => friendButton.focus());
      const listFriends = async () => {
        const stop = ui.friend && menuItem(() => {
          friends.show(false);
          friendButton.focus();
          changed({ friend: null });
        }, icon('close-sm'), el('span', null, t('Stop comparing')));
        const fill = (...nodes) => {
          friendMenu.replaceChildren(...(stop ? [stop] : []), ...nodes);
          if (!friendMenu.hidden) friendMenu.querySelector('button')?.focus();
        };
        fill(note(t('Loading…')));
        try {
          const plays = await SE.friendPlays(game.appid);
          const players = [...new Set([...plays.owns, ...plays.in_game, ...plays.played_recently])].filter((player) => !player.is_blocked);
          players.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
          fill(...(players.length
            ? players.map((player) => menuItem(() => compare(player), faceOf(player), el('span', null, nameOf(player))))
            : [note(t('No friends have this game'))]));
        } catch (err) {
          SE.debug.note(err, 'friends with the game');
          fill(note(t('Steam didn’t answer')));
        }
      };
      const compare = async (player) => {
        const friend = { player, name: nameOf(player), state: 'loading', has: new Map() };
        friends.show(false);
        friendButton.focus();
        input.value = '';
        changed({ friend, side: 'all', query: '' });
        try {
          const theirs = await ofPlayer(game.appid, idOf(player));
          for (const one of theirs.achievements || []) friend.has.set(one.internal_key || 0, one);
          // Steam lists only what they've unlocked, with each set's summary: none unlocked is an empty
          // list with summaries, a private profile's has no summaries
          const seen = friend.has.size || theirs.groups?.length;
          friend.state = seen && game.list.some((a) => a.key !== undefined) ? 'ready' : 'none';
        } catch (err) {
          // A private profile's: Steam refuses (its own compare treats that as nothing to show)
          SE.debug.note(err, 'a friend\'s achievements');
          friend.state = 'none';
        }
        if (ui.friend === friend && root.isConnected) changed();
      };
      head.append(ns.headingOf(card), count, search, friendBox, ...keep.nodes);

      /* Beside the list, and over it */

      const body = el('div', 'se-ov-achs-body');
      const beside = el('div', 'se-ov-achs-beside');
      const main = el('div', 'se-ov-achs-main');
      const pair = el('div', 'se-ov-achs-pair');
      const bar = el('div', 'se-ov-achs-bar');
      const list = el('div', 'se-ov-achs-list');
      const segments = (label, ids, pick) => {
        const box = el('div', 'se-seg');
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', label);
        const choices = ids.map((id) => {
          const node = button('', '', () => pick(id));
          const name = el('span');
          const n = el('b');
          node.append(name, n);
          box.append(node);
          return { id, node, name, n };
        });
        return {
          box,
          set(on, words) {
            for (const { id, node, name, n } of choices) {
              SE.setText(name, words[id][0]);
              SE.setText(n, words[id][1].toLocaleString());
              node.setAttribute('aria-pressed', String(id === on));
            }
          },
        };
      };
      const tabs = segments(t('Achievements'), ['todo', 'got', 'all'], (tab) => changed({ tab }));
      const sides = segments(t('Compare'), ['all', 'theirs', 'mine'], (side) => changed({ side }));

      const sortBox = el('div', 'se-ov-achs-drop');
      const sortMenu = el('div', 'se-ov-menu');
      const sortName = el('span');
      const sortButton = button('se-ov-pick se-ov-sort', '', () => sorts.show(sortMenu.hidden));
      sortButton.append(sortName, icon('chevron'));
      const sortItems = Object.keys(ORDERS).map((sort) => {
        const item = menuItem(() => {
          sorts.show(false);
          sortButton.focus();
          changed({ sort });
        }, el('span'));
        item.setAttribute('role', 'menuitemradio');
        return { sort, item };
      });
      sortMenu.append(...sortItems.map(({ item }) => item));
      sortBox.append(sortButton, sortMenu);
      const sorts = parts.menu(document, sortButton, sortMenu, () => sortButton.focus());
      bar.append(tabs.box, sides.box, sortBox);
      main.append(pair, bar, list);
      body.append(beside, main);

      /* Rows */

      const secretRow = (a) => {
        const node = button('se-ov-row se-ov-ach se-ov-achs-secret', '', () => {
          ui.shown.add(a.strID);
          update();
        });
        const art = el('span', 'se-ov-ach-icon');
        art.append(icon('lock'));
        const side = el('span', 'se-ov-ach-side');
        if (pctOf(a) !== null) side.append(el('b', null, pctText(pctOf(a))));
        const tier = SE.rarity.tierOf(pctOf(a));
        if (tier) Object.assign(node.dataset, { seTier: tier.id, seTierLocked: '' });
        node.append(art, textOf(t('Hidden achievement'), t('Press to show what it’s for')), side);
        return node;
      };
      const listRow = (a) => {
        const node = secret(a) ? secretRow(a) : row(a);
        node.dataset.id = a.strID;
        if (ui.friend) return node;
        if (!a.bAchieved && !secret(a)) {
          const on = tracked(a);
          const pin = button('se-ov-tool', on ? t('Stop tracking') : t('Track [achievement]'), () => track(a));
          pin.setAttribute('aria-pressed', String(on));
          pin.append(icon('pin'));
          node.append(pin);
        } else if (ui.tab !== 'got' && game.list.some((one) => !one.bAchieved)) node.append(el('span', 'se-ov-achs-gap')); // under the others' pins
        return node;
      };
      // Who has it, and since when
      // Its player's picture first: whose column it is
      const cell = (player, has, at, now, max) => {
        const node = el('span', 'se-ov-achs-cell');
        node.append(faceOf(player));
        if (has) node.append(icon('check'), at ? SE.day(at) : t('Unlocked'));
        else if (now > 0 && max > 1) node.append(stepsOf(now, max));
        else {
          node.dataset.none = '';
          node.append(t('Not yet'));
        }
        return node;
      };
      const compareRow = (a) => {
        const node = listRow(a);
        const theirs = ui.friend.has.get(a.key) || {};
        node.querySelector('.se-ov-meter')?.remove();
        node.querySelector('.se-ov-ach-side > span')?.remove();
        node.append(
          cell(ns.self(), a.bAchieved, a.rtUnlocked, secret(a) ? 0 : a.flCurrentProgress, a.flMaxProgress),
          cell(ui.friend.player, theirs.unlocked, theirs.unlock_time, secret(a) ? 0 : theirs.progress_int ?? theirs.progress_float, a.flMaxProgress)
        );
        return node;
      };
      /*
       * Group achievements (the setting, as the Library's Achievements page): Off keeps Steam's own
       * sets, in All only; Game and DLC, Steam Hunters' (through the companion plugin; Steam's
       * while it answers or without it); Rarity, the tiers, rarest first
       */
      const BASE = { id: 'base', order: -1, name: t('Base game') };
      const NO_TIER = { id: 'none', order: Infinity, name: t('No rarity yet') };
      const tierSets = new Map(SE.rarity.TIERS.map((tier, i) => [tier.id, { id: tier.id, order: -i, name: tier.name, tier: tier.id }]));
      const groupOf = (mode) => {
        if (mode === 'tier') return (a) => (secret(a) ? NO_TIER : tierSets.get(SE.rarity.tierOf(pctOf(a))?.id) || NO_TIER);
        if (mode !== 'dlc') return (a) => a.set;
        const { appid } = game;
        if (game.hunters === undefined) {
          game.hunters = null;
          SE.rarity.hunters(appid).then((map) => {
            if (game.appid !== appid || !map) return;
            game.hunters = map;
            game.version++;
            ns.sync();
          });
        }
        return game.hunters ? (a) => game.hunters.get(a.strID) || BASE : (a) => a.set;
      };
      const setHead = (set, found, all) => {
        const fold = button('se-ov-achs-set', '', () => {
          if (!ui.folded.delete(set.id)) ui.folded.add(set.id);
          update();
        });
        fold.dataset.id = `set ${set.id}`;
        fold.setAttribute('aria-expanded', String(!ui.folded.has(set.id)));
        if (set.tier) fold.dataset.seTier = set.tier;
        fold.append(icon('chevron'), el('b', null, set.name), el('span', null, ui.query.trim()
          ? t('{n} found', { n: found.length })
          : `${all.filter((a) => a.bAchieved).length} / ${all.length}`));
        if (set.dlc || set.archived) fold.append(el('span', 'se-ov-achs-kind', set.archived ? t('Archived') : t('DLC')));
        return fold;
      };

      const listRows = (all, mastered, theirsHas) => {
        const query = ui.query.trim().toLocaleLowerCase();
        const { friend, side } = ui;
        const tab = mastered ? 'all' : ui.tab;
        let picked = [...all];
        if (friend && side !== 'all') picked = all.filter((a) => (side === 'theirs' ? theirsHas(a) && !a.bAchieved : a.bAchieved && !theirsHas(a)));
        if (!friend && tab !== 'all') picked = all.filter((a) => a.bAchieved === (tab === 'got'));
        // One found by its words would be given away
        const unsearched = query ? picked.filter(secret).length : 0;
        if (query) picked = picked.filter((a) => !secret(a) && `${a.strName}\n${a.strDescription}`.toLocaleLowerCase().includes(query));
        const when = (a) => (side === 'theirs' ? friend.has.get(a.key)?.unlock_time : a.rtUnlocked) || 0;
        picked.sort(!friend ? ORDERS[mastered ? 'first' : ui.sort] : side === 'all' ? commonFirst : (a, b) => when(b) - when(a));

        const nodes = [];
        let room = ui.most;
        const add = (items) => {
          nodes.push(...items.slice(0, Math.max(0, room)).map(friend ? compareRow : listRow));
          room -= items.length;
        };
        const mode = groupMode();
        const setOf = groupOf(mode);
        const sets = [...new Set(all.map(setOf))];
        if (!friend && (tab === 'all' || mode !== 'off') && sets.length > (mode === 'tier' ? 0 : 1) && !sets.includes(null)) {
          for (const set of sets.sort((a, b) => a.order - b.order)) {
            const found = picked.filter((a) => setOf(a) === set);
            if (!found.length || room <= 0) continue;
            nodes.push(setHead(set, found, all.filter((a) => setOf(a) === set)));
            if (!ui.folded.has(set.id)) add(found);
          }
        } else add(picked);
        SE.attr(list, 'data-more', room <= 0 ? '' : null);
        const none = query ? t('Nothing found')
          : friend && side === 'theirs' ? t('{name} has nothing you don’t', { name: friend.name })
          : friend && side === 'mine' ? t('You have nothing {name} doesn’t', { name: friend.name })
          : t('Nothing here yet');
        if (!picked.length) nodes.push(note(none));
        if (unsearched) nodes.push(note(t.n(unsearched, '{n} hidden achievement isn’t searched, so nothing is given away', '{n} hidden achievements aren’t searched, so nothing is given away')));
        return nodes;
      };
      const person = (player, name, has, total) => {
        const box = el('div', 'se-ov-achs-person');
        const words = el('span');
        words.append(el('b', null, name), el('span', 'se-ov-card-count', `${has} / ${total}`));
        const meter = el('i', 'se-ov-meter');
        meter.style.setProperty('--se-ov-done', SE.percent(has, total));
        box.append(faceOf(player), words, meter);
        return box;
      };

      /* Keeping them true */

      const update = () => {
        keep.update();
        const { friend } = ui;
        const all = game.list || [];
        const unlocked = all.filter((a) => a.bAchieved).sort(newestFirst);
        const got = unlocked.length;
        const mastered = got > 0 && got === all.length;
        const tiers = !!SE.rarity.tierOf(1); // the Rarity tiers setting
        const comparing = friend?.state === 'ready';
        const theirsHas = (a) => !!friend?.has.get(a.key)?.unlocked;

        SE.setText(count, all.length ? `${got} / ${all.length}` : '');
        SE.attr(count, 'data-mastered', mastered ? '' : null);
        SE.setText(friendName, friend ? t('With {name}', { name: friend.name }) : t('Compare'));
        friendButton.title = friendName.textContent; // its words go where there's little room
        friendButton.setAttribute('aria-label', friendName.textContent);
        friendButton.setAttribute('aria-pressed', String(!!friend));
        search.hidden = friendBox.hidden = !all.length;
        clear.hidden = !ui.query;
        beside.hidden = !!friend || (!got && !tiers) || !all.length;
        pair.hidden = !comparing;
        bar.hidden = friend ? !comparing : mastered || !all.length;
        tabs.box.hidden = sortBox.hidden = !!friend;
        sides.box.hidden = !friend;
        tabs.set(ui.tab, { todo: [t('To do'), all.length - got], got: [t('Unlocked'), got], all: [t('All'), all.length] });
        SE.setText(sortName, orderName(ui.sort));
        for (const { sort, item } of sortItems) {
          SE.setText(item.firstChild, orderName(sort));
          item.setAttribute('aria-checked', String(sort === ui.sort));
        }

        const key = [game.version, tiers, Math.floor(Date.now() / 60000)]; // the minute: "5 min ago"
        if (!game.list) {
          draw(list, ['loading'], () => [note(t('Loading…'))]);
          return;
        }
        draw(beside, key, () => [
          ...(got ? [mastered ? masteredTile(got, unlocked) : latestTile(unlocked[0])] : []),
          ...(tiers ? [tiersBox(all)] : []),
        ]);
        SE.attr(list, 'data-compare', comparing ? '' : null);
        if (friend && !comparing) {
          draw(list, [friend.name, friend.state], () => [note(friend.state === 'loading' ? t('Loading…') : t('{name}’s achievements can’t be seen', { name: friend.name }))]);
          return;
        }
        if (comparing) {
          const theirs = all.filter(theirsHas);
          sides.set(ui.side, {
            all: [t('All'), all.length],
            theirs: [t('Only {name} has', { name: friend.name }), theirs.filter((a) => !a.bAchieved).length],
            mine: [t('Only you have'), unlocked.filter((a) => !theirsHas(a)).length],
          });
          draw(pair, [...key, friend.name], () => [
            person(ns.self(), t('You'), got, all.length),
            person(friend.player, friend.name, theirs.length, all.length),
          ]);
        }
        // The rows drawn anew: the one with the keys keeps them
        const at = document.activeElement;
        const held = list.contains(at) && at.closest('[data-id]')?.dataset.id;
        draw(list, [...key, ui.tab, ui.sort, ui.query, ui.most, ui.side, friend?.name, [...ui.shown], [...ui.folded]], () => listRows(all, mastered, theirsHas));
        if (held && !at.isConnected) {
          const again = [...list.children].find((node) => node.dataset.id === held);
          (again?.matches('button') ? again : again?.querySelector('button'))?.focus({ preventScroll: true });
        }
      };

      root.append(head, body);
      box.replaceChildren(root);
      const more = () => {
        if (!list.hasAttribute('data-more') || list.scrollTop + list.clientHeight * 2 < list.scrollHeight) return;
        ui.most += PAGE;
        update();
      };
      let frameWait = 0;
      const onScroll = () => {
        if (!frameWait) frameWait = requestAnimationFrame(() => {
          frameWait = 0;
          run(more);
        });
      };
      list.addEventListener('scroll', onScroll, { passive: true });
      letGo = () => {
        keys();
        cancelAnimationFrame(frameWait);
        friends.drop();
        sorts.drop();
      };
      return update;
    };

    /* ---------- Kept on screen: a window of our own ---------- */

    let pinnedOwn = run(() => localStorage.getItem(KEPT_KEY)) === '1';
    const own = parts.ownPanel(ns, {
      name: OWN,
      window: NAME,
      own: 'se-ov-achs-own',
      box: 'se-ov-achs-panel',
      sheets: SHEETS,
      placeKey: PLACE_KEY,
      width: PANEL_W,
      height: PANEL_MIN_H,
      start: (scale) => [(screenX + PANEL_EDGE) * scale, (screenY + PANEL_EDGE * 5) * scale],
      fit: true,
      // Its own window's timer: the overlay's page, hidden while you play, has its timers slowed
      made: (win) => {
        const loop = win.setInterval(refresh, RELOAD_MS);
        return () => win.clearInterval(loop);
      },
    });
    const keepPanel = (on) => {
      const ov = overlay();
      // Steam's own, left open from before: the card is what Achievements opens now
      if (!ns.leftToSteam(NAME) && run(() => ov.BWindowVisible(NAME))) {
        run(() => ov.SetWindowPinned(NAME, false));
        run(() => ov.SetWindowVisibility(NAME, CLOSED));
      }
      const node = own.follow(on && pinnedOwn);
      if (!node) return;
      tick(Number(ov.appid) || 0);
      const tiers = !!SE.rarity.tierOf(1);
      draw(node, [game.version, tiers, Math.floor(Date.now() / 60000)], () => panelRows(game.list || []));
    };

    /*
     * Steam's own Achievements window (its card turned off; styled by overlay-browser.js): each row
     * marked with its rarity as the card's, matched by name to Steam's list (the row has no id or
     * locked state), and so is the hover card over one. Steam's AchievementRow ZjLfk-Y…,
     * AchievementIconWrapper _1DmdUWk…, AchievementTooltipBody qKGAkzR….
     */
    const steamWindow = (doc) => {
      const ROW = '.ZjLfk-YYYg2BeAX0wJt3k';
      const ICON = `.${SE.C.HiddenLabel_AchievementIconWrapper}`;
      const TIP = '.qKGAkzRGZQ9oo5pqwWwPX';
      let byName = new Map();
      let frame = 0;
      const unmark = (row) => {
        delete row.dataset.seTier;
        delete row.dataset.seTierLocked;
        row.querySelector(`${ICON} > .se-ach-fx`)?.remove();
      };
      const mark = () => {
        frame = 0;
        for (const row of doc.querySelectorAll(ROW)) {
          const a = byName.get(row.querySelector('h1')?.textContent || '');
          const tier = a && SE.rarity.tierOf(pctOf(a));
          if (!tier) {
            if (row.dataset.seTier) unmark(row);
            continue;
          }
          const locked = !a.bAchieved;
          if (row.dataset.seTier === tier.id && ('seTierLocked' in row.dataset) === locked) continue;
          unmark(row);
          row.dataset.seTier = tier.id;
          if (locked) row.dataset.seTierLocked = '';
          row.querySelector(ICON)?.append(SE.rarity.fx(tier, locked));
        }
        // The hover card names it in a leaf of its own: marked as the game page's tip (SE.rarity.tip)
        for (const tip of doc.querySelectorAll(TIP)) {
          const leaf = [...tip.querySelectorAll('*')].find((node) => !node.childElementCount && byName.has(node.textContent));
          SE.rarity.tip(tip, (leaf && byName.get(leaf.textContent)) || null);
        }
      };
      const soon = () => {
        frame ||= doc.defaultView.requestAnimationFrame(mark);
      };
      const appid = Number(run(() => overlay().appid)) || 0;
      Promise.resolve(game.appid === appid && game.list ? game.list : load(appid)).then((list) => {
        byName = new Map(list.map((a) => [a.strName, a]));
        soon();
      }, (err) => SE.debug.note(err, 'achievements'));
      // Its own window, which runs no theme script (no SE.watch): its list draws rows as it scrolls
      const seen = new doc.defaultView.MutationObserver(soon);
      seen.observe(doc.body, { childList: true, subtree: true });
      return () => {
        seen.disconnect();
        if (frame) doc.defaultView.cancelAnimationFrame(frame);
        doc.querySelectorAll(ROW).forEach(unmark);
        for (const tip of doc.querySelectorAll(TIP)) SE.rarity.tip(tip, null);
      };
    };

    // Reveal hidden achievements or Group achievements switched: drawn again
    const shownAs = () => `${SE.rarity.reveal()} ${groupMode()}`;
    let shown = shownAs();
    const offSettings = SE.settings?.on(() => {
      if (shown === shownAs()) return;
      shown = shownAs();
      game.version++;
      ns.sync();
    });

    // When Steam tells of an unlock or progress, the card open or not
    const unlocks = run(() => client().Apps.RegisterForAchievementChanges(refresh));

    const card = {
      window: NAME,
      title: t('Achievements'),
      whole: true, // nothing of Steam's window is left to open
      tools: () => [],
      draw(c, appid) {
        tick(appid);
        c.update ??= make(c.node);
        run(c.update);
      },
      closed() {
        letGo();
        letGo = () => {};
      },
      keep: keepPanel,
      steamWindow,
      destroy() {
        card.closed();
        own.close();
        offSettings?.();
        run(() => unlocks.unregister());
      },
      // For Game Overview's own section
      load, row, newestFirst,
      closest: (list) => list.filter((a) => !a.bAchieved && (!a.bHidden || SE.rarity.reveal())).sort((a, b) => progressOf(b) - progressOf(a) || commonFirst(a, b))[0],
      stale: () => { game.at = -Infinity; },
    };
    return card;
  };
})(window.__se);
