/*
 * Part of the overlay's cards (overlay-cards.js): the Game Overview card, drawn in the overlay's own
 * page (styles overlay-overview.css). As wide as the bar: the game's art with your play time and the friends who play it (not on a low
 * screen), over four tabs, Latest (achievements, news, screenshots), Friends, Guides and Players.
 * A tab or a column with nothing to show isn't there.
 *
 * Kept on this computer by game (localStorage `se-ov-games`): the tab you left, the last guide
 * opened and your place in it (the Guides card's, overlay-guides.js, which every guide here opens in,
 * with these guide parts), and when the overlay was last open in the session before, which is what
 * "new" counts from. Only your own press writes to Steam: a message, an invite, a friend request.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const MEMORY = 'se-ov-games';
  const GAMES = 50; // the latest ones are remembered
  const EOK = 1; // Steam's EResult
  const DAY_S = 86400;
  const POSTS = 4;
  const PEOPLE = 6;
  const FACES = 10;
  const GUIDES = 6;
  const RESULTS = 12;
  const VOTES_MIN = 25; // fewer votes: no stars yet
  const NEW_GUIDE_S = 30 * DAY_S;
  const TYPED_MS = 400; // a search waits for the words to rest
  const TYPED_MIN = 2;
  const GUIDE_FILES = 11; // EPublishedFileInfoMatchingFileType: web guides
  const VISIBLE_FILES = 30; // ERemoteStoragePublishedFileVisibility, as a mask: every one you can see
  const BY_TREND = 3; // EPublishedFileQueryType: ranked by trend
  const BY_TEXT = 12; // the same: ranked by text search
  // EFriendRelationship: a friend (one you ignore too), someone you've asked, someone blocked
  const FRIEND = new Set([3, 6]);
  const ASKED = 4;
  const BLOCKED = new Set([1, 5]);

  const nowS = () => Date.now() / 1000;

  /* ---------- Kept by game ---------- */

  const readAll = () => {
    const all = run(() => JSON.parse(localStorage.getItem(MEMORY)));
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  };
  let mine = { appid: 0 }; // this game's
  const recall = (appid) => {
    if (mine.appid !== appid) mine = { ...readAll()[appid], appid };
    return mine;
  };
  // Read again first: another game's overlay writes there too
  const remember = (appid, change) => {
    mine = { ...recall(appid), ...change };
    const all = Object.entries({ ...readAll(), [appid]: mine });
    all.sort(([, a], [, b]) => (b.at || 0) - (a.at || 0));
    run(() => localStorage.setItem(MEMORY, JSON.stringify(Object.fromEntries(all.slice(0, GAMES)))));
  };

  parts.overview = (ns) => {
    const { overlay, client, button, icon, kept, draw, timeOf } = ns;

    const openPage = (url) => run(() => overlay().AddWebPageRequest(url)); // in the overlay's browser
    const openProfile = (player) => openPage(`https://steamcommunity.com/profiles/${player.persona.m_steamid.ConvertTo64BitString()}`);
    // In Steam's words: its number for the language
    const steamLanguage = () => run(() => [...SE.owners()].find((win) => win.LocalizationManager).LocalizationManager.GetELanguageFallbackOrder()[0]) || 0;
    const startOf = () => Number(run(() => overlay().time_session_start)) || 0;

    /* ---------- What Steam has ---------- */

    // The kinds of mature content the user hides in their Store preferences
    const hiddenContent = () =>
      run(() => SE.global('settingsStore', (s) => s.storePreferences).storePreferences.content_descriptor_preferences
        .content_descriptors_to_exclude.map((one) => one.content_descriptorid)) || [];
    const favoriteGuides = (appid, count = GUIDES) =>
      SE.steamService('GetUserFiles', 'CPublishedFile_GetUserFiles_Request', (ask) => {
        ask.set_steamid(run(() => SE.global('g_FriendsUIApp').CMInterface.steamid.ConvertTo64BitString()));
        ask.set_type('myfavorites');
        ask.set_page(1);
        ask.set_numperpage(count);
        ask.set_sortmethod('subscriptiondate');
        ask.set_privacy(VISIBLE_FILES);
        ask.set_appid(appid);
        ask.set_filetype(GUIDE_FILES);
        ask.set_return_vote_data(true);
      });
    const queryGuides = (appid, count, more) =>
      SE.steamService('QueryFiles', 'CPublishedFile_QueryFiles_Request', (ask) => {
        ask.set_filetype(GUIDE_FILES);
        ask.set_appid(appid);
        ask.set_page(1);
        ask.set_numperpage(count);
        ask.set_return_details(true);
        ask.set_return_short_description(true);
        ask.set_strip_description_bbcode(true);
        ask.set_requiredtags([window.__seI18n.lang]);
        ask.set_return_vote_data(true);
        ask.set_excluded_content_descriptors(hiddenContent());
        more(ask);
      });
    const topGuides = (appid) => queryGuides(appid, GUIDES, (ask) => {
      ask.set_query_type(BY_TREND);
      ask.set_days(7);
      ask.set_cache_max_age_seconds(DAY_S);
    });
    const recentNews = async (appid) => {
      const store = SE.global('partnerEventStore');
      run(() => store.Init()); // as Steam's window does: nothing in the overlay may have yet
      return (await store.LoadPartnerEventsPageable(undefined, appid, 0, POSTS)) || [];
    };

    const game = { appid: 0, got: {} };
    const load = (appid, gameid) => {
      if (game.appid !== appid) Object.assign(game, { appid, got: {} });
      const { got } = game;
      // Each tab draws as soon as its own answers are in
      const ask = async (name, none, from) => {
        try {
          got[name] = await from();
        } catch (err) {
          SE.debug.note(err, `Game Overview ${name}`);
          got[name] ??= none;
        }
        ns.sync();
      };
      return Promise.all([
        ask('achievements', [], () => ns.cards.achievements.load(appid)),
        ask('news', [], () => kept(`news ${appid}`, DAY_S, () => recentNews(appid))),
        ask('shots', [], () => ns.cards.media.load(appid, gameid)),
        ask('connect', null, () => ns.askConnect(appid)), // Invite's connect words
        ask('plays', { owns: [], in_game: [], played_recently: [], minutes: new Map() }, () => SE.friendPlays(appid)),
        ask('favorites', {}, () => kept(`favorites ${appid}`, 600, () => favoriteGuides(appid))),
        ask('top', {}, () => kept(`top ${appid}`, DAY_S, () => topGuides(appid))),
        ask('met', {}, () => client().Friends.GetCoplayData()),
      ]);
    };

    // The overlay is open: every pass, the card open or not (overlay-cards.js)
    let warmed = 0;
    const visit = (appid) => {
      // Asked ahead: the Store's answer to which art is current, for a window without Steam's list
      if (appid && warmed !== appid) SE.heroURLs((warmed = appid));
      const start = startOf();
      if (!appid || !start) return;
      const { start: last = 0, at = 0 } = recall(appid);
      if (Math.abs(start - last) > 60) remember(appid, { start, since: at });
      if (nowS() - at > 60) remember(appid, { at: Math.floor(nowS()) });
    };

    /* ---------- Pieces ---------- */

    const section = (name, title, note, press, ...nodes) => {
      const node = el('section', 'se-ov-section');
      const head = button('se-ov-section-head', '', press);
      head.append(icon(name), el('b', null, title));
      if (note) head.append(el('span', null, note));
      head.append(icon('chevron'));
      node.append(head, ...nodes);
      return node;
    };
    const pairs = (nodes) => {
      const node = el('div', 'se-ov-pairs');
      node.append(...nodes);
      return node;
    };
    const picture = (urls) => {
      const node = el('span', 'se-ov-pic');
      node.append(SE.art.img(urls.filter(Boolean), '', () => node.replaceChildren()));
      return node;
    };
    const fresh = () => el('span', 'se-ov-new', t('New'));

    /* ---------- Latest ---------- */

    const achievementsColumn = () => {
      const all = game.got.achievements;
      if (!all.length) return null;
      const got = all.filter((a) => a.bAchieved);
      const count = SE.rarity.counts(game.appid) || { got: got.length, total: all.length };
      const next = ns.cards.achievements.closest(all);
      const latest = got.sort(ns.cards.achievements.newestFirst).slice(0, next ? 2 : 3);
      const rows = [...(next ? [next] : []), ...latest];
      return {
        size: 1,
        key: [count, rows.map((a) => [a.strID, a.flAchieved, a.flCurrentProgress, a.bAchieved && SE.ago(a.rtUnlocked)]), !!SE.rarity.tierOf(1)],
        nodes: () => {
          const nodes = rows.map(ns.cards.achievements.row);
          if (next && latest.length) nodes.splice(1, 0, el('hr', 'se-ov-rule'));
          return [section('trophy', t('Your achievements'), `${count.got} / ${count.total}`, () => ns.show(ns.cards.achievements), ...nodes)];
        },
      };
    };

    const posts = new Map(); // GID → what's shown of it
    const postOf = (event) => {
      const known = posts.get(event.GID);
      if (known) return known;
      const lang = steamLanguage();
      const post = {
        id: event.GID,
        title: run(() => event.GetNameWithFallback(lang)) || '',
        at: run(() => event.GetPostTimeAndDateUnixSeconds()) || 0,
        art: [run(() => event.GetImageURL('capsule', lang)), run(() => event.GetImageURL('header', lang)), SE.headerURLs(game.appid)[0]],
      };
      posts.set(event.GID, post);
      return post;
    };
    const newsList = () => (game.got.news || []).map(postOf).sort((a, b) => b.at - a.at);
    // Since the overlay was last open in the session before; the first one has nothing to go by
    const isNew = (post) => !!mine.since && post.at > mine.since;
    const newsColumn = () => {
      const list = newsList();
      if (!list.length) return null;
      const count = list.filter(isNew).length;
      const postNode = (post) => {
        const node = button('se-ov-post', '', () => openPage(`https://store.steampowered.com/news/app/${game.appid}/view/${post.id}`));
        node.title = post.title;
        const words = el('span', 'se-ov-post-words');
        const when = el('span', null, SE.day(post.at));
        if (isNew(post)) when.prepend(fresh());
        words.append(el('b', null, post.title), when);
        node.append(picture(post.art), words);
        return node;
      };
      return {
        size: 1.55,
        key: [count, list.map((post) => [post.id, SE.day(post.at), isNew(post)])],
        nodes: () => {
          const news = el('div', 'se-ov-news');
          news.append(...list.map(postNode));
          const note = count && t('{n} new', { n: count < POSTS ? count : `${POSTS}+` });
          return [section('news', t('News'), note, () => openPage(`https://steamcommunity.com/app/${game.appid}/allnews/`), news)];
        },
      };
    };

    const shotsColumn = () => {
      const all = game.got.shots;
      if (!all.length) return null;
      const start = startOf() || Infinity;
      const list = all.map(ns.cards.media.shotItem).sort((a, b) => b.at - a.at).slice(0, 4);
      return {
        size: 0.7,
        spare: true,
        key: [all.length, list.map((shot) => [shot.id, shot.at > start])],
        nodes: () => {
          const shots = el('div', 'se-ov-latest-shots');
          if (list[0].ratio) shots.style.setProperty('--se-ov-ratio', list[0].ratio);
          shots.append(...list.map((shot) => ns.cards.media.shotButton({ ...shot, length: shot.at > start ? t('This session') : '' })));
          return [section('photo', t('Your screenshots'), all.length.toLocaleString(), () => ns.show(ns.cards.media), shots)];
        },
      };
    };

    /* ---------- People ---------- */

    // A person: { friend, line, live (the line is about now), tools: [{ key, node }] }
    const keyOf = (friend) => [friend.id, friend.name, friend.avatar, friend.state, friend.away];
    const personKey = ({ friend, line, tools }) => [keyOf(friend), line, tools.map((tool) => tool.key)];
    const personRow = ({ friend, line, live, tools }) => {
      const row = ns.withFace(el('div', 'se-ov-row se-ov-friend'), friend);
      const words = ns.textOf(friend.name, line);
      if (live) words.dataset.live = '';
      row.append(words, ...tools.map((tool) => tool.node()));
      return row;
    };
    const chatTool = (friend) => ({ key: 'chat', node: () => ns.chatButton(friend) });

    const minutesOf = (friend) => game.got.plays.minutes.get(friend.player) || 0;
    // Each friend once: in the game now, else played it lately, else has it
    const friendGroups = () => {
      const { appid, got: { plays } } = game;
      const seen = new Set();
      const people = (players) => players
        .filter((player) => player?.persona && !player.is_blocked && !seen.has(player.accountid) && seen.add(player.accountid))
        .map((player) => ns.friendOf(player, appid));
      const rank = (friend) => (friend.state === 'ingame' ? 0 : friend.online ? 1 : 2);
      return {
        now: people(ns.friendsIn(appid)),
        recent: people(plays.played_recently).sort((a, b) => minutesOf(b) - minutesOf(a)).slice(0, PEOPLE),
        own: people(plays.owns).sort((a, b) => rank(a) - rank(b)),
      };
    };
    let groups = null; // this pass's, null until Steam has answered
    const faceKey = (friend) => [keyOf(friend), friend.line];
    const facesOf = (friends) => {
      const strip = el('div', 'se-ov-faces');
      strip.append(...friends.map((friend) =>
        ns.withFace(button('se-ov-friend se-ov-face', `${friend.name} · ${friend.line}`, () => openProfile(friend.player)), friend)));
      return strip;
    };

    const friendColumns = () => {
      const { appid } = game;
      const { own } = groups;
      const toCard = () => ns.show(ns.cards.friends);
      const now = groups.now.map((friend) => ({
        friend,
        line: friend.line,
        live: true,
        tools: [chatTool(friend), ...(ns.canInvite() ? [{ key: ns.wasInvited(friend), node: () => ns.inviteButton(friend, appid) }] : [])],
      }));
      const recent = groups.recent
        .map((friend) => ({ friend, line: minutesOf(friend) ? timeOf(minutesOf(friend)) : friend.line, tools: [chatTool(friend)] }));
      const faces = own.slice(0, FACES);
      const columns = [];
      if (now.length) {
        columns.push({
          size: 1,
          key: now.map(personKey),
          nodes: () => [section('friends', t('In the game now'), now.length.toLocaleString(), toCard, ...now.map(personRow))],
        });
      }
      if (recent.length) {
        columns.push({
          size: 1.7,
          key: recent.map(personKey),
          nodes: () => [section('clock', t('Played recently'), t('Last two weeks'), toCard, pairs(recent.map(personRow)))],
        });
      }
      // Nobody played it lately: the room goes to their names, a whole card's when nobody is in it either
      if (own.length && !recent.length) {
        const rows = own.slice(0, now.length ? PEOPLE : PEOPLE * 2)
          .map((friend) => ({ friend, line: friend.line, tools: [chatTool(friend)] }));
        columns.push({
          size: 1.7,
          key: [own.length, now.length > 0, rows.map(personKey)],
          nodes: () => {
            const list = pairs(rows.map(personRow));
            if (!now.length) list.dataset.wide = '';
            return [section('friends', t('Also have it'), own.length.toLocaleString(), toCard, list)];
          },
        });
      } else if (own.length) {
        columns.push({
          size: 0.8,
          spare: true,
          key: [own.length, faces.map(faceKey)],
          nodes: () => {
            const more = own.length - faces.length;
            return [section('friends', t('Also have it'), own.length.toLocaleString(), toCard, facesOf(faces),
              ...(more ? [el('span', 'se-ov-more', t('and {n} more', { n: more.toLocaleString() }))] : []))];
          },
        });
      }
      return columns;
    };

    const asked = new Set(); // friend requests sent from here
    const addTool = (friend) => {
      const sent = asked.has(friend.id) || friend.player.efriendrelationship === ASKED;
      return {
        key: sent ? 'asked' : 'add',
        node: () => {
          const add = button('se-ov-tool', sent ? t('Friend request sent') : t('Add friend'), async () => {
            asked.add(friend.id);
            ns.sync();
            const answer = await Promise.resolve(run(() => ns.friendStore().SendFriendInvite(friend.player))).catch(() => null);
            if (answer?.eResult === EOK) return;
            // Refused (a full list, a limited account): their profile says why
            asked.delete(friend.id);
            ns.sync();
            openProfile(friend.player);
          });
          add.disabled = sent;
          add.append(icon(sent ? 'check' : 'plus'));
          return add;
        },
      };
    };
    const playerColumns = () => {
      const { appid, got: { met: { currentUsers, recentUsers } } } = game;
      const seen = new Set([run(() => ns.self().accountid)]);
      const people = (users, lineOf) => users
        .filter((user) => (!user.appid || user.appid === appid) && !seen.has(user.accountid) && seen.add(user.accountid))
        .map((user) => ({ user, player: run(() => ns.friendStore().GetPlayer(user.accountid)) }))
        .filter(({ player }) => player?.persona)
        .map(({ user, player }) => {
          const friend = ns.friendOf(player, appid);
          const tie = player.efriendrelationship;
          return { friend, line: lineOf(user), tools: FRIEND.has(tie) ? [chatTool(friend)] : BLOCKED.has(tie) ? [] : [addTool(friend)] };
        })
        .filter(({ friend }) => friend.name); // Steam is still reading the others
      const now = people(currentUsers || [], () => t('Playing with you now')).map((one) => ({ ...one, live: true }));
      const met = people(
        [...(recentUsers || [])].sort((a, b) => (b.rtTimePlayed || 0) - (a.rtTimePlayed || 0)),
        (user) => SE.day(user.rtTimePlayed, { recent: true })
      ).slice(0, PEOPLE);
      const toPlayers = () => ns.openInstead(card, 'Players');
      const columns = [];
      if (now.length) {
        columns.push({
          size: 1,
          key: now.map(personKey),
          nodes: () => [section('friends', t('With you now'), now.length.toLocaleString(), toPlayers, ...now.map(personRow))],
        });
      }
      if (met.length) {
        columns.push({
          size: 1.9,
          key: met.map(personKey),
          nodes: () => [section('clock', t('Met recently'), t('In this game [met]'), toPlayers, pairs(met.map(personRow)))],
        });
      }
      return columns;
    };

    /* ---------- Guides ---------- */

    // A Community file's words through Steam's text filter, as its author's
    const filtered = (file, text) => run(() => SE.global('g_FriendsUIApp').TextFilterStore.FilterText(file.creator, text)) || text;
    const guidesOf = (answer) => {
      return (answer?.publishedfiledetails || []).filter((guide) => guide.result === EOK).map((guide) => {
        const votes = (guide.vote_data?.votes_up || 0) + (guide.vote_data?.votes_down || 0);
        return {
          id: guide.publishedfileid,
          title: filtered(guide, guide.title || ''),
          about: filtered(guide, guide.short_description || ''),
          art: guide.preview_url || '',
          stars: votes >= VOTES_MIN ? Math.ceil(guide.vote_data.score * 5) : 0,
          made: guide.time_created || 0,
          changed: guide.time_updated || guide.time_created || 0,
        };
      });
    };
    const openGuide = (guide) => ns.cards.guides.read(guide);
    const starsOf = (count) => {
      const stars = el('span', 'se-ov-stars');
      stars.style.setProperty('--se-ov-stars', count);
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', `${count} / 5`);
      return stars;
    };
    // The words searched for, marked where they are
    const marked = (tag, text, query) => {
      const node = el(tag);
      const found = query && new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      node.append(...(found ? text.split(found).map((part, i) => (i % 2 ? el('mark', null, part) : part)) : [text]));
      return node;
    };
    const guideKey = (guide) => [guide.id, guide.title, guide.about, guide.stars, SE.ago(guide.changed)];
    const guideRow = (guide, query) => {
      const node = button('se-ov-guide', '', () => openGuide(guide));
      node.title = guide.title;
      const words = el('span', 'se-ov-row-text');
      words.append(marked('b', guide.title, query), marked('span', guide.about, query));
      const side = el('span', 'se-ov-guide-side');
      const young = !guide.stars && guide.made > nowS() - NEW_GUIDE_S;
      if (guide.stars) side.append(starsOf(guide.stars));
      else if (young) side.append(fresh());
      side.append(el('span', null, young ? t('Posted {when}', { when: SE.ago(guide.made) }) : t('Updated {when}', { when: SE.ago(guide.changed) })));
      node.append(picture([guide.art]), words, side);
      return node;
    };
    const favoriteRow = (guide) => {
      const node = button('se-ov-line', '', () => openGuide(guide));
      node.title = guide.title;
      node.append(el('b', null, guide.title), ...(guide.stars ? [starsOf(guide.stars)] : []));
      return node;
    };

    const search = { query: '', state: '', list: [], total: 0, wait: 0 };
    const searchPage = () => openPage(`https://steamcommunity.com/app/${game.appid}/guides/?searchText=${encodeURIComponent(search.query)}`);
    // A field's guide search, asked of Steam once the words rest: into `into` ({ query, state, list, total,
    // wait }), `count` results for the game `appidOf()` names (the Guides card's too)
    const guideSearch = (into, count, appidOf) => (text) => {
      clearTimeout(into.wait);
      const words = text.trim();
      const query = words.length < TYPED_MIN ? '' : words;
      if (query !== into.query) Object.assign(into, { query, state: query ? 'asking' : '' });
      ns.sync();
      if (into.state !== 'asking') return;
      const appid = appidOf();
      into.wait = setTimeout(async () => {
        let change;
        try {
          const answer = await queryGuides(appid, count, (ask) => {
            ask.set_query_type(BY_TEXT);
            ask.set_search_text(query);
          });
          const list = guidesOf(answer);
          change = { state: 'found', list, total: Math.max(list.length, answer.total || 0) };
        } catch (err) {
          SE.debug.note(err, 'guide search');
          change = { state: 'failed' };
        }
        if (into.query !== query || appidOf() !== appid) return; // typed on since
        Object.assign(into, change);
        ns.sync();
      }, TYPED_MS);
    };
    const typed = guideSearch(search, RESULTS, () => game.appid);
    const note = (text) => el('p', 'se-ov-empty', text);
    const resultColumns = () => {
      const { query, state, list, total } = search;
      return [{
        size: 1,
        key: [query, state, state === 'found' && [total, list.map(guideKey)]],
        nodes: () => {
          if (state === 'asking') return [note(t('Loading…'))];
          if (state === 'failed') {
            const failed = el('div', 'se-ov-failed');
            const browse = button('se-ov-pick', '', searchPage);
            browse.textContent = t('Search in the browser');
            failed.append(note(t('Steam didn’t answer')), browse);
            return [failed];
          }
          if (!list.length) return [note(t('Nothing found'))];
          return [section('search', t('Results'), t('{n} for “{query}”', { n: total.toLocaleString(), query }), searchPage,
            pairs(list.map((guide) => guideRow(guide, query))))];
        },
      }];
    };
    const guideColumns = () => {
      const opened = recall(game.appid).guide;
      const favorites = guidesOf(game.got.favorites);
      const top = guidesOf(game.got.top);
      const toGuides = () => ns.show(ns.cards.guides);
      const columns = [];
      if (opened || favorites.length) {
        const shown = favorites.slice(0, opened ? 2 : GUIDES);
        const count = Math.max(favorites.length, game.got.favorites.total || 0);
        columns.push({
          size: 1,
          key: [opened && [opened.id, SE.ago(opened.at)], count, shown.map(guideKey)],
          nodes: () => {
            const nodes = [];
            if (opened) {
              const again = button('se-ov-guide se-ov-reading', '', () => openGuide(opened));
              again.title = opened.title;
              again.append(picture([opened.art]), ns.textOf(opened.title, t('Opened {when}', { when: SE.ago(opened.at) })));
              nodes.push(section('book', t('Continue reading'), '', toGuides, again));
            }
            if (opened && shown.length) nodes.push(el('hr', 'se-ov-rule'));
            if (shown.length) nodes.push(section('heart', t('Favorite guides'), count.toLocaleString(), toGuides, ...shown.map(favoriteRow)));
            return nodes;
          },
        });
      }
      if (top.length) {
        columns.push({
          size: 2.4,
          key: top.map(guideKey),
          nodes: () => [section('book', t('Top guides'), t('This week'), toGuides, pairs(top.map((guide) => guideRow(guide))))],
        });
      }
      return columns;
    };

    /* ---------- The card ---------- */

    const TABS = [
      { id: 'latest', name: t('Latest'), needs: ['achievements', 'news', 'shots'], columns: () => [achievementsColumn(), newsColumn(), shotsColumn()].filter(Boolean) },
      { id: 'friends', name: t('Friends'), needs: ['plays'], columns: friendColumns },
      { id: 'guides', name: t('Guides'), needs: ['favorites', 'top'], columns: guideColumns },
      { id: 'players', name: t('Players'), needs: ['met'], columns: playerColumns },
    ];

    // The game's art with your play time and who plays it
    const createTop = () => {
      const node = el('div', 'se-ov-game-top');
      const art = el('div', 'se-ov-game-art');
      const time = el('div', 'se-ov-game-time');
      const total = el('b');
      const lately = el('small');
      time.append(el('span', 'se-ov-game-label', t('Play time')), total, lately);
      const people = el('div', 'se-ov-game-people');
      node.append(art, time, people);
      const update = (appid) => {
        draw(art, appid, () => [SE.art.img(SE.heroURLs(appid), '')]);
        const { playtime_forever: minutes, playtime_last_two_weeks: recent } = overlay();
        time.hidden = !minutes;
        SE.setText(total, minutes ? timeOf(minutes) : '');
        SE.setText(lately, recent ? t('{time} in the last two weeks', { time: timeOf(recent) }) : '');
        const { now = [], recent: played = [], own = [] } = groups || {};
        const shown = [
          { name: t('In the game now'), list: now.slice(0, PEOPLE), live: true },
          { name: t('Played recently'), list: played },
          { name: t('Also have it'), list: now.length || played.length ? [] : own.slice(0, FACES) },
        ].filter(({ list }) => list.length);
        people.hidden = !shown.length;
        if (!shown.length) return;
        draw(people, shown.map(({ name, list }) => [name, list.map(faceKey)]), () => shown.map(({ name, list, live }) => {
          const group = el('div');
          const label = el('span', 'se-ov-game-label', name);
          if (live) label.dataset.live = '';
          group.append(label, facesOf(list));
          return group;
        }));
      };
      return { node, update };
    };

    let letGo = () => {}; // the search field's key window
    // Built into the card's box the first time it's drawn
    const make = (box) => {
      const root = el('div', 'se-ov-game');
      const head = el('header', 'se-ov-window-head');
      const tabs = el('div', 'se-seg');
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', t('Game Overview'));
      const views = TABS.map((tab) => {
        const node = button('', '', () => {
          remember(game.appid, { tab: tab.id });
          ns.sync();
        });
        const mark = el('b');
        node.append(tab.name, mark);
        tabs.append(node);
        return { ...tab, node, mark, shown: null };
      });
      const played = el('span', 'se-ov-played');
      const field = parts.searchField(ns, t('Search guides'), typed);
      field.input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && search.state === 'failed') searchPage();
      });
      // This page never gets the keys: a window of our own takes them for it (overlay-keys.js)
      letGo = parts.catchKeys(field.input);
      const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
      close.append(icon('close-sm'));
      head.append(ns.headingOf(card), tabs, played, field.node, close);
      const body = el('div', 'se-ov-game-body');
      body.append(note(t('Loading…')));
      const top = createTop();
      root.append(top.node, head, body);
      box.replaceChildren(root);

      const update = () => {
        const appid = Number(overlay().appid) || 0;
        if (!appid || game.appid !== appid) return; // its first answers are on the way
        const { tab: last, since, read = 0 } = recall(appid);
        groups = game.got.plays ? friendGroups() : null;
        run(() => top.update(appid));
        for (const view of views) {
          view.shown = view.needs.every((name) => game.got[name]) ? run(view.columns) || [] : null;
          view.node.hidden = view.shown?.length === 0;
        }
        const open = views.filter((view) => !view.node.hidden);
        const on = open.find((view) => view.id === last) || open[0];
        for (const view of views) view.node.setAttribute('aria-pressed', String(view === on));
        tabs.hidden = !open.length;

        // Friends in the game, and posts not seen yet
        const [latest, friends] = views;
        const here = ns.friendsIn(appid).length;
        SE.setText(friends.mark, here ? here.toLocaleString() : '');
        const newest = newsList()[0]?.at || 0;
        if (on === latest && newest > read) remember(appid, { read: newest });
        SE.attr(latest.mark, 'data-dot', on !== latest && since && newest > Math.max(since, read) ? '' : null);

        // The bar drops its play time where it has no room for it
        const minutes = window.__seOverlayBar?.playtimeHidden() && overlay().playtime_forever;
        SE.setText(played, minutes ? t('{time} played', { time: timeOf(minutes) }) : '');
        field.node.hidden = on?.id !== 'guides';
        field.clear.hidden = !field.input.value;

        const columns = on?.id === 'guides' && search.query ? resultColumns() : on ? on.shown : [];
        const at = [...body.querySelectorAll('button')].indexOf(document.activeElement);
        draw(body, [on?.id, columns?.map((column) => column.key)], () => {
          if (!columns) return [note(t('Loading…'))];
          return columns.map((column) => {
            const node = el('div', 'se-ov-game-column');
            node.style.setProperty('--se-ov-grow', column.size);
            if (column.spare) node.dataset.spare = '';
            node.append(...column.nodes());
            return node;
          });
        });
        // Drawn anew: what had the keys keeps them
        if (at >= 0 && document.activeElement === document.body) body.querySelectorAll('button')[at]?.focus({ preventScroll: true });
      };
      return update;
    };

    const card = {
      window: 'GameOverview',
      title: t('Game Overview'),
      whole: true, // nothing of Steam's window is left to open
      alone: true, // it takes the other cards' place
      tools: () => [],
      draw(c) {
        c.update ??= make(c.node);
        run(c.update);
      },
      closed() {
        letGo();
        letGo = () => {};
        clearTimeout(search.wait);
        Object.assign(search, { query: '', state: '' });
      },
      // Each tab draws as its own answers come in, not once they all have
      load: (appid, gameid) => {
        load(appid, gameid);
        return [];
      },
      visit,
      guideKit: { favoriteGuides, queryGuides, guidesOf, guideRow, favoriteRow, starsOf, picture, recall, remember, openPage, filtered, hiddenContent, steamLanguage, marked, guideSearch },
    };
    return card;
  };
})(window.__se);
