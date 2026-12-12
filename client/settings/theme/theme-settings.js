/*
 * The theme's settings window: every setting (SE.settings, client/shared/settings/settings.js) in a Steam
 * popup window of its own. A sidebar (the theme's name and version, a search, a tab per group)
 * beside the tab's page. Appearance: the colour presets and Custom as swatch tiles by mood,
 * Custom's editor (every colour a preset sets, with contrast marks; its picker is colour-picker.js), then its sections. Every other
 * setting: a row with a segmented control, picture tiles (a visual one) or chips (a multi one).
 * A change applies at once, everywhere. The page's settings, or all of them, go back to their
 * defaults by a button of two presses.
 *
 * Opened from the rail's Settings menu (client/header/header-actions.js) through
 * window.__seThemeSettings.open(), where Theme settings open in (Millennium tab,
 * `theme-settings-open`) says: Window, Steam's own popup modal (Steam's React and modal manager,
 * from client/settings/millennium/millennium-window.js), drawn from this window; Overlay, a theme
 * dialog over the client (that file's themeDialog); Page, a panel over Steam's page area, beside
 * the rail, as the Library Manager's Page. The look is theme-settings.css (desktop windows).
 */
((SE) => {
  window.__seThemeSettings?.destroy();
  const { run, t } = SE;

  const TITLE = 'Steam Enhanced';
  const WIDTH = 1120;
  const HEIGHT = 820;

  // Each tab's icon (a mask token, core/icons-*.css) and the line under its title. The tabs run in
  // the order the schema first names them (client/shared/settings/settings-schema.js); this list follows it
  const TABS = {
    Appearance: ['--se-icon-palette', t('How the theme looks, in every window and web page.')],
    Navigation: ['--se-icon-rail', t('The rail, the title bar, menus and shortcuts.')],
    Startup: ['--se-icon-power', t('What shows while Steam and its windows load.')],
    Home: ['--se-icon-home', t("The Library's Home: its stage and the games it features.")],
    Library: ['--se-icon-library', t('Game pages, the game list and covers.')],
    Collections: ['--se-icon-folder', t("A collection's page: its header and covers.")],
    Friends: ['--se-icon-friends', t('The Friends dock, chats and friend cards.')],
    Toasts: ['--se-icon-bell', t("Steam's notification toasts.")],
    Overlay: ['--se-icon-tv', t('The in-game Steam Overlay.')],
    'Web pages': ['--se-icon-globe', t('Store, Community, Support and Checkout.')],
    Millennium: ['--se-icon-millennium', t("Millennium's own settings.")],
  };

  // The schema's tab and section names (kept in English as keys) as they're drawn
  const NAMES = {
    Appearance: t('Appearance'), Navigation: t('Navigation'), Startup: t('Startup'), Home: t('Home'),
    Library: t('Library'), Collections: t('Collections'), Friends: t('Friends'), Toasts: t('Toasts'),
    Overlay: t('Overlay'), 'Web pages': t('Web pages'), Millennium: 'Millennium',
    'Background art': t('Background art'), Background: t('Background'), Chats: t('Chats'),
    Accessibility: t('Accessibility'),
    'Clicks and menus': t('Clicks and menus'), Covers: t('Covers'), Dock: t('Dock'), Downloads: t('Downloads'),
    Entrance: t('Entrance'), Extensions: t('Extensions'), 'Featured games': t('Featured games'), 'Friend cards': t('Friend cards'),
    'Friend menu': t('Friend menu'), 'Game list': t('Game list'), 'Game page': t('Game page'), 'Glass & art': t('Glass & art'), Header: t('Header'),
    Keyboard: t('Keyboard'), Layout: t('Layout'), Loading: t('Loading'), Look: t('Look'), Menus: t('Menus'), Opening: t('Opening'),
    Overview: t('Overview'), Panels: t('Panels'), Rail: t('Rail'), Sites: t('Sites'),
    'Switching games': t('Switching games'), Timing: t('Timing'), 'Title bar': t('Title bar'),
  };
  const nameOf = (key) => NAMES[key] || key;


  // Each setting's icon in its row's tile (a mask token, core/icons-*.css)
  const ICONS = {
    'theme-settings-open': 'sliders',
    font: 'typeface', 'font-custom': 'typeface', 'game-colour': 'palette', contrast: 'contrast', 'focus-ring': 'eye', corners: 'corner', avatars: 'user', glass: 'glass', backdrop: 'photo', 'backdrop-web': 'globe', 'blur-windows': 'glass', 'see-through-tint': 'contrast', popups: 'menu-shadow', 'menu-hints': 'list', 'rail-labels': 'rail-labels',
    'game-art': 'photo', motion: 'motion', entrance: 'play', 'startup-background': 'startup-screen',
    spinner: 'refresh', 'game-list-width': 'view-expanded', 'dock-width': 'view-expanded', toasts: 'bell',
    'toasts-in-game': 'console', 'toast-style': 'view-compact', 'toast-position': 'move', overlay: 'tv',
    'overlay-darkness': 'moon', 'click-opens': 'click', 'menu-hover': 'hover', shortcuts: 'key',
    'millennium-open': 'millennium', 'library-manager-open': 'library-manager',
    home: 'home', 'steam-home-parts': 'grid', 'whats-new-art': 'photo', 'whats-new-summary': 'news',
    'whats-new-cards': 'cards-row', 'stage-source': 'home-stage', 'stage-collection': 'folder', 'stage-count': 'list-ordered', 'stage-details': 'info',
    'stage-nav': 'stage-picker', 'stage-cycle': 'restore', 'stage-rest': 'moon', 'panel-style': 'cards-row', 'stage-motion': 'art-zoom',
    'hover-delay': 'clock', 'avatar-name': 'user', 'game-count': 'library', 'rail-buttons': 'rail',
    'dock-start': 'power', 'offline-friends': 'user-offline', 'offline-members': 'user-offline', 'chat-open': 'bubble', 'friend-menu-games': 'games', 'hover-cards': 'id-card', 'hover-card-delay': 'clock',
    'profile-backgrounds': 'photo',
    'toast-time': 'clock', 'toast-queue': 'list', 'stage-position': 'move', 'toast-ach-art': 'photo',
    'toast-hover': 'pause', 'overlay-open': 'open-on', 'overlay-ach-tab': 'badge', 'overlay-panels': 'grid',
    'overlay-views': 'rail', 'overlay-clock': 'clock', 'overlay-playtime': 'activity',
    'web-store': 'store', 'web-community': 'community', 'web-others': 'globe', 'page-width': 'view-expanded',
    'store-section-style': 'cards-row', 'store-title': 'typeface', 'guide-colours': 'palette',
    'game-sections': 'grid', 'play-bar-style': 'play', 'play-button': 'palette', 'section-style': 'cards-row', 'game-list-icons': 'list-icons', 'dim-uninstalled': 'drive-download', 'cover-chips': 'check-circle', 'cover-chips-show': 'eye', 'cover-friends': 'friends', 'deck-badge-show': 'deck', 'release-chips': 'sparkle', 'rarity-tiers': 'badge', 'logo-place': 'move',
    'collection-header': 'fold', 'collection-art': 'motion', 'ach-rows': 'trophy', 'downloads-style': 'cards-row',
    'game-list-store': 'store', 'game-list-community': 'community', 'game-list-downloads': 'drive-download',
    'startup-wait': 'pause', 'background-motion': 'art-parallax',
  };

  /*
   * Startup background: each choice as its screen draws it (client/startup/startup.js and .css), in
   * miniature (theme-settings.css). Steam's picture of covers is the startup window's own wall; the
   * Library's wireframe is drawn as its columns, as SE.wireframe()'s lines vanish at this size.
   */
  const STARTUP_WALL = `url("${new URL('/images/client_login_bg_grid.jpg', location.href).href}")`;
  const MINI_WIREFRAME =
    '<span class="se-ts-sb-wf"><i data-col="rail"></i><i data-col="list"></i>' +
    '<i data-col="home"><b data-part="search"></b><b data-part="stage"></b><b data-part="board"></b></i>' +
    '<i data-col="friends"></i></span>';
  const STARTUP_SCENES = {
    sparks: '<span class="se-ts-sb-sparks"></span>',
    aurora: '<i class="se-ts-sb-glow"></i>'.repeat(3) + MINI_WIREFRAME,
    library: MINI_WIREFRAME,
    mosaic: '<span class="se-ts-sb-mosaic"></span>',
    wall: '<span class="se-ts-sb-wall"></span>',
    dots: '<span class="se-ts-sb-dots"></span>',
  };

  // A multi setting's choices' icons, by setting (Rail buttons: each rail button's own)
  const CHIP_ICONS = {
    'rail-buttons': {
      store: 'store', library: 'library', community: 'community', profile: 'user', alerts: 'bell',
      news: 'announcements', games: 'games', downloads: 'install',
    },
    'game-sections': {
      achievements: 'badge', friends: 'friends', activity: 'activity', screenshots: 'photo', cards: 'inventory',
      dlc: 'gift', workshop: 'workshop', review: 'thumb', notes: 'edit',
    },
    'overlay-panels': { achievements: 'badge', friends: 'friends', screenshots: 'photo', guides: 'workshop', news: 'news' },
    'overlay-views': { remote: 'broadcast', notes: 'edit', controller: 'console', browser: 'globe' },
    'web-store': {
      front: 'home', games: 'games', browse: 'compass', wishlist: 'heart', account: 'wallet', events: 'tag', other: 'more',
    },
    'web-community': {
      profiles: 'user', workshop: 'workshop', market: 'inventory', discussions: 'bubble', hubs: 'activity', groups: 'group',
      other: 'more',
    },
    'web-others': { help: 'help', checkout: 'cart' },
  };

  /*
   * Settings kept as an id and chosen in the theme's picker (the schema's `picker`): their
   * choices as the picker's rows, the button's icon and its words with nothing chosen
   */
  const PICKERS = {
    // The Home stage's collections, as its menu lists them (client/home/stage/tray.js)
    collection: {
      icon: 'folder', placeholder: t('Find a collection'), none: t('Pick one'), empty: t('No collections yet'),
      rows: () =>
        (window.__seHomeStageParts?.userCollections?.() || []).map((c) => ({
          id: String(c.id),
          name: c.displayName || c.strName || String(c.id),
          sub: (run(() => c.visibleApps.length) || 0).toLocaleString(),
        })),
    },
  };
  // The picker's stylesheets, from the main window's list: this window's loader doesn't take them
  const PICKER_SHEETS = ['client/shared/popups/menu.css', 'client/shared/popups/picker.css'];

  // WCAG contrast of two #rrggbb colours (an rgba() line counts as no text colour)
  const luminance = (hex) => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255]
      .map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  };
  const contrast = (a, b) => {
    const x = luminance(a);
    const y = luminance(b);
    return x == null || y == null ? Infinity : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };

  // Custom's colour picker (colour-picker.js, listed after this file)
  const colourPicker = () => window.__seThemeSettingsParts?.colourPicker;

  let popup = null;
  let view = null; // the mounted view: { doc, destroy, find }
  let wanted = ''; // a setting to show as the view mounts

  /* ---------- The view ---------- */

  function mount(host) {
    const doc = host.ownerDocument;
    const settings = SE.settings;
    if (!settings) return () => {};
    SE.layer?.copyStyles(doc, (file) => PICKER_SHEETS.includes(file));
    const make = (tag, className, text) => {
      const node = doc.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    };
    const button = (className, text) => {
      const node = make('button', className, text);
      node.type = 'button';
      return node;
    };
    const tabNames = settings.tabs;

    let tab = tabNames[0];
    let query = wanted;
    wanted = '';
    let updates = []; // each shown control's refresh, after a change
    let shape = ''; // what the page's structure depends on: a change of it redraws the page

    /* Sidebar */
    const side = make('nav', 'se-ts-side');
    side.setAttribute('aria-label', t('Settings'));
    const brand = make('div', 'se-ts-brand');
    const mark = make('span', 'se-ts-mark');
    mark.setAttribute('aria-hidden', 'true');
    const names = make('div');
    // The version opens the changelog dialog over the main window (client/dialogs/changelog.js),
    // raised over this popup, or it opened unseen behind it
    const version = button('se-ts-version');
    version.title = t("What's new");
    version.addEventListener('click', () => {
      if (window.__seChangelog?.open()) raise(window);
    });
    const name = make('div', 'se-ts-name');
    name.append(make('span', '', 'Steam'), ' Enhanced'); // TITLE, its first word quiet (theme-settings.css)
    names.append(name, version);
    brand.append(mark, names);
    SE.themeVersion?.().then((v) => {
      if (v) version.textContent = t("Version {v} · What's new", { v });
    });

    const search = make('label', 'se-ts-search');
    const icon = make('span', 'se-search-icon');
    icon.setAttribute('aria-hidden', 'true');
    const input = make('input');
    input.type = 'search';
    input.placeholder = t('Search settings');
    input.setAttribute('aria-label', t('Search settings'));
    input.value = query;
    search.append(icon, input);

    const tabList = make('div', 'se-ts-tabs');
    tabList.setAttribute('role', 'tablist');
    tabList.setAttribute('aria-orientation', 'vertical');
    const tabButtons = new Map(
      tabNames.map((name) => {
        const node = button('se-ts-tab', nameOf(name));
        node.setAttribute('role', 'tab');
        node.dataset.tab = name;
        node.style.setProperty('--se-ts-icon', `var(${TABS[name]?.[0] || '--se-icon-settings'})`);
        tabList.append(node);
        return [name, node];
      })
    );

    /*
     * Back to the defaults: the settings scope() names, at the second press; the first says how many.
     * Away from it, or ARMED_MS on, it's the first again. Not there while nothing in it is changed.
     */
    const ARMED_MS = 5000;
    const DOUBLE_MS = 400; // a double-click's second press isn't an answer
    let armed = null; // the button asking: { node, at, timer, off() }
    const resetButton = (label, scope) => {
      const node = button('se-ts-reset');
      const words = make('span', '', label);
      words.setAttribute('aria-live', 'polite');
      node.append(words);
      const left = () => settings.changedKeys().filter((key) => scope().includes(key));
      const disarm = () => {
        if (armed?.node !== node) return;
        clearTimeout(armed.timer);
        armed = null;
        node.removeAttribute('data-armed');
        words.textContent = label;
      };
      node.addEventListener('click', () => {
        if (armed?.node === node) {
          if (performance.now() - armed.at < DOUBLE_MS) return;
          disarm();
          settings.reset(scope());
          return;
        }
        const n = left().length;
        armed?.off();
        armed = { node, at: performance.now(), timer: setTimeout(disarm, ARMED_MS), off: disarm };
        node.setAttribute('data-armed', '');
        words.textContent = t.n(n, 'Reset {n} setting?', 'Reset {n} settings?');
      });
      node.addEventListener('blur', disarm);
      const update = () => {
        node.hidden = !left().length;
        if (node.hidden) disarm();
      };
      return { node, update };
    };
    const resetAll = resetButton(t('Reset all settings'), () => settings.schema.map((item) => item.key));
    resetAll.node.classList.add('se-ts-reset-all');
    side.append(brand, search, tabList, resetAll.node);

    /* Page */
    // The page: its header stays while the content under it scrolls, as Steam Settings' does
    const page = make('main', 'se-ts-page');
    page.setAttribute('role', 'tabpanel');
    const pageHead = make('div', 'se-ts-page-head');
    const pageBody = make('div', 'se-ts-page-body');
    page.append(pageHead, pageBody);
    host.append(side, page);

    // A multi setting's choices as chips, each its icon and name, lit when on (aria-pressed)
    const toggles = (item) => {
      const group = make('div', 'se-ts-chips');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', item.label);
      const buttons = item.values.map((choice) => {
        const node = button('se-ts-chip', choice.label);
        node.dataset.value = choice.v;
        node.style.setProperty('--se-ts-icon', `var(--se-icon-${CHIP_ICONS[item.key]?.[choice.v] || 'check'})`);
        group.append(node);
        return node;
      });
      group.addEventListener('click', (event) => {
        const node = event.target.closest('button[data-value]');
        if (!node) return;
        const on = settings.get(item.key);
        const v = node.dataset.value;
        settings.set(item.key, on.includes(v) ? on.filter((x) => x !== v) : [...on, v]);
      });
      updates.push(() => {
        const on = settings.get(item.key);
        for (const node of buttons) node.setAttribute('aria-pressed', String(on.includes(node.dataset.value)));
      });
      return group;
    };

    // A radio group's wiring: its role and label, a click on a choice (button[data-value]) runs
    // onPick(value), and the choices' aria-checked follow setting key
    const radios = (group, label, key, nodes, onPick) => {
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', label);
      group.addEventListener('click', (event) => {
        const node = event.target.closest('button[data-value]');
        if (node) onPick(node.dataset.value);
      });
      updates.push(() => {
        const value = settings.get(key);
        for (const node of nodes) node.setAttribute('aria-checked', String(node.dataset.value === value));
      });
    };

    // A visual setting's choices as picture tiles: each a drawing of itself (data-setting,
    // data-value; theme-settings.css, the spinners from spinner-previews.css) over its name
    const pictures = (item) => {
      const group = make('div', 'se-ts-picks');
      group.dataset.setting = item.key;
      const tiles = item.values.map((choice) => {
        const tile = button('se-ts-pick');
        tile.setAttribute('role', 'radio');
        tile.dataset.value = choice.v;
        const art = make('span', 'se-ts-pick-art');
        art.setAttribute('aria-hidden', 'true');
        art.dataset.setting = item.key;
        art.dataset.value = choice.v;
        if (item.key === 'startup-background') {
          art.style.setProperty('--se-ts-wall', STARTUP_WALL);
          art.innerHTML = STARTUP_SCENES[choice.v] || '';
        }
        tile.append(art, make('span', 'se-ts-pick-name', choice.label));
        group.append(tile);
        return tile;
      });
      radios(group, item.label, item.key, tiles, (value) => settings.set(item.key, value));
      return group;
    };

    // A segmented control (client/shared/segmented.css) of the setting's choices
    const segmented = (item) => {
      const group = make('div', 'se-seg');
      const buttons = item.values.map((choice) => {
        const node = button('', choice.label);
        node.setAttribute('role', 'radio');
        node.dataset.value = choice.v;
        group.append(node);
        return node;
      });
      radios(group, item.label, item.key, buttons, (value) => pick(item, value));
      return group;
    };

    // Picking a palette's Custom brings back the colours kept, or starts from the palette in use
    // Choosing a collection as the stage's games with none picked yet starts on the first
    const pick = (item, value) => {
      if (item.key === 'palette' && value === 'custom' && !settings.customColors()) settings.setCustom();
      else {
        if (item.key === 'stage-source' && value === 'collection' && !settings.get('stage-collection')) {
          const first = PICKERS.collection.rows()[0];
          if (first) settings.set('stage-collection', first.id);
        }
        settings.set(item.key, value);
      }
    };

    // A setting kept as an id: a button naming the choice, opening the theme's picker
    // (client/shared/popups/picker.js), which draws in this window
    const pickerButton = (item) => {
      const source = PICKERS[item.picker];
      const node = button('se-pick-btn');
      node.setAttribute('aria-haspopup', 'dialog');
      const icon = make('span', 'se-pick-btn-icon');
      icon.style.setProperty('--se-pick-btn-icon', `var(--se-icon-${source.icon})`);
      const value = make('span', 'se-pick-btn-value');
      node.append(icon, value);
      node.addEventListener('click', () => {
        SE.picker?.open(node, {
          title: item.label,
          placeholder: source.placeholder,
          empty: source.empty,
          single: true,
          current: () => settings.get(item.key),
          items: (q) => [{ label: '', rows: source.rows().filter((r) => !q || r.name.toLowerCase().includes(q)) }],
          onChoose: (id) => settings.set(item.key, id),
        });
      });
      updates.push(() => {
        const id = settings.get(item.key);
        const name = source.rows().find((r) => r.id === id)?.name || source.none;
        value.textContent = name;
        node.setAttribute('aria-label', t('{setting}: {value}', { setting: item.label, value: name }));
      });
      return node;
    };

    // A free-text setting: an input box committing on Enter, blur or a brief pause
    const textInput = (item) => {
      const box = make('label', 'se-ts-input');
      const input = make('input');
      input.type = 'text';
      input.placeholder = item.placeholder || '';
      input.maxLength = 200;
      input.setAttribute('aria-label', item.label);
      let timer = null;
      const commit = () => {
        clearTimeout(timer);
        timer = null;
        const next = input.value.trim();
        if (next !== settings.get(item.key)) settings.set(item.key, next);
      };
      input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(commit, 250);
      });
      input.addEventListener('change', commit);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
      });
      box.append(input);
      updates.push(() => {
        if (document.activeElement === input) return;
        input.value = settings.get(item.key) || '';
      });
      return box;
    };

    // A row: the setting's icon tile, its name and line, then its control
    const row = (item, withTab) => {
      const node = make('div', 'se-ts-row');
      const tile = make('span', 'se-ts-row-icon');
      tile.setAttribute('aria-hidden', 'true');
      tile.style.setProperty('--se-ts-icon', `var(--se-icon-${ICONS[item.key] || 'settings'})`);
      node.append(tile);
      const text = make('div', 'se-ts-text');
      if (withTab) text.append(make('div', 'se-ts-row-tab', nameOf(item.tab)));
      text.append(make('div', 'se-ts-label', item.label), make('div', 'se-ts-hint', item.hint));
      // Chips, or more than four choices: the control goes under the text, which keeps its line
      if (item.type === 'multi' || item.visual || item.values.length > 4) node.classList.add('se-ts-row-wide');
      const control =
        item.picker ? pickerButton(item) : item.type === 'text' ? textInput(item) : item.type === 'multi' ? toggles(item) : item.visual ? pictures(item) : segmented(item);
      node.append(text, control);
      // A setting that applies only with others (requires) is hidden until they hold
      if (item.requires) {
        let wasOff = null;
        updates.push(() => {
          const off = !item.requires.every(([key, value]) => {
            const now = settings.get(key);
            return Array.isArray(now) ? now.includes(value) : now === value;
          });
          node.toggleAttribute('data-se-ts-off', off);
          shown(node, !off, wasOff === null ? null : !wasOff);
          wasOff = off;
        });
      }
      return node;
    };

    /*
     * A row or section shown or hidden as another setting changes: it eases in, or out before it
     * goes (theme-settings.css, a menu's motion); when the window opens (was: null) it simply is.
     * Without the animation (reduced motion) it goes at once; coming back mid-way cancels the going.
     */
    const shown = (node, on, was) => {
      if (was === null) {
        node.classList.toggle('se-ts-row-gone', !on);
        return;
      }
      if (on === was) return;
      if (on) {
        node.removeAttribute('data-se-ts-leave');
        node.classList.remove('se-ts-row-gone');
        node.setAttribute('data-se-ts-appear', '');
        node.addEventListener('animationend', () => node.removeAttribute('data-se-ts-appear'), { once: true });
        return;
      }
      const gone = () => {
        if (!node.hasAttribute('data-se-ts-leave')) return;
        node.removeAttribute('data-se-ts-leave');
        node.classList.add('se-ts-row-gone');
      };
      node.removeAttribute('data-se-ts-appear');
      node.setAttribute('data-se-ts-leave', '');
      if (getComputedStyle(node).animationName === 'none') gone();
      else node.addEventListener('animationend', gone, { once: true });
    };

    // A tab's rows: a card per section (its heading over it), else one card
    const sections = (items) => {
      const groups = new Map();
      for (const item of items) {
        const name = item.section || '';
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(item);
      }
      return [...groups].flatMap(([name, list]) => {
        const rows = make('div', 'se-ts-rows');
        rows.append(...list.map((item) => row(item)));
        const head = name ? heading(nameOf(name)) : null;
        // A section whose every row is gone goes with them, its heading too
        if (list.some((item) => item.requires)) {
          let wasGone = null;
          updates.push(() => {
            const gone = [...rows.children].every((node) => node.hasAttribute('data-se-ts-off'));
            const was = wasGone === null ? null : !wasGone;
            shown(rows, !gone, was);
            if (head) shown(head, !gone, was);
            wasGone = gone;
          });
        }
        return head ? [head, rows] : [rows];
      });
    };

    const heading = (text, aside) => {
      const head = make('div', 'se-ts-section-head');
      head.append(make('h2', 'se-ts-eyebrow', text));
      if (aside) head.append(aside);
      return head;
    };

    /*
     * The palettes as swatch tiles under their mood (the preset's group), each filled with its
     * own background and striped with its text, raised panel and accent (--se-ts-p-* on the
     * tile); Custom closes the last group as a dashed tile. One radio group across them all.
     */
    const paletteCards = () => {
      const item = settings.schema.find((s) => s.key === 'palette');
      const box = make('div', 'se-ts-palettes');
      const groups = new Map();
      const rowOf = (name) => {
        let row = groups.get(name);
        if (!row) {
          const group = make('div', 'se-ts-palette-group');
          row = make('div', 'se-ts-palette-row');
          group.append(make('span', 'se-ts-palette-mood', name), row);
          box.append(group);
          groups.set(name, row);
        }
        return row;
      };
      const tiles = item.values.map((choice) => {
        const preset = settings.presets.find((p) => p.v === choice.v);
        const tile = button('se-ts-palette');
        tile.setAttribute('role', 'radio');
        tile.dataset.value = choice.v;
        const swatch = make('span', 'se-ts-palette-art');
        swatch.setAttribute('aria-hidden', 'true');
        // A preset's colours are fixed (settings-palette.js PRESETS): set once
        if (!preset) tile.classList.add('se-ts-palette-custom');
        else for (const key of ['bg', 'surface2', 'text', 'accent']) tile.style.setProperty(`--se-ts-p-${key}`, preset.colors[key]);
        tile.append(swatch, make('span', 'se-ts-palette-name', choice.label));
        return { tile, preset };
      });
      // Presets in their groups' first-seen order, Custom after the last
      for (const { tile, preset } of tiles) if (preset) rowOf(preset.group || t('Other')).append(tile);
      const last = [...groups.values()].pop() || rowOf(t('Other'));
      for (const { tile, preset } of tiles) if (!preset) last.append(tile);
      radios(box, t('Colours'), 'palette', tiles.map(({ tile }) => tile), (value) => pick(item, value));
      return box;
    };

    // Custom's editor: every colour a preset sets, by group; a swatch that opens the picker
    // (colour-picker.js) and a hex (or rgba() line) each
    const customEditor = () => {
      const box = make('section', 'se-ts-custom');
      const head = make('div', 'se-ts-custom-head');
      const titles = make('div');
      titles.append(
        make('div', 'se-ts-label', t('Custom colours')),
        make('div', 'se-ts-hint', t('Every colour a preset sets. Click a swatch or type a colour to change it; text marked AA is hard to read on its surface.'))
      );
      const starts = make('div', 'se-ts-starts');
      starts.append(make('span', 'se-ts-hint', t('Start from')));
      for (const preset of settings.presets) {
        const node = button('se-ts-start', preset.label);
        node.addEventListener('click', () => settings.setCustom(preset.colors));
        starts.append(node);
      }
      head.append(titles, starts);
      const groups = make('div', 'se-ts-custom-groups');
      const byGroup = new Map();
      for (const token of settings.paletteTokens) {
        let group = byGroup.get(token.group);
        if (!group) {
          group = make('div', 'se-ts-custom-group');
          group.append(make('h3', 'se-ts-eyebrow', token.group));
          byGroup.set(token.group, group);
          groups.append(group);
        }
        const field = make('div', 'se-ts-colour');
        const swatch = button('se-ts-colour-swatch');
        const pickLabel = t('Pick a colour: {name}', { name: token.label });
        swatch.setAttribute('aria-label', pickLabel);
        swatch.setAttribute('aria-haspopup', 'dialog');
        swatch.setAttribute('aria-expanded', 'false');
        swatch.addEventListener('click', () => {
          const value = settings.palette()[token.key];
          colourPicker()?.open(swatch, {
            label: pickLabel,
            value,
            // See-through: the lines, as every preset has them, or one typed so
            alpha: [value, settings.presets[0].colors[token.key]].some((c) => c.startsWith('rgba')),
            onChange: (next) => settings.setCustom({ [token.key]: next }),
          });
        });
        const name = make('span', 'se-ts-colour-name', token.label);
        const warn = make('span', 'se-ts-aa', 'AA');
        warn.title = t('Below 4.5:1 contrast on its surface');
        name.append(warn);
        const hex = make('input', 'se-ts-hex');
        hex.type = 'text';
        hex.spellcheck = false;
        hex.setAttribute('aria-label', token.label);
        // A colour the palette keeps (its own check, settings-palette.js) applies as typed; anything
        // else waits, and goes back when left
        hex.addEventListener('input', () => {
          const value = hex.value.trim();
          if (window.__seSettingsPaletteParts?.COLOUR.test(value)) settings.setCustom({ [token.key]: value });
        });
        hex.addEventListener('blur', () => {
          hex.value = settings.palette()[token.key];
        });
        field.append(swatch, name, hex);
        group.append(field);
        updates.push(() => {
          const colors = settings.palette();
          const value = colors[token.key];
          swatch.style.setProperty('--se-ts-swatch', value);
          if (doc.activeElement !== hex) hex.value = value;
          const on = settings.readOn[token.key];
          warn.hidden = !on || contrast(value, colors[on]) >= 4.5;
        });
      }
      box.append(head, groups);
      return box;
    };

    const header = (title, line, items) => {
      const head = make('header', 'se-ts-head');
      const words = make('div');
      words.append(make('h1', 'se-ts-title', title));
      if (line) words.append(make('p', 'se-ts-intro', line));
      head.append(words);
      if (items) {
        const reset = resetButton(t('Reset this page'), () => items.map((item) => item.key));
        head.append(reset.node);
        updates.push(reset.update);
      }
      return head;
    };

    const appearance = (items) => {
      const status = make('span', 'se-ts-hint');
      updates.push(() => {
        const value = settings.get('palette');
        status.textContent = value === 'custom' ? t('Custom') : settings.presets.find((p) => p.v === value)?.label || '';
      });
      const parts = [heading(t('Colours'), status), paletteCards()];
      if (settings.get('palette') === 'custom') parts.push(customEditor());
      parts.push(...sections(items.filter((item) => item.key !== 'palette')));
      return parts;
    };

    // The page: the tab's, or every match of the search
    const render = () => {
      armed?.off();
      colourPicker()?.close(); // its swatch goes
      updates = [resetAll.update];
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const matches = (item) => {
        const text = [item.label, item.hint, nameOf(item.tab), ...item.values.flatMap((c) => [c.label, c.line])].join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
      };
      for (const [name, node] of tabButtons) {
        const on = !words.length && name === tab;
        node.setAttribute('aria-selected', String(on));
        node.tabIndex = on || (words.length && name === tabNames[0]) ? 0 : -1;
      }
      let parts;
      if (words.length) {
        const found = settings.schema.filter(matches);
        const rows = make('div', 'se-ts-rows');
        rows.append(...found.map((item) => row(item, true)));
        if (!found.length) rows.append(make('p', 'se-ts-empty', t('No settings match.')));
        parts = [header(t.n(found.length, '{n} setting', '{n} settings')), rows];
      } else {
        const items = settings.schema.filter((item) => item.tab === tab);
        const body = tab === 'Appearance' ? appearance(items) : sections(items);
        parts = [header(nameOf(tab), TABS[tab]?.[1], items), ...body];
      }
      const [head, ...body] = parts;
      pageHead.replaceChildren(head);
      pageBody.replaceChildren(...body);
      shape = `${tab}|${query}|${settings.get('palette') === 'custom'}`;
      updates.forEach(run);
    };

    // A change from here or another window: redraw when the page's structure changed, else
    // refresh the controls in place (a colour being typed keeps its field and focus)
    const off = settings.on(() => {
      if (shape !== `${tab}|${query}|${settings.get('palette') === 'custom'}`) render();
      else updates.forEach(run);
    });

    // Typing searches once it pauses, not on every key: each search redraws the whole page
    const SEARCH_MS = 120;
    let searchTimer = 0;
    const showTab = (name) => {
      clearTimeout(searchTimer);
      tab = name;
      query = '';
      input.value = '';
      render();
      pageBody.scrollTop = 0;
    };
    tabList.addEventListener('click', (event) => {
      const node = event.target.closest('[data-tab]');
      if (node) showTab(node.dataset.tab);
    });
    // Up and Down move between tabs, as a vertical tab list does
    tabList.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const next = tabNames[(tabNames.indexOf(tab) + (event.key === 'ArrowDown' ? 1 : tabNames.length - 1)) % tabNames.length];
      showTab(next);
      tabButtons.get(next).focus();
    });
    input.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        query = input.value;
        render();
      }, SEARCH_MS);
    });
    render();

    // The page fills the popup under Steam's title bar: its top, read once
    const frame = requestAnimationFrame(() => {
      host.style.setProperty('--se-ts-top', `${Math.round(host.getBoundingClientRect().top)}px`);
    });

    const destroy = () => {
      cancelAnimationFrame(frame);
      clearTimeout(searchTimer);
      armed?.off();
      colourPicker()?.close();
      off();
      host.replaceChildren();
      if (view?.doc === doc) view = null;
    };
    // A setting's row, as a search for its name
    const find = (text) => {
      clearTimeout(searchTimer);
      query = text;
      input.value = text;
      render();
    };
    view = { doc, destroy, find };
    return destroy;
  }

  /* ---------- The popup ---------- */

  // Already open, maybe behind another window or minimized: raised (millennium-window.js)
  const raise = (win) => window.__seMillenniumWindow?.raise?.(win);

  const how = () => {
    const chosen = SE.settings?.get('theme-settings-open');
    return chosen === 'overlay' || chosen === 'page' ? chosen : 'window';
  };

  /* ---------- Overlay and Page: in the main window ---------- */

  let here = null; // the one open here: { close(), dialog (Overlay) or box (Page) }

  // The box both draw: the settings, and the close button Millennium's overlay draws
  // (.se-mill-overlay-close, millennium-window.css). Returns its destroy.
  function fillBox(box, chosen, close) {
    box.classList.add('se-ts-box');
    box.dataset.seTsHow = chosen;
    const host = document.createElement('div');
    host.className = 'se-ts';
    const shut = document.createElement('button');
    shut.type = 'button';
    shut.className = 'se-mill-overlay-close';
    shut.title = t('Close');
    shut.setAttribute('aria-label', t('Close'));
    shut.addEventListener('click', close);
    box.append(host, shut);
    const unmount = mount(host);
    return () => {
      unmount();
      host.remove();
      shut.remove();
    };
  }

  function openOverlay() {
    let destroyBox = null;
    const dialog = window.__seMillenniumWindow?.themeDialog?.('se-ts-box', (box, close) => {
      destroyBox = fillBox(box, 'overlay', close);
      return () => {
        destroyBox?.();
        if (here?.dialog === dialog) here = null;
      };
    });
    if (!dialog) return false;
    here = { dialog, close: () => dialog.close() };
    return true;
  }

  /*
   * Page: a panel over Steam's page area (its content frame, right of the game list when that
   * shows), measured as it opens and as the window resizes; beside the rail until then. Esc or a
   * click outside it (the rail, the title bar) closes it, as the Library Manager's Page.
   */
  function openPage() {
    const box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'false');
    box.setAttribute('aria-label', TITLE);
    let measure = null;
    const place = () => {
      measure?.cancel();
      const frame = document.querySelector(`.${SE.C.ContentFrame}`);
      if (!frame) return;
      const list = frame.querySelector(`.${SE.C.LeftListSizableContainer}`);
      measure = SE.rectsOf(list ? [frame, list] : [frame], ([f, l]) => {
        measure = null;
        const left = l?.width > 0 ? l.right : f.left;
        box.style.inset = `${f.top}px ${innerWidth - f.right}px ${innerHeight - f.bottom}px ${left}px`;
      });
    };
    const close = () => {
      if (here?.box !== box) return;
      here = null;
      measure?.cancel();
      removeEventListener('resize', place);
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('keydown', onKey, true);
      destroyBox();
      box.remove();
    };
    const onOutside = (event) => {
      // A popup it opened (the picker, a settings menu: .se-placed) is still inside it
      if (!box.contains(event.target) && !event.target.closest?.('.se-placed')) close();
    };
    const onKey = (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented && box.contains(document.activeElement)) close();
    };
    const destroyBox = fillBox(box, 'page', close);
    document.body.append(box);
    here = { box, close };
    place();
    addEventListener('resize', place);
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
    box.querySelector('input')?.focus();
    return true;
  }

  // A place chosen while it's open (from these very settings) applies from the next open
  // label: a setting to show, else the page it was on
  function open(label = '') {
    if (view?.doc && label) view.find(label);
    else wanted = label;
    const chosen = how();
    if (here) {
      here.box?.querySelector('input')?.focus();
      return true;
    }
    if (chosen !== 'window' && SE.settings && (chosen === 'page' ? openPage() : openOverlay())) return true;
    if (popup && view?.doc) {
      raise(view.doc.defaultView);
      return true;
    }
    const runtime = window.__seMillenniumWindow?.popupRuntime?.();
    if (!runtime || !SE.settings) {
      console.warn('[Steam Enhanced] Settings window:', !SE.settings ? 'no settings' : "Steam's popup runtime was not found");
      return false;
    }
    const { React } = runtime;
    // The page, mounted into the popup's document once React has put it there
    const Host = () => {
      const ref = React.useRef(null);
      React.useEffect(() => {
        raise(ref.current.ownerDocument.defaultView); // opened from another popup (the Library Manager's): over it
        return mount(ref.current);
      }, []);
      return React.createElement('div', { ref, className: 'se-ts' });
    };
    window.__seFriendsDock?.prepareModal?.();
    let handle = null;
    try {
      // The same options and actions Millennium's own window passes (Steam reads both)
      handle = runtime.showModal(
        React.createElement(Host),
        window,
        TITLE,
        {
          bForcePopOut: true,
          bNeverPopOut: false,
          bHideMainWindowForPopouts: false,
          popupWidth: WIDTH,
          popupHeight: HEIGHT,
          strTitle: TITLE,
          fnOnClose: () => {
            if (popup === handle) popup = null;
          },
        },
        undefined,
        { bHideActions: false }
      );
    } catch (error) {
      console.warn('[Steam Enhanced] Settings window:', error);
    }
    if (!handle) return false;
    popup = handle;
    return true;
  }

  window.__seThemeSettings = {
    open,
    destroy() {
      here?.close();
      here = null;
      view?.destroy();
      run(() => popup?.Close());
      popup = null;
      delete window.__seThemeSettings;
    },
  };
})(window.__se);
