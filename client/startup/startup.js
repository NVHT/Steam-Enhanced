/*
 * The startup window (client/startup/startup.css, sign-in.css): the lockup and the two-step bar
 * (Network, then signing in), the background layer, and
 * the sign-in form's tags.
 */
((SE) => {
  window.__seStartup?.destroy();
  if (!document.body) return;

  const { C, t } = SE;
  const CLS = {
    animatedBg: C.LoginAnimatedBackground,
    china: C.SteamChina,
    login: C.Login,
    statusBox: C.LoginStatusContainer,
    chooser: C.UserChooser,
    // Steam Guard's "Account name: …" line, on its code and its mobile confirmation screens
    guard: C.ProtectingAccount,
    // A failed sign-in's title (Can't connect, Too many retries...)
    failure: C.FailureTitle,
    // The status screen's user box, its avatar and persona name (readAccount)
    user: C.UserContainer,
    avatar: C.Avatar,
    persona: C.PersonaName,
  };

  const SIGNIN_ATTR = 'data-se-si';
  // LoginStore loginState enum: 2 = network, 3 = steam server, 4 = library, 6 = shutdown
  const LOGIN_PHASES = { 2: 'net', 3: 'server', 4: 'lib', 6: 'off' };
  // The failure screen's `failure` prop (sp.js, the login module's failure enum): 3 = Network
  const FAILURE_NETWORK = 3;
  const VALID_BACKGROUNDS = ['sparks', 'aurora', 'library', 'mosaic', 'wall', 'plain', 'dots', 'steam'];

  const docRoot = document.documentElement;
  const MOSAIC_COLS = 12;
  const MOSAIC_GAP = 6;

  let lockup = null;
  let steps = null;
  let bgLayer = null;
  let bgLayerKind = '';
  let bgLayerHost = null;
  let poller = null;
  let loginEvents = null;
  let watcher = null;
  let mosaicResizeObserver = null;
  // The Startup background setting (client/shared/settings/settings.js), read live
  const resolveBackgroundSetting = () => {
    const val = SE.settings?.get('startup-background');
    return VALID_BACKGROUNDS.includes(val) ? val : 'sparks';
  };

  const resolveLoginStore = () => SE.global('loginStore', (s) => typeof s.loginState === 'number');

  const readPhase = (statusBox) => {
    const store = resolveLoginStore();
    const state = store
      ? store.loginState
      : SE.fromProps(statusBox, 12, (p) => (typeof p.loginState === 'number' ? p.loginState : undefined));
    return LOGIN_PHASES[state] || '';
  };

  const buildLockup = () => {
    const el = document.createElement('div');
    el.className = 'se-startup-lockup';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="se-startup-brand"><span class="se-startup-tile"></span><span class="se-startup-word"><span>Steam</span> Enhanced</span></div>' +
      '<div class="se-startup-heading"><b></b><span></span></div>';
    return el;
  };

  // Steam's own status line says the same in the window's language; the bar is decoration.
  const buildSteps = () => {
    const el = document.createElement('div');
    el.className = 'se-startup-steps';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="se-startup-track"><span data-step="net"><i></i></span><span data-step="server"><i></i></span></div>' +
      '<div class="se-startup-labels">' +
        '<span data-step="net"><i class="se-startup-spin se-spin-arc"></i><b class="se-startup-tick"></b><span></span></span>' +
        '<span data-step="server"><i class="se-startup-spin se-spin-arc"></i><b class="se-startup-tick"></b><img class="se-startup-avatar" alt=""><span></span></span>' +
      '</div>';
    return el;
  };

  // The status screen's title (Steam's own status line is often empty); none on a login screen.
  const HEADINGS = {
    net: [t('Connecting…'), ''],
    server: [t('Signing in…'), t('The Library opens next, in the main window.')],
    lib: [t('Signed in'), t('Opening the Library…')],
    off: [t('Shutting down…'), ''],
  };

  /*
   * Each step's state, fill and words: a login screen waits on the second step; the Library
   * phase is the signed-in beat; shutting down ends both.
   */
  const stepStates = (phase, account) => {
    const who = account?.name;
    const signingIn = who ? t('Signing in as {name}…', { name: who }) : t('Signing in…');
    // Each label names its step, a spinner while it runs and a tick once done; the heading
    // says what is happening.
    const net = phase === 'net'
      ? { state: 'current', fill: 0, text: t('Network') }
      : { state: 'done', fill: 1, text: t('Network') };
    let server;
    if (phase === 'net') server = { state: 'waiting', fill: 0, text: signingIn };
    else if (phase === 'server') server = { state: 'current', fill: 0, text: signingIn };
    else if (phase === 'lib') server = { state: 'done', fill: 1, text: who ? t('Signed in as {name}', { name: who }) : t('Signed in') };
    else if (phase === 'off') server = { state: 'done', fill: 1, text: t('Shutting down') };
    else server = { state: 'waiting', fill: 0, text: t('Waiting for sign-in') };
    // A failed sign-in: no connection stops at the first step, anything else at the second.
    if (phase === 'net-failed') return { net: { state: 'failed', fill: 1, text: t('No connection') }, server };
    if (phase === 'failed') return { net, server: { state: 'failed', fill: 1, text: t('Sign-in failed') } };
    return { net, server };
  };

  // The lockup's title and line for a phase; none for a login screen
  const setHeading = (phase) => {
    const [title, sub] = HEADINGS[phase] || ['', ''];
    const heading = lockup.querySelector('.se-startup-heading');
    SE.setText(heading.firstChild, title);
    SE.setText(heading.lastChild, sub);
  };

  const updateSteps = (phase, account) => {
    for (const [id, step] of Object.entries(stepStates(phase, account))) {
      for (const el of steps.querySelectorAll(`[data-step="${id}"]`)) SE.mark(el, 'data-state', step.state);
      const track = steps.querySelector(`.se-startup-track [data-step="${id}"]`);
      if (track.style.getPropertyValue('--se-fill') !== String(step.fill)) track.style.setProperty('--se-fill', step.fill);
      const text = steps.querySelector(`.se-startup-labels [data-step="${id}"] > span`);
      SE.setText(text, step.text);
    }
    setHeading(phase);
    const avatar = steps.querySelector('.se-startup-avatar');
    const src = phase === 'net' || phase === 'server' || phase === 'lib' ? account?.avatar || '' : '';
    SE.attr(avatar, 'src', src || null);
  };

  // The lockup and the bar, kept in the login host of whichever screen is up.
  const mountChrome = (host, withSteps) => {
    if (!lockup || lockup.parentNode !== host) {
      lockup?.remove();
      lockup = buildLockup();
      host.append(lockup);
    }
    if (!withSteps) {
      steps?.remove();
      steps = null;
    } else if (!steps || steps.parentNode !== host) {
      steps?.remove();
      steps = buildSteps();
      host.append(steps);
    }
  };

  const removeChrome = () => {
    lockup?.remove();
    steps?.remove();
    lockup = steps = null;
  };

  /*
   * The account Steam shows under its status line: its user box (avatar and persona name), which
   * Steam draws inside the spinner's component, so it's found by its own classes. Before Steam
   * knows the account the box is hidden with a blank name: no account then. Once read, the box is
   * hidden: its name and avatar move into the bar.
   */
  const readAccount = (statusBox) => {
    const chip = statusBox.querySelector(`.${CLS.user}`);
    const name = chip?.querySelector(`.${CLS.persona}`)?.textContent.trim();
    const img = chip?.querySelector(`.${CLS.avatar} img`);
    if (!name || !img) return null;
    SE.mark(chip, 'data-se-startup-account');
    return { name, avatar: img.currentSrc || img.src };
  };

  // Steam's wall, as a full address: --se-startup-wall is read in the theme's stylesheets, served
  // from Millennium's host, where a root-relative /images/ path finds nothing
  const resolveWallImage = (host) => {
    const computedBg = getComputedStyle(host).backgroundImage;
    if (computedBg && computedBg !== 'none') return computedBg;
    const file = host.classList.contains(CLS.china) ? 'client_login_bg_grid_china.jpg' : 'client_login_bg_grid.jpg';
    return `url("${new URL(`/images/${file}`, location.href).href}")`;
  };

  /*
   * Sparks: the mark's colours (blue, white, a little gold) drifting and twinkling, each with its
   * way to the window's middle (--cx, --cy): once signed in (the Library phase) they gather there,
   * and the main window's Logo entrance builds its mark from sparks flying in (client/loader.js).
   * Placed the same every start (a fixed seed).
   */
  const SPARK_COUNT = 80;
  /*
   * Where the sparks are on screen, for the main window's entrance to start its own from
   * (client/loader.js handedSparks): the hand-over between the two windows. Measured as they are
   * drawn (the pull's progress, each one's drift and twinkle, its size), and kept up to date every
   * SPARK_HAND_MS while signed in, so what's kept is what was last on screen when the window
   * closed. One row a spark: [x, y (its middle), colour, size, opacity], as shares of the
   * screen (x and size of its width, y of its height): the two windows can be zoomed differently,
   * and each window's own measures (its px, its screen position and size) only agree with each
   * other, so each converts through the screen it's on; client/loader.js does the same the other
   * way.
   */
  // A point in the window (px) as a share of the screen, through the window's place on it
  const onScreen = () => {
    const across = (outerWidth || innerWidth) / innerWidth;
    const down = (outerHeight || innerHeight) / innerHeight;
    const left = screenX - (screen.availLeft || 0);
    const top = screenY - (screen.availTop || 0);
    return (x, y) => [(left + x * across) / screen.width, (top + y * down) / screen.height, across / screen.width];
  };
  const measureSparks = () => {
    if (!bgLayer || bgLayerKind !== 'sparks') return;
    const share = onScreen();
    const sparks = [...bgLayer.children].map((node, i) => {
      // The star itself (its drift and twinkle are its own, the pull is its spark's)
      const star = node.firstElementChild || node;
      const box = star.getBoundingClientRect();
      const [x, y, unit] = share(box.left + box.width / 2, box.top + box.height / 2);
      return [
        Math.round(x * 1e5) / 1e5,
        Math.round(y * 1e5) / 1e5,
        sparkPlaces[i]?.[2] ?? 0,
        Math.round(box.width * unit * 1e6) / 1e6,
        Math.round(Number(getComputedStyle(star).opacity) * 100) / 100,
      ];
    });
    SE.run(() => localStorage.setItem(SPARKS_KEY, JSON.stringify({ at: Date.now(), sparks })));
  };
  const handSparks = () => {
    if (sparkHand) return;
    measureSparks();
    sparkHand = setInterval(measureSparks, SPARK_HAND_MS);
  };
  const stopHanding = () => {
    clearInterval(sparkHand);
    sparkHand = null;
  };
  /*
   * The sparks' scatter, the same every start (a fixed seed): clear of the lockup, the heading and
   * the bar (SPARK_CLEAR, shares of the window: left, top, right, bottom), so they gather on the
   * right and between the words; most small and faint, a few bigger and brighter, for depth.
   * One row a spark: [x, y (%), colour (0 blue, 1 white, 2 gold), size, twinkle s, its offset s].
   * client/loader.js startupSparks works the same scatter out again: keep the two in step.
   */
  const SPARK_CLEAR = [[0, 0, 50, 31], [0, 31, 48, 55], [0, 78, 100, 100]];
  const sparkScatter = (count) => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const clear = (x, y) => SPARK_CLEAR.some(([l, t, r, b]) => x > l && x < r && y > t && y < b);
    const out = [];
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      let tries = 0;
      do {
        x = 3 + rand() * 94;
        y = 4 + rand() * 72;
      } while (tries++ < 12 && clear(x, y));
      const colour = i % 8 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      const z = rand() < 0.18 ? 1.1 + rand() * 0.3 : 0.6 + rand() * 0.35;
      out.push([x, y, colour, z, 5 + rand() * 6, -rand() * 10]);
    }
    return out;
  };
  const sparksMarkup = () => {
    sparkPlaces = [];
    let out = '';
    for (const [x, y, colour, z, d, w] of sparkScatter(SPARK_COUNT)) {
      sparkPlaces.push([x, y, colour]);
      // Its brightest: the bigger, the brighter
      const peak = 0.5 + 0.45 * Math.min(1, (z - 0.6) / 0.8);
      out +=
        `<i class="c${colour}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;` +
        `--z:${z.toFixed(2)};--o:${peak.toFixed(2)};--d:${d.toFixed(1)}s;--w:${w.toFixed(1)}s"><b></b></i>`;
    }
    return out;
  };

  // The star in the sparks' three colours (the accent and the strong text as the palette has them,
  // and the mark's gold): pictures, not a mask, which costs a layer more to draw (client/loader.js
  // draws the entrance's the same way)
  const SPARK_STAR = 'M50 0 C53 32 68 47 100 50 C68 53 53 68 50 100 C47 68 32 53 0 50 C32 47 47 32 50 0 Z';
  const sparkPictures = () => {
    const style = getComputedStyle(docRoot);
    const token = (name, fallback) => {
      const value = style.getPropertyValue(name).trim();
      return /^(#[0-9a-f]{3,8}|rgba?\([^()]*\))$/i.test(value) ? value : fallback;
    };
    return [token('--se-accent', '#7cc4ff'), token('--se-text-strong', '#ffffff'), '#f0c060'].map(
      (fill) =>
        `url("data:image/svg+xml,${encodeURIComponent(
          `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SPARK_STAR}' fill='${fill}'/></svg>`,
        )}")`,
    );
  };

  const syncMosaicGrid = () => {
    if (!bgLayer || bgLayerKind !== 'mosaic') return;
    const grid = bgLayer.querySelector('.se-startup-mosaic');
    const width = bgLayer.clientWidth || innerWidth;
    const height = bgLayer.clientHeight || innerHeight;
    const cellWidth = (width - MOSAIC_GAP * (MOSAIC_COLS + 1)) / MOSAIC_COLS;
    const rows = Math.ceil(height / (cellWidth * 1.5 + MOSAIC_GAP)) + 1;
    const targetCount = MOSAIC_COLS * rows;

    while (grid.children.length < targetCount) {
      const idx = grid.children.length;
      const tile = document.createElement('span');
      tile.style.setProperty('--se-tile-dur', `${6 + ((idx * 13) % 7)}s`);
      tile.style.setProperty('--se-tile-delay', `${-((idx * 37) % 97) / 10}s`);
      grid.append(tile);
    }
    while (grid.children.length > targetCount) {
      grid.lastChild.remove();
    }
  };

  const removeBackgroundLayer = () => {
    mosaicResizeObserver?.disconnect();
    mosaicResizeObserver = null;
    bgLayer?.remove();
    bgLayer = null;
    if (bgLayerHost) SE.unmark(bgLayerHost, 'data-se-startup-host');
    bgLayerHost = null;
    bgLayerKind = '';
  };

  const mountBackgroundLayer = (kind) => {
    const host = document.querySelector(`.${CLS.animatedBg}`);
    if (kind === 'steam' || !host) {
      removeBackgroundLayer();
      return;
    }
    if (bgLayer && bgLayerHost === host && bgLayerKind === kind) return;
    removeBackgroundLayer();

    const wallImg = resolveWallImage(host);
    bgLayer = document.createElement('div');
    bgLayer.className = 'se-startup-bg';
    bgLayer.dataset.kind = kind;
    bgLayer.setAttribute('aria-hidden', 'true');
    bgLayer.style.setProperty('--se-startup-wall', wallImg);

    if (kind === 'mosaic') bgLayer.innerHTML = '<div class="se-startup-mosaic"></div>';
    if (kind === 'sparks') {
      bgLayer.innerHTML = sparksMarkup();
      sparkPictures().forEach((picture, i) => bgLayer.style.setProperty(`--se-spark-${i}`, picture));
    }
    // The Library's wireframe, alive and busy (client/shared/wireframe.js); Aurora draws it
    // faintly over three glows (startup.css)
    const wireframe = SE.wireframe?.({ alive: true, busy: true, view: SE.settings?.get('home') === 'steam' ? 'steamhome' : 'library' }) || '';
    if (kind === 'library') bgLayer.innerHTML = wireframe;
    if (kind === 'aurora') bgLayer.innerHTML = '<i class="se-startup-glow"></i>'.repeat(3) + wireframe;
    host.append(bgLayer);
    bgLayerHost = host;
    bgLayerKind = kind;
    SE.mark(host, 'data-se-startup-host');

    if (kind === 'mosaic') {
      syncMosaicGrid();
      mosaicResizeObserver = new ResizeObserver(syncMosaicGrid);
      mosaicResizeObserver.observe(bgLayer);
    }
  };

  // Tag sign-in form elements structurally so sign-in.css remains resilient to hash changes.
  const tagNode = (el, role) => SE.mark(el, SIGNIN_ATTR, role);

  const clearSigninTags = () => {
    for (const el of document.querySelectorAll(`[${SIGNIN_ATTR}]`)) {
      SE.unmark(el, SIGNIN_ATTR);
      SE.unmark(el, 'data-se-si-busy');
    }
  };

  const annotateSigninForm = (form) => {
    const cardNode = form.parentElement;
    const columnNode = cardNode?.parentElement;
    if (!cardNode || !columnNode) return;

    tagNode(columnNode, 'column');
    tagNode(cardNode, 'card');
    tagNode(form, 'form');

    let passedCard = false;
    for (const child of columnNode.children) {
      if (child === cardNode) {
        passedCard = true;
        continue;
      }
      if (!passedCard && child.querySelector('svg')) {
        tagNode(child, 'logo');
        for (const sub of child.children) {
          tagNode(sub, sub.tagName.toLowerCase() === 'svg' ? 'wordmark' : 'back');
        }
      } else if (passedCard && child.querySelector('a, div, span')) {
        tagNode(child, 'footer');
        for (const sub of child.children) {
          if (sub.children.length) {
            tagNode(sub, 'create');
            tagNode(sub.firstElementChild, 'create-prompt');
            if (sub.lastElementChild !== sub.firstElementChild) {
              tagNode(sub.lastElementChild, 'create-link');
            }
          } else {
            tagNode(sub, 'help');
          }
        }
      }
    }

    const formChildren = [...form.children];
    for (const child of formChildren) {
      if (child.querySelector('input')) {
        tagNode(child, 'field');
        tagNode(child.querySelector('label'), 'label');
        tagNode(child.querySelector('input'), 'input');
      } else if (child.querySelector('[role="checkbox"]')) {
        tagNode(child, 'remember');
        tagNode(child.querySelector('[role="checkbox"]'), 'check');
      } else if (child.querySelector('button')) {
        tagNode(child, 'submit');
        tagNode(child.querySelector('button'), 'button');
      } else if (child === formChildren[formChildren.length - 1] || !child.querySelector('*')) {
        tagNode(child, 'error');
      }
    }

    const qrColumn = [...cardNode.children].find(el => el !== form);
    if (qrColumn) {
      tagNode(qrColumn, 'qr');
      const innerBox = qrColumn.firstElementChild;
      const parts = innerBox ? [...innerBox.children] : [];
      const qrTile = parts.find(el => el.querySelector('canvas, svg, img'));
      for (const el of parts) {
        if (el === qrTile) continue;
        if (el.tagName === 'LABEL') tagNode(el, 'qr-label');
        else if (el.querySelector('a')) tagNode(el, 'qr-help');
      }
      if (qrTile) {
        tagNode(qrTile, 'qr-tile');
        const relWrapper = [...qrTile.querySelectorAll('div')].find(d => d.style.position === 'relative');
        tagNode(relWrapper?.firstElementChild || qrTile.querySelector('canvas, svg, img'), 'qr-code');
        SE.attr(qrTile, 'data-se-si-busy', relWrapper?.children.length > 1 ? '' : null);
      }
    }

  };

  const detectLoginScreen = () => {
    const loginHost = document.querySelector(`.${CLS.login}`);
    if (!loginHost) return null;
    // The form first, window-wide: from the chooser (Add Account) it wasn't found in the host.
    const passwordInput = document.querySelector('form input[type="password"]');
    if (passwordInput) return { kind: 'signin', el: passwordInput.closest('form') };
    const guard = document.querySelector(`.${CLS.guard}`);
    if (guard) return { kind: 'guard', el: guard };
    const failure = document.querySelector(`.${CLS.failure}`);
    if (failure) return { kind: 'failure', el: failure };
    const chooser = loginHost.querySelector(`.${CLS.chooser}`);
    if (chooser) return { kind: 'chooser', el: chooser };
    return { kind: 'other', el: loginHost };
  };

  const stopPolling = () => {
    poller?.disconnect();
    poller = null;
    SE.run(() => loginEvents?.unregister?.());
    loginEvents = null;
  };

  const resetStartupState = () => {
    stopPolling();
    stopHanding();
    removeChrome();
    clearSigninTags();
    for (const el of document.querySelectorAll('[data-se-startup-account]')) SE.unmark(el, 'data-se-startup-account');
    removeBackgroundLayer();
    for (const attrName of ['data-se-startup', 'data-se-startup-phase', 'data-se-startup-bg', 'data-se-login']) {
      SE.unmark(docRoot, attrName);
    }
  };

  const update = () => {
    const statusBox = document.querySelector(`.${CLS.statusBox}`);
    const loginHost = statusBox?.closest(`.${CLS.login}`);
    const phase = statusBox ? readPhase(statusBox) : '';
    const bgKind = resolveBackgroundSetting();

    if (statusBox && loginHost && phase) {
      clearSigninTags();
      SE.unmark(docRoot, 'data-se-login');
      SE.mark(docRoot, 'data-se-startup');
      SE.mark(docRoot, 'data-se-startup-phase', phase);
      SE.mark(docRoot, 'data-se-startup-bg', bgKind);
      mountChrome(loginHost, true);
      updateSteps(phase, readAccount(statusBox));
      mountBackgroundLayer(bgKind);
      // Signed in: the Library opens next, so the sparks are handed on now
      if (phase === 'lib') handSparks();
      else stopHanding();
      return;
    }

    const screen = detectLoginScreen();
    if (!screen) {
      resetStartupState();
      return;
    }

    SE.unmark(docRoot, 'data-se-startup-phase');
    SE.mark(docRoot, 'data-se-startup');
    SE.mark(docRoot, 'data-se-login', screen.kind);
    SE.mark(docRoot, 'data-se-startup-bg', bgKind);

    if (screen.kind === 'signin') annotateSigninForm(screen.el);
    else clearSigninTags();
    // The chooser, the form and Steam Guard have no step to show (the last two need the window's foot).
    const withSteps = screen.kind === 'other' || screen.kind === 'failure';
    mountChrome(document.querySelector(`.${CLS.login}`), withSteps);
    if (screen.kind === 'failure') {
      const failure = SE.fromProps(screen.el, 12, (p) => (typeof p.failure === 'number' ? p.failure : undefined));
      updateSteps(failure === FAILURE_NETWORK ? 'net-failed' : 'failed', null);
    } else if (withSteps) updateSteps('', null);
    // The lockup carries over from a status screen in the same host: its title goes
    else setHeading('');
    mountBackgroundLayer(bgKind);
  };

  const startPolling = () => {
    if (poller) return;
    update();
    // Steam reports each login step and percentage (loginStore.OnLoginStateChange is fed by the
    // same event), so the bar moves on the event. The poll stays as a slow backstop for the
    // card swaps the event doesn't cover.
    loginEvents = SE.run(() => SE.global('SteamClient')?.User?.RegisterForLoginStateChange?.(() => update()));
    poller = SE.poll(update, loginEvents ? 1000 : 250, { active: () => !!document.querySelector(`.${CLS.statusBox}`) });
  };

  const stopWatching = () => {
    watcher?.disconnect();
    watcher = null;
  };

  const check = () => {
    if (document.querySelector(`.${CLS.statusBox}`)) {
      // Back from a login screen, its mark still on: drawn now, not at the running poll's next pass
      if (poller && docRoot.hasAttribute('data-se-login')) update();
      else startPolling();
    } else if (detectLoginScreen()) update();
    else if (poller || lockup || bgLayer || docRoot.hasAttribute('data-se-startup')) {
      resetStartupState();
    }
  };

  // Kept for the window's life (sign-out or an account switch can show sign-in again later).
  // Sync, so a new screen is tagged before its first paint (throttled, Steam's bare form showed
  // for a few frames); check() is two querySelector calls when nothing startup-related is up.
  watcher = SE.watch(check, { sync: true });
  check();

  window.__seStartup = {
    destroy() {
      stopWatching();
      resetStartupState();
      delete window.__seStartup;
    },
  };
})(window.__se);
