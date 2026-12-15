/*
 * Theme settings › Developer, in every client window, listed after the settings:
 *   - Debug mode: SE.debug (core/runtime.js) keeps the errors the theme would skip quietly, and
 *     this adds the uncaught ones from the theme's own files. Turned off, the kept list goes.
 *   - Steam developer mode (main window): Steam's own switch (setDevMode below); the setting
 *     follows Steam's state when the main window loads.
 *   - SE.debugReport() (main window): the plain-text report Copy debug report puts on the
 *     clipboard (client/settings/theme/theme-settings.js). No account, friends or own paths.
 *     Every client window shares localStorage (a game's overlay too), so the kept errors are one
 *     list; each theme window's own state (SE.debugWindow, below) is read from the main window
 *     through Steam's popup manager (SE.debugWindows), as windows of one origin reach each other.
 *   - While Debug mode is on, each window keeps its slow frames that ran theme scripts (Chromium's
 *     long-animation-frame entries) for its part of the report.
 */
((SE) => {
  window.__seDebugReport?.destroy();
  const settings = SE.settings;
  if (!settings || !SE.debug) return;
  const { run } = SE;
  const MAIN = Boolean(window.__seClient?.groups?.has('main'));
  // The theme's own files, told by their path (Millennium serves them from the theme's folder)
  const OURS = /[\\/]themes[\\/]Steam-Enhanced[\\/]/i;

  const onError = (event) => {
    const where = String(event.filename || event.error?.stack || '');
    if (OURS.test(where)) SE.debug.note(event.error || event.message, 'uncaught');
  };
  const onRejection = (event) => {
    if (OURS.test(String(event.reason?.stack || ''))) SE.debug.note(event.reason, 'unhandled promise');
  };

  /*
   * Slow frames (over 50 ms, Chromium's long-animation-frame) and the theme scripts in them, by
   * their file: the theme's share of each, the worst kept. Observed only while Debug mode is on.
   */
  const WORST_KEPT = 5;
  let frames = null; // { since, all, ours, over, worst: [{ at, ms, file }] }
  let frameObserver = null;
  const fileOf = (url) => String(url || '').split(/[?#]/)[0].replace(/^.*[\\/]Steam-Enhanced[\\/]/i, '');
  const onFrames = (list) => {
    for (const entry of list.getEntries()) {
      frames.all++;
      const ours = (entry.scripts || []).filter((script) => OURS.test(script.sourceURL || ''));
      if (!ours.length) continue;
      frames.ours++;
      const ms = ours.reduce((sum, script) => sum + script.duration, 0);
      if (ms > 50) frames.over++;
      const top = ours.reduce((a, b) => (b.duration > a.duration ? b : a));
      frames.worst.push({ at: Date.now(), ms, file: `${fileOf(top.sourceURL)} ${top.invokerType || ''}`.trim() });
      frames.worst = frames.worst.sort((a, b) => b.ms - a.ms).slice(0, WORST_KEPT);
    }
  };
  const watchFrames = (on) => {
    frameObserver?.disconnect();
    frameObserver = null;
    frames = null;
    if (!on) return;
    frames = { since: Date.now(), all: 0, ours: 0, over: 0, worst: [] };
    try {
      frameObserver = new PerformanceObserver(onFrames);
      frameObserver.observe({ type: 'long-animation-frame' });
    } catch {
      frameObserver = null; // this Chromium lacks the entry type: the report says so
    }
  };

  let listening = false;
  const listen = (on) => {
    if (on === listening) return;
    listening = on;
    const method = on ? addEventListener : removeEventListener;
    method('error', onError);
    method('unhandledrejection', onRejection);
    watchFrames(on);
  };

  /*
   * Steam's developer mode lives in its SteamUIConfig (DEV_MODE), which nothing observes: its
   * console tab shows while DEV_MODE or SteamUIStore's m_bConsoleEnabledByUser (set for good once
   * the console page opens) holds, and redraws only when that observable flag changes. So the
   * switch sets both, as Steam's steam://devmode handler sets DEV_MODE and SetDevMode.
   * The config's getter is told by its source text, never by calling exports to see.
   */
  const steamConfig = () =>
    SE.findModule('debug:steam-config', (src, id, req) => {
      if (!src.includes('DEV_MODE:!1') || !src.includes('SteamUIConfig expected')) return null;
      const exports = req(id);
      for (const key of Object.keys(exports || {})) {
        const fn = run(() => exports[key]);
        if (typeof fn === 'function' && Function.prototype.toString.call(fn).includes('SteamUIConfig expected')) return run(() => fn(true));
      }
      return null;
    });
  const setDevMode = (on) => {
    const config = steamConfig();
    const store = SE.global('SteamUIStore');
    if (!config || !store) {
      SE.steamCall('URL', 'ExecuteSteamURL', `steam://devmode/${on ? 'enable' : 'disable'}`);
      return;
    }
    config.DEV_MODE = on;
    SE.steamCall('_internal', 'SetDevMode', on);
    store.m_bConsoleEnabledByUser = on;
    /*
     * With DEV_MODE on, IsConsoleEnabled() stops before reading the flag, so its tab tracked
     * nothing and Steam drops it only at its next redraw (a page change): hidden here till then.
     * Turned on, the flag it did read redraws it at once. Steam's own answer decides, as its
     * SHOW_CONSOLE (a launch option) keeps the console whatever the switch.
     */
    const tab = document.querySelector(`.se-menu-icon[data-se-icon="console"]`)?.closest(`.${SE.C.SuperNavMenu}`);
    if (tab) tab.style.display = run(() => store.IsConsoleEnabled()) === false ? 'none' : '';
  };

  let devMode = settings.get('steam-dev-mode');
  let alive = true;
  // The setting follows Steam's state (a steam:// link or Steam's Settings may have changed it),
  // read once the window settles: the module scan is a long task at startup
  if (MAIN) {
    SE.settled(() => {
      const steamDev = alive ? run(() => steamConfig()?.DEV_MODE) : undefined;
      if (typeof steamDev !== 'boolean' || (steamDev ? 'on' : 'off') === devMode) return;
      devMode = steamDev ? 'on' : 'off';
      settings.set('steam-dev-mode', devMode);
    });
  }
  const apply = () => {
    const debugOn = settings.get('debug-mode') === 'on';
    // Off: the list goes once, from the main window (every window hears the change)
    if (MAIN && SE.debug.on && !debugOn) SE.debug.clear();
    SE.debug.set(debugOn);
    listen(debugOn);
    const dev = settings.get('steam-dev-mode');
    if (!MAIN || dev === devMode) return;
    devMode = dev;
    setDevMode(dev === 'on');
  };
  const off = settings.on(apply);
  apply();

  // The errors of the page the main window shows (core/core.js), kept with the client's: the page
  // has storage of its own. Its stack comes as one line, so it rides under a first line as a stack's
  const offPage = MAIN
    ? settings.pages.on('SteamEnhanced.DebugError', (args) => {
        let error = null;
        try {
          error = JSON.parse(args);
        } catch { /* not the page's report: dropped */ }
        if (typeof error?.message !== 'string') return;
        SE.debug.note({ message: error.message, stack: `Error\n${error.stack || ''}` }, String(error.where || ''), 'web');
      })
    : null;

  /* ---------- This window's part of the report (every window) ---------- */

  const day = (ms) => new Date(ms).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
  const PLUGIN = 'steam-enhanced-companion';
  const ASK_MS = 2000; // how long the companion plugin, or another window, is waited for
  const SLOWEST = 8;
  const ms = (n) => `${Math.round(n)} ms`;
  const mb = (bytes) => `${Math.round(bytes / 1048576)} MB`;
  const later = (value, wait = ASK_MS) => new Promise((resolve) => setTimeout(resolve, wait, value));

  /*
   * Each theme script's own run while the window loaded, by its file. Chromium keeps a window's
   * first slow frames (long-animation-frame, read here buffered) with every script of 5 ms or more
   * that ran in them, so a script's figure is its run alone, never the wait before it (the window's
   * own start, Steam's work between two files). Faster ones aren't listed. Null where this Chromium
   * has no such entries.
   */
  const BUFFER_MS = 300; // how long the kept frames are waited for: with none kept, the callback never runs
  const loadRuns = (end) => new Promise((resolve) => {
    if (!PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
      resolve(null);
      return;
    }
    const runs = new Map();
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        for (const script of entry.scripts || []) {
          if (script.invokerType !== 'classic-script' || script.startTime > end || !OURS.test(script.sourceURL || '')) continue;
          const file = fileOf(script.sourceURL);
          runs.set(file, (runs.get(file) || 0) + script.duration);
        }
      }
    });
    observer.observe({ type: 'long-animation-frame', buffered: true });
    setTimeout(() => {
      observer.disconnect();
      resolve(runs);
    }, BUFFER_MS);
  });

  // The theme's stylesheets: the files se-sheets imports, their rules (nested ones too) and size
  // where Chromium's resource list still has them
  const sheetStats = () => {
    const stats = { files: 0, rules: 0, bytes: 0, sized: 0 };
    const count = (rules) => {
      for (const rule of rules || []) {
        stats.rules++;
        if (rule.cssRules) count(rule.cssRules);
      }
    };
    for (const rule of document.getElementById('se-sheets')?.sheet?.cssRules || []) {
      if (!rule.styleSheet) continue;
      stats.files++;
      run(() => count(rule.styleSheet.cssRules));
      const size = performance.getEntriesByName(rule.href)[0]?.decodedBodySize;
      if (size) {
        stats.bytes += size;
        stats.sized++;
      }
    }
    return stats;
  };

  // A game's overlay: its cards open and whether the companion plugin answers there
  const overlayLines = async () => {
    const cards = [...document.querySelectorAll('.se-ov-card[data-card]')].map((node) => node.dataset.card);
    const rpc = window.__sePluginRpc;
    const plugin = rpc
      ? await Promise.race([Promise.resolve(rpc.call(PLUGIN, 'Version', [])).then((v) => `answered${v ? ` (${String(v).slice(0, 24)})` : ''}`, () => 'not there'), later('no answer')])
      : 'no bridge in this window';
    return [`  Cards open: ${cards.join(', ') || 'none'}`, `  Companion plugin: ${plugin}`];
  };

  const windowLines = async () => {
    const client = window.__seClient;
    const kind = SE.debug.kind();
    const memory = performance.memory; // Chromium's own, absent elsewhere
    const lines = [`${kind}: ${innerWidth}×${innerHeight} at ${devicePixelRatio}× scaling, screen ${screen.width}×${screen.height}, ${document.visibilityState}`];
    if (memory) lines.push(`  JS heap: ${mb(memory.usedJSHeapSize)} used of ${mb(memory.totalJSHeapSize)} (limit ${mb(memory.jsHeapSizeLimit)})`);
    if (client?.ran) {
      const css = client.ran.get('stylesheets');
      const end = Math.max(0, ...client.ran.values());
      const runs = await loadRuns(end);
      const times = [...(runs || [])].sort((a, b) => b[1] - a[1]);
      lines.push(
        `  Theme load: ${client.ran.size - (css ? 1 : 0)} scripts run by ${ms(end)} after the window began${css ? `, stylesheets in at ${ms(css)}` : ''}${runs ? `; ${ms(times.reduce((sum, [, n]) => sum + n, 0))} in the scripts' own runs of 5 ms or more` : ''}`,
        `  Slowest scripts: ${!runs ? 'not reported by this Chromium' : times.slice(0, SLOWEST).map(([file, n]) => `${file} ${ms(n)}`).join(', ') || 'none over 5 ms'}`
      );
    }
    const sheets = run(sheetStats);
    if (sheets) lines.push(`  Stylesheets: ${sheets.files} files, ${sheets.rules} rules${sheets.sized ? `, ${Math.round(sheets.bytes / 1024)} KB in the ${sheets.sized} Chromium still lists` : ''}`);
    lines.push(
      !frames
        ? '  Slow frames: not watched (Debug mode is off)'
        : !frameObserver
          ? '  Slow frames: not reported by this Chromium'
          : `  Slow frames since ${day(frames.since)}: ${frames.all}, ${frames.ours} running theme scripts, ${frames.over} with over 50 ms of them${frames.worst.length ? `; worst: ${frames.worst.map((f) => `${ms(f.ms)} ${f.file}`).join(', ')}` : ''}`
    );
    if (kind === 'overlay') lines.push(...(await overlayLines()));
    return lines;
  };
  SE.debugWindow = windowLines;

  /* ---------- The report (main window) ---------- */

  const params = new URLSearchParams(location.search);

  // Steam's other windows, from its popup managers
  const popupWindows = () => {
    const wins = [];
    const seen = new Set();
    for (const owner of SE.owners?.() || [window]) {
      const popups = run(() => owner.g_PopupManager?.m_mapPopups); // a window of Steam's without its popup manager
      if (!popups?.values || seen.has(popups)) continue;
      seen.add(popups);
      for (const popup of popups.values()) {
        const win = run(() => popup.window);
        if (win) wins.push(win);
      }
    }
    return wins;
  };

  // Steam's other windows, by kind only (a chat window's title is a friend's name)
  const windowKinds = () => {
    const kinds = new Map();
    for (const win of popupWindows()) {
      const title = run(() => win.document.title);
      if (title == null) continue;
      const kind = /^SP Overlay:/.test(title) ? 'overlay' : /^notificationtoasts_/.test(title) ? 'toast' : /(?:Menu|Supernav)$/.test(title) ? 'menu' : 'window';
      kinds.set(kind, (kinds.get(kind) || 0) + 1);
    }
    return [...kinds].map(([kind, n]) => `${n} ${kind}`).join(', ') || 'none';
  };

  // The windows that run the theme but menus and toasts, this one first: [{ win }]
  const debugWindows = () =>
    [window, ...popupWindows()]
      .filter((win, i, all) => all.indexOf(win) === i && run(() => win.__seClient.groups.has('content') && typeof win.__se.debugWindow === 'function'))
      .map((win) => ({ win }));

  // Each one's part, as it answers (a window closed meanwhile never does)
  const windowsPart = async () => {
    const wins = debugWindows();
    const parts = await Promise.all(wins.map(({ win }) => Promise.race([Promise.resolve(run(() => win.__se.debugWindow())).catch(() => null), later(null, ASK_MS * 2)])));
    const lines = parts.filter(Array.isArray).flat();
    if (!wins.some(({ win }) => run(() => win.__seClient.groups.has('overlay')))) lines.push('overlay: not open');
    return lines;
  };

  // Millennium's loaded plugins: PLUGIN_LIST holds each frontend by name, `core` being Millennium's own
  const plugins = () => Object.keys([...(SE.owners?.() || [window])].map((owner) => run(() => owner.PLUGIN_LIST)).find(Boolean) || {}).filter((name) => name !== 'core').sort().join(', ') || 'none';

  const changedSettings = () =>
    settings.changedKeys().map((key) => {
      const value = settings.get(key);
      return `  ${key} = ${SE.debug.scrub(Array.isArray(value) ? value.join(', ') : value)}`;
    });

  const report = async () => {
    const client = window.__seClient;
    const errors = SE.debug.errors();
    const changed = changedSettings();
    const failed = [...(client?.failed || [])];
    const windows = await windowsPart();
    const lines = [
      'Steam Enhanced debug report',
      `Made: ${day(Date.now())}`,
      `Theme: ${(await SE.themeVersion()) || 'unknown'}`,
      `Steam: ${params.get('PACKAGE_CL') || 'unknown'} (${[params.get('PLATFORM'), params.get('ARCH'), params.get('LANGUAGE')].filter(Boolean).join(', ') || 'no details'})`,
      `Millennium: ${window.MILLENNIUM_FRONTEND_LIB_VERSION || 'unknown'}${window.MILLENNIUM_LOADER_BUILD_DATE ? ` (loader ${window.MILLENNIUM_LOADER_BUILD_DATE})` : ''}`,
      `Plugins: ${plugins()}`,
      `Main window: ${innerWidth}×${innerHeight} at ${devicePixelRatio}× scaling`,
      `Other windows: ${windowKinds()}`,
      `Theme files in the main window: ${client?.files?.size ?? 'unknown'}${failed.length ? `, failed: ${failed.join(', ')}` : ', none failed'}`,
      '',
      'Windows running the theme (menus and toasts left out):',
      ...windows.map((line) => `  ${line}`),
      '',
      changed.length ? 'Settings changed from their defaults:' : 'Settings: all at their defaults',
      ...changed,
      '',
      settings.get('debug-mode') !== 'on'
        ? 'Errors: not kept (Debug mode is off)'
        : errors.length
          ? `Errors (${errors.length}, oldest first):`
          : 'Errors: none kept',
      ...errors.map((e) => `  ${day(e.at)} [${e.win}${e.where ? `, ${e.where}` : ''}] ${e.message}${e.stack ? `\n      at ${e.stack}` : ''}`),
      '',
      SE.debugRecord?.last() || 'Recording: none made',
    ];
    return lines.join('\n');
  };
  if (MAIN) {
    SE.debugReport = report;
    SE.debugWindows = debugWindows;
  }

  window.__seDebugReport = {
    destroy() {
      alive = false;
      off();
      offPage?.();
      listen(false);
      SE.debug.set(false); // the next run sets it again from the setting
      if (SE.debugReport === report) delete SE.debugReport;
      if (SE.debugWindows === debugWindows) delete SE.debugWindows;
      if (SE.debugWindow === windowLines) delete SE.debugWindow;
      delete window.__seDebugReport;
    },
  };
})(window.__se);
