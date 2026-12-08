/*
 * Friends (/id/<name>/friends, /groups, /following): the part CSS can't do alone.
 * friends/page.css styles the page.
 *
 *   - Search: each tab's search box is the shared search field (web/shared/search-field.css).
 *     Steam loads a tab's content in place, so each new box is tagged as it arrives.
 *   - Nav: the left column marked as a nav (data-se-nav), so its rows keep no link underline on
 *     hover (web/shared/base.css underlines every other text link).
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const FIELDS = '.friends_search_text_box, .groups_search_text_box';

  web.define(async (dom) => {
    const $ = dom.scope();
    await dom.ready();

    const scan = () => {
      for (const input of document.querySelectorAll(FIELDS)) $.search(input, input.closest('.searchBarContainer') ?? input.parentElement);
      const nav = document.querySelector('.friends_nav');
      if (nav && !nav.hasAttribute('data-se-nav')) $.mark(nav, 'data-se-nav', 'friends'); // once: each mark keeps an undo
    };
    scan();
    // Only a change inside the friends area can bring a new box
    $.observe(scan, { filter: (record) => !!record.target.closest?.('.friends_container') });

    return () => $.destroy();
  });
})();
