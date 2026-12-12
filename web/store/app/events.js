/*
 * Game page: fills "Recent Events & Announcements" up to 4 tiles (app/events.css) using
 * Steam's same-origin partner events endpoint when the React block only mounts 2. Steam's own
 * tiles then say their kind and date in the same words as the added ones (data-se-ev-label).
 */
(() => {
  'use strict';
  const SE = window.__se;
  const web = window.__seWeb;
  if (!SE || !web) return;
  const { t } = SE;

  const TARGET = 4;
  const KIND_BY_TYPE = {
    10: t('Release'),
    11: t('Release'),
    12: t('Update [news]'),
    13: t('Update [news]'),
    14: t('Update [news]'),
    20: t('Sale'),
    28: t('News'),
  };

  const gidOf = (href) => String(href || '').match(/\/view\/(\d+)/)?.[1] || '';

  const clanAccountOf = (ev) => {
    if (ev.announcement_body?.clanid) return ev.announcement_body.clanid;
    if (ev.clanid) return ev.clanid;
    try {
      if (ev.clan_steamid) return String(BigInt(ev.clan_steamid) & 0xFFFFFFFFn);
    } catch { /* ignore */ }
    return '';
  };

  const parseData = (ev) => {
    try { return JSON.parse(ev.jsondata || '{}'); } catch { return {}; }
  };

  const imageUrlOf = (ev, data, appid) => {
    const hash =
      data.localized_capsule_image?.find?.(Boolean) ||
      data.localized_title_image?.find?.(Boolean) ||
      data.localized_header_image?.find?.(Boolean) ||
      '';
    const clan = clanAccountOf(ev);
    if (hash && clan) return `https://clan.fastly.steamstatic.com/images/${clan}/${hash}`;
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;
  };

  const kindOf = (ev) => KIND_BY_TYPE[Number(ev.event_type)];

  web.define(async (dom) => {
    const { el, mark, shortDay } = dom;
    await dom.ready();

    const appid = location.pathname.match(/\/app\/(\d+)/)?.[1];
    const $ = dom.scope();
    if (!appid) return () => $.destroy();

    const added = [];
    let dead = false;
    let asked = false;
    let events = [];
    const dateOf = (ev) => (ev.rtime32_start_time ? shortDay(new Date(ev.rtime32_start_time * 1000)) : '');

    // Steam's tile: the summary's kind, and the row of kind and date (one still to come has no span)
    const label = (tile) => {
      const ev = events.find((event) => String(event.gid) === gidOf(tile.getAttribute('href')));
      if (!ev) return;
      const date = tile.querySelector(':scope > div:last-child > div:last-child > div > span');
      const kind = kindOf(ev);
      if (date && dateOf(ev)) mark(date, 'data-se-ev-label', dateOf(ev));
      if (!kind) return;
      for (const node of [tile.querySelector(':scope > div:first-child:not(:last-child) > div:first-child'), date?.parentElement.querySelector(':scope > div')]) {
        if (node) mark(node, 'data-se-ev-label', kind);
      }
    };

    $.add(() => {
      dead = true;
      for (const node of added) node.remove();
      for (const node of document.querySelectorAll('[data-se-ev-label]')) node.removeAttribute('data-se-ev-label');
      added.length = 0;
    });

    const pass = async () => {
      const grid = document.querySelector('[data-featuretarget="events-row"] .early_access_announcements h2 + div');
      if (!grid) return;
      const existing = [...grid.querySelectorAll('a.OtherEvents_EventCtn')];
      if (!existing.length) return;
      existing.filter((tile) => !tile.closest('[data-se-extra-event]')).forEach(label);
      if (asked) return;
      asked = true;

      const seen = new Set(existing.map((a) => gidOf(a.getAttribute('href'))).filter(Boolean));
      try {
        const res = await fetch(`/events/ajaxgetpartnereventspageable/?clan_accountid=0&appid=${appid}&offset=0&count=6`, { credentials: 'same-origin' });
        if (!res.ok || dead) return;
        const json = await res.json();
        events = Array.isArray(json?.events) ? json.events : [];
        existing.forEach(label);
        let need = TARGET - existing.length;
        for (const ev of events) {
          if (need <= 0 || dead) break;
          const gid = String(ev.gid || '');
          if (!gid || seen.has(gid)) continue;
          seen.add(gid);
          const title = String(ev.event_name || '').trim();
          if (!title) continue;
          const kind = kindOf(ev) || t('News');
          const date = dateOf(ev);
          const data = parseData(ev);
          const summary = String(data.localized_summary?.find?.(Boolean) || '').trim();
          const tile = el('div', { 'data-se-extra-event': '' }, [
            el('a', { class: 'OtherEvents_EventCtn', href: `/news/app/${appid}/view/${gid}` }, [
              summary ? el('div', {}, [
                el('div', { text: kind }),
                el('div', { text: summary }),
              ]) : null,
              el('div', {}, [
                el('div', {}, [el('img', { src: imageUrlOf(ev, data, appid), alt: '' })]),
                el('div', {}, [
                  el('div', { text: title }),
                  el('div', {}, [el('div', { text: kind }), el('span', { text: date })]),
                ]),
              ]),
            ]),
          ]);
          grid.append(tile);
          added.push(tile);
          need -= 1;
        }
      } catch { /* keep Steam's 2 events if fetch fails */ }
    };

    pass();
    $.observe(pass, { filter: (record) => !!record.target.closest?.('[data-featuretarget="events-row"]') && !record.target.closest('[data-se-extra-event]') });
    return () => $.destroy();
  });
})();
