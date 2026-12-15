/*
 * Part of the overlay's cards (overlay-cards.js): the Clock card, in the overlay's own page, with the
 * theme's clock and timer instead of Steam's Clock window; its fields given the keys by a window of
 * our own (overlay-keys.js). Steam's countdown only exists inside its window, so the timer is kept
 * here, its end shown by Steam's own "Timer expired" notification. Kept on screen, it's just the time
 * and the timer, in a window of our own beside the card (overlay-window.js `ownPanel`;
 * overlay-clock.css).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const SHEETS = /^(?:core\/|client\/overlay\/overlay-(?:cards|window|clock)\.css$)/;
  const SEC = 1000;
  const MIN = 60 * SEC;
  const DAY = 1440 * MIN; // the longest timer, as Steam's
  const MORE_MIN = 15;
  const SPANS = [120, 360, 720, 1440]; // what the slider covers, in minutes
  const CLOCK_MS = 250; // the countdown's second changes on time
  const FIELDS = [['Hours', 'hours', 3600, 24], ['Minutes', 'minutes', 60, 59], ['Seconds', 'seconds', 1, 59]];
  const SIZE = 48; // Steam's text size until one is set
  const KEPT_KEY = 'se-ov-clock-kept';
  const PANEL = { width: 240, height: 120, edge: 24 }; // where it starts, before it's fitted

  parts.clock = (ns) => {
    const { overlay, button, icon, slider, setSlider, word, draw } = ns;

    const timer = { length: 30 * MIN, start: 0, paused: 0, repeat: false, timeout: 0, span: SPANS[0] };
    const running = () => !!timer.start && !timer.paused;
    const leftOf = () =>
      timer.start ? Math.min(DAY, Math.max(0, timer.start + timer.length - (timer.paused || Date.now()))) : timer.length;
    const notifier = () => SE.global('NotificationStore', (s) => typeof s.NotifyTimerExpired === 'function');

    const setTimer = (change) => {
      clearTimeout(timer.timeout);
      Object.assign(timer, change);
      if (!timer.length) timer.start = timer.paused = 0;
      timer.timeout = running() ? setTimeout(expire, leftOf()) : 0;
      ns.sync();
    };
    function expire() {
      run(() => notifier().NotifyTimerExpired(overlay().appid));
      setTimer({ start: timer.repeat ? Date.now() : 0, paused: 0 });
    }
    // A new length starts over from now; one not running waits for Start
    const setLength = (ms) => setTimer({ length: Math.min(DAY, ms), start: running() ? Date.now() : 0, paused: 0 });
    const startPause = () => {
      const now = Date.now();
      if (running()) setTimer({ paused: now });
      else setTimer({ start: timer.paused ? timer.start + now - timer.paused : now, paused: 0 });
    };
    const fitSpan = () => {
      timer.span = SPANS.find((span) => span * MIN >= leftOf()) || SPANS.at(-1);
    };

    // As Steam writes it: the friends settings' 24-hour clock, Steam's time zone
    const clockAt = (at) => {
      const steam = SE.global('settingsStore', (s) => s.friendSettings);
      const zone = { timeZone: run(() => steam.CurrentTimeZoneID.Value) || undefined };
      return new Date(at).toLocaleTimeString([], run(() => steam.friendSettings.b24HourClock)
        ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...zone }
        : { hour: 'numeric', minute: '2-digit', ...zone });
    };
    // The time now, its AM or PM smaller where that comes last
    const showTime = (node, at) => {
      const text = clockAt(at);
      if (node.dataset.at === text) return;
      node.dataset.at = text;
      const [, digits, period] = /^(.*\d)(\D+)$/.exec(text) || [null, text, ''];
      node.replaceChildren(digits, ...(period ? [el('small', null, period)] : []));
    };
    const split = (ms) => {
      const s = Math.ceil(ms / SEC);
      return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0'));
    };
    const countdown = (ms) => split(ms).slice(ms > 3600 * SEC - SEC ? 0 : 1).join(':');
    const textSize = () => run(() => overlay().clock_settings.nClockFontSize) || SIZE;

    /* ---------- The card ---------- */

    const view = { keys: [] }; // the card's parts; keys: each field's let-go of its key window
    const letGo = () => {
      for (const drop of view.keys) run(drop);
      view.keys = [];
    };
    const drawCard = () => {
      const now = Date.now();
      setSlider(view.size, textSize());
      const live = running();
      const timed = !!notifier();
      draw(view.body, [live, timed], () => {
        letGo();
        const top = el('div', 'se-ov-clock-top');
        view.time = el('b', 'se-ov-clock-time');
        top.append(view.time);
        if (!timed) return [top];
        const press = (name, label, onPress) => {
          const node = button('se-ov-square', label, onPress);
          node.append(icon(name), el('span', null, label)); // its word shown in a tall card (overlay-clock.css)
          return node;
        };
        view.fields = [];
        if (live) {
          view.left = el('b', 'se-ov-clock-left');
          top.append(view.left);
        } else {
          const fields = el('div', 'se-ov-clock-fields');
          for (const [name, plain, , max] of FIELDS) {
            const field = el('label');
            const input = el('input');
            input.inputMode = 'numeric';
            input.maxLength = 2;
            const typed = () => {
              // The key window's box has no length cap: a third digit rolls the first out
              input.value = input.value.replace(/\D/g, '').slice(-2);
              if (input.value > max) input.value = max;
              setLength(view.fields.reduce((sum, one, i) => sum + Number(one.value) * FIELDS[i][2] * SEC, 0));
              fitSpan();
              ns.sync();
            };
            input.addEventListener('input', typed);
            input.addEventListener('focus', () => input.select());
            input.addEventListener('blur', ns.sync);
            input.addEventListener('wheel', (event) => {
              event.preventDefault();
              input.value = Math.min(max, Math.max(0, Number(input.value) - Math.sign(event.deltaY)));
              typed();
            }, { passive: false });
            field.append(input, el('span', null, word(`#AppOverlay_Timer_Label_${name}`, plain)));
            fields.append(field);
            view.fields.push(input);
            view.keys.push(parts.catchKeys(input));
          }
          top.append(fields);
        }
        view.slide = slider('se-ov-clock-slide', word('#AppOverlay_Clock_TimerTab', 'Timer'), 1, timer.span, (value) => setLength(value * MIN));
        view.marks = el('div', 'se-ov-clock-marks');
        const track = el('div');
        track.append(view.slide, view.marks);
        const foot = el('div', 'se-ov-clock-foot');
        view.go = live
          ? press('pause', word('#AppOverlay_Timer_Pause', 'Pause'), startPause)
          : press('play', word('#AppOverlay_Timer_Start', 'Start'), startPause);
        view.go.dataset.main = '';
        view.repeat = press('repeat', word('#AppOverlay_Timer_Repeat', 'Repeat'), () => setTimer({ repeat: !timer.repeat }));
        foot.append(view.go, view.repeat);
        // Back to the whole length: from now while it runs, waiting for Start when it doesn't
        view.reset = press('refresh', word('#AppOverlay_Timer_Reset', 'Reset'), () => {
          setTimer({ start: running() ? Date.now() : 0, paused: 0 });
          fitSpan();
          ns.sync();
        });
        const more = button('se-ov-square', '', () => {
          setTimer(timer.start ? { start: Math.min(timer.start + MORE_MIN * MIN, Date.now() + DAY - timer.length) } : { length: Math.min(DAY, timer.length + MORE_MIN * MIN) });
          fitSpan();
          ns.sync();
        });
        more.textContent = t('{n} min', { n: `+${MORE_MIN}` });
        view.ends = el('span', 'se-ov-clock-ends');
        foot.append(view.reset, more, view.ends);
        return [top, track, foot];
      });

      showTime(view.time, now);
      if (!timed) return;
      const left = leftOf();
      if (live) SE.setText(view.left, countdown(left));
      else if (!view.fields.includes(document.activeElement)) split(left).forEach((n, i) => {
        if (view.fields[i].value !== n) view.fields[i].value = n;
      });
      view.go.disabled = !left;
      view.repeat.setAttribute('aria-pressed', String(timer.repeat));
      const ends = t('Ends at {time}', { time: clockAt(now + left) });
      SE.setText(view.ends, ends);
      view.slide.max = timer.span;
      setSlider(view.slide, Math.max(1, Math.round(left / MIN)));
      view.slide.setAttribute('aria-valuetext', ends);

      // Clock times along the slider: every quarter of what it covers
      const step = (timer.span / 4) * MIN;
      const midnight = new Date(now).setHours(0, 0, 0, 0);
      const minute = Math.floor(now / MIN) * MIN;
      const sig = `${minute} ${timer.span}`;
      if (view.marks.dataset.at === sig) return;
      view.marks.dataset.at = sig;
      const start = el('span', null, t('Now'));
      start.style.setProperty('--se-ov-at', 0);
      view.marks.replaceChildren(start);
      for (let at = midnight + Math.ceil((minute - midnight) / step) * step; at < minute + timer.span * MIN; at += step) {
        const place = (at - minute) / (timer.span * MIN);
        if (place < 0.1 || place > 0.96) continue; // its time would meet Now's, or run past the end
        const mark = el('span', null, clockAt(at));
        mark.style.setProperty('--se-ov-at', place);
        view.marks.append(mark);
      }
    };

    /* ---------- Kept on screen ---------- */

    let kept = run(() => localStorage.getItem(KEPT_KEY)) === '1';
    let readout = null; // what the panel shows: { node, now, line, left, ends }
    const drawReadout = () => {
      if (!readout?.node.isConnected) return;
      showTime(readout.now, Date.now());
      readout.line.hidden = !timer.start;
      SE.setText(readout.left, countdown(leftOf()));
      SE.setText(readout.ends, t('Ends at {time}', { time: clockAt(Date.now() + leftOf()) }));
      readout.node.style.setProperty('--se-ov-size', `${textSize()}px`);
    };
    const panel = parts.ownPanel(ns, {
      name: 'SteamEnhancedClock',
      window: 'Timer',
      own: 'se-ov-clock-own',
      box: 'se-ov-readout',
      sheets: SHEETS,
      placeKey: 'se-ov-clock-place', // where you left the panel, in the screen's pixels
      width: PANEL.width,
      height: PANEL.height,
      start: (scale) => [(screenX + innerWidth - PANEL.width - PANEL.edge) * scale, (screenY + PANEL.edge) * scale],
      fit: 'both', // as big as the text size you pick
      // Its own window's timer: the overlay's page, hidden while you play, has its timers slowed
      made: (win) => {
        const loop = win.setInterval(() => run(drawReadout), CLOCK_MS);
        return () => win.clearInterval(loop);
      },
    });
    let showing = false;
    const drawPanel = () => {
      const node = panel.follow(showing && kept);
      if (!node) return;
      if (readout?.node !== node) {
        readout = { node, now: el('b'), line: el('div', 'se-ov-readout-timer'), left: el('b'), ends: el('span') };
        readout.line.append(icon('clock'), readout.left, readout.ends);
        node.replaceChildren(readout.now, readout.line);
      }
      drawReadout();
    };

    const keep = (on) => {
      kept = on;
      run(() => (on ? localStorage.setItem(KEPT_KEY, '1') : localStorage.removeItem(KEPT_KEY)));
      ns.sync(); // the panel opens beside the card, which stays open
    };
    const controls = parts.keepControls(ns, 'Timer', keep, () => kept);
    let tick = 0;

    const clock = {
      window: 'Timer',
      title: t('Clock'),
      whole: true, // all of Steam's Clock is here: no corner button for its window
      tools() {
        view.size = slider('', word('#AppOverlay_Clock_ResizeLabel', 'Text size'), 12, 60, (value) => {
          run(() => overlay().SetClockSettings({ ...overlay().clock_settings, nClockFontSize: value }));
          ns.sync();
        });
        const sizeLook = el('div', 'se-ov-look');
        sizeLook.append(el('span', 'se-ov-look-name', view.size.title), view.size);
        return [sizeLook, ...controls.nodes];
      },
      draw(card) {
        clearTimeout(tick);
        if (!card.node.isConnected) return;
        view.body = card.body; // not there yet when tools() is asked
        controls.update();
        drawCard();
        // Drawn again as the second changes, while the card's up: the cards' own pass runs once a second, off time
        tick = setTimeout(() => run(() => clock.draw(card)), SEC - (Date.now() % SEC));
      },
      closed() {
        clearTimeout(tick);
        letGo();
      },
      keep(on) {
        showing = on;
        drawPanel();
      },
      destroy() {
        clearTimeout(timer.timeout);
        clock.closed();
        panel.close();
      },
    };
    return clock;
  };
})(window.__se);
