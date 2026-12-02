/*
 * Game page › the main button (Play, Install, Stop…) on a face of its own colour: a duotone icon in its
 * action's colour, Steam's word as a small label over a value, the game's state (play-button.css).
 * Steam's status line moves into the button: its detail becomes the value and its progress a ring
 * round the icon. Steam's button stays the button (its click, focus, words and right-click menu);
 * the theme marks it (data-se-pb-tone, -icon, -still) and adds the icon, label and value.
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { own } = ns;
  const { live } = ns;
  const { C, mark, unmark } = SE;

  const CONTAINER = `.${C.PlayButtonContainer}`;
  const BUTTON = `.${C.ButtonChild_PlayButton}`;
  const THROBBER = `.${C.ThrobberContainer}`;
  const ROW = `.${C.AchievementCountLabel_Row}`;
  const STATUS = `.${C.StatusAndStats} > .${C.DetailsSection}`;
  // Steam's word in the button, and the status line's parts
  const TEXT = `.${C.ButtonText}`;
  const STATUS_WORD = `.${C.DetailsSectionStatus}`;
  const STATUS_EXTRA = `.${C.DetailsSectionExtra}`;
  const PROGRESS_FILL = `.${C.DetailsProgressBar}`;
  const SPACE = `[data-se-stat="space"] .${C.PlayBarDetailLabel}`;
  const LAST = '[data-se-stat="last"]';
  const STAT_ITEM = `.${C.GameStatsSection} > *`;
  const FACE = 'se-pb';
  // A launch Steam has just started (busy, the game's last played time within this): the play colour
  const LAUNCH_MS = 120000;
  // A value longer than this may be cut short in a narrow window: its whole text as a tip
  const LONG = 30;
  const tipped = new Map(); // a button's text → its tip's bucket (the page's button and the compact bar's)
  // Steam's display_status (EDisplayStatus, sp.js) for work that removes rather than adds:
  // Uninstalling (2), Terminating (36). Grey, as nothing comes of it to play.
  const GREY_STATUS = new Set([2, 36]);

  const textOf = (el) => el?.textContent.replace(/\s+/g, ' ').trim() || '';

  // Steam's status line beside the button: its word, its detail and its progress (0 to 1, or null)
  function statusOf(container) {
    const section = container.closest(ROW)?.querySelector(STATUS);
    if (!section) return null;
    const fill = section.querySelector(PROGRESS_FILL);
    const at = parseFloat(fill?.style.width);
    return {
      kind: section.dataset.seStatus || 'info',
      word: textOf(section.querySelector(STATUS_WORD)),
      detail: textOf(section.querySelector(STATUS_EXTRA)),
      at: Number.isFinite(at) ? Math.max(0, Math.min(1, at / 100)) : null,
    };
  }

  // "Last played today", "… yesterday", "… Nov 3"; a game never played says so
  function lastPlayed(overview) {
    const rt = overview?.rt_last_time_played;
    if (!rt) return 'Never played';
    const day = SE.day(rt);
    return `Last played ${/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day}`;
  }

  // The colour (tone) and glyph for the button's state, and whether there is anything to press
  function lookOf(container, button, status, overview) {
    if (container.matches('[data-se-action="stop"]')) return ['stop', 'stop', false];
    if (container.matches(`.${C.Green}`)) return ['play', 'play', false];
    if (button.querySelector(THROBBER)) {
      const launching = Date.now() - (overview?.rt_last_time_played || 0) * 1000 < LAUNCH_MS;
      const grey = status?.kind === 'blocked' || GREY_STATUS.has(overview?.selected_per_client_data?.display_status);
      return [launching ? 'play' : grey ? 'neutral' : 'install', 'spin', true];
    }
    if (container.matches(`.${C.Disabled}`)) return ['neutral', 'block', true];
    // A failed update or download (DownloadFailed, UpdateFailed): red, pressing retries
    if (status?.kind === 'error') return ['error', 'refresh', false];
    // Cloud error or out of date (CloudError, CloudOutOfDate): amber, a problem to look at
    if (status?.kind === 'cloud') return ['warn', 'warning', false];
    if (status?.kind === 'paused') return ['install', 'play', false];
    if (status?.kind === 'queued') return ['install', 'clock', false];
    if (status?.kind === 'busy') return ['install', 'pause', false];
    // Not installed: Steam draws Space Required in the stats (play-bar.js marks it); else Update
    const missing = status?.kind === 'required' || Boolean(container.closest(ROW)?.querySelector(SPACE));
    return ['install', missing ? 'install' : 'refresh', false];
  }

  /*
   * A download's place in the value, from Steam's download feed (SE.downloadFeed). Paused: "Paused
   * at 46% · 63.5 GB left" (the percentage Steam's, as the ring shows it; the bytes the feed's).
   * Downloading (this game the active one): "12.4 MB/s · 1 min left". '' leaves Steam's detail.
   */
  function pausedValue(status, overview) {
    const feed = SE.downloadFeed;
    const appid = Number(overview?.appid);
    const item = feed?.queue().find((it) => Number(it.appid) === appid);
    const { done = 0, total = 0 } = feed?.bytesOf(item) || {};
    const at = status.at ?? (total ? done / total : null);
    if (at == null) return '';
    const left = total > done ? ` · ${SE.bytes(total - done, { short: true })} left` : '';
    return `Paused at ${Math.floor(at * 100)}%${left}`;
  }

  function downloadValue(overview) {
    const feed = SE.downloadFeed;
    const now = feed?.overview;
    if (!now || now.paused || Number(now.update_appid) !== Number(overview?.appid)) return '';
    const rate = Number(now.update_network_bytes_per_second) || 0;
    const left = feed.timeLeft(Number(now.overall_estimated_time_remaining_sec ?? now.update_seconds_remaining) || 0);
    return [rate ? feed.speed(rate) : '', left].filter(Boolean).join(' · ');
  }

  function valueOf(container, label, status, overview, tone) {
    if (status?.kind === 'paused') {
      const paused = pausedValue(status, overview);
      if (paused) return paused;
    }
    if (status?.kind === 'busy') {
      const downloading = downloadValue(overview);
      if (downloading) return downloading;
    }
    if (status) {
      if (status.detail) return status.detail;
      return status.word && status.word !== label ? status.word : '';
    }
    if (tone === 'stop') {
      const rt = overview?.rt_last_time_played;
      return rt ? `Playing since ${new Date(rt * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '';
    }
    if (tone === 'play') return lastPlayed(overview);
    return textOf(container.closest(ROW)?.querySelector(SPACE));
  }

  // The icon (a glyph, or the spinner) and, with progress, the ring round it
  function iconOf(button) {
    let icon = button.querySelector(`:scope > .${FACE}-icon`);
    if (!icon) {
      icon = own('span', `${FACE}-icon`);
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML =
        '<svg class="se-pb-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" pathLength="100"/>' +
        '<circle class="se-pb-arc" cx="20" cy="20" r="17" pathLength="100"/></svg>' +
        '<i class="se-pb-glyph"></i><i class="se-pb-spin se-spin-arc"></i>';
    }
    return icon;
  }

  function textBox(button) {
    let box = button.querySelector(`:scope > .${FACE}-text`);
    if (!box) {
      box = own('span', `${FACE}-text`);
      box.append(own('span', `${FACE}-label`), own('span', `${FACE}-value`));
    }
    return box;
  }

  function placeFace(container) {
    const button = container.querySelector(`:scope > ${BUTTON}`);
    if (!button) return;
    const overview = SE.appOf(container);
    const status = statusOf(container);
    const [tone, glyph, still] = lookOf(container, button, status, overview);
    const label = textOf(button.querySelector(TEXT)) || status?.word || '';
    const value = valueOf(container, label, status, overview, tone);

    // A stat the button already says leaves the row: Last Played when ready to play, Space Required
    // when the value is its size (Install)
    const row = container.closest(ROW);
    const last = row?.querySelector(LAST)?.closest(STAT_ITEM);
    if (last) {
      if (tone === 'play' && !status) mark(last, 'data-se-pb-moved');
      else unmark(last, 'data-se-pb-moved');
    }
    const space = row?.querySelector(SPACE);
    const spaceItem = space?.closest(STAT_ITEM);
    if (spaceItem) {
      if (value && value === textOf(space)) mark(spaceItem, 'data-se-pb-moved');
      else unmark(spaceItem, 'data-se-pb-moved');
    }

    mark(container, 'data-se-pb-tone', tone);
    mark(container, 'data-se-pb-icon', glyph);
    if (still) mark(container, 'data-se-pb-still');
    else unmark(container, 'data-se-pb-still');

    const icon = iconOf(button);
    if (status?.at != null && glyph !== 'spin') {
      mark(container, 'data-se-pb-ring');
      icon.style.setProperty('--se-pb-at', String(status.at));
    } else {
      unmark(container, 'data-se-pb-ring');
      icon.style.removeProperty('--se-pb-at');
    }
    const box = textBox(button);
    SE.setText(box.firstChild, label);
    if (box.lastChild.textContent !== value) {
      box.lastChild.textContent = value;
      tipLong(box, value);
    }
    // Appended last: React inserts its own children before ours
    if (button.lastElementChild !== box || box.previousElementSibling !== icon) button.append(icon, box);
  }

  // Steam's own tip with the whole value, on the text (not the button: the tip's host would
  // follow ours there and the order check above would move them every pass)
  function tipLong(box, value) {
    for (const [el, bucket] of tipped) {
      if (el !== box && el.isConnected) continue;
      live.pbTips?.drop(bucket);
      tipped.delete(el);
    }
    if (value.length <= LONG) return;
    live.pbTips ??= SE.nativeTips({ direction: 'top' });
    const bucket = [];
    tipped.set(box, bucket);
    live.pbTips.tip(box, value, { bucket });
  }

  function placePlayButton() {
    for (const container of document.querySelectorAll(CONTAINER)) placeFace(container);
  }

  Object.assign(ns, { placePlayButton });
})(window.__se);
