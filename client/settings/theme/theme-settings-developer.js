/*
 * The theme's settings, continued (theme-settings.js, listed just before): the Developer tab's
 * page. Its settings, then the errors Debug mode keeps, live and newest first (each its time,
 * window, place and message, its stack folded), and the bug report: Copy report
 * (client/shared/debug-report.js) and Record (client/shared/debug-record.js). Neither is a
 * setting, so search doesn't list them.
 *   window.__seThemeSettingsParts.developer(kit, items) → the page's parts; kit is the view's
 *   { doc, make, button, heading, sections, update(fn), cleanup(fn) }: update runs fn after each
 *   settings change, cleanup as the page is drawn again or the view goes.
 */
((SE) => {
  const parts = (window.__seThemeSettingsParts ||= {});
  const { run, t } = SE;

  const RECORD_S = 15;
  const DONE_MS = 2000; // how long Copied or Recorded shows

  // The window kinds SE.debug notes (core/runtime.js windowKind; web: core/core.js's page)
  const WINDOWS = {
    main: () => t('Main window'),
    overlay: () => t('Game overlay'),
    toast: () => t('Notification'),
    menu: () => t('Menu'),
    web: () => t('Web page'),
    window: () => t('Window'),
  };

  // The file and line an error came from: its stack's first frame
  const fileOf = (stack) => /([\w.-]+\.js):(\d+)/.exec(stack || '')?.slice(1, 3).join(':') || '';

  parts.developer = (kit, items) => {
    const { doc, make, button, heading, sections, update, cleanup } = kit;
    const locale = window.__seI18n?.locale;

    // A row as every settings row: its icon tile, its name and line, then its button
    const actionRow = (icon, label, hint, control) => {
      const node = make('div', 'se-ts-row');
      const tile = make('span', 'se-ts-row-icon');
      tile.setAttribute('aria-hidden', 'true');
      tile.style.setProperty('--se-ts-icon', `var(${icon})`);
      const text = make('div', 'se-ts-text');
      text.append(make('div', 'se-ts-label', label), make('div', 'se-ts-hint', hint));
      node.append(tile, text, control);
      return node;
    };

    // A button whose words say how it went for a moment, then go back
    const flash = (node, text, back) => {
      node.textContent = text;
      const timer = setTimeout(() => {
        node.textContent = back;
      }, DONE_MS);
      cleanup(() => clearTimeout(timer));
    };

    /* ---------- Errors ---------- */

    const when = (at) => {
      const date = new Date(at);
      const today = date.toDateString() === new Date().toDateString();
      return run(() => date.toLocaleString(locale, today ? { timeStyle: 'medium' } : { dateStyle: 'short', timeStyle: 'medium' })) || date.toISOString();
    };

    const errorRow = (error, opened) => {
      const node = make('div', 'se-ts-row se-ts-error');
      const tile = make('span', 'se-ts-row-icon');
      tile.setAttribute('aria-hidden', 'true');
      tile.style.setProperty('--se-ts-icon', 'var(--se-icon-warning)');
      const text = make('div', 'se-ts-text');
      const place = [when(error.at), (WINDOWS[error.win] || WINDOWS.window)(), error.where, fileOf(error.stack)].filter(Boolean).join(' · ');
      text.append(make('div', 'se-ts-label', String(error.message || t('No message'))), make('div', 'se-ts-hint', place));
      if (error.stack) {
        const fold = make('details', 'se-ts-stack');
        fold.dataset.key = `${error.at}|${error.message}`;
        fold.open = opened.has(fold.dataset.key);
        fold.append(make('summary', 'se-ts-stack-toggle', t('Stack')), make('pre', '', String(error.stack).split(' | ').join('\n')));
        text.append(fold);
      }
      node.append(tile, text);
      return node;
    };

    const count = make('span', 'se-ts-hint');
    const clear = button('se-ts-action', t('Clear'));
    clear.setAttribute('data-se-clear', '');
    clear.addEventListener('click', () => SE.debug.clear());
    const tools = make('div', 'se-ts-tools');
    tools.append(count, clear);
    const list = make('div', 'se-ts-rows');
    list.setAttribute('aria-live', 'polite');

    // Drawn again whenever the kept list or Debug mode changes; open stacks stay open
    const drawErrors = () => {
      const on = SE.settings.get('debug-mode') === 'on';
      const errors = on ? SE.debug.errors().reverse() : [];
      count.textContent = errors.length ? t.n(errors.length, '{n} error', '{n} errors') : '';
      clear.hidden = !errors.length;
      if (!on) {
        list.replaceChildren(make('p', 'se-ts-empty', t('Turn on Debug mode to keep the errors the theme meets, in every window.')));
        return;
      }
      if (!errors.length) {
        list.replaceChildren(make('p', 'se-ts-empty', t('No errors kept. They show here as they happen.')));
        return;
      }
      const opened = new Set([...list.querySelectorAll('.se-ts-stack[open]')].map((node) => node.dataset.key));
      list.replaceChildren(...errors.map((error) => errorRow(error, opened)));
    };
    update(drawErrors);
    cleanup(SE.debug.subscribe(drawErrors));

    /* ---------- The bug report ---------- */

    const copy = button('se-ts-action', t('Copy report'));
    copy.setAttribute('aria-live', 'polite');
    copy.disabled = !SE.debugReport;
    copy.addEventListener('click', async () => {
      const report = await Promise.resolve(run(() => SE.debugReport())).catch(() => null);
      const done = report && (await SE.copy(report, doc.defaultView));
      if (copy.isConnected) flash(copy, done ? t('Copied') : t('Not copied'), t('Copy report'));
    });

    const record = button('se-ts-action', t('Record {n} s', { n: RECORD_S }));
    record.setAttribute('data-se-record', '');
    record.setAttribute('aria-live', 'polite');
    record.disabled = !SE.debugRecord?.start;
    record.addEventListener('click', async () => {
      if (SE.debugRecord.running()) return;
      record.disabled = true;
      await SE.debugRecord.start(RECORD_S, (left) => {
        if (record.isConnected) record.textContent = t('Recording… {n} s', { n: left });
      });
      if (!record.isConnected) return;
      record.disabled = false;
      flash(record, t('Recorded'), t('Record {n} s', { n: RECORD_S }));
    });

    const report = make('div', 'se-ts-rows');
    report.append(
      actionRow('--se-icon-report', t('Debug report'), t('Copies the theme, Steam and Millennium versions, your plugins, the settings you changed and the errors Debug mode kept, to paste into a bug report. Nothing about your account, friends or folders.'), copy),
      actionRow('--se-icon-record', t('Record'), t("For jitter, flashing or freezes, which throw no error: press Record, go to the problem in any Steam window, a game's overlay too, and make it happen until the time is up. A Store or Community page showing as you press it is recorded too. The recording goes into the report."), record)
    );

    return [...sections(items), heading(t('Errors'), tools), list, heading(t('Bug report')), report];
  };
})(window.__se);
