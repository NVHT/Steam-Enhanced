/*
 * The review dialog's Visibility (Public, Friends only, Private): Steam's dropdown opens the theme's
 * picker (SE.picker, client/shared/popups/picker.js) instead of its own menu, and is drawn as the
 * picker button (picker.css). The choices, their names (in Steam's language) and the change are
 * Steam's own: read from the dropdown's props (rgOptions) and handed back through its onChange, so
 * Steam's dropdown stays the source of truth, never opened.
 */
((SE) => {
  const { C } = SE;
  window.__seReviewVisibility?.destroy();

  const DROPDOWN = `.${C.VisibilityMenu} .DialogDropDown`;

  const open = (button) => {
    const dropdown = SE.fromProps(button, 8,
      (p) => (Array.isArray(p.rgOptions) && typeof p.onChange === 'function' ? p : null), { live: true });
    if (!dropdown) return false;
    const options = dropdown.rgOptions.map((option) => ({ id: String(option.data), name: option.label, option }));
    // Steam's own label beside it ("Visibility:"), its colon dropped
    const said = button.closest(`.${C.VisibilityMenu}`)?.previousElementSibling?.textContent || '';
    SE.picker.open(button, {
      title: said.trim().replace(/[:：]$/, '') || button.textContent.trim(),
      align: 'start',
      single: true,
      current: () => String(dropdown.selectedOption ?? ''),
      items: () => [{ label: '', rows: options.map(({ id, name }) => ({ id, name })) }],
      onChoose: (id) => {
        const chosen = options.find((o) => o.id === id);
        if (chosen) SE.run(() => dropdown.onChange(chosen.option));
      },
    });
    return true;
  };

  // Steam's dropdown opens on its own press: the theme's picker takes the press first
  const onPress = (event) => {
    const button = event.target instanceof Element && event.target.closest(DROPDOWN);
    if (!button) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    if (event.type === 'mousedown' && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type !== 'mousedown') open(button);
  };

  const EVENTS = ['mousedown', 'click', 'keydown'];
  for (const type of EVENTS) document.addEventListener(type, onPress, true);

  window.__seReviewVisibility = {
    destroy() {
      for (const type of EVENTS) document.removeEventListener(type, onPress, true);
      SE.picker?.close();
      delete window.__seReviewVisibility;
    },
  };
})(window.__se);
