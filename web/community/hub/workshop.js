/*
 * Community Hub, continued from hub/page.js: a game's Workshop (/app/<id>/workshop/) is Steam's
 * new React page, with its own header and none of the hub's markup. The home tab's whole header,
 * kept with hub/page.js's header parts (web.parts.hub), goes in its place (buildWorkshopHeader);
 * the shelves, lists and filters are marked for workshop/page.css.
 *
 * destroy() removes every node and mark.
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const WORKSHOP = /^\/app\/\d+\/workshop(?:\/|$)/i;
  const REPLACED = 'data-se-hub-replaced';

  /** Steam's header on its new Workshop page (the game's name, Store Page, its tabs): the
      ancestor of the name that sits in the page's root, which also holds the art layers before
      it, then the Workshop banner and the content. */
  const workshopHeader = () => {
    let node = document.querySelector('#CommunityTemplate a[href*="/app/"] > h1')?.parentElement;
    while (node?.parentElement && node.parentElement.childElementCount < 3) node = node.parentElement;
    return node?.parentElement ? node : null;
  };

  /**
   * A game's Workshop (/app/<id>/workshop/) is Steam's new React page, with its own header and
   * none of the hub's markup: the home tab's whole header (homeParts, the fetch every tab
   * shares) goes in place of Steam's, its art layers and header hidden (hub/page.css), Workshop
   * its active tab. The parts above (art, social strip) then fill it as on any tab.
   */
  const buildWorkshopHeader = async (dom, $) => {
    if (!WORKSHOP.test(location.pathname)) return;
    const hub = await Promise.resolve(web.parts.hub);
    if (!hub) return;
    const { appIdOf, homeParts, partNode, defineHandlers, savedSocial, buildSocial } = hub;
    const appid = await appIdOf(dom);
    const parts = appid ? await homeParts(appid) : null;
    if (!$.alive || !parts?.header) return;
    defineHandlers(parts.defs);
    let wrap = null;
    // Idempotent: React may re-render its header; the card goes back before it
    const apply = () => {
      const steam = workshopHeader();
      if (!steam) return;
      if (wrap?.nextElementSibling !== steam) {
        if (!wrap) {
          const header = partNode(parts.header);
          if (!header) return;
          for (const tab of header.querySelectorAll('.apphub_sectionTab')) {
            tab.classList.toggle('active', /\/workshop\/?(?:[?#]|$)/.test(tab.getAttribute('href') ?? ''));
          }
          // "More ways to connect" as on every tab: Steam's mount came copied but its script
          // never fills a copy, so the kept strip stands in
          header.querySelector(':scope > .social_links')?.remove();
          const strip = savedSocial(appid);
          if (strip) header.append(buildSocial(dom, strip));
          wrap = dom.el('div', { class: 'apphub_Content' }, [header]);
          $.add(() => wrap.remove());
        }
        steam.before(wrap);
        for (const node of steam.parentElement.children) {
          if (node === wrap || node.hasAttribute(REPLACED)) continue;
          if (node === steam || node.compareDocumentPosition(steam) & Node.DOCUMENT_POSITION_FOLLOWING) $.mark(node, REPLACED);
        }
      }
      // The Workshop's banner and menu after it (workshop/page.css): hashed classes only, so
      // found by their links and art. The banner's pitch (title, text, Learn More) is copied
      // into the card (copied: a node moved out of React's tree breaks its next update), the
      // banner hidden
      // The item shelves and their cards (workshop/page.css): a card holds Steam's plain
      // .aspectratio_square preview; its shelf is the nearest row around it
      // A shelf is a carousel: arrow buttons beside its items. A list (Most Popular) is a box of
      // cards followed by its "View …" button; the sort tabs head its section
      for (const square of steam.parentElement.querySelectorAll('.aspectratio_square')) {
        const card = square.parentElement;
        if (card.hasAttribute('data-se-ws-card')) continue;
        $.mark(card, 'data-se-ws-card');
        const shelf = card.closest('[style*="--direction: row"]');
        if (shelf?.querySelector(':scope > * > button > svg') && !shelf.hasAttribute('data-se-ws-shelf')) $.mark(shelf, 'data-se-ws-shelf');
        const list = card.parentElement;
        if (list.nextElementSibling?.tagName !== 'BUTTON' || list.hasAttribute('data-se-ws-list')) continue;
        $.mark(list, 'data-se-ws-list');
        const sorts = list.parentElement.firstElementChild?.firstElementChild;
        if (sorts?.childElementCount > 1) $.mark(sorts, 'data-se-ws-sorts');
      }
      // The filters beside the list: the column holding the search field
      const input = steam.parentElement.lastElementChild?.querySelector('form input');
      const filters = input?.closest('.Panel');
      if (filters && !filters.hasAttribute('data-se-ws-filters')) {
        $.mark(filters, 'data-se-ws-filters');
        $.search(input, input.closest('form').firstElementChild);
      }
      const section = steam.nextElementSibling;
      const menu = section?.querySelector('a[href*="/workshop/about/"]')?.parentElement;
      if (!menu) return;
      const banner = section.querySelector('img')?.parentElement;
      for (const [node, name] of [[section, 'data-se-ws-section'], [menu, 'data-se-ws-menu'], [banner, REPLACED]]) {
        if (node && !node.hasAttribute(name)) $.mark(node, name);
      }
      const text = banner?.querySelector(':scope > div');
      const content = wrap.querySelector('.apphub_HomeHeaderContent');
      if (text && content && !content.querySelector(':scope > .se-hub-pitch')) {
        const pitch = text.cloneNode(true);
        pitch.className = 'se-hub-pitch';
        content.append(pitch);
      }
    };
    apply();
    $.observe(apply);
  };

  web.define(async (dom) => {
    const $ = dom.scope();
    buildWorkshopHeader(dom, $);
    return () => $.destroy();
  });
})();
