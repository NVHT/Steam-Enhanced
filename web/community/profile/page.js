/*
 * Profile (/id/<name>, /profiles/<steamid>): Steam's own layout and look at the Community's page
 * width. The showcases keep Steam's place, so art lined up with the profile's background still
 * lines up; the right column moves to a rail in the gutter on their left and the comments to a
 * wide rail on their right (page.css). Each goes back where the page is too narrow for the rails,
 * and on destroy.
 */
(() => {
  'use strict';

  const web = window.__seWeb;
  const STEAM_WIDTH = 976; // profilev2.css .profile_content: 952px and its 12px padding
  const SIDE = 316; // the right column's rail, the gutter beside it: Steam's 268px column, its card padding and gap
  const MARK = 'data-se-profile-rails';

  web.define(async (dom) => {
    await dom.ready(); // the script can run before Steam's columns are parsed
    const page = document.querySelector('div.profile_page'); // the body carries profile_page too
    const box = page?.querySelector(':scope > .profile_content');
    const inner = box?.querySelector(':scope > .profile_content_inner');
    const comments = inner?.querySelector(':scope > .profile_leftcol > .profile_comment_area');
    const right = inner?.querySelector(':scope > .profile_rightcol');
    // The header's box runs at the Community's width (page.css): it follows the window and Page
    // width, and moving the columns never resizes it
    const header = page?.querySelector('.profile_header_bg_texture');
    if (!inner || !header || (!comments && !right)) return undefined;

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

    const fit = (width) => {
      if (window.innerWidth >= 911 && (width - STEAM_WIDTH) / 2 >= SIDE) out();
      else back();
    };
    const resize = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    resize.observe(header);

    return () => {
      resize.disconnect();
      back();
    };
  });
})();
