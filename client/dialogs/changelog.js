/*
 * The changelog dialog (changelog.css): the newest CHANGELOG.md entry, read from the installed
 * theme so the notes live in one place, over the main window in Steam's dialog frame
 * (__seMillenniumWindow.themeDialog): the mark, What's new and the version over its date, the
 * entry's summary, its changes under their area labels, a link to the full changelog on GitHub
 * and Got it. Opens by itself once after the theme updates to a new version (localStorage
 * se-changelog-seen; a first install only notes the version), once the window shows (the
 * startup cover and the splash gone), and from Theme settings' version line
 * (window.__seChangelog.open()). An update that raises RESET_ASK also recommends resetting Theme
 * settings to their defaults (a card under the summary, its Reset settings button; never forced),
 * once, to a user with any setting changed, opening the dialog for them first install or not.
 */
((SE) => {
  window.__seChangelog?.destroy();
  const { t } = SE;
  const SEEN = 'se-changelog-seen';
  // Raise to recommend the reset again with an update (se-settings-reset-asked keeps the last asked)
  const RESET_ASK = 1;
  const ASKED = 'se-settings-reset-asked';
  const FULL = 'https://github.com/NVHT/Steam-Enhanced/blob/main/CHANGELOG.md';
  const FILE = document.currentScript?.src ? new URL('../../CHANGELOG.md', document.currentScript.src).href : null;

  /*
   * The newest entry: `## 1.6.6 · Nov 29, 2026`, a `>` summary, then `**Area**` labels each over
   * its `- ` items, up to the entry's end (`<br>`, or the next entry's anchor)
   */
  function parse(text) {
    const lines = text.split(/\r?\n/);
    const at = lines.findIndex((line) => /^## \d/.test(line));
    if (at < 0) return null;
    const [version, date = ''] = lines[at].slice(3).split('·').map((part) => part.trim());
    const entry = { version, date, summary: '', groups: [] };
    for (const line of lines.slice(at + 1)) {
      if (/^<br>|^<a name=|^<details>|^## /.test(line.trim())) break;
      const label = line.match(/^\*\*(.+)\*\*\s*$/);
      if (line.startsWith('>')) entry.summary += `${entry.summary ? ' ' : ''}${line.replace(/^>\s?/, '')}`;
      else if (label) entry.groups.push({ label: label[1], items: [] });
      else if (/^- /.test(line) && entry.groups.length) entry.groups.at(-1).items.push(line.slice(2));
    }
    return entry.version ? entry : null;
  }

  let request = null;
  const newest = () =>
    (request ??= FILE
      ? fetch(FILE, { cache: 'no-store' })
          .then((response) => (response.ok ? response.text() : ''))
          .then(parse)
          .catch(() => null)
      : Promise.resolve(null));

  // Markdown's inline marks as nodes: **bold**, `code`, [a link](…) as its words
  function inline(doc, text) {
    const frag = doc.createDocumentFragment();
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/);
    for (const part of parts) {
      if (!part) continue;
      let node;
      if (/^\*\*.+\*\*$/.test(part)) node = SE.el('b', '', part.slice(2, -2));
      else if (/^`.+`$/.test(part)) node = SE.el('code', '', part.slice(1, -1));
      else node = doc.createTextNode(part.replace(/^\[([^\]]+)\]\([^)]+\)$/, '$1'));
      frag.append(node);
    }
    return frag;
  }

  function draw(box, entry, close) {
    const doc = box.ownerDocument;
    // This window's document: themeDialog shows the box here (millennium-window.js)
    const make = SE.el;

    const head = make('header', 'se-chlog-head');
    const mark = make('span', 'se-chlog-mark');
    mark.setAttribute('aria-hidden', 'true');
    const titles = make('div', 'se-chlog-titles');
    const title = make('h2', 'se-chlog-title', `Steam Enhanced ${entry.version}`);
    title.id = 'se-chlog-title';
    titles.append(make('div', 'se-chlog-eyebrow', t("What's new")), title);
    head.append(mark, titles);
    if (entry.date) head.append(make('span', 'se-chlog-date', entry.date));
    box.setAttribute('aria-labelledby', title.id);

    const body = make('div', 'se-chlog-body');
    if (entry.summary) body.append(make('p', 'se-chlog-summary', entry.summary));
    if (resetDue()) {
      asked();
      body.append(resetCard());
    }
    for (const group of entry.groups) {
      const section = make('section', 'se-chlog-group');
      const list = make('ul', 'se-chlog-list');
      for (const item of group.items) {
        const row = make('li');
        row.append(inline(doc, item));
        list.append(row);
      }
      section.append(make('h3', 'se-chlog-label', group.label), list);
      body.append(section);
    }

    const foot = make('footer', 'se-chlog-foot');
    const full = make('button', 'se-chlog-full', t('Full changelog'));
    full.type = 'button';
    full.addEventListener('click', () => {
      SE.steamCall('System', 'OpenInSystemBrowser', `${FULL}#v${entry.version.replace(/\./g, '-')}`);
    });
    const ok = make('button', 'se-chlog-ok', t('Got it'));
    ok.type = 'button';
    ok.addEventListener('click', close);
    foot.append(full, ok);

    box.append(head, body, foot);
    ok.focus({ preventScroll: true });
  }

  // The reset recommended: Theme settings back to their defaults on a press, Home's panels and the
  // rest kept
  function resetCard() {
    const card = SE.el('div', 'se-chlog-reset');
    const text = SE.el('div', 'se-chlog-reset-text');
    text.append(
      SE.el('strong', '', t('Reset your theme settings?')),
      SE.el('span', '', t('This update works best from the defaults. Home, the dock and your other choices stay.')),
    );
    const button = SE.el('button', 'se-chlog-full se-chlog-reset-btn', t('Reset settings'));
    button.type = 'button';
    button.addEventListener('click', () => {
      SE.settings?.reset(SE.settings.changedKeys());
      button.textContent = t('Settings reset');
      button.disabled = true;
    });
    card.append(text, button);
    return card;
  }

  let open = null; // the dialog on screen
  function show() {
    if (open) return true;
    const dialogs = window.__seMillenniumWindow?.themeDialog;
    if (!dialogs) return false;
    newest().then((entry) => {
      if (!entry || open) return;
      open = dialogs('se-chlog', (box, close) => {
        draw(box, entry, close);
        return () => {
          open = null;
        };
      });
    });
    return true;
  }

  const seen = () => {
    try {
      return localStorage.getItem(SEEN);
    } catch {
      return null; /* storage refused: treated as a first install, nothing shown */
    }
  };
  const resetDue = () => {
    try {
      return Number(localStorage.getItem(ASKED)) < RESET_ASK && (SE.settings?.changedKeys?.() || []).length > 0;
    } catch {
      return false; /* storage refused: nothing recommended */
    }
  };
  const asked = () => {
    try {
      localStorage.setItem(ASKED, String(RESET_ASK));
    } catch { /* storage refused: recommended again next time */ }
  };
  const note = (version) => {
    try {
      localStorage.setItem(SEEN, version);
    } catch { /* storage refused: the dialog may show again next start */ }
  };

  // The window shown: the loader's startup cover lifted (data-se-styled) and the splash gone
  const root = document.documentElement;
  const shown = () => root.hasAttribute('data-se-styled') && !document.getElementById('se-entrance');
  let watcher = null;
  let alive = true;

  SE.themeVersion?.().then((version) => {
    if (!version || !alive) return;
    const last = seen();
    const reset = resetDue();
    if (last === version && !reset) return;
    note(version);
    if (!last && !reset) return; // a first install: nothing changed for this user
    const go = () => {
      watcher?.disconnect();
      watcher = null;
      SE.settled(() => {
        if (alive) show();
      });
    };
    if (shown()) return go();
    // Its own observer, on <html> only, until the window shows: the cover's mark and the splash
    // live there, outside the shared observer's <body>
    watcher = new MutationObserver(() => shown() && go());
    watcher.observe(root, { attributes: true, attributeFilter: ['data-se-styled'], childList: true });
  });

  window.__seChangelog = {
    open: show,
    destroy() {
      alive = false;
      watcher?.disconnect();
      open?.close();
      open = null;
      delete window.__seChangelog;
    },
  };
})(window.__se);
