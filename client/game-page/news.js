/*
 * Game page › the game's news as one carousel on top of the feed: its posts from Steam's events
 * store (partnerEventStore, the store Steam's own event pages read; the feed draws only some of
 * them, and its Featured post only for a while), newest first, a card each (picture, kind and
 * date, title), four to a view, arrows to page. A card opens the post on this page as the feed's
 * posts do (the route's event_to_show); "View all news" clicks Steam's View Latest News. The feed's
 * own copies of those posts (its Featured post, a day's news entries) are hidden
 * (data-se-in-news), and a day left with only news with them. The carousel is a piece of the
 * page's grid (layout.js sizes it).
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { appIdOf, drop, live, own, schedule } = ns;
  const { C, esc, mark, run, unmark } = SE;

  const CONTAINER = `.${C.ColumnContainer_Container}`;
  const SEC = '[data-se-sec="activity"]';
  const FEATURED = `${SEC} .${C.PartnerEventFeatured}`;
  const FEED_NEWS = `${SEC} [data-se-feed-list] > [data-se-kind="news"]`;
  const DAY = `${SEC} :is(.${C.AppActivityDay}, .AppActivityDay)`;
  const VIEW_ALL = `${SEC} :is(.${C.ViewLastNews}, .ViewLastNews)`;
  const ROOT = 'se-news';
  const POSTS = 12;
  // A game's posts are read again after this long (ms)
  const FRESH = 30 * 60 * 1000;

  // A card's word for each of Steam's kinds of event (SE.news.TYPE_KIND)
  const KIND = { updates: 'Update', events: 'Event', streams: 'Live stream', releases: 'Release', sales: 'Sale' };

  live.newsIOs ??= new Map(); // carousel → its ends' observer (Steam keeps the page you left mounted)
  live.newsCache = new Map(); // appid → { at, posts | null (loading) }

  const store = () => SE.global('partnerEventStore');

  function postOf(ev, lang) {
    const title = String(run(() => ev.GetNameWithFallback(lang)) || '').trim();
    if (!title) return null;
    const t = SE.news.publishedAt(ev);
    const date = t ? new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
    return {
      ev,
      title,
      t,
      kind: [KIND[SE.news.TYPE_KIND[Number(ev.type)]] || 'News', date].filter(Boolean).join(' · '),
      picture: run(() => ev.GetImageURL('capsule', lang)) || run(() => ev.GetImageURL('header', lang)) || '',
    };
  }

  // The game's posts, newest first: read once (and again after FRESH), a pass asked for on arrival
  function postsOf(appid) {
    const hit = live.newsCache.get(appid);
    if (hit && Date.now() - hit.at < FRESH) return hit.posts;
    const events = store();
    if (typeof events?.LoadPartnerEventsPageable !== 'function') return null;
    live.newsCache.set(appid, { at: Date.now(), posts: hit?.posts ?? null });
    Promise.resolve(run(() => events.LoadPartnerEventsPageable(undefined, appid, 0, POSTS)))
      .then((list) => {
        const lang = SE.news.language();
        const posts = (list || []).map((ev) => postOf(ev, lang)).filter(Boolean).sort((a, b) => b.t - a.t);
        live.newsCache.set(appid, { at: Date.now(), posts });
        schedule();
      })
      .catch(() => { /* Steam's events store refused: no carousel, the feed keeps its own posts */ });
    return hit?.posts ?? null;
  }

  // A post opened on this page, as the feed's posts open (the route's event_to_show)
  function openPost(ev) {
    const main = SE.mainWindow();
    const location = main?.m_history?.location;
    if (!location?.pathname || typeof main.Navigate !== 'function') return;
    const shown = location.state;
    run(() =>
      main.Navigate(location.pathname, false, false, {
        ...(shown && typeof shown === 'object' ? shown : {}),
        event_to_show: { appid: Number(ev.appid) || undefined, eventid: ev.GID, clanSteamID: ev.clanSteamID },
      })
    );
  }

  // A post's picture; one without (a text-only post) gets the game's hero art, its copies tried in
  // turn (SE.art), so every card keeps its picture
  function cardHtml(post, i, fallback) {
    const art = post.picture
      ? `<img class="${ROOT}-img" src="${esc(post.picture)}" alt="" loading="lazy">`
      : fallback.length
        ? SE.art.tag(fallback, `${ROOT}-img ${ROOT}-img-game`)
        : '';
    const tag = i === 0 ? `<span class="${ROOT}-tag">Latest</span>` : '';
    return (
      `<button type="button" class="${ROOT}-card" data-i="${i}">` +
      `<span class="${ROOT}-art">${art}${tag}</span>` +
      `<span class="${ROOT}-kind">${esc(post.kind)}</span>` +
      `<span class="${ROOT}-title">${esc(post.title)}</span>` +
      '</button>'
    );
  }

  function headHtml(canViewAll) {
    return (
      `<span class="${ROOT}-label">News</span>` +
      (canViewAll ? `<button type="button" class="se-ach-view ${ROOT}-all">View all news</button>` : '') +
      `<button type="button" class="${ROOT}-page" data-dir="-1" aria-label="Previous news"></button>` +
      `<button type="button" class="${ROOT}-page" data-dir="1" aria-label="Next news"></button>`
    );
  }

  function onClick(e) {
    const root = e.currentTarget;
    const page = e.target.closest(`.${ROOT}-page`);
    if (page) {
      const track = root.querySelector(`.${ROOT}-track`);
      // One page: the track's width (a read on a click, not per scroll)
      track.scrollBy({ left: Number(page.dataset.dir) * track.clientWidth, behavior: 'smooth' });
      return;
    }
    if (e.target.closest(`.${ROOT}-all`)) {
      root.closest(CONTAINER)?.querySelector(VIEW_ALL)?.click();
      return;
    }
    const card = e.target.closest(`.${ROOT}-card`);
    const post = card && root.__sePosts?.[Number(card.dataset.i)];
    if (post) openPost(post.ev);
  }

  // The arrows go dim at either end: an IntersectionObserver on the first and last cards (a lone
  // card is both)
  function watchEnds(root) {
    live.newsIOs.get(root)?.disconnect();
    const track = root.querySelector(`.${ROOT}-track`);
    const cards = track.children;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        for (const [dir, card] of [['-1', cards[0]], ['1', cards[cards.length - 1]]]) {
          if (entry.target !== card) continue;
          root.querySelector(`.${ROOT}-page[data-dir="${dir}"]`)?.toggleAttribute('disabled', entry.intersectionRatio > 0.95);
        }
      }
    }, { root: track, threshold: [0.95] });
    live.newsIOs.set(root, io);
    io.observe(cards[0]);
    if (cards.length > 1) io.observe(cards[cards.length - 1]);
  }

  // The feed's own copies of the posts (its Featured post, its days' news) hidden while the
  // carousel shows; a day left with only news goes with them
  function hideFeedNews(container, on) {
    for (const el of container.querySelectorAll(`${FEATURED}, ${FEED_NEWS}`)) {
      if (on) mark(el, 'data-se-in-news');
      else unmark(el, 'data-se-in-news');
    }
    for (const day of container.querySelectorAll(DAY)) {
      const entries = day.querySelectorAll('[data-se-feed-list] > [data-se-kind]');
      const onlyNews = on && entries.length > 0 && [...entries].every((el) => el.hasAttribute('data-se-in-news'));
      if (onlyNews) mark(day, 'data-se-news-day');
      else unmark(day, 'data-se-news-day');
    }
  }

  function placeNews() {
    for (const container of document.querySelectorAll(CONTAINER)) placeNewsIn(container);
    for (const [root, io] of live.newsIOs) {
      if (root.isConnected) continue;
      io.disconnect();
      live.newsIOs.delete(root);
    }
  }

  function placeNewsIn(container) {
    let root = container.querySelector(`:scope > .${ROOT}`);
    const appid = container.querySelector(SEC) ? Number(appIdOf(container)) : 0;
    const posts = appid ? postsOf(appid) : null;
    if (!posts?.length) {
      drop(root);
      hideFeedNews(container, false);
      return;
    }
    hideFeedNews(container, true);
    if (!root) {
      root = own('section', ROOT);
      root.setAttribute('aria-label', 'News');
      root.innerHTML = `<div class="${ROOT}-head"></div><div class="${ROOT}-track"></div>`;
      root.addEventListener('click', onClick);
      // A game art copy that fails moves on to the next (SE.art); load and error don't bubble
      root.addEventListener('error', SE.art.onError, true);
      root.addEventListener('load', SE.art.onLoad, true);
    }
    root.__sePosts = posts;
    const head = headHtml(Boolean(container.querySelector(VIEW_ALL)));
    const fallback = SE.run(() => SE.heroURLs(appid)) || [];
    const cards = posts.map((post, i) => cardHtml(post, i, fallback)).join('');
    const redrawn = root.__seHead !== head || root.__seCards !== cards;
    if (root.__seHead !== head) {
      root.__seHead = head;
      root.firstChild.innerHTML = head;
    }
    if (root.__seCards !== cards) {
      root.__seCards = cards;
      root.lastChild.innerHTML = cards;
    }
    // New arrows too: the last ones' disabled state went with them
    if (redrawn) watchEnds(root);
    if (root.parentElement !== container) container.append(root);
  }

  Object.assign(ns, { placeNews });
})(window.__se);
