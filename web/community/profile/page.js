/*
 * Profile (/id/<name>, /profiles/<steamid>): Steam's own layout and look at the Community's page
 * width. The right column moves to a rail on the showcases' left and the comments to a wide rail
 * on their right (page.css, which moves the profile's art with the showcases so their art still
 * lines up). Each goes back where the window is too narrow for the rails, and on destroy.
 */
(() => {
  'use strict';

  const web = window.__seWeb;
  const STEAM_WIDTH = 976; // profilev2.css .profile_content: 952px and its 12px padding
  const SIDE = 316; // the right column's rail, the gutter beside it: Steam's 268px column, its card padding and gap
  const MARK = 'data-se-profile-rails';

  /** A root length in px: --se-page-max is px, or 100vw under Page width's Edge to edge. */
  const rootPx = (name, fallback) => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const n = parseFloat(value);
    if (!n) return fallback;
    return value.endsWith('vw') ? window.innerWidth * n / 100 : n;
  };

  web.define(async (dom) => {
    await dom.ready(); // the script can run before Steam's columns are parsed
    const page = document.querySelector('div.profile_page'); // the body carries profile_page too
    const box = page?.querySelector(':scope > .profile_content');
    const inner = box?.querySelector(':scope > .profile_content_inner');
    const comments = inner?.querySelector(':scope > .profile_leftcol > .profile_comment_area');
    const right = inner?.querySelector(':scope > .profile_rightcol');
    if (!inner || (!comments && !right)) return undefined;

    const moves = []; // [node, the comment marking its place in Steam's columns]
    const out = () => {
      if (moves.length) return;
      for (const [node, before] of [[right, true], [comments, false]]) {
        if (!node) continue;
        const anchor = document.createComment('se-profile-rails');
        node.before(anchor);
        moves.push([node, anchor]);
        if (before) inner.before(node);
        else inner.after(node);
      }
      dom.mark(box, MARK);
    };
    const back = () => {
      for (const [node, anchor] of moves.splice(0)) anchor.replaceWith(node);
      dom.unmark(box, MARK);
    };

    const fit = (pageWidth) => {
      const width = Math.min(pageWidth - 2 * rootPx('--se-page-gutter', 28), rootPx('--se-page-max', 1760));
      if (window.innerWidth >= 911 && (width - STEAM_WIDTH) / 2 >= SIDE) out();
      else back();
    };
    const resize = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    resize.observe(page);

    return () => {
      resize.disconnect();
      back();
    };
  });
})();
