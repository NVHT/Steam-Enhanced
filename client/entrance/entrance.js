/*
 * Splash entrance (the Window entrance setting, Splash), main window only; paired with entrance.css.
 *
 * client/loader.js holds the main window under a cover until the Library has finished
 * building, and marks <html data-se-entrance> with the setting. With "splash", this mounts the
 * splash over that cover as soon as the theme's scripts run, and the loader calls finish()
 * the moment the Library is ready (instead of lifting its cover):
 *
 *   loading  the last played game's art in the box where Home's stage sits on the
 *            wireframe Library (SE.wireframe, alive and busy), its art blurred round it, "Welcome back", its
 *            logo and name, one Library bar creeping toward 90%
 *            The wireframe's game list and Friends dock are drawn as they'll open (hidden, the
 *            dock's rail, their widths: SE.columns), so the art's box is in the stage's place;
 *            under it the board as Home last drew it (DRAWN_KEY, client/home/stage/board.js)
 *   ready    the bar fills, runs into gold and shines, the spinner gives way to a tick, "Ready"
 *   leave    everything but the art fades off the built Library, while the art moves into the
 *            real stage's art box (.se-hs-stage .se-hs-art), drawn with the stage's own art
 *            classes so it lands looking the same; then it fades and the splash removes itself
 *
 * Only the Library: the startup window before it has already
 * shown Network and sign-in. The game is the one Home's stage will feature first (its Games
 * setting: recent, favorites, a collection, added, random; client/home/stage/stage-settings.js); with
 * Home off (Steam's own) or Splash art None, no game's art, only the greeting. Its art's loaded copies are kept in localStorage, so it draws at
 * once, and checked against Steam's stores once they arrive (the splash comes after sign-in).
 * With none played yet it says "Welcome" over the wireframe alone. The move is skipped (the art
 * fades with the rest) under reduced motion, when Home's stage isn't on show or shows another
 * game. If the loader never calls finish(), SAFETY_MS does.
 *
 * Steam set to start on a Store or Community page (client/library/start-on-page.js): Steam's page
 * view draws over everything in the window, the splash too, so while the splash is up the box
 * Steam sizes it from is held at 1 px ([data-se-ent-hold], entrance.css): the page loads out of
 * sight and shows as the splash leaves. Told so (toPage()), the art fades with the rest, Home
 * not being where the window goes.
 *
 * The splash draws the page the window opens on (Start Up Location): its wireframe (SE.wireframe's
 * views) and the step's words ("Opening the Store"). The game's art is the Library's alone (it
 * hands into Home's stage): a page gets the greeting over its wireframe, the block in that page's
 * hero (the Store's Cinema hero, Friend Activity's first event, Community's cards, News' list of
 * stories), its inside left out under the words, and no game count. Steam says
 * where it starts only after the splash is up, so the last startup's page is remembered
 * (START_KEY, written by start-on-page.js) and setView() corrects it once Steam tells.
 *
 * A page is let out from under the splash only once it's styled: the page tells (core/core.js
 * posts SteamEnhanced.Styled; start-on-page.js passes it in toPage(isStyled)), and the splash
 * stays at Ready until then, PAGE_WAIT_MS at most, so Steam's own look never shows.
 */
