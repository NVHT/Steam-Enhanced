/*
 * Profiler, continued (dev/perf.js, which loads this on the Game pages scenario's first run, or
 * on the panel's first open when an earlier run is kept): game pages' loads, timed.
 *
 * The scenario opens GAMES library games' pages from Home (the three most recently played, then
 * three spread through the library by appid), each twice: first (Steam fetches the game's
 * details) and again (Steam has them). Per load, in ms from the navigation:
 *   page                    Steam's page in
 *   art, logo, bar, band    each shown: its hold (client/game-page/page-reveal.js) off; "cap" when
 *                           the band showed at the hold's 1500 ms cap rather than ready
 *   settle                  the last change in the page (nodes or text) before SETTLE_MS without one
 *   shift                   layout shift after the band showed (Chromium's entries ×1000): what
 *                           moved once on screen
 *   theme / long / worst    the theme's JS, long frames' total and the longest frame, page to settle
 *   script / style          of the long frames' total: scripts' (Steam's and the theme's) and the
 *                           style and layout's (Chromium's attribution)
 * Under each: the cards first seen after the band showed (late: they popped in) and the boxes that
 * moved most, and what each hold waited for at its last look before it let go. The last KEEP runs are kept (localStorage "se-perf-loads"), named for the round the
 * scenario keeps, so a before and an after compare across a Reload UI.
 *
 * Each frame reads only nodes and attributes (no layout), with the native rAF and
 * MutationObserver, so the timing costs the page nothing the theme would be charged for.
 */
