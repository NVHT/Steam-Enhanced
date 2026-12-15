/*
 * Part of the overlay's cards (overlay-cards.js): the Friends card, in place of Steam's friends window
 * (styles overlay-friends.css), as big as Achievements. Beside the list, as Achievements' lead: you, your
 * status, and your friends in this game with Invite. The list, two to a line: in other games, online
 * (who owns it first), your group chats, offline folded away; a search over them. A friend or group
 * picked opens its chat in Steam's own chat window, as Steam's friends list does.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const TYPED_MS = 250;
  // Steam's EPersonaState, as its status menu offers them
  const STATES = [
    { id: 1, name: () => t('Online') },
    { id: 3, name: () => t('Away') },
    { id: 7, name: () => t('Invisible') },
    { id: 0, name: () => t('Offline') },
  ];

  parts.friends = (ns) => {
    const { button, icon, draw, friendStore, friendOf, withFace } = ns;
    const app = () => run(() => SE.global('g_FriendsUIApp', (a) => a.FriendStore));
    const browser = () => run(() => window.__seOverlayBar.instance()?.params.browserInfo);
    const openPage = (url) => run(() => ns.overlay().AddWebPageRequest(url)); // in the overlay's browser
    const view = { offline: false, groups: true };
    const search = { text: '', shown: '', wait: 0 };
    let owners = new Set(); // accountids of friends who own the game

    /* ---------- Group chats ---------- */

    const groupList = () => run(() => Array.from(app().ChatStore.currentChatRoomGroups)) || [];
    // What a group's row shows, read once a draw
    const groupInfo = (group) => {
      const id = String(run(() => group.GetGroupID()) || '');
      const rooms = run(() => group.textRoomList) || [];
      const online = Number(run(() => group.memberCountOnline)) || 0;
      const total = Number(run(() => group.memberCountTotal)) || 0;
      return {
        key: `g${id}`, id, group, rooms,
        name: run(() => group.name) || t('Group chat'),
        avatar: (run(() => group.hasIcon) && run(() => group.avatar_url_medium)) || '',
        line: total ? t('{online} of {total} online', { online: online.toLocaleString(), total: total.toLocaleString() }) : '',
        unread: rooms.reduce((sum, room) => sum + (Number(run(() => room.unread_message_count)) || 0), 0),
        at: Number(run(() => group.time_last_activity)) || 0,
      };
    };
    // A group's picture, else its initials on the theme's tile
    const tileOf = (info, className) => {
      const node = el('span', `se-ov-fr-tile ${className || ''}`.trim());
      if (info.avatar) {
        const art = el('img');
        art.alt = '';
        art.src = info.avatar;
        node.append(art);
      } else node.append(el('span', null, SE.initials(info.name)));
      return node;
    };

    // Its chat in Steam's own chat window, as Steam's friends list opens it
    const openFriend = (friend) => run(() => friend.player.OpenChatDialog(browser()));
    const openGroup = (info) => run(() => app().UIStore.ShowAndOrActivateChatRoomGroup(browser() || app().GetDefaultBrowserContext(), info.group, true));

    const typed = (text) => {
      search.text = text.trim().toLocaleLowerCase();
      clearTimeout(search.wait);
      search.wait = setTimeout(() => {
        search.shown = search.text;
        ns.sync();
      }, TYPED_MS);
    };

    /* ---------- The list ---------- */

    const lineOf = (friend, game) =>
      friend.online && !friend.here && friend.state !== 'ingame' && owners.has(friend.id) && game
        ? t('{status} · owns {game}', { status: friend.line, game })
        : friend.line;
    const unreadOf = (id) => Number(run(() => app().ChatStore.GetFriendChat(id, false)?.unread_message_count)) || 0;

    const row = (friend, game) => {
      const node = withFace(button('se-ov-row se-ov-friend se-ov-fr-row', '', () => openFriend(friend)), friend);
      node.append(ns.textOf(friend.name, lineOf(friend, game)));
      const unread = unreadOf(friend.id);
      if (unread) node.append(el('span', 'se-ov-fr-unread', unread.toLocaleString()));
      return node;
    };
    const groupRow = (info) => {
      const node = button('se-ov-row se-ov-fr-row se-ov-fr-group-row', '', () => openGroup(info));
      node.append(tileOf(info), ns.textOf(info.name, info.line));
      if (info.unread) node.append(el('span', 'se-ov-fr-unread', info.unread.toLocaleString()));
      return node;
    };
    // A section's name and count; `fold`: it opens and closes, `open` says which
    const group = (name, count, fold, open) => {
      const head = fold ? button('se-ov-fr-group', '', fold) : el('div', 'se-ov-fr-group');
      head.append(el('b', null, name), el('span', null, count.toLocaleString()));
      if (fold) {
        head.setAttribute('aria-expanded', String(!!open));
        head.append(icon('chevron'));
      }
      return head;
    };

    // A section: its name over its rows, two to a line
    const section = (head, rows) => {
      const grid = el('div', 'se-ov-fr-grid');
      grid.append(...rows);
      return [head, grid];
    };

    let letGo = null; // the search field's key window
    let status = null;
    let count = null;
    const card = {
      window: 'FriendsList',
      title: t('Friends'),
      whole: true,
      tall: true,
      async load(appid) {
        await ns.askConnect(appid); // Invite, in the lead
        const plays = await SE.friendPlays(appid).catch(() => null);
        owners = new Set((plays?.owns || []).map((player) => player.accountid));
        return [];
      },
      tools() {
        count = el('span', 'se-ov-card-count');
        // Every status at once, a radio row each (Steam's status menu)
        status = el('div', 'se-ov-fr-states');
        status.setAttribute('role', 'radiogroup');
        status.setAttribute('aria-label', t('Status'));
        status.append(...STATES.map(({ id, name }) => {
          const one = button('se-ov-fr-state', '', () => run(() => friendStore().SetUserPersonaState(id)));
          one.setAttribute('role', 'radio');
          one.dataset.id = id;
          one.append(el('i'), name());
          return one;
        }));
        const find = parts.searchField(ns, t('Search friends'), typed, { bare: true });
        letGo = parts.catchKeys(find.input); // this page never gets the keys (overlay-keys.js)
        const add = button('se-ov-tool', t('Add a friend'), () => openPage('https://steamcommunity.com/friends/add'));
        add.append(icon('plus'));
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [count, find.node, add, close];
      },
      closed() {
        letGo?.();
        letGo = null;
        status = count = null;
        clearTimeout(search.wait);
        search.shown = search.text = '';
      },
      destroy() {
        card.closed();
      },
      draw(c, appid) {
        const game = SE.gameName(appid) || '';
        if (!c.list) {
          // Built once: the lead's boxes and the list's
          c.you = el('div', 'se-ov-friend se-ov-fr-you');
          c.here = el('div', 'se-ov-fr-here');
          c.lead = el('aside', 'se-ov-fr-lead');
          c.lead.append(c.you, status, c.here);
          c.list = el('div', 'se-ov-fr-list');
          c.body.replaceChildren(c.lead, c.list);
        }

        const self = ns.self();
        const mine = self?.persona && friendOf(self, appid);
        draw(c.you, mine ? [mine.name, mine.avatar, mine.line] : [], () => (mine ? [withFace(el('span'), mine).firstChild, ns.textOf(mine.name, mine.line)] : []));
        // Its status on the box, as a row's: the ring and the game line take its colour
        c.you.dataset.state = mine?.state || 'offline';
        SE.attr(c.you, 'data-away', mine?.away ? '' : null);
        const state = Number(run(() => self.persona.m_ePersonaState));
        const picked = String(state === 4 ? 3 : state); // Snooze shows as Away
        for (const one of status.children) one.setAttribute('aria-checked', String(one.dataset.id === picked));

        const all = (run(() => friendStore().all_friends) || [])
          .filter((player) => player?.persona && !player.is_blocked)
          .map((player) => friendOf(player, appid))
          .sort((a, b) => a.name.localeCompare(b.name));
        const onlineCount = all.filter((friend) => friend.online).length;
        SE.setText(count, t.n(onlineCount, '{n} online', '{n} online', { n: onlineCount.toLocaleString() }));
        const found = search.shown ? all.filter((friend) => friend.name.toLocaleLowerCase().includes(search.shown)) : all;
        const here = found.filter((friend) => friend.here);
        const elsewhere = found.filter((friend) => !friend.here && friend.state === 'ingame');
        const online = found.filter((friend) => friend.state === 'online')
          .sort((a, b) => Number(owners.has(b.id)) - Number(owners.has(a.id)) || Number(a.away) - Number(b.away));
        const offline = found.filter((friend) => !friend.online);
        const groups = groupList().map(groupInfo).sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
        const groupsFound = search.shown ? groups.filter((info) => info.name.toLocaleLowerCase().includes(search.shown)) : groups;
        const groupsOpen = view.groups || !!search.shown;
        const shown = (list) => list.map(({ id, name, avatar, state, away, line }) => [id, name, avatar, state, away, line, owners.has(id), unreadOf(id)]);

        // The lead: friends in this game, each with Invite; who else owns it
        const invite = ns.canInvite();
        const owning = all.filter((friend) => !friend.here && owners.has(friend.id)).length;
        draw(c.here, [game, shown(here), invite, here.map((friend) => ns.wasInvited(friend)), owning, search.shown], () => {
          const nodes = [el('p', 'se-ov-fr-eyebrow', t('In this game'))];
          if (!here.length) nodes.push(el('p', 'se-ov-fr-note', search.shown ? t('Nothing found') : t('None of your friends are playing it')));
          nodes.push(...here.map((friend) => {
            const line = el('div', 'se-ov-fr-here-row');
            line.append(row(friend, game));
            if (invite) line.append(ns.inviteButton(friend, appid));
            return line;
          }));
          if (owning && game) nodes.push(el('p', 'se-ov-fr-note', t.n(owning, '{n} other friend owns {game}', '{n} other friends own {game}', { n: owning.toLocaleString(), game })));
          return nodes;
        });

        const shownGroups = groupsOpen ? groupsFound.map(({ key, name, avatar, line, unread }) => [key, name, avatar, line, unread]) : groupsFound.reduce((sum, info) => sum + info.unread, groupsFound.length);
        draw(c.list, [view.offline, view.groups, search.shown, game, shown(elsewhere), shown(online), shownGroups, view.offline || search.shown ? shown(offline) : offline.length], () => {
          if (!elsewhere.length && !online.length && !offline.length && !groupsFound.length) {
            return [el('p', 'se-ov-empty', search.shown ? t('Nothing found') : t('No other friends online'))];
          }
          const nodes = [];
          if (elsewhere.length) nodes.push(...section(group(t('In other games'), elsewhere.length), elsewhere.map((friend) => row(friend, game))));
          if (online.length) nodes.push(...section(group(t('Online'), online.length), online.map((friend) => row(friend, game))));
          if (groupsFound.length) {
            nodes.push(...section(group(t('Group chats'), groupsFound.length, search.shown ? null : () => {
              view.groups = !view.groups;
              ns.sync();
            }, groupsOpen), groupsOpen ? groupsFound.map(groupRow) : []));
          }
          if (offline.length) {
            const open = view.offline || !!search.shown;
            nodes.push(...section(group(t('Offline'), offline.length, search.shown ? null : () => {
              view.offline = !view.offline;
              ns.sync();
            }, open), open ? offline.map((friend) => row(friend, game)) : []));
          }
          return nodes;
        });
      },
    };
    return card;
  };
})(window.__se);
