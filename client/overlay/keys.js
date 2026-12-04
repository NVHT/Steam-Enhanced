/*
 * Overlay: typing in the column while a widget window is open.
 *
 * An open widget window, or the browser's page, keeps the keys after a click in the overlay's main
 * window, where the column is; only another window can take them (STEAM-NOTES.md). So a press on a
 * text field here opens a window of one pixel that does, and what's typed in it goes to the field,
 * until a widget window or a page is pressed.
 *
 * Part of client/overlay/ (see context.js).
 */
((SE) => {
  const ns = window.__seOverlayParts;
  if (!ns) return;
  const { live, popupOf, widgetWindows } = ns;

  const FIELD = 'input[type="text"], [data-note-field][contenteditable="true"]';
  // Steam's creation flags (sp.js): NoTaskbarIcon, Composited, NoWindowShadow, IgnoreSavedSize
  const CATCHER_FLAGS = 8 | 256 | 16384 | 131072;
  const CATCHER_READY_MS = 200; // a new window takes the focus once it's up
  let listening = null; // the AbortController of the windows listened to, aborted as the keys go back

  const releaseKeys = () => {
    listening?.abort();
    listening = null;
  };

  // The column's field being typed in; its own page keeps it focused while another window has the keys
  const field = () => {
    const active = document.activeElement;
    return active?.matches(FIELD) && live.ui?.body.contains(active) ? active : null;
  };

  const MOVES = Object.freeze({
    ArrowLeft: ['left', 'character', 'word'],
    ArrowRight: ['right', 'character', 'word'],
    ArrowUp: ['backward', 'line', 'paragraph'],
    ArrowDown: ['forward', 'line', 'paragraph'],
    Home: ['backward', 'lineboundary', 'documentboundary'],
    End: ['forward', 'lineboundary', 'documentboundary'],
  });
  const COMMANDS = Object.freeze({ KeyA: 'selectAll', KeyZ: 'undo', KeyY: 'redo' });
  const NOTE_COMMANDS = Object.freeze({ KeyB: 'bold', KeyI: 'italic', KeyU: 'underline' });

  const erase = (direction, command, word) => {
    const selection = getSelection();
    if (word && selection.isCollapsed) selection.modify('extend', direction, 'word');
    document.execCommand(command);
  };

  // An editing key on the field; false for the rest (Esc, Tab, the overlay's and dev shortcuts)
  const edit = (target, { key, code, ctrlKey, shiftKey, altKey }) => {
    if (altKey) return false;
    const note = target.isContentEditable;
    if (MOVES[key]) {
      const [direction, step, wide] = MOVES[key];
      getSelection().modify(shiftKey ? 'extend' : 'move', direction, ctrlKey ? wide : step);
    } else if (key === 'Backspace') erase('backward', 'delete', ctrlKey);
    else if (key === 'Delete' && !shiftKey) erase('forward', 'forwardDelete', ctrlKey);
    else if (key === 'Enter' && !ctrlKey) {
      if (note) document.execCommand(shiftKey ? 'insertLineBreak' : 'insertParagraph');
      else target.form?.requestSubmit();
    } else if (ctrlKey && !shiftKey && COMMANDS[code]) document.execCommand(COMMANDS[code]);
    else if (ctrlKey && !shiftKey && note && NOTE_COMMANDS[code]) ns.formatNote(NOTE_COMMANDS[code]);
    else return false;
    return true;
  };

  const take = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const listen = (win, signal) => {
    const on = (type, fn) =>
      win.addEventListener(type, (event) => {
        const target = field();
        if (target) fn(event, target);
      }, { capture: true, signal });
    on('keydown', (event, target) => {
      if (edit(target, event)) take(event);
      // A character: kept from the window's own shortcuts, typed by its keypress (the one that has
      // the keyboard layout's and dead keys' result)
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) event.stopImmediatePropagation();
    });
    on('keypress', (event) => {
      const typed = event.charCode >= 32 && (!event.ctrlKey || event.altKey);
      if (!typed) return;
      take(event);
      document.execCommand('insertText', false, String.fromCodePoint(event.charCode));
    });
    // Space presses a focused button as it comes up
    on('keyup', (event) => event.key === ' ' && take(event));
    on('paste', (event) => {
      take(event);
      document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    });
    for (const type of ['copy', 'cut']) {
      on(type, (event) => {
        const text = getSelection().toString();
        take(event);
        if (!text) return;
        event.clipboardData.setData('text/plain', text);
        if (type === 'cut') document.execCommand('delete');
      });
    }
    win.addEventListener('pointerdown', releaseKeys, { capture: true, signal });
  };

  // The window that takes the keys, in this game's overlay as Steam's CreatePopup opens one (sp.js),
  // from the window that has its popup manager: opened from this one it's blocked
  const openCatcher = (signal) => {
    const { m_unPID: pid, m_nBrowserID: browser, m_eBrowserType: type } = popupOf(window).browser_info;
    const owner = [...SE.owners()].find((candidate) => SE.run(() => candidate.g_PopupManager));
    const url = `about:blank?createflags=${CATCHER_FLAGS}&minwidth=1&minheight=1&pid=${pid}&browser=${browser}&browserType=${type}`;
    const win = owner.open(url, `seOverlayKeys${Date.now()}`, 'width=1,height=1,left=0,top=0,status=0,toolbar=0,menubar=0,location=0');
    if (!win) return;
    const timer = setTimeout(() => {
      const steam = SE.run(() => win.SteamClient.Window);
      if (!steam) return;
      for (const step of [() => steam.ShowWindow(), () => steam.BringToFront(), () => steam.SetKeyFocus(true)]) SE.run(step);
    }, CATCHER_READY_MS);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      SE.run(() => win.close());
    });
    listen(win, signal);
  };

  // A page that gets the keys back (pressed, or the game came to the front again)
  const watchPages = (win, signal) => {
    const changed = (focused) => focused && releaseKeys();
    for (const view of popupOf(win)?.childBrowserViews ?? []) {
      view.on('focus-changed', changed);
      signal.addEventListener('abort', () => SE.run(() => view.off('focus-changed', changed)));
    }
  };

  // A text field of the column was pressed; while the keys are taken already, nothing to do
  const takeKeys = () => {
    if (listening) return;
    const windows = widgetWindows().filter((win) => win !== window);
    if (!windows.length) return;
    const { signal } = (listening = new AbortController());
    for (const win of windows) {
      SE.run(() => listen(win, signal));
      SE.run(() => watchPages(win, signal));
    }
    SE.run(() => openCatcher(signal));
  };

  Object.assign(ns, { releaseKeys, takeKeys });
})(window.__se);
