/*
 * Library › game › Achievements, in the theme's look (achievements-page.css): rarity tiers on every
 * achievement, as on the game page, and the summary's tiers.
 *
 * Rows: Steam's icon component takes the global unlock rate as its own prop
 * (globalUnlockPercentage) beside the achievement; it is read from the fiber, so no extra request
 * is made. Each tiered icon and its row get `data-se-tier` (aura, rate colour), `data-se-tier-locked` when
 * not unlocked, the icon the SE.rarity.fx layer (sparkles and the tier's initial), and the row's
 * rate `data-se-rate` (the tier and the share of players, written over Steam's globe and %).
 * Spoiler-covered hidden achievements stay plain.
 *
 * Summary: what's unlocked by tier, from the player's list (SE.rarity.mine, once per game): a pill
 * per tier in place of Steam's rare count (`data-se-tiers`); mastered (`data-se-done`), the game
 * page's gold trophy tile and word. The wide cover in place of the portrait one.
 */
((SE) => {
  const { C, mark, unmark, fromProps } = SE;
  const { TIERS, tierOf, fmtPct, fx } = SE.rarity;
  window.__seAchievementsPage?.destroy();

  const PAGE = '.gioyPMOZttYFcnmgLnsWf'; // AchievementsPageContainer
  const ICON = `${PAGE} .${C.HiddenLabel_AchievementIconWrapper}`;
  const ROW = '.ZjLfk-YYYg2BeAX0wJt3k'; // AchievementRow
  const RATE = '.duFFD6JnLWyjjpuQrgjmq'; // GlobalProgressSection
  const SUMMARY = `${PAGE} ._2Cap9kDsIiQhd0jROKcZh1`; // SummaryHeading
  const COUNT = '._2d9vai7rjfYszJbUlShoM6'; // UnlockedCount
  const FX = 'se-ach-fx';
  const OWN = 'se-achp-tiers'; // the summary's pills
  const run = {}; // this run's: a list arriving after destroy() or a re-run paints nothing

  // The icon component's props, a few fibers above its wrapper <div>.
  const iconProps = (el) =>
    fromProps(el, 6, (p) => (p.achievement && 'globalUnlockPercentage' in p ? p : null));

  // The game page's achievement tip (client/game-page/achievements.js `withTip`) on each row, in
  // place of Steam's hover card (hidden, achievements-page.css); the icon shown is Steam's last img
  const parts = window.__seGamePageParts;
  // The page's player's unlock time (seconds), on the component wrapping the icon (its `progress`)
  const unlockTime = (el) =>
    fromProps(el, 10, (q) => (q.achievement && 'progress' in q ? q : null))?.progress?.unlock_time;
  function tipFor(el, p) {
    const row = el.closest(ROW);
    if (!row || !p?.achievement || !parts?.withTip) return;
    // Revealed (the setting): a spoiler-covered one named from the player's list
    const box = SE.rarity.reveal() && p.hidden === true ? document.querySelector(SUMMARY) : null;
    // Steam's achievement: `name` / `description` / `api_name` in the current build, `str…` before
    const id = p.achievement.strID || p.achievement.api_name || p.achievement.id;
    const mine = box && id ? lists.get(appOf(box))?.find((x) => x.strID === id) : null;
    const a = mine || p.achievement;
    const secret = p.hidden === true && !mine;
    row.__seAch = {
      name: secret ? SE.t('Hidden achievement') : a.strName || a.name || id || '',
      description: secret ? '' : a.strDescription || a.description || '',
      icon: secret ? '' : [...el.querySelectorAll('img')].pop()?.src || a.strImage || '',
      flAchieved: secret ? undefined : p.globalUnlockPercentage ?? a.flAchieved,
      locked: !p.unlocked,
      rt: a.rtUnlocked || unlockTime(el) || 0,
    };
    parts.withTip(row, () => (el.isConnected ? el : row));
  }

  function decorate(el) {
    const p = iconProps(el);
    tipFor(el, p);
    // `hidden: true` is Steam's spoiler cover: its rarity stays hidden with the rest of it.
    const pct = p?.globalUnlockPercentage;
    const tier = p && p.hidden !== true ? tierOf(pct) : null;
    const locked = !p?.unlocked;
    const row = el.closest(ROW);
    const sig = tier ? `${tier.id}:${locked ? 1 : 0}:${pct}` : '';
    const layer = el.querySelector(`:scope > .${FX}`);
    // Steam draws the rate again on its own (Show Global Stats): a new one is written too
    const rate = row?.querySelector(RATE);
    const rated = !tier || !rate || rate.hasAttribute('data-se-rate');
    if (el.__seTier === sig && Boolean(layer) === Boolean(tier) && rated) return;
    el.__seTier = sig;
    layer?.remove();
    if (!tier) {
      for (const node of [el, row]) {
        unmark(node, 'data-se-tier');
        unmark(node, 'data-se-tier-locked');
      }
      unmark(rate, 'data-se-rate');
      return;
    }
    for (const node of [el, row]) {
      mark(node, 'data-se-tier', tier.id);
      SE.attr(node, 'data-se-tier-locked', locked ? '' : null);
    }
    SE.attr(rate, 'data-se-rate', `${tier.name} · ${SE.t('{pct}% of players', { pct: fmtPct(pct) })}`);
    el.append(fx(tier, locked));
  }

  // The player's list per game: undefined not asked, null none, else the list
  const lists = new Map();
  const appOf = (box) =>
    fromProps(box, 10, (p) => (p.appid && Number.isFinite(Number(p.appid)) ? Number(p.appid) : null));
  const CUP = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4';

  function clearSummary(box) {
    box.querySelectorAll(`.${OWN}, .se-achp-emblem, .se-achp-mastered`).forEach((node) => node.remove());
    unmark(box, 'data-se-tiers');
    unmark(box, 'data-se-done');
    box.querySelectorAll('[data-se-badge]').forEach((node) => unmark(node, 'data-se-badge'));
    box.__seTiers = undefined;
  }

  // The wide cover in place of Steam's portrait one (its ArtworkLink _2fgRWeq…)
  function cover(appid) {
    const link = document.querySelector(`${PAGE} ._2fgRWeqCxu3KBguIv00_qq`);
    if (!link || link.__seCover === appid) return;
    const urls = SE.headerURLs(appid);
    if (!urls.length) return;
    link.querySelector(':scope > .se-achp-cover')?.remove();
    link.__seCover = appid;
    link.append(SE.art.img(urls, 'se-achp-cover', () => link.querySelector(':scope > .se-achp-cover')?.remove()));
  }

  function summary() {
    const box = document.querySelector(SUMMARY);
    if (!box) return;
    const appid = appOf(box);
    if (!appid) return;
    cover(appid);
    if (!lists.has(appid)) {
      lists.set(appid, null);
      SE.rarity.mine(appid).then((list) => {
        if (window.__seAchievementsPage?.run !== run) return;
        lists.set(appid, list);
        update();
      });
      return;
    }
    const list = lists.get(appid);
    const counts = new Map();
    for (const a of list || []) {
      const tier = a.bAchieved ? tierOf(a.flAchieved) : null;
      if (tier) counts.set(tier, (counts.get(tier) || 0) + 1);
    }
    const done = Boolean(list?.length) && list.every((a) => a.bAchieved);
    const row = box.querySelector(COUNT)?.parentElement;
    if (!list || !row) {
      if (box.__seTiers) clearSummary(box);
      return;
    }
    const sig = `${appid}:${[...counts].map(([t, n]) => `${t.id}${n}`).join()}:${done}`;
    if (box.__seTiers === sig && (!counts.size || row.querySelector(`:scope > .${OWN}`))) return;
    clearSummary(box);
    box.__seTiers = sig;
    // Mastered: the game page's gold trophy tile and its word, in place of Steam's badge
    if (done) {
      const emblem = document.createElement('span');
      emblem.className = 'se-ach-banner-emblem se-achp-emblem';
      emblem.setAttribute('aria-hidden', 'true');
      emblem.innerHTML = `<svg viewBox="0 0 24 24"><path d="${CUP}"/></svg>${'<i class="se-ach-spark"></i>'.repeat(4)}`;
      box.prepend(emblem);
      const word = document.createElement('span');
      word.className = 'se-achp-mastered';
      word.textContent = SE.t('Mastered');
      row.before(word);
      mark(box, 'data-se-done');
      // Steam's badge: the outermost box around its svg that holds none of the text
      const svg = [...box.querySelectorAll('svg')].find((node) => !emblem.contains(node));
      let badge = svg;
      while (badge && badge.parentElement !== box && !badge.parentElement.querySelector(COUNT)) badge = badge.parentElement;
      if (badge) mark(badge, 'data-se-badge');
    }
    if (!counts.size) return;
    const pills = document.createElement('span');
    pills.className = OWN;
    for (const tier of TIERS) {
      const n = counts.get(tier);
      if (!n) continue;
      const pill = pills.appendChild(document.createElement('span'));
      pill.className = 'se-achp-tier';
      pill.dataset.seTier = tier.id;
      pill.textContent = SE.t('{n} {tier}', { n, tier: tier.name });
    }
    row.append(pills);
    mark(box, 'data-se-tiers');
  }

  // "N friends play this game" (FriendCompareBox _3yQg8Im…, or _2lSMTrl… comparing; its button in a
  // ControlBox _2gL71Yq…) as a chip after playtime (PlaytimeItems _3qW-w_8…). Steam's line (its
  // count, then a link opening the friends who play) is hidden; the chip copies its words in a
  // playtime chip's text classes, and a click on it is passed to Steam's link.
  const CONTROL = '._2gL71Yq-HzVI9oOGyWu3jH';
  let moved = null; // Steam's line, hidden

  // The outermost box around the words that holds no control
  function lineIn(box) {
    let line = [...box.querySelectorAll('*')].find((node) =>
      !node.closest(`${CONTROL}, button`) && !node.firstElementChild && node.textContent.trim());
    while (line && line.parentElement !== box && !line.parentElement.querySelector(CONTROL)) line = line.parentElement;
    return line || null;
  }

  function friends() {
    const box = document.querySelector(CMP_BOX);
    const items = document.querySelector(`${PAGE} ._3qW-w_839W6G9A6h4vA3p1`);
    let chip = items?.querySelector(':scope > .se-achp-friends');
    const line = box && lineIn(box);
    if (!items || !line) {
      chip?.remove();
      return;
    }
    moved = line;
    mark(line, 'data-se-moved');
    if (!chip) {
      chip = items.appendChild(document.createElement('div'));
      chip.className = 'se-achp-friends';
      chip.setAttribute('role', 'button');
      chip.tabIndex = 0;
      chip.append(document.createElement('span'));
      const open = () => {
        const leaves = [...moved.querySelectorAll('*')].filter((node) => !node.firstElementChild && node.textContent.trim());
        (moved.querySelector('a, [role="button"], [tabindex]') || leaves.pop() || moved).click();
      };
      chip.addEventListener('click', open);
      chip.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        open();
      });
    }
    const words = chip.firstChild;
    // A playtime chip's words (not its separator _2v8lnOh…, hidden here, which a chip also holds)
    const like = [...items.querySelectorAll(':scope > div:not(.se-achp-friends) *')].find((node) =>
      !node.firstElementChild && node.textContent.trim() && !node.closest('._2v8lnOhHPKk5DrlAD0yAwc'));
    if (like && words.className !== like.className) words.className = like.className;
    // Word by word: the count and the link are apart, with no space between them in the text
    const text = [...line.querySelectorAll('*')]
      .filter((node) => !node.firstElementChild)
      .map((node) => node.textContent.trim())
      .filter(Boolean)
      .join(' ') || line.textContent.trim();
    if (words.textContent !== text) words.textContent = text;
  }

  /*
   * Comparing (the box's Open state, _2lSMTrl…): a player's bar turns gold once all is unlocked
   * (data-se-done on its track, Background _1i6AhxS…). Steam lays that bar out as a grid of
   * `<unlocked>fr` per set, then `<locked>fr`, in its inline style: a last 0fr is mastered.
   */
  function comparing() {
    const box = document.querySelector(`${PAGE} .${CMP_OPEN}`);
    for (const track of box?.querySelectorAll('._1i6AhxSEgz1FAUyiEt1Xsk') || []) {
      if (!track.querySelector(':scope > ._3WOeX9PHv29FSw4EKlG77h')) continue;
      const frs = (track.getAttribute('style') || '').match(/[\d.]+fr/g);
      SE.attr(track, 'data-se-done', frs && parseFloat(frs[frs.length - 1]) === 0 ? '' : null);
    }
  }

  /*
   * Reveal hidden achievements (the setting). On: Steam's own reveal, its hidden summary's click
   * (HiddenContent _1k0JDUg…, gone once revealed). Off: the groups Steam revealed are its table's
   * state, a Set of group ids in the hook right after a Map of folded groups (its useState pair, sp.js):
   * emptied, the summary comes back.
   */
  const HIDDEN = `${PAGE} ._1k0JDUgLJn2C81slOn9tE`;
  const TABLE = `${PAGE} .${C.AchievementsTable}`;
  const kind = (v) => Object.prototype.toString.call(v);
  const setHook = (f) => {
    let prev = null;
    for (let h = f?.memoizedState; h && typeof h === 'object' && 'next' in h; prev = h, h = h.next) {
      if (kind(h.memoizedState) === '[object Set]' && h.queue?.dispatch && kind(prev?.memoizedState) === '[object Map]') return h;
    }
    return null;
  };
  // The component holding them (Steam's, with typeFilter and compareTo props) sits inside the
  // table, under its wrappers: searched down from the table's fiber, then up
  const revealedState = (table) => {
    const start = SE.liveFiber(table);
    const stack = start?.child ? [start.child] : [];
    for (let seen = 0; stack.length && seen < 300; seen++) {
      const f = stack.pop();
      const hook = setHook(f);
      if (hook) return hook;
      if (f.sibling) stack.push(f.sibling);
      if (f.child) stack.push(f.child);
    }
    for (let f = start, depth = 0; f && depth < 8; f = f.return, depth++) {
      const hook = setHook(f);
      if (hook) return hook;
    }
    return null;
  };
  function reveal() {
    if (SE.rarity.reveal()) document.querySelector(HIDDEN)?.click();
  }
  // Only a switch to Off folds them again: with it off, the summary's own click still reveals
  let wasOn = SE.rarity.reveal();
  function revealChanged() {
    const on = SE.rarity.reveal();
    if (on === wasOn) return;
    wasOn = on;
    if (on) return reveal();
    const table = document.querySelector(TABLE);
    const hook = table && revealedState(table);
    // An updater: the fiber read may be the older copy, its Set still the empty one before the reveal
    hook?.queue.dispatch((set) => (set.size ? new Set() : set));
  }

  /*
   * Compare to friends beside the filter dropdowns, in their look (achievements-page.css). Steam
   * draws it in a row of its own (FriendCompareBox _3yQg8Im…) above the toolbar, whose dropdowns
   * sit in one row group (the type filter, a ControlBox _2gL71Yq… of the bare variant, then the set
   * filter). Moving Steam's node would break React's next insert there, so the row is lifted out of
   * the flow (data-se-cmp, over its scrolling panel, DesktopPanel _3QiLME_…) and moved by a
   * translate onto room kept at the group's end (`--se-cmp-room`). While comparing (the box's Open
   * state, _2lSMTrl…, the class swapped on the same box) only the picker's own row goes, lifted
   * over the box: the box's widest child around the picker that holds no player's bar (Unlocked
   * _3WOeX9P…). The box's child it leaves (the count's row, its count hidden: friends()) collapses
   * and the line under it (an empty leaf) goes (data-se-cmp-gone).
   */
  const CMP_BOX = `${PAGE} ._3yQg8ImDrqj78xIoWem3m5, ${PAGE} ._2lSMTrlRCO3dEI-pM3uZt6`;
  const CMP_OPEN = '_2lSMTrlRCO3dEI-pM3uZt6';
  const CMP_TRIGGER = '._2gL71Yq-HzVI9oOGyWu3jH.xqG5GdDEeYauX2ots2DLl';
  const FILTER = `${PAGE} ._2gL71Yq-HzVI9oOGyWu3jH[role="combobox"]:not(.xqG5GdDEeYauX2ots2DLl)`;
  const cmp = { row: null, group: null, trigger: null, filter: null, kids: 0, x: 0, y: 0, room: 0, frame: 0, gone: [] };
  // Placed from the observer itself: it runs after the frame's layout, so its reads cost nothing
  // (from a frame callback they paid Steam's pending layout, ~20–45 ms each on this page)
  const cmpSize = new ResizeObserver(() => placeCompare(true));
  const placeSoon = () => {
    cmp.frame ||= requestAnimationFrame(() => placeCompare(false));
  };
  function untuckCompare() {
    cmpSize.disconnect();
    if (cmp.frame) cancelAnimationFrame(cmp.frame);
    for (const node of [cmp.row, cmp.row?.parentElement, cmp.group]) {
      unmark(node, 'data-se-cmp');
      node?.style.removeProperty('--se-cmp-x');
      node?.style.removeProperty('--se-cmp-y');
      node?.style.removeProperty('--se-cmp-room');
    }
    for (const node of cmp.gone) unmark(node, 'data-se-cmp-gone');
    Object.assign(cmp, { row: null, group: null, trigger: null, filter: null, kids: 0, x: 0, y: 0, room: 0, frame: 0, gone: [] });
  }
  // Which boxes: from the DOM alone (no geometry), run with each pass
  function tuckCompare() {
    const box = document.querySelector(CMP_BOX);
    const trigger = box?.querySelector(CMP_TRIGGER);
    const filter = trigger && [...document.querySelectorAll(FILTER)].find((node) => !box.contains(node));
    const group = filter?.parentElement?.parentElement;
    let row = box?.parentElement;
    if (trigger && box.classList.contains(CMP_OPEN)) {
      row = trigger;
      while (row.parentElement !== box && !row.parentElement.querySelector('._3WOeX9PHv29FSw4EKlG77h')) row = row.parentElement;
    }
    if (!trigger || !group || !row?.parentElement) {
      if (cmp.row) untuckCompare();
      return;
    }
    const kids = row.parentElement.childElementCount;
    if (cmp.row === row && cmp.group === group && cmp.trigger === trigger && cmp.filter === filter && cmp.kids === kids) return;
    untuckCompare();
    Object.assign(cmp, { row, group, trigger, filter, kids });
    mark(row.parentElement, 'data-se-cmp', 'panel');
    mark(row, 'data-se-cmp', 'row');
    mark(group, 'data-se-cmp', 'group');
    if (box.classList.contains(CMP_OPEN)) {
      let top = row;
      while (top.parentElement !== box) top = top.parentElement;
      cmp.gone = [...box.children].filter((node) => node === top
        ? node !== row
        : !node.firstElementChild && !node.textContent.trim());
      for (const node of cmp.gone) mark(node, 'data-se-cmp-gone', node === top ? 'top' : 'rule');
    }
    // The toolbar moves as the boxes above it grow (the summary, its cover, arriving after): each of
    // the panel's own boxes is watched too, as a size change there is the only sign of the move
    // (comparing, the players' grid below the picker's row grows the box)
    for (const node of [group, trigger, filter, box, ...row.parentElement.children]) if (node !== row) cmpSize.observe(node);
    placeSoon();
  }
  // Reads, then writes: the room its width and the group's gap, then the shift onto that room
  function placeCompare(observed) {
    if (!observed) cmp.frame = 0;
    const { row, group, trigger, filter } = cmp;
    if (!row?.isConnected || !trigger.isConnected) return;
    const at = trigger.getBoundingClientRect();
    const end = group.getBoundingClientRect().right;
    const spot = filter.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(group).columnGap) || 0;
    const room = Math.ceil(at.width + gap);
    // A new room resizes the observed group: written from the observer, that change would loop it
    // (Chromium reports the loop as an error), so the next frame writes it
    if (observed && room !== cmp.room) return placeSoon();
    cmp.room = room;
    cmp.x += end - at.width - at.left;
    cmp.y += spot.top + (spot.height - at.height) / 2 - at.top;
    SE.cssVar(group, '--se-cmp-room', `${room}px`);
    SE.cssVar(row, '--se-cmp-x', `${Math.round(cmp.x)}px`);
    SE.cssVar(row, '--se-cmp-y', `${Math.round(cmp.y)}px`);
  }

  function update() {
    try {
      tuckCompare();
    } catch { /* Steam's toolbar changed: Compare stays in its own row */ }
    try {
      revealChanged(); // a change heard here too: the settings window's may land before its event
      reveal();
    } catch { /* Steam's hidden summary changed: it keeps its own click */ }
    try {
      friends();
    } catch { /* Steam's friends' box changed: it stays where Steam puts it */ }
    try {
      comparing();
    } catch { /* Steam's compare view changed: its own count and bars stay */ }
    for (const el of document.querySelectorAll(ICON)) {
      try {
        decorate(el);
      } catch { /* one step failing (Steam's markup changed) leaves the others running */ }
    }
    try {
      summary();
    } catch { /* Steam's summary changed: its own look stays */ }
  }

  // Rates arrive after the rows: Steam re-renders the icons then (their glow class changes), and the
  // summary comes with the player's data. Only the page's classes: any in the window (a hover) ran
  // the pass over every icon.
  const observer = SE.watch(update, {
    attributes: ['class'],
    changesIn: PAGE,
    throttle: 50,
    ignore: SE.inside(SE.SIDE),
  });
  const offSettings = SE.settings?.on(() => requestAnimationFrame(revealChanged));
  update();

  window.__seAchievementsPage = {
    run,
    destroy() {
      observer.disconnect();
      untuckCompare();
      offSettings?.();
      for (const el of document.querySelectorAll(`${PAGE} .${FX}`)) el.remove();
      for (const el of document.querySelectorAll(`${PAGE} [data-se-tier]`)) {
        unmark(el, 'data-se-tier');
        unmark(el, 'data-se-tier-locked');
        el.__seTier = undefined;
      }
      for (const el of document.querySelectorAll(`${PAGE} [data-se-rate]`)) unmark(el, 'data-se-rate');
      const box = document.querySelector(SUMMARY);
      if (box) clearSummary(box);
      for (const node of document.querySelectorAll(`${PAGE} .se-achp-friends`)) node.remove();
      for (const node of document.querySelectorAll(`${PAGE} [data-se-moved]`)) unmark(node, 'data-se-moved');
      for (const node of document.querySelectorAll(`${PAGE} .${CMP_OPEN} [data-se-done]`)) unmark(node, 'data-se-done');
      for (const img of document.querySelectorAll(`${PAGE} .se-achp-cover`)) {
        img.parentElement.__seCover = undefined;
        img.remove();
      }
      for (const row of document.querySelectorAll(`${PAGE} ${ROW}`)) row.__seAch = undefined; // its tip shows nothing
      delete window.__seAchievementsPage;
    },
  };
})(window.__se);
