/*
 * The theme's settings menu (SE.settingsMenu), for controls that stay open and need focus (rows
 * that run and close go in the action menu, SE.layer.menu): one at a time, over the page by
 * the button that opened it (the title bar's Home switch, a Home panel's ⋯), in the theme's
 * menu language (the game-type menu, client/navigation/sidebar-icons.css): a header (the
 * title, a control at its right if given), rows that light up on hover with a mark at their
 * end, Reset as the last row. Styled by client/shared/popups/menu.css; the picker
 * (client/shared/popups/picker.js) draws in the same classes and SE.placePop places both.
 * It closes on Escape, a click outside or its button again; every change applies at once.
 *   SE.settingsMenu  { open, close, place, repaint, height(), side() } and the row builders.
 * A row the caller can use:
 *   segment()     a label and a segmented control (data-set / data-val)
 *   open(anchor, { label, title, head, paint, foot, side, onClick })
 *     head()         markup at the title's right (a segmented control), repainted with the body
 *     paint()        the body's markup, called on open and on repaint()
 *     onClick(e)     a click inside
 *     onKeyDown(e), onMouseDown(e)  a key or a press inside (a list the caller lets you reorder)
 *     foot           rows in the footer (markup, painted once)
 *     side           'below' or 'above' its button, when it takes a popup's place (placePop)
 */
((SE) => {
  if (SE.settingsMenu) return;

  const esc = SE.esc;

  let menu = null;
  let anchor = null;
  let opts = null;
  // Below or above its button, kept while open (placePop)
  let side = null;

  function closeMenu() {
    if (!menu) return;
    menu.remove();
    menu = null;
    opts = null;
    side = null;
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey, true);
    removeEventListener('resize', placeMenu);
    anchor?.setAttribute('aria-expanded', 'false');
    anchor = null;
  }

  function onOutside(e) {
    if (menu && !menu.contains(e.target) && !anchor?.contains(e.target)) closeMenu();
  }

  function onKey(e) {
    if (e.key !== 'Escape' || !menu) return;
    e.stopPropagation();
    const a = anchor;
    closeMenu();
    a?.focus();
  }


  function placeMenu() {
    if (!menu || !anchor?.isConnected) {
      closeMenu();
      return;
    }
    side = SE.placePop(menu, anchor, side);
  }

  /** Repaint the body, keeping focus on the control that had it (by its data attribute). */
  function repaintMenu() {
    if (!menu) return;
    const active = document.activeElement;
    const key = active && menu.contains(active)
      ? active.dataset.set
        ? `[data-set="${active.dataset.set}"][data-val="${active.dataset.val}"]`
        : active.dataset.act
          ? `[data-act="${active.dataset.act}"]`
          : active.dataset.panel
            ? `[data-panel="${active.dataset.panel}"]`
            : null
      : null;
    menu.querySelector('.se-mn-body').innerHTML = opts.paint();
    menu.querySelector('.se-mn-head').innerHTML = opts.head?.() || '';
    placeMenu();
    if (key) menu.querySelector(key)?.focus();
  }

  function openMenu(button, options) {
    if (menu && anchor === button) {
      closeMenu();
      return;
    }
    closeMenu();
    SE.picker?.close();
    anchor = button;
    opts = options;
    side = options.side || null;
    anchor.setAttribute('aria-expanded', 'true');
    menu = document.createElement('div');
    menu.className = 'se-placed se-mn';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', options.label);
    menu.innerHTML =
      `<div class="se-mn-sum"><span class="se-mn-title">${esc(options.title)}</span><span class="se-mn-head"></span></div>` +
      '<div class="se-mn-body"></div>' +
      (options.foot ? `<div class="se-mn-foot">${options.foot}</div>` : '');
    menu.addEventListener('click', (e) => opts.onClick?.(e));
    menu.addEventListener('keydown', (e) => opts.onKeyDown?.(e));
    menu.addEventListener('mousedown', (e) => opts.onMouseDown?.(e));
    document.body.appendChild(menu);
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', placeMenu);
    repaintMenu();
    menu.querySelector('[data-on], button')?.focus();
  }

  /* ---------- Rows ---------- */

  /** A segmented control alone: options [[value, text]], the one matching `value` on. */
  const segButtons = (key, label, options, value) =>
    `<div class="se-seg" role="group" aria-label="${esc(label)}">${options
      .map(([id, text]) => {
        const on = String(value) === String(id);
        return `<button type="button" data-set="${key}" data-val="${esc(id)}" aria-pressed="${on}"${on ? ' data-on' : ''}>${esc(text)}</button>`;
      })
      .join('')}</div>`;

  // A row's icon: a --se-icon-* name, drawn in the row's colour
  const icon = (name) => (name ? `<span class="se-mn-icon" style="--se-mn-icon: var(--se-icon-${name})"></span>` : '');

  /** A label (an icon before it if given) and a segmented control. */
  const segment = (key, label, options, value, iconName) =>
    `<div class="se-mn-field">${icon(iconName)}<span class="se-mn-label">${esc(label)}</span>${segButtons(key, label, options, value)}</div>`;

  SE.settingsMenu = {
    open: openMenu, close: closeMenu, place: placeMenu, repaint: repaintMenu,
    height: () => menu?.offsetHeight || 0, side: () => side,
    segment,
  };
})(window.__se);
