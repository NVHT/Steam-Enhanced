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
  // Steam's EPopupCreationFlags: see-through, no taskbar button, no shadow
  const FLAGS = 256 | 8 | 16384;
  const FOCUS_MS = 200; // a new window takes the keys only once it's up
  const PASSED = new Set(['Enter', 'Escape', 'ArrowUp', 'ArrowDown']);
  const TYPING = 'data-se-typing';

  const ownerOf = () => [...SE.owners()].find((owner) => run(() => owner.g_PopupManager)) || null;

  /*
   * A window of our own in the game's overlay, as Steam's popup manager makes its own there: `box` its
   * { width, height, left, top } in the screen's pixels. Its window, or null.
   */
  parts.overlayWindow = (name, box, flags) => {
    // Steam takes an overlay window's place in CSS pixels and scales them itself (STEAM-NOTES.md)
    const css = (n) => Math.round(n / (devicePixelRatio || 1));
    const dimensions = { width: Math.max(1, css(box.width)), height: Math.max(1, css(box.height)), left: css(box.left), top: css(box.top) };
    const owner = ownerOf();
    const Popups = run(() => owner.g_PopupManager.constructor);
    const info = run(() => window.__seOverlayBar.instance().params.browserInfo);
    if (!Popups?.CreatePopup || !info) return null;
    const made = run(() => Popups.CreatePopup(name, {
      title: '',
      dimensions,
      eCreationFlags: flags,
      target_browser: info,
      owner_window: owner,
    }));
    return made?.popup || null;
  };

  /*
   * Returns the field's let-go. With `all` (a shortcut recorder) nothing is typed: every key pressed
   * reaches the field as an `se-keys` event, its detail { key, keyCode, shift, ctrl, alt, meta }.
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
      const rect = field.getBoundingClientRect();
      const scale = devicePixelRatio || 1;
      const win = parts.overlayWindow(NAME, { width: 1, height: 1, left: Math.round((screenX + rect.left) * scale), top: Math.round((screenY + rect.bottom) * scale) }, FLAGS);
      if (!win) {
        console.warn('[Steam Enhanced overlay] key window not made');
        return;
      }
      popup = win;
      const doc = win.document;
      for (const node of [doc.documentElement, doc.body]) {
        node.style.setProperty('background', 'transparent', 'important');
        node.style.setProperty('opacity', '0', 'important');
        node.style.setProperty('overflow', 'hidden', 'important');
      }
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
          field.dispatchEvent(new CustomEvent('se-keys', { detail: { key, keyCode, shift, ctrl, alt, meta } }));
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
      // Steam gives a new overlay window the keys once it's up, and asked all three ways
      wait = setTimeout(() => run(() => {
        const steam = win.SteamClient.Window;
        steam.ShowWindow();
        steam.BringToFront();
        steam.SetKeyFocus(true);
        box.focus();
        field.setAttribute(TYPING, '');
        box.setSelectionRange(field.selectionStart ?? box.value.length, field.selectionEnd ?? box.value.length);
      }), FOCUS_MS);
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
})(window.__se);
