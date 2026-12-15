/*
 * Library › game › Achievements: the list grouped (Group achievements, `ach-groups`), by the base
 * game and each DLC or by rarity tier, each group under a header with its count and a bar
 * (achievements-groups.css). The theme's list stands in for Steam's table (AchievementsTable,
 * marked `data-se-grouped`, hidden), drawn from the player's list (SE.rarity.mine) and the game's
 * sets: Steam Hunters' through the companion plugin, else Steam's (GetGameAchievements, as the
 * overlay's Achievements card asks). Steam's filter, its set
 * filter, its search and Show Global Stats still apply; comparing with a friend keeps Steam's
 * table, which draws both players. Steam's table props (typeFilter, compareTo) say the filter and
 * whether a friend is compared; with nothing to show Steam drops the table, and the list stays.
 */
((SE) => {
  const { esc, mark, unmark, fromProps } = SE;
  window.__seAchievementGroups?.destroy();

  const PAGE = '.gioyPMOZttYFcnmgLnsWf'; // AchievementsPageContainer
  const TABLE = `${PAGE} .${SE.C.AchievementsTable}`; // AchievementsTable
  const SUMMARY = `${PAGE} ._2Cap9kDsIiQhd0jROKcZh1`; // SummaryHeading: its props carry the appid
  const SEARCH = `${PAGE} ._1vE-LsK6l_D_5yjbywZV1p input`; // TextEntry
  const TOGGLE = `${PAGE} ._3i_h6xYLxqWT-wquwrB4P8`; // Toggle Root: Show Global Stats first
  const OWN = 'se-achg';
  const run = {}; // this run's: an answer arriving after destroy() or a re-run paints nothing

  // Per game: the player's list and the game's sets (undefined: not asked; null: none)
  const lists = new Map();
  const sets = new Map();

  const ask = (map, appid, get) => {
    if (map.has(appid)) return map.get(appid);
    map.set(appid, null);
    get(appid)
      .catch(() => null)
      .then((value) => {
        if (window.__seAchievementGroups?.run !== run) return;
        map.set(appid, value || null);
        update();
      });
    return null;
  };

  // Each achievement's set by its name: Steam Hunters' when the plugin has them, else Steam's own
  // (the base game's, or a DLC's, in Steam's order; most games define none)
  const setsOf = async (appid) => {
    const map = await SE.rarity.hunters(appid);
    if (!map) return steamSetsOf(appid);
    const marked = new Map(map);
    marked.hunters = true; // its own set filter: Steam's groupid means nothing here
    return marked;
  };
  const steamSetsOf = async (appid) => {
    const all = await SE.steamService('GetGameAchievements', 'CPlayer_GetGameAchievements_Request', (req) => {
      req.set_appid(appid);
      req.set_language(window.__seI18n.lang);
    });
    if (!all?.achievements?.length) return null;
    const groups = new Map([[0, { id: 0, order: -1, name: SE.t('Base game') }]]);
    for (const one of all.groups || []) {
      const id = one.groupid || 0;
      if (id) groups.set(id, { id, order: one.order || 0, name: one.localized_name || '' });
    }
    return new Map(all.achievements.map((one) => [one.internal_name, groups.get(one.groupid || 0) || groups.get(0)]));
  };

  // A Steam switch's state: aria-checked on it or around it, as sp.css reads it
  const checked = (el) =>
    (el?.getAttribute('aria-checked') ?? el?.querySelector('[aria-checked]')?.getAttribute('aria-checked') ??
      el?.closest('[aria-checked]')?.getAttribute('aria-checked')) === 'true';

  const when = (rt) => {
    try {
      return new Intl.DateTimeFormat(window.__seI18n?.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(rt * 1000);
    } catch { /* a locale Intl refuses: the browser's own */
      return new Date(rt * 1000).toLocaleString();
    }
  };

  // The groups, filtered and ordered: unlocked first (newest first), then locked (most players first)
  function groupsOf(list, setMap, mode, filter, query) {
    const { tierOf } = SE.rarity;
    const byKey = new Map();
    const order = [];
    const add = (key, make, a) => {
      if (!byKey.has(key)) {
        byKey.set(key, { ...make(), items: [], got: 0, total: 0 });
        order.push(key);
      }
      const g = byKey.get(key);
      g.total++;
      if (a.bAchieved) g.got++;
      return g;
    };
    const q = query.trim().toLocaleLowerCase();
    for (const a of list) {
      const secret = a.bHidden && !a.bAchieved && !SE.rarity.reveal();
      let g;
      if (mode === 'tier') {
        const tier = tierOf(a.flAchieved);
        g = tier
          ? add(tier.id, () => ({ name: tier.name, tier, rank: tier.rank }), a)
          : add('none', () => ({ name: SE.t('No rarity yet'), rank: 0 }), a);
      } else {
        const set = setMap.get(a.strID) || { id: 0, order: -1, name: SE.t('Base game') };
        g = add(set.id, () => ({ name: set.name, setId: set.id, rank: -set.order }), a);
      }
      if (filter?.state === 'unlocked' && !a.bAchieved) continue;
      if (filter?.state === 'locked' && a.bAchieved) continue;
      // Steam's set filter names Steam's sets: with Steam Hunters' it is left to Steam's own list
      if (filter?.groupid !== undefined && mode !== 'tier' && !setMap.hunters && (setMap.get(a.strID)?.id || 0) !== filter.groupid) continue;
      if (q && (secret || !`${a.strName || ''}\n${a.strDescription || ''}`.toLocaleLowerCase().includes(q))) continue;
      g.items.push(a);
    }
    for (const g of byKey.values()) {
      g.items.sort((x, y) =>
        (y.bAchieved - x.bAchieved) ||
        (x.bAchieved ? (y.rtUnlocked || 0) - (x.rtUnlocked || 0) : (y.flAchieved || 0) - (x.flAchieved || 0)));
    }
    return order.map((key) => byKey.get(key)).filter((g) => g.items.length).sort((x, y) => y.rank - x.rank);
  }

  function rowHtml(a, mode, stats) {
    const { tierOf, fmtPct } = SE.rarity;
    const secret = a.bHidden && !a.bAchieved && !SE.rarity.reveal();
    const tier = secret ? null : tierOf(a.flAchieved);
    const locked = !a.bAchieved;
    const name = secret ? SE.t('Hidden achievement') : a.strName || a.strID || '';
    const desc = secret ? '' : a.strDescription || '';
    const max = Number(a.flMaxProgress) || 0;
    const min = Number(a.flMinProgress) || 0;
    const cur = Math.min(Math.max(Number(a.flCurrentProgress) || 0, min), max);
    const progress = locked && max > min && cur > min
      ? `<span class="se-achg-prog"><span class="se-achg-prog-bar"><i style="transform: scaleX(${(cur - min) / (max - min)})"></i></span>` +
        `<small>${esc(`${Math.round(cur).toLocaleString()} / ${Math.round(max).toLocaleString()}`)}</small></span>`
      : '';
    const pct = typeof a.flAchieved === 'number' && !secret ? fmtPct(a.flAchieved) : '';
    const rate = stats && pct
      ? (mode === 'tier' || !tier ? SE.t('{pct}% of players', { pct }) : `${tier.name} · ${SE.t('{pct}% of players', { pct })}`)
      : '';
    return (
      `<div class="se-achg-row"${tier ? ` data-se-tier="${tier.id}"` : ''}${locked ? ' data-se-tier-locked' : ''}>` +
      `<span class="se-achg-ico" data-se-icon="${esc(a.strID || '')}">${a.strImage && !secret ? `<img src="${esc(a.strImage)}" alt="" loading="lazy" draggable="false">` : ''}</span>` +
      '<span class="se-achg-text">' +
      `<span class="se-achg-title">${esc(name)}</span>` +
      (desc ? `<span class="se-achg-desc">${esc(desc)}</span>` : '') +
      progress +
      '</span>' +
      '<span class="se-achg-side">' +
      (a.bAchieved && a.rtUnlocked ? `<span class="se-achg-when">${esc(SE.t('Unlocked {when}', { when: when(a.rtUnlocked) }))}</span>` : '') +
      (rate ? `<span class="se-achg-rate">${esc(rate)}</span>` : '') +
      '</span></div>'
    );
  }

  function groupHtml(g, mode, stats) {
    const done = g.got === g.total;
    const note = g.tier
      ? (g.tier.max === Infinity ? SE.t('Over {pct}% of players', { pct: 60 }) : SE.t('Under {pct}% of players', { pct: g.tier.max }))
      : '';
    return (
      `<section class="se-achg-group"${g.tier ? ` data-se-tier="${g.tier.id}"` : ''}${done ? ' data-done' : ''}>` +
      '<header class="se-achg-head">' +
      `<span class="se-achg-name">${esc(g.name)}</span>` +
      `<span class="se-achg-count">${esc(done ? SE.t('Mastered') : SE.t('{got} / {total}', { got: g.got, total: g.total }))}</span>` +
      (note ? `<span class="se-achg-note">${esc(note)}</span>` : '') +
      `<span class="se-achg-pct">${esc(SE.t('{pct}%', { pct: Math.floor((100 * g.got) / g.total) }))}</span>` +
      '</header>' +
      `<span class="se-achg-bar"><i style="transform: scaleX(${g.got / g.total})"></i></span>` +
      g.items.map((a) => rowHtml(a, mode, stats)).join('') +
      '</section>'
    );
  }

  let sig = '';
  const last = { filter: null }; // the filter Steam's table had, kept while Steam drops the table

  function clear() {
    for (const node of document.querySelectorAll(`.${OWN}`)) node.remove();
    for (const node of document.querySelectorAll(`${PAGE} [data-se-grouped]`)) unmark(node, 'data-se-grouped');
    sig = '';
  }

  function update() {
    const table = document.querySelector(TABLE);
    let own = document.querySelector(`${PAGE} .${OWN}`);
    let mode = SE.settings?.get('ach-groups') || 'off';
    if (mode === 'tier' && !SE.rarity.tierOf(50)) mode = 'off'; // Rarity tiers off: no tiers to group by
    // The table's own props: its filter, and the friends compared (none: an empty list)
    const props = table ? fromProps(table, 4, (p) => ('typeFilter' in p && 'compareTo' in p ? p : null)) : null;
    if (props) last.filter = props.typeFilter;
    const comparing = Boolean(props?.compareTo?.length);
    const box = document.querySelector(SUMMARY);
    const appid = box && fromProps(box, 10, (p) => (p.appid && Number.isFinite(Number(p.appid)) ? Number(p.appid) : null));
    const anchor = table || own;
    if (!anchor || mode === 'off' || comparing || !appid) {
      if (sig || own) clear();
      return;
    }
    const list = ask(lists, appid, SE.rarity.mine);
    const setMap = mode === 'dlc' ? ask(sets, appid, setsOf) : null;
    if (!list || (mode === 'dlc' && !setMap)) {
      if (sig || own) clear();
      return;
    }
    const input = document.querySelector(SEARCH);
    const filter = last.filter;
    const stats = checked(document.querySelector(TOGGLE));
    const query = input?.value || '';
    const next = [appid, mode, stats, query, filter?.state, filter?.groupid, list.length, SE.rarity.reveal()].join('\u0001');
    if (next === sig && own) return;
    sig = next;
    const groups = groupsOf(list, setMap || new Map(), mode, filter, query);
    if (!own) {
      own = document.createElement('div');
      own.className = OWN;
      own.setAttribute('data-se-own', '');
    }
    if (table && table.nextElementSibling !== own) table.after(own);
    own.innerHTML = groups.length
      ? groups.map((g) => groupHtml(g, mode, stats)).join('')
      : `<p class="se-achg-empty">${esc(SE.t('No achievements match'))}</p>`;
    // The tier layer on each tiered icon, as on Steam's rows (achievements-page.js)
    for (const row of own.querySelectorAll('.se-achg-row[data-se-tier]')) {
      const tier = SE.rarity.TIERS.find((t) => t.id === row.dataset.seTier);
      row.querySelector('.se-achg-ico').append(SE.rarity.fx(tier, row.hasAttribute('data-se-tier-locked')));
    }
    if (table) mark(table, 'data-se-grouped');
  }

  // Steam redraws the page as its filter, switches and data change; the search is typed
  const observer = SE.watch(update, {
    attributes: ['class', 'aria-checked'],
    changesIn: PAGE,
    throttle: 50,
    ignore: (node) => SE.inside(SE.SIDE)(node) || SE.inside(`.${OWN}`)(node),
  });
  const onInput = (e) => {
    if (e.target?.closest?.(PAGE)) update();
  };
  document.addEventListener('input', onInput, true);
  // The mode is in the list's signature: a change redraws it, Off takes it away (a cleared signature
  // read as nothing shown, so Off left the list up)
  const offSettings = SE.settings?.on(update);
  update();

  window.__seAchievementGroups = {
    run,
    destroy() {
      observer?.disconnect?.();
      document.removeEventListener('input', onInput, true);
      offSettings?.();
      clear();
      delete window.__seAchievementGroups;
    },
  };
})(window.__se);
