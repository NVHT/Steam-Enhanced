/*
 * Continues client/library/collections/collections.js: List view, a table beside Steam's hidden
 * grid. A collection's games (cover, name, hours, last played, size, Play or Install, and a
 * column for the sort in force when it has one); Your collections' rows come from
 * collections-all.js through table(), cell(), nameCell() and button().
 */
((SE) => {
  const P = window.__seCollectionsParts;
  if (!P) return;
  P.list?.destroy();
  const { run, isInstalled, navigate } = SE;
  const { COPY, el, num, icon, coverImg, hoursText, dateText, sizeText } = P;

  /* Steam's eSortBy values that get a column of their own in the list */
  const SORT = {
    achievements: 2,
    release: 6,
    added: 7,
    metacritic: 9,
    friends: 10,
  };

  const fullDate = (t) =>
    t
      ? new Date(t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      : '—';

  const mcClass = (n) => (n >= 70 ? 'good' : n >= 50 ? 'mixed' : 'bad');

  function sortCell(sort, g) {
    const a = g.app;
    switch (sort) {
      case SORT.achievements:
        return g.ach == null || g.ach < 0 ? '—' : `${g.ach}%`;
      case SORT.release:
        return fullDate(
          run(() => a.GetCanonicalReleaseDate()) || a.rt_original_release_date || a.rt_steam_release_date
        );
      case SORT.added:
        return fullDate(a.rt_purchased_time);
      case SORT.metacritic: {
        if (!a.metacritic_score) return '—';
        const pill = el('span', 'se-cl-mc', String(a.metacritic_score));
        pill.dataset.mc = mcClass(a.metacritic_score);
        return pill;
      }
      case SORT.friends:
        return g.friends ? num(g.friends) : '—';
      default:
        return null;
    }
  }

  function table(anchor, kind, cols, rows, sig) {
    let list = anchor.parentElement.querySelector(`:scope > .se-clist[data-kind="${kind}"]`);
    if (!list) {
      list = el('div', 'se-clist');
      list.dataset.kind = kind;
      list.addEventListener('click', onListClick);
      list.addEventListener('keydown', onListKey);
      anchor.insertAdjacentElement('afterend', list);
    } else if (list.previousElementSibling !== anchor) {
      anchor.insertAdjacentElement('afterend', list);
    }
    if (list.dataset.sig === sig) return list;
    list.dataset.sig = sig;
    list.textContent = '';

    const head = el('div', 'se-clist-head');
    for (const [cls, label] of cols) head.appendChild(el('div', `se-cl-${cls}`, label));
    list.appendChild(head);

    if (!rows.length) list.appendChild(el('div', 'se-clist-empty', COPY.none));
    for (const r of rows) {
      r.tabIndex = 0;
      r.setAttribute('role', 'button');
      list.appendChild(r);
    }
    return list;
  }

  function cell(cls, child) {
    const c = el('div', `se-cl-${cls}`);
    if (typeof child === 'string') c.textContent = child;
    else if (child) c.appendChild(child);
    return c;
  }

  function nameCell(name, sub, subCls) {
    const c = el('div', 'se-cl-main');
    c.append(el('div', 'se-cl-name', name), el('div', `se-cl-sub${subCls ? ` ${subCls}` : ''}`, sub));
    return c;
  }

  function button(cls, iconName, label, data) {
    const b = el('button', `se-cl-btn ${cls}`);
    b.type = 'button';
    b.innerHTML = `${iconName ? icon(iconName, 14) : ''}<span></span>`;
    b.lastChild.textContent = label;
    Object.assign(b.dataset, data);
    if (iconName === 'chev') b.appendChild(b.firstChild);
    return b;
  }

  /* Rows act like buttons: Enter or Space on the row itself opens it (its buttons handle their own) */
  function onListKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.classList.contains('se-clist-row')) return;
    e.preventDefault();
    onListClick(e);
  }

  function onListClick(e) {
    const btn = e.target.closest('.se-cl-btn');
    const row = e.target.closest('.se-clist-row');
    if (!row) return;
    e.stopPropagation();
    const w = window.SteamClient;
    if (btn?.dataset.act === 'play') {
      run(() => w.Apps.RunGame(btn.dataset.gameid, '', -1, 100));
      return;
    }
    if (btn?.dataset.act === 'install') {
      run(() => w.URL.ExecuteSteamURL(`steam://install/${btn.dataset.appid}`));
      return;
    }
    if (row.dataset.app) navigate(`/library/app/${row.dataset.app}`);
    else if (row.dataset.coll) navigate(`/library/collection/${encodeURIComponent(row.dataset.coll)}`);
  }

  // The List view's extra column heading for the sort order in force, null when it adds none
  function sortColumnLabel(sort, games) {
    return sortCell(sort, games[0] || { app: {} }) !== null && games.length
      ? {
          [SORT.achievements]: COPY.sAch,
          [SORT.release]: COPY.sRelease,
          [SORT.added]: COPY.sAdded,
          [SORT.metacritic]: COPY.sMeta,
          [SORT.friends]: COPY.sFriends,
        }[sort]
      : null;
  }

  function collectionGameRow(g, sort, extra) {
    const { app, friends: fr } = g;
    const inst = isInstalled(app);
    const r = el('div', 'se-clist-row');
    r.dataset.app = app.appid;
    SE.mark(r, 'data-installed', String(inst));
    const sub = fr ? COPY.friendsSub(fr) : inst ? COPY.installed : COPY.notInstalled;
    r.append(
      cell('thumb', coverImg(app, 'se-cl-cover')),
      nameCell(app.display_name || '', sub, fr ? 'se-cl-friends' : '')
    );
    if (extra) r.append(cell('sort', sortCell(sort, g)));
    r.append(
      cell('hours', hoursText(app)),
      cell('date', dateText(app.rt_last_time_played)),
      cell('size', inst ? sizeText(app) : '—'),
      cell(
        'act',
        inst
          ? button('se-cl-play', 'play', COPY.play, { act: 'play', gameid: String(app.gameid || app.appid) })
          : button('se-cl-install', 'dl', COPY.install, { act: 'install', appid: String(app.appid) })
      )
    );
    return r;
  }

  // The List view's rows: a game's row each, a section's heading before its first game
  function collectionGameRows(games, sort, extra) {
    const rows = [];
    let lastSection = null;
    for (const g of games) {
      if (g.section && g.section !== lastSection) {
        rows.push(el('div', 'se-clist-group', g.section));
      }
      lastSection = g.section;
      rows.push(collectionGameRow(g, sort, extra));
    }
    return rows;
  }

  function collectionColumns(extra) {
    const cols = [
      ['thumb', ''],
      ['main', COPY.name],
    ];
    if (extra) cols.push(['sort', extra]);
    cols.push(['hours', COPY.hours], ['date', COPY.lastPlayed], ['size', COPY.size], ['act', '']);
    return cols;
  }

  // A collection's games as the table in List view, after Steam's grid (hidden then); none in Grid
  function collection(page, ctl, view, games, sort, sig) {
    if (!ctl) return;
    const existing = page.querySelector(':scope > .se-clist');
    if (view !== 'list') {
      existing?.remove();
      return;
    }
    const extra = sortColumnLabel(sort, games);
    if (existing && existing.dataset.sig === sig && existing.previousElementSibling === ctl) return;
    table(ctl, 'collection', collectionColumns(extra), collectionGameRows(games, sort, extra), sig);
  }

  P.list = {
    collection,
    table,
    cell,
    nameCell,
    button,
    // The part's marks and state; it stays registered (the base's destroy() runs this)
    reset() {
      document.querySelectorAll('.se-clist').forEach((e) => e.remove());
    },
    // Before this file runs again: reset, and the old part let go
    destroy() {
      P.list.reset();
      delete P.list;
    },
  };
})(window.__se);
