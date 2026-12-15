/*
 * Part of the overlay's cards (overlay-cards.js): typing into a field in the overlay's own page, which
 * never gets the keys (STEAM-NOTES.md, key focus in the overlay). A press in the field opens a window
 * of our own in the game's overlay, one pixel and see-through over the field, given the keys as Steam
 * lets a new overlay window have them; what's typed there is copied into the field as you type, and
 * Enter and Escape are passed on. A press anywhere else, or the field leaving, closes it. While it has
 * the keys the field is marked `data-se-typing`: its page's window has no focus, so `:focus` never
 * matches there, and the field's ring keys on the mark too.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run } = SE;

  const NAME = 'SteamEnhancedKeys';
  const PASSED = new Set(['Enter', 'Escape', 'ArrowUp', 'ArrowDown']);
  const TYPING = 'data-se-typing';

  /*
   * Returns the field's let-go. With `all` (a shortcut recorder) nothing is typed: every key pressed
   * reaches the field as an `se-keys` event, its detail { key, keyCode, shift, ctrl, alt, meta };
   * a listener that calls preventDefault() has what it waited for, and the key window closes.
   */
  parts.catchKeys = (field, { all = false } = {}) => {
    let popup = null;
    let catcher = null;
    let wait = 0;

    const close = () => {
      clearTimeout(wait);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('selectionchange', picked);
      const win = popup;
      popup = null;
      catcher = null;
      field.removeAttribute(TYPING);
      run(() => win?.close());
    };
    // One box's selection given to the other, only when it differs: each tells of a change it's given
    const follow = (to, from) => {
      if (to.selectionStart === from.selectionStart && to.selectionEnd === from.selectionEnd) return;
      run(() => to.setSelectionRange(from.selectionStart, from.selectionEnd, from.selectionDirection));
    };
    // A caret or selection made in the field itself, by the pointer: the catcher's edits start there
    function picked() {
      if (!catcher || document.activeElement !== field) return;
      if (catcher.value !== field.value) catcher.value = field.value;
      follow(catcher, field);
    }
    function outside(event) {
      if (!field.closest('label')?.contains(event.target) && event.target !== field) close();
    }

    // The field as the catcher changed it, the field's own listeners told
    const copy = (box) => {
      if (field.value === box.value) return;
      field.value = box.value;
      follow(field, box);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };

    const open = () => {
      if (popup && !popup.closed) return;
      if (popup) close(); // Steam closed the catcher: its mark and listeners go with it
      const rect = field.getBoundingClientRect();
      const scale = devicePixelRatio || 1;
      const win = parts.overlayWindow(NAME, { width: 1, height: 1, left: Math.round((screenX + rect.left) * scale), top: Math.round((screenY + rect.bottom) * scale) }, { opacity: '0' });
      if (!win) {
        SE.debug.note('key window not made', 'overlay');
        return;
      }
      popup = win;
      const doc = win.document;
      catcher = el('input');
      catcher.type = 'text';
      catcher.spellcheck = false;
      catcher.value = field.value;
      doc.body.append(catcher);
      const box = catcher;
      box.addEventListener('keydown', (event) => {
        if (all) {
          event.preventDefault();
          const { key, keyCode, shiftKey: shift, ctrlKey: ctrl, altKey: alt, metaKey: meta } = event;
          const told = new CustomEvent('se-keys', { cancelable: true, detail: { key, keyCode, shift, ctrl, alt, meta } });
          field.dispatchEvent(told);
          if (told.defaultPrevented) close();
          return;
        }
        // The field changed from the page (its clear button): the catcher starts from there
        if (box.value !== field.value) {
          box.value = field.value;
          follow(box, field);
        }
        if (!PASSED.has(event.key)) return;
        const passed = new KeyboardEvent('keydown', { key: event.key, bubbles: true, cancelable: true });
        field.dispatchEvent(passed);
        if (passed.defaultPrevented) {
          event.preventDefault();
          box.value = field.value;
        } else if (event.key === 'Escape') close();
      });
      box.addEventListener('input', () => copy(box));
      doc.addEventListener('selectionchange', () => follow(field, box));
      wait = parts.whenUp(() => {
        parts.giveKeys(win);
        box.focus();
        field.setAttribute(TYPING, '');
        box.setSelectionRange(field.selectionStart ?? box.value.length, field.selectionEnd ?? box.value.length);
      });
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('selectionchange', picked);
    };

    field.addEventListener('pointerdown', open);
    field.addEventListener('focus', open);
    return () => {
      field.removeEventListener('pointerdown', open);
      field.removeEventListener('focus', open);
      close();
    };
  };

  /*
   * Text to the clipboard from the overlay's page, a promise of whether it went. The clipboard takes
   * a write only from a focused page, which this one never is: written from a one-pixel window of our
   * own once it has the keys, then closed. The dev tools' Copy (dev/perf-panel.js, dev/inspector.js).
   */
  parts.copyText = (text) => new Promise((done) => {
    const scale = devicePixelRatio || 1;
    const win = parts.overlayWindow(`${NAME}Copy`, { width: 1, height: 1, left: Math.round(screenX * scale), top: Math.round(screenY * scale) }, { opacity: '0' });
    if (!win) {
      done(false);
      return;
    }
    parts.whenUp(() => {
      run(() => parts.giveKeys(win));
      SE.copy(text, win).catch(() => false).then((copied) => {
        run(() => win.close());
        done(copied);
      });
    });
  });
})(window.__se);
