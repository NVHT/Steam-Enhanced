/*
 * Theme settings › Developer › Record (main window): a timed trace for what throws no error,
 * jitter, flashing and stalls, kept as text for the debug report (client/shared/debug-report.js).
 * Nothing runs until Record is pressed, and all of it stops when the time is up. While it runs:
 *   - Steam's virtual grids (CSSGrid: Home's shelves, collection pages) each frame: where their
 *     first drawn row is against where Steam's top spacer says it should be, the rows drawn,
 *     covers per row and row height. A grid drawn a row off for a few frames shows here.
 *   - the scroll box that scrolls: a step back while scrolling down (or the reverse)
 *   - Chromium's layout shifts (the elements that moved), long tasks and slow frames
 *   - elements whose src, class or style keep changing, and pictures loaded again and again
 * The per-frame reads (rects) are layout reads on every frame: a debug trace's cost, only while
 * it records. No text from the page is kept, only tags, classes and the theme's marks.
 */
((SE) => {
  window.__seDebugRecord?.destroy();
  if (!SE?.debug || !window.__seClient?.groups?.has('main')) return;
  const { run } = SE;
  const KEY = 'se-debug-record';
  const MAX_EVENTS = 300;
  const CHURN_SHOWN = 12;
  const CHURN_MIN = 6; // changes in the recording before an element counts as churning
  const OFF_PX = 3; // a drawn row this far from its place counts as off

  let current = null; // the recording running: { stop() }

  // An element as its tag, first classes and the theme's marks: no text, no ids
  const describe = (el) => {
    if (!el?.tagName) return '?';
    const classes = [...el.classList].slice(0, 3).join('.');
    const marks = [...el.attributes].filter((a) => a.name.startsWith('data-se-')).map((a) => a.name.slice(8)).slice(0, 3);
    return `${el.tagName.toLowerCase()}${classes ? `.${classes}` : ''}${marks.length ? `[${marks.join(',')}]` : ''}`;
  };
  const path = (el) => [el?.parentElement, el].filter(Boolean).map(describe).join(' > ');
  // Where an element is laid out, transforms left out (Steam's covers sit in a 3D perspective,
  // which moved their rects as the page scrolled): its offsets summed up the chain
  const laidTop = (el) => {
    let y = 0;
    for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
    return y;
  };
  const short = (url) => SE.debug.scrub(String(url || '').replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/\?.*$/, '')).slice(-80);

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

  const record = (seconds, onTick) =>
    new Promise((resolve) => {
      current?.stop();
      const started = performance.now();
      const events = [];
      const note = (text) => {
        if (events.length < MAX_EVENTS) events.push(`${((performance.now() - started) / 1000).toFixed(3)}s ${text}`);
      };
      const counts = { frames: 0, slow: 0, worstFrame: 0, longTasks: 0, longWorst: 0, longTotal: 0, shifts: 0, gridOff: 0, scrollBack: 0 };

      /* Grids: their state each frame, noted when it changes */
      let grids = gridsOnPage();
      const last = new Map(); // grid → its last state key
      const sampleGrids = () => {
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
          const off = drawnAt == null ? 0 : drawnAt - expected;
          const width = Math.round(measure.getBoundingClientRect().width);
          const key = `${first}-${lastChild}|${perRow}|${rowH}|${width}|${Math.round(off)}`;
          if (last.get(grid) === key) continue;
          last.set(grid, key);
          const offText = Math.abs(off) > OFF_PX ? `, DRAWN ${off > 0 ? '+' : ''}${off}px OFF` : '';
          if (offText) counts.gridOff++;
          note(`grid ${n}: covers ${first}–${lastChild}, ${perRow} a row, row ${rowH}px, measure ${width}px, spacer ${Math.round(spacer)}px${offText}`);
        }
      };

      /* The scroll box: a step against the way it was going */
      let scroller = null;
      let lastTop = null;
      let way = 0;
      const onScroll = (event) => {
        const box = event.target === document ? document.scrollingElement : event.target;
        if (!(box instanceof Element)) return;
        if (box !== scroller) {
          scroller = box;
          lastTop = box.scrollTop;
          way = 0;
          note(`scrolling ${path(box)}`);
        }
      };
      const sampleScroll = () => {
        if (!scroller) return;
        const top = scroller.scrollTop;
        const step = top - lastTop;
        if (step && way && Math.sign(step) !== way && Math.abs(step) > 2) {
          counts.scrollBack++;
          note(`scroll stepped ${step > 0 ? '+' : ''}${Math.round(step)}px against the way it went`);
        }
        if (step) way = Math.sign(step);
        lastTop = top;
      };

      /* Frames */
      let lastFrame = performance.now();
      let frame = 0;
      let regrid = 0;
      const tick = (now) => {
        const gap = now - lastFrame;
        lastFrame = now;
        counts.frames++;
        if (gap > 50) {
          counts.slow++;
          if (gap > 100) note(`frame took ${Math.round(gap)}ms`);
        }
        counts.worstFrame = Math.max(counts.worstFrame, gap);
        // Grids come and go with the page: looked up again twice a second
        if (++regrid % 30 === 0) grids = gridsOnPage();
        run(sampleScroll);
        run(sampleGrids);
        frame = requestAnimationFrame(tick);
      };

      /* Chromium's own reports */
      const observers = [];
      const observe = (type, fn) => {
        try {
          const po = new PerformanceObserver((list) => list.getEntries().forEach((entry) => run(() => fn(entry))));
          po.observe({ type, buffered: false });
          observers.push(po);
        } catch { /* this Chromium lacks the entry type: left out of the report */ }
      };
      observe('longtask', (entry) => {
        counts.longTasks++;
        counts.longWorst = Math.max(counts.longWorst, entry.duration);
        counts.longTotal += entry.duration;
        note(`long task ${Math.round(entry.duration)}ms`);
      });
      observe('layout-shift', (entry) => {
        if (entry.hadRecentInput) return;
        counts.shifts++;
        for (const source of (entry.sources || []).slice(0, 3)) {
          const dy = Math.round(source.currentRect.top - source.previousRect.top);
          const dx = Math.round(source.currentRect.left - source.previousRect.left);
          note(`layout shift ${path(source.node)} moved ${dx},${dy}px`);
        }
      });

      /* Churn: attribute changes per element (a MutationObserver of its own: SE.watch counts only
         a feature's area, and this wants the whole window, only while it records) */
      const churn = new Map(); // element → { src, class, style, srcs: Set, toggled: Map }
      const changes = new MutationObserver((records) => {
        for (const m of records) {
          if (churn.size > 4000 && !churn.has(m.target)) continue;
          let entry = churn.get(m.target);
          if (!entry) churn.set(m.target, (entry = { src: 0, class: 0, style: 0, srcs: new Set(), toggled: new Map() }));
          entry[m.attributeName]++;
          if (m.attributeName === 'src' && entry.srcs.size < 8) entry.srcs.add(short(m.target.getAttribute('src')));
          if (m.attributeName === 'class') {
            const before = new Set(String(m.oldValue || '').split(/\s+/).filter(Boolean));
            for (const name of m.target.classList) if (!before.has(name)) entry.toggled.set(name, (entry.toggled.get(name) || 0) + 1);
          }
        }
      });
      changes.observe(document.documentElement, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['src', 'class', 'style'] });

      /* Pictures loaded: the same address again means it was dropped and fetched anew */
      const loads = new Map();
      const onLoad = (event) => {
        if (event.target?.tagName !== 'IMG') return;
        const src = short(event.target.currentSrc || event.target.src);
        loads.set(src, (loads.get(src) || 0) + 1);
      };

      addEventListener('scroll', onScroll, { capture: true, passive: true });
      addEventListener('load', onLoad, true);
      frame = requestAnimationFrame(tick);
      let left = seconds;
      onTick?.(left);
      // A second's countdown for the button, and the end
      const clock = setInterval(() => {
        left--;
        if (left <= 0) stop();
        else onTick?.(left);
      }, 1000);

      const stop = () => {
        if (current?.stop !== stop) return;
        current = null;
        clearInterval(clock);
        cancelAnimationFrame(frame);
        removeEventListener('scroll', onScroll, { capture: true });
        removeEventListener('load', onLoad, true);
        changes.disconnect();
        observers.forEach((po) => po.disconnect());
        const took = (performance.now() - started) / 1000;
        const churning = [...churn]
          .map(([el, e]) => ({ el, e, total: e.src + e.class + e.style }))
          .filter((c) => c.total >= CHURN_MIN)
          .sort((a, b) => b.total - a.total)
          .slice(0, CHURN_SHOWN)
          .map(({ el, e, total }) => {
            const parts = ['src', 'class', 'style'].filter((k) => e[k]).map((k) => `${k} ${e[k]}`).join(', ');
            const toggled = [...e.toggled].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, n]) => `${name} ×${n}`).join(', ');
            const srcs = e.srcs.size > 1 ? `; ${e.srcs.size} addresses: ${[...e.srcs].slice(0, 3).join(' | ')}` : '';
            return `  ${(total / took).toFixed(1)}/s ${path(el)} (${parts}${toggled ? `; classes added: ${toggled}` : ''}${srcs})`;
          });
        const reloaded = [...loads].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([src, n]) => `  ×${n} ${src}`);
        const text = [
          `Recording: ${took.toFixed(1)} s, ${location.pathname.split('/').slice(-2).join('/') || 'main window'} at ${innerWidth}×${innerHeight}`,
          `  ${counts.frames} frames (${counts.slow} over 50ms, worst ${Math.round(counts.worstFrame)}ms); ${counts.longTasks} long tasks (worst ${Math.round(counts.longWorst)}ms, ${Math.round(counts.longTotal)}ms in all)`,
          `  grid rows drawn off: ${counts.gridOff}; scroll steps against the way: ${counts.scrollBack}; layout shifts: ${counts.shifts}`,
          churning.length ? 'Elements changing most:' : 'Elements changing most: none',
          ...churning,
          reloaded.length ? 'Pictures loaded more than once:' : 'Pictures loaded more than once: none',
          ...reloaded,
          `Events${events.length >= MAX_EVENTS ? ` (first ${MAX_EVENTS})` : ''}:`,
          ...events.map((e) => `  ${e}`),
        ].join('\n');
        try {
          localStorage.setItem(KEY, text);
        } catch { /* storage refused (full): the report says there's no recording */ }
        resolve(text);
      };
      current = { stop };
    });

  SE.debugRecord = {
    start: record,
    running: () => Boolean(current),
    last: () => {
      try {
        return localStorage.getItem(KEY);
      } catch {
        return null; // storage refused: as if none was made
      }
    },
  };

  window.__seDebugRecord = {
    destroy() {
      current?.stop();
      delete SE.debugRecord;
      delete window.__seDebugRecord;
    },
  };
})(window.__se);
