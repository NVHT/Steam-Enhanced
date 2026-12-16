/*
 * The theme's settings schema, continued from settings-schema.js: the Library, Friends, Collections,
 * Toasts, Overlay, Web pages, Millennium and Developer tabs.
 */
((SE) => {
  const parts = window.__seSettingsSchemaParts;
  if (!parts) return;
  const { opt, ON, off } = parts;
  const { t } = SE;

  // The overlay's cards, by their key in client/overlay/overlay-cards.js CARD_KEYS: Cards and Your choice
  const OVERLAY_CARDS = () => [
    opt('overview', t('Game Overview')), opt('achievements', t('Achievements')), opt('notes', t('Notes')), opt('clock', t('Clock')),
    opt('guides', t('Guides')), opt('discussions', t('Discussions')), opt('workshop', t('Workshop')), opt('dlc', t('DLC')),
    opt('media', t('Media')), opt('friends', t('Friends')), opt('controller', t('Controller')), opt('recording', t('Game Recording')),
  ];

  parts.add([
    {
      key: 'game-sections', section: 'Game page', tab: 'Library', label: t('Game page sections'), type: 'multi',
      hint: t("The sections a game's page shows; the rest go."),
      // client/game-page/layout.js tags each section; the cover and the info card, the band's anchor and
      // its pieces, aren't tagged: it marks the page instead (data-se-gp-off, layout-missing.css)
      hide: '[data-se-sec="%"]',
      values: [
        opt('cover', t('Cover')), opt('info', t('Info card')), opt('hltb', t('How Long To Beat')),
        opt('achievements', t('Achievements')), opt('friends', t('Friends who play')), opt('news', t('News')), opt('reviewask', t('Post-game summary')), opt('activity', t('Activity')),
        opt('screenshots', t('Screenshots')), opt('cards', t('Trading cards')), opt('dlc', t('DLC')), opt('additionalcontent', t('Additional content')), opt('controller', t('Controller')),
        opt('workshop', t('Workshop')), opt('review', t('My review')), opt('notes', t('Notes')),
        opt('notice', t('Notices')),
      ],
    },
    {
      key: 'play-bar-style', section: 'Game page', tab: 'Library', label: t('Play bar'),
      hint: t('Play, the stats and the buttons under the logo: in a frosted card, or open on the art.'),
      values: [opt('open', t('Open [state]'), 'options/library/play-bar-open.css'), opt('card', t('Card'))],
      def: 'card',
    },
    {
      key: 'play-button', section: 'Game page', tab: 'Library', label: t('Play button'),
      hint: t("The main button's face, on a game page and Home: solid in its state's colour, or a faint tint of it."),
      values: [opt('solid', t('Solid')), opt('tint', t('Tint'), 'options/library/play-button-tint.css')],
      def: 'solid',
    },
    {
      key: 'section-style', section: 'Game page', tab: 'Library', label: t('Section style'),
      hint: t("A game page's sections: open on the page with thin lines between, or each in a card."),
      values: [opt('open', t('Open [state]')), opt('cards', t('Cards'), 'options/library/sections-cards.css')],
      def: 'cards',
    },
    {
      key: 'side-cards', section: 'Game page', tab: 'Library', label: t('Side cards'),
      hint: t('Under the cover and description: Friends who play, your review, Notes and the other short cards on the right of News and Activity, or on the left.'),
      values: [opt('right', t('Right')), opt('left', t('Left'), 'options/library/side-cards-left.css')],
      def: 'left',
    },
    {
      key: 'rarity-tiers', section: 'Game page', tab: 'Library', label: t('Rarity tiers'),
      hint: t('Achievements grouped by rarity (Legendary to Common). Still: no twinkling, in toasts too; Off shows the plain % of players.'),
      values: [opt('on', t('On')), opt('still', t('Still'), 'options/library/rarity-tiers-still.css'), opt('off', t('Off'))],
    },
    {
      key: 'ach-rows', section: 'Game page', tab: 'Library', label: t('Achievement rows'),
      hint: t("Rows of icons in the achievements card; more rows, smaller icons. The rest are behind +N."),
      values: [opt('1', '1'), opt('2', '2'), opt('3', '3')],
      def: '3',
    },
    {
      key: 'ach-groups', section: 'Game page', tab: 'Library', label: t('Group achievements'),
      hint: t("On a game's Achievements page: by the base game and each DLC, or by rarity tier, each group with its count and progress. Off keeps Steam's list; so does comparing with a friend."),
      values: [opt('off', t('Off')), opt('dlc', t('Game and DLC')), opt('tier', t('Rarity'))],
    },
    {
      key: 'ach-hidden', section: 'Game page', tab: 'Library', label: t('Reveal hidden achievements'),
      hint: t("Hidden achievements show their names and descriptions before you unlock them: on a game's page, its activity and its Achievements page."),
      values: [opt('on', t('On')), opt('off', t('Off'))],
      def: 'off',
    },
    {
      key: 'logo-place', section: 'Game page', tab: 'Library', label: t('Logo place'),
      hint: t("Centred near the art's foot; where Steam puts it (Move and size the logo, in the art's right-click menu); or Free, anywhere over the art (Move the logo, in the same menu)."),
      values: [
        opt('centred', t('Centred'), 'options/library/logo-centred.css'), opt('steam', t("Steam's")),
        opt('free', t('Free [placement]'), 'options/library/logo-free.css', 'Free'),
      ],
    },
    {
      key: 'downloads-style', section: 'Downloads', tab: 'Library', label: t('Panel style'),
      hint: t('The Downloads page\'s queue, speed figures and graph: each in a card, or open on the page with a thin line over it.'),
      values: [opt('open', t('Open [state]'), 'options/library/downloads-open.css'), opt('cards', t('Cards'))],
      def: 'cards',
    },
    {
      key: 'game-list-icons', section: 'Game list', tab: 'Library', label: t('Game icons'),
      hint: t("Each game's small icon before its name in the list."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/library/game-icons-off.css')],
    },
    {
      // client/friends/dock/dock.js (data-se-store-list)
      key: 'game-list-store', section: 'Game list', tab: 'Library', label: t('Beside the Store'),
      hint: t('The game list beside Store pages. Off: the Store takes the whole window, as in Steam.'),
      values: [opt('on', t('On')), opt('off', t('Off'))],
    },
    {
      key: 'game-list-community', section: 'Game list', tab: 'Library', label: t('Beside Community'),
      hint: t('The game list beside Community pages and profiles. Off: they take the whole window, as in Steam.'),
      values: [opt('on', t('On')), opt('off', t('Off'))],
    },
    {
      key: 'game-list-downloads', section: 'Game list', tab: 'Library', label: t('Beside Downloads'),
      hint: t('The game list beside the Downloads page. Off: Downloads takes the whole window, as in Steam.'),
      values: [opt('on', t('On')), opt('off', t('Off'))], // client/downloads/page/pass.js
    },
    {
      key: 'cover-chips', section: 'Covers', tab: 'Library', label: t('Status chips'),
      hint: t("A chip in each cover's corner: ready to play, not installed, or updating. Off hides Steam's Play and Install buttons too."),
      // client/library/cover-state.js draws them
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/library/cover-chips-off.css')],
    },
    {
      key: 'cover-chips-show', section: 'Covers', requires: [['cover-chips', 'on']], tab: 'Library', label: t('Show chips'),
      hint: t("On hover: a cover's chip shows only while you point at it; a download's always shows."),
      values: [opt('hover', t('On hover'), 'options/library/cover-chips-hover.css'), opt('always', t('Always'))],
    },
    {
      key: 'cover-friends', section: 'Covers', tab: 'Library', label: t('Friends playing'),
      hint: t("Friends in the game, as faces or a count in a cover's corner. Its hover card still lists them."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/library/cover-friends-off.css')],
    },
    {
      key: 'deck-badge-show', section: 'Covers', tab: 'Library', label: t('Steam Deck badge'),
      hint: t("How a game runs on Steam Deck, in a cover's corner. On hover: while you point at the cover, as Steam shows it."),
      values: [opt('hover', t('On hover')), opt('always', t('Always'), 'options/library/deck-badge-always.css')],
    },
    {
      key: 'release-chips', section: 'Covers', tab: 'Library', label: t('Release chips'),
      hint: t("Coming soon, ready to pre-load, or new to your library, in a cover's top corner. Off hides Steam's banner too."),
      values: [opt('on', t('On')), opt('off', t('Off'))], // client/library/cover-state.js
    },
    {
      key: 'dim-uninstalled', section: 'Covers', tab: 'Library', label: t('Dim uninstalled games'),
      hint: t("Covers of games that aren't installed fade back until you point at one."),
      def: 'off',
      values: [opt('on', t('On'), 'options/library/dim-uninstalled.css'), opt('off', t('Off'))],
    },
    {
      key: 'collection-header', section: 'Header', tab: 'Collections', label: t('Collection header'),
      hint: t("As a collection's page scrolls: its header scrolls away, folds to a slim band that stays, or stays whole. Pointing at a cover shows that game in it while it's on screen."),
      def: 'collapse',
      values: [
        opt('scroll', t('Scrolls away')),
        opt('collapse', t('Folds'), 'options/library/collection-header-collapse.css'),
        opt('full', t('Stays'), 'options/library/collection-header-full.css'),
      ],
    },
    {
      key: 'collection-art', section: 'Header', visual: true, tab: 'Collections', label: t('Header art'),
      hint: t("Art from the games inside: one at a time with its logo, a gliding band, panels in the accent, or a light roaming a collage. Still when motion is reduced."),
      def: 'reel',
      values: [opt('reel', t('Reel')), opt('band', t('Band')), opt('duotone', t('Duotone')), opt('spotlight', t('Spotlight'))],
    },
    {
      key: 'game-list-width', section: 'Game list', tab: 'Library', label: t('Game list width'), from: 'Game list width',
      hint: t("Adjustable: drag the list's right edge (double-click resets)."),
      values: [opt('fixed', t('Fixed'), null, 'Fixed'), opt('adjustable', t('Adjustable'), 'options/library/game-list-adjustable.css', 'Adjustable')],
    },
    {
      key: 'dock-start', section: 'Dock', tab: 'Friends', label: t('Dock at startup'),
      hint: t('How the Friends dock starts each time Steam does.'),
      values: [opt('last', t('As left')), opt('open', t('Open [state]')), opt('folded', t('Folded'))],
    },
    {
      key: 'offline-friends', section: 'Dock', tab: 'Friends', label: t('Offline friends'),
      hint: t("The dock's Offline section and offline friends in your categories. The Friends window still lists everyone."),
      values: [opt('hidden', t('Hidden'), 'options/friends/offline-hidden.css'), opt('shown', t('Shown'))],
    },
    {
      key: 'dock-width', section: 'Dock', tab: 'Friends', label: t('Friends dock width'), from: 'Friends dock width',
      hint: t("Adjustable: drag the dock's left edge (double-click resets)."),
      values: [opt('fixed', t('Fixed'), null, 'Fixed'), opt('adjustable', t('Adjustable'), 'options/friends/dock-adjustable.css', 'Adjustable')],
    },
    {
      key: 'chat-open', section: 'Chats', tab: 'Friends', label: t('Chats open in'),
      hint: t("Dock: a chat opens beside the dock. Window: in Steam's own chat window."),
      values: [opt('dock', t('Dock')), opt('window', t('Window'))],
    },
    {
      key: 'chat-frame', section: 'Chats', requires: [['chat-open', 'dock']], tab: 'Friends', label: t('Chat placement'),
      hint: t("Movable: drag a chat's header to move it and its edges to size it. Double-click the header to put it back."),
      values: [opt('docked', t('Beside the dock')), opt('movable', t('Movable'))],
    },
    {
      key: 'offline-members', section: 'Chats', tab: 'Friends', label: t('Offline group members'),
      hint: t("Offline members in a group chat's member list."),
      values: [opt('hidden', t('Hidden')), opt('shown', t('Shown'))],
    },
    {
      key: 'friend-menu-games', section: 'Friend menu', tab: 'Friends', label: t('Game actions'),
      hint: t("A friend's right-click menu: Join game, Watch, their game's pages and your game's invites."),
      values: [opt('shown', t('Shown')), opt('hidden', t('Hidden'))],
    },
    {
      key: 'hover-cards', section: 'Friend cards', tab: 'Friends', label: t('Friend cards'),
      hint: t("A friend's card when the pointer rests on them, in the dock, the friends list and Home."),
      values: [opt('on', t('On')), opt('off', t('Off'))],
    },
    {
      key: 'hover-card-delay', section: 'Friend cards', requires: [['hover-cards', 'on']], tab: 'Friends',
      label: t('Card delay'), hint: t('How long the pointer rests before the card shows.'),
      values: [
        opt('short', t('Short'), 'options/friends/card-delay-short.css'), opt('default', t('Default')),
        opt('long', t('Long'), 'options/friends/card-delay-long.css'),
      ],
      def: 'default',
    },
    {
      key: 'profile-backgrounds', section: 'Friend cards', tab: 'Friends', label: t('Profile backgrounds'),
      hint: t("Friends' profile backgrounds in cards, dialogs and toasts. Still and Off save bandwidth."),
      values: [
        opt('video', t('Video')), opt('still', t('Still'), 'options/friends/backgrounds-still.css'),
        opt('off', t('Off'), 'options/friends/backgrounds-off.css'),
      ],
    },
    {
      key: 'toasts', section: 'Toasts', visual: true, tab: 'Toasts', label: t('Restyle toasts'), from: 'Notification toasts',
      hint: t("Steam's notification toasts in the theme's design."),
      values: [ON, off()],
    },
    {
      key: 'toasts-in-game', section: 'Toasts', visual: true, requires: [['toasts', 'on']], tab: 'Toasts', label: t('Toasts in game'), from: 'Toasts in game',
      hint: t("The restyled toasts over a running game too; Off leaves Steam's own there."),
      values: [ON, off()],
    },
    {
      key: 'stage-position', section: 'Look', visual: true, requires: [['toasts', 'on']],
      tab: 'Toasts', label: t('Stage position'), hint: t("Where the Stage card sits: the screen's bottom or top centre, or the bottom-right corner."),
      values: [
        opt('bottom', t('Bottom')), opt('top', t('Top'), 'options/toasts/stage-top.css'),
        opt('corner', t('Corner'), 'options/toasts/stage-corner.css'),
      ],
    },
    {
      key: 'toast-ach-art', section: 'Look', visual: true, requires: [['toasts', 'on']],
      // 'icon': the value from when it showed the achievement's icon, kept so the choice carries over
      tab: 'Toasts', label: t('Achievement art'), hint: t("Behind an achievement toast: the game's art, or a drawing of its trophy."),
      values: [opt('game', t('Game art')), opt('icon', t('Drawing'))],
    },
    {
      key: 'toast-hover', section: 'Timing', requires: [['toasts', 'on']], tab: 'Toasts', label: t('Pause on hover'),
      hint: t('A toast you point at waits until the pointer leaves.'),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/toasts/hover-off.css')],
    },
    {
      key: 'toast-time', section: 'Timing', requires: [['toasts', 'on']], tab: 'Toasts',
      label: t('Time on screen'), hint: t("How long each toast stays, against Steam's own."),
      values: [opt('steam', t("Steam's")), opt('shorter', t('Shorter')), opt('longer', t('Longer'))],
    },
    {
      key: 'toast-queue', section: 'Timing', visual: true, requires: [['toasts', 'on']],
      tab: 'Toasts', label: t('Queue'), hint: t('The toasts waiting behind the Stage card.'),
      values: [
        opt('strip', t('Thumbnails')), opt('count', t('Count only'), 'options/toasts/queue-count.css'),
        opt('hidden', t('Hidden'), 'options/toasts/queue-hidden.css'),
      ],
    },
    {
      key: 'overlay', section: 'Look', visual: true, tab: 'Overlay', label: t('Restyle the overlay'), from: 'In-game overlay restyle',
      hint: t("The in-game overlay in the theme's design, from its next opening."),
      values: [ON, off()],
    },
    {
      key: 'overlay-darkness', section: 'Look', visual: true, requires: [['overlay', 'on']], tab: 'Overlay', label: t('Overlay darkness'), from: 'Overlay darkness',
      hint: t('The backdrop behind the overlay. Its own Darkness slider overrides it.'),
      values: [opt('default', t('Default'), null, 'Default'), opt('light', t('Light'), 'options/overlay/darkness-light.css', 'Light'), opt('dark', t('Dark'), 'options/overlay/darkness-dark.css', 'Dark')],
    },
    {
      // client/overlay/overlay-cards.js reads it at each press (CARD_KEYS)
      key: 'overlay-cards', section: 'Bar', requires: [['overlay', 'on']], tab: 'Overlay', label: t('Cards'), type: 'multi',
      hint: t("The bar's buttons that open the theme's card; the rest open Steam's own window."),
      values: OVERLAY_CARDS(),
    },
    {
      key: 'overlay-cards-start', section: 'Bar', requires: [['overlay', 'on']], tab: 'Overlay', label: t('Cards at start'),
      hint: t('The cards the overlay opens with in a game.'),
      values: [
        opt('none', t('None')), opt('last', t('As you left them')), opt('game', t('As you left this game')), opt('choice', t('Your choice')),
      ], // client/overlay/overlay-cards.js
    },
    {
      key: 'overlay-cards-start-list', section: 'Bar', requires: [['overlay', 'on'], ['overlay-cards-start', 'choice']], tab: 'Overlay',
      label: t('Your cards at start'), type: 'multi', def: [],
      hint: t("The cards every game's overlay opens with. A card turned off in Cards stays closed."),
      values: OVERLAY_CARDS(),
    },
    {
      // client/overlay/overlay-bar.js tags each part
      key: 'overlay-bar-parts', section: 'Bar', requires: [['overlay', 'on']], tab: 'Overlay', label: t('In the bar'), type: 'multi',
      hint: t("What the bar shows beside its buttons; the rest go."),
      hide: '[data-se-ov-part="%"]',
      values: [
        opt('logo', t('Logo')), opt('time', t('Time')), opt('session', t('This session')), opt('playtime', t('Play time')),
        opt('recent', t('Last two weeks')),
      ],
    },
    {
      // The page groups: each site loader's `groups` (web/store/loader.js, web/community/loader.js),
      // read by core/core.js as a page loads
      key: 'web-store', section: 'Sites', tab: 'Web pages', label: t('Store'), type: 'multi',
      hint: t("The Store's pages the theme restyles; the rest look as Steam draws them, from their next page."),
      values: [
        opt('front', t('Front page')), opt('games', t('Game pages')), opt('browse', t('Browse & search')),
        opt('wishlist', t('Wishlist')), opt('account', t('Account & cart')), opt('events', t('Events & sales')),
        opt('other', t('Other pages')),
      ],
    },
    {
      key: 'web-community', section: 'Sites', tab: 'Web pages', label: t('Community'), type: 'multi',
      hint: t("The Community's pages the theme restyles; the rest look as Steam draws them, from their next page."),
      values: [
        opt('profiles', t('Profiles')), opt('workshop', t('Workshop')), opt('market', t('Market & inventory')),
        opt('discussions', t('Discussions & guides')), opt('hubs', t('Hubs & activity')), opt('groups', t('Groups')),
        opt('other', t('Other pages')),
      ],
    },
    {
      key: 'web-others', section: 'Sites', tab: 'Web pages', label: t('Other sites'), type: 'multi',
      hint: t('Support, restyled or as Steam draws it, from its next page.'),
      values: [opt('help', t('Support'))],
    },
    {
      key: 'page-width', section: 'Layout', scope: 'web', tab: 'Web pages', label: t('Page width'),
      hint: t('How wide Store and Community pages run on a wide screen.'),
      values: [
        opt('default', t('Default')),
        opt('steam', t('Steam'), 'options/web/width-steam.css'),
        opt('wide', t('Edge to edge'), 'options/web/width-wide.css'),
      ],
    },
    {
      // The Store game page (web/store/app/); the Library's is section-style
      key: 'store-section-style', section: 'Layout', scope: 'web', tab: 'Web pages', label: t('Section style'),
      hint: t("A game page's sections: open on the page with thin lines between, or each in a card."),
      values: [opt('open', t('Open [state]'), 'options/web/store-sections-open.css'), opt('cards', t('Cards'))],
      def: 'cards',
    },
    {
      // The Store game page's hero (web/store/app/hero.js)
      key: 'store-title', section: 'Layout', scope: 'web', tab: 'Web pages', label: t('Game title'),
      hint: t("A game page's title over its art: its name in the theme's type, the game's own logo, or the logo with the name under it. A game with no logo keeps its name."),
      values: [
        opt('name', t('Name')), opt('logo', t('Logo'), 'options/web/store-title-logo.css'),
        opt('both', t('Logo and name'), 'options/web/store-title-both.css'),
      ],
    },
    {
      key: 'guide-colours', section: 'Extensions', scope: 'web', tab: 'Web pages', label: t('Achievement Guide colours'),
      hint: t("Show Steam Achievement Guide's stat colours on its tiles and chips instead of keeping them plain."),
      values: [opt('off', t('Off')), opt('on', t('On'), 'options/web/guide-colours.css')],
    },
    {
      // client/settings/theme/theme-settings.js
      key: 'theme-settings-open', tab: 'Millennium', label: t('Theme settings open in'),
      hint: t('Window: a window of its own. Overlay: a dialog over the client. Page: filling the main window beside the rail.'),
      values: [opt('window', t('Window')), opt('overlay', t('Overlay')), opt('page', t('Page'))],
    },
    {
      key: 'millennium-open', tab: 'Millennium', label: t('Settings open in'),
      hint: t('Window: a window of its own. Overlay: a dialog over the client. Page: inside the main window, as Millennium does.'),
      values: [opt('window', t('Window')), opt('overlay', t('Overlay')), opt('page', t('Page'))],
    },
    {
      // client/settings/millennium/millennium-window.js (Window), client/settings/library-manager/
      key: 'library-manager-open', tab: 'Millennium', label: t('Library Manager opens in'),
      hint: t('Window: a window of its own. Overlay: a dialog over the client. Page: filling the main window beside the rail.'),
      values: [
        opt('window', t('Window')), opt('overlay', t('Overlay')),
        opt('page', t('Page'), 'options/millennium/library-manager-page.css'),
      ],
      def: 'overlay',
    },
    {
      // client/shared/debug-report.js: Steam's own switch (setDevMode)
      key: 'steam-dev-mode', section: 'Steam', tab: 'Developer', label: t('Steam developer mode'),
      hint: t("Steam's own developer features: its console and the developer entries in its menus. This changes Steam's setting, not the theme."),
      values: [off(), ON],
    },
    {
      // core/runtime.js SE.debug, client/shared/debug-report.js
      key: 'debug-mode', section: 'Theme', tab: 'Developer', label: t('Debug mode'),
      hint: t("Keeps the errors the theme would otherwise skip quietly, and logs them to Steam's console, for a bug report. Off, nothing is kept."),
      values: [off(), ON],
    },
  ]);
})(window.__se);