(() => {
  window.__seEntrance?.destroy();
  const SE = window.__se;
  const root = document.documentElement;
  // The loader's choice for this load (the setting, and "Show splash")
  if (!SE || root.hasAttribute('data-se-styled') || root.dataset.seEntrance !== 'splash') return;

  const CREEP_MS = 3200;
  const FILL_MS = 320;
  const READY_HOLD_MS = 900; // long enough for the tick and the bar's shine
  const MOVE_MS = 650;
  const FADE_MS = 400;
  const SAFETY_MS = 6000;
  const PAGE_WAIT_MS = 4000;
  const PAGE_CHECK_MS = 100;
  // How long the app store may stay empty before this counts as a first run ("Welcome")
  const FIRST_RUN_MS = 1500;
  // The art box's corner in design px (entrance.css draws the same)
  const RADIUS = 20;
  const EASE = 'cubic-bezier(.4, 0, .2, 1)';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Where the window opens: the wireframe's view, the art's box in it, the step's words. The
  // Library with Home on Steam's (the Home setting) is Steam's Home: no stage, no game's art
  const homeOn = SE.settings?.get('home') !== 'steam';
  const VIEWS = {
    library: { box: '.se-wf-stage', step: SE.t('Loading your library') },
    steamhome: { box: '.se-wf-sh-news', step: SE.t('Loading your library') },
    store: { box: '.se-wf-cinema', step: SE.t('Opening the Store') },
    activity: { box: '.se-wf-event', step: SE.t('Opening Friend Activity') },
    community: { box: '.se-wf-masonry', step: SE.t('Opening Community') },
    news: { box: '.se-wf-hub-list', step: SE.t('Opening News') },
  };
  const START_KEY = 'se-start-view';
  const viewOf = (name) => (name === 'library' && !homeOn ? 'steamhome' : name);
  let view = viewOf(SE.run(() => localStorage.getItem(START_KEY)));
  if (!VIEWS[view]) view = viewOf('library');

  // Home's board as it was last drawn: its height, folded or not, its panels, and the art's widest
  const DRAWN_KEY = 'se-home-board-drawn';
  const board = (() => {
    try {
      const kept = JSON.parse(localStorage.getItem(DRAWN_KEY));
      return Array.isArray(kept?.cells) && Number.isFinite(kept.height) ? kept : null;
    } catch {
      return null; /* storage refused or unreadable: the wireframe's own board */
    }
  })();
  const frameHTML = () => SE.wireframe?.({ alive: true, busy: true, view, board }) || ''; // client/shared/wireframe.js

  const el = document.createElement('div');
  el.id = 'se-entrance';
  el.dataset.phase = 'loading';
  el.dataset.view = view;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="se-ent-ground"><div class="se-ent-ambient"></div>' +
    `${frameHTML()}<div class="se-ent-shadow"></div></div>` +
    // The stage's own art classes (client/home/stage/stage-hero.css), so it hands off unchanged
    '<div class="se-ent-art"><div class="se-hs-art"><div class="se-hs-layer" data-on></div><div class="se-hs-grade"></div></div></div>' +
    '<div class="se-ent-block"><div class="se-ent-game"><span class="se-ent-eyebrow"></span>' +
    '<span class="se-ent-logo"></span><span class="se-ent-name"></span></div>' +
    '<div class="se-ent-progress"><div class="se-ent-bar"><span></span></div>' +
    // The step as in the startup window: the theme's spinner while it runs, a tick once done
    '<div class="se-ent-meta"><span class="se-ent-status"><i class="se-ent-spin se-spin-arc"></i><b class="se-ent-tick"></b>' +
    `<span class="se-ent-step">${SE.esc(VIEWS[view].step)}</span></span>` +
    '<span class="se-ent-count"></span></div></div></div>';
  // Outside <body>: the loader watches the body's DOM to tell when the Library is built
  root.append(el);
  root.setAttribute('data-se-ent-hold', '');
  const release = () => root.removeAttribute('data-se-ent-hold');
  let toPage = false;
  let pageStyled = null; // () => whether the page has its look (start-on-page.js)

  const art = el.querySelector('.se-ent-art');
  const layer = el.querySelector('.se-hs-layer');
  // As wide as the stage's own will be (folded or no panels: wider)
  if (board?.heroMax) art.style.setProperty('--se-hs-hero-max', board.heroMax);
  const status = el.querySelector('.se-ent-step');
  const libBar = el.querySelector('.se-ent-bar > span');
  const CREEP_FROM = 0.04;
  const CREEP_TO = 0.9;
  const creep = libBar.animate([{ transform: `scaleX(${CREEP_FROM})` }, { transform: `scaleX(${CREEP_TO})` }], {
    duration: CREEP_MS,
    easing: 'cubic-bezier(.2, .6, .3, 1)',
    fill: 'forwards',
  });

  /*
   * The splash's steps run on frames watching the clock, not timers: after Reload UI during a
   * voice call the main window drops its timers for its first seconds, which stranded it at
   * "Loading". A hidden window has no frames; shown, every step that came due runs.
   */
  const timers = new Set();
  const later = (fn, ms) => {
    const due = performance.now() + ms;
    const job = { frame: 0 };
    const tick = () => {
      if (performance.now() < due) {
        job.frame = requestAnimationFrame(tick);
        return;
      }
      timers.delete(job);
      fn();
    };
    job.frame = requestAnimationFrame(tick);
    timers.add(job);
  };

  /* ---------- The art box: the wireframe's stage ---------- */

  let box = null;
  // The wireframe's box the art sits in (marked: entrance.css hides it under the art)
  let wfBox = null;
  const markBox = () => {
    wfBox = el.querySelector(VIEWS[view].box);
    wfBox?.setAttribute('data-se-ent-box', '');
  };
  markBox();
  // The columns as the window will have them, at the frame's scale of it (entrance.css insets the
  // frame 80 design px each side, 70 top and bottom), and the board's height: Home's, scaled from
  // the window it was kept in to this one (board.js keepDrawn), and held to the share of it Home
  // gives the board, about (board.js boardShare)
  const FRAME_SIDES = 160;
  const FRAME_ENDS = 140;
  const BOARD_MOST = (board?.share || 0.32) + 0.03;
  const placeColumns = () => {
    const frame = el.querySelector('.se-ent-ground > .se-wf');
    const { list, dock } = SE.columns.atStart();
    SE.attr(frame, 'data-list', list);
    SE.attr(frame, 'data-dock', dock);
    const u = Math.min(innerWidth / 1920, innerHeight / 1080);
    SE.cssVar(el, '--ent-scale', (1 - (FRAME_SIDES * u) / innerWidth).toFixed(4));
    const height = board && (board.win > 0 ? (board.height * innerHeight) / board.win : board.height);
    const tall = board && Math.min(height, innerHeight * BOARD_MOST) * (1 - (FRAME_ENDS * u) / innerHeight);
    SE.cssVar(el, '--se-wf-board-h', board ? `${tall.toFixed(1)}px` : null);
  };
  // One read, then the writes it decides: the art, its shadow and the game's block follow it
  const place = () => {
    placeColumns();
    const r = wfBox?.getBoundingClientRect();
    if (!r?.width) return;
    box = { left: r.left, top: r.top, width: r.width, height: r.height };
    for (const [name, value] of [['x', r.left], ['y', r.top], ['w', r.width], ['h', r.height], ['foot', innerHeight - r.bottom]]) {
      el.style.setProperty(`--ent-${name}`, `${Math.round(value * 100) / 100}px`);
    }
  };
  let placeFrame = 0;
  const onResize = () => {
    if (!placeFrame) placeFrame = requestAnimationFrame(() => {
      placeFrame = 0;
      place();
    });
  };
  place();
  addEventListener('resize', onResize);

  /* ---------- The game: the last one played (or the "Splash art" setting's), read live ---------- */

  // last (Home's game: the stage's first) | random (one of the most recently played, picked once)
  // | none (no game's art). With Home off (Steam's own Home) there's no stage for the art to land
  // in: no game's art either
  const ART = homeOn ? SE.settings?.get('splash-art') || 'last' : 'none';
  const RANDOM_FROM = 8;

  let shown = 0; // its appid
  let hasArt = false;

  /*
   * The game shown last time and the copies of its art that loaded, so the art draws at once
   * instead of after Steam's app list arrives and its copies are tried in turn. The live list
   * still decides: a different game there replaces it.
   */
  const HINT_KEY = 'se-splash-game';
  /*
   * What picks the game: Home's stage, by its Games setting (and collection). The remembered game
   * is used only while this still matches, so a changed setting never flashes the old pick.
   */
  const choice = `${SE.settings?.get('stage-source') || 'recent'}|${SE.settings?.get('stage-collection') || ''}`;
  const readHint = () => {
    try {
      const hint = JSON.parse(localStorage.getItem(HINT_KEY));
      if (!hint?.appid || !hint.hero || hint.choice !== choice) return null;
      // An in-memory copy's address (an HDR screen's logo, saved before saveHint asked for its own)
      // is gone by now: no logo, so Steam's is looked up
      if (/^blob:/.test(hint.logo || '')) hint.logo = '';
      // The art's and logo's kept pictures (keepPicture): drawn at once, the files not waited for
      hint.heroData = keptData('hero', hint.appid, hint.hero);
      hint.logoData = keptData('logo', hint.appid, hint.logo);
      return hint;
    } catch {
      return null;
    }
  };
  const saveHint = () => {
    const hero = layer.querySelector('.se-hs-hero');
    if (!shown || !hasArt || !hero) return;
    const logo = el.querySelector('.se-ent-logo-img');
    const logoSrc = logo ? SE.logoSource?.(logo) || logo.currentSrc : '';
    try {
      localStorage.setItem(HINT_KEY, JSON.stringify({
        appid: shown,
        choice,
        name: el.querySelector('.se-ent-name').textContent,
        // Drawn from its kept picture (a data: address): the file it was kept from
        hero: /^data:/.test(hero.currentSrc) ? hint?.hero || '' : hero.currentSrc,
        // The file's own address: not an HDR screen's untagged copy in memory (a blob: address gone by
        // the next start), nor a kept picture's data: address (the file it was kept from)
        logo: !logo || logo.hasAttribute('data-se-art-wait') ? '' : /^data:/.test(logoSrc) ? hint?.logo || '' : logoSrc,
      }));
    } catch { /* storage refused (full or blocked): kept in memory only */ }
  };

  /*
   * The art and the logo, kept small so the next splash draws them at once. A custom picture can be
   * a file of many MB (here a 4 MB hero and a 7.7 MB logo; Steam's own logo is 87 KB): loaded from
   * Steam's file server while it's busy with a Reload UI's library (a logo on an HDR screen also
   * fetched again for its untagged copy, core/runtime-art.js), they came after the splash had gone.
   * Kept as drawn, a WebP scaled to about the most the splash shows it at (the art box on a 4K
   * screen; the logo's 520 design px), the logo with its transparency and untagged (a redrawn
   * picture carries no colour tags, so an HDR screen shows it as is). Drawn on a CPU canvas: a GPU
   * canvas's read blacks out the window (client/game-page/play-bar.js).
   */
  const KEPT = {
    hero: { key: 'se-splash-hero', px: 2560, quality: 0.85, most: 1200 * 1024, source: (img) => img.currentSrc },
    logo: { key: 'se-splash-logo', px: 1100, quality: 0.92, most: 600 * 1024, source: (img) => SE.logoSource?.(img) || img.currentSrc },
  };
  const keptFor = {}; // kind → the appid whose picture was kept this run
  // The kept picture of a file, as a data: address, when it's still the one kept from
  const keptData = (kind, appid, src) => {
    try {
      const kept = src ? JSON.parse(localStorage.getItem(KEPT[kind].key)) : null;
      return kept?.appid === appid && kept.src === src && /^data:image\//.test(kept.data || '') ? kept.data : '';
    } catch {
      return ''; /* unreadable: no copy, the remembered game still drawn from its files */
    }
  };
  const keepPicture = async (kind, img, appid) => {
    const { key, px, quality, most, source } = KEPT[kind];
    const src = img.currentSrc;
    if (keptFor[kind] === appid || appid !== shown || !src || /^data:/.test(src) || !img.naturalWidth) return;
    keptFor[kind] = appid;
    const scale = Math.min(1, px / Math.max(img.naturalWidth, img.naturalHeight));
    const size = {
      resizeWidth: Math.max(1, Math.round(img.naturalWidth * scale)),
      resizeHeight: Math.max(1, Math.round(img.naturalHeight * scale)),
      resizeQuality: 'high',
    };
    let bitmap = null;
    try {
      // From the image as it's drawn; a file of another origin (Steam's CDN) can't be read so:
      // fetched, its copy read instead
      bitmap = await createImageBitmap(img, size).catch(async () => createImageBitmap(await (await fetch(src)).blob(), size));
      const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bitmap, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      canvas.width = canvas.height = 0;
      if (!blob) return;
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      if (data.length > most) return;
      localStorage.setItem(key, JSON.stringify({ appid, src: source(img), data }));
    } catch {
      /* unreadable (a tainted canvas, a failed fetch) or storage refused: the next splash loads the file as before */
    } finally {
      bitmap?.close();
    }
  };

  // The games played, most recent first
  const played = (store) =>
    SE.run(() =>
      store.allApps
        .filter((a) => a?.rt_last_time_played > 0 && SE.isLibraryGame(a))
        .sort((a, b) => b.rt_last_time_played - a.rt_last_time_played)
    ) || [];

  // A source that needs Steam's collections waits this long for them (inside FIRST_RUN_MS, so a
  // returning player never reads "Welcome" first), then takes what the stage has
  const COLLECTIONS_MS = 1200;
  const started = performance.now();

  /*
   * The game Home's stage will open on: its featured list's first (stageApps, which falls back to
   * the recently played as the stage does). undefined while that can't be told yet: the stage's
   * scripts not run, or a favorites or collection source before Steam's collections load.
   */
  const stageGame = () => {
    const stage = window.__seHomeStageParts;
    if (!stage?.stageApps || !stage.collectionApps) return undefined;
    const source = SE.settings?.get('stage-source');
    // Random waits for them too: they hold the hidden games
    const id = source === 'favorites' || source === 'random' ? 'favorite' : source === 'collection' ? SE.settings?.get('stage-collection') : '';
    if (id && stage.collectionApps(id) === null && performance.now() - started < COLLECTIONS_MS) return undefined;
    return SE.run(() => stage.stageApps()[0]) || null;
  };

  let picked; // the random pick, kept across the app list's checks
  const pickGame = (store) => {
    if (ART === 'none') return played(store)[0] || null; // only whether one was played: the greeting
    if (ART !== 'random') return stageGame();
    if (picked === undefined) {
      const pool = played(store).slice(0, RANDOM_FROM);
      if (pool.length) picked = pool[Math.floor(Math.random() * pool.length)];
    }
    return picked || null;
  };

  // { appid, name, hero: [urls], logo: [urls], steams: the logo's copies are Steam's (not remembered) };
  // a second call (the live game differs) replaces the first
  function paintGame(game) {
    shown = game.appid;
    hasArt = false;
    layer.textContent = '';
    const hero = SE.art.img(game.hero, 'se-hs-hero');
    // The blurred fill (the stage's and the splash's ambient) paints whichever copy loaded
    hero.addEventListener('load', () => {
      if (hero.parentNode !== layer) return; // replaced while it loaded: the game before this one's
      const url = `url(${JSON.stringify(hero.currentSrc)})`;
      layer.style.setProperty('--se-hs-art', url);
      el.style.setProperty('--ent-art', url);
      hasArt = true;
      if (view === 'library') el.dataset.art = '';
      keepPicture('hero', hero, shown);
    }, { once: true });
    layer.append(hero);

    paintLogo(game.logo, game.steams);
    el.querySelector('.se-ent-name').textContent = game.name || '';
    el.querySelector('.se-ent-eyebrow').textContent = SE.t('Welcome back');
    el.dataset.game = 'back';
  }

  // The game's logo from its copies; the name shows only while there's none (entrance.css). Once
  // one loads it's remembered with the game (saveHint), so the next splash draws it at once
  function paintLogo(urls, steams = false) {
    const logo = el.querySelector('.se-ent-logo');
    logo.textContent = '';
    delete el.dataset.logo;
    if (!urls.length) return;
    // The remembered copy failing: Steam's copies of the game's logo, whenever that happens (the
    // live check may already have passed it by while it was still loading)
    const img = SE.art.img(urls, 'se-ent-logo-img', () => {
      const current = img.parentNode === logo; // not one a later game's logo replaced
      img.remove();
      if (current && !steams && shown) paintLogo(SE.logoURLs(shown, SE.appStore()), true);
    });
    img.addEventListener('load', () => {
      if (img.parentNode !== logo) return;
      el.dataset.logo = '';
      saveHint();
      keepPicture('logo', img, shown);
    }, { once: true });
    logo.append(img);
  }

  // The remembered game is last run's: only the "Last played" choice draws it ahead of the list,
  // and not with Home's games Random, which are others each run
  const hint = ART === 'last' && SE.settings?.get('stage-source') !== 'random' ? readHint() : null;
  if (hint) {
    const logo = [hint.logoData, hint.logo].filter(Boolean);
    const hero = [hint.heroData, hint.hero].filter(Boolean);
    paintGame({ appid: hint.appid, name: hint.name, hero, logo });
  }

  const firstRun = () => {
    if (el.dataset.game) return;
    el.querySelector('.se-ent-eyebrow').textContent = SE.t('Welcome');
    el.dataset.game = 'new';
  };

  // Steam has no event for its app list arriving, so this asks until it's there; asked until the
  // live list has spoken, a remembered game drawn meanwhile included
  let waiting = null;
  let checked = false;
  const tryGame = () => {
    const store = SE.appStore();
    if (!SE.run(() => store.allApps.length)) return;
    // The library's size beside the bar: the games it lists, as the game list counts them
    const games = SE.run(() => store.allApps.filter((a) => a && (a.app_type === 1 || SE.isShortcut(a))).length);
    if (games) el.querySelector('.se-ent-count').textContent = SE.t.n(games, '{n} game', '{n} games', { n: games.toLocaleString() });
    const game = pickGame(store);
    if (game === undefined) return; // not told yet: asked again
    // The remembered game stands unless the list names another, or its art no longer loads
    const stale = !shown || game?.appid !== shown || layer.querySelector('.se-hs-hero')?.hidden;
    if (game && ART === 'none') {
      // A returning player, with no game's art: the greeting alone over the wireframe
      el.querySelector('.se-ent-eyebrow').textContent = SE.t('Welcome back');
      el.dataset.game = 'back';
    } else if (game && stale) {
      paintGame({
        appid: game.appid,
        name: game.display_name,
        hero: SE.heroURLs(game.appid, store),
        logo: SE.logoURLs(game.appid, store),
        steams: true,
      });
    } else if (game && !el.querySelector('.se-ent-logo-img')) {
      // The remembered game came without a logo (none had loaded last time) or its copy failed:
      // Steam's copies of it, now the list is here
      paintLogo(SE.logoURLs(game.appid, store), true);
    } else if (!game) {
      firstRun();
    }
    checked = true;
    waiting?.disconnect();
    waiting = null;
  };
  tryGame();
  if (!checked) waiting = SE.poll(tryGame, 150);
  later(firstRun, FIRST_RUN_MS);

  /* ---------- Finish: Ready, then the art into Home's stage ---------- */

  let moving = null;

  // The art from its box into the stage's art box: laid out there at once, drawn back over its
  // box by a transform and a clip (the two boxes' shapes differ), then let go
  function moveArt() {
    const stage = document.querySelector('.se-hs-stage');
    const target = stage?.querySelector('.se-hs-art');
    const live = window.__seHomeStageParts?.live; // client/home/stage/stage.js
    const onShow = live?.apps?.[live.selected]?.appid;
    if (!box || !hasArt || reduced.matches || !target || !shown || onShow !== shown || !SE.visible(stage)) return false;
    const to = target.getBoundingClientRect();
    const stageH = stage.getBoundingClientRect().height;
    if (!to.width || !to.height) return false;

    const scale = box.width / to.width;
    const height = Math.max(to.height, box.height / scale);
    const radius = (RADIUS * Math.min(innerWidth / 1920, innerHeight / 1080)) / scale;
    Object.assign(art.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${height}px` });
    art.style.setProperty('--se-hs-h', `${stageH}px`);
    // The panels folded or none on: the stage's art is wider (stage.js), so the splash's lands so too
    art.style.setProperty('--se-hs-hero-max', stage.style.getPropertyValue('--se-hs-hero-max'));
    el.dataset.move = '';
    moving = art.animate([
      {
        transform: `translate(${box.left - to.left}px, ${box.top - to.top}px) scale(${scale})`,
        clipPath: `inset(0 0 ${height - box.height / scale}px 0 round ${radius}px)`,
      },
      { transform: 'none', clipPath: `inset(0 0 ${height - to.height}px 0 round 0px)` },
    ], { duration: MOVE_MS, easing: EASE, fill: 'forwards' });
    return true;
  }

  const destroy = () => {
    release();
    for (const job of timers) cancelAnimationFrame(job.frame);
    timers.clear();
    waiting?.disconnect();
    waiting = null;
    cancelAnimationFrame(placeFrame);
    removeEventListener('resize', onResize);
    creep.cancel();
    moving?.cancel();
    el.remove();
    if (window.__seEntrance === api) delete window.__seEntrance;
  };

  // A page waits for its look (toPage's isStyled), PAGE_WAIT_MS at most, before the splash goes
  const leaveWhenStyled = (since = performance.now()) => {
    if (!toPage || !pageStyled || SE.run(pageStyled) || performance.now() - since > PAGE_WAIT_MS) leave();
    else later(() => leaveWhenStyled(since), PAGE_CHECK_MS);
  };

  const leave = () => {
    waiting?.disconnect();
    waiting = null;
    removeEventListener('resize', onResize);
    if (ART === 'last') saveHint(); // a random pick isn't last run's game
    // A failed hand-off (Home's stage not as expected) fades the art with the rest, never strands
    // the splash; so does a page to show instead of Home, let out from under it now
    const moved = !toPage && SE.run(moveArt) === true;
    release();
    // Moved, the art waits in the stage's place, then fades over the real one; else it all fades
    el.dataset.phase = 'leave';
    if (moved) {
      later(() => {
        el.dataset.phase = 'done';
      }, MOVE_MS);
    }
    later(destroy, (moved ? MOVE_MS : 0) + FADE_MS + 50);
  };

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    // Wherever the creep had got to, from its own eased progress: getComputedStyle here forced
    // the style pass of the Library Steam had just built (~50 ms in the reveal)
    const progress = creep.effect?.getComputedTiming().progress ?? 0;
    const from = CREEP_FROM + (CREEP_TO - CREEP_FROM) * progress;
    creep.cancel();
    libBar.animate([{ transform: `scaleX(${from})` }, { transform: 'none' }], {
      duration: FILL_MS,
      easing: EASE,
      fill: 'forwards',
    });
    later(() => {
      status.textContent = SE.t('Ready');
      el.dataset.phase = 'ready';
    }, FILL_MS);
    later(leaveWhenStyled, FILL_MS + READY_HOLD_MS);
  };

  later(finish, SAFETY_MS);
  // Last resort: gone after the longest run it could have (Ready, the move, the fade), whatever
  // stopped it. If even these never run, entrance.css's se-ent-strand hides it
  later(destroy, SAFETY_MS + FILL_MS + READY_HOLD_MS + PAGE_WAIT_MS + MOVE_MS + FADE_MS + 1000);
  const api = {
    finish,
    destroy,
    // A page shows instead of Home: isStyled() says when it has its look
    toPage(isStyled) {
      toPage = true;
      pageStyled = typeof isStyled === 'function' ? isStyled : null;
    },
    // The page Steam opens on, once it tells (start-on-page.js): the wireframe and words follow
    setView(next) {
      next = viewOf(next);
      if (!VIEWS[next] || next === view) return;
      view = next;
      el.dataset.view = view;
      SE.attr(el, 'data-art', hasArt && view === 'library' ? '' : null);
      const old = el.querySelector('.se-ent-ground > .se-wf');
      const tmp = document.createElement('div');
      tmp.innerHTML = frameHTML();
      if (old && tmp.firstElementChild) old.replaceWith(tmp.firstElementChild);
      if (el.dataset.phase === 'loading') status.textContent = VIEWS[view].step;
      markBox();
      place();
    },
  };
  window.__seEntrance = api;
})();
