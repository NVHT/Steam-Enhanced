/*
 * Game Details page layout: tags each overview card ([data-se-sec]) and sets its row span
 * (--se-span) so the two-column grid stacks cards without gaps; places the HowLongToBeat card
 * (compat/hltb-for-steam/hltb-for-steam.js) among them.
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { appIdOf, cardPad, drop, own, schedule } = ns;
  const { live } = ns;

  const { C, esc, fromProps, mark, cssVar: setVar, unmark } = SE;

  live.hltb = undefined;

  const CONTAINER = `.${C.ColumnContainer_Container}`;
  const COLUMNS = `:scope > .${C.ColumnContainer}`;
  const RIGHT = `.${C.RightColumn}`;
  const LEFT = `.${C.LeftColumn}`;
  const SEEK = C.SeekTarget;
  const CONTROLLER = `.${C.ControllerSectionBody}, .${C.ControllerSupportSectionHeader}`;
  const HEADING = `.${C.SectionHeader}`;
  const NARROW = 'data-se-gp-narrow';
  const REVIEW_ASK = `.${C.ReviewContainer}`;
  const SUMMARY = `.${C.GamePlaySummaryContainer}`;
  const BODY = `:is(.${C.Body}, .Body)`;
  const RIGHT_CONTROLS = `.${C.RightControls}`;
  const APP_BUTTONS = `.${C.AppButtonsContainer}`;
  const ASSOCIATION = `.${C.ConciseContainer_Container} .${C.Association}`;
  // The info card's own box: InnerContainer (the cover, Description, Stats, Features) and, beside
  // it, Steam's notes about how the game runs (a shortcut's explanation, Steam Play's tool)
  const INFO = `:scope > .${C.AppGameInfoContainer} > .${C.ConciseContainer_Container}`;
  // What the band holds, for a resized element (fit): the info card's pieces, How Long To Beat
  const BAND_PIECE = `.${C.AppGameInfoContainer} > .${C.ConciseContainer_Container}, .se-hltb-card`;
  const NAME = `.${C.ConciseContainer_Name}`;

  const NAMES = new Set([
    'friends',
    'additionalcontent',
    'achievements',
    'notes',
    'cards',
    'dlc',
    'workshop',
    'screenshots',
    'review',
    'activityrollup',
    'activity',
    'community',
  ]);

  const sectionName = (el) =>
    fromProps(el, 6, (p) => (typeof p.name === 'string' && NAMES.has(p.name) ? p.name : null));

  // The levels whose children are the page grid's pieces (layout.css's :where() list)
  const atGridLevel = (p, c, cols) =>
    p === c ||
    (cols && p === cols) ||
    p.classList.contains(C.LeftColumn) ||
    p.classList.contains(C.RightColumn) ||
    p.classList.contains(C.ConciseContainer_Container) ||
    p.classList.contains(C.InnerContainer);

  function tagSections(c) {
    const cols = c.querySelector(COLUMNS);
    // The review prompt and the Post-Game Summary (your entries, summary.js) move under
    // Activity's heading (layout.css): their grid piece (Steam puts both in Spotlights, the prompt
    // before any spotlight) carries the heading, the feed's own steps aside, and the prompt goes
    // first in it
    const box = c.querySelector(REVIEW_ASK);
    let ask = box || c.querySelector(SUMMARY);
    while (ask && ask.parentElement && !atGridLevel(ask.parentElement, c, cols)) ask = ask.parentElement;
    // Not the page itself, nor a section of Steam's that holds it
    if (ask === c || ask?.classList.contains(SEEK)) ask = null;
    for (const old of c.querySelectorAll('[data-se-sec="reviewask"]')) {
      if (old !== ask) {
        unmark(old, 'data-se-sec');
        unmark(old, 'data-se-heading');
      }
    }
    if (ask) mark(ask, 'data-se-sec', 'reviewask');
    const slot = ask && box !== ask ? [...ask.children].find((el) => el.contains(box)) : null;
    for (const old of c.querySelectorAll('[data-se-rv-slot]')) if (old !== slot) unmark(old, 'data-se-rv-slot');
    if (slot) mark(slot, 'data-se-rv-slot');
    if (ask) SE.attr(ask, 'data-se-rv-prompt', slot ? '' : null);
    for (const el of c.querySelector(INFO)?.children || []) {
      if (el !== ask && !el.classList.contains(C.InnerContainer)) mark(el, 'data-se-sec', 'notice');
    }
    if (!cols) return;
    // With the info card shown for a non-Steam game (Steam Cartridges), Steam says the same there and
    // in its own section
    const said = new Set([...c.querySelectorAll(`${INFO} > [data-se-sec="notice"]`)].map((el) => el.textContent.trim()));
    for (const [col, side] of [
      [cols.querySelector(`:scope > ${RIGHT}`), 'right'],
      [cols.querySelector(`:scope > ${LEFT}`), 'left'],
    ]) {
      if (!col) continue;
      for (const el of col.children) {
        if (el === ask) continue;
        const seek = el.classList.contains(SEEK);
        const name = seek
          ? sectionName(el)
          : side === 'left'
            ? 'notice'
            : el.querySelector(CONTROLLER)
              ? 'controller'
              : 'mastersubincluded';
        SE.attr(el, 'data-se-sec', name);
        // Some games get a card Steam renders with nothing in it: it steps out, hairline and all; so
        // does a note said already
        const text = el.textContent.trim();
        const blank = (name === 'notice' && text && said.has(text)) || !(text || el.querySelector('img, video, svg, canvas'));
        SE.attr(el, 'data-se-blank', blank ? '' : null);
      }
    }
    const feed = cols.querySelector('[data-se-sec="activity"]');
    const heading = ask && feed?.querySelector(HEADING)?.textContent.trim();
    SE.attr(ask, 'data-se-heading', heading || null);
    SE.attr(c, 'data-se-rv-ask', heading ? '' : null);
    // A game without achievements (Steam keeps the section, empty): the band's middle takes the
    // room (layout-missing.css)
    SE.attr(c, 'data-se-no-ach', cols.querySelector('[data-se-sec="achievements"]')?.firstElementChild ? null : '');
    // A non-Steam game's info card (a plugin's, Steam Cartridges) can hold its cover alone
    // ("alone": nothing beside it in the band either); one without art is Steam's title on a
    // plain ground
    const info = c.querySelector(`${INFO} > .${C.InnerContainer}`);
    const bare = info?.childElementCount === 1;
    const alone = bare && c.hasAttribute('data-se-no-ach') && !c.querySelector(':scope > .se-hltb-card');
    SE.attr(c, 'data-se-bare', bare ? (alone ? 'alone' : '') : null);
    SE.attr(c, 'data-se-no-cover', alone && info.textContent.trim() ? '' : null);
    // A short side card whose partner is missing takes the column's whole width (layout.css); on a
    // narrow page (layout-narrow.css), or with the side cards on the left
    // (options/library/side-cards-left.css: a column too narrow for two), every card does
    const whole = c.hasAttribute(NARROW) || SE.settings?.get('side-cards') === 'left';
    for (const [a, b] of PAIRS) {
      const one = cols.querySelector(`[data-se-sec="${a}"]`);
      const two = cols.querySelector(`[data-se-sec="${b}"]`);
      for (const el of [one, two]) SE.attr(el, 'data-se-solo', one && two && !whole ? null : '');
    }
  }

  /*
   * The short side cards that share a row, each in half the side cards' column (layout.css). A
   * pair takes the taller one's span, so both halves end together and nothing packs into a gap,
   * and its height (--se-pair-h) for the divider between them.
   */
  const PAIRS = [
    ['controller', 'notes'],
    ['additionalcontent', 'workshop'],
  ];
  const PARTNER = new Map(PAIRS.flatMap(([a, b]) => [[a, b], [b, a]]));
  const spanOf = (h) => String(h > 0 ? Math.ceil((h + GAP) / ROW) : 1);

  // The pair partner of a side card sharing its row, if both are there
  function partnerOf(el) {
    const other = PARTNER.get(el.dataset.seSec);
    if (!other || el.hasAttribute('data-se-solo')) return null;
    return el.parentElement?.querySelector(`:scope > [data-se-sec="${other}"]`) || null;
  }

  const ROW = 1;
  const GAP = 16;
  live.sizer = undefined;
  const sized = new Set();

  function pieces(c) {
    const out = [];
    for (const el of c.querySelector(INFO)?.children || []) {
      if (el.classList.contains(C.InnerContainer)) out.push(...el.children);
      else out.push(el);
    }
    const cols = c.querySelector(COLUMNS);
    if (cols) {
      for (const el of cols.children) {
        if (el.matches(`${RIGHT}, ${LEFT}`)) out.push(...el.children);
        else out.push(el);
      }
    }
    out.push(...c.querySelectorAll(':scope > :is(.se-hltb-card, .se-news)'));
    return out;
  }

  /*
   * The play bar's height while it shows (--se-bar-h), which it keeps once Steam hides it for the
   * compact bar (play-bar.css)
   */
  function keepBarHeight({ target, borderBoxSize }) {
    const bar = target.classList;
    if (!bar.contains(C.InPage) || bar.contains(C.HidePlayBar)) return;
    const h = borderBoxSize?.[0]?.blockSize;
    if (h) setVar(target, '--se-bar-h', `${h}px`); // 0: the page left mounted, hidden
  }

  /*
   * Each piece's span from its own height, written in the ResizeObserver's callback: it runs
   * after layout and before paint, so the span lands in the frame the piece first shows (a frame
   * later, a new card flashed on one row over the others). Per piece, on whichever page it is:
   * Steam keeps the page you left mounted (hidden), and the first page in the window isn't always
   * the one shown. Sizes change only through the observer (it reports each piece once on observe).
   */
  function fit(entries) {
    // The band is measured only when what resized can move it: its own pieces, How Long To Beat,
    // or a frame (the scroll box, the hero, the play bar); none: refitBand. The feed's cards below
    // resize all through a scroll, and a read each time cost ~15 ms/s
    const moved = !entries.length || entries.some((e) => frames.has(e.target) || e.target.closest(BAND_PIECE));
    writeBands(moved ? bandReads() : []);
    fitPieces(entries);
  }

  function fitPieces(entries) {
    for (const entry of entries) {
      if (frames.has(entry.target)) {
        keepBarHeight(entry);
        continue;
      }
      const el = entry.target;
      el.__seH = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
      const mate = partnerOf(el);
      if (mate?.__seH === undefined) {
        setVar(el, '--se-span', spanOf(el.__seH));
        continue;
      }
      const tall = Math.max(el.__seH, mate.__seH);
      const span = spanOf(tall);
      // --se-pair-h: the divider between the halves runs the taller one's height (layout.css)
      for (const half of [el, mate]) {
        setVar(half, '--se-span', span);
        setVar(half, '--se-pair-h', `${Math.ceil(tall)}px`);
      }
    }
  }

  function writeBands(bands) {
    let changed = false;
    for (const [c, h, gap] of bands) {
      const narrow = !gap;
      if (live.bandH.get(c) === h && c.__seBandGap === gap) continue;
      changed ||= live.bandH.get(c) !== h || narrow !== c.hasAttribute(NARROW);
      live.bandH.set(c, h);
      SE.attr(c, NARROW, narrow ? '' : null);
      c.__seBandGap = gap;
      for (const [name, v] of [['--se-gp-band', h], ['--se-gp-gap', gap]]) setVar(c, name, narrow ? null : `${v}px`);
    }
    // The achievements' icons are sized to the band's height (achievements.js)
    if (changed) schedule();
  }

  /*
   * The band under the hero fills the first screen: its height (--se-gp-band, layout.css) is the
   * room from its top to the page's scroll box foot, less the band's foot margin, so what follows
   * (Friends, the news…) starts just past the window's foot. Read in the observer's callback (after
   * layout) before any write; the band's top is the cover's (the info card's first piece, row 3).
   * The middle's spare height goes above How Long To Beat (--se-gp-gap). The scroll
   * box is observed too, for a window resized in height, with the hero and the play bar over the band. A room shorter than the middle's pieces
   * gives way to them, or to BAND_LEAST, so the band then runs past the window's foot: an ultrawide
   * window's hero alone takes the first screen. Nor does it outgrow the page's width (a tall
   * window's): its cover, as wide as two thirds of it, squeezed the columns. A page too narrow for
   * them all is marked (layout-narrow.css) and its band left alone: no properties, gap 0.
   */
  const BAND_FOOT = 32; // --se-space-6, the band's foot margin
  const CARD_GAP = 16; // --se-space-4, the same with its pieces in cards (sections-cards.css)
  const BAND_LEAST = 360; // the achievements' heading, banner, recent unlocks and a row of icons
  const BAND_MOST = 0.3; // of the page's width: a cover a fifth of it
  const NARROW_W = 1500; // under this the band's columns don't fit
  const NARROW_ACH = 560; // the achievements' height then (layout-narrow.css)
  const BAND_GAP = 24; // --se-space-5, the least gap above How Long To Beat
  const TOP_GAPS = 24 + 16; // under the facts (--se-space-5) and the description (--se-space-4)
  const MORE_GAP = 16; // under the features, with more facts after them (--se-space-4, facts.js)
  live.bandH = new WeakMap();
  const frames = new Set(); // what the band's place hangs on, not pieces: the scroll box, the hero, the play bar
  /*
   * The scroll box moved without a change of size: back from the Store or Community, Steam shows the
   * Library at the window's top for a moment, then under the title bar, and the band kept the 48 px
   * more it had measured. Its foot goes past the window's then, which this sees.
   */
  live.boxSight = undefined;
  const sights = new Set();
  function watchPlace(box) {
    if (sights.has(box)) return;
    live.boxSight ??= new IntersectionObserver(() => fit([]), { threshold: [0, 0.9, 0.95, 0.98, 1] });
    sights.add(box);
    live.boxSight.observe(box);
  }
  const scrollerOf = new WeakMap();

  function findScroller(c) {
    if (scrollerOf.has(c)) return scrollerOf.get(c);
    let box = c.parentElement;
    while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    scrollerOf.set(c, box || null);
    return box || null;
  }

  function bandReads() {
    const out = [];
    live.bandStale = false;
    for (const c of sizedContainers) {
      const first = c.isConnected && c.querySelector(`${INFO} > .${C.InnerContainer}`)?.firstElementChild;
      const box = first && scrollerOf.get(c);
      if (!box) continue;
      // Measured only at the page's top: scrolled past the play bar, Steam swaps it for its compact
      // bar, and what's above the band can change height then (a bar whose height isn't known yet,
      // keepBarHeight), so a read grew the band (and the cover with it) by that much, kept once
      // back at the top. The last read stands meanwhile.
      const width = box.clientWidth;
      if (!width) continue; // the page left mounted, hidden
      if (width < NARROW_W) {
        c.__seBandBox = '';
        out.push([c, NARROW_ACH, 0]);
        continue;
      }
      const size = `${width}x${box.clientHeight}`;
      const scrolled = box.scrollTop > 0 && live.bandH.has(c);
      if (scrolled) {
        // Measured again once a scroll settles at the top (page.js, refitBand). A window resized
        // while scrolled can't keep the band of its old size (its columns ran over what follows):
        // until then it is as tall as its pieces need, and follows them (__seBandOwn)
        live.bandStale = true;
        if (c.__seBandBox === size && !c.__seBandOwn) continue;
      }
      c.__seBandBox = size;
      c.__seBandOwn = scrolled;
      const at = first.getBoundingClientRect();
      if (!at.height && !at.width) continue; // the page left mounted, hidden
      const frame = box.getBoundingClientRect();
      // The band's top as if the page were at its top, and the foot of what shows: the box's,
      // within the window
      const top = at.top + box.scrollTop;
      const foot = Math.min(frame.top + box.clientHeight, innerHeight);
      const h = scrolled ? 0 : Math.min(Math.round(foot - top - (cardPad() ? CARD_GAP : BAND_FOOT)), Math.round(width * BAND_MOST));
      // The middle's pieces (the facts, description, features, more facts, How Long To Beat): the room their
      // own heights and the top block's fixed gaps leave goes above How Long To Beat, so it ends at
      // the band's foot (heights only: the gap doesn't change them, so a second read gives the same)
      // Only pieces in the band: Steam puts more in the info card that lands under it (its Steam
      // Deck compatibility bar)
      let content = 0;
      const hltb = c.querySelector(':scope > .se-hltb-card');
      const hr = hltb?.getBoundingClientRect();
      const hltbH = hr && hr.top < at.bottom - 1 ? hr.height : 0;
      for (const el of first.parentElement.children) {
        if (el === first) continue;
        const r = el.getBoundingClientRect();
        if (r.top < at.bottom - 1) content += r.height;
      }
      content += hltbH;
      const more = first.parentElement.querySelector(':scope > .se-gp-facts') ? MORE_GAP : 0;
      // Never shorter than the middle needs: in a smaller window (1080p) its text took more than
      // the room, the grid grew to hold it, and the cover (its width) and the
      // achievements, sized to the room, came out stretched or with an empty stretch under them
      // In a card (Section style: Cards) the gap holds its foot's padding and the room to the next
      const least = Math.max(BAND_GAP, cardPad());
      // How Long To Beat runs under the achievements too: their least room is over it
      const band = Math.max(h, BAND_LEAST + cardPad() + hltbH, Math.ceil(content + TOP_GAPS + more + least));
      const gap = Math.max(least, Math.floor(band - content - TOP_GAPS - more));
      out.push([c, band, gap]);
    }
    return out;
  }

  const sizedContainers = new Set();

  function placeSpans(c) {
    live.sizer ??= new ResizeObserver(fit);
    for (const el of sized) {
      if (!el.isConnected) {
        live.sizer.unobserve(el);
        sized.delete(el);
        frames.delete(el);
      }
    }
    for (const el of sizedContainers) {
      if (!el.isConnected) sizedContainers.delete(el);
    }
    const box = findScroller(c);
    const above = [
      c.closest(`.${C.AppDetailsMain}`)?.querySelector(`.${C.AppDetailsOverviewPanel_Header}`),
      ...c.querySelectorAll(`:scope > .${C.InPage}, :scope > .${C.LinksSection}`),
    ];
    for (const el of sights) {
      if (el.isConnected) continue;
      live.boxSight.unobserve(el);
      sights.delete(el);
    }
    if (box) watchPlace(box);
    const around = [box, ...above].filter(Boolean);
    for (const el of around) frames.add(el);
    const watch = [...pieces(c), ...around];
    sizedContainers.add(c);
    for (const el of watch) {
      if (!sized.has(el)) {
        sized.add(el);
        live.sizer.observe(el);
      }
    }
  }

  /*
   * `sync`: run in the task Steam adds a piece (main.js's placer), where the spans must land before
   * it paints; How Long To Beat waits for the regular pass then (the band is held while it builds,
   * page-reveal.js, so a frame later never shows).
   */
  function layout({ sync = false } = {}) {
    for (const c of document.querySelectorAll(CONTAINER)) {
      if (!c.querySelector(COLUMNS)) continue;
      // Each a row of its own in the profiler (SE.perfStep)
      const steps = [['tag sections', tagSections], ['hltb', sync ? null : live.hltb?.place], ['spans', placeSpans]];
      for (const [name, step] of steps) {
        try {
          if (step) SE.perfStep(name, () => step(c));
        } catch { /* one step failing (Steam's markup changed) leaves the others running */ }
      }
    }
  }

  function attachHltb() {
    const integration = window.__seHltbParts;
    if (!integration) return;
    live.hltb?.destroy();
    live.hltb = integration.createCard({
      C,
      esc,
      mark,
      unmark,
      fromProps,
      appIdOf,
      appStore: SE.appStore,
      own,
      drop,
      schedule,
    });
    schedule();
  }

  Object.assign(ns, {
    APP_BUTTONS, ASSOCIATION, BODY, CONTAINER, HEADING, NAME, RIGHT_CONTROLS, SEEK, attachHltb,
    layout, sized,
    // The band measured again (page.js, a scroll settled at the top after a read was skipped)
    refitBand: () => fit([]),
    // destroy(): the band's boxes go with the spans
    clearFold() {
      frames.clear();
      sights.clear();
      sizedContainers.clear();
      live.bandH = new WeakMap();
    },
  });
})(window.__se);
