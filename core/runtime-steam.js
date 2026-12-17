/*
 * The runtime, part 2 of 4 (core/runtime.js names the parts), listed right after it: Steam's
 * windows, its webpack modules (or module build chunks) and SteamClient calls, the running games, and what the main window
 * shows, added to window.__se before any feature runs (runtime-art.js uses findModule, global and
 * owners).
 */
(() => {
  const SE = window.__se;
  if (!SE || SE.owners) return;
  const { C, run } = SE;

  const owners = () => {
    const wins = new Set([window]);
    for (const win of wins) {
      for (const rel of ['opener', 'parent']) {
        try {
          if (win[rel]) wins.add(win[rel]);
        } catch { /* another origin's window throws when read: skipped */ }
      }
    }
    return wins;
  };

  /*
   * A SteamClient call from the first window that has it: a window's own SteamClient can lack
   * namespaces (User, whose StartRestart then fails silently) that Steam's shared context carries
   */
  const steamCall = (namespace, method, ...args) => {
    for (const owner of owners()) {
      const target = run(() => owner.SteamClient[namespace]);
      if (typeof target?.[method] === 'function') return run(() => target[method](...args));
    }
    return undefined;
  };

  // One of a game's overlay windows: Steam keeps the game's process with each popup (its address doesn't show it)
  const inOverlay = (win) =>
    [...owners()].some((owner) => run(() => owner.g_PopupManager.GetPopupForWindow(win).browser_info.m_unPID) > 0);

  /*
   * A window's place in the screen's pixels: `read()` -> { x, y, width, height }, `move(x, y)`,
   * `size(width, height)`. On the desktop Steam takes and gives them as they are; a game's overlay
   * windows (`overlay`, for a caller that knows) are moved and sized in CSS pixels, which Steam
   * scales by the screen's scale. Which of the two it reads back there is told from the window's
   * own size: ask `read()` before the first move.
   */
  const windowPlace = (win, overlay = inOverlay(win)) => {
    const steam = win.SteamClient.Window;
    const unit = () => (overlay && win.devicePixelRatio) || 1;
    const near = (a, b) => Math.abs(a - b) < .02 * b;
    let given = 0;
    return {
      async read() {
        const scale = unit();
        const inner = win.innerWidth * scale;
        const { x, y, width, height } = await steam.GetWindowDimensions();
        // A window still opening has no size to tell by yet
        if (!given) given = [scale, 1].find((one) => near(inner, width * one)) || 0;
        const by = given || scale;
        return { x: x * by, y: y * by, width: width * by, height: height * by };
      },
      move: (x, y) => steam.MoveTo(Math.round(x / unit()), Math.round(y / unit()), false),
      size: (width, height) => steam.ResizeTo(Math.round(width / unit()), Math.round(height / unit()), false),
    };
  };

  // The game is running: in Steam's RunningApps, read from whichever window holds Steam's store
  const isRunning = (appid) =>
    Number(appid) > 0 &&
    [...owners()].some((owner) => run(() => owner.SteamUIStore?.RunningApps?.some((game) => Number(game.appid) === Number(appid))));

  const mainWindow = () => {
    for (const win of owners()) {
      try {
        const instance = win.SteamUIStore?.WindowStore?.MainWindowInstance;
        if (instance) return instance;
      } catch { /* a module or window that throws when read is skipped */ }
    }
    return null;
  };

  /*
   * The game a library right-click menu was last opened on (client/library/game-menu.js notes
   * it). A dialog its rows open with several games (Install, Uninstall, Mark as Private) leads
   * with that one: Steam lists them in selection order. Asked across windows, since the menu
   * lives in the main window and the dialog can pop out.
   */
  let menuApp = 0;
  const noteMenuApp = (appid) => {
    menuApp = Number(appid) || 0;
  };
  const lastMenuApp = () => menuApp;
  // `list` reordered so the noted game (found by `idOf`) comes first; unchanged if it isn't there
  const leadApp = (list, idOf = (item) => item) => {
    let clicked = 0;
    for (const win of owners()) {
      clicked = run(() => win.__se?.lastMenuApp?.()) || 0;
      if (clicked) break;
    }
    const index = clicked ? list.findIndex((item) => Number(idOf(item)) === clicked) : -1;
    return index > 0 ? [list[index], ...list.slice(0, index), ...list.slice(index + 1)] : list;
  };

  const navigate = (route) => {
    const main = mainWindow();
    if (main && typeof main.Navigate === 'function') {
      try {
        main.Navigate(route);
        return true;
      } catch { /* Steam's navigator refused: the caller falls back */ }
    }
    return false;
  };

  const requireCache = new WeakMap();

  // webpack's require() for every bundle reachable from this window. A chunk array is only
  // probed once webpack has hooked its push, so no junk entries pile up before the runtime loads.
  const requires = () => {
    const list = [];
    for (const win of owners()) {
      let names;
      try {
        names = Object.getOwnPropertyNames(win).filter(k => k.startsWith('webpackChunk'));
      } catch {
        continue;
      }
      for (const globalName of names) {
        const chunks = win[globalName];
        if (!Array.isArray(chunks)) continue;
        let req = requireCache.get(chunks);
        if (!req && chunks.push !== Array.prototype.push) {
          chunks.push([['se-core-' + Math.random().toString(36).slice(2)], {}, (r) => { req = r; }]);
          if (req) requireCache.set(chunks, req);
        }
        if (req && !list.includes(req)) list.push(req);
      }
    }
    return list;
  };

  /*
   * Steam's module build (no webpack): its chunks stand in for modules, read in the window that
   * loaded them (SharedJSContext, the one with module scripts) and shared there by every window.
   * Per address, `ns` is the chunk's exports, from import() of the exact address Steam used (its
   * ?contenthash too), so Steam's own instance, never a second one; `src` its text, fetched only
   * to search it. Where each part was found, or which chunks were searched for one in vain, is
   * kept per Steam build in localStorage `se-steam-chunks`: a start reads only the chunks holding
   * the parts, the whole set (~100 MB of text) once per Steam update, and a search's text is
   * dropped DROP_MS after the last one. Read in the background: a lookup made before its chunk is
   * read sees it on a later call.
   */
  const STATIC_IMPORT = /\b(?:from|import)\s*[\x22\x27\x60](\.{1,2}\/[^\x22\x27\x60]+)[\x22\x27\x60]/g;
  const CHUNK_URL = /\.js\?contenthash=/;
  const READ_MS = 10000; // a chunk not read by then (its reader's window closed): read again
  const DROP_MS = 60000; // a search's text kept this long after the last search, for the next part asked
  const MEMO = 'se-steam-chunks';
  let chunksFoundAt = -Infinity;
  let loadedFound = [];

  // Steam's own module scripts and preloads in a window: from its origin (Millennium adds the
  // theme's core.js as a module script to every window, from millennium.host)
  const steamModules = (win) =>
    [...win.document.querySelectorAll('script[type="module"][src], link[rel="modulepreload"][href]')]
      .map((el) => el.src || el.href)
      .filter((url) => url.startsWith(`${win.location.origin}/`));
  const moduleRealm = () => {
    for (const win of owners()) {
      try {
        if (steamModules(win).length) return win;
      } catch { /* another origin's window throws when read: skipped */ }
    }
    return null;
  };

  // mode 'scan': the text, and its imports' text (a search); 'hit': the text, its imports'
  // exports only (a remembered part's chunk); 'ns': the exports alone
  const readChunk = (realm, chunks, url, mode) => {
    const known = chunks.get(url);
    if (known && (known.failed || (known.busy && Date.now() - known.at < READ_MS) || (mode === 'ns' ? known.ns : known.src))) return;
    const chunk = known || {};
    Object.assign(chunk, { at: Date.now(), busy: true });
    chunks.set(url, chunk);
    const mods = realm.__seModules;
    mods.pending = (mods.pending || 0) + 1;
    const text = mode === 'ns' ? null : realm.fetch(url).then((r) => r.text());
    Promise.all([text, mods.load(url)]).then(([src, ns]) => {
      chunk.ns = ns;
      if (src == null) return;
      chunk.src = src;
      chunk.deps = [...src.matchAll(STATIC_IMPORT)].map(([, path]) => new URL(path, url).href);
      for (const dep of chunk.deps) readChunk(realm, chunks, dep, mode === 'scan' ? 'scan' : 'ns');
    }, () => { chunk.failed = true; }).finally(() => {
      chunk.busy = false;
      // Its imports are counted before this settles: 0 means every chunk asked for so far is read
      if (--mods.pending === 0) for (const done of (mods.waiters || []).splice(0)) run(done);
    });
  };

  // Resolves once every chunk a lookup asked for is read (at once outside the module build). A
  // feature that asks once at startup asks again then, before telling the user a part is missing.
  // Five looks at most.
  const whenRead = async () => {
    for (let look = 0; look < 5; look++) {
      chunksFoundAt = -Infinity;
      const mods = moduleChunks() && moduleRealm().__seModules;
      if (!mods?.pending) return;
      await new Promise((resolve) => (mods.waiters ||= []).push(resolve));
    }
  };

  // A search's text, dropped once no search ran for DROP_MS; the remembered parts' chunks keep theirs
  const dropText = (mods) => {
    mods.searchedAt = 0;
    const keep = new Set(Object.values(mods.memo?.hits || {}));
    for (const [url, chunk] of mods.chunks) if (!keep.has(url)) delete chunk.src;
  };

  // The chunks read so far (address → { ns, src, deps }), their search text dropped when due
  const moduleChunks = () => {
    const realm = moduleRealm();
    if (!realm) return null;
    const mods = (realm.__seModules ||= { chunks: new Map(), load: realm.Function('u', 'return import(u)') });
    if (mods.searchedAt && !mods.pending && Date.now() - mods.searchedAt > DROP_MS) dropText(mods);
    return mods.chunks;
  };

  // One timer per window to drop a search's text. shortcut: a closed window's timer is lost; the
  // next lookup in any window drops it then (moduleChunks).
  let dropTimer = 0;
  const dropLater = () => {
    if (dropTimer) return;
    dropTimer = setTimeout(() => {
      dropTimer = 0;
      const mods = moduleChunks() && moduleRealm().__seModules;
      if (mods?.searchedAt) dropLater();
    }, DROP_MS);
  };

  // The chunks Steam has loaded: its module scripts and preloads, and chunks it imported later
  // (routes, dialogs), which show only as fetched resources. Looked for once a second.
  const loadedChunks = (realm) => {
    if (performance.now() - chunksFoundAt > 1000) {
      chunksFoundAt = performance.now();
      loadedFound = run(() => [
        ...steamModules(realm),
        ...realm.performance.getEntriesByType('resource').map((entry) => entry.name)
          .filter((name) => CHUNK_URL.test(name) && name.startsWith(realm.location.origin)),
      ]) || loadedFound;
    }
    return loadedFound;
  };

  // Where parts were found, per Steam build: { build, hits: { id: url }, misses: { id: [url] } }
  const memoOf = (realm, mods) => {
    if (mods.memo) return mods.memo;
    const build = run(() => new URLSearchParams(realm.location.search).get('PACKAGE_CL')) || steamModules(realm)[0] || '';
    let memo = null;
    try {
      memo = JSON.parse(realm.localStorage.getItem(MEMO));
    } catch { /* storage refused or unreadable: every part found again */ }
    if (!memo?.hits || memo.build !== build) memo = { build, hits: {}, misses: {} };
    return (mods.memo = memo);
  };
  const saveMemo = (realm, memo) => {
    try {
      realm.localStorage.setItem(MEMO, JSON.stringify(memo));
    } catch { /* storage refused: found again next start */ }
  };

  // findModule's `req` for a chunk: any read chunk's exports by address; `.base` is its own
  const chunkReqs = new Map();
  const chunkReq = (chunks, url) => {
    let req = chunkReqs.get(url);
    if (!req) chunkReqs.set(url, (req = Object.assign((id) => chunks.get(id)?.ns ?? null, { base: url })));
    return req;
  };

  // The chunk remembered for `key` (its id: key and the caller's `sig`) in this Steam build, else a
  // search of each chunk Steam has loaded not yet tried for it; a miss is kept with the chunks it
  // tried, so a later start searches only chunks Steam loads anew. A chunk counts as tried once
  // the chunks it imports are loaded too (or failed): a pick follows its imports
  const findChunk = (key, test, cached, sig) => {
    const chunks = moduleChunks();
    if (!chunks) return null;
    const realm = moduleRealm();
    const mods = realm.__seModules;
    const memo = memoOf(realm, mods);
    const id = sig ? `${key}|${sig}` : key;
    const depsRead = (chunk) => chunk.deps.every((dep) => chunks.get(dep)?.ns || chunks.get(dep)?.failed);
    const tryChunk = (url, chunk) => {
      try {
        return test(chunk.src, url, chunkReq(chunks, url)) || null;
      } catch {
        return null;
      }
    };

    const hitUrl = memo.hits[id];
    const hitChunk = hitUrl && chunks.get(hitUrl);
    if (hitUrl && !hitChunk?.failed) {
      // Not read yet (or not loaded by Steam yet): wait for it rather than search
      if (!hitChunk?.src || !depsRead(hitChunk)) {
        if (!hitChunk?.src && loadedChunks(realm).includes(hitUrl)) readChunk(realm, chunks, hitUrl, 'hit');
        return null;
      }
      const value = tryChunk(hitUrl, hitChunk);
      if (value) {
        moduleCache.set(key, { value, hit: true });
        return value;
      }
    }
    if (hitUrl) {
      // Its chunk failed, or no longer holds it (the theme's marks changed): search again
      delete memo.hits[id];
      saveMemo(realm, memo);
    }

    mods.searchedAt = Date.now();
    dropLater();
    const tried = cached?.tried || new Set(memo.misses[id]);
    for (const url of loadedChunks(realm)) if (!tried.has(url)) readChunk(realm, chunks, url, 'scan');
    let value = null;
    for (const [url, chunk] of chunks) {
      if (tried.has(url)) continue;
      if (chunk.failed) {
        tried.add(url);
        continue;
      }
      if (!chunk.src) {
        readChunk(realm, chunks, url, 'scan');
        continue;
      }
      if (depsRead(chunk)) tried.add(url);
      value = tryChunk(url, chunk);
      if (value) {
        memo.hits[id] = url;
        delete memo.misses[id];
        saveMemo(realm, memo);
        break;
      }
    }
    // A miss is kept once the reading settles, so it holds every chunk read so far
    if (!value && !mods.pending && tried.size !== memo.misses[id]?.length) {
      memo.misses[id] = [...tried];
      saveMemo(realm, memo);
    }
    moduleCache.set(key, { value, hit: !!value, tried });
    return value;
  };

  /*
   * Scans webpack module sources once per key (in the module build, Steam's chunks: findChunk).
   * `test(src, id, req)` returns the wanted value (or anything falsy to keep looking). Hits are
   * kept for good; misses are remembered for MISS_MS, so a hot path that asks every frame costs
   * one scan per window, not one per call. `sig` names what the test looks for (the module build
   * keeps a hit or miss per key and sig across starts: a changed test searches again).
   */
  const moduleCache = new Map();
  const MISS_MS = 30000;
  const hashOf = (text) => {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };
  const findModule = (key, test, sig) => {
    const cached = moduleCache.get(key);
    if (cached?.hit) return cached.value;
    const reqs = requires();
    if (!reqs.length && moduleRealm()) return findChunk(key, test, cached, sig);
    if (cached && performance.now() < cached.until) return cached.value;
    let value = null;
    let scanned = 0;
    outer: for (const req of reqs) {
      for (const id of Object.keys(req.m || {})) {
        scanned++;
        let src;
        try {
          src = Function.prototype.toString.call(req.m[id]);
        } catch {
          continue;
        }
        try {
          value = test(src, id, req) || null;
        } catch {
          value = null;
        }
        if (value) break outer;
      }
    }
    // Nothing to scan yet (webpack not hooked): don't remember that as a miss.
    if (scanned) moduleCache.set(key, { value, hit: !!value, until: performance.now() + MISS_MS });
    return value;
  };

  // A chunk's `import{x as alias}from"./chunk~…"`: that chunk's export (imports open a chunk)
  const IMPORT_LINE = /import\s*\{([^}]*)\}\s*from\s*[\x22\x27\x60]([^\x22\x27\x60]+)[\x22\x27\x60]/g;
  const chunkImportOf = (src, alias, req) => {
    for (const [, names, path] of src.slice(0, 200000).matchAll(IMPORT_LINE)) {
      for (const part of names.split(',')) {
        const [name, local = name] = part.split(/\s+as\s+/).map((s) => s.trim());
        if (local === alias) return run(() => req(new URL(path, req.base).href)?.[name]) ?? null;
      }
    }
    return null;
  };

  // The module a bundle binds to `alias` (`alias = req(123)` in `src`), loaded from that bundle.
  const importOf = (src, alias, req) => {
    if (req?.base) return chunkImportOf(src, alias, req);
    const name = alias.replace(/[$]/g, '\\$&');
    const hit = new RegExp(`(?:^|[^\\w$])${name}\\s*=\\s*[\\w$]+\\(\\s*(\\d+)\\s*\\)`).exec(src);
    return hit ? run(() => req(hit[1])) : null;
  };

  // The first truthy `name` global across this window and its opener/parent chain.
  const global = (name, test) => {
    for (const win of owners()) {
      try {
        const value = win[name];
        if (value && (!test || test(value))) return value;
      } catch { /* another origin's window throws when read: skipped */ }
    }
    return null;
  };

  /*
   * Steam's parts the theme reaches into, by name (SE.steam). Each is defined once, in
   * client/shared/steam/, with the ways to reach it, tried in order until one gives a value:
   *   global: [name, test]  a window global (Steam's stores)
   *   live(arg): Steam's drawn markup or React props (asked every time: null while not drawn)
   *   module: { marks, pick(src, id, req, arg) }  the webpack module or module build chunk whose
   *     source holds every mark (marks: a list, or arg => list; no quotes in them: the module build
   *     writes its strings as template literals); pick returns the value
   *   fallback(arg): the theme's own stand-in
   *   note: what it is and who uses it (dev/steam-report.js shows it; dev/steam-check.js reads
   *     the marks and globals against a steamui folder)
   * get(name, arg, { scan }): the value or null. A global or module hit is kept (per arg); scan:
   * false skips the module route (a scan of every module is a long task).
   * status(): [{ name, arg, route, takesArg, note }], route 'global' | 'live' | 'module' |
   * 'fallback' | 'missing' | 'not asked'.
   * exportsOf(req, id): a module's exports; local(src, name, req, id): a chunk's binding by name;
   * constOf(src, name): a chunk's string constant by name. whenRead(): a promise, once every chunk
   * Steam has loaded is read.
   */
  const parts = new Map();
  const kept = new Map();
  const routes = new Map();
  const exportsOf = (req, id) => Object.values(run(() => req(id)) || {});
  // A module build chunk's top-level binding by its name in `src`: the copy Millennium exports of
  // each (`x as __millennium_x_x`, in the served text only), Steam's own export of it, or its import
  const EXPORT_LIST = /export\s*\{([^}]*)\}/g;
  const local = (src, name, req, id) => {
    const ns = run(() => req(id));
    if (!ns) return null;
    if (`__millennium_x_${name}` in ns) return ns[`__millennium_x_${name}`];
    for (const [, list] of src.matchAll(EXPORT_LIST)) {
      for (const part of list.split(',')) {
        const [own, alias = own] = part.split(/\s+as\s+/).map((s) => s.trim());
        if (own === name && alias in ns) return ns[alias];
      }
    }
    return chunkImportOf(src, name, req);
  };
  // A module build chunk's string constant by its name (its classes: `UWr=\x60odv3qL0jKrQ-\x60`)
  const constOf = (src, name) =>
    (name && new RegExp(`(?:^|[^\\w$])${name.replace(/\$/g, '\\$')}=\x60([^\x60]+)\x60`).exec(src)?.[1]) || null;
  const steam = {
    define(name, spec) {
      parts.set(name, spec);
    },
    get(name, arg, { scan = true } = {}) {
      const key = arg === undefined ? name : `${name}:${arg}`;
      if (kept.has(key)) return kept.get(key);
      const spec = parts.get(name);
      if (!spec) return null;
      const keep = (route, value) => {
        routes.set(key, { name, arg, route });
        if (route === 'global' || route === 'module') kept.set(key, value);
        return value;
      };
      if (spec.global) {
        const [globalName, test] = spec.global;
        const value = global(globalName, test && ((v) => run(test, v)));
        if (value) return keep('global', value);
      }
      if (spec.live) {
        const value = run(spec.live, arg);
        if (value) return keep('live', value);
      }
      if (spec.module && scan) {
        const marks = typeof spec.module.marks === 'function' ? spec.module.marks(arg) : spec.module.marks;
        const value = findModule(`steam:${key}`, (src, id, req) =>
          marks.every((mark) => src.includes(mark)) ? spec.module.pick(src, id, req, arg) : null,
        hashOf(`${marks.join('\n')}\n${spec.module.pick}`));
        if (value) return keep('module', value);
      }
      if (spec.fallback) {
        const value = run(spec.fallback, arg);
        if (value) return keep('fallback', value);
      }
      routes.set(key, { name, arg, route: 'missing' });
      return null;
    },
    status: () => [...parts.keys()].flatMap((name) => {
      const asked = [...routes.values()].filter((r) => r.name === name);
      return asked.length ? asked : [{ name, route: 'not asked' }];
    }).map((r) => {
      const spec = parts.get(r.name);
      const takesArg = typeof spec.module?.marks === 'function' || spec.live?.length > 0;
      return { ...r, takesArg, note: spec.note || '' };
    }),
    exportsOf,
    local,
    constOf,
    whenRead,
  };

  // Steam's own word for a localization token (`#Name`) in Steam's language; null when it has none.
  const steamWord = (token) => {
    const text = run(() => global('LocalizationManager', (m) => typeof m.LocalizeString === 'function')?.LocalizeString(token, true));
    return typeof text === 'string' && text && !text.startsWith('#') ? text : null;
  };

  const railMode =() => !!document.body?.classList.contains('se-header-actions-ready');

  // The main window's view: its Library, or a Store/Community page in the native browser view.
  const libraryShown = () => {
    const path = run(() => mainWindow()?.LocationPathName);
    return path ? /^\/library\b/.test(path) : Boolean(document.querySelector(`.${C.GameListHomeAndSearch_Container}`));
  };

  const browserShown = () => {
    const path = run(() => mainWindow()?.LocationPathName) || '';
    if (/^\/(?:store|community|browser)(?:\/|$)/i.test(path)) return true;
    const local = document.querySelector(`.${C.LocalContentContainer}`);
    if (local?.hidden || local?.style.display === 'none') return true;
    if (path) return false;
    // No path: the Library shows when its game list does (libraryShown, without asking for the
    // main window again: it just said no path)
    if (document.querySelector(`.${C.GameListHomeAndSearch_Container}`)) return false;
    for (const owner of owners()) {
      const manager = run(() => owner.MainWindowBrowserManager);
      const url = run(() => manager?.m_URLRequested || manager?.m_URL) || '';
      if (/^https?:\/\//i.test(url)) return true;
    }
    return false;
  };

  Object.assign(SE, {
    owners, steamCall, isRunning, windowPlace, mainWindow, navigate, requires, findModule, importOf, global, steam,
    steamWord, railMode, libraryShown, browserShown, leadApp, lastMenuApp, noteMenuApp,
  });
})();
