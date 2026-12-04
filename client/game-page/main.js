/*
 * Game Details page layout and component controller.
 *
 * - Tags each overview section with `data-se-sec` and computes `--se-span` row
 *   spans so the two-column CSS Grid stacks cards independently without gaps.
 * - Expands fixed-width achievement icon rows to fill card width, attaches rich
 *   unlock tooltips, and sets `--se-pct` for the summary's progress bar.
 * - Adds avatar stacks and status rings to the "Friends Who Play" card.
 * - Renders a complete DLC grid from `details.vecDLC`, tags Trading Card badge
 *   states, draws the activity feed's screenshots as a grid, tidies its entries
 *   (feed-groups.js) and gives it a right-click menu (feed-tools.js).
 *
 * Plain scripts, listed part by part in client/loader.js and run in this order, sharing
 * window.__seGamePageParts (values parts reassign live on its `live`): util.js
 * (shared helpers), achievements.js, layout.js, facts.js, friends.js, activity.js, feed-groups.js,
 * news.js, feed-tools.js, shot-viewer.js, cards.js, page.js, summary.js, play-bar.js, play-bar-links.js, play-button.js,
 * page-reveal.js, logo-free.js, game-name.js, game-hero.js, game-colour.js, backdrop.js, and this one, main.js, which runs every part's
 * steps in one pass per frame and undoes them all in destroy().
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const {
    achRows, attachHltb, banners, cancelPass, clearFreeLogos, CONTAINER, layout, LEFT_CARDS, LINKED,
    LOGO_CROP, placeFreeLogos,
    onAnyScroll, onCommentPill, onEmoClick, onLogoLoad, onResizeTop, ownClasses, placeAchBanner,
    placeAchFeatured, placeAchIcons, placeAchRings, placeBadge, placeDlcAll, placeEmoDot, placeBackdrop, placeGameColour,
    onFriendsSignIn, onRowPage, placeEmptyFeed, placeFacts, placeFeedAchAll, placeFeedEvents, placeFeedGroups, placeNews, placeFeedShots, placeFeedVideos, placeFriends,
    placeGameHero, placeGameName,
    placeHeadingLinks, placeLinks, onFeedMenu, sizeStatOpen, stopFeedTools,
    placeHideCommunity, placeLabels, placeLeftCards, placeMoreNames, placePostBox, onPostFocus, onPostKey, onPostPress,
    placePlayAction, placePlayBarIcons, placeRatings, placeReviewPrompt, placeShortcutStats, placeSummary, clearSummary,
    placePlayButton, placeReveal, placeStatKinds, placeStatus, onRevealLoad, stopReveal,
    RIGHT_CONTROLS, clearFold, schedule, setPass, sized, sizeLogos, stopLogos, tipHosts, unbindTips,
  } = ns;
  const { live } = ns;

  const { C } = SE;

  window.__seGamePage?.destroy();

  let observer;
  let placer; // the cards placed as Steam inserts them (layout), ahead of the throttled pass
  let offSettings; // a setting change (Rarity tiers) redraws the page's parts

  /*
   * [step, sections]: a step with sections runs only while one of those cards is on the page
   * (or it still holds nodes to clean up). One query lists the cards for the whole pass.
   */
  const FEED = ['activity'];
  const STEPS = [
    [sizeLogos],
    [placeFreeLogos],
    [placeGameName],
    [layout],
    [placeFacts],
    [placeAchRings],
    [placeAchBanner, ['achievements'], () => banners.size],
    [placeAchIcons, ['achievements'], () => achRows.size],
    [placeAchFeatured, ['activity'], () => tipHosts.size],
    [placeHeadingLinks, LINKED],
    [placeFriends, ['friends']],
    [placeLeftCards, LEFT_CARDS],
    [placeDlcAll, ['dlc']],
    [placeBadge, ['cards']],
    [placeHideCommunity],
    [placeEmoDot, FEED],
    [placeRatings],
    [placeFeedAchAll, FEED],
    [placeFeedShots, FEED],
    [placeFeedVideos, FEED],
    [placeFeedEvents, FEED],
    [placeFeedGroups, FEED],
    [placeNews, FEED],
    [placePostBox, FEED],
    [placeEmptyFeed, FEED],
    [placeReviewPrompt],
    [placeSummary],
    [placePlayBarIcons],
    [placeLinks],
    [placePlayAction],
    [placeStatKinds],
    [placeShortcutStats],
    [placeStatus],
    [placePlayButton],
    [placeMoreNames],
    [placeLabels],
    [placeGameColour],
    [placeBackdrop],
    [placeReveal],
    [placeGameHero], // after the art's hold, which it waits for
  ];

  const ON_PAGE = `.${C.AppDetailsMain}, ${CONTAINER}, ${RIGHT_CONTROLS}`;
  let wasOnPage = true;

  function run(step) {
    try {
      step();
    } catch { /* one step failing (Steam's markup changed) leaves the others running */ }
  }

  function update() {
    cancelPass();
    const onPage = Boolean(document.querySelector(ON_PAGE));
    const cleanup = wasOnPage;
    wasOnPage = onPage;
    if (!onPage && !cleanup) return;
    let present = null;
    for (const [step, secs, holds] of STEPS) {
      if (secs && onPage) {
        if (!present) {
          present = new Set();
          for (const el of document.querySelectorAll('[data-se-sec]')) present.add(el.dataset.seSec);
        }
        if (!secs.some((k) => present.has(k)) && !holds?.()) continue;
      }
      run(step);
    }
  }



  function start() {
    addEventListener('se-hltb-ready', attachHltb);
    attachHltb();
    // Our own popups live in <body>: showing one must not trigger a pass.
    observer = SE.watch(update, {
      attributes: ['class'],
      throttle: 50,
      ignore: SE.inside(`${SE.SIDE}, .se-ach-tip, .se-tip-label, .se-sv`),
    });
    // A card Steam adds (a page building in stages: DLC, achievements, the feed) is tagged and
    // measured in the same task, before it paints: through the throttled pass it showed a frame
    // or more on one grid row, over the others. Only childList inside the game pages' holder.
    // The links go into the bar in that task too: Steam's row under it otherwise showed a frame.
    // So do the page's holds (page-reveal.js): the play bar showed a frame before its own; and a
    // logo-less game's name, over Steam's.
    placer = SE.watch(() => {
      layout({ sync: true });
      placeLinks();
      placeGameName();
      placeReveal();
    }, { sync: true, scope: `.${C.AppDetailsTransitionGroup}` });
    document.addEventListener('load', onLogoLoad, true);
    document.addEventListener('error', onLogoLoad, true);
    document.addEventListener('load', onRevealLoad, true);
    document.addEventListener('error', onRevealLoad, true);
    document.addEventListener('click', onEmoClick, true);
    document.addEventListener('focusin', onPostFocus, true);
    document.addEventListener('pointerdown', onPostPress, true);
    document.addEventListener('keydown', onPostKey, true);
    document.addEventListener('click', onCommentPill, true);
    document.addEventListener('click', onRowPage, true);
    document.addEventListener('click', onFriendsSignIn, true);
    document.addEventListener('contextmenu', onFeedMenu, true);
    document.addEventListener('click', sizeStatOpen, true);
    document.addEventListener('keydown', sizeStatOpen, true);
    document.addEventListener('scroll', onAnyScroll, { capture: true, passive: true });
    addEventListener('resize', onResizeTop);
    offSettings = SE.settings?.on(schedule);
    schedule();
  }

  const ATTRS = [
    'data-se-sec',
    'data-se-count',
    'data-se-replaced',
    'data-se-tier',
    'data-se-tier-locked',
    'data-se-ach-merged',
    'data-se-ach-foot',
    'data-se-ach-done',
    'data-se-ach-ready',
    'data-se-no-ach',
    'data-se-bare',
    'data-se-no-cover',
    'data-se-cover-hero',
    'data-se-quick',
    'data-se-gp-narrow',
    'data-se-kind',
    'data-se-feed-list',
    'data-se-actor',
    'data-se-mine',
    'data-se-run',
    'data-se-this-game',
    'data-se-clamp',
    'data-se-comments',
    'data-se-post',
    'data-se-row',
    'data-se-ach-rank',
    'data-se-ach-cut',
    'data-se-feed-tier',
    'data-se-secret',
    'data-se-day-name',
    'data-se-in-news',
    'data-se-news-day',
    'data-se-solo',
    'data-se-video',
    'data-se-blank',
    'data-se-pgs',
    'data-se-end-sum',
    'data-se-rv-prompt',
    'data-se-pgs-list',
    'data-se-pgs-wrap',
    'data-se-pgs-kind',
    'data-se-pgs-first',
    'data-se-has-link',
    'data-se-icon',
    'data-se-links',
    'data-se-stat',
    'data-se-status',
    'data-se-action',
    'data-se-pb-tone',
    'data-se-pb-icon',
    'data-se-pb-still',
    'data-se-pb-ring',
    'data-se-pb-said',
    'data-se-info-room',
    'data-se-info-late',
    'data-se-art-wait',
    'data-se-logo-wait',
    'data-se-gp-wait',
    'data-se-bar-wait',
    'data-se-loading',
    'data-se-label',
    'data-se-logo-editing',
    'data-se-hidden',
    'data-se-cgrid',
    'data-se-textbtn',
    'data-se-btnwrap',
    'data-se-badge',
    'data-se-emo-dot',
    'data-se-empty',
    'data-se-shots',
    'data-se-fr',
    'data-se-fr-tab',
    'data-se-fr-cut',
    'data-se-fr-pic',
    'data-se-fr-av',
    'data-se-fr-status',
    'data-se-fr-state',
    'data-se-fr-grid',
    'data-se-fr-wrap',
    'data-se-fr-avwrap',
    'data-se-rv-text',
    'data-se-rv-ask',
    'data-se-rv-slot',
    'data-se-heading',
    'data-se-rv-btn',
    'data-se-rv-write',
    'data-se-rate-bar',
    'data-se-rate',
    'data-se-rated',
    'data-se-rate-icon',
    'data-se-rate-count',
    'data-se-rate-zero',
    'data-se-rate-float',
    'data-se-reply',
    'data-se-top-host',
  ];

  window.__seGamePage = {
    destroy() {
      stopLogos();
      clearFreeLogos();
      document.removeEventListener('load', onLogoLoad, true);
      document.removeEventListener('error', onLogoLoad, true);
      document.removeEventListener('load', onRevealLoad, true);
      document.removeEventListener('error', onRevealLoad, true);
      stopReveal();
      clearSummary();
      document.querySelectorAll(`[style*="${LOGO_CROP}"]`).forEach(img => img.style.removeProperty(LOGO_CROP));
      removeEventListener('se-hltb-ready', attachHltb);
      live.hltb?.destroy();
      observer?.disconnect();
      placer?.disconnect();
      offSettings?.();
      live.sizer?.disconnect();
      live.boxSight?.disconnect();
      live.achSizer?.disconnect();
      live.topSizer?.disconnect();
      live.iconSizer?.disconnect();
      live.newsIOs?.forEach((io) => io.disconnect());
      live.newsIOs?.clear();
      live.dlcSizer?.disconnect();
      live.rowSizer?.disconnect();
      if (live.muteAll) document.removeEventListener('pointerout', live.muteAll, true);
      unbindTips();
      live.linksMenu?.release();
      live.linksMenu = undefined;
      live.collMenu?.release();
      live.collMenu = undefined;
      live.linkTips?.destroy();
      live.linkTips = undefined;
      clearTimeout(live.loadingLook);
      live.namesMenu?.release();
      live.namesMenu = undefined;
      live.pbTips?.destroy();
      live.pbTips = undefined;
      document.querySelectorAll('[style*="--se-pb-at"]').forEach((el) => el.style.removeProperty('--se-pb-at'));
      live.gameColour?.stop();
      live.backdrop?.stop();
      live.frShapes = new WeakMap(); // the marks go below: friends.js marks every avatar again
      cancelPass();
      clearTimeout(live.scrollTimer);
      live.layoutWaits.forEach((wait) => wait.cancel());
      live.layoutWaits.clear();
      live.achWaits?.forEach(([, timer]) => clearTimeout(timer));
      live.achWaits?.clear();
      live.achRun = null;
      cancelAnimationFrame(live.resizeFrame);
      clearTimeout(live.shotRetry);
      document.removeEventListener('click', onEmoClick, true);
      document.removeEventListener('focusin', onPostFocus, true);
      document.removeEventListener('pointerdown', onPostPress, true);
      document.removeEventListener('keydown', onPostKey, true);
      document.removeEventListener('click', onCommentPill, true);
      document.removeEventListener('click', onRowPage, true);
      document.removeEventListener('click', onFriendsSignIn, true);
      document.removeEventListener('contextmenu', onFeedMenu, true);
      document.removeEventListener('click', sizeStatOpen, true);
      document.removeEventListener('keydown', sizeStatOpen, true);
      document.querySelectorAll('[data-se-stat="size"]').forEach((el) => {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
      });
      stopFeedTools();
      ns.closeShotViewer?.();
      live.feedTips?.destroy();
      live.feedTips = undefined;
      document.removeEventListener('scroll', onAnyScroll, { capture: true });
      removeEventListener('resize', onResizeTop);
      document.querySelectorAll('[style*="--se-scroll"]').forEach((el) => {
        el.style.removeProperty('--se-scroll');
        el.style.removeProperty('--se-top-x');
        el.style.removeProperty('--se-top-y');
      });
      document.querySelectorAll([...ownClasses].map((c) => `.${c}`).join(', ')).forEach((el) => el.remove());
      // Only the game page's own marks: several names (data-se-icon, data-se-action, data-se-label…)
      // are other features' too, the rail's and the title bar's among them
      const marked = ATTRS.map((name) => `[${name}]`).join(', ');
      for (const page of document.querySelectorAll(ON_PAGE)) {
        for (const el of [page, ...page.querySelectorAll(marked)]) {
          for (const name of ATTRS) el.removeAttribute(name);
        }
      }
      document.querySelectorAll('.se-assoc-collapsed').forEach((el) => el.classList.remove('se-assoc-collapsed'));
      document.querySelectorAll('[style*="--se-span"]').forEach((el) => el.style.removeProperty('--se-span'));
      document.querySelectorAll('[style*="--se-bar-h"]').forEach((el) => el.style.removeProperty('--se-bar-h'));
      document.querySelectorAll('[style*="--se-pair-h"]').forEach((el) => el.style.removeProperty('--se-pair-h'));
      document.querySelectorAll('[style*="--se-row-w"]').forEach((el) => {
        el.style.removeProperty('--se-row-w');
        el.style.removeProperty('--se-row-zoom');
      });
      sized.clear();
      clearFold();
      document.querySelectorAll('[style*="--se-gp-band"]').forEach((el) => {
        el.style.removeProperty('--se-gp-band');
        el.style.removeProperty('--se-gp-gap');
      });
      document.querySelectorAll('[style*="--se-pct"]').forEach((el) => el.style.removeProperty('--se-pct'));
      // A shared video's preview back to Steam's picture alone (activity.js placeFeedVideos)
      document.querySelectorAll('[style*="i.ytimg.com"]').forEach((el) => {
        if (el.__seSteamBg !== undefined) el.style.backgroundImage = el.__seSteamBg;
      });
      removeEventListener('DOMContentLoaded', start);
      delete window.__seGamePage;
    },
  };

  setPass(update);

  if (document.body) {
    start();
  } else {
    addEventListener('DOMContentLoaded', start, { once: true });
  }
})(window.__se);