(() => {
  const parts = window.__sePerfParts;
  if (!parts || parts.loads) return;
  const { plainFrame, PlainMutationObserver, now, wait } = parts;

  const GAMES = 6;
  const RECENT = 3;
  const HOME_MS = 1500;
  const SETTLE_MS = 1000;
  const CAP_MS = 8000;
  const HOLD_CAP_MS = 1500; // page-reveal.js WAIT_MS
  const KEEP = 4;
  const SHIFT_SOURCES = 3;
  const KEY = 'se-perf-loads';

  let runs = [];
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(kept)) runs = kept;
  } catch { /* unreadable: no runs kept */ }
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(runs.slice(-KEEP)));
    } catch { /* storage refused or full: the runs live until the window reloads */ }
  };
  let current = null; // the run in progress, shown as it goes

  const pick = (SE) => {
    const store = SE.global?.('appStore', (st) => st.allApps);
    const games = (store?.allApps || []).filter((app) => SE.isLibraryGame?.(app));
    const recent = [...games].filter((a) => a.rt_last_time_played > 0).sort((a, b) => b.rt_last_time_played - a.rt_last_time_played).slice(0, RECENT);
    const rest = games.filter((a) => !recent.includes(a)).sort((a, b) => a.appid - b.appid);
    const spread = [];
    const more = GAMES - recent.length;
    for (let i = 1; i <= more && rest.length; i++) {
      const app = rest[Math.floor((rest.length * i) / (more + 1))];
      if (app && !spread.includes(app)) spread.push(app);
    }
    return [...recent, ...spread];
  };

  // "div.ColumnContainer_Container[sec=friends] in friends": SE.C keys for Steam's classes
  let classKeys = null;
  const describe = (node) => {
    if (!node || node.nodeType !== 1) return node?.nodeName?.toLowerCase() || '?';
    classKeys ??= new Map(Object.entries(window.__se?.C || {}).map(([key, value]) => [value, key]));
    const classes = [...node.classList].map((c) => classKeys.get(c) || (c.startsWith('se-') ? c : null)).filter(Boolean).slice(0, 2);
    const marks = [...node.attributes]
      .filter((a) => a.name.startsWith('data-se-'))
      .slice(0, 2)
      .map((a) => (a.value ? `${a.name.slice(8)}=${a.value}` : a.name.slice(8)));
    const sec = node.closest('[data-se-sec]')?.dataset.seSec;
    return `${node.tagName.toLowerCase()}${classes.map((c) => `.${c}`).join('')}${marks.length ? `[${marks.join(' ')}]` : ''}${sec ? ` in ${sec}` : ''}`;
  };

  const visit = async (SE, app, pass) => {
    const { C } = SE;
    const PAGE = `.${C.AppDetailsMain}`;
    const HEADER = `.${C.AppDetailsOverviewPanel_Header}`;
    const CONTAINER = `.${C.ColumnContainer_Container}`;
    const BAR = `${CONTAINER} > .${C.InPage}`;
    const v = { appid: app.appid, name: app.display_name || String(app.appid), pass, t: {}, why: {}, secs: [], cls: 0, shifts: [] };
    const sources = new Map();
    const seen = new Map();
    let t0 = Infinity;
    let last = 0;
    let root = null;
    let mo = null;
    let po = null;
    try {
      po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.startTime < t0 || entry.hadRecentInput || v.t.band == null || entry.startTime - t0 < v.t.band) continue;
          v.cls += entry.value;
          const share = entry.value / Math.max(1, entry.sources?.length || 1);
          for (const source of entry.sources || []) {
            const label = describe(source.node);
            sources.set(label, (sources.get(label) || 0) + share);
          }
        }
      });
      po.observe({ type: 'layout-shift', buffered: false });
    } catch {
      po = null; /* no layout-shift entries in this Chromium: shift stays 0 */
    }
    // The page for this game: Steam may keep another mounted; the route's game's own
    const ns = window.__seGamePageParts;
    const pageOf = () => {
      const pages = [...document.querySelectorAll(PAGE)];
      return pages.find((p) => ns?.appIdOf?.(p) === app.appid) || (pages.length === 1 ? pages[0] : null);
    };
    const theme0 = parts.themeSelf();
    t0 = now();
    SE.navigate(`/library/app/${app.appid}`);
    await new Promise((done) => {
      // What a hold waited for at its last look (page-reveal.js), kept once it lets go
      const waits = window.__seGamePageParts?.live?.revealWaits;
      const stamp = (key, el, attr) => {
        if (!el || v.t[key] != null) return;
        if (!el.hasAttribute(attr)) v.t[key] = now() - t0;
        else {
          const why = waits?.get(el)?.get(attr)?.[3];
          if (why) v.why[key] = why;
        }
      };
      const tick = () => {
        const t = now() - t0;
        if (!root) {
          root = pageOf();
          if (root) {
            v.t.page = t;
            last = t;
            mo = new PlainMutationObserver(() => {
              last = now() - t0;
            });
            mo.observe(root, { childList: true, subtree: true, characterData: true });
          }
        }
        if (root) {
          const header = root.querySelector(HEADER);
          const bar = root.querySelector(BAR);
          const band = root.querySelector(CONTAINER);
          stamp('art', header, 'data-se-art-wait');
          stamp('logo', header, 'data-se-logo-wait');
          stamp('bar', bar, 'data-se-bar-wait');
          stamp('band', band, 'data-se-gp-wait');
          for (const el of root.querySelectorAll('[data-se-sec]')) {
            const key = el.dataset.seSec;
            if (!seen.has(key)) seen.set(key, t);
          }
        }
        if ((v.t.band != null && t - Math.max(last, v.t.band) >= SETTLE_MS) || t >= CAP_MS) {
          v.t.settle = root ? last : null;
          done();
          return;
        }
        plainFrame.call(window, tick);
      };
      plainFrame.call(window, tick);
    });
    const end = now();
    mo?.disconnect();
    // Entries for the last frames arrive after them
    await wait(100);
    po?.disconnect();
    v.theme = parts.themeSelf() - theme0;
    const long = parts.longFrames(t0, end);
    v.long = long.total;
    v.worst = long.worst;
    v.script = long.script;
    v.render = long.render;
    v.capped = v.t.band != null && v.t.page != null && v.t.band - v.t.page >= HOLD_CAP_MS - 50;
    v.secs = [...seen].sort((a, b) => a[1] - b[1]);
    v.shifts = [...sources].sort((a, b) => b[1] - a[1]).slice(0, SHIFT_SOURCES);
    return v;
  };

  const run = async (scenario) => {
    const SE = window.__se;
    if (!SE?.navigate || !SE.C) return false;
    const games = pick(SE);
    if (!games.length) return false;
    current = { name: String.fromCharCode(65 + (parts.roundCount() % 26)), at: Date.now(), visits: [] };
    try {
      for (const pass of ['first', 'again']) {
        for (const app of games) {
          if (scenario.stopped) return false;
          SE.navigate('/library/home');
          await wait(HOME_MS);
          current.visits.push(await visit(SE, app, pass));
          parts.render();
        }
      }
      SE.navigate('/library/home');
      runs.push(current);
      runs = runs.slice(-KEEP);
      store();
      return true;
    } finally {
      current = null;
    }
  };

  /* ---------- Report ---------- */

  const num = (value, width = 7) => (value == null ? '–' : value.toFixed(0)).padStart(width);
  const median = (list) => {
    const sorted = list.filter((x) => x != null).sort((a, b) => a - b);
    return sorted.length ? sorted[sorted.length >> 1] : null;
  };
  const COLS = `${['page', 'art', 'logo', 'bar', 'band', 'settle', 'shift', 'theme', 'long', 'worst', 'script', 'style'].map((h) => h.padStart(7)).join('')}`;
  const cols = (v) =>
    `${num(v.t.page)}${num(v.t.art)}${num(v.t.logo)}${num(v.t.bar)}${num(v.t.band)}${num(v.t.settle)}${num(v.cls * 1000)}${num(v.theme)}${num(v.long)}${num(v.worst)}${num(v.script)}${num(v.render)}`;
  const medianOf = (visits) => ({
    t: Object.fromEntries(['page', 'art', 'logo', 'bar', 'band', 'settle'].map((k) => [k, median(visits.map((v) => v.t[k]))])),
    cls: median(visits.map((v) => v.cls)) ?? 0,
    theme: median(visits.map((v) => v.theme)),
    long: median(visits.map((v) => v.long)),
    worst: median(visits.map((v) => v.worst)),
    script: median(visits.map((v) => v.script)),
    render: median(visits.map((v) => v.render)),
  });

  const lines = () => {
    const shown = current || runs[runs.length - 1];
    if (!shown) return [];
    const out = [
      '',
      `Game page loads, run ${shown.name}${current ? ' (running)' : ''} (ms from the navigation; – none within ${CAP_MS / 1000} s; cap: the band shown at its hold's cap; shift ×1000, after the band showed; late: cards first seen after it):`,
      `   pass${COLS}  game`,
    ];
    for (const v of shown.visits) {
      out.push(`${v.pass.padStart(7)}${cols(v)}  ${v.name} (${v.appid})${v.capped ? '  cap' : ''}`);
      const band = v.t.band ?? Infinity;
      const late = v.secs.filter(([, t]) => t > band + 20).map(([key, t]) => `${key} +${(t - band).toFixed(0)}`);
      const why = Object.entries(v.why || {}).map(([key, reason]) => `${key}: ${reason}`);
      if (why.length) out.push(`         waited for: ${why.join(', ')}`);
      if (late.length) out.push(`         late: ${late.join(', ')}`);
      if (v.shifts.length) out.push(`         moved: ${v.shifts.map(([label, value]) => `${label} ${(value * 1000).toFixed(0)}`).join('; ')}`);
    }
    out.push('', `Medians by run (first / again):`, `    run   pass${COLS}`);
    for (const r of [...runs, ...(current ? [current] : [])]) {
      for (const pass of ['first', 'again']) {
        const visits = r.visits.filter((v) => v.pass === pass);
        if (visits.length) out.push(`${r.name.padStart(7)}${pass.padStart(7)}${cols(medianOf(visits))}`);
      }
    }
    return out;
  };

  parts.loads = {
    run,
    lines,
    clear: () => {
      runs = [];
      store();
    },
  };
})();
