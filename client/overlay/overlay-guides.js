/*
 * Part of the overlay's cards (overlay-cards.js): the Guides card, in place of Steam's Guides button,
 * whose window is Steam's guides page in a browser (styles overlay-guides.css). It lives in the
 * overlay's own page, which never has the keys: its search field takes them through a window of our
 * own (overlay-keys.js `catchKeys`).
 *
 * The list: the game's top guides this week, the newest and your favorites, beside the one you read
 * last. Kept on screen, the open section stays over the game in a window of our own, beside the card
 * (overlay-window.js `ownPanel`); its search finds the open guide's sections, then the game's other guides. A guide is read here a section at a time, from its Community page, which the Steam Enhanced
 * Companion plugin fetches (GetGuide): those pages send no CORS header to Steam's windows. Without the
 * plugin the Guides button opens Steam's own window (overlay-cards.js); a guide opened here anyway (from
 * Game Overview), or whose page won't load, offers its page on the web. The guide and your place in it are
 * kept with Game Overview's memory of the game (overlay-overview.js, which lends its guide parts).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const PLUGIN = 'steam-enhanced-companion';
  const LIST = 20;
  const FAVORITES_SHOWN = 30;
  const SIDE_FAVORITES = 4;
  const KEEP = 4; // guides read this session, kept parsed
  const AGAIN_MS = 10000; // a refused plugin call is asked again after this
  // EPublishedFileQueryType: ranked by votes, by publication date, by trend over `days`
  const BY_VOTE = 0;
  const BY_DATE = 1;
  const BY_TREND = 3;
  const BY_TEXT = 12; // ranked by text search
  const TYPED_MS = 400; // a search waits for the words to rest
  const TYPED_MIN = 2;
  const FAVORITES = 2; // Steam's list of your favorite files (a subscription list's type)
  const WEB_GUIDE = 9; // EWorkshopFileType
  const HOUR_S = 3600;
  const DAY_S = 86400;
  const CLOSED = 0; // EWindowVisibility
  const PANEL_W = 380;
  const PANEL_MIN_H = 48; // where its height starts, before it's fitted (at most 480px: overlay-guides.css)
  const PANEL_EDGE = 24; // where it starts out, from the screen's corner
  const KEPT_KEY = 'se-ov-guides-kept';
  // The theme's base styles, the cards' (the opacity slider), their windows' (the search field) and
  // this card's, for the panel's window
  const PANEL_SHEETS = /^(?:core\/|client\/overlay\/overlay-(?:cards|window|guides)\.css$)/;
  const HITS = 8; // sections a search in the panel lists
  const AROUND = 36; // characters shown either side of what it found
  const pageOf = (id) => `https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`;

  /* ---------- A guide's page, read ---------- */

  // What of a guide's markup comes across: its words, their emphasis, lists, tables and pictures
  const TAGS = {
    B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', SUP: 'sup', SUB: 'sub', CODE: 'code',
    PRE: 'pre', BLOCKQUOTE: 'blockquote', P: 'p', DIV: 'div', UL: 'ul', OL: 'ol', LI: 'li',
    TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TR: 'tr', TD: 'td', TH: 'th', BR: 'br', HR: 'hr',
  };
  const DROP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'INPUT', 'FORM', 'BUTTON', 'SELECT', 'TEXTAREA', 'IFRAME', 'OBJECT', 'EMBED', 'SOURCE', 'svg']); // an svg's tagName keeps its case
  const web = (url, secure) => ((secure ? /^https:\/\//i : /^https?:\/\//i).test(url || '') ? url : '');

  // Rebuilt in the card's page from the guide's inert one: no attribute but a picture's or link's address
  const rebuild = (from, into) => {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        into.append(node.data);
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || DROP.has(node.tagName)) continue;
      const kind = node.getAttribute('class') || '';
      if (node.tagName === 'IMG') {
        const src = web(node.getAttribute('src'), true);
        if (!src) continue;
        const img = el('img');
        Object.assign(img, { src, alt: '', loading: 'lazy', decoding: 'async' });
        img.onerror = () => img.remove();
        // In its line: an emoticon at the text's size, a thumbnail at its own
        if (/\bemoticon\b/.test(kind)) img.dataset.size = 'emoticon';
        else if (/\b(?:sizeThumb|inline)\b/.test(kind)) img.dataset.size = 'inline';
        into.append(img);
        continue;
      }
      let out = null;
      const heading = /\bbb_h([1-3])\b/.exec(kind);
      if (node.tagName === 'A') {
        const href = web(node.getAttribute('href'));
        // A picture's link to itself, or nowhere: its words or picture alone
        if (href && !node.querySelector('img')) {
          out = el('a');
          out.href = href;
        }
      } else if (heading) out = el(`h${Number(heading[1]) + 2}`);
      else if (/\bbb_spoiler\b/.test(kind)) out = el('span', 'se-ov-spoiler');
      else if (/\bbb_code\b/.test(kind)) out = el('pre');
      else if (/\bbb_quote\b/.test(kind)) out = el('blockquote');
      else if (TAGS[node.tagName]) out = el(TAGS[node.tagName]);
      if (!out) {
        rebuild(node, into);
        continue;
      }
      into.append(rebuild(node, out));
    }
    return into;
  };
  parts.rebuild = rebuild; // a discussion's posts too (overlay-discussions.js)

  // Rebuilt text's clicks, the card's and its panel's (a discussion's too): a link opens in the overlay's
  // browser, a middle click (auxclick) on one opens nothing, a spoiler shows once pressed
  parts.textClicks = (openPage) => (event) => {
    const link = event.target.closest?.('.se-ov-guides-text a[href]');
    if (link) {
      event.preventDefault();
      if (event.type === 'click') openPage(link.href);
    }
    if (event.type === 'click') event.target.closest?.('.se-ov-spoiler')?.setAttribute('data-shown', '');
  };

  // The companion plugin's page (GetGuide, GetDiscussions; `{ ok, html }`, JSON once or twice over): its
  // HTML, false when it had none to give, null when the call was refused (the plugin off, its bridge not up
  // yet, or no answer in plugin-rpc's time). A bad answer rejects.
  parts.askPlugin = (method, args) => {
    const rpc = window.__sePluginRpc;
    if (!rpc) return Promise.resolve(null);
    return rpc.call(PLUGIN, method, [...args, window.__seI18n?.lang || 'english']).then((answer) => {
      let result = answer;
      for (let i = 0; typeof result === 'string' && i < 2; i++) result = JSON.parse(result);
      return result?.ok && typeof result.html === 'string' ? result.html : false;
    }, () => null);
  };

  const parse = (html) => {
    const page = new DOMParser().parseFromString(html, 'text/html');
    const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() || '';
    const sections = [...page.querySelectorAll('.subSection')]
      .map((node) => ({ title: text(node.querySelector('.subSectionTitle')), body: node.querySelector('.subSectionDesc') }))
      .filter((one) => one.body);
    const intro = page.querySelector('.guideTopDescription');
    if (text(intro)) sections.unshift({ title: t('Introduction'), body: intro });
    if (!sections.length) return null;
    const stars = /(\d)-star/.exec(page.querySelector('.fileRatingDetails img')?.getAttribute('src') || '');
    return {
      by: text(page.querySelector('.guideAuthors')), // in Steam's words: "By …"
      stars: stars ? Number(stars[1]) : 0,
      sections: sections.map((one, i) => ({ title: one.title || t('Section {n}', { n: i + 1 }), body: one.body })),
    };
  };

  parts.guides = (ns, kit) => {
    const { button, icon, kept, draw, overlay } = ns;
    const { favoriteGuides, queryGuides, guidesOf, guideRow, favoriteRow, starsOf, picture, recall, remember, openPage, marked, guideSearch } = kit;

    const appidNow = () => Number(run(() => overlay().appid)) || 0;
    const nowS = () => Math.floor(Date.now() / 1000);

    /* ---------- Guides read here ---------- */

    // id → the parsed guide, or { failed }: 'plugin' (no companion), 'page' (`again`: refused, asked again)
    const read = new Map();
    const asking = new Set();
    let again = 0;
    const fetchGuide = (id) => {
      if (read.has(id) || asking.has(id)) return;
      asking.add(id);
      const finish = (doc) => {
        asking.delete(id);
        if (read.size >= KEEP) read.delete(read.keys().next().value);
        read.set(id, doc);
        ns.sync();
      };
      // Refused with the plugin there or not known yet (its bridge not up at the game's start, or no answer
      // in time): not for the session, asked again shortly
      const refused = () => {
        if (ns.leftToSteam(card.window)) return finish({ failed: 'plugin' });
        finish({ failed: 'page', again: true });
        clearTimeout(again);
        again = setTimeout(() => {
          for (const [key, doc] of read) if (doc.again) read.delete(key);
          ns.sync();
        }, AGAIN_MS);
      };
      parts.askPlugin('GetGuide', [String(id)]).then((html) => {
        if (html === null) refused();
        else finish((html !== false && parse(html)) || { failed: 'page' });
      }).catch((err) => {
        SE.debug.note(err, 'guide');
        finish({ failed: 'page' });
      });
    };

    /* ---------- State ---------- */

    const view = { tab: 'top', reading: false };
    const search = { query: '', state: '', list: [], total: 0, wait: 0 };
    const searchPage = () => openPage(`https://steamcommunity.com/app/${appidNow()}/guides/?searchText=${encodeURIComponent(search.query)}`);
    const typed = guideSearch(search, LIST, appidNow);
    // Top's period, as Steam's guides page has it; 0: all time
    const PERIODS = [
      [1, t('Today')], [7, t('This week')], [30, t('This month')], [90, t('Last 3 months')],
      [180, t('Last 6 months')], [365, t('This year')], [0, t('All time')],
    ];
    const daysOf = (appid) => recall(appid).guideDays ?? 7;
    // Top and Newest as Steam asks them, `page` from 1
    const ORDERS = {
      top: (days) => (ask) => {
        ask.set_query_type(days ? BY_TREND : BY_VOTE);
        if (days) ask.set_days(days);
        ask.set_cache_max_age_seconds(DAY_S);
      },
      newest: () => (ask) => {
        ask.set_query_type(BY_DATE);
        ask.set_cache_max_age_seconds(HOUR_S);
      },
    };
    const topGuides = (appid, days) => kept(`guides top ${appid} ${days}`, DAY_S, () => queryGuides(appid, LIST, ORDERS.top(days)));
    // Show more: the pages after the first, by `tab appid days` → { answers, asking }
    const more = new Map();
    const moreOf = (tab, appid, days) => {
      const name = `${tab} ${appid} ${tab === 'top' ? days : ''}`;
      if (!more.has(name)) more.set(name, { answers: [], asking: false });
      return more.get(name);
    };
    const askMore = async (tab, appid, days) => {
      const one = moreOf(tab, appid, days);
      if (one.asking) return;
      one.asking = true;
      ns.sync();
      const answer = await queryGuides(appid, LIST, (ask) => {
        ORDERS[tab](days)(ask);
        ask.set_page(one.answers.length + 2);
      }).catch(() => null);
      one.asking = false;
      if (answer) one.answers.push(answer);
      ns.sync();
    };

    /* ---------- Favorites ---------- */

    const faved = new Map(); // guide id → in your favorites, as last asked or set here
    const askingFavorite = new Set();
    const askFavorite = (appid, id) => {
      if (askingFavorite.has(id)) return;
      askingFavorite.add(id);
      kept(`guide favorite ${id}`, 600, () => SE.steamService('AreFilesInSubscriptionList', 'CPublishedFile_AreFilesInSubscriptionList_Request', (ask) => {
        ask.set_appid(appid);
        ask.set_publishedfileids([id]);
        ask.set_listtype(FAVORITES);
        ask.set_workshopfiletype(WEB_GUIDE);
      }).then((answer) => !!answer.files?.[0]?.inlist)).then((on) => {
        askingFavorite.delete(id);
        if (typeof on !== 'boolean' || faved.has(id)) return; // failed: no heart drawn
        faved.set(id, on);
        ns.sync();
      });
    };
    // As Steam's own guide view does it
    const setFavorite = async (appid, id, on) => {
      faved.set(id, on);
      ns.sync();
      try {
        await SE.steamService(on ? 'Subscribe' : 'Unsubscribe', on ? 'CPublishedFile_Subscribe_Request' : 'CPublishedFile_Unsubscribe_Request', (ask) => {
          ask.set_publishedfileid(id);
          ask.set_list_type(FAVORITES);
          ask.set_appid(appid);
        });
        for (const name of [`guides favorites ${appid}`, `favorites ${appid}`, `guide favorite ${id}`]) ns.forget(name);
      } catch (err) {
        SE.debug.note(err, 'favorite guide');
        faved.set(id, !on);
      }
      ns.sync();
    };
    const current = () => recall(appidNow()).guide || null;
    const goTo = (section) => {
      const guide = current();
      if (!guide) return;
      remember(appidNow(), { guide: { ...guide, section, furthest: Math.max(guide.furthest || 0, section), at: nowS() } });
      ns.sync();
    };

    // Any guide's row, here or in Game Overview, opens here
    const openGuide = (guide) => {
      const appid = appidNow();
      const was = recall(appid).guide;
      const same = was?.id === guide.id;
      remember(appid, {
        guide: {
          id: guide.id,
          title: guide.title || (same && was.title) || '',
          art: guide.art || (same && was.art) || '',
          stars: guide.stars ?? (same && was.stars) ?? 0,
          changed: guide.changed || (same && was.changed) || 0,
          section: (same && was.section) || 0,
          furthest: (same && was.furthest) || 0,
          sections: (same && was.sections) || 0,
          sectionTitle: (same && was.sectionTitle) || '',
          at: nowS(),
        },
      });
      if (read.get(guide.id)?.failed) read.delete(guide.id); // asked again
      fetchGuide(guide.id);
      view.reading = true;
      if (ns.isOpen(card)) ns.sync();
      else ns.show(card);
    };

    /* ---------- The list ---------- */

    const meter = (done) => {
      const bar = el('span', 'se-ov-meter');
      bar.style.setProperty('--se-ov-done', SE.percent(done, 1));
      return bar;
    };
    const lastRead = (guide) => {
      const doc = read.get(guide.id);
      const count = doc?.sections?.length || guide.sections || 0;
      const node = button('se-ov-guides-last', guide.title, () => openGuide(guide));
      const words = el('span', 'se-ov-row-text');
      const at = (guide.section || 0) + 1;
      const where = count ? t('{at} of {n}', { at, n: count }) : t('Opened {when}', { when: SE.ago(guide.at) });
      words.append(el('b', null, guide.title), el('span', null, guide.sectionTitle && count ? `${guide.sectionTitle} · ${where}` : where));
      node.append(el('span', 'se-ov-guides-eyebrow', t('Continue reading')), picture([guide.art]), words);
      if (count) node.append(meter(at / count));
      return node;
    };

    const TABS = [
      { id: 'top', name: t('Top'), of: (data) => data.top },
      { id: 'newest', name: t('Newest'), of: (data) => data.newest },
      { id: 'favorites', name: t('Favorites'), of: (data) => data.favorites },
    ];
    // What a search found, in the list's place
    const resultsView = () => {
      const { query, state, list, total } = search;
      const main = el('div', 'se-ov-guides-main');
      if (state === 'asking') main.append(el('p', 'se-ov-empty', t('Loading…')));
      else if (state === 'failed') {
        const failed = el('div', 'se-ov-failed');
        const browse = button('se-ov-pick', '', searchPage);
        browse.append(icon('external'), el('span', null, t('Search in the browser')));
        failed.append(el('p', 'se-ov-empty', t('Steam didn’t answer')), browse);
        main.append(failed);
      } else if (!list.length) main.append(el('p', 'se-ov-empty', t('Nothing found')));
      else {
        const head = el('p', 'se-ov-guides-head');
        head.append(el('b', null, t('Results')), el('span', null, t('{n} for “{query}”', { n: total.toLocaleString(), query })));
        const rows = el('div', 'se-ov-guides-rows');
        rows.append(...list.map((one) => guideRow(one, query)));
        main.append(head, rows);
      }
      return [main];
    };
    const listView = (data, c, appid) => {
      if (search.query) return resultsView();
      const guide = current();
      const favorites = guidesOf(data.favorites);
      // Beside the list only while a guide is being read (your favorites have their tab)
      const side = el('div', 'se-ov-guides-side');
      if (guide) side.append(lastRead(guide));
      if (guide && favorites.length) {
        const head = el('p', 'se-ov-guides-head');
        head.append(icon('heart'), el('b', null, t('Favorite guides')), el('span', null, favorites.length.toLocaleString()));
        side.append(head, ...favorites.slice(0, SIDE_FAVORITES).map(favoriteRow));
      }
      const shown = TABS.filter((tab) => tab.id !== 'favorites' || favorites.length);
      if (!shown.some((tab) => tab.id === view.tab)) view.tab = 'top';
      const tabs = el('div', 'se-seg');
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', t('Guides'));
      for (const tab of shown) {
        const node = button('', '', () => {
          view.tab = tab.id;
          ns.sync();
        });
        node.setAttribute('aria-pressed', String(tab.id === view.tab));
        node.append(tab.name);
        const total = tab.id === 'favorites' ? favorites.length : data[tab.id]?.total;
        if (total) node.append(el('b', null, total.toLocaleString()));
        tabs.append(node);
      }
      const bar = el('div', 'se-ov-guides-bar');
      bar.append(tabs);
      if (view.tab === 'top') bar.append(c.period);
      const rows = el('div', 'se-ov-guides-rows');
      const first = TABS.find((tab) => tab.id === view.tab).of(data);
      const extra = ORDERS[view.tab] ? moreOf(view.tab, appid, daysOf(appid)) : null;
      const seen = new Set();
      const list = [first, ...(extra?.answers || [])].flatMap(guidesOf).filter((one) => !seen.has(one.id) && seen.add(one.id));
      rows.append(...(list.length ? list.map((one) => guideRow(one)) : [el('p', 'se-ov-empty', t('Nothing here yet'))]));
      // The rest of Steam's list, a page at a time; a page that came back empty ends it
      const total = Number(first?.total) || 0;
      if (extra && list.length && list.length < total && extra.answers.at(-1)?.publishedfiledetails?.length !== 0) {
        const next = button('se-ov-pick se-ov-guides-more', '', () => askMore(view.tab, appid, daysOf(appid)));
        next.disabled = extra.asking;
        next.textContent = extra.asking ? t('Loading…') : t('Show more');
        rows.append(next);
      }
      const main = el('div', 'se-ov-guides-main');
      main.append(bar, rows);
      return side.childElementCount ? [side, main] : [main];
    };

    /* ---------- Reading ---------- */

    const failedView = (guide, why) => {
      const node = el('div', 'se-ov-failed');
      const go = button('se-ov-pick', '', () => openPage(pageOf(guide.id)));
      go.append(icon('external'), el('span', null, t('Open on the web')));
      node.append(
        el('b', null, t('This guide can’t be shown here')),
        el('p', null, why === 'plugin'
          ? t('Reading guides in the overlay needs the Steam Enhanced Companion plugin.')
          : t('Its page didn’t load. It’s still there on the Steam Community.')),
        go,
      );
      return [node];
    };
    const sectionButton = (doc, guide, i) => {
      const at = guide.section || 0;
      const node = button('se-ov-guides-toc', '', () => goTo(i));
      if (i === at) node.setAttribute('aria-current', 'true');
      else if (i <= (guide.furthest || 0)) node.dataset.read = '';
      node.append(el('span', null, String(i + 1)), el('b', null, doc.sections[i].title), icon('check'));
      return node;
    };
    const step = (label, title, to, side) => {
      const node = button(`se-ov-guides-step${side ? ' se-ov-guides-next' : ''}`, '', () => goTo(to));
      const words = el('span');
      words.append(el('small', null, label), el('b', null, title));
      node.append(icon('chevron'), words);
      return node;
    };
    const readView = (doc, guide) => {
      const at = Math.min(guide.section || 0, doc.sections.length - 1);
      const rail = el('nav', 'se-ov-guides-rail');
      rail.setAttribute('aria-label', t('Contents'));
      rail.append(el('p', 'se-ov-guides-eyebrow', t('Contents')), ...doc.sections.map((_, i) => sectionButton(doc, guide, i)));
      const article = el('article', 'se-ov-guides-page');
      const section = doc.sections[at];
      article.append(
        el('p', 'se-ov-guides-eyebrow', t('Section {at} of {n}', { at: at + 1, n: doc.sections.length })),
        el('h3', 'se-ov-guides-title', section.title),
        rebuild(section.body, el('div', 'se-ov-guides-text')),
      );
      const foot = el('div', 'se-ov-guides-foot');
      if (at > 0) foot.append(step(t('Previous'), doc.sections[at - 1].title, at - 1, false));
      if (at < doc.sections.length - 1) foot.append(step(t('Next'), doc.sections[at + 1].title, at + 1, true));
      article.append(foot);
      return [rail, article];
    };

    /* ---------- Kept on screen: a window of our own ---------- */

    const opacity = () => run(() => overlay().GetPinnedWindowOpacity('Guides')) || 1;
    let onScreen = run(() => localStorage.getItem(KEPT_KEY)) === '1';
    const own = parts.ownPanel(ns, {
      name: 'SteamEnhancedGuide',
      window: 'Guides', // Steam's, whose opacity setting is the panel's
      own: 'se-ov-guide-own',
      box: 'se-ov-guide-panel',
      sheets: PANEL_SHEETS,
      placeKey: 'se-ov-guide-place',
      width: PANEL_W,
      height: PANEL_MIN_H,
      start: (scale) => [(screenX + innerWidth - PANEL_W - PANEL_EDGE) * scale, (screenY + PANEL_EDGE) * scale],
      fit: true,
    });
    // The overlay's shortcut, as Steam's own toolbar writes it ("(undefined)" before it loads)
    const overlayKey = () => {
      const keys = document.querySelector(`.${SE.C.KBShortcut}`)?.textContent.replace(/[()]/g, '').trim();
      return keys && keys !== 'undefined' ? keys : '';
    };
    // How see-through it is over the game, on its slider (the window is given it by ownPanel)
    const seeThrough = () => {
      const value = Math.round(opacity() * 100);
      ns.setSlider(panel.see, value);
      SE.setText(panel.seeText, `${value}%`);
    };
    // Searching the open guide, in the panel: the sections that mention it, a line of each
    const sectionText = (section) => (section.text ??= section.body.textContent.replace(/\s+/g, ' ').trim());
    const hitsOf = (doc, query) => {
      const want = query.toLocaleLowerCase();
      const hits = [];
      for (const [i, section] of doc.sections.entries()) {
        const text = sectionText(section);
        const at = text.toLocaleLowerCase().indexOf(want);
        if (at < 0 && !section.title.toLocaleLowerCase().includes(want)) continue;
        const from = Math.max(0, at - AROUND);
        const to = at + want.length + AROUND;
        const line = at < 0 ? '' : `${from ? '…' : ''}${text.slice(from, to)}${to < text.length ? '…' : ''}`;
        hits.push({ i, title: section.title, line });
        if (hits.length === HITS) break;
      }
      return hits;
    };
    const fillBody = () => {
      const { body, doc, at, query } = panel;
      if (query.trim().length < 2) {
        body.replaceChildren(
          el('h3', 'se-ov-guide-panel-title', doc.sections[at].title),
          rebuild(doc.sections[at].body, el('div', 'se-ov-guides-text se-ov-guide-panel-text')),
        );
        return;
      }
      const hits = hitsOf(doc, query.trim());
      body.replaceChildren(...(hits.length ? hits.map((hit) => {
        const node = button('se-ov-guide-panel-hit', '', () => {
          panel.query = panel.field.input.value = '';
          goTo(hit.i);
        });
        node.append(el('span', null, String(hit.i + 1)), marked('b', hit.title, query.trim()));
        if (hit.line) node.append(marked('small', hit.line, query.trim()));
        return node;
      }) : [el('p', 'se-ov-guide-panel-foot', t('Nothing found in this guide'))]), ...othersView(query.trim()));
    };
    // The game's other guides that match, asked of Steam once the words rest; one opens in the panel
    const othersView = (query) => {
      const others = panel.others;
      if (others.query !== query) return [];
      const list = others.list.filter((guide) => guide.id !== current()?.id);
      if (others.state === 'found' && !list.length) return [];
      const label = el('p', 'se-ov-guide-panel-label', t('Other guides'));
      if (others.state !== 'found') return [label, el('p', 'se-ov-guide-panel-foot', others.state === 'failed' ? t('Steam couldn’t search the guides') : t('Searching…'))];
      return [label, ...list.map((guide) => {
        const node = button('se-ov-guide-panel-hit se-ov-guide-panel-other', '', () => {
          panel.query = panel.field.input.value = '';
          openGuide(guide);
        });
        node.append(marked('b', guide.title, query));
        return node;
      })];
    };
    const askOthers = (text) => {
      const others = panel.others;
      clearTimeout(others.wait);
      const query = text.trim().length < TYPED_MIN ? '' : text.trim();
      if (query === others.query) return;
      Object.assign(others, { query, state: query ? 'asking' : '', list: [] });
      if (!query) return;
      const appid = appidNow();
      others.wait = setTimeout(async () => {
        let change;
        try {
          const answer = await queryGuides(appid, LIST, (ask) => {
            ask.set_query_type(BY_TEXT);
            ask.set_search_text(query);
          });
          change = { state: 'found', list: guidesOf(answer) };
        } catch (err) {
          SE.debug.note(err, 'guide search');
          change = { state: 'failed' };
        }
        if (panel?.others !== others || others.query !== query || appidNow() !== appid) return; // typed on since
        Object.assign(others, change);
        if (panel.body) fillBody();
      }, TYPED_MS);
    };
    const letGoOthers = () => {
      clearTimeout(panel?.others.wait);
    };
    const panelView = (guide, doc, active) => {
      const head = el('div', 'se-ov-guide-panel-head');
      if (!doc || doc.failed || !doc.sections) {
        head.append(el('span', null, guide.title));
        return [head, el('p', 'se-ov-guide-panel-foot', doc ? t('This guide can’t be shown here') : t('Loading…'))];
      }
      const count = doc.sections.length;
      const at = Math.min(guide.section || 0, count - 1);
      const turn = (label, to, className) => {
        const node = button(`se-ov-tool ${className}`, label, () => goTo(to));
        node.disabled = to < 0 || to >= count;
        node.append(icon('chevron'));
        return node;
      };
      head.append(
        el('b', null, t('{at} of {n}', { at: at + 1, n: count })), el('span', null, guide.title),
        turn(t('Previous'), at - 1, 'se-ov-guide-panel-back'), turn(t('Next'), at + 1, 'se-ov-guide-panel-next'),
      );
      const key = overlayKey();
      if (!active) {
        panel.query = panel.field.input.value = '';
        askOthers('');
      }
      Object.assign(panel, { body: el('div', 'se-ov-guide-panel-body'), doc, at });
      fillBody();
      // Its controls while the overlay is open, the only time it takes a click or the keys
      return active ? [head, panel.field.node, panel.body, panel.look] : [
        head, panel.body,
        el('p', 'se-ov-guide-panel-foot', key ? `${t('Turn the page from the overlay')} · ${key}` : t('Turn the page from the overlay')),
      ];
    };

    let panel = null; // { node, key, look, see, seeText, field, query, body, others }
    // The open section, as big as it is up to its cap (the window fits it, ownPanel)
    const keepPanel = (on) => {
      const ov = overlay();
      // Steam's own, left open or kept from before: the card is what Guides opens now, unless it's left to Steam (no companion plugin)
      if (!ns.leftToSteam(card.window) && run(() => ov.BWindowVisible(card.window))) {
        run(() => ov.SetWindowPinned(card.window, false));
        run(() => ov.SetWindowVisibility(card.window, CLOSED));
      }
      const guide = current();
      const node = own.follow(on && onScreen && !!guide);
      if (!node) {
        letGoOthers();
        panel = null;
        return;
      }
      if (panel?.node !== node) {
        for (const type of ['click', 'auxclick']) node.addEventListener(type, onClick);
        const see = ns.slider('', t('Opacity'), 10, 100, (value) => {
          run(() => overlay().SetPinnedWindowOpacity(card.window, value / 100));
          ns.sync();
        });
        const seeText = el('span', 'se-ov-card-count');
        const look = el('div', 'se-ov-look se-ov-guide-panel-look');
        look.append(el('span', 'se-ov-look-name', see.title), see, seeText);
        const field = parts.searchField(ns, t('Search guides'), (query) => {
          panel.query = query;
          askOthers(query);
          if (panel.body) fillBody();
        }, { bare: true });
        letGoOthers();
        panel = { node, key: '', look, see, seeText, field, query: '', body: null, others: { query: '', state: '', list: [], wait: 0 } };
      }
      const doc = read.get(guide.id);
      if (!doc) fetchGuide(guide.id);
      const active = !!run(() => overlay().overlay_active);
      seeThrough();
      const key = JSON.stringify([guide.id, guide.section || 0, doc ? (doc.failed || 'in') : 'asking', overlayKey(), active]);
      if (key === panel.key) return;
      panel.key = key;
      panel.body = null;
      node.replaceChildren(...panelView(guide, doc, active));
    };

    /* ---------- The card ---------- */

    const onClick = parts.textClicks(openPage);

    let closeMenu = () => {}; // the period menu's listener, while the card is up
    let letGo = () => {}; // the search field's key window
    const card = {
      window: 'Guides',
      title: t('Guides'),
      whole: true, // nothing of Steam's is left to open but its browser, which a failed search offers
      tall: true,
      read: openGuide,
      tools(c) {
        const back = button('se-ov-guides-back', '', () => {
          view.reading = false;
          ns.sync();
        });
        back.append(icon('chevron'), el('span', null, t('Guides')));
        const meta = el('span', 'se-ov-guides-meta');
        const field = parts.searchField(ns, t('Search guides'), typed, { bare: true });
        field.input.value = search.query;
        field.input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' && search.state === 'failed') searchPage();
        });
        const find = field.node;
        letGo = parts.catchKeys(field.input); // this page never gets the keys (overlay-keys.js)
        const heart = button('se-ov-tool se-ov-guides-heart', '', () => {
          const guide = current();
          if (guide) setFavorite(appidNow(), guide.id, !faved.get(guide.id));
        });
        heart.append(icon('heart'));
        // The other cards' pin (overlay-window.js): the panel opens beside the card, which stays open
        const pin = button('se-ov-pick se-ov-pin', t('Keep on screen'), () => {
          onScreen = !onScreen;
          run(() => (onScreen ? localStorage.setItem(KEPT_KEY, '1') : localStorage.removeItem(KEPT_KEY)));
          ns.sync();
        });
        pin.append(icon('pin'), el('span', null, t('Keep on screen')));
        const period = el('div', 'se-ov-guides-period');
        const periodMenu = el('div', 'se-ov-menu');
        const periodName = el('span');
        const periodButton = button('se-ov-pick se-ov-sort', '', () => periods.show(periodMenu.hidden));
        periodButton.append(periodName, icon('chevron'));
        const periodItems = PERIODS.map(([days, name]) => {
          const item = button('se-ov-menu-item', '', () => {
            periods.show(false);
            periodButton.focus();
            const appid = appidNow();
            remember(appid, { guideDays: days });
            ns.sync();
            topGuides(appid, days).then((top) => {
              if (c.data) c.data = { ...c.data, top };
              ns.sync();
            });
          });
          item.setAttribute('role', 'menuitemradio');
          item.append(el('span', null, name));
          return { days, item };
        });
        periodMenu.append(...periodItems.map(({ item }) => item));
        period.append(periodButton, periodMenu);
        const periods = parts.menu(document, periodButton, periodMenu, () => periodButton.focus());
        closeMenu = periods.drop;
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        // Beside the heading (and a guide's meta): what's shown, in the overlay's browser (the guide read, else the game's guides)
        const onWeb = button('se-ov-tool se-ov-web', t('Open on the web'), () => {
          const guide = current();
          if (view.reading && guide) openPage(pageOf(guide.id));
          else if (search.query) searchPage();
          else openPage(`https://steamcommunity.com/app/${appidNow()}/guides/`);
        });
        onWeb.append(icon('external'));
        Object.assign(c, { back, meta, find, heart, pin, period, periodName, periodItems });
        for (const type of ['click', 'auxclick']) c.node.addEventListener(type, onClick);
        return [meta, onWeb, find, heart, pin, close];
      },
      closed() {
        closeMenu();
        closeMenu = () => {};
        letGo();
        letGo = () => {};
        clearTimeout(search.wait);
        Object.assign(search, { query: '', state: '' });
      },
      keep: keepPanel,
      destroy() {
        card.closed();
        own.close();
        letGoOthers();
        clearTimeout(again);
        panel = null;
      },
      async load(appid) {
        const [top, newest, favorites] = await Promise.all([
          topGuides(appid, daysOf(appid)),
          kept(`guides newest ${appid}`, HOUR_S, () => queryGuides(appid, LIST, ORDERS.newest())),
          kept(`guides favorites ${appid}`, 600, () => favoriteGuides(appid, FAVORITES_SHOWN)),
        ]);
        return { top, newest, favorites };
      },
      draw(c, appid) {
        const guide = current();
        const reading = view.reading && !!guide;
        const doc = reading ? read.get(guide.id) : null;
        if (reading && !doc) fetchGuide(guide.id); // kept from before, not read yet this session
        // Its heading turns into the guide's name while one is read, Back to the list before it
        const title = c.node.querySelector('.se-ov-card-head h2');
        if (!c.back.isConnected) title.before(c.back);
        SE.setText(title, reading ? guide.title : t('Guides'));
        c.back.hidden = c.meta.hidden = !reading;
        const favorite = reading ? faved.get(guide.id) : undefined;
        if (reading && favorite === undefined) {
          if (guidesOf(c.data.favorites).some((one) => one.id === guide.id)) faved.set(guide.id, true);
          else askFavorite(appid, guide.id);
        }
        c.heart.hidden = favorite === undefined;
        c.pin.hidden = !reading;
        c.pin.setAttribute('aria-pressed', String(onScreen));
        c.heart.setAttribute('aria-pressed', String(!!favorite));
        const heartLabel = favorite ? t('Remove from favorites') : t('Add to favorites');
        c.heart.title = heartLabel;
        c.heart.setAttribute('aria-label', heartLabel);
        const days = daysOf(appid);
        SE.setText(c.periodName, PERIODS.find(([n]) => n === days)?.[1] || '');
        for (const { days: n, item } of c.periodItems) item.setAttribute('aria-checked', String(n === days));
        c.find.hidden = reading;
        c.node.toggleAttribute('data-reading', reading);
        if (reading) {
          const stars = doc?.stars || guide.stars;
          const updated = guide.changed ? t('Updated {when}', { when: SE.ago(guide.changed) }) : '';
          draw(c.meta, [doc?.by, stars, updated], () => [doc?.by, stars && starsOf(stars), updated]
            .filter(Boolean).flatMap((part, i) => (i ? [' · ', part] : [part])).concat('')); // never draw's empty note
        }
        const sections = doc?.sections?.length;
        // Its number of sections and the open one's name, for Continue reading
        const sectionTitle = sections && doc.sections[Math.min(guide.section || 0, sections - 1)].title;
        if (reading && sections && (guide.sections !== sections || guide.sectionTitle !== sectionTitle)) {
          remember(appid, { guide: { ...guide, sections, sectionTitle } });
        }
        const key = reading
          ? ['read', guide.id, guide.section || 0, guide.furthest || 0, doc ? (doc.failed || 'in') : 'asking']
          : ['list', search.query, search.state, search.state === 'found' && [search.total, search.list.map((one) => [one.id, one.title, one.stars])], view.tab, days, guide && [guide.id, guide.section || 0, guide.sectionTitle, SE.ago(guide.at)], c.data.top?.total, c.data.newest?.total,
            ...['top', 'newest'].map((tab) => [moreOf(tab, appid, days).asking, moreOf(tab, appid, days).answers.map((one) => guidesOf(one).map((g) => [g.id, g.title, g.stars]))]),
            ...['top', 'newest', 'favorites'].map((name) => guidesOf(c.data[name]).map((one) => [one.id, one.title, one.stars, SE.ago(one.changed)]))];
        const was = JSON.stringify(c.drawn);
        draw(c.body, key, () => {
          c.body.toggleAttribute('data-reading', reading);
          if (!reading) return listView(c.data, c, appid);
          if (!doc) return [el('p', 'se-ov-empty', t('Loading…'))];
          return doc.failed ? failedView(guide, doc.failed) : readView(doc, guide);
        });
        // A new section starts at its top
        if (reading && was !== JSON.stringify(key)) c.body.querySelector('.se-ov-guides-page')?.scrollTo(0, 0);
        c.drawn = key;
      },
    };
    return card;
  };
})(window.__se);
