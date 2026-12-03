/*
 * The stage's main button in the game page's states (client/game-page/play-button.js, whose tones,
 * glyphs, ring and spinner it wears): Play, Stop, Install, Update, a launch or a download under way.
 * Read from the game's overview (its kind as the play bar tells it: statusKindOf, play-bar.js) and
 * Steam's download feed; painted again as Steam says a game starts, stops or is launching.
 *   playState(app)  { label, value, tone, icon, at (0 to 1, or null), still, act }
 *   playAct(app)    what a press does in that state
 */
((SE) => {
  const ns = window.__seHomeStageParts;
  if (!ns) return;
  const { live } = ns;
  const { isInstalled, navigate, run } = SE;

  const SHORTCUT = 1073741824; // k_EAppType_Shortcut
  // Steam's display_status (EDisplayStatus, sp.js)
  const LAUNCHING = 1;
  const UNINSTALLING = 2;
  const RUNNING = 4;
  const VALIDATING = 5;
  const UPDATING = 6;
  const DOWNLOADING = 7;
  const SYNCING = 8; // Steam's own button plays through it
  const TERMINATING = 36;
  const PRELOAD = 10;
  // Update paused, queued, required, failed; the rest of those kinds are a download's
  const UPDATES = new Set([18, 19, 20, 38]);
  const BUSY = { [LAUNCHING]: 'Launching', [UNINSTALLING]: 'Uninstalling', [VALIDATING]: 'Validating', [TERMINATING]: 'Closing' };

  const clientData = (app) => run(() => app.selected_per_client_data) || app;

  function progressOf(app) {
    const now = SE.downloadFeed?.overview;
    const active = now && Number(now.update_appid) === Number(app.appid) ? now : null;
    const percent = Number(active?.overall_percent_complete ?? clientData(app).status_percentage);
    return { active, at: Number.isFinite(percent) ? Math.max(0, Math.min(1, percent / 100)) : null };
  }

  const percentText = (at) => `${Math.floor(at * 100)}%`;

  function playState(app) {
    const state = { label: 'Play', value: '', tone: 'play', icon: 'play', at: null, still: false, act: 'run' };
    const status = Number(clientData(app).display_status) || 0;
    if (status !== TERMINATING && (status === RUNNING || SE.isRunning(app.appid))) {
      return { ...state, label: 'Stop', value: 'Playing now', tone: 'stop', icon: 'stop', act: 'stop' };
    }
    if (BUSY[status]) {
      const tone = status === LAUNCHING ? 'play' : status === VALIDATING ? 'install' : 'neutral';
      return { ...state, label: BUSY[status], value: 'One moment', tone, icon: 'spin', still: true, act: '' };
    }
    // A non-Steam game has nothing to install: always Play
    const ready = isInstalled(app) || app.app_type === SHORTCUT;
    if (status === SYNCING) return state;

    const kind = window.__seGamePageParts?.statusKindOf?.(app) ?? 'info';
    const install = { ...state, tone: 'install' };
    const word = UPDATES.has(status) ? 'Update' : 'Install';
    const { active, at } = progressOf(app);
    if (status === UPDATING || status === DOWNLOADING) {
      const rate = Number(active?.update_network_bytes_per_second) || 0;
      const value = [at == null ? '' : percentText(at), rate ? SE.downloadFeed.speed(rate) : ''].filter(Boolean).join(' · ');
      return { ...install, label: 'Pause', value: value || 'Downloading', icon: 'pause', at, act: 'pause' };
    }
    if (kind === 'busy') return { ...install, label: 'Installing', value: 'One moment', icon: 'spin', still: true, act: '' };
    if (kind === 'paused') return { ...install, label: 'Resume', value: at ? `Paused at ${percentText(at)}` : 'Paused', at, act: 'resume' };
    if (kind === 'queued') return { ...install, label: word, value: 'In the queue', icon: 'clock', act: 'queue' };
    if (kind === 'required') {
      const update = word === 'Update';
      return { ...install, label: word, value: update ? 'Update needed' : 'Not installed', icon: update ? 'refresh' : 'install', act: 'queue' };
    }
    if (kind === 'error') return { ...install, label: 'Retry', value: `${word} failed`, tone: 'error', icon: 'refresh', act: 'resume' };
    if (kind === 'cloud') return { ...state, value: 'Cloud not in sync', tone: 'warn', icon: 'warning' };
    if (kind === 'blocked') return { ...state, label: 'Unavailable', value: 'See its page', tone: 'neutral', icon: 'block', act: 'page' };
    if (ready) return state; // the word alone, as on the game page: Last played is a stat (stage.js)
    return { ...install, label: status === PRELOAD ? 'Pre-load' : 'Install', value: 'Not installed', icon: 'install', act: 'install' };
  }

  /* ---------- A press ---------- */

  // Steam's own "Exit game?" (its Stop button's), else a confirm with the same warning: a game is
  // never closed without asking
  const exitDialog = () =>
    SE.findModule('home-stage:exit-game', (src, id, req) => {
      if (!src.includes('#GameAction_ConfirmExitGameTitle')) return null;
      return Object.values(run(() => req(id)) || {}).find((value) => {
        const text = typeof value === 'function' ? run(() => Function.prototype.toString.call(value)) || '' : '';
        return text.includes('#GameAction_ConfirmExitGameTitle') && text.includes('fnAccepted') && !text.includes('strDescription');
      }) || null;
    });

  function stop(app) {
    const gameid = String(app.gameid || run(() => app.GetGameID()) || app.appid);
    const ask = run(exitDialog);
    if (ask && run(() => {
      ask(gameid, app.appid);
      return true;
    })) return;
    const asked = SE.steamConfirm?.({
      title: 'Exit game?',
      description: `Unsaved progress in ${app.display_name} will be lost.`,
      ok: 'Exit game',
      cancel: 'Cancel',
      onOK: () => SE.steamCall('Apps', 'TerminateApp', gameid, false),
    });
    if (!asked) navigate(`/library/app/${app.appid}`);
  }

  function playAct(app) {
    const { act } = playState(app);
    if (!act) return;
    if (act === 'run') SE.runGame(app);
    else if (act === 'stop') stop(app);
    else if (act === 'pause') SE.steamCall('Downloads', 'EnableAllDownloads', false);
    else if (act === 'resume') SE.steamCall('Downloads', 'ResumeAppUpdate', app.appid);
    else if (act === 'queue') SE.steamCall('Downloads', 'QueueAppUpdate', app.appid);
    else if (act === 'install') run(() => ns.client().URL.ExecuteSteamURL(`steam://install/${app.appid}`));
    else navigate(`/library/app/${app.appid}`);
    follow();
  }

  /* ---------- Painted again as the state changes ---------- */

  const FACE =
    `<span class="se-pb-icon" aria-hidden="true">` +
    '<svg class="se-pb-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" pathLength="100"/>' +
    '<circle class="se-pb-arc" cx="20" cy="20" r="17" pathLength="100"/></svg>' +
    '<i class="se-pb-glyph"></i><i class="se-pb-spin se-spin-arc"></i></span>' +
    `<span class="se-pb-text"><span class="se-pb-label"></span><span class="se-pb-value"></span></span>`;

  function paintPlay() {
    const button = live.stage?.querySelector('.se-hs-play');
    const app = live.apps[live.selected];
    if (!button || !app) return;
    if (!button.firstChild) button.innerHTML = FACE;
    const state = playState(app);
    SE.setText(button.querySelector('.se-pb-label'), state.label);
    SE.setText(button.querySelector('.se-pb-value'), state.value);
    SE.attr(button, 'data-se-pb-tone', state.tone);
    SE.attr(button, 'data-se-pb-icon', state.icon);
    SE.attr(button, 'data-se-pb-still', state.still ? '' : null);
    SE.attr(button, 'aria-disabled', state.still ? 'true' : null);
    const ring = state.at != null && state.icon !== 'spin';
    SE.attr(button, 'data-se-pb-ring', ring ? '' : null);
    SE.cssVar(button.querySelector('.se-pb-icon'), '--se-pb-at', ring ? String(state.at) : null);
  }

  // Steam's events can come before the game's overview has the new state: painted again after each
  const AFTER = [0, 300, 1500, 4000];
  let timers = [];
  function follow() {
    timers.forEach(clearTimeout);
    timers = AFTER.map((ms) => setTimeout(paintPlay, ms));
  }

  let registrations = [];
  let offFeed = null;

  function startPlay() {
    if (registrations.length) return;
    const sc = ns.client();
    registrations = [
      run(() => sc.GameSessions.RegisterForAppLifetimeNotifications(follow)), // a game started or ended
      run(() => sc.Apps.RegisterForGameActionStart(follow)), // a launch, an install
      run(() => sc.Apps.RegisterForGameActionEnd(follow)),
    ].filter(Boolean);
    offFeed = SE.downloadFeed?.subscribe(paintPlay) || null;
  }

  /** teardown(): Home gone, nothing to paint. */
  function stopPlay() {
    timers.forEach(clearTimeout);
    timers = [];
    for (const registration of registrations) run(() => registration.unregister());
    registrations = [];
    offFeed?.();
    offFeed = null;
  }

  Object.assign(ns, { paintPlay, playAct, startPlay, stopPlay });
})(window.__se);
