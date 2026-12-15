/*
 * Part of the overlay's cards (overlay-cards.js): the Discussions card, in place of Steam's
 * Discussions button, whose window is the game's discussions page in a browser (styles
 * overlay-discussions.css).
 *
 * The game's forums stay down the side; beside them a forum's topics, or the topic you opened with
 * its replies a page at a time and a field to reply in. Steam's client has no call that lists a
 * game's discussions, so the pages are read from the Community, signed out, by the Steam Enhanced
 * Companion plugin (GetDiscussions): those pages send no CORS header to Steam's windows. A reply is
 * posted signed in, as Steam's own comment threads post (Community.PostCommentToThread). Without the
 * plugin the Discussions button opens Steam's own window (overlay-cards.js); a page that won't load
 * offers itself on the web. The card's fields take the
 * keys through windows of our own (overlay-keys.js `catchKeys`).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const PLUGIN = 'steam-enhanced-companion';
  const FORUM_TOPIC = 7; // ECommentThreadType
  const FRESH_S = 60; // a page read longer ago than this is read again while it's shown
  const KEEP = 24; // pages kept read
  const TYPED_MS = 400; // a search waits for the words to rest
  const TYPED_MIN = 2;
  // A forum's place on the Community: a numbered one under discussions/, Trading, the events' comments
  // and the Workshop's apart (the Workshop's outside the game's pages, the game named in its query)
  const PLACES = { trading: 'tradingforum', events: 'eventcomments' };
  const WORKSHOP = 'workshop/discussions/18446744073709551615';
  // → [, number, trading, events, topic]; none of the first three: the Workshop's. Leftmost first, so the Workshop's
  // own discussions/ isn't taken for a numbered forum
  const FORUM_OF = /\/(?:workshop\/discussions\/\d+|discussions\/(\d+)|(tradingforum)|(eventcomments))\/(\d*)/;
  const forumOf = (match) => match[1] ?? (match[2] ? 'trading' : match[3] ? 'events' : 'workshop');
  const webOf = (appid, forum, topic) => {
    const tail = topic ? `${topic}/` : '';
    return forum === 'workshop' ? `https://steamcommunity.com/${WORKSHOP}/${tail}?appid=${appid}`
      : `https://steamcommunity.com/app/${appid}/${PLACES[forum] || `discussions/${forum || 0}`}/${tail}`;
  };

  /* ---------- The Community's pages, read ---------- */

  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() || '';
  const count = (node) => Number(text(node).replace(/\D/g, '')) || 0;
  // A search's "Showing 1-10 of 18,567 entries", beside its page links: its last number
  const lastNumber = (node) => Number((/(\d[\d.,\s\u00a0]*)\D*$/.exec(text(node)) || [])[1]?.replace(/\D/g, '')) || 0;
  const stamp = (node) => Number(node?.getAttribute('data-timestamp')) || 0;
  // A number in the page's own setup script: `"name":value`, quoted or in an escaped JSON string
  const field = (script, name) => new RegExp(`\\\\?\x22${name}\\\\?\x22:\\\\?\x22?(\\d+)`).exec(script)?.[1] || '';

  const topicOf = (row) => {
    const place = FORUM_OF.exec(row.querySelector('.forum_topic_overlay')?.getAttribute('href') || '');
    const forum = place?.[4] ? forumOf(place) : '0';
    const result = row.closest('.post_searchresult');
    return {
      id: row.getAttribute('data-gidforumtopic'),
      forum,
      title: text(row.querySelector('.forum_topic_name')),
      by: text(row.querySelector('.forum_topic_op')) || text(result?.querySelector('.searchresult_author .whiteLink')),
      replies: count(row.querySelector('.forum_topic_reply_count')),
      last: stamp(row.querySelector('.forum_topic_lastpost')) || stamp(result?.querySelector('.searchresult_timestamp')),
      sticky: row.classList.contains('sticky'),
      locked: row.classList.contains('locked'),
      answered: !!row.querySelector('.forum_topic_answer'),
    };
  };

  const parseList = (page, appid) => {
    const forums = [...page.querySelectorAll('.forum_list .rightbox_list_option')].map((option) => {
      const link = option.querySelector('.forum_list_name a');
      const href = link?.getAttribute('href') || '';
      const place = (href.includes(`/app/${appid}/`) || href.endsWith(`?appid=${appid}`)) && FORUM_OF.exec(href);
      return place && !place[4] && { id: forumOf(place), name: text(link), topics: count(option.querySelector('.forum_list_postcount')) };
    }).filter(Boolean);
    const setup = [...page.scripts].map((node) => node.textContent).find((code) => code.includes('InitializeForum')) || '';
    const topics = [...page.querySelectorAll('.forum_topic[data-gidforumtopic]')].map(topicOf);
    const total = Number(field(setup, 'total_count')) || lastNumber(page.querySelector('.pagelink')?.parentElement?.parentElement) || topics.length;
    return { forums, topics, total, size: Number(field(setup, 'pagesize')) || topics.length || 1 };
  };

  const postOf = (node, { author, avatar, body }) => ({
    id: (node.id || '').replace(/\D/g, ''),
    name: text(node.querySelector(author)),
    account: node.querySelector(author)?.getAttribute('data-miniprofile') || '',
    avatar: node.querySelector(avatar)?.getAttribute('src') || '',
    at: stamp(node.querySelector('[data-timestamp]')),
    body: node.querySelector(body),
  });
  const parseTopic = (page) => {
    const setup = [...page.scripts].map((node) => node.textContent).find((code) => code.includes('InitializeCommentThread')) || '';
    const op = page.querySelector('.forum_op');
    if (!op || !setup) return null;
    return {
      title: text(op.querySelector('.topic')),
      op: postOf(op, { author: '.forum_op_author', avatar: '.forum_op_avatar img', body: '.content' }),
      replies: [...page.querySelectorAll('.commentthread_comment')]
        .map((node) => postOf(node, { author: '.commentthread_author_link', avatar: '.commentthread_comment_avatar a img', body: '.commentthread_comment_text' }))
        .filter((post) => post.body),
      starter: field(setup, 'original_poster'),
      owner: field(setup, 'owner'),
      feature: field(setup, 'feature'),
      topic: field(setup, 'feature2'),
      total: Number(field(setup, 'total_count')) || 0,
      size: Number(field(setup, 'pagesize')) || 15,
      canReply: field(setup, 'can_reply') !== '0',
    };
  };

  parts.discussions = (ns) => {
    const { button, icon, draw, overlay } = ns;
    const rebuild = parts.rebuild; // a guide's words, as overlay-guides.js reads them
    const openPage = (url) => run(() => overlay().AddWebPageRequest(url)); // in the overlay's browser

    // [appid, forum, topic, page, query] → { at, doc }: doc the page read, or { failed: 'plugin' | 'page' }
    const read = new Map();
    const asking = new Set();
    const nowS = () => Date.now() / 1000;
    const pageOf = (where) => {
      const key = JSON.stringify(where);
      const hit = read.get(key);
      if (hit && (nowS() - hit.at < FRESH_S || asking.has(key))) return hit.doc; // a failed one too, for that long
      if (asking.has(key)) return null;
      asking.add(key);
      const finish = (doc) => {
        asking.delete(key);
        read.delete(key);
        if (read.size >= KEEP) read.delete(read.keys().next().value);
        read.set(key, { at: nowS(), doc });
        ns.sync();
      };
      const rpc = window.__sePluginRpc;
      const [appid, forum, topic, page, query] = where;
      if (!rpc) finish({ failed: 'plugin' });
      else {
        rpc.call(PLUGIN, 'GetDiscussions', [String(appid), forum, topic, String(page), query, window.__seI18n?.lang || 'english']).then(
          (answer) => {
            let result = answer;
            for (let i = 0; typeof result === 'string' && i < 2; i++) result = JSON.parse(result);
            const html = result?.ok && typeof result.html === 'string' && new DOMParser().parseFromString(result.html, 'text/html');
            finish((html && (topic ? parseTopic(html) : parseList(html, appid))) || { failed: 'page' });
          },
          // Millennium refuses a call to a plugin that isn't on, or has no such call
          () => finish({ failed: 'plugin' }),
        ).catch((err) => {
          console.warn('[Steam Enhanced overlay] discussions', err);
          finish({ failed: 'page' });
        });
      }
      return hit?.doc || null; // the last one, while it's read again
    };
    const forget = (appid, topic) => {
      for (const key of [...read.keys()]) if (JSON.parse(key)[0] === appid && (!topic || JSON.parse(key)[2] === topic)) read.delete(key);
    };

    /* ---------- State ---------- */

    // What's shown, for one game at a time
    let view = { appid: 0, forum: '0', page: 1, topic: null, at: 1 };
    const viewFor = (appid) => {
      if (view.appid !== appid) view = { appid, forum: '0', page: 1, topic: null, at: 1 };
      return view;
    };
    const search = { query: '', shown: '', wait: 0 };
    const typed = (words) => {
      clearTimeout(search.wait);
      const query = words.trim().length < TYPED_MIN ? '' : words.trim();
      search.query = query;
      search.wait = setTimeout(() => {
        search.shown = query;
        view.page = 1;
        view.topic = null;
        ns.sync();
      }, query ? TYPED_MS : 0);
    };
    const reply = { state: '', text: '' }; // state: '', 'posting', 'failed'

    const openForum = (id) => {
      Object.assign(view, { forum: id, page: 1, topic: null });
      search.shown = search.query = '';
      if (card.c) card.c.find.input.value = '';
      ns.sync();
    };
    const openTopic = (topic) => {
      Object.assign(view, { topic, at: 1 });
      Object.assign(reply, { state: '', text: '' });
      if (card.c) card.c.replyField.value = '';
      ns.sync();
    };
    const turn = (to) => {
      if (view.topic) view.at = to;
      else view.page = to;
      ns.sync();
    };

    const post = async (doc) => {
      const words = reply.text.trim();
      if (!words || reply.state === 'posting') return;
      reply.state = 'posting';
      ns.sync();
      try {
        await SE.steamService('PostCommentToThread', 'CCommunity_PostCommentToThread_Request', (ask) => {
          ask.set_steamid(doc.owner);
          ask.set_comment_thread_type(FORUM_TOPIC);
          ask.set_gidfeature(doc.feature);
          ask.set_gidfeature2(doc.topic);
          ask.set_text(words);
        });
        Object.assign(reply, { state: '', text: '' });
        if (card.c) card.c.replyField.value = '';
        // Your reply, on its last page
        forget(view.appid, doc.topic);
        if (view.topic?.id === doc.topic) {
          view.topic = { ...view.topic, replies: doc.total + 1 };
          view.at = Math.ceil((doc.total + 1) / doc.size);
        }
      } catch (err) {
        console.warn('[Steam Enhanced overlay] discussion reply', err);
        reply.state = 'failed';
      }
      ns.sync();
    };

    /* ---------- Parts ---------- */

    const pager = (at, pages) => {
      const node = el('div', 'se-ov-disc-pager');
      if (pages < 2) return node;
      const step = (label, to, className) => {
        const go = button(`se-ov-tool ${className}`, label, () => turn(to));
        go.disabled = to < 1 || to > pages;
        go.append(icon('chevron'));
        return go;
      };
      node.append(
        step(t('Previous page'), at - 1, 'se-ov-disc-back'),
        el('span', null, t('Page {at} of {n}', { at: at.toLocaleString(), n: pages.toLocaleString() })),
        step(t('Next page'), at + 1, 'se-ov-disc-next'),
      );
      return node;
    };

    const failedView = (why, url) => {
      const node = el('div', 'se-ov-failed');
      const go = button('se-ov-pick', '', () => openPage(url));
      go.append(icon('external'), el('span', null, t('Open on the web')));
      node.append(
        el('b', null, t('Discussions can’t be shown here')),
        el('p', null, why === 'plugin'
          ? t('Reading discussions in the overlay needs the Steam Enhanced Companion plugin.')
          : t('The page didn’t load. It’s still there on the Steam Community.')),
        go,
      );
      return node;
    };

    const forumRail = (forums) => {
      const rail = el('nav', 'se-ov-disc-rail');
      rail.setAttribute('aria-label', t('Forums'));
      rail.append(el('p', 'se-ov-disc-eyebrow', t('Forums')), ...forums.map((forum) => {
        const node = button('se-ov-disc-forum', '', () => openForum(forum.id));
        if (forum.id === view.forum && !search.shown) node.setAttribute('aria-current', 'true');
        node.append(icon('folder'), el('b', null, forum.name), el('span', null, forum.topics.toLocaleString()));
        return node;
      }));
      return rail;
    };

    const topicRow = (topic) => {
      const node = button('se-ov-disc-topic', '', () => openTopic(topic));
      const mark = el('span', 'se-ov-disc-mark');
      if (topic.sticky) mark.dataset.kind = 'pinned';
      mark.append(icon(topic.locked ? 'lock' : topic.sticky ? 'pin' : 'bubble'));
      const words = el('span', 'se-ov-row-text');
      const line = el('span', null, topic.by);
      if (topic.answered) line.prepend(el('small', 'se-ov-disc-chip', t('Answered')));
      words.append(el('b', null, topic.title), line);
      const side = el('span', 'se-ov-disc-count');
      const replies = el('b');
      replies.append(icon('bubble'), topic.replies.toLocaleString());
      replies.title = t.n(topic.replies, '{n} reply', '{n} replies', { n: topic.replies.toLocaleString() });
      side.append(replies, el('span', null, topic.last ? SE.ago(topic.last) : ''));
      node.append(mark, words, side);
      return node;
    };

    const listView = (appid, doc, where) => {
      const main = el('div', 'se-ov-disc-main');
      if (!doc) main.append(el('p', 'se-ov-empty', t('Loading…')));
      else if (doc.failed) main.append(failedView(doc.failed, search.shown
        ? `https://steamcommunity.com/app/${appid}/discussions/search/?q=${encodeURIComponent(search.shown)}`
        : webOf(appid, view.forum)));
      else {
        const head = el('div', 'se-ov-disc-bar');
        const name = el('p', 'se-ov-disc-head');
        const forum = doc.forums.find((one) => one.id === view.forum);
        if (search.shown) name.append(el('b', null, t('Results')), el('span', null, t('{n} for “{query}”', { n: doc.total.toLocaleString(), query: search.shown })));
        else name.append(el('b', null, forum?.name || t('Discussions')), el('span', null, doc.total.toLocaleString()));
        head.append(name, pager(where[3], Math.ceil(doc.total / doc.size)));
        const rows = el('div', 'se-ov-disc-rows');
        rows.append(...(doc.topics.length ? doc.topics.map(topicRow) : [el('p', 'se-ov-empty', t('Nothing found'))]));
        main.append(head, rows);
      }
      return main;
    };

    const postView = (one, doc, isOp) => {
      const node = el('article', `se-ov-disc-post${isOp ? ' se-ov-disc-op' : ''}`);
      // Their picture, else (none, Steam's default, or one that fails) their initials on the theme's tile
      const initials = () => el('span', 'se-ov-disc-face se-ov-disc-initials', SE.initials(one.name));
      let face = initials();
      if (/^https:\/\//.test(one.avatar) && !SE.isDefaultAvatar?.(one.avatar)) {
        face = el('img', 'se-ov-disc-face');
        face.alt = '';
        face.onerror = () => face.replaceWith(initials());
        face.src = one.avatar;
      }
      const head = el('p', 'se-ov-disc-by');
      head.append(el('b', null, one.name));
      if (!isOp && one.account && one.account === doc.starter) head.append(el('small', 'se-ov-disc-chip', t('Started the topic')));
      if (one.at) head.append(el('span', null, SE.ago(one.at)));
      const words = el('div');
      words.append(head, rebuild(one.body, el('div', 'se-ov-guides-text se-ov-disc-text')));
      node.append(face, words);
      return node;
    };

    const topicView = (appid, doc) => {
      const main = el('div', 'se-ov-disc-main se-ov-disc-reading');
      const topic = view.topic;
      const head = el('div', 'se-ov-disc-bar');
      const back = button('se-ov-guides-back', '', () => {
        view.topic = null;
        ns.sync();
      });
      back.append(icon('chevron'), el('span', null, t('Topics')));
      const title = el('div', 'se-ov-disc-title');
      const replies = doc && !doc.failed ? doc.total : topic.replies;
      title.append(
        el('b', null, doc?.title || topic.title),
        el('span', null, [t.n(replies, '{n} reply', '{n} replies', { n: replies.toLocaleString() }), doc?.op?.name || topic.by].filter(Boolean).join(' · ')),
      );
      head.append(back, title);
      main.append(head);
      if (!doc) {
        main.append(el('p', 'se-ov-empty', t('Loading…')));
        return main;
      }
      if (doc.failed) {
        main.append(failedView(doc.failed, webOf(appid, topic.forum, topic.id)));
        return main;
      }
      const posts = el('div', 'se-ov-disc-posts');
      if (view.at === 1) posts.append(postView(doc.op, doc, true));
      if (doc.replies.length) {
        const from = (view.at - 1) * doc.size + 1;
        const rule = el('p', 'se-ov-disc-rule');
        rule.append(el('span', null, t('Replies {from} to {to}', { from: from.toLocaleString(), to: (from + doc.replies.length - 1).toLocaleString() })));
        posts.append(rule, ...doc.replies.map((one) => postView(one, doc, false)));
      }
      const foot = el('div', 'se-ov-disc-foot');
      foot.append(pager(view.at, Math.max(1, Math.ceil(doc.total / doc.size))));
      if (doc.canReply && !topic.locked) foot.append(card.c.compose);
      else foot.append(el('p', 'se-ov-disc-note', t('This topic is closed to replies')));
      main.append(posts, foot);
      return main;
    };

    // Its links open in the overlay's browser; a spoiler shows once pressed
    const onClick = (event) => {
      const link = event.target.closest?.('.se-ov-disc-text a[href]');
      if (link) {
        event.preventDefault();
        openPage(link.href);
      }
      event.target.closest?.('.se-ov-spoiler')?.setAttribute('data-shown', '');
    };

    /* ---------- The card ---------- */

    let letGo = []; // the fields' key windows
    const card = {
      window: 'Discussions',
      title: t('Discussions'),
      whole: true, // what it can't do here opens in the overlay's browser
      tall: true,
      c: null,
      tools(c) {
        const find = parts.searchField(ns, t('Search discussions'), typed, { bare: true });
        // The reply: a field and Post, drawn under a topic's replies
        const compose = el('div', 'se-ov-disc-compose');
        const box = el('label', 'se-ov-disc-field');
        const replyField = el('input');
        replyField.type = 'text';
        replyField.placeholder = t('Write a reply');
        replyField.setAttribute('aria-label', t('Write a reply'));
        replyField.addEventListener('input', () => {
          reply.text = replyField.value;
          if (reply.state === 'failed') reply.state = '';
          ns.sync();
        });
        const send = button('se-ov-disc-send', '', () => {
          const doc = view.topic && pageOf([view.appid, view.topic.forum, view.topic.id, view.at, '']);
          if (doc && !doc.failed) post(doc);
        });
        replyField.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          send.click();
        });
        send.append(icon('send'), el('span', null, t('Post')));
        const failed = el('p', 'se-ov-disc-note');
        const web = button('se-ov-disc-link', '', () => view.topic && openPage(webOf(view.appid, view.topic.forum, view.topic.id)));
        web.append(t('Reply on the web'));
        failed.append(t('Your reply wasn’t posted.'), ' ', web);
        box.append(replyField);
        compose.append(box, send, failed);
        letGo = [parts.catchKeys(find.input), parts.catchKeys(replyField)]; // this page never gets the keys (overlay-keys.js)
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        // Beside the heading: what's shown, in the overlay's browser (the topic, the search, else the forum)
        const onWeb = button('se-ov-tool se-ov-web', t('Open on the web'), () => {
          const { appid, forum, topic } = view;
          if (topic) openPage(webOf(appid, topic.forum, topic.id));
          else if (search.shown) openPage(`https://steamcommunity.com/app/${appid}/discussions/search/?q=${encodeURIComponent(search.shown)}`);
          else openPage(webOf(appid, forum));
        });
        onWeb.append(icon('external'));
        Object.assign(c, { find, compose, replyField, send, failed });
        card.c = c;
        c.node.addEventListener('click', onClick);
        c.node.dataset.seOwn = ''; // the theme's: core/emoticon-picker.js would take a post's emoticons by the reply field for Steam's picker
        return [onWeb, find.node, close];
      },
      closed() {
        for (const done of letGo) done();
        letGo = [];
        clearTimeout(search.wait);
        Object.assign(search, { query: '', shown: '' });
        card.c = null;
      },
      destroy() {
        card.closed();
      },
      draw(c, appid) {
        const v = viewFor(appid);
        const where = [appid, v.forum, '', v.page, search.shown];
        // The forums come from the forum's own page, kept while a search or a topic is shown
        const forums = pageOf([appid, v.forum, '', 1, '']);
        const list = v.topic ? null : pageOf(where);
        const doc = v.topic ? pageOf([appid, v.topic.forum, v.topic.id, v.at, '']) : null;
        const sig = (one) => (one ? (one.failed || JSON.stringify([one.total, (one.topics || one.replies).map((x) => [x.id, x.replies, x.last, x.at])])) : 'asking');
        c.replyField.disabled = c.send.disabled = reply.state === 'posting';
        c.send.disabled ||= !reply.text.trim();
        c.failed.hidden = reply.state !== 'failed';
        const key = [v.forum, v.page, search.shown, v.topic?.id, v.at, sig(forums?.forums ? forums : null), sig(list), sig(doc)];
        const was = JSON.stringify(c.drawn);
        draw(c.body, key, () => [
          forumRail(forums?.forums || []),
          v.topic ? topicView(appid, doc) : listView(appid, list, where),
        ]);
        // A new page starts at its top
        if (was !== JSON.stringify(key) && (!c.drawn || c.drawn[3] !== key[3] || c.drawn[4] !== key[4] || c.drawn[1] !== key[1])) {
          c.body.querySelector('.se-ov-disc-posts, .se-ov-disc-rows')?.scrollTo(0, 0);
        }
        c.drawn = key;
      },
    };
    return card;
  };
})(window.__se);
