/*
 * A game's hover card beside a capsule of Home's board (Favorites, panels-favorites.js), a picture
 * in Friend activity (panels-friends.js) or a Library cover (client/home/shelf-hover.js, in place of
 * Steam's): one card for every game everywhere. Its screenshots one after another (the game's art
 * until the first is in, or without any), the name, the play time, a download under way, friends in
 * the game. It takes no pointer; its look: game-card.css (.se-game-card).
 *   SE.gameCard.enter(el, app)  the pointer or the focus is on el, the game's capsule; a game with
 *                               no library entry (Friend activity's, a DLC) as { appid, display_name,
 *                               art: its addresses, note: its line in place of the play time, "Not
 *                               in your library" by default }
 *   SE.gameCard.leave()         off it, or it moved, was pressed or is gone: closed at once. The
 *                               card also closes itself once the pointer is anywhere else in the
 *                               window, or the window loses focus: a capsule replaced under it tells
 *                               no one
 *   SE.gameCard.use(reads)      Home's stage hands over what it reads a game's with
 *                               ({ playtimeOf, hours, mediaOf, wideURLs }; client/home/stage/main.js),
 *                               null when it goes; no card opens without them
 */
((SE) => {
  // Run again (a dev reload of this file alone): the stage's reads carry over, it hands them once
  const kept = SE.gameCard?.kept?.() || null;
  window.__seGameCard?.destroy();
  const { run } = SE;

  const DELAY_MS = 300; // a cover's (Steam's hoverDelay)
  const GAP = 8; // off the capsule, as Steam's
  const EDGE = 12; // and off the window's edge
  const FACES = 4;
  const SHOT_MS = 2000; // each screenshot's turn

  let reads = kept;
  let on = null; // the capsule entered
  let card = null;
  let timer = 0;
  let turns = 0; // the timer of the next screenshot

  const friendsIn = (appid) =>
    (run(() => SE.global('friendStore', (f) => typeof f.GetFriendsInGame === 'function').GetFriendsInGame(appid)) || [])
      .filter((friend) => friend && !friend.is_blocked);

  function tiles(app) {
    if (app.art) return `<span class="se-game-card-none">${SE.esc(app.note || 'Not in your library')}</span>`;
    const { forever, recent } = reads.playtimeOf(app);
    const lines = [['Last two weeks', recent], ['Total', forever]].filter(([, minutes]) => minutes > 0);
    if (!lines.length) return '<span class="se-game-card-none">Not played yet</span>';
    return lines.map(([label, minutes]) => `<span class="se-game-card-tile"><b>${SE.esc(reads.hours(minutes))}</b>${label}</span>`).join('');
  }

  function downloading(app) {
    const now = SE.downloadFeed?.overview;
    if (Number(now?.update_appid) !== app.appid) return '';
    const percent = Number(now.overall_percent_complete);
    return `<span class="se-game-card-line">Downloading${Number.isFinite(percent) ? ` · ${Math.floor(percent)}%` : ''}</span>`;
  }

  function friends(app) {
    const list = friendsIn(app.appid);
    if (!list.length) return '';
    const faces = list
      .map((friend) => run(() => friend.persona.avatar_url_medium))
      .filter(Boolean)
      .slice(0, FACES)
      .map((url) => SE.art.tag([url], ''))
      .join('');
    return (
      '<span class="se-game-card-friends"><i></i>' +
      `<span>${list.length} ${list.length === 1 ? 'friend' : 'friends'} playing</span>${faces}</span>`
    );
  }

  function open(el, app) {
    card = document.createElement('div');
    card.className = 'se-game-card';
    card.setAttribute('aria-hidden', 'true');
    card.addEventListener('error', SE.art.onError, true);
    card.addEventListener('load', SE.art.onLoad, true);
    const art = app.art || reads.wideURLs(app);
    card.innerHTML =
      `<span class="se-game-card-art">${art.length ? SE.art.tag(art, '') : ''}</span>` +
      `<b class="se-game-card-name">${SE.esc(app.display_name || '')}</b>` +
      `<span class="se-game-card-tiles">${tiles(app)}</span>${downloading(app)}${friends(app)}`;
    document.body.append(card);

    // Beside the capsule, on the side with room, level with its middle
    const at = el.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card;
    const right = at.right + GAP + w + EDGE <= innerWidth;
    const left = right ? at.right + GAP : Math.max(EDGE, at.left - GAP - w);
    const top = Math.max(EDGE, Math.min(at.top + at.height / 2 - h / 2, innerHeight - h - EDGE));
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;

    const shown = card;
    Promise.resolve(run(() => reads.mediaOf(app.appid)))
      .then((media) => {
        if (card === shown && media?.shots?.length) playShots(shown, media.shots);
      })
      .catch(() => { /* no store item: the art stays */ });
  }

  /*
   * The screenshots over the art, each fading in once it has loaded, so a slow one only holds the one
   * before it a little longer; one that fails is passed over. Reduced motion: the first stays.
   */
  function playShots(shown, shots) {
    const art = shown.querySelector('.se-game-card-art');
    let failed = 0;
    const show = (i) => {
      const { scaled, url } = shots[i];
      const next = () => show((i + 1) % shots.length);
      // Not SE.art's: the card hears its images' errors already (open), and would take each twice
      const img = document.createElement('img');
      img.className = 'se-game-card-shot';
      img.alt = '';
      img.addEventListener('error', () => {
        if (img.src !== url) {
          img.src = url;
          return;
        }
        img.remove();
        failed++;
        if (card === shown && failed < shots.length) next();
      });
      img.addEventListener('load', () => {
        if (card !== shown) return;
        failed = 0;
        const under = [...art.querySelectorAll('.se-game-card-shot')].filter((other) => other !== img);
        img.setAttribute('data-on', '');
        if (shots.length < 2 || SE.still()) return;
        turns = setTimeout(() => {
          under.forEach((other) => other.remove());
          next();
        }, SHOT_MS);
      });
      img.src = scaled;
      art.append(img);
    };
    show(0);
  }

  const onElsewhere = (e) => {
    if (!on?.isConnected || !on.contains(e.target)) leave();
  };

  function leave() {
    clearTimeout(timer);
    clearTimeout(turns);
    document.removeEventListener('pointerover', onElsewhere, true);
    document.removeEventListener('pointermove', onElsewhere, true);
    removeEventListener('blur', leave);
    on = null;
    card?.remove();
    card = null;
  }

  function enter(el, app) {
    if (el === on || !reads) return;
    leave();
    on = el;
    document.addEventListener('pointerover', onElsewhere, true);
    document.addEventListener('pointermove', onElsewhere, true);
    addEventListener('blur', leave);
    timer = setTimeout(() => {
      if (on === el && el.isConnected && reads) open(el, app);
    }, DELAY_MS);
  }

  function use(next) {
    reads = next;
    if (!next) leave();
  }

  const gameCard = { enter, leave, use, kept: () => reads };
  SE.gameCard = gameCard;
  window.__seGameCard = {
    destroy() {
      leave();
      if (SE.gameCard === gameCard) delete SE.gameCard;
      delete window.__seGameCard;
    },
  };
})(window.__se);
