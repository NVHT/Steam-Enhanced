/*
 * The theme's settings schema, continued from settings-schema.js: the Appearance, Navigation, Startup and Home tabs.
 */
((SE) => {
  const parts = window.__seSettingsSchemaParts;
  // The palette's presets (settings-palette.js, listed before the schema)
  const { PRESETS } = window.__seSettingsPaletteParts || {};
  if (!parts || !PRESETS) return;
  const { opt, ON, off } = parts;
  const { t } = SE;

  // What's New's settings apply while Steam's Home shows it
  const WHATS_NEW_SHOWN = [['home', 'steam'], ['steam-home-parts', 'whatsnew']];

  parts.add([
    {
      key: 'font', section: 'Look', tab: 'Appearance', label: t('Font'), from: 'Font', scope: 'both',
      hint: t('The typeface everywhere, web pages too.'),
      values: [
        opt('sn-pro', 'SN Pro'),
        opt('xmind', 'Xmind', 'options/appearance/font-xmind.css'),
        opt('motiva', 'Motiva Sans', 'options/appearance/font-motiva-sans.css', 'Steam (Motiva Sans)'),
        opt('custom', t('Custom')),
      ],
    },
    {
      key: 'font-custom', section: 'Look', requires: [['font', 'custom']], tab: 'Appearance', label: t('Custom font'), type: 'text', scope: 'both',
      placeholder: t('Font name'),
      hint: t('The name of a font installed on your computer, web pages too.'),
      values: [], def: '',
    },
    {
      key: 'palette', tab: 'Appearance', label: t('Colours'),
      hint: t('A colour preset, or Custom to set each colour yourself. Client windows and web pages.'),
      values: [...PRESETS.map((preset) => opt(preset.v, preset.label)), opt('custom', t('Custom'))],
    },
    {
      key: 'game-colour', section: 'Look', tab: 'Appearance', label: t('Game colours'),
      hint: t("On a game's page and Home's stage, the accent and a faint tint come from the game's art."),
      values: [opt('on', t('On')), opt('off', t('Off'))],
      def: 'off',
    },
    {
      key: 'play-colour', section: 'Look', tab: 'Appearance', label: t('Play colour'), scope: 'both',
      hint: t('Every Play button: green, or the accent of your colours (Install turns grey beside it).'),
      values: [opt('green', t('Green')), opt('accent', t('Accent'), 'options/appearance/play-colour-accent.css')],
      def: 'green',
    },
    {
      key: 'corners', section: 'Look', tab: 'Appearance', label: t('Corners'), from: 'Corners', scope: 'both',
      hint: t('How round corners are, web pages too.'),
      values: [
        opt('square', t('Square'), 'options/appearance/corners-square.css', 'Square'), opt('sharp', t('Sharp'), 'options/appearance/corners-sharp.css', 'Sharp'),
        opt('default', t('Default'), null, 'Default'), opt('round', t('Round'), 'options/appearance/corners-round.css', 'Round'),
      ],
      def: 'default',
    },
    {
      key: 'avatars', section: 'Look', tab: 'Appearance', label: t('Avatars'), scope: 'both',
      hint: t('The shape of profile pictures, web pages too.'),
      values: [
        opt('square', t('Square'), 'options/appearance/avatars-square.css'), opt('rounded', t('Rounded')),
        opt('circle', t('Circle'), 'options/appearance/avatars-circle.css'),
      ],
      def: 'rounded',
    },
    {
      key: 'contrast', section: 'Accessibility', tab: 'Appearance', label: t('Contrast'), scope: 'both',
      hint: t('High: brighter secondary text and stronger lines.'),
      values: [opt('standard', t('Standard')), opt('high', t('High'), 'options/appearance/contrast-high.css')],
    },
    {
      key: 'focus-ring', section: 'Accessibility', tab: 'Appearance', label: t('Focus ring'), scope: 'both',
      hint: t('The accent outline shown around a control when navigating with the keyboard.'),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/appearance/focus-ring-off.css')],
    },
    {
      key: 'motion', section: 'Accessibility', tab: 'Appearance', label: t('Animations'), from: 'Animations', scope: 'both',
      hint: t('Reduced: hovers and panels change at once; spinners still play.'),
      values: [opt('full', t('Full'), null, 'Full'), opt('reduced', t('Reduced'), 'options/appearance/motion-reduced.css', 'Reduced')],
    },
    {
      key: 'glass', section: 'Glass & art', tab: 'Appearance', label: t('Glass effects'), from: 'Glass effects', scope: 'both',
      hint: t('The frosted blur behind panels and bars. Off is lighter on slower PCs.'),
      values: [opt('on', t('On'), null, 'On'), opt('off', t('Off'), 'options/appearance/glass-off.css', 'Off')],
    },
    {
      key: 'backdrop', section: 'Glass & art', requires: [['glass', 'on']], tab: 'Appearance', label: t('Window backdrop'),
      hint: t("Game art: on a game's page, Home and Store or Community pages, the game's art, blurred, fills the window, with the page, game list and Friends dock straight on it."),
      // Desktop: Acrylic or Mica behind Steam's windows (Material), with the companion plugin (Blurred windows);
      // Game art: the same for every window but the main one (client/shared/window-blur.js chosen)
      values: [
        opt('off', t('Off')), opt('art', t('Game art'), 'options/appearance/backdrop-art.css'),
        opt('clear', t('Desktop'), 'options/appearance/backdrop-art.css'),
      ], // client/game-page/backdrop.js
    },
    {
      key: 'blur-windows', section: 'Glass & art', requires: [['glass', 'on'], ['backdrop', ['art', 'clear']]], tab: 'Appearance', label: t('Blurred windows'),
      type: 'multi', // client/shared/window-blur.js
      hint: t('The windows the desktop shows through, blurred. Needs the Steam Enhanced Companion plugin, on Windows. A window open now may need to be opened again.'),
      values: [
        opt('main', t('Main window')), opt('friends', t('Friends and chat')), opt('dialogs', t('Settings and dialogs')), opt('menus', t('Menus')),
        opt('toasts', t('Toasts')),
      ],
    },
    {
      key: 'blur-material', section: 'Glass & art', requires: [['glass', 'on'], ['backdrop', ['art', 'clear']]], tab: 'Appearance', label: t('Material'),
      hint: t('Acrylic blurs whatever is behind the window; Mica shows your wallpaper, tinted. Mica needs Windows 11, else Acrylic is used.'),
      // Mica brings Windows' own tint: its file lays a lighter one and stands in for Acrylic tint
      values: [
        opt('acrylic', t('Acrylic')), opt('mica', t('Mica'), 'options/appearance/material-mica.css'),
      ], // client/shared/window-blur.js
    },
    {
      key: 'see-through-tint', section: 'Glass & art', requires: [['glass', 'on'], ['backdrop', ['art', 'clear']], ['blur-material', 'acrylic']], tab: 'Appearance', label: t('Acrylic tint'),
      hint: t('How dark the glass is. Light shows the most of the desktop, best over a dark one; Strong keeps text easiest to read.'),
      values: [
        opt('medium', t('Medium')), opt('light', t('Light'), 'options/appearance/see-through-light.css'),
        opt('strong', t('Strong'), 'options/appearance/see-through-strong.css'),
      ],
    },
    {
      key: 'backdrop-web', section: 'Glass & art', requires: [['glass', 'on'], ['backdrop', 'art']], tab: 'Appearance', label: t('Backdrop on web pages'),
      hint: t("Store and Community pages in the main window: the game's art behind the page too, the page as a browser draws it, or no art in the window at all while a page shows."),
      values: [opt('off', t('Off')), opt('browser', t('Browser look')), opt('art', t('Game art'))], // client/game-page/backdrop.js
      def: 'art',
    },
    {
      key: 'game-art', section: 'Glass & art', tab: 'Appearance', label: t('Game art'),
      hint: t("A game's art behind the top of its dialogs and Game Properties."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/appearance/game-art-off.css')],
    },
    {
      // Steam asks for a see-through menu window on Windows alone (STEAM-NOTES.md): elsewhere its
      // transparent parts can draw black, the shadow's room and what's past the rounded corners. Solid
      // there unless chosen otherwise.
      key: 'popups', section: 'Menus', tab: 'Appearance', label: t('Menu windows'),
      hint: t('A black border round menus? Solid: no see-through window behind them, so no shadow either.'),
      values: [opt('shadowed', t('Shadowed')), opt('solid', t('Solid'), 'options/appearance/popups-solid.css')],
      def: /\bWindows\b/.test(navigator.userAgent) ? 'shadowed' : 'solid',
    },
    {
      key: 'menu-hints', section: 'Menus', tab: 'Appearance', label: t('Menu hints'),
      hint: t("The short line under each menu row's name."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/appearance/menu-hints-off.css')],
    },
    {
      key: 'tray-games', section: 'Menus', tab: 'Appearance', label: t('Tray games'),
      hint: t("Your recent games in the tray menu: each with its name and when you played it, or icons alone, five to a line."),
      values: [opt('names', t('Names')), opt('icons', t('Icons'), 'options/appearance/tray-games-icons.css')],
    },
    {
      key: 'click-opens', section: 'Clicks and menus', tab: 'Navigation', label: t('Click opens'),
      hint: t("What a click on a rail button, Friends or Downloads opens: its page or its menu. A right-click opens the other."),
      values: [opt('page', t('Page')), opt('menu', t('Menu'))],
    },
    {
      key: 'menu-hover', section: 'Clicks and menus', tab: 'Navigation', label: t('Menus open on hover'),
      hint: t("A rail button's menu, or the downloads card, opens when the pointer rests on it."),
      values: [opt('off', t('Off')), opt('on', t('On'))],
    },
    {
      key: 'hover-delay', section: 'Clicks and menus', requires: [['menu-hover', 'on']], tab: 'Navigation', label: t('Hover delay'),
      hint: t('How long the pointer rests before the menu opens.'),
      values: [
        opt('short', t('Short'), 'options/navigation/hover-short.css'), opt('default', t('Default')),
        opt('long', t('Long'), 'options/navigation/hover-long.css'),
      ],
      def: 'default',
    },
    {
      key: 'rail-buttons', section: 'Rail', tab: 'Navigation', label: t('Rail buttons'), type: 'multi',
      hint: t('The buttons the rail shows; the rest close up. Settings and your avatar always stay.'),
      values: [
        opt('store', t('Store')), opt('library', t('Library')), opt('community', t('Community')),
        opt('profile', t('Profile')), opt('alerts', t('Alerts')), opt('news', t('News')), opt('games', t('Games')),
        opt('downloads', t('Downloads')), opt('home', t('Home')), opt('friends', t('Friends')),
      ],
    },
    {
      key: 'rail-labels', section: 'Rail', tab: 'Navigation', label: t('Rail labels'),
      hint: t("Each rail button's name under its icon."),
      values: [opt('off', t('Off')), opt('on', t('On'), 'options/appearance/rail-labels.css')],
    },
    {
      // client/navigation/rail-recent.js
      key: 'rail-recent', section: 'Rail', tab: 'Navigation', label: t('Recent games'),
      hint: t("Your last played games in the rail's free space between its page and foot buttons, as many as fit. A right click opens a game's menu."),
      values: [off(), ON],
    },
    {
      key: 'rail-recent-click', section: 'Rail', requires: [['rail-recent', 'on']], tab: 'Navigation', label: t('Recent games click'),
      hint: t("What a click on one of the rail's recent games does: play it, or open its page in your Library."),
      values: [opt('play', t('Play')), opt('page', t('Game page'))], // client/navigation/rail-recent.js
    },
    {
      key: 'avatar-name', section: 'Rail', tab: 'Navigation', label: t('Under avatar'),
      hint: t('Under the avatar at the foot of the rail: your name, your Steam Wallet balance (blurred until you point at it), or both.'),
      values: [
        opt('on', t('Name')), opt('wallet', t('Wallet')), opt('both', t('Both'), 'options/navigation/avatar-both.css'),
        opt('off', t('Off'), 'options/navigation/avatar-name-off.css'),
      ],
    },
    {
      key: 'game-count', section: 'Title bar', tab: 'Navigation', label: t('Game count'),
      hint: t("How many games the Library shows, under the theme's name."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/navigation/game-count-off.css')],
    },
    {
      // client/navigation/title-bar-search.js, read as you type
      key: 'search', section: 'Title bar', tab: 'Navigation', label: t('Search'),
      hint: t("The title bar's search. Command center: games, friends, pages, settings and actions, in a panel under it. Game list: it filters the game list."),
      values: [opt('command', t('Command center')), opt('list', t('Game list'))],
    },
    {
      key: 'shortcuts', section: 'Keyboard', tab: 'Navigation', label: t('Keyboard shortcuts'),
      hint: t("The theme's Ctrl shortcuts, such as Ctrl+R for Reload UI, and their keys beside menu rows."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/navigation/shortcuts-off.css')],
    },
    {
      // The whole start as one: the sign-in window's background (client/startup/startup.js) and how
      // the main window then comes in (client/loader.js)
      key: 'startup', section: 'Entrance', visual: true, tab: 'Startup', label: t('Startup style'),
      hint: t('From signing in to the Library, as one.'),
      values: [
        { ...opt('sparks', t('Sparks')), line: t('Sparks build the logo, which settles into the Library.') },
        { ...opt('splash', t('Splash')), line: t('The art of your last games. One opens into Home.') },
        { ...opt('quiet', t('Quiet')), line: t('A plain background, then a fade.') },
        { ...opt('steam', 'Steam'), line: t("Steam's own wall of games, then the window at once.") },
      ],
    },
    {
      key: 'startup-wait', section: 'Entrance', tab: 'Startup', label: t('Wait for Library'),
      hint: t('Until ready: the main window stays covered until the Library settles, up to 3 s.'),
      values: [opt('ready', t('Until ready')), opt('now', t('At once'))],
    },
    {
      key: 'spinner', section: 'Loading', visual: true, tab: 'Startup', label: t('Loading spinner'), from: 'Loading spinner', scope: 'both',
      hint: t('Everywhere: client windows and web pages.'),
      values: [
        opt('refined', t('Refined'), null, 'Refined'),
        opt('classic', t('Classic'), 'options/startup/spinner-classic.css', 'Classic'),
      ],
    },
    /*
     * Home: which Home shows, and the Home stage's own settings (client/home/stage/stage-settings.js
     * reads them).
     */
    {
      key: 'home', section: 'Home', visual: true, tab: 'Home', label: t('Home'),
      hint: t("The theme's stage and panels, or Steam's own Home."),
      values: [opt('theme', t('Stage')), opt('steam', t("Steam's"))],
    },
    {
      key: 'steam-home-parts', section: "Steam's Home", requires: [['home', 'steam']], tab: 'Home',
      label: t('Parts'), type: 'multi', hint: t("The parts Steam's Home shows; the rest go."),
      // Steam's own classes (no stable attribute on them): What's New (its Updates container), and the
      // Add shelf row
      hide: { whatsnew: `.${SE.C.UpdatesContainer}`, addshelf: `.${SE.C.AddShowcaseRow}` },
      values: [opt('whatsnew', t("What's New")), opt('addshelf', t('Add shelf'))],
    },
    // What's New, its own group under Steam's Home (client/home/whats-new.css, options/home/)
    {
      key: 'whats-new-art', section: "What's New", requires: WHATS_NEW_SHOWN, tab: 'Home',
      label: t('Pictures'), hint: t('Off: each news item as its title, game and date only.'),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/home/whats-new-art-off.css')],
    },
    {
      key: 'whats-new-summary', section: "What's New", requires: [...WHATS_NEW_SHOWN, ['whats-new-art', 'on']],
      tab: 'Home', label: t('Summary on hover'), hint: t("A news item's summary, rising over its picture when you point at it."),
      values: [opt('on', t('On')), opt('off', t('Off'), 'options/home/whats-new-summary-off.css')],
    },
    {
      key: 'whats-new-cards', section: "What's New", requires: WHATS_NEW_SHOWN, tab: 'Home',
      label: t('Cards across'), hint: t('How many news items fill the row, 6 at least. Auto: more on a wider window.'),
      values: [
        opt('auto', t('Auto')), opt('6', '6', 'options/home/whats-new-6.css'), opt('8', '8', 'options/home/whats-new-8.css'),
        opt('10', '10', 'options/home/whats-new-10.css'),
      ],
    },
    {
      key: 'stage-source', section: 'Featured games', requires: [['home', 'theme']], tab: 'Home', label: t('Games'),
      hint: t('Which games the stage features: recently played, favorites, a collection, recently added, or random ones from your library, new each time you come back to Home.'),
      values: [opt('recent', t('Recent')), opt('favorites', t('Favorites')), opt('collection', t('Collection')), opt('added', t('Added')), opt('random', t('Random'))],
    },
    {
      key: 'stage-collection', section: 'Featured games', requires: [['home', 'theme'], ['stage-source', 'collection']],
      tab: 'Home', type: 'text', picker: 'collection', label: t('Collection'), hint: t('The collection the stage features.'),
      values: [], def: '',
    },
    {
      key: 'stage-count', section: 'Featured games', requires: [['home', 'theme']], tab: 'Home', label: t('How many'),
      hint: t('How many games the stage cycles through.'),
      values: [opt('4', '4'), opt('6', '6'), opt('8', '8'), opt('10', '10')],
      def: '6',
    },
    {
      key: 'stage-details', section: 'Featured games', requires: [['home', 'theme']], tab: 'Home', label: t('Details'),
      type: 'multi', hint: t('What the stage shows about a game.'),
      values: [
        opt('logo', t('Logo')), opt('by', t('Developer')), opt('reviews', t('Reviews')), opt('live', t('Playing now')),
        opt('desc', t('Description')), opt('hours', t('Hours')), opt('ach', t('Achievements')), opt('last', t('Last played')),
      ],
    },
    {
      key: 'stage-nav', section: 'Switching games', requires: [['home', 'theme']], tab: 'Home', label: t('Game picker'),
      hint: t('Under the stage: thumbnails, dots, or nothing.'),
      values: [opt('thumbs', t('Thumbnails')), opt('dots', t('Dots')), opt('none', t('Hidden'))],
    },
    {
      key: 'stage-cycle', section: 'Switching games', requires: [['home', 'theme']], tab: 'Home', label: t('Auto-switch'),
      hint: t('How long each game stays before the next.'),
      values: [opt('off', t('Off')), opt('slow', t('20 s')), opt('normal', t('10 s')), opt('fast', t('6 s'))],
      def: 'normal',
    },
    {
      key: 'stage-rest', section: 'Switching games', requires: [['home', 'theme']], tab: 'Home', label: t('Rest'),
      hint: t('With Home untouched this long, only the art and the logo stay. Any move brings the rest back.'),
      values: [opt('off', t('Off')), opt('0.5', t('30 s')), opt('1', t('1 min')), opt('5', t('5 min'))], // minutes (stage-rest.js)
      def: 'off',
    },
    {
      key: 'panel-style', section: 'Panels', requires: [['home', 'theme']], tab: 'Home', label: t('Panel style'),
      hint: t("The panels under the stage: open on the page with thin lines between, or each in a card."),
      values: [opt('open', t('Open [state]')), opt('cards', t('Cards'), 'options/home/panels-cards.css')],
      def: 'cards',
    },
    {
      key: 'panels-hover', section: 'Panels', requires: [['home', 'theme']], tab: 'Home', label: t('Hidden panels'),
      hint: t('With the panels hidden: Show panels opens them, or pointing at their line raises them over the art until you move away.'),
      values: [opt('click', t('Click')), opt('hover', t('Hover'), 'options/home/panels-hover.css')],
    },
    {
      key: 'stage-motion', section: 'Background art', visual: true, requires: [['home', 'theme']], tab: 'Home', label: t('Background'),
      hint: t('The art behind the featured game; always still when motion is reduced.'),
      values: [opt('zoom', t('Zoom')), opt('parallax', t('Parallax')), opt('shots', t('Screenshots')), opt('trailer', t('Micro-trailer')),
        opt('trailer-full', t('Full trailer')), opt('still', t('Still'))],
    },
  ]);
})(window.__se);
