/*
 * Continues overlay-workshop.js: the Workshop card's Browse and Collections (styles overlay-workshop.css).
 *
 * Browse: the game's Workshop as Steam ranks it (PublishedFile QueryFiles: popular over a period,
 * most subscribed or played, newest, updated, your friends' favourites, from authors you follow; the
 * search field searches it), narrowed by the tags of what's shown. The one picked is told in full: its
 * rating, your vote and favourite, what it needs, and Subscribe with what it needs that you lack.
 * Collections: yours (GetUserFiles, as Properties › Workshop lists them) to add or to use in place of
 * what you have, and the popular ones; what you have saved as a new collection, private or not, as Steam's
 * own dialog saves it (workshopStore.CreateNewCollection).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const EOK = 1;
  const STEAMID64_BASE = 76561197960265728n;
  const PAGE = 30;
  const BROWSE_S = 600;
  const POPULAR_MAX = 10;
  const VOTES_MIN = 25; // fewer votes: no stars yet (Game Overview's guides)
  const FLAGGED = 1; // a file's flags: Steam's own trending list leaves such files out
  const TEXT_MIN = 2;
  // EPublishedFileQueryType
  const BY_VOTE = 0;
  const NEWEST = 1;
  const TREND = 3;
  const FRIENDS_FAVORITES = 4;
  const FOLLOWED = 7;
  const MOST_SUBSCRIBED = 9;
  const BY_TEXT = 12;
  const PLAYTIME_TREND = 13;
  const MOST_PLAYED = 14;
  const UPDATED = 21;
  const ITEMS = 0; // EPublishedFileInfoMatchingFileType
  const COLLECTIONS = 1;
  const ITEM_FILE = 0; // EWorkshopFileType
  const SUBSCRIBED = 1; // subscription lists
  const FAVORITES = 2;
  const EVERY_FILE = 30; // GetUserFiles' privacy: public, friends-only and private alike
  // A saved collection's visibility (ERemoteStoragePublishedFileVisibility), in the order of Steam's
  // Save Filtered to Collection dialog, which starts at Private
  const PRIVATE = 2;
  const VISIBILITIES = [[PRIVATE, 'Privacy_Private', 'Private'], [3, 'Privacy_Unlisted', 'Unlisted'], [1, 'Privacy_FriendsOnly', 'Friends Only'], [0, 'Privacy_Public', 'Public']];

  parts.workshopBrowse = (w) => {
    const { ns, kit, view, search, isMine, mineIds, subscribe, steamWord, want, artBox, switchOf, heading, menuOf, pickButton, goButton, pageButton, needsOf, TEXT_MAX } = w;
    const { button, icon, kept } = ns;
    const locale = window.__seI18n?.locale;
    const compact = (n) => Number(n || 0).toLocaleString(locale, { notation: 'compact', maximumFractionDigits: 1 });
    const selfId = () => {
      const account = Number(run(() => ns.self().accountid)) || 0;
      return account ? String(BigInt(account) + STEAMID64_BASE) : '';
    };
    const starsOf = (file) => {
      const votes = (file.vote_data?.votes_up || 0) + (file.vote_data?.votes_down || 0);
      return votes >= VOTES_MIN ? Math.ceil(file.vote_data.score * 5) : 0;
    };
    const titleIn = (file) => kit.filtered(file, file.title || '') || String(file.publishedfileid);
    const childrenOf = (file) => (file.children || []).map((child) => String(child.publishedfileid));

    // What Steam answered, by query, for the draw passes to read (null while asked, false when it
    // failed: kept() answers [] then); kept while the card's open
    const answers = new Map();
    const answerOf = (key, ask) => {
      if (!answers.has(key)) {
        answers.set(key, null);
        kept(key, BROWSE_S, ask).then((answer) => {
          answers.set(key, Array.isArray(answer) ? false : answer);
          ns.sync();
        });
      }
      return answers.get(key);
    };
    const forget = (key) => {
      answers.delete(key);
      ns.forget(key);
    };
    const filesIn = (answer) => (answer?.publishedfiledetails || []).filter((file) => file.result === EOK && !file.banned && !(file.flags & FLAGGED));

    const query = (appid, { type, days = 0, tags = [], text = '', page = 1, filetype = ITEMS, count = PAGE }) =>
      SE.steamService('QueryFiles', 'CPublishedFile_QueryFiles_Request', (ask) => {
        ask.set_appid(appid);
        ask.set_filetype(filetype);
        ask.set_query_type(type);
        ask.set_page(page);
        ask.set_numperpage(count);
        if (days) ask.set_days(days);
        if (type === TREND) ask.set_include_recent_votes_only(true); // as Steam's own trending list
        if (tags.length) {
          ask.set_requiredtags(tags);
          ask.set_match_all_tags(true);
        }
        if (text) ask.set_search_text(text);
        ask.set_return_vote_data(true);
        ask.set_return_tags(true);
        ask.set_return_previews(true);
        ask.set_return_children(true);
        ask.set_return_short_description(true);
        ask.set_strip_description_bbcode(true);
        ask.set_language(kit.steamLanguage());
        ask.set_excluded_content_descriptors(kit.hiddenContent());
      });

    // The author's name (GetPlayerLinkDetails), asked once
    const names = new Map();
    const authorOf = (steamid) => {
      const id = String(steamid || '');
      if (!id || id === '0') return '';
      if (!names.has(id)) {
        names.set(id, '');
        SE.steamService('GetPlayerLinkDetails', 'CPlayer_GetPlayerLinkDetails_Request', (ask) => ask.set_steamids([id]))
          .then((answer) => {
            names.set(id, answer.accounts?.[0]?.public_data?.persona_name || '');
            ns.sync();
          })
          .catch((err) => SE.debug.note(err, 'Workshop author'));
      }
      return names.get(id);
    };

    // Your vote and favourite on the one picked: shown at once, put back when Steam refuses
    const votes = new Map(); // id → 'up' | 'down' | '' (null while asked)
    const voteOf = (id) => {
      if (!votes.has(id)) {
        votes.set(id, null);
        SE.steamService('GetUserVoteSummary', 'CPublishedFile_GetUserVoteSummary_Request', (ask) => ask.set_publishedfileids([id]))
          .then((answer) => {
            const mine = answer.summaries?.[0];
            if (votes.get(id) === null) votes.set(id, mine?.vote_for ? 'up' : mine?.vote_against ? 'down' : '');
          })
          .catch(() => votes.get(id) === null && votes.set(id, '')) // drawn as no vote: a press asks Steam again
          .finally(() => ns.sync());
      }
      return votes.get(id);
    };
    const vote = async (id, up) => {
      const was = votes.get(id) || '';
      votes.set(id, up ? 'up' : 'down');
      ns.sync();
      try {
        await SE.steamService('Vote', 'CPublishedFile_Vote_Request', (ask) => {
          ask.set_publishedfileid(id);
          ask.set_vote_up(up);
        });
      } catch (err) {
        SE.debug.note(err, 'Workshop vote');
        votes.set(id, was);
        ns.sync();
      }
    };
    const faves = new Map(); // id → on (null while asked)
    const faveOf = (appid, id) => {
      if (!faves.has(id)) {
        faves.set(id, null);
        SE.steamService('AreFilesInSubscriptionList', 'CPublishedFile_AreFilesInSubscriptionList_Request', (ask) => {
          ask.set_appid(appid);
          ask.set_publishedfileids([id]);
          ask.set_listtype(FAVORITES);
          ask.set_workshopfiletype(ITEM_FILE);
        })
          .then((answer) => faves.get(id) === null && faves.set(id, !!answer.files?.[0]?.inlist))
          .catch(() => faves.get(id) === null && faves.set(id, false)) // drawn as not a favourite: a press asks Steam again
          .finally(() => ns.sync());
      }
      return faves.get(id);
    };
    const setFave = async (appid, id, on) => {
      faves.set(id, on);
      ns.sync();
      try {
        await SE.steamService(on ? 'Subscribe' : 'Unsubscribe', on ? 'CPublishedFile_Subscribe_Request' : 'CPublishedFile_Unsubscribe_Request', (ask) => {
          ask.set_publishedfileid(id);
          ask.set_list_type(FAVORITES);
          ask.set_appid(appid);
        });
      } catch (err) {
        SE.debug.note(err, 'Workshop favorite');
        faves.set(id, !on);
        ns.sync();
      }
    };

    /* ---------- Browse ---------- */

    const PERIODS = [
      [1, () => t('Today')], [7, () => t('This week')], [30, () => t('This month')], [90, () => t('Last 3 months')],
      [365, () => t('This year')], [0, () => t('All time')],
    ];
    const ORDERS = [
      { id: 'popular', name: () => t('Most popular'), type: (days) => (days ? TREND : BY_VOTE), days: true },
      { id: 'subscribed', name: () => t('Most subscribed'), type: () => MOST_SUBSCRIBED },
      { id: 'played', name: () => t('Most played'), type: (days) => (days ? PLAYTIME_TREND : MOST_PLAYED), days: true },
      { id: 'new', name: () => t('Newest'), type: () => NEWEST },
      { id: 'updated', name: () => t('Recently updated'), type: () => UPDATED },
      { id: 'friends', name: () => t('Your friends’ favorites'), type: () => FRIENDS_FAVORITES },
      { id: 'followed', name: () => t('From authors you follow'), type: () => FOLLOWED },
    ];
    const bview = { order: 'popular', days: 7, tags: [], pick: '', pages: 1 };

    const browseAsk = (appid, page) => {
      const order = ORDERS.find((one) => one.id === bview.order);
      const text = search.words.length >= TEXT_MIN ? search.words : '';
      const days = order.days && !text ? bview.days : 0;
      const ask = { type: text ? BY_TEXT : order.type(days), days, tags: bview.tags, text, page };
      return { key: `workshop browse ${appid} ${JSON.stringify(ask)}`, ask };
    };
    const browseQuery = (appid, page) => {
      const { key, ask } = browseAsk(appid, page);
      return answerOf(key, () => query(appid, ask));
    };

    const orderMenu = (text) => {
      const order = ORDERS.find((one) => one.id === bview.order);
      const period = PERIODS.find(([days]) => days === bview.days);
      const words = text ? t('Best match') : order.days ? `${order.name()} · ${period[1]()}` : order.name();
      const strip = el('div', 'se-seg se-ov-ws-periods');
      for (const [days, name] of PERIODS) {
        const node = button('', '', () => {
          bview.days = days;
          if (!order.days) bview.order = 'popular';
          bview.pages = 1;
          ns.sync();
        });
        node.setAttribute('role', 'menuitemradio');
        node.setAttribute('aria-checked', String(days === bview.days));
        node.textContent = name();
        strip.append(node);
      }
      return menuOf(pickButton(t('Sort by'), words), [
        { node: strip },
        ...ORDERS.map((one) => ({
          name: one.name(),
          checked: one.id === bview.order,
          run: () => {
            bview.order = one.id;
            bview.pages = 1;
            ns.sync();
          },
        })),
      ], 'se-ov-ws-drop-wide');
    };

    // The tags of what's shown, the most used first, and those already chosen
    const tagsMenu = (files) => {
      const seen = new Map(); // tag → { name, count }
      for (const file of files) {
        for (const tag of file.tags || []) {
          const one = seen.get(tag.tag) || { name: tag.display_name || tag.tag, count: 0 };
          one.count++;
          seen.set(tag.tag, one);
        }
      }
      for (const tag of bview.tags) if (!seen.has(tag)) seen.set(tag, { name: tag, count: 0 });
      const list = [...seen].sort((a, b) => b[1].count - a[1].count).slice(0, 24);
      const opener = pickButton(t('Tags'), bview.tags.length ? t('Tags · {n}', { n: bview.tags.length.toLocaleString() }) : t('Tags'));
      opener.disabled = !list.length;
      return menuOf(opener, list.map(([tag, one]) => ({
        name: one.name,
        checked: bview.tags.includes(tag),
        many: true,
        run: () => {
          bview.tags = bview.tags.includes(tag) ? bview.tags.filter((x) => x !== tag) : [...bview.tags, tag];
          bview.pages = 1;
          ns.sync();
        },
      })));
    };

    const tileOf = (file, have) => {
      const id = String(file.publishedfileid);
      const title = titleIn(file);
      const mine = isMine(id, have);
      const node = button('se-ov-ws-tile', '', () => {
        bview.pick = id;
        ns.sync();
      });
      node.dataset.id = id;
      node.setAttribute('aria-current', String(id === bview.pick));
      node.setAttribute('aria-label', mine ? `${title} · ${steamWord('AppDetails_Subscribed', 'Subscribed')}` : title);
      const art = artBox(file.preview_url, 'se-ov-ws-square');
      if (mine) {
        const badge = el('span', 'se-ov-ws-badge');
        badge.append(icon('check'));
        art.append(badge);
      }
      const line = el('span', 'se-ov-ws-line-meta');
      const stars = starsOf(file);
      if (stars) line.append(kit.starsOf(stars));
      const subs = Number(file.subscriptions) || 0;
      if (subs) line.append(el('span', null, t.n(subs, '{n} subscriber', '{n} subscribers', { n: compact(subs) })));
      node.append(art, el('b', null, title), line);
      return node;
    };

    // The side's parts, drawn into its box apart from the grid (a pick draws only them)
    const browseSide = (appid, file, have) => {
      const id = String(file.publishedfileid);
      const children = childrenOf(file);
      want(children);
      const node = el('div');
      const art = artBox(file.preview_url, 'se-ov-ws-big');
      const previews = file.previews || [];
      const videos = previews.filter((one) => one.youtubevideoid).length;
      const images = previews.length - videos;
      if (previews.length) {
        art.append(el('span', 'se-ov-ws-media', [
          videos ? t.n(videos, '{n} video', '{n} videos') : '',
          images ? t.n(images, '{n} image', '{n} images') : '',
        ].filter(Boolean).join(' · ')));
      }
      const about = el('div', 'se-ov-ws-about');
      const author = authorOf(file.creator);
      about.append(el('b', null, titleIn(file)), el('span', null, [
        author ? t('by {name}', { name: author }) : '',
        file.tags?.[0]?.display_name || file.tags?.[0]?.tag || '',
        file.time_updated ? t('Updated {when}', { when: SE.ago(file.time_updated) }) : '',
      ].filter(Boolean).join(' · ')));
      node.append(art, about);

      const rate = el('div', 'se-ov-ws-rate');
      const stars = starsOf(file);
      const count = (file.vote_data?.votes_up || 0) + (file.vote_data?.votes_down || 0);
      const score = el('span', 'se-ov-ws-score');
      if (stars) score.append(kit.starsOf(stars));
      score.append(el('span', null, count ? t.n(count, '{n} rating', '{n} ratings', { n: compact(count) }) : t('Not rated yet')));
      // Neither pressed before Steam says where they stand: a press would undo what it doesn't know
      const mine = voteOf(id);
      const up = button('se-ov-tool se-ov-ws-vote', t('Rate up'), () => vote(id, true));
      up.setAttribute('aria-pressed', String(mine === 'up'));
      up.append(icon('thumb'));
      const down = button('se-ov-tool se-ov-ws-vote', t('Rate down'), () => vote(id, false));
      down.dataset.down = '';
      down.setAttribute('aria-pressed', String(mine === 'down'));
      down.append(icon('thumb'));
      up.disabled = down.disabled = mine === null;
      const fave = faveOf(appid, id);
      const faved = !!fave;
      const heart = button('se-ov-tool se-ov-ws-heart', t('Favorite'), () => setFave(appid, id, !faved));
      heart.disabled = fave === null;
      heart.setAttribute('aria-pressed', String(faved));
      heart.append(icon('heart'));
      rate.append(score, up, down, heart);
      node.append(rate);

      const blurb = kit.filtered(file, file.short_description || '');
      if (blurb) node.append(el('p', 'se-ov-ws-blurb', blurb));
      const stats = el('dl', 'se-ov-ws-stats');
      for (const [value, label] of [
        [compact(file.subscriptions), t('Subscribers')],
        [compact(file.favorited), t('Favorites')],
        [SE.bytes(file.file_size) || '—', t('Size')],
        [compact(file.num_comments_public), t('Comments')],
      ]) {
        const cell = el('div');
        cell.append(el('dd', null, value), el('dt', null, label));
        stats.append(cell);
      }
      node.append(stats);
      if (children.length) node.append(heading(t('Depends on')), needsOf(appid, children, have));

      const acts = el('div', 'se-ov-ws-acts');
      if (isMine(id, have)) {
        const drop = button('se-ov-pick se-ov-ws-unsub', '', () => subscribe(appid, [id], false));
        drop.append(icon('trash'), el('span', null, steamWord('AppProperties_Workshop_Unsubscribe', 'Unsubscribe')));
        acts.append(drop);
      } else {
        const lacking = children.filter((child) => !isMine(child, have));
        const sub = button('se-ov-pick se-ov-ws-primary', '', () => subscribe(appid, [id, ...lacking], true));
        sub.append(icon('plus'), el('span', null, lacking.length
          ? t.n(lacking.length, 'Subscribe with {n} required item', 'Subscribe with {n} required items')
          : steamWord('AppDetails_SubscribeToItem', 'Subscribe')));
        acts.append(sub);
      }
      acts.append(pageButton(id));
      node.append(acts);
      return [...node.childNodes];
    };

    const browsePane = (appid) => {
      const have = mineIds();
      const text = search.words.length >= TEXT_MIN ? search.words : '';
      const pages = Array.from({ length: bview.pages }, (_, at) => browseQuery(appid, at + 1));
      const seen = new Set();
      const files = pages.flatMap(filesIn).filter((file) => !seen.has(String(file.publishedfileid)) && seen.add(String(file.publishedfileid)));
      const asking = pages.some((page) => page === null);
      const failed = pages.some((page) => page === false);
      // Steam's last page came short: no more (what's shown is fewer, flagged files and repeats left out)
      const last = pages[pages.length - 1];
      const more = !!last && (last.publishedfiledetails?.length || 0) >= PAGE;
      const picked = files.find((file) => String(file.publishedfileid) === bview.pick) || files[0] || null;
      bview.pick = picked ? String(picked.publishedfileid) : '';
      const pickedId = bview.pick;
      const key = [bview.order, bview.days, bview.tags, text, bview.pages, asking, failed, more, !!picked,
        files.map((file) => [file.publishedfileid, isMine(String(file.publishedfileid), have)])];
      return {
        key,
        list: '.se-ov-ws-grid',
        same: `${bview.order}\n${bview.days}\n${bview.tags}\n${text}`,
        pick: pickedId,
        side: picked && {
          key: [pickedId, authorOf(picked.creator), voteOf(pickedId), faveOf(appid, pickedId), isMine(pickedId, have),
            childrenOf(picked).map((id) => [w.titleOf(id), isMine(id, have), w.fileOf(id)?.preview_url])],
          rows: () => browseSide(appid, picked, have),
        },
        rows: () => {
          const bar = el('div', 'se-ov-ws-bar');
          bar.append(orderMenu(text), tagsMenu(files));
          if (bview.tags.length) {
            const chips = el('div', 'se-ov-ws-chips');
            for (const tag of bview.tags) {
              const name = files.flatMap((file) => file.tags || []).find((one) => one.tag === tag)?.display_name || tag;
              const chip = button('se-ov-ws-tag', t('Remove {name}', { name }), () => {
                bview.tags = bview.tags.filter((one) => one !== tag);
                bview.pages = 1;
                ns.sync();
              });
              chip.append(el('span', null, name), icon('close-sm'));
              chips.append(chip);
            }
            bar.append(chips);
          }
          const main = el('div', 'se-ov-ws-main');
          const grid = el('div', 'se-ov-ws-grid');
          if (!files.length && !failed) grid.append(el('p', 'se-ov-empty', asking ? t('Loading…') : t('Nothing found')));
          else grid.append(...files.map((file) => tileOf(file, have)));
          if (failed && !asking) {
            // A page Steam didn't answer is asked again, never taken as the end
            if (!files.length) grid.append(el('p', 'se-ov-empty', t('Steam didn’t answer')));
            const again = button('se-ov-pick se-ov-ws-more', '', () => {
              for (let page = 1; page <= bview.pages; page++) {
                const { key } = browseAsk(appid, page);
                if (answers.get(key) === false) answers.delete(key);
              }
              ns.sync();
            });
            again.textContent = t('Try again');
            grid.append(again);
          } else if (files.length && (asking || more)) {
            const next = button('se-ov-pick se-ov-ws-more', '', () => {
              bview.pages++;
              ns.sync();
            });
            next.disabled = asking;
            next.textContent = asking ? t('Loading…') : t('Show more');
            grid.append(next);
          }
          main.append(bar, grid);
          return picked ? [main, el('div', 'se-ov-ws-side')] : [main];
        },
      };
    };

    /* ---------- Collections ---------- */

    const coll = { saving: null, name: '', visibility: PRIVATE, using: '', keepFirst: true, busy: '', failed: '' };
    let formKeys = null; // the name field's key window, while the form's drawn
    const yoursKey = (appid) => `workshop collections ${appid}`;
    const yourCollections = (appid) => answerOf(yoursKey(appid), () => SE.steamService('GetUserFiles', 'CPublishedFile_GetUserFiles_Request', (ask) => {
      ask.set_steamid(selfId());
      ask.set_type('myfiles');
      ask.set_page(1);
      ask.set_numperpage(1000);
      ask.set_sortmethod('alpha');
      ask.set_privacy(EVERY_FILE);
      ask.set_appid(appid);
      ask.set_filetype(COLLECTIONS);
      ask.set_return_children(true);
      ask.set_language(kit.steamLanguage());
    }));
    const popularCollections = (appid) => answerOf(`workshop popular collections ${appid}`, () =>
      query(appid, { type: TREND, days: 30, filetype: COLLECTIONS, count: POPULAR_MAX }));
    // The head's count, asked for as the card opens
    const collectionCount = () => {
      const yours = view.appid ? yourCollections(view.appid) : null;
      return yours ? filesIn(yours).length.toLocaleString() : '';
    };
    const defaultName = (appid) => `${SE.gameName(appid) || t('Workshop')} · ${new Date().toLocaleDateString(locale)}`;

    // A new collection of these items, as Steam's Save Filtered to Collection makes it
    const saveCollection = async (appid, name, ids, visibility = PRIVATE) => {
      const store = SE.global('workshopStore', (s) => typeof s.CreateNewCollection === 'function');
      const made = await store.CreateNewCollection(appid, name, visibility, ids);
      if (made?.result !== EOK) throw new Error(`Steam’s CreateNewCollection: result ${made?.result}`);
      forget(yoursKey(appid));
    };
    const busy = async (id, work) => {
      Object.assign(coll, { busy: id, failed: '' });
      ns.sync();
      try {
        await work();
      } catch (err) {
        SE.debug.note(err, 'Workshop collection');
        coll.failed = id;
      }
      coll.busy = '';
      ns.sync();
    };
    // Add its items to yours, or use only its items: what you have saved first when asked
    const apply = (appid, id, addOnly) => busy(id, async () => {
      const have = [...mineIds()];
      if (!addOnly && coll.keepFirst && have.length) await saveCollection(appid, defaultName(appid), have);
      await SE.steamService('SetSubscriptionListFromCollection', 'CPublishedFile_SetSubscriptionListFromCollection_Request', (ask) => {
        ask.set_appid(appid);
        ask.set_list_type(SUBSCRIBED);
        ask.set_publishedfileid(id);
        ask.set_add_only(addOnly);
      });
      coll.using = '';
    });
    const startSave = (ids) => {
      Object.assign(coll, { saving: ids, name: defaultName(view.appid), visibility: PRIVATE, failed: '' });
      view.tab = 'collections';
      ns.sync();
    };

    const saveForm = (appid) => {
      const form = el('form', 'se-ov-ws-save');
      const field = el('input', 'se-ov-ws-field');
      field.type = 'text';
      field.maxLength = TEXT_MAX;
      field.value = coll.name;
      field.setAttribute('aria-label', t('Collection name'));
      field.addEventListener('input', () => { coll.name = field.value; });
      formKeys = parts.catchKeys(field); // this page never gets the keys (overlay-keys.js)
      const words = el('span', 'se-ov-ws-quiet', t.n(coll.saving.length, 'A collection of {n} item', 'A collection of {n} items'));
      const seen = el('div', 'se-seg');
      seen.setAttribute('role', 'group');
      seen.setAttribute('aria-label', steamWord('ScreenshotUploader_VisibilityFieldLabel', 'Visibility:').replace(/[:：]\s*$/, ''));
      for (const [value, name, plain] of VISIBILITIES) {
        const node = button('', '', () => {
          coll.visibility = value;
          ns.sync();
        });
        node.textContent = steamWord(name, plain);
        node.setAttribute('aria-pressed', String(value === coll.visibility));
        seen.append(node);
      }
      const save = button('se-ov-pick se-ov-ws-primary', '', () => {});
      save.type = 'submit';
      save.textContent = coll.busy === 'save' ? t('Saving…') : t('Save');
      save.disabled = coll.busy === 'save';
      const cancel = button('se-ov-pick', '', () => {
        coll.saving = null;
        ns.sync();
      });
      cancel.textContent = t('Cancel');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = coll.name.trim();
        if (!name || coll.busy) return;
        const ids = coll.saving;
        busy('save', async () => {
          await saveCollection(appid, name, ids, coll.visibility);
          coll.saving = null;
        });
      });
      const acts = el('div', 'se-ov-ws-form-acts');
      acts.append(save, cancel);
      form.append(field, words, seen, acts);
      if (coll.failed === 'save') form.append(el('p', 'se-ov-ws-error', t('Steam couldn’t save it. Try again.')));
      return form;
    };

    // Using only a collection's items, told before it's done: what downloads, what goes, what stays
    const confirmOf = (appid, file, have) => {
      const id = String(file.publishedfileid);
      const children = childrenOf(file);
      const keep = new Set(children);
      const add = children.filter((child) => !have.has(child)).length;
      const drop = [...have].filter((child) => !keep.has(child)).length;
      const stay = children.length - add;
      const box = el('div', 'se-ov-ws-confirm');
      const sums = el('div', 'se-ov-ws-sums');
      for (const [tone, words] of [
        ['add', t.n(add, '+{n} to download', '+{n} to download')],
        ['drop', t.n(drop, '−{n} unsubscribed', '−{n} unsubscribed')],
        ['stay', t.n(stay, '{n} stay', '{n} stay')],
      ]) {
        const sum = el('span', null, words);
        sum.dataset.tone = tone;
        sums.append(sum);
      }
      box.append(sums);
      if (have.size) {
        const keepRow = el('div', 'se-ov-ws-keep');
        const words = t.n(have.size, 'First keep your current {n} item as a collection', 'First keep your current {n} items as a collection');
        keepRow.append(el('span', null, words), switchOf(words, coll.keepFirst, () => {
          coll.keepFirst = !coll.keepFirst;
          ns.sync();
        }));
        box.append(keepRow);
      }
      const acts = el('div', 'se-ov-ws-form-acts');
      const go = button('se-ov-pick se-ov-ws-primary', '', () => apply(appid, id, false));
      go.textContent = coll.busy === id ? t('Saving…') : t('Use only these');
      go.disabled = !!coll.busy;
      const cancel = button('se-ov-pick', '', () => {
        coll.using = '';
        ns.sync();
      });
      cancel.textContent = t('Cancel');
      acts.append(go, cancel);
      box.append(acts);
      return box;
    };

    const collectionRow = (appid, file, have, yours) => {
      const id = String(file.publishedfileid);
      const children = childrenOf(file);
      const node = el('div', 'se-ov-ws-coll');
      node.dataset.id = id;
      const top = el('div', 'se-ov-ws-coll-top');
      const words = el('span', 'se-ov-ws-words');
      const count = children.length || Number(file.num_children) || 0;
      const owned = children.filter((child) => have.has(child)).length;
      const stars = starsOf(file);
      const meta = el('span', 'se-ov-ws-meta', [
        t.n(count, '{n} item', '{n} items'),
        owned ? t('{n} yours', { n: owned.toLocaleString() }) : '',
        !yours && file.subscriptions ? t.n(Number(file.subscriptions), '{n} subscriber', '{n} subscribers', { n: compact(file.subscriptions) }) : '',
      ].filter(Boolean).join(' · '));
      if (!yours && stars) meta.prepend(kit.starsOf(stars), ' ');
      words.append(el('b', null, titleIn(file)), meta);
      top.append(artBox(file.preview_url), words);
      const acts = el('div', 'se-ov-ws-coll-acts');
      const add = button('se-ov-pick', '', () => apply(appid, id, true));
      add.textContent = coll.busy === id && coll.using !== id
        ? t('Saving…')
        : yours ? steamWord('Workshop_Subscriptions_ApplyCollection_AddBtn', 'Add') : t('Subscribe to all');
      add.disabled = !!coll.busy || !count;
      acts.append(add);
      if (yours) {
        const only = button('se-ov-pick', '', () => {
          coll.using = coll.using === id ? '' : id;
          ns.sync();
        });
        only.textContent = t('Use only these');
        only.disabled = !!coll.busy || !count;
        only.setAttribute('aria-expanded', String(coll.using === id));
        acts.append(only);
      }
      const page = button('se-ov-tool', t('Workshop page'), () => w.openFile(id));
      page.append(icon('external'));
      acts.append(page);
      top.append(acts);
      node.append(top);
      if (coll.using === id) node.append(confirmOf(appid, file, have));
      if (coll.failed === id) node.append(el('p', 'se-ov-ws-error', t('Steam couldn’t change your subscriptions. Try again.')));
      return node;
    };

    const collectionsPane = (appid) => {
      const have = mineIds();
      const yoursAnswer = yourCollections(appid);
      const popularAnswer = popularCollections(appid);
      const match = (file) => !search.shown || titleIn(file).toLocaleLowerCase().includes(search.shown);
      const yours = filesIn(yoursAnswer).filter(match);
      const popular = filesIn(popularAnswer).filter(match);
      const key = [search.shown, !!coll.saving, coll.saving?.length, coll.visibility, coll.using, coll.keepFirst, coll.busy, coll.failed, [...have],
        yoursAnswer === null, yoursAnswer === false, popularAnswer === null, popularAnswer === false, [...yours, ...popular].map((file) => [file.publishedfileid, file.title, file.children?.length])];
      return {
        key,
        list: '.se-ov-ws-colls',
        same: search.shown,
        rows: () => {
          const box = el('div', 'se-ov-ws-colls');
          if (coll.saving) box.append(saveForm(appid));
          else {
            const save = goButton(t('Save your items as a collection'), 'folder-plus', () => startSave([...have]));
            save.disabled = !have.size;
            box.append(save);
          }
          const section = (words, list, answer, none, mineToo) => {
            box.append(heading(words));
            if (list.length) box.append(...list.map((file) => collectionRow(appid, file, have, mineToo)));
            else {
              const why = answer === null ? t('Loading…') : answer === false ? t('Steam didn’t answer') : search.shown ? t('Nothing found') : none;
              box.append(el('p', 'se-ov-ws-quiet', why));
            }
          };
          section(t('Yours'), yours, yoursAnswer, t('You have no collections for this game'), true);
          section(t('Popular'), popular, popularAnswer, t('Nothing here yet'), false);
          return [box];
        },
      };
    };

    return {
      browsePane,
      collectionsPane,
      collectionCount,
      startSave,
      // Before the body's drawn again: the name field goes with it
      redrawn() {
        formKeys?.();
        formKeys = null;
      },
      reset() {
        Object.assign(bview, { order: 'popular', days: 7, tags: [], pick: '', pages: 1 });
        Object.assign(coll, { saving: null, using: '', busy: '', failed: '' });
      },
      closed() {
        formKeys?.();
        formKeys = null;
        answers.clear();
        votes.clear();
        faves.clear();
        Object.assign(coll, { saving: null, using: '', failed: '' });
      },
    };
  };
})(window.__se);
