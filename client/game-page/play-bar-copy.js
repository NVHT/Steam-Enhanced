/*
 * Game page › play bar copy: Steam Families' copy row under the bar ("From your Steam library.
 * Change preferred copy", Steam's SharedLibrary row, shown when the family holds more than one
 * copy) made the bar a row taller. It becomes a stat in the bar's row of stats: "Copy" over
 * Steam's own words for whose copy it is, and a "Change" that clicks Steam's own link, so its
 * chooser and the copy Steam launches stay Steam's. Steam's row stays, hidden
 * (data-se-copy-row, play-bar.css), as the source of truth; the stat follows it each pass.
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { CONTAINER, drop, own } = ns;

  const { C, mark, unmark } = SE;

  const SHARED_ROW = `.${C.SharedLibrary}`;
  const CHOOSE = `.${C.ChooseButton}`;
  const STATS = `.${C.GameStatsSection}`;
  const STAT = 'se-copy-stat';

  // Run again (a dev reload): the last run's stats go, drawn again by this one
  document.querySelectorAll(`.${STAT}`).forEach(drop);

  // Steam's words for whose copy it is: the row's text without its button's, no closing stop
  function wordsOf(row) {
    let text = '';
    for (const node of row.childNodes) {
      if (node.nodeType === 1 && node.matches(CHOOSE)) continue;
      text += node.textContent;
    }
    return text.replace(/\s+/g, ' ').trim().replace(/[.。]$/u, '');
  }

  function onChange(event) {
    const stat = event.currentTarget.closest(`.${STAT}`);
    stat?.seRow?.querySelector(CHOOSE)?.click();
  }

  // Steam's stat class after ours: own() counts its first class as the theme's. Inside it, plain
  // elements (own() would list Steam's label classes for destroy() to remove), label over value
  // as Steam's stats draw them
  function build() {
    const stat = own('div', `${STAT} ${C.GameStat}`);
    const text = SE.el('div', 'se-copy-text');
    const label = SE.el('div', C.PlayBarLabel);
    label.textContent = SE.t('Copy [game copy]');
    const value = SE.el('div', `se-copy-value ${C.PlayBarDetailLabel}`);
    const words = SE.el('span', 'se-copy-words');
    const change = SE.el('button', 'se-copy-change');
    change.type = 'button';
    change.textContent = SE.t('Change');
    change.addEventListener('click', onChange);
    value.append(words, change);
    text.append(label, value);
    stat.append(text);
    return stat;
  }

  function placeCopy() {
    const rows = new Set();
    for (const row of document.querySelectorAll(SHARED_ROW)) {
      const stats = row.closest(CONTAINER)?.querySelector(STATS);
      if (!stats) continue;
      rows.add(row);
      let stat = stats.querySelector(`:scope > .${STAT}`);
      if (!stat) stat = build();
      stat.seRow = row;
      const words = wordsOf(row);
      const shown = stat.querySelector('.se-copy-words');
      if (shown.textContent !== words) shown.textContent = words;
      stat.querySelector('.se-copy-change').hidden = !row.querySelector(CHOOSE);
      // Appended last: React inserts its own children before ours
      if (stats.lastElementChild !== stat) stats.appendChild(stat);
      mark(row, 'data-se-copy-row');
    }
    // A stat whose row went (another game, a single copy now) goes with it
    for (const stat of document.querySelectorAll(`.${STAT}`)) {
      if (!rows.has(stat.seRow)) {
        if (stat.seRow) unmark(stat.seRow, 'data-se-copy-row');
        drop(stat);
      }
    }
  }

  Object.assign(ns, { placeCopy });
})(window.__se);
