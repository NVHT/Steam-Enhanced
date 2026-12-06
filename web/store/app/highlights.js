/*
 * Summary strip highlights (app/summary.js): the latest news, under the overview:
 *
 *   news     the latest of Steam's "Recent Events & Announcements" (.early_access_announcements,
 *            a React block: each event is an a.OtherEvents_EventCtn linking to
 *            /news/app/<id>/view/...). Card: its image, type and date, title, and "+N more ·
 *            All news" to the game's news hub. Opens the event.
 *
 * Event cards have hashed classes, so their parts are read by position: the image, then a
 * text column of title, a row of type + date (the row holding a <span>), and the summary.
 * The card shows only when Steam has events; Steam's own section stays where it is, further down.
 *
 *   const highlights = createHighlights(dom, appId);
 *   highlights.node      // the row, for the strip
 *   highlights.sync()    // re-read Steam's page (cheap when nothing changed)
 *   highlights.destroy()
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const createHighlights = ({ el, squash, t }, appId) => {
    const text = (node) => squash(node?.textContent);
    const node = el('div', { class: 'se-app-highlights', hidden: true });
    let key = '';

    /* ---------- Reading Steam's page ---------- */

    const readNews = () => {
      const events = [...document.querySelectorAll('a.OtherEvents_EventCtn[href*="/news/app/"]')];
      if (!events.length) return null;
      const card = events[0];
      const image = card.querySelector('img[src]');
      const column = image?.closest('div')?.nextElementSibling ?? null;
      const row = column ? [...column.children].find((child) => child.querySelector(':scope > span')) : null;
      const title = text(column?.firstElementChild) || text(card.querySelector('div > div'));
      if (!title) return null;
      return {
        href: card.href,
        image: image?.getAttribute('src') ?? '',
        title,
        kind: text(row?.firstElementChild),
        date: text(row?.querySelector(':scope > span')),
        more: events.length - 1,
        hub: `https://store.steampowered.com/news/app/${appId}`,
      };
    };


    /* ---------- Cards ---------- */

    const newsCard = (news) =>
      el('a', { class: 'se-app-highlight se-app-highlight--news', href: news.href }, [
        news.image ? el('img', { class: 'se-app-highlight__thumb', src: news.image, alt: '', loading: 'lazy' }) : null,
        el('span', { class: 'se-app-highlight__body' }, [
          el('span', { class: 'se-app-highlight__kicker', text: [t('Latest news'), news.date].filter(Boolean).join(' · ') }),
          el('span', { class: 'se-app-highlight__title', text: news.title }),
          el('span', { class: 'se-app-highlight__meta', text: [news.kind, news.more ? t.n(news.more, '+{n} more', '+{n} more') : ''].filter(Boolean).join(' · ') }),
        ]),
      ]);


    return {
      node,
      sync() {
        const news = readNews();
        const next = JSON.stringify(news);
        if (next === key) return;
        key = next;
        node.replaceChildren(...(news ? [newsCard(news)] : []));
        node.hidden = !news;
      },
      destroy() {
        node.remove();
      },
    };
  };

  web.parts.highlights = { createHighlights };
})();
