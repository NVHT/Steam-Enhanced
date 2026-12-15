/*
 * Theme settings › Developer › Record: core/debug-record.js's trace of a window, in every window
 * but menus and toasts, plus Steam's virtual grids (CSSGrid: Home's shelves, collection pages)
 * each frame: where their first drawn row is against where Steam's top spacer says it should be,
 * the rows drawn, covers per row and row height. A grid drawn a row off for a few frames shows here.
 *   SE.debugRecord.record(seconds, onTick) → a promise of this window's text; .running(), .stop()
 * The main window's .start(seconds, onTick) records itself, every other window that runs this
 * (a game's overlay among them; SE.debugWindows, client/shared/debug-report.js) and the Store or
 * Community page it shows (in its browser view, core/core.js runs the same trace) at once, and
 * keeps the whole as text for the debug report: .last().
 * The per-frame reads (rects) are layout reads on every frame: a debug trace's cost, only while
 * it records.
 */
((SE) => {
  window.__seDebugRecord?.destroy();
  const recorder = window.__seRecorder;
  if (!SE?.debug || !recorder) return;
  const { run } = SE;
  const MAIN = Boolean(window.__seClient?.groups?.has('main'));
  const KEY = 'se-debug-record';
  const OFF_PX = 3; // a drawn row this far from its place counts as off
  const PAGE_EXTRA_MS = 3000; // how long past the time the page's recording is waited for
  const OTHER_WAIT_MS = 1000; // how long another window's text is waited for once it's stopped

  // Where an element is laid out, transforms left out (Steam's covers sit in a 3D perspective,
  // which moved their rects as the page scrolled): its offsets summed up the chain
  const laidTop = (el) => {
    let y = 0;
    for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
    return y;
  };

  // Steam's grids on the page: each CSSGrid_Measure's next sibling is the grid's own element
  const gridsOnPage = () => {
    const found = [];
    for (const measure of document.querySelectorAll('.CSSGrid_Measure')) {
      const el = measure.nextElementSibling;
      const grid = el && SE.fromProps(el, 12, (_, f) => (f.stateNode?.m_elGrid && typeof f.stateNode.ComputeLayout === 'function' ? f.stateNode : null));
      if (grid) found.push({ grid, measure, n: found.length + 1 });
    }
    return found;
  };

  // This window, its grids sampled each frame
  const recordWindow = (seconds, onTick) => {
    let grids = gridsOnPage();
    let regrid = 0;
    let off = 0;
    const last = new Map(); // grid → its last state key
    const sample = (note) => {
      // Grids come and go with the page: looked up again twice a second
      if (++regrid % 30 === 0) grids = gridsOnPage();
      for (const { grid, measure, n } of grids) {
        const box = run(() => grid.m_elGrid.current);
        if (!box?.isConnected) continue;
        const rect = box.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) continue;
        const spacer = parseFloat(box.firstElementChild?.style.height) || 0;
        const { iFirstRenderableChild: first = 0, iLastRenderableChild: lastChild = 0 } = grid.state || {};
        const perRow = grid.props?.iItemsPerRow || 1;
        const rowH = run(() => grid.fScaledPaddedChildHeight) || 0;
        // The first drawn cover (after Steam's pad cells): where it is laid out against where the
        // spacer and the grid's own top padding put it
        const cells = box.children[1];
        const firstCell = cells?.querySelector('[role="row"] > *');
        const drawnAt = firstCell ? Math.round(laidTop(firstCell) - laidTop(box)) : null;
        const expected = Math.round(spacer + (parseFloat(getComputedStyle(cells || box).paddingTop) || 0));
        const by = drawnAt == null ? 0 : drawnAt - expected;
        const width = Math.round(measure.getBoundingClientRect().width);
        const key = `${first}-${lastChild}|${perRow}|${rowH}|${width}|${Math.round(by)}`;
        if (last.get(grid) === key) continue;
        last.set(grid, key);
        const offText = Math.abs(by) > OFF_PX ? `, DRAWN ${by > 0 ? '+' : ''}${by}px OFF` : '';
        if (offText) off++;
        note(`grid ${n}: covers ${first}–${lastChild}, ${perRow} a row, row ${rowH}px, measure ${width}px, spacer ${Math.round(spacer)}px${offText}`);
      }
    };
    return recorder.record(seconds, {
      // The window's kind, never its title (a chat window's title is a friend's name)
      where: MAIN ? location.pathname.split('/').slice(-2).join('/') || 'main window' : SE.debug.kind(),
      onTick,
      sample,
      lines: () => [`grid rows drawn off: ${off}`],
      scrub: SE.debug.scrub,
    });
  };

  // The page in the main window's browser view, when it shows one: null when it doesn't answer
  // (Debug mode reaches it with the settings; a page the theme doesn't run on never answers)
  let pageOff = null;
  const recordPage = (seconds) => {
    if (!run(() => SE.browserShown())) return Promise.resolve(null);
    return new Promise((resolve) => {
      const done = (text) => {
        clearTimeout(timer);
        pageOff?.();
        pageOff = null;
        resolve(typeof text === 'string' ? `Page ${SE.debug.scrub(text)}` : null);
      };
      pageOff?.();
      pageOff = SE.settings.pages.on('SteamEnhanced.RecordDone', done);
      const timer = setTimeout(() => done(null), seconds * 1000 + PAGE_EXTRA_MS);
      SE.settings.pages.send('SteamEnhanced.Record', String(seconds));
    });
  };

  // The other windows' recordings, started with this one's. A hidden window's timers run late, so
  // each is stopped as this one ends (its text comes at once); one closed meanwhile never answers
  const recordOthers = (seconds) =>
    (SE.debugWindows?.() || [])
      .filter(({ win }) => win !== window)
      .map(({ win }) => ({ win, done: Promise.resolve(run(() => win.__se.debugRecord.record(seconds))) }));
  const endOthers = (others) =>
    Promise.all(
      others.map(({ win, done }) => {
        run(() => win.__se.debugRecord.stop());
        return Promise.race([done, new Promise((resolve) => setTimeout(resolve, OTHER_WAIT_MS, null))]);
      })
    );

  const start = async (seconds, onTick) => {
    const others = recordOthers(seconds);
    const [own, page] = await Promise.all([recordWindow(seconds, onTick), recordPage(seconds)]);
    const theirs = await endOthers(others);
    const text = [own, ...theirs, page].filter((part) => typeof part === 'string').join('\n\n');
    try {
      localStorage.setItem(KEY, text);
    } catch { /* storage refused (full): the report says there's no recording */ }
    return text;
  };

  SE.debugRecord = {
    record: recordWindow,
    running: recorder.running,
    stop: recorder.stop,
  };
  if (MAIN) {
    Object.assign(SE.debugRecord, {
      start,
      last: () => {
        try {
          return localStorage.getItem(KEY);
        } catch {
          return null; // storage refused: as if none was made
        }
      },
    });
  }

  window.__seDebugRecord = {
    destroy() {
      recorder.stop();
      pageOff?.();
      pageOff = null;
      delete SE.debugRecord;
      delete window.__seDebugRecord;
    },
  };
})(window.__se);
