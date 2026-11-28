/*
 * Continues client/library/collections/collections.js: a collection's covers in Grid view. Each
 * cover gets its name and a line under it (Steam's rows grown to make room), its state chip and
 * friends playing in its top corners; Steam's sections sit side by side, each with its count.
 */
((SE) => {
  const P = window.__seCollectionsParts;
  if (!P) return;
  P.grid?.destroy();
  const { C, run, isInstalled, navigate, appOf } = SE;
  const { COPY, el, own, setText, num, lastLine } = P;

  const BOX = C.LibraryItemBox;
  const SUBSCRIPT = C.LibraryItemBoxSubscript;
  const MC = {
    [C.MCGreen]: 'good',
    [C.MCOrange]: 'mixed',
    [C.MCRed]: 'bad',
  };
  const INCOLL = C.InCollection;
  /* A collection page's section grid (Steam's gridClassName for it) */
  const SECTION_GRID = C.YourCollection;
  const SECTION_HEAD = C.AppGridSectionHeader;

  /*
   * Names under a collection's covers. Steam's section grid is virtualized by its rows' height,
   * the child height (render, layout and its spacers all read the instance's fScaledChildHeight),
   * so a label under each cover needs that height grown or rows land off. Each section grid of a
   * collection page gets its own getter, LABEL_H more than its class's, and is marked
   * data-se-grown (its covers' labels show only then); destroy() takes the getters off.
   */
  const LABEL_H = 60; // --se-cc-label-h, collections.css
  const grownGrids = new Set();

  /*
   * The header's filter (P.filter, collections.js): each grown grid's props are read through an
   * accessor that hands back Steam's with only the kept games among its children (a child's React
   * key is "app_list_<appid>"), so render, layout and the spacers count only those. React's own
   * writes of the props go to the setter; destroy() puts Steam's back.
   */
  const realProps = new WeakMap(); // grid → () => Steam's props
  const appidOfChild = (child) => Number(String(child?.key || '').replace('app_list_', ''));

  function filterProps(grid) {
    let real = grid.props;
    let view = null;
    let viewOf = null;
    let viewVersion = -1;
    realProps.set(grid, () => real);
    Object.defineProperty(grid, 'props', {
      configurable: true,
      get() {
        const keep = P.filter?.keep;
        if (!keep || !Array.isArray(real?.childElements)) return real;
        if (viewOf !== real || viewVersion !== P.filter.version) {
          viewOf = real;
          viewVersion = P.filter.version;
          view = { ...real, childElements: real.childElements.filter((child) => keep.has(appidOfChild(child))) };
        }
        return view;
      },
      set(next) {
        real = next;
      },
    });
  }

  // A new filter: every grown grid drawn again with its games
  function refilter() {
    for (const grid of grownGrids) {
      const g = run(() => grid.m_elGrid.current);
      if (g) relayout(grid, g);
    }
  }

  // The grid's class instance, a few components above its element (Steam's Focusable wraps it twice)
  const gridOf = (el) =>
    SE.fromProps(el, 40, (_, f) =>
      f.stateNode?.m_elGrid && typeof f.stateNode.ComputeLayout === 'function' ? f.stateNode : null
    );

  // Drawn again at its row height, then laid out once that has landed
  function relayout(grid, el) {
    run(() => grid.forceUpdate());
    SE.afterLayout(el, () => run(() => grid.ComputeLayout()));
  }

  function growGrid(el) {
    const grid = gridOf(el);
    if (!grid) return;
    if (!grownGrids.has(grid)) {
      const base = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(grid), 'fScaledChildHeight')?.get;
      if (!base) return;
      Object.defineProperty(grid, 'fScaledChildHeight', {
        configurable: true,
        get: () => base.call(grid) + LABEL_H,
      });
      filterProps(grid);
      grownGrids.add(grid);
      relayout(grid, el);
    }
    SE.mark(el, 'data-se-grown');
    sizeSection(el, grid);
  }

  /*
   * Sections side by side: each of Steam's sections (header, grid, footer; its own grid, which
   * counts its columns from its width) is as wide as its covers, and the list flows them in rows.
   * A section's element has no class of its own: it's the grid's ancestor that starts with a
   * section header.
   */
  const sectionOf = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (n.firstElementChild?.classList.contains(SECTION_HEAD)) return n;
    }
    return null;
  };

  function sizeSection(el, grid) {
    const section = sectionOf(el);
    const list = section?.parentElement;
    if (!list) return;
    const p = grid.props;
    const n = p.childElements?.length || 0;
    const w = n * grid.fScaledChildWidth + Math.max(0, n - 1) * p.gridColumnGap + p.paddingLeft + p.paddingRight;
    SE.mark(list, 'data-se-sections');
    SE.mark(section, 'data-se-section');
    // A section the filter leaves empty goes (collections.css)
    SE.attr(section, 'data-se-empty', n ? null : '');
    // How many games the section holds, beside its name: on the name itself, for CSS attr()
    const name = section.firstElementChild.firstElementChild;
    if (name) SE.mark(name, 'data-se-count', String(n));
    // 2 px over: Steam's column count floors (width + gap) / (cover + gap), so an exact width can drop one
    SE.cssVar(section, '--se-section-w', `${Math.ceil(w) + 2}px`);
  }

  // Every section grid of the page grown; grids Steam has dropped are forgotten
  function growRows(page) {
    for (const grid of grownGrids) {
      if (!run(() => grid.m_elGrid.current?.isConnected)) grownGrids.delete(grid);
    }
    // A class map without the key (a JS-only dev reload keeps the old one) finds nothing
    if (!SECTION_GRID) return;
    for (const el of page.querySelectorAll(`.${SECTION_GRID}`)) growGrid(el);
  }

  function onLabelClick(e) {
    e.stopPropagation();
    navigate(`/library/app/${e.currentTarget.dataset.app}`);
  }

  // The name is a link to the game's page by keyboard too (Tab reaches it after its cover)
  function onLabelKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onLabelClick(e);
  }

  /*
   * A cover's name and line under it: the sort's value in the theme's words (SE.sortLabel: hours,
   * achievements, size, review), else Steam's note for the sort in force, else when it was last
   * played and for how long
   */
  function coverLabel(box, app, sort, drives) {
    const root = box.parentElement;
    const label = own(root, 'se-cc-label', () => {
      const l = el('div', 'se-cc-label');
      l.append(el('div', 'se-cc-name'), el('div', 'se-cc-meta'));
      l.tabIndex = 0;
      l.setAttribute('role', 'link');
      l.addEventListener('click', onLabelClick);
      l.addEventListener('keydown', onLabelKey);
      return l;
    });
    SE.mark(label, 'data-app', String(app.appid));
    SE.mark(label, 'aria-label', app.display_name || '');
    setText(label.firstChild, app.display_name || '');
    const note = root.querySelector(`.${SUBSCRIPT}`);
    const written = SE.sortLabel?.of(sort, app, note, { drives });
    const meta = label.lastChild;
    setText(meta, written?.text || note?.textContent.trim() || lastLine(app) || COPY.never);
    SE.attr(meta, 'data-tone', written?.tone || null);
    // Achievements: a progress line beside the figure, as far along as it says
    SE.attr(meta, 'data-fill', written?.fill ? (written.fill === '100%' ? 'done' : '') : null);
    SE.cssVar(meta, '--se-cc-fill', written?.fill || null);
    const mc = !written && note && [...note.classList].map((c) => MC[c]).find(Boolean);
    SE.attr(meta, 'data-mc', mc || null);
  }

  function decorate(page, games, sort) {
    const drives = sort === SE.sortLabel?.SORT.size ? SE.sortLabel.drives(games.map((g) => g.app)) : 0;
    const friendsOf = new Map(games.map((g) => [g.app.appid, g.friends]));
    // The minority gets the chip: "Installed" when fewer than half are, else "Not installed"
    const markInstalled = games.filter((g) => isInstalled(g.app)).length * 2 < games.length;
    // Filtered to installed or not installed (the header's chips): every cover would say the same
    const stateShown = P.filter?.key !== 'installed' && P.filter?.key !== 'notInstalled';
    growRows(page);
    for (const box of page.querySelectorAll(`.${BOX}.${INCOLL}`)) {
      const app = appOf(box);
      if (!app) continue;
      if (box.closest('[data-se-grown]')) coverLabel(box, app, sort, drives);

      const inst = isInstalled(app);
      const fr = friendsOf.get(app.appid) || 0;
      const badges = own(box, 'se-cc-badges', () => el('div', 'se-cc-badges'));
      const key = `${inst}|${markInstalled}|${stateShown}`;
      if (badges.dataset.key !== key) {
        badges.dataset.key = key;
        badges.textContent = '';
        if (stateShown && markInstalled && inst) {
          badges.appendChild(el('span', 'se-cc-chip', COPY.installed));
        } else if (stateShown && !markInstalled && !inst) {
          badges.appendChild(el('span', 'se-cc-chip', COPY.notInstalled));
        }
      }

      // Friends playing in the other top corner, clear of the state chip
      const friends = own(box, 'se-cc-friends', () => el('div', 'se-cc-friends'));
      if (friends.dataset.key !== String(fr)) {
        friends.dataset.key = String(fr);
        friends.textContent = '';
        if (fr) {
          const d = el('span', 'se-friends-pill');
          d.append(el('i'), el('b', '', num(fr)));
          // The theme's tip, below (rail buttons under the title bar open theirs to the side)
          d.setAttribute('data-se-tip', COPY.friendsSub(fr));
          d.setAttribute('data-se-tip-dir', 'bottom');
          friends.appendChild(d);
        }
      }
    }
  }

  P.grid = {
    decorate,
    refilter,
    // The part's marks and state; it stays registered (the base's destroy() runs this)
    reset() {
      for (const grid of grownGrids) {
        delete grid.fScaledChildHeight;
        const real = realProps.get(grid)?.();
        delete grid.props;
        if (real) grid.props = real;
        const g = run(() => grid.m_elGrid.current);
        if (g) relayout(grid, g);
      }
      grownGrids.clear();
      for (const section of document.querySelectorAll('[data-se-section]')) SE.cssVar(section, '--se-section-w', null);
      document.querySelectorAll('.se-cc-label, .se-cc-badges, .se-cc-friends').forEach((e) => e.remove());
      for (const a of ['data-se-grown', 'data-se-sections', 'data-se-section', 'data-se-count', 'data-se-empty']) {
        document.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a));
      }
    },
    // Before this file runs again: reset, and the old part let go
    destroy() {
      P.grid.reset();
      delete P.grid;
    },
  };
})(window.__se);
