<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/releases/1.11-light.png"><img alt="Steam Enhanced 1.11" src="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/releases/1.11.png" width="100%"></picture>

<a name="v1-11-1"></a>

## 1.11.1 · Jan 1, 2027

> Library Filters for the whole game list, sign-in and exit screens to match your Startup Style, shortcut keys you can change, and a Big Picture search and Store made for a TV.

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/library-light.svg"><img alt="" src="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/library.svg" width="24" align="top"></picture>
**Library**
- **Library Filters** also sets which types the game list shows, its order and its groups, in place of the title bar's buttons. It opens with the game list hidden too.
- **Scroll to Top** is now on the logo: once the list is scrolled, point at it and click the arrow.
- **A game's news** goes back to its first post as you page through it, and **Load More** in the activity feed no longer makes the page jump. (#153)
- **Custom artwork** from SteamGridDB gives the page its colours. This needs Steam Enhanced Companion.
- **Logo Positions** (Theme Settings, Game Page, with Logo Place on Free) exports the logos you've placed to a file and imports them on another PC.
- **Show Websites As** (Theme Settings, Game Page) can put Nexus Mods, PCGamingWiki and SteamDB in the Links menu.

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/home-light.svg"><img alt="" src="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/home.svg" width="24" align="top"></picture>
**Client**
- **Startup Style** covers signing in and exiting too. Splash signs in on the art of your next featured game, and Spark Switch flips off as Steam shuts down.
- **Theme Settings** lets you change the keyboard shortcuts (Navigation) and put a single setting back. **Reset All Settings** first lists what you've changed.
- **Back and Forward** (Theme Settings, Navigation) adds buttons to the title bar's search for the pages you opened. It's off by default.
- **The Steam menu** holds the switches for Home and the Friends dock, which were buttons in the title bar.
- **Library Manager** opens in a window of its own.
- **Big Picture** has a new search page, and the Store's front and game pages are sized for a TV.
- **More notifications** have the theme's own icons: help requests, moderator messages and family requests among them.

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/overlay-light.svg"><img alt="" src="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/overlay.svg" width="24" align="top"></picture>
**Overlay**
- **Steam's windows**, such as Achievements, Notes and the Web Browser, have rounded corners and no longer show before they're styled.

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/web-light.svg"><img alt="" src="https://raw.githubusercontent.com/NVHT/Steam-Enhanced/assets/readme/icons/web.svg" width="24" align="top"></picture>
**Store and Community**
- **New to the theme**: Family Management, the purchase receipt, playtest invites and a game page's Follow panel.
- **Checkout** lines up its two columns and fills its cards.
- **Game pages** show full prices as large as sale prices, and notices and a soundtrack's track list match the other cards.
- **Steam Support** is as wide as the Store and follows **Page Width**. Its dialogs and ticket messages have the theme's look.

**Fixes and polish**
- **Typing Chinese, Japanese or Korean** in the title bar's search no longer loses letters. (#154)
- **Dragging a game** onto the cards that remove it from a collection or open All Collections works again.
- **The sign-in window** fits all your saved accounts, and Steam Guard and failed sign-ins are back in the theme's look.
- **Toasts** no longer get stuck in the wrong place and hold up the next ones.
- **Steam Enhanced Companion** is checked for updates as Millennium's Updates page opens, even with automatic checks off.

## Earlier Releases

<details>
<summary><b>1.11 · Tidied End to End</b> · Dec 30, 2026 · 1 version</summary>
<br>

> Home's art whole at 4K, large animated artwork you can try sooner, and the theme's code tidied from end to end

<a name="v1-11-0"></a>

<details>
<summary><b>1.11.0</b> · Dec 30, 2026 · Home's art whole at 4K, large animated artwork you can try sooner, and the theme's code tidied from end to end.</summary>
<br>

**Library**
- **Home's featured art** stays whole on a 4K screen. Parts of it could go missing as one game faded to the next. (#150)
- **The Artwork Browser** shows a large animated picture's first frame or thumbnail on the page while the rest loads. **Apply** waits for the picture itself.
- **Animated WebP pictures** are saved as Steam's own artwork, with every frame. (#151)
- **With Steam Enhanced Companion 1.7.1**, large pictures download in fewer, bigger parts.

**Client**
- **Copy buttons** in About Steam, System Information and System Report show their check only once the text is copied.

**Overlay**
- **Quick presses** on a guide's heart, a Workshop item's vote, or your email and wishlist choices are sent one at a time, so your last choice is the one that stays.

**Store and Community**
- **Trailers** are looked up again if the first try fails.
- **Closing a broadcast** or leaving a page ends what it was still loading.
- **Formatting tools** come back when Steam redraws a comment box.

**Plugins**
- **Augmented Steam**'s deals follow its prices and links when they change.
- **SteamGridDB**: a pasted key goes only into the field you chose.

**Under the hood**
- **One version of each shared part**: tabs, paging, sort boxes, dialogs, icons and Store lookups had several copies.
- **Turning a feature off or reloading it** removes only what it added, and stops its timers and requests.

</details>

</details>

<details>
<summary><b>1.10 · Artwork of Your Own</b> · Dec 25 – 29, 2026 · 11 versions</summary>
<br>

> An Artwork Browser with a window of its own, and settings that show what each choice looks like

<a name="v1-10-10"></a>

<details>
<summary><b>1.10.10</b> · Dec 29, 2026 · The Artwork Browser's button is back on Windows, and Steam Enhanced Companion updates from Millennium's settings.</summary>
<br>

**Plugins**
- **Steam Enhanced Companion** is listed under Updates in Millennium's settings: check for a new version, download it and reload there. This needs Steam Enhanced Companion 1.7.0, installed by hand once. An older one gets a link to its download page.

**Fixes and polish**
- **The Artwork Browser's button**, Add Artwork and their rows in menus show again on Windows with the companion on. They were missing since 1.10.8.

</details>

<a name="v1-10-9"></a>

<details>
<summary><b>1.10.9</b> · Dec 29, 2026 · Menus, search, cards and panels in real glass over your blurred desktop, menus that open on time, and your notes in the overlay's Notes window.</summary>
<br>

**Client**
- **Search results, hover cards, tips, the settings menus and Library Filters** show the page blurred under them with your desktop, as Steam's own menus do. This needs Window Backdrop on Desktop with Acrylic or Mica, on Windows 11.
- **Fields, switches, buttons and Theme Settings' cards** follow the blurred desktop too.
- **Collections, Downloads and soundtracks** fade their art into the desktop, as a game's page does.
- **The Downloads card** is as see-through as a menu.
- **Menus with Translucent** are nearly solid, so their text stays readable over anything.

**Friends**
- **The blurred Friends window** has no solid parts left: group chats, the footer and an open game's header lie on the glass.

**Overlay**
- **Steam's Notes window** in a game holds the theme's Notes card. Pinned with the overlay closed, it shows the note alone.
- **The hearts on the DLC card** read and change your wishlist again.

**Fixes and polish**
- **Blurred menus** open on time, with their styles in place, and no longer start as a small ring in the window's corner.
- **Opening a menu** no longer flashes the blurred window behind it. This needs Steam Enhanced Companion 1.6.5.
- **Trading cards** no longer change colour as you scroll on an HDR screen.

</details>

<a name="v1-10-8"></a>

<details>
<summary><b>1.10.8</b> · Dec 29, 2026 · Big Picture's settings, menus and dialogs in the theme's look, see-through windows with no blur, larger navigation, and your games in the Top Bar.</summary>
<br>

**Library**
- **Friend Activity** opens every game of a friend's post. "N More" and a stack of pictures show a list that stays while you point at it, each game with its own card and page.

**Client**
- **Big Picture's settings**, Storage, Downloads, account page, library filters and dialogs have the theme's cards, icons and type, and grow with the screen. A game's Properties shows its art, and its menu has the desktop's icons.
- **UI Scale** in Big Picture's settings, which did nothing on Windows, sizes the theme's Big Picture.
- **Translucent** (Theme Settings, Glass & Art, Material) shows the desktop behind Steam's windows with no blur, with a tint of its own. It works on Windows and any Linux desktop, and needs Steam Enhanced Companion 1.6.4.
- **Navigation Size** (Theme Settings, Navigation) has **Large**: bigger buttons, icons, logo and avatar.
- **Navigation Games**, once Rail Games, also show in the Top Bar. Your choices are kept.
- **Navigation Buttons** can hide Settings. Its menu is then in the Steam menu.
- **The title bar** groups the game list's button, the Steam menu, Game Type and Scroll to Top at its start, and the game list sits closer to the rail.

**Friends**
- **Status rings** show the right status everywhere: away in a game is a faded green, offline is gray, and Invisible no longer looks online. Their colours are the same in every window.

**Fixes and polish**
- **The Artwork Browser** is offered only with Steam Enhanced Companion, which it needs. Artwork you've applied stays without it.
- **The library filters button** shows only in the library, and Escape closes the filters without clearing them.
- **The Downloads icon** is as large as the others, and gets smaller only while its progress ring shows.
- **Achievement rows** have rounded corners on hover.
- **Settings that need the companion plugin** say so.

</details>

<a name="v1-10-7"></a>

<details>
<summary><b>1.10.7</b> · Dec 28, 2026 · Steam's updates in a card of their own, your picture as the title bar logo, a Friends dock you can turn off, and endless scrolling in the Store.</summary>
<br>

**Client**
- **Check for Updates** shows a card at the foot of the window: checking, downloading, ready to restart or what went wrong, with Steam's own buttons.
- **Title Bar Logo** (Theme Settings, Navigation) can be the theme's, Steam's or a picture you choose.

**Friends**
- **Friends Dock** (Theme Settings, Friends) can be turned off. Friends and chats then open in Steam's own window.

**Store and Community**
- **Endless Scrolling** (Theme Settings, Web Pages) keeps loading games at the bottom of the Store's front page, as Steam does. It's off by default.

**Fixes and polish**
- **Theme Settings, Millennium, Library Manager, Artwork Browser and Change Profile Name** open on the first click after Steam starts.
- **Millennium's window** opens again after you leave Big Picture.
- **The dock's** first right-click and first friend card work right after Steam starts.
- **A collection's artwork** reaches the page's rounded corners, as Home's does.
- **The Artwork Browser** also shows the pictures SteamGridDB keeps under a game's second entry.
- **HowLongToBeat's own box** no longer covers Big Picture's game pages, which already show its times.
- **The Library, achievements, chats, overlay, settings, Store and Community** do less work as they change and as you search.

</details>

<a name="v1-10-6"></a>

<details>
<summary><b>1.10.6</b> · Dec 28, 2026 · Big Picture game pages with the art, Play and your stats on one screen, tabs you reach with L2 and R2, a drawing for every toast, and a fuller debug report.</summary>
<br>

**Client**
- **Big Picture's Home** shows the focused game over its art, with its logo, reviews, players and your stats. **A** plays, installs or pauses it and **Y** opens its page.
- **Home, Library, Store and Friends** are tabs in Big Picture's header. **L2** and **R2** switch between them, or Shift+F6 and Shift+F7 on a keyboard.
- **Big Picture's game pages** put the logo, Play and the facts on the art: when you last played, HowLongToBeat's times with its plugin, achievements, players and cloud status.
- **The rest of Big Picture** has the theme's look too: the Steam menu, Quick Access, achievements, news, recordings, chats, properties and sign-in.
- **Toasts** without game art draw what they're about. Achievement progress, failed recordings, turn-based games, Steam sales, reversed trades, announcements, Steam Support and more have their own.
- **Toasts in game** no longer show the running game's art when they're about something else.
- **Theme Settings** opens with **Ctrl+Shift+1**. **Ctrl+Shift+`** now copies the debug report, for when Theme Settings won't open.
- **The debug report** adds your system and graphics card, plugin versions and what failed to load, and keeps a repeated error in one row.

**Fixes and polish**
- **Hidden Game List** and **Hidden Dock** on Hover are solid over the page with Window Backdrop on, where they were see-through ([#139](https://github.com/NVHT/Steam-Enhanced/issues/139)).
- **Rail Games** on Auto stop above Settings when the other buttons are off ([#138](https://github.com/NVHT/Steam-Enhanced/issues/138)).
- **The friend menu** keeps its rows open, and a group's list keeps its offline members hidden, as Steam redraws them.
- **Long lists and chats** do less work as they load, in the Store and Community too.

</details>

<a name="v1-10-5"></a>

<details>
<summary><b>1.10.5</b> · Dec 27, 2026 · A Top Bar in place of the rail, Steam's settings and your soundtracks in the overlay, and guides and discussions without the companion.</summary>
<br>

**Client**
- **Navigation Bar** (Theme Settings, Navigation) has **Top Bar**: the page buttons, Settings and your avatar go in the title bar, which leaves the page more room.
- **Hidden Game List** (Library) and **Hidden Dock** (Friends) have **Hover**: point at the button, or at the page's edge, to show the hidden game list or Friends dock over the page.
- **Hiding the game list** no longer moves the search, and the game count stays under the theme's name.
- **Your Steam Wallet balance** beside your avatar is no longer blurred.
- **Home** stays on the game you press Play on.
- **The startup screen** is no longer covered when Steam starts on a Store or Community page.
- **Millennium's Plugins page** shows each plugin's version beside its name, with a longer description.

**Overlay**
- **Settings** is a card with all of Steam's in-game pages, from Notifications to Voice and Game Recording, and the theme's own overlay settings. Drag the toolbar's buttons into the order you want.
- **Soundtrack Player** is a card with your albums, their tracks and the controls. Turn its button on under Toolbar Preferences in Settings.
- **Guides and Discussions** no longer need the companion.
- **Workshop and guides** can be rated, favorited and applied as collections again, and change notes are back.
- **Notes**: New Note opens a blank note, each note has its own delete button, and the tools fit on two lines.
- **Steam's Clock and Game Recording timeline** have the theme's look.

**Store and Community**
- **Long lists** do less work as they load, in the client too.

</details>

<a name="v1-10-4"></a>

<details>
<summary><b>1.10.4</b> · Dec 27, 2026 · Steam links opened from the search, an address bar you can type in, your own games in the rail, and sharper covers.</summary>
<br>

**Client**
- **Command Center** opens links: paste a Steam address, with or without `https://`, and press Enter. Any other site opens in your browser ([#137](https://github.com/NVHT/Steam-Enhanced/issues/137)).
- **The address bar** can be edited: click it, type or paste an address, and press Enter. **Copy** still copies the one you're on.
- **Rail Games** (Theme Settings, Navigation) was Recent Games. It can show your favorites or games you pick too, with a choice of how many and installed ones only.
- **Featured Games** on Home can be your installed games ([#131](https://github.com/NVHT/Steam-Enhanced/issues/131)).
- **Links** in news, guides, discussions and notes open over https.
- **Greeting** and **Custom Font** keep the space you type in Theme Settings.

**Library**
- **A game page's cover** is sharp: Steam's default one is now loaded at its full 600 × 900.
- **Artwork of any size** saves from the Artwork Browser, on a slow connection too. It needs [companion 1.6.2](https://github.com/NVHT/Steam-Enhanced-Companion/releases/tag/v1.6.2) or later.
- **Right-click menus** keep the theme's rows, such as Rename and Collections, on slow PCs and other setups where they could be missing.

**Store and Community**
- **Screenshots and Trailers Open In** (Theme Settings, Web Pages) has **Hero**: they show at the top of a game's page in place of its art.
- **Autoplay** for trailers and **Auto-switch** for screenshots are new switches in the viewer. Both start on.
- **Store Bar** can stay hidden until you point at the top of the page.
- **Workshop lists** keep the game art behind them, and profiles in the Banner layout show it too ([#136](https://github.com/NVHT/Steam-Enhanced/issues/136)).

</details>

<a name="v1-10-3"></a>

<details>
<summary><b>1.10.3</b> · Dec 27, 2026 · Community Content on a game's page, SteamVR and Go Offline in the Steam menu, large artwork, and a round of fixes.</summary>
<br>

**Library**
- **Community Content** can show on a game's page: players' screenshots, artwork, videos and guides. Pictures and videos open in the theme's viewer, with their votes and comments. It is off until you pick it (Theme Settings, Game Page).
- **Large artwork** saves from the Artwork Browser: covers, heroes and logos up to 16 MiB, where many 3840 × 1240 heroes failed. It needs [companion 1.6.1](https://github.com/NVHT/Steam-Enhanced-Companion/releases/tag/v1.6.1) or later.
- **Animated thumbnails** in the Artwork Browser no longer stay blank.
- **Achievements** wait for Steam's rates, in place of showing every one as Legendary ([#134](https://github.com/NVHT/Steam-Enhanced/issues/134)).
- **A game page's header** no longer jumps as the page loads with reduced motion on ([#132](https://github.com/NVHT/Steam-Enhanced/issues/132)).
- **Rename** opens on the first click after Steam starts, and **All Names** in it is a button.

**Client**
- **The Steam menu** has Go Offline and, while a headset is connected, Start SteamVR. The title bar's SteamVR button has the theme's icon.
- **Screenshots and Servers** are in the rail's Library menu.
- **Background Shade** (Theme Settings, Home) turns off the dark over the featured game's art.
- **Home's panels** end level with each other.
- **The focus ring** is now off by default. Turn it on under Accessibility in Theme Settings.
- **Steam started in the background** stays there when it is set to open on a Store or Community page.
- **Reload UI** no longer hangs Steam after Big Picture has been open.

</details>

<a name="v1-10-2"></a>

<details>
<summary><b>1.10.2</b> · Dec 26, 2026 · Game Names in a window of its own, website buttons on the play bar, support for Sortium, and blurred windows on Linux.</summary>
<br>

**Library**
- **Game Names**: every game you renamed is in one list, saved together, in a window of its own (Theme Settings, Library) or from **All Names** in Rename. **Rename** holds one game and shows its place in A–Z as you type.
- **Website Buttons** (Theme Settings, Game Page): Nexus Mods, PCGamingWiki and SteamDB beside the play bar's own buttons, opened in your browser or in Steam. They are off until you pick them.
- **Reverse Order** in the menu of Home's games panels turns their order round.
- **Long note names** on a game's page end in "…" instead of running past the card ([#128](https://github.com/NVHT/Steam-Enhanced/issues/128)).

**Client**
- **Library Manager Opens In** has a fourth choice, **Millennium Settings**: a page of that window. **Settings Open In** is now **Millennium Settings Open In**.
- **Blurred windows on Linux**: Window Backdrop shows your desktop on KDE Plasma and Hyprland. It needs [companion 1.6.0](https://github.com/NVHT/Steam-Enhanced-Companion/releases/tag/v1.6.0) or later.
- **Interface sounds** play on more of the client: the rail, News, the bell, your avatar, the game list's menu and each window's own buttons. A right click, opening a game, and going Home, back or forward sound too.
- **The sign-in window** stays dark while it starts.
- **The countdown ring on toasts** no longer shows a line at the bottom on some sizes ([#129](https://github.com/NVHT/Steam-Enhanced/issues/129)).

**Plugins**
- **Sortium**: its orders are in the theme's sort menu, grouped by source, and in Home's games panels. Its settings match the theme.
- **Brew Hub** counts both of its lists as the page opens, and its search has a row of its own.

</details>

<a name="v1-10-1"></a>

<details>
<summary><b>1.10.1</b> · Dec 26, 2026 · A fix for 1.10.0 on Windows, where the main window went back to Steam's own look.</summary>
<br>

**Client**
- **The main window** has the theme again on Windows. A stray character in 1.10.0's main script made Millennium stop reading it partway, so the header, Library and game pages looked like stock Steam.
- **The address bar's Copy button** copies the address again.
- **Millennium's Updates page** has the theme's refresh icon, and a green check when you're up to date.
- **Scrollbars** stay steady under your drag while a page loads more.
- **A game page's activity feed** scrolls with less work.

**Store and Community**
- **The Wishlist** scrolls with less work.
- **The Store's hover card** shows its screenshots with reduced motion on.

</details>

<a name="v1-10-0"></a>

<details>
<summary><b>1.10.0</b> · Dec 25, 2026 · An Artwork Browser with a window of its own and your own pictures, theme settings that show what each choice looks like, and the last Community pages in the theme's look.</summary>
<br>

**Library**
- **The Artwork Browser opens in its own window** if you like (Theme Settings, Game Page), beside the page that shows what you try. Try a cover, a hero and a logo together, then apply them all at once. Hold **Compare** to see the current art.
- **Your own pictures**: choose, drop or paste one, and place it as you would any other. The last ones you used stay under **Recent**.
- **Its filters** are in one menu: dimensions, style, language, file type, types, artist and tags. If SteamGridDB matched the wrong game, pick the right one.
- **Games without art** offer **Add Artwork** in the empty place. The browser also has a row in a game's right-click menu and in its art's.
- **With the companion**: square covers, `.ico` files, and your own icons or WebP pictures need a version later than 1.4.0. The rest works with the one you have.

**Client**
- **Theme Settings** has new tabs: **Glass & Art**, **Game Page** and **Advanced**. Your choices stay as they were.
- **See it before you pick it**: palettes, Store and Community pages, overlay cards and startup styles each have a picture. Rail buttons, play bar stats and page sections are buttons on a small drawing of the real thing.
- **Labels** use the same capitals everywhere: buttons, headings, tabs and names.

**Overlay**
- **The bar** shows your play time and last two weeks too, unless you've chosen what it holds (Theme Settings, Overlay).

**Store and Community**
- **Interface sounds** play on Store and Community pages too.
- **New to the theme**: a player's reviews, awards, Workshop items, guides and collections, Trade History and Inventory History, gifts, and buying or selling several Market items at once.
- **A game's achievements** and a profile's Games show each achievement in its rarity colour.
- **Trade windows** open in the theme's look.
- **Your Friends page** shows your status round your picture.

**Plugins and extensions**
- **SteamDB**, **Augmented Steam** and **Achievement Guide** match the theme on achievement, Games, reviews and friends pages.

</details>

</details>

<details>
<summary><b>1.9 · Name Your Games</b> · Dec 18 – 25, 2026 · 19 versions</summary>
<br>

> Rename games, choose their artwork and open the Library under a constellation

<a name="v1-9-18"></a>

<details>
<summary><b>1.9.18</b> · Dec 25, 2026 · A fix for Interface sounds, which played nothing in the desktop client.</summary>
<br>

**Client**
- **Interface sounds** play on clicks, switches and sliders, and on hover if you choose it. Their script failed as it started, so they stayed silent even with Steam's own sounds on.

</details>

<a name="v1-9-17"></a>

<details>
<summary><b>1.9.17</b> · Dec 25, 2026 · Interface sounds that turn on Steam's own switch when it's off, and a game page without the Artwork Browser's button if you like.</summary>
<br>

**Library**
- **Artwork Browser** (Theme settings, Library): turn it off to take its button off game pages. Artwork you've applied stays.

**Client**
- **Interface sounds** stayed silent while Steam's own were off, on Big Picture's Audio page. Choosing Clicks or Clicks and hover now turns those on, for Big Picture too. If they are off since, the setting says so and has a button for it.

</details>

<a name="v1-9-16"></a>

<details>
<summary><b>1.9.16</b> · Dec 25, 2026 · An Artwork Browser that fills its pane and filters further, plugins' settings in the theme's look again, and lighter covers and chats.</summary>
<br>

**Library**
- **The Artwork Browser** shows whole rows and scrolls a page at a time. Each picture names its file type, and animated ones stay still until you point at them.
- **Its filters** now cover animated or static pictures and SteamGridDB's tags. Humor, adult content and flashing lights stay out until you ask for them.
- **Its tabs** keep what they loaded when you come back to them.
- **Covers and achievements** take less work to draw as you scroll and as they change.

**Friends**
- **Long chats** do less work for each new message.

**Plugins**
- **Plugins' settings** take the theme's look in the Library Manager, where Millennium now opens them: Brew Hub, Achievement Manager, HowLongToBeat, SteamGridDB, Steam Cartridges, Game Theme Song and Achievement Styles.
- **Brew Hub 1.3**: its settings page has its cards back.

</details>

<a name="v1-9-15"></a>

<details>
<summary><b>1.9.15</b> · Dec 25, 2026 · A fix for chats that no longer opened over a web page, your own avatar at every start, and lighter searches.</summary>
<br>

**Client**
- **The startup greeting** shows your own avatar at full size, never Steam's question mark or another account's.
- **Search**, the friend picker and Theme settings do less work as you type or change something.

**Library**
- **Home in a small window**: a game's text and stats stay inside the stage while it installs.
- **Achievements and collections** are read and counted with less work on game pages, Home and menus.

**Friends**
- **Chat over a web page** opens again. 1.9.14 broke it.

**Store and Community**
- **The Market's game filter** answers quicker and follows the list as Steam changes it.
- **The emoticon picker** in a broadcast's chat keeps its pictures as you search.

</details>

<a name="v1-9-14"></a>

<details>
<summary><b>1.9.14</b> · Dec 25, 2026 · Big Picture's sounds in the desktop client, the play bar's stats as you choose them, and everyone in the folded Friends dock.</summary>
<br>

**Library**
- **Play bar stats** (Theme settings, Library): turn off any stat beside Play, from last played and playtime to players and size on disk.

**Client**
- **Interface sounds** (Theme settings, Appearance): Big Picture's sounds on clicks, switches and sliders, and on hover if you like. Off until you choose them.
- **Blurred windows**: a panel over the page blurs what's under it, which no longer shows sharp through it.

**Friends**
- **Friends when folded** (Theme settings, Friends): the folded dock can list everyone and scroll, in place of the first few and a +N tile.
- **Steam groups' chats** show the group's picture in the dock and the overlay's Friends card, and initials when the group has none.
- **Chat over a web page** lets the blur through, with your tint and palette, and follows a settings change while it's open.
- **Pictures that failed to load** are tried again after five minutes.

</details>

<a name="v1-9-13"></a>

<details>
<summary><b>1.9.13</b> · Dec 25, 2026 · Friend Activity laid out by day, event posts in the theme's look everywhere, and more of the desktop through Acrylic.</summary>
<br>

**Client**
- **Acrylic** lets the desktop through Downloads, collection pages, Recordings & Screenshots, a group chat's settings and Steam's prompts.
- **Chat over a web page** is blurred too, with companion plugin 1.4.0.
- **Splash** draws its line in the right place again, and its art lands on Home.

**Store**
- **News**: an event's page, and the posts opened over a game's page, take the theme's look.
- **Trailers** on sale cards open in the theme's viewer on Steam's newer pages too.
- **Narrow windows**: purchase history scrolls sideways and keeps every column, the wishlist keeps your categories, and the front page's tabs wrap.
- **Account**: Steam's notices show as a card above your details.

**Community**
- **Friend Activity**: each day shows Today or Yesterday and counts its friends, new games and achievements. Purchases and reviews show game covers, and favourites in a row become tiles.
- **Your shortcuts** and Add Friends move into Friend Activity's header.
- **Screenshots, artwork and videos** opened in a popup fill it, with votes and comments in a column beside them.
- **Announcements** and recent events of games and groups take the theme's look, buy boxes in them included.

**Under the hood**
- The cart no longer measures hover cards to style them.

</details>

<a name="v1-9-12"></a>

<details>
<summary><b>1.9.12</b> · Dec 25, 2026 · Badges at the page's full width, what's in your cart shown on the wishlist, and more plugins' settings in the theme's look.</summary>
<br>

**Friends**
- **Pictures, videos and players** in a chat fit their bubble, spoilers and collapsed ones too.
- **Sending a picture or clip**: its preview, progress and errors take the theme's look.

**Store**
- **In Cart**: a game already in your cart has a green button with a ticked cart on the wishlist, its grid, and game and package pages.
- **Added to your cart** on the wishlist takes the theme's look, as on the rest of the Store.
- **Cart**: a sale's trading cards, and how close the next one is, in a card.

**Community**
- **Badges**: two a row where they fit, and a game's cards fill the page.
- **Booster Pack Creator** shows its boosters as tiles, and the games a booster can drop for in columns under letters.
- **Avatars** have an even ring.

**Plugins**
- **Settings pages** of Achievement Styles, Achievement Manager, HowLongToBeat, SteamGridDB, Steam Cartridges and Game Theme Song take the theme's look.
- **Game Theme Song** 2.5's window is themed again.
- **Achievement Styles** keeps its own notifications as it draws them.

**Under the hood**
- Searches, long lists, dropdowns and download progress repeat less work.
- Store and Community pages share the client's messages with Steam's own scripts, so neither misses them.

</details>

<a name="v1-9-11"></a>

<details>
<summary><b>1.9.11</b> · Dec 24, 2026 · Fixes from your reports, two more Community pages in the theme's look, and safer notes.</summary>
<br>

**Library**
- **Downloads**: a change in the queue updates only its own rows, and coming back to the page is quicker.
- **Collections** in List view build in shorter steps, and keep your place when a new sort changes nothing.
- **Game colours** and backdrops no longer keep the wrong art when Steam swaps it while it loads.

**Client**
- **Screenshot toasts** show your capture instead of the game's art.
- **Notes**: a note typed or deleted just before you close the window or the game is saved, and a notes file Steam can't read offers Try again.
- **Overlay cards** ignore late answers for another game or period, and a layout's name and Workshop titles appear once Steam sends them.
- **Friends**: Steam's loading screen stays inside the dock, with one spinner.

**Store**
- **Game pages** in windows up to 1100px wide stack into one column, so Buy rows are no longer squeezed.

**Community**
- **Notifications** and **Friends who play** take the theme's look.
- **Images and Workshop previews** opened in a popup are full size again, no longer tiny.

**Plugins**
- **How Long To Beat**: its box no longer squeezes a Store page's title row or moves Community Hub.

**Under the hood**
- Settings search and the debug recorder load only when they're used, and Home, the Wishlist and hubs repeat less work.

</details>

<a name="v1-9-10"></a>

<details>
<summary><b>1.9.10</b> · Dec 23, 2026 · Fixes from your reports, and a lighter client while you scroll, switch games and get toasts.</summary>
<br>

**Library**
- **Recent Games** and Play Next keep their first game as a cover when you come back to Home from a game's page.
- **Size on Disk**: a click on a game's size opens its folder or Installed Files, as the plugin's setting says, not both.
- **Game colours** and backdrop colours change in one step as you move between games, on the rail too.
- **Collections, the game list and Downloads** redraw only what changed as you scroll or drag.

**Client**
- **Notes**: long lines wrap and pictures scale to the note's width, in the Notes window and the overlay.
- **Overlay**: a card that gets new data redraws alone, and long achievement and DLC lists open sooner.
- **Toasts** in a burst keep the card on screen steady while more arrive.

**Under the hood**
- Toast windows and Big Picture's overlay load only the parts they show.
- The Friends dock and list read your friends once per update.

</details>

<a name="v1-9-9"></a>

<details>
<summary><b>1.9.9</b> · Dec 22, 2026 · Steam's Notes window opens the overlay's Notes card, toasts land sooner in game, and Tint reaches every Play button.</summary>
<br>

**Library**
- **Play button › Tint** now tints every Play and Install button: covers, collections, Downloads, dialogs, toasts, the overlay and Big Picture.
- **Home's full trailer** starts on its first seconds rather than after eight, and fills wide screens.
- **Game pages** come back steadier on a quick return: Activity and achievements no longer jump or replay their sparkles.

**Client**
- **Notes**: Steam's own Notes window shows the overlay's Notes card, and a note typed just before closing it is saved.
- **Toasts** in game reach their place without the second-long wait.
- **Overlay cards** keep focus, avatars and buttons in place as they update.

**Store**
- **Bundle and package pages** take the game page's columns and cards, with a sharper header and item art.
- **Added to your cart** and the cart's gift picker in the theme's look.

**Fixes and polish**
- Debug reports hide text settings and more of your folder paths.
- Themed web pages follow your page group choices on every navigation, not only on load.
- Dates in collections and on Home follow Steam's language.
- Augmented Steam's links join the Other sites card on bundles, and Enter in a broadcast chat's emoji search no longer sends your message.

**Under the hood**
- Each feature watches only its own part of a window, and the client asks for fewer files at startup.

</details>

<a name="v1-9-8"></a>

<details>
<summary><b>1.9.8</b> · Dec 22, 2026 · Steam's checkout follows your theme settings, with the companion plugin.</summary>
<br>

**Store**
- **Checkout** takes your colours, font, corners and page width from Theme settings. It needs [Steam Enhanced Companion](https://github.com/NVHT/Steam-Enhanced-Companion) 1.3.0 or later; without it, checkout keeps the default look. An open checkout page changes when you reload it.

</details>

<a name="v1-9-7"></a>

<details>
<summary><b>1.9.7</b> · Dec 21, 2026 · Trailers and broadcasts play in Steam's own video engine and pick up where you left them. The search shortcut is yours to choose, and the bars over web pages can step out of the way.</summary>
<br>

**Client**
- **Search shortcut**: press the keys you want for the title bar's search, under Navigation. It starts as Ctrl+Space in place of Ctrl+K.
- **Keyboard shortcuts** work while a Store or Community page has the focus.
- **Address bar** can hide, or open when you point at it.
- **Toast size**: small, medium or large.
- **When Steam isn't in focus**: Home's art and trailers can keep playing while you use another window.
- **Title bar**: more room to drag the window by, the search field's magnifier and key hint included.
- **Overlay**: a right click on a bar button opens Steam's window instead of the theme's card. **Left click** swaps the two.

**Store**
- **Trailers** go on from where you left them, move to the next at their end and stay fullscreen as they do.
- **Store bar** can hide as you scroll, and fits narrow windows.
- **Packs** mark the games you own or have on your wishlist.
- **Game pages** show the game's logo as their title by default.

**Fixes and polish**
- **Alt+Tab** no longer brings Steam back in front, or stops at it twice, while a menu or the chat is over a web page.
- **Game logos** lose their empty edges on HDR screens too.

**Under the hood**
- **hls.js** is gone: Home's full trailers, Store trailers and broadcasts use Steam's player.

</details>

<a name="v1-9-6"></a>

<details>
<summary><b>1.9.6</b> · Dec 21, 2026 · Steam starts on a spark that turns into the logo, or on your game's own art. Blurred windows reach menus, cards and chats, and Scroll to top can take you back.</summary>
<br>

**Client**
- **Startup style**: Spark switch replaces Constellation, and Splash opens on the art of the game Home shows first. Quiet shows the logo with your greeting, still. A click or a key skips the opening.
- **Greeting, Show and Special days**: write your own words for the start screen and choose what stands with them.
- **Loading spinner**: one new design, a ring that folds into the logo's spark. The Loading spinner and Wait for Library settings are gone. The Steam style now opens at once.
- **Blurred windows**: menus blur the desktop behind them. Cards, tips, the dock's chat and dialogs inside a window are glass over the page.
- **Big Picture**: Store, Community and Support pages take the theme's colours, corners and font, with Steam's controller layouts kept.

**Library**
- **Scroll to top** is a switch: click it again to go back to where you were. Store and Community pages have it too.
- **Game pages** in a narrow window no longer run past its edge or leave an empty stretch under Side cards: Left.

**Fixes and polish**
- **Backdrop, game colours and Home's random games** follow the page you're on after a slow start.
- **Profiles** with few badges keep them at their usual size.

**Under the hood**
- **Home and the Library** do less work while you scroll or Steam redraws them.
- **README and preview images** are about a quarter smaller.

</details>

<a name="v1-9-5"></a>

<details>
<summary><b>1.9.5</b> · Dec 21, 2026 · The theme's preview in Millennium is now a tour of it.</summary>
<br>

**Client**
- **Preview**: a tour of Home, game pages, downloads, the Store and settings replaces the startup animation.

**Under the hood**
- **Smaller updates**: the preview images no longer download with the theme.

</details>

<a name="v1-9-4"></a>

<details>
<summary><b>1.9.4</b> · Dec 21, 2026 · Big Picture takes the theme's look, made to be read from a sofa and used with a controller, and long pages scroll with less work behind them.</summary>
<br>

**Client**
- **Big Picture**: the menus, Home, Library, game pages, chats, downloads, settings and overlay use the theme's colours, with a wide accent ring on what has the focus.
- **Big Picture Home** shows the focused game's logo, playtime and achievements over its art. **X** plays or installs it.

**Library**
- **Game pages**: the play bar is ready as soon as it's placed, and coming back to a page no longer repeats its fades.
- **Collections, Home and the game list** do less work while you scroll or Steam redraws them.

**Store**
- **DLC**: See All's rows join the list, and a bundle of the DLC looks like a row of the Buy card.
- **Playtests** you've asked to join keep their note under the title.
- **View Your Queue** matches the buttons beside it.

**Under the hood**
- **Store, Community and Help pages** read only what changed as more posts, items or comments load.

</details>

<a name="v1-9-3"></a>

<details>
<summary><b>1.9.3</b> · Dec 20, 2026 · News opened from Home or a game's page shows the game's posts in a list, with the one you picked beside it.</summary>
<br>

**Library**
- **News**: a game's posts are listed beside the open one, with rate, discuss and share on top. In a narrow window the list folds into arrows. Home's trailer and game switching wait while a post is open.
- **What's New** without pictures: the card sits under the title and the game, and the day stays above it.

**Fixes and polish**
- **Alt+Tab** no longer goes back to Steam while a Store or Community page is open on Windows (#109).
- **What's new in the theme**: the dialog after an update can no longer be skipped by a slow start.
- **Reload UI and Restart Steam** ask in Steam's own dialog right after a reload too.

</details>

<a name="v1-9-2"></a>

<details>
<summary><b>1.9.2</b> · Dec 20, 2026 · A soundtrack's page takes the theme's look, and Workshop items, collections, screenshots and videos read like guides. Store and Community pages no longer flash Steam's look as they open.</summary>
<br>

**Library**
- **Soundtracks**: an album's page sits under its game's art, and the title bar's player control has its own icon.
- **Collections**: counts everywhere leave out tools and soundtracks, as the collection's page does.
- **Downloads**: the download at the top has a Remove button.

**Community**
- **Workshop and media**: an item's, a collection's, a screenshot's or a video's page is laid out like a guide, its details in one column. Workshop Browse pictures lose their black bars on every page.
- **Featured Showcases**: Edit Profile previews them in your profile's layout.
- **Profile page**: Classic is now **Steam**, the profile as Steam draws it.
- **Market**: item cards, your history pages, and no flash of the old page as Steam swaps to the next.

**Client**
- **What's New** can fit 4 cards across, and small updates get a short label.
- **Toasts** on the desktop open on the main window's screen on Windows too.

**Fixes and polish**
- **Store and Community** pages wait for the theme's look before they show.
- **Alt+Tab** no longer jumps back to Steam after a menu window opens (#109).
- **Address bar**: Steam's own icons never show before the theme's.
- **Game page**: an unreleased game keeps its release date, and Steam Families' copy row stays when the Info card is off.
- **Avatars** no longer blink when an animated one goes still.
- **Overlay**: in-game purchase windows take the theme's look.

**Under the hood**
- **Artwork** comes from the separate assets branch, so updates download less.

</details>

<a name="v1-9-1"></a>

<details>
<summary><b>1.9.1</b> · Dec 20, 2026 · Profiles open under their background as a full cover, and Steam's new Market, the inventory, trades and Workshop share one look. Game art can fill the main window while other windows blur your desktop.</summary>
<br>

**Community**
- **Profile page**: the new Banner layout puts the background over wider showcases, with each game's achievement rarity beside its progress. It is the default; Classic keeps Steam's own layout (Theme settings › Web pages).
- **Market**: Steam's new Market takes the theme's look, from its home page and search to its listings and dialogs.
- **Inventory, trades and groups**: redesigned with the same cards and fields, and larger item tiles get sharper pictures.
- **Workshop, media and broadcasts**: the Workshop's home, the screenshot and video lists and the broadcast pages are redesigned too.

**Store**
- **Hardware**: Valve's hardware pages, Remote Play and Friend Activity are in the theme's look.
- **Sales**: a trailer on a sale page opens in the theme's player.

**Client**
- **Window backdrop**: Game art + Desktop shows game art in the main window and the blurred desktop in the others. Backdrop colours matches the accent and panels to the art, and web pages can have a Solid background.
- **Overlay bar**: it starts with the logo, the time and your session. If you never changed the setting, Play time and Last two weeks are now off: turn them on under In the bar.

**Plugins**
- **Augmented Steam 6** and all five **Achievement Manager** designs are supported.

**Fixes and polish**
- **Non-Steam games**: the note on their page is a compact card, without an empty strip below it.
- **Translations**: the new words are in every language, and Ukrainian counts keep their number.

**Under the hood**
- **Library**: Home, collections, Downloads, friends and the game page only redraw the rows and cards that changed.
- **Pictures**: one stuck on a slow Steam server is tried from another.

</details>

<a name="v1-9-0"></a>

<details>
<summary><b>1.9.0</b> · Dec 18, 2026 · Give a game your own title, decide where it belongs in A–Z and try new artwork on its page. From sign-in to the Library, stars trace the Steam Enhanced mark.</summary>
<br>

**Library**
- **Rename** opens from a game's right-click menu. Set a display name and a separate Sort as name, and see which games will sit either side of it. Your edits stay on this PC.
- **A–Z by title** puts games under the names you see in the Library. A Sort as name you chose in Steam still counts unless you set one in Rename.
- **Trademark signs** lets you hide ™, ® and © in game titles and leave them out of the sort order too.
- **Artwork Browser** brings SteamGridDB to the game page through Steam Enhanced Companion. Browse portrait and wide covers, backgrounds, logos and icons. Try a pick, then choose Apply or Put back. Animated WebP artwork and icons stay available offline.

**Client**
- **Constellation** replaces Sparks and Splash. The same stars follow you from sign-in to the Library, then scatter as it opens. Quiet and Steam's own startup are still available.
- **Reduced motion** keeps the constellation still. Decorative animations pause when Steam loses focus, while loading indicators keep moving.

**Under the hood**
- **Startup** begins loading the Library's styles while the scripts arrive. If Home is already on screen, the theme checks it again once the styles are in place.
- **Vite** bundles the scripts and styles each window uses together, so Steam can load them in fewer requests.

</details>

</details>

<details>
<summary><b>1.8 · The Spark</b> · Dec 12 – 17, 2026 · 9 versions</summary>
<br>

> A new mark and startup, search as a command center, Checkout themed, Steam's own overlay back

<a name="v1-8-8"></a>

<details>
<summary><b>1.8.8</b> · Dec 17, 2026 · Steam's latest client renamed the classes behind most of its screens. The theme follows them, so its look is back on every page, dialog and window.</summary>
<br>

**Fixes and polish**
- **Steam's update**: the Library, game pages, Home, dialogs, settings, Friends, Downloads, the overlay and sign-in all take the theme's look again on Steam's new client.
- **Sign-in**: the Sparks and Splash backgrounds sit under the form again.

**Under the hood**
- **Steam's parts**: the theme reaches Steam's stores, dialogs, menus and services through one named list, so the next Steam update is fixed in one place.

</details>

<a name="v1-8-7"></a>

<details>
<summary><b>1.8.7</b> · Dec 16, 2026 · Colours redrawn, five presets to a mood plus a Systems group, and a Play colour that turns every Play button to your accent. A game's Workshop gets the hub's header card, Steam's own toasts each get a drawing of their own, and the review dialog takes the theme's look.</summary>
<br>

**Client**
- **Colours**: the presets are redrawn, five to a mood, each with an accent of its own, plus a Systems group; Custom sits beside Enhanced and can set Play's colour too.
- **Play colour**: Green, or Accent: every Play button in your accent, with Install turning grey beside it.
- **Toasts**: Steam's own notices each get a drawing: updates, sign-in, Remote Play, badges and rewards, events, Replay. Friends without a profile background get one for their kind of toast.
- **Review dialog**: Yes and No as the theme's segmented control, and Visibility as the theme's picker.
- **Controller Layout**: its window in the theme's grounds, title bar and cards, blurred with the other dialogs.

**Library**
- **Achievements page**: Steam's colours, switches and search field drawn as in the overlay's Achievements window, from one place.

**Community**
- **Workshop**: a game's Workshop shows the hub's header card with the Workshop's pitch in it, and its shelves, lists and filters in the theme's look.
- **Hub**: Store Page keeps the accent when an extension adds buttons before it, and the toolbar spans the page.
- **Discussions**: the post menu is the theme's popup panel; awards and names sit level.

**Fixes and polish**
- **Install and Play**: Install, Update and Resume, and Play in your accent, are deep enough for white text to read on every preset.
- **Review dialog**: Escape closes the Visibility list, not the dialog with your review in it.
- **Store game page**: a few rules that slowed the page as it loaded are gone.

**Under the hood**
- **Achievements**: one way to read your achievements and their sets, everywhere the theme shows them.

</details>

<a name="v1-8-6"></a>

<details>
<summary><b>1.8.6</b> · Dec 15, 2026 · Community profiles keep Steam's layout at the page width: showcases stay where their art meets the background, the side column and comments sit beside them, and every block is a see-through card over the art. Six Vivid colour presets, and Store pages that show demos as they should.</summary>
<br>

**Community**
- **Profiles**: Steam's own layout, filled out to the page width. The showcases keep Steam's place, so showcase art cut to meet the background lines up, full-width backgrounds included; the side column and the comments move out beside them, and the header, columns and showcases are see-through cards.
- **Error page**: Steam's "error communicating with the network" page is one card in the theme's look.
- **Comments**: Post Comment stays on the formatting row.

**Store**
- **Game pages**: a demo's Install and its full game join the Buy card, friends who want or own the game sit in a card, and the queue's buttons are one centred group.
- **Sales**: rows show the review score and a demo's Install Demo; the front page's price and button never squeeze.
- **Page width**: every Store and Community page holds its layout at Steam's 1200 px width.

**Client**
- **Settings**: six Vivid colour presets; Recent games click plays or opens the game page; Cards at start picks the overlay cards a game opens with; Blurred windows and Material work with the Game art backdrop.

**Fixes and polish**
- **Store country**: the wishlist sale count and the overlay's DLC card use your country's prices.

</details>

<a name="v1-8-5"></a>

<details>
<summary><b>1.8.5</b> · Dec 15, 2026 · Toasts drop their dark frame and build in part by part, with drawings for battery, controller, Steam and achievement toasts. The Library's Achievements page takes the theme's look with groups and friends to compare, and the overlay's cards go two to a page.</summary>
<br>

**Library**
- **Achievements page**: rarity tiers, the summary and the compare view read as the game page does. Group achievements sorts by game and DLC (Steam Hunters' groups with the companion plugin) or by rarity tier, Reveal hidden achievements shows their names before unlocking, and Compare to friends sits by the filters.

**Client**
- **Toasts**: the card is the whole toast, with a thin outline in its colour. It rises in, then its parts one by one, and the countdown carries the mark's gold spark. Battery low, controller, Steam and achievement toasts without game art draw their subject; Achievement art's Icon only becomes Drawing, a trophy in the tier's colour.
- **In-game overlay**: cards go two to a page, with Minimize all; Cards picks which buttons open the theme's card, and In the bar hides any of its figures. Steam's Game Overview and Achievements windows take the theme's look, and Game Recording's card sets shortcuts and picks the processes to record.
- **Achievement hover card**: in its tier's colour with its sparkles, on the game page and in the overlay.

**Fixes and polish**
- **Translations**: lines built from fragments, and features that matched Steam's English words, now work in every language.
- **Game pages**: hovering a popup no longer stalls the page.
- **Debug mode**: no stray errors from the overlay and toasts probing Steam's windows; the report times each script on its own.

</details>

<a name="v1-8-4"></a>

<details>
<summary><b>1.8.4</b> · Dec 14, 2026 · The in-game overlay is redesigned: a bar with your session and play time, and Steam's tools as cards over the game. Debug mode now shows the errors it keeps, in Theme settings and as a count on the rail.</summary>
<br>

**Client**
- **In-game overlay**: a bar at the foot of the game with its logo, the time, this session and your play time, and Steam's tools in the theme's icons. Achievements, Notes, Clock, Guides, Discussions, Workshop, DLC, Media, Friends, Controller and Game Recording open as cards over the game, two side by side; pin one to keep it on screen while you play. Overlay › Restyle the overlay brings Steam's back.
- **Developer tab**: the errors Debug mode keeps are listed live, with Clear, and a count shows on the rail's Settings and the overlay bar. Record works in every window, the overlay too, and the report adds each window's memory, load times and slow frames.
- **Millennium plugins**: a long plugin name ends in an ellipsis, and its version moves to the card's footer.

**Library**
- **Home**: Friend activity shows last session's posts at once while the feed loads.

**Fixes and polish**
- **Friends dock**: chats no longer stay out of the dock after switching back from a game.

</details>

<a name="v1-8-3"></a>

<details>
<summary><b>1.8.3</b> · Dec 14, 2026 · Window backdrop gains Mica beside Acrylic and blurs menus too. A chat over a Store or Community page becomes a window you can move and size, and the Wishlist and Home scroll without stutter or jumps.</summary>
<br>

**Library**
- **Non-Steam games**: your custom cover shows on the game page where Steam draws none, and the blurred art at the top follows a cover set while the page is open.
- **Home**: shelf grids no longer jump back while you scroll; the stage's Update resumes a queued or paused update.

**Client**
- **Window backdrop**: Acrylic becomes Desktop, with a Material setting for Acrylic or Mica on Windows 11. Menus are blurred too, and a restored window no longer shows its caption buttons over the backdrop.
- **Friends dock**: over a Store or Community page a chat opens in a window of its own; Steam's menus no longer close it. Chats › Movable lets you move and size a chat, and a double-click on its header puts it back.
- **Developer tab**: Debug mode and Record now cover the Store or Community page showing, and a slow frame names its cause.

**Store**
- **Wishlist**: scrolls smoothly, and is themed when the Store's heart opens it at /wishlist/; Share there copies a link to your list.

**Fixes and polish**
- **Splash**: recent games without art are no longer fetched every 15 seconds; the first Splash shows no English words.
- **Theme settings**: Record and Copy report no longer leave each other's label stuck.
- **Debug mode**: no stray errors from the news feed or an open news post.

</details>

<a name="v1-8-2"></a>

<details>
<summary><b>1.8.2</b> · Dec 14, 2026 · Your recent games can fill the rail's empty middle, and a new Developer tab helps with bug reports: a debug mode, a short recording for jitter or flashing, and a report to copy. Non-Steam games get a tidier game page.</summary>
<br>

**Library**
- **Non-Steam games**: Steam's "some information is unavailable" note becomes a card, the left column keeps its width, and Game page sections can hide it (Notices). Another game's news no longer shows on their page.
- **Game Properties**: no empty band above the settings when a game has no art, or with Game art off.

**Client**
- **Recent games on the rail**: Navigation › Rail › Recent games puts your last played games in the rail's free middle, as many as fit. A click plays one, a right click opens its menu, and the game you're in is marked.
- **Developer tab**: Steam developer mode switches Steam's own console and developer menus. Debug mode keeps the errors the theme would skip. Record traces the main window for 15 seconds, for jitter, flashing or freezes. Copy report puts all of it on the clipboard for a bug report, without your account, friends or folders.

</details>

<a name="v1-8-1"></a>

<details>
<summary><b>1.8.1</b> · Dec 13, 2026 · Every part of a game page can now be hidden, the tray lists your recent games, and a new Splash start shows your last games as you sign in. Package pages read like game pages, and a round of fixes from your reports.</summary>
<br>

**Library**
- **Game page sections**: hide the cover, the info card, How Long To Beat, News, the Post-Game Summary, Controller and Additional content, as well as the rest; the page closes up around what's left. Hiding Achievements or Friends who play now works.
- **News**: six cards across on a wide page.
- **Steam Families**: whose copy you play moves from the play bar to the info card, in full, with its Change; a game borrowed from your family no longer shows an "In library since" date.

**Client**
- **Tray games**: your recent games in the tray menu, as names or as icons only (#76).
- **Startup style › Splash**: your last five games' art as strips while you sign in, widening into Home's stage. The Logo entrance now deals its cards onto the Library before it lifts.
- **Dialogs**: a window that grows to fit stays centred.

**Store**
- **Packages and bundles**: laid out like game pages, with the same purchase boxes, features, notices and game rows.
- **Wishlist**: sorting the grid by release date matches the list, undated games last.

**Community**
- **Profiles**: level numbers centred in their badges, your own without the edge showing past the ring; the Steam ID and profile link keep their room in Steam's narrower browser view.

**Fixes**
- **Linux**: toasts and Settings open on the main window's screen with more than one monitor (#75).
- **New collection**: Cancel closes the dialog again (#78, thanks to p4tit0).
- **Exit game**: Home's Stop opens it in its own window; it no longer crashes or leaves black corners.
- **Blurred windows**: a chat window loses its blur when it closes, whichever tab it was on.

</details>

<a name="v1-8-0"></a>

<details>
<summary><b>1.8.0</b> · Dec 12, 2026 · A new mark, and a start that builds it piece by piece and greets you. The title bar's search becomes a command center for everything in Steam. Checkout, the cart, Community friends and the Store's game pages are redrawn, and the theme leaves the in-game overlay to Steam.</summary>
<br>

**Startup**
- **Logo entrance**: the main window builds the theme's new mark, greets you by name, then the mark settles into the title bar and your avatar into the profile. The status line marks a Steam anniversary, a wishlist sale or a theme update.
- **Startup style**: one setting for the whole start, **Sparks**, **Quiet** or **Steam**, in place of the separate splash and background ones. Your saved choice moves to the nearest.
- **Friends window**: no longer flashes or stays over the start; one left open when Steam closed still comes back.

**Search**
- **Command center**: the title bar's search finds games, friends, pages, settings and actions, over Store and Community pages too. **Navigation › Search › Game list** keeps the old way.

**Appearance**
- **Custom colours and fonts**: a colour picker for each colour, and any font installed on your computer, in any alphabet, on web pages too.
- **Acrylic**: a Window backdrop that shows the desktop, blurred, behind the windows you choose. It needs the Steam Enhanced Companion plugin, on Windows; without it nothing changes.
- **Tidier settings**: Appearance sits under Look, Accessibility, Glass & art and Menus, and the rail can hide Home and Friends.

**Library and downloads**
- **What's New**: your games' last posts show at once while the new ones load, and stay when they can't be read.
- **Downloads**: drag a scheduled or unscheduled game into Up Next, or send it there with the arrow key.

**Store**
- **Checkout**: the whole flow in the theme, the payment step included, with the field that's wrong outlined.
- **Cart**: prices on items and recommendations take the Store's price chip.
- **Game pages**: recent events fill their row, every card on the right has a heading, and Share, Embed and Report sit in the hero.
- **Lists**: bundles and the ranked list share one item row; the reminder button and checkboxes look the same on every page.
- **Logos**: a game's logo comes back after a failed lookup instead of dropping to its name.

**Community**
- **Friends**: your profile's background as the header, friends by state as even tiles, and Add a Friend in the theme's cards. Manage Friends works.

**Changed**
- **In-game overlay**: Steam's own again. The theme's overlay layout and its settings are gone; how dark the backdrop is stays yours to set.
- **Toasts and spinners**: the Compact toast and all spinners but **Refined** and **Classic** are gone.

**Fixes**
- **Play button**: never left hidden on a game page (#73).
- **Steam's beta client**: scripts that failed to load there run again (#65).
- **Startup on fast PCs**: a very short start no longer stops the theme from loading.
- **Personal Calendar**: the right day, month and weekday in every language.
- **Other languages**: buttons, dates and colour names have room for longer words.

</details>

</details>

<details>
<summary><b>1.7 · The Game Page</b> · Dec 1 – 11, 2026 · 24 versions</summary>
<br>

> The game page redesigned, Game colours, an emoticon picker by game, a quality pass

<a name="v1-7-23"></a>

<details>
<summary><b>1.7.23</b> · Dec 11, 2026 · Home's stage auto-switch now keeps switching games when Animations is set to Reduced, while still holding the hero push-in animation still.</summary>
<br>

**Home**
- **Auto-switch**: continues switching games and showing the progress bar under **Animations: Reduced** without running the hero's push-in zoom.

</details>

<a name="v1-7-22"></a>

<details>
<summary><b>1.7.22</b> · Dec 11, 2026 · A round of polish across Store and Community pages, uncropped art in Discounts & Events and friend hover cards, and new toggles for keyboard focus rings and Achievement Guide stat colours.</summary>

**Store**
- **Game pages**: Family Sharing and Steam notices use the gold notice band; the coming-soon box and off-topic review banner take the theme's card and notice styles; Buy's editions header sits inside the card; both `Explore event` buttons are themed.
- **Fixes**: Discounts & Events columns keep their art uncropped without background bars; recommendation friend avatars drop Steam's 1px padding; social linkbar chips align cleanly.

**Community**
- **Breadcrumbs**: unified into one row with chevrons and a current-page chip across all sites.
- **Discussions & Hubs**: Discussions gets stepper paging and a themed reply box; the Screenshots tab's search and `?` help sit cleanly in the toolbar.

**Client & Settings**
- **Hover cards & corners**: friend hover cards keep the game capsule's natural aspect ratio; discount badges and collapsed dock game icons follow **Corners**.
- **Appearance**: **Focus ring** toggles keyboard focus outlines on client and web.

**Plugins**
- **Achievement Guide & Augmented Steam**: **Web pages › Extensions › Achievement Guide colours** tints stat tiles and chips from its inline colours; Augmented Steam's WSGF certifications join the right-column cards.

</details>

<a name="v1-7-21"></a>

<details>
<summary><b>1.7.21</b> · Dec 9, 2026 · A game page's customer reviews are redesigned, with a summary card, filter chips and each review as a card. More of the page joins the cards: Early Access, the rows at its foot, review scores and awards. Backdrop on web pages gains an Off choice.</summary>

**Store**
- **Customer reviews**: a summary card with the share of positive reviews, All / Positive / Negative as chips, the other filters in the theme's menus, and each review as a card with its author's picture, name and counts, the theme's thumbs and vote chips.
- **Game pages**: Early Access and its discussions banner, the Steam Deck Top Played banner, What Curators Say, the age rating, Metacritic, OpenCritic and awards are cards; the score rows keep their tooltips.
- **Rows at a game page's foot**: More from the developer, More like this and the event block look like the front page's rows, their tiles lined up with the buttons, the wishlist heart on wide tiles.

**Client**
- **Backdrop on web pages**: a new Off choice hides the game art from the whole window while a Store or Community page shows.
- **Fixes**: the splash's board matches Home's height after a Reload UI.

**Plugins**
- **Augmented Steam, SteamDB, Achievement Guide**: their blocks in a game page's right column are cards like the theme's; HowLongToBeat's times read as a grid.

</details>

<a name="v1-7-20"></a>

<details>
<summary><b>1.7.20</b> · Dec 8, 2026 · Store game pages are now built of cards, and can show the game's own logo instead of its name. Pick which Store and Community pages the theme restyles, and find a batch of fixes from your reports on Community pages, in the tray and on the game page.</summary>

**Store**
- **Game pages in cards**: below the media, the page reads as two columns of cards: the Buy card, DLC, events, About, requirements and the right column's blocks. Blocks Steam leaves empty no longer leave a gap or a blank card.
- **Game title**: a new setting (Theme settings › Web pages) shows a game page's title as its name, the game's own logo, or the logo with the name under it.
- **Front page**: the featured slides show each game's logo, trimmed of its empty margins, or its title when it has none.
- **Faster**: price chips cost the page less work each time it restyles.

**Community**
- **Discussions**: a topic's first post keeps its author and date beside the avatar; its Quote and Award buttons use the theme's icons, and replies are cards like the first post.
- **Friends**: the side menu has the theme's icons and no underline on hover; Add a Friend is centred and each friend's picture has its status ring.
- **Inventory**: the game tabs centre their icon, name and count.

**Client**
- **Themed pages**: Theme settings › Web pages › Sites picks which Store and Community page groups the theme restyles; the rest look as Steam draws them.
- **Theme settings**: open in a window, an overlay or a panel beside the rail (Millennium › Theme settings open in); Settings search appears only in Steam's Settings window, not in plugins' windows.
- **Fixes**: the tray's Friends opens the Friends window with Steam closed to the tray; a long collection name in the game list shows whole on hover, its count centred; the splash's panels match Home's.

**Plugins**
- **Easy SteamGrid**: its buttons sit among the tools in the theme's look instead of over Home's Add shelf, its Home menu gathers collections into one submenu that scrolls, and its picker window has the theme's look.
- **HowLongToBeat**: the plugin's empty placeholder no longer shows over a game's art when HowLongToBeat has no times for it.

</details>

<a name="v1-7-19"></a>

<details>
<summary><b>1.7.19</b> · Dec 8, 2026 · Watch a game's live broadcast right on its Store page, pick the shape of profile pictures, and find more of the Store in the theme's look. The client also does less work opening menus and game page panels.</summary>

**Store**
- **Live broadcasts**: the LIVE chip on a game page plays the stream in the theme's viewer, with its chat beside it, Share and Pop out, picture-in-picture and a stats panel; with several streamers, a dropdown picks one. Steam's own player takes over when a stream can't play here.
- **New pages**: the News Hub, the Points Shop, The Community Recommends and the Discovery Queue page and its window now have the theme's look, and so does Steam's Set a reminder menu.
- **Plugins**: Augmented Steam's and Achievement Guide's parts on the wishlist and Augmented Steam's on the purchase box use the theme's controls.

**Appearance**
- **Avatars**: a new setting (Theme settings › Appearance) makes profile pictures Square, Rounded or Circle, in the client and on web pages.
- **The mark**: the title bar's and Theme settings' logo shows in its own colours.

**Client**
- **Faster**: opening a menu, Steam rebuilding its menus and opening a game's achievements panel no longer make the window lay itself out again for nothing.
- **Fixes**: Mark as private's In your library line has the Library icon; the emoticon picker's "from" line is in your language.

</details>

<a name="v1-7-18"></a>

<details>
<summary><b>1.7.18</b> · Dec 8, 2026 · The scroll-to-top ring now matches the Corners setting on every page, and changes the moment you pick another.</summary>

**Store and Community**
- **Scroll to top**: the ring keeps the button's corners on Store and Community pages, where it could keep the default ones, and follows a Corners change at once, without a reload or a scroll. The library game page's button too.

</details>

<a name="v1-7-17"></a>

<details>
<summary><b>1.7.17</b> · Dec 8, 2026 · The scroll-to-top button's progress ring keeps to the button's shape with every Corners setting.</summary>

**Store and Community**
- **Scroll to top**: with Square or Sharp corners, the ring that shows how far down the page you are follows the button's edge instead of bulging past its corners. The library game page's button too.

</details>

<a name="v1-7-16"></a>

<details>
<summary><b>1.7.16</b> · Dec 7, 2026 · Two Community fixes from your reports: the Friends page's Add a Friend button is centred, and a friend's many achievements stay inside their card in the Activity feed.</summary>

**Community**
- **Friends**: Add a Friend's label sits centred in its button.
- **Activity**: a long row of unlocked achievements wraps onto more lines instead of running off the card.

</details>

<a name="v1-7-15"></a>

<details>
<summary><b>1.7.15</b> · Dec 7, 2026 · Fixes from your reports: Home's stage keeps switching games, the settings windows come forward when asked for, and the emoji picker no longer flickers.</summary>

**Home**
- **Auto-switch**: games keep switching even when the timer under the thumbnail stalls, which could leave one game up for good.

**Settings windows**
- **Brought forward**: asking for Millennium Settings or the Library Manager while its window is open brings it to the front, and a window opened from another now opens on top of it.
- **Library Manager window**: Steam Enhanced's row, Customize and the Millennium settings button work there again.

**Chat**
- **Emoji picker**: pointing at an emoticon no longer makes the emoticons shrink and the picker flicker.

**Community**
- **Profile**: on your own profile with no featured badge, Steam's text fits inside its box.

</details>

<a name="v1-7-14"></a>

<details>
<summary><b>1.7.14</b> · Dec 7, 2026 · The game page's Copy stat looks like the play bar's other stats, and Steam's own copy row no longer shows under the bar.</summary>

**Game page**
- **Copy**: a family icon, its label over whose copy it is, as the other stats; Steam's "Change preferred copy" row under the bar is hidden for good.

</details>

<a name="v1-7-13"></a>

<details>
<summary><b>1.7.13</b> · Dec 6, 2026 · Window backdrop can leave Store and Community pages their own look, and Steam Families' copy row no longer makes the game page's play bar taller.</summary>

**Window backdrop**
- **Backdrop on web pages**: Browser look keeps the game's art around the page and on the client, and leaves a Store or Community page its own ground (Theme settings › Appearance).

**Game page**
- **Copy**: in a Steam Family with more than one copy of a game, whose copy you play shows as a stat in the play bar, with a Change that opens Steam's own chooser. The bar keeps one height, so the achievements card keeps the room for its rows.
- **Achievement rows**: in a short card the recent unlocks step aside when that makes room for another row of icons.

</details>

<a name="v1-7-12"></a>

<details>
<summary><b>1.7.12</b> · Dec 6, 2026 · Two new looks for the game page's play bar and main button, fewer whole-page restyles in the client and on Store and Community pages, and a Downloads page that stays quiet when nothing is downloading.</summary>

**Game page**
- **Play bar**: in its frosted card as before, or Open, straight on the game's art (Theme settings › Library).
- **Play button**: Solid as before, or Tint, a faint wash of its state's colour with the icon in that colour, on game pages and Home's stage alike.
- **Recordings and Screenshots**: two across, big enough to see, their length chips in the corner.

**Faster**
- **No whole-page restyles**: rules that made the browser restyle a whole window every time anything was added to it now key on the parts they style, in the client (chats, the game list, Library Home, game pages, dialogs) and on Store account pages, Community hubs, guides, discussions, profiles and the wishlist.
- **Home and scroll bars**: Home's stage no longer forces a layout while Steam builds the page, and scroll bars read every box before changing any.

**Downloads**
- **Nothing downloading**: just the empty state, in a rounded square with the title bar's downloads icon, without the zeroed speed figures and empty graph.

**Fixes**
- **Readable hover rows**: faint text on hovered and selected rows of the inventory, item store, recommender, friends pages and review chips meets AA contrast.
- **Achievement tiers**: their names are escaped in the theme's markup, so no translation can break it.

</details>

<a name="v1-7-11"></a>

<details>
<summary><b>1.7.11</b> · Dec 6, 2026 · The splash opens sooner after a Reload UI and shows its game's art and logo from the start, even when they're large custom images.</summary>
<br>

**Splash**
- **Art and logo at once**: the splash keeps small copies of its game's hero and logo and draws those straight away, so a custom picture of many MB no longer arrives after the splash has gone.
- **The logo shows**: a logo that loaded late, or on an HDR screen, is no longer lost for the next start, and one that fails is fetched again from Steam's copies.
- **Sooner**: the splash's own files load first, ahead of the rest of the theme, so it opens earlier after a Reload UI.

**Home**
- **A lighter first build**: Home measures before it changes anything and finds Steam's scroll box once the page is laid out, taking a long stall out of a Reload UI.

</details>

<a name="v1-7-10"></a>

<details>
<summary><b>1.7.10</b> · Dec 6, 2026 · Every Store and Community page now wears the theme's look, the inventory goes back to Steam's own layout, and Home's stage keeps one steady time, with a Full trailer background to choose.</summary>
<br>

**Community**
- **Every page** takes the theme's frame, buttons, avatars, menus, comments and footer, not only the redesigned ones (Steam's web chat, mini profiles and broadcasts stay Steam's).
- **New in the theme's look**: badges, a game's cards and the badge crafting reveal; achievements and stats; the friends pages; a profile's games; Workshop home, browse and item pages; screenshots, artwork and videos; groups and their events calendar; trade offers and the trade window; Community search.
- **Inventory**: back to Steam's own layout in the theme's look, so extensions built for it, like Steam Inventory Helper, no longer overlap it.

**Store**
- **Curators, developers, publishers and franchises**: their pages share the DLC hub's look, each with its picture, followers and Follow; the Curators home too.
- **Purchase boxes**: one look on a game's page and on bundle and package pages: a card, Add to Cart as the main button, prices as the shared chip, a bundle's savings in green.
- **Also restyled**: gift cards, a game's item store, About Steam, the Hardware & Software Survey, Steam & Game Stats, and the Interactive Recommender's tag suggestions.

**Home**
- **One clock**: a game switches when its thumbnail's bar fills, and the art's zoom moves evenly over the whole turn and on into the next game. Pointing at the stage no longer holds a game; pressing its thumbnail still pauses.
- **Auto-switch** is 6, 10 or 20 seconds, and the Screenshots background shows about one every 5 seconds, carrying on where the game left off next time round.
- **Full trailer**: a new Background art choice playing the game's whole trailer up to 1080p, the game switching when it ends. Micro-trailer is the short loop as before.
- **Splash**: its panels match the board Home last settled on.

</details>

<a name="v1-7-9"></a>

<details>
<summary><b>1.7.9</b> · Dec 6, 2026 · Achievements are counted the way Steam counts them, menus open over Store pages instead of under them, and a run of fixes from your reports.</summary>
<br>

**Achievements**
- **Steam's numbers**: a game page, Home's stage, the overlay and the Mastered toast count only the achievements you can earn, so a game whose DLC you don't own reads 40/40, not 40 of 100.
- **Achievement sets**: "1 base game set" and "11 DLC sets" are chips on one line, and the icons never run out of the card.
- **Overlay**: its list, tabs and rarity chips leave out unowned DLC's achievements too.

**Home and Library**
- **Friend activity** loads: one post without its details stopped Home's panels updating.
- **Panels** keep their columns and height after Home is shown before it's laid out.
- **Back to top** on the game list scrolls the list.

**Store and Community**
- **Menus**: right-click menus from the Library, the game list and the Friends dock open over a Store or Community page instead of under it, and so does the Home switch's menu.
- **Personal Calendar** and **Interactive Recommender** in the theme's look.
- **Game hover card**: tags, price, review score and Ignore / Wishlist buttons in the theme's look, the price in the screenshot's corner.
- **Front page**: an event's "Up to -90%" chip fits its caption, and the Steam Deck row's heading is its words alone.
- **Platform icons** in the theme's duotone glyphs, and the store bar's wishlist count centred.

**Millennium**
- **Brew Hub**: the Unofficial tab's Plugin / Theme filter as a segmented control, the tabs even, version lines whole.

</details>

<a name="v1-7-8"></a>

<details>
<summary><b>1.7.8</b> · Dec 6, 2026 · Steam Enhanced now speaks Steam's language: every word the theme adds follows the language Steam is set to, in all of Steam's 29 languages.</summary>
<br>

**Languages**
- **Steam's language**: the theme's own words (Home, game pages, dialogs, Friends, the overlay, toasts, Theme settings, Store and Community pages) show in the language Steam is set to. Steam's own words stay as Steam writes them.
- **29 languages** from the start, machine-translated in Steam's own terms; anything not yet translated shows English. Corrections from native speakers are welcome as pull requests to `locales/`.

**Progress and scrolling**
- **Scroll to top**: a rounded square whose edge traces how far you've scrolled, on Store and Community pages and the library game page.
- **Downloads**: the rail's ring and a game list row's icon trace a rounded square's edge too, in the accent.

**Store and Community**
- **One chip**: flags, deal tags, review scores and the ••• button share one size and one glass look, on the front page, Explore, search and game pages alike.
- **Sale pages** follow Steam's newer sale layout.
- **Right-click menu** over Store and Community pages: an icon on each row.

**Game page**
- **Below the summary strip**, Steam's own page again, laid out as Steam lays it out; your banner, Play and review form stay at the top.
- **Cards**: a trading card's badge is never taken for the section's art.

**Fixes**
- **Toasts in game** show a live game's current art, not a past season's.

</details>

<a name="v1-7-7"></a>

<details>
<summary><b>1.7.7</b> · Dec 5, 2026 · Every game you point at opens the same card, Downloads gets a page of its own, Library Manager opens where you choose, and the Community home joins the theme.</summary>
<br>

**Game card**
- **One card everywhere**: every Library cover, Home's panels and a game page's friends and feed open the theme's game card in place of Steam's, with the game's whole art.
- **The Store's view**: on a game page's feed, a game you don't own shows its reviews, release date, description, tags and the friends who own it.

**Downloads**
- **A new page**: a header for the current download with both its bars named, quieter rows in plain words ("Starts tomorrow, 6:54 AM", "Done yesterday"), solid cards with an Open panel style, and rows you drag to reorder the queue.
- **Numbers** read right in any language's format.

**Home and Library**
- **Random games**: a new panel on Home's board.
- **Play button**: one look everywhere, its state (download, update, last played) inside the button.
- **Headings**: Downloads and Library Home in Home's panel heading style; Recent Games and Play Next lift their first cover.
- **Game list**: a switch for each page it stands beside (Store, Community, Downloads).

**Game page**
- **The first screen** ends at the window's foot whichever panels are open.
- **Achievement rows**: one to three rows of icons in the achievements card; How Long To Beat back in the middle.
- **DLC** without art shows the game's header, and says whether yours is installed.
- **Reviews** in the feed fold with one Read more.

**Millennium**
- **Library Manager opens in**: a window of its own, a dialog over the client as before, or the page area beside the rail.

**Store and Community**
- **Community home** themed as a hub: its searches, sort and feed in the theme's look.
- **Profiles**: the More... menu fits its button with duotone icons, and VAC and game bans show again.
- **Store**: a gap above the store bar; similar games' art uncropped.

**Fixes**
- **Friends dock**: right-click on the folded rail opens Steam's own menus.
- **Home's stage** keeps switching after a click and follows the Animations setting.
- **What's New** stays up through a refresh or a failed feed.
- **Lighter**: the theme restyles only what changed when Steam adds an element.

</details>

<a name="v1-7-6"></a>

<details>
<summary><b>1.7.6</b> · Dec 4, 2026 · Staying on a game page no longer slows the whole client down, the theme does less work everywhere, and a game's collections are tags in its art's corner again.</summary>
<br>

**Faster**
- **Game pages**: a page left open no longer keeps Steam busy several times a second, its art shows sooner on a first visit and a revisit, and scrolling a long activity feed is lighter.
- **Everywhere**: hovering or something changing in one part of the window no longer makes the game page, Home, the rail and the game list redo their work; Steam's Settings pages stop running in the main window, and menus and dialogs style faster in every window.
- **Achievements page**: its sparkles rest until you point at a row.
- **Images** and **non-Steam games**: lighter image handling; a non-Steam game counts as installed everywhere, with no Install button and no "0 B".

**Game page**
- **Collections**: the game's collections are tags in the art's top-right corner again, each opening its collection.
- **How Long To Beat** runs under the whole band, and the achievements card shows one row of larger icons.

**Store and Community**
- **Wishlist**: the price filter reads prices like "Rp 150.000" properly.

**Theme settings**
- **A reset, offered once**: this update's notes suggest resetting Theme settings to their defaults, with a button to do it. Nothing changes unless you press it; your custom colours and Home's panels stay.

**Fixes**
- **Ctrl+Shift+R** asks before restarting Steam.
- **Overlay notes** with a steam:// link open read-only, so the link isn't lost.

</details>

<a name="v1-7-5"></a>

<details>
<summary><b>1.7.5</b> · Dec 3, 2026 · The main button gets a lighter, tinted look, game pages open faster, and Window backdrop reaches Store and Community pages.</summary>
<br>

**Game page**
- **Main button**: Play, Install, Stop and the rest sit on a faint tint of their colour, the icon lighting up as you point at it. The word sits small over the game's state: when you last played, or the size to install. Home's stage wears the same.
- **Play bar**: no stat repeats what the button says, and Favorite, Manage and the controller have no tiles until you point at them.
- **Faster**: resting the pointer on a game starts loading its page, and a game you've opened before shows its page at once.
- **Side cards** (Theme settings › Library): Friends who play, your review and Notes on the left of News and Activity (the default), or on the right.
- **Art**: a game's current hero, logo and header, where a newer game's art went missing or a game that changed its art showed the old one.

**Home**
- **Hidden panels: Hover**: pointing at the folded line raises the panels over the art.
- **Game colours** ease from one game to the next with the art.
- **Panels** no longer land a column into a page after a game launches.
- **What's New** asks again when its feed comes up empty at startup.

**Store and Community**
- **Window backdrop**: a page in Steam's window draws the game's art behind itself, as the Library does.
- **Art**: games' current art everywhere a page shows it.
- **Menus**: Browse, Recommendations and Categories in the theme's look; the wishlist and cart counts no longer hide behind their icons.
- **Store hero**: a DLC without a logo shows its game's, and the tabs read clearly over the art.

**Overlay**
- **Notes**: the column's fields take your typing with the overlay's browser open.

**Theme settings**
- **Rarity tiers: Still**: the tiers' colours without the twinkling.
- **Reset this page** clicks again.

</details>

<a name="v1-7-4"></a>

<details>
<summary><b>1.7.4</b> · Dec 3, 2026 · Home's stage gets a board of panels you choose and arrange, game pages a floating play bar with a filled main button, and the game's art can fill the window behind both.</summary>
<br>

**Home**
- **Panels**: What's New, Favorites, Recent games, Recently added, Your games, Friend activity, and one for each collection. Add, order, drag and resize them by hand; a button in the board's header turns its pages.
- **Games: Random**: other games from your library each time you come back to Home.
- **Panel style**: Open or Cards (the default).
- **Rest**: the art alone, once Home is left untouched for a while, 30 seconds included.
- **The stage** wears the game page's filled main button, and the featured game's colours with Game colours on.

**Game page**
- **Play bar**: one floating row, its main button filled in its action's colour, the stats beside it and the links in its ⋯ menu.
- **Friends who play** leads the side cards, above My review, and the achievements are wider.
- **No hero art**: the game's cover stands in, large and blurred.
- **Sooner**: the page no longer waits for art or text a game doesn't have.
- **Collections**: a game in several lists them all from the play bar.

**Theme settings**
- **Window backdrop** (off by default): the game's art, blurred, behind the window on game pages and Home.
- **Section style**: a game page's sections Open or in Cards (the default).
- **Reset**: a page's settings, or all of them, back to their defaults.
- **Menu windows**: Solid by default everywhere but Windows, where other systems could draw a black border round menus. Shadowed on Linux now asks Steam for see-through menu windows: an experiment, tell us how it looks on yours.

**Plugins**
- **[Game Theme Song](https://github.com/BambooFury/Game-Theme-Song)**: its play bar button and its window in the theme's look.

**Fixes**
- **Friends window**: it no longer opens by itself when Steam starts.
- **Achievements**: the card no longer stays in Steam's plain look after one failed request.
- **Pickers** list the whole library, where they stopped at 100 games.

</details>

<a name="v1-7-3"></a>

<details>
<summary><b>1.7.3</b> · Dec 2, 2026 · Non-Steam games' pages show sooner and lay out properly with the Steam Cartridges plugin, and Friends who play works while you're signed out of Friends. Fixes from your reports, too.</summary>
<br>

**Non-Steam games**
- **Sooner**: the page no longer waits for art and details the game doesn't have.
- **Steam Cartridges**: pages the plugin fills no longer squash the cover or overlap, and its achievements get the theme's card. A game with nothing to show has no empty space where a cover would be.
- **Steam's note** about non-Steam games is plain text, shown once.

**Fixes**
- **Friends who play**: signed out of Friends & Chat, the section no longer draws over Achievements, and its button signs you in.
- **Games with no achievements and no friends who play**: no stray line down the page.
- **Millennium settings**: when their window can't open on your Steam version, they open as a page, so you can still change the theme.
- **Store game pages**: third-party DRM, anti-cheat, account and EULA notices are back, at the top of Features.
- **Featured badge** (Edit Profile): the badges line up, and long names wrap instead of overlapping.

</details>

<a name="v1-7-2"></a>

<details>
<summary><b>1.7.2</b> · Dec 2, 2026 · On an ultrawide screen, a game page's art no longer takes the whole first screen.</summary>
<br>

**Game page**
- **Ultrawide**: the art stops at 60% of the window's height, cropped a little at its top and bottom, so more of what's under it shows without scrolling. 16:9 screens look the same.

</details>

<a name="v1-7-1"></a>

<details>
<summary><b>1.7.1</b> · Dec 2, 2026 · Game pages fit more window shapes: at 1080p, on an ultrawide screen and in a narrow or tall window, the parts under the art no longer run over each other.</summary>
<br>

**Game page**
- **Narrow windows**: the cover and the facts sit on top, and Friends who play and Achievements lead the side column under them.
- **Tall windows**: the cover no longer grows until it squeezes the rest.

**Fixes**
- **Achievements**: the icons stay inside their section instead of covering My review, and the rarity tiers fit a narrow column.
- **Resizing**: a window resized while the page is scrolled lays the page out again at once.

</details>

<a name="v1-7-0"></a>

<details>
<summary><b>1.7.0</b> · Dec 1, 2026 · The game page is redesigned: everything about a game in one band under its art, a Play button that says what's going on, a feed that reads like a story and a screenshot viewer of its own. Game colours lets a page take its accent from its art. An audit of everything changed since 1.6.0 fixed bugs across the theme.</summary>
<br>

**Game page**
- **One band under the art**: the cover, the description and facts, HowLongToBeat, friends who play and achievements, side by side on the first screen.
- **Main button**: Play, Install, Update or Stop with its icon, the game's state as its value and progress as a ring round the icon.
- **Play bar**: the game's links (Store page, Community, guides, DLC) sit in the bar, and its stats name the collection the game is in.
- **Facts**: review standing, Metacritic, when you got the game and Steam Deck support.
- **Activity feed**: back-to-back entries read as one, achievements as rows with their rarity, long posts folded, comments a click away, and a right-click menu on friends' entries.
- **News**: the game's posts as one carousel on top of the feed.
- **Screenshot viewer**: a screenshot opens beside its caption, likes and comments, with the post's others as a strip.
- **Loading**: the page shows in two steps, the art and then the band, instead of piece by piece.

**New**
- **Game colours**: Theme settings › Appearance › Game colours gives a game's page the accent and a faint tint of its art. Off by default.
- **Emoticon picker**: emoticons filed by game, a rail to jump between games, your recent ones and a name for the one you point at.
- **Profiles**: showcases in even grids, with compact game badges.

**Fixes**
- **Tray**: Friends opens the Friends window in front (#28).
- **Store trailers**: a trailer that breaks while playing recovers, or carries on from another source at the same place; opening a second one no longer stops it (#29).
- **Chats open in Window**: a message's toast, calls and clicks in the dock open Steam's chat window too.
- **HowLongToBeat**: games played over 1,000 hours show the right time, and an unplayed game's bar is empty.
- **Home shelves**: a shelf switched to a collection no longer keeps the old count and line.
- **Loading spinner**: Comet and Breathe animate everywhere again.
- **Library search**: Escape, Enter and Tab leave the field right after typing.
- **Store menus**: links, tiles and game rows light up when you point at them; date lists and group rows too.
- **Search fields**: pickers, System Information and System Report use the theme's search field.
- **First start**: settings from before the theme's own settings window are taken over.

**Accessibility**
- Visible focus rings in review dialogs, larger click areas on small dialog buttons, and readable times on hovered Friend activity rows.

**Under the hood**
- The dev hotkeys, all but the element picker (`Ctrl+Shift+E`), work only on a theming setup, so a stray press no longer opens one.
- Dead code and hidden parts removed, shared helpers in place of copies, and stale comments rewritten.

</details>

</details>

<details>
<summary><b>1.6 · Faster</b> · Nov 26 – 29, 2026 · 8 versions</summary>
<br>

> A faster client and Store, the stage's collection in Theme settings

<a name="v1-6-7"></a>

<details>
<summary><b>1.6.7</b> · Nov 29, 2026 · After Millennium updates the theme, a dialog now says what changed. Friends' games show their icons in the dock, Home shows every game's logo, and covers and rail buttons stop misbehaving.</summary>
<br>

**New**
- **What's new**: after an update, the newest changelog entry opens once in a dialog; Theme settings' version line opens it any time.

**Fixes**
- **Friends dock**: the game a friend is playing shows its icon instead of an empty square.
- **Home**: newer games show their logo, and the logo sits above the dark fade behind the game's facts.
- **Covers**: no more blinking in a collection's Wide view, and Home's wide first card no longer flips between two games.
- **Rail**: right after Reload UI, hovering a rail button no longer opens Steam's own small menu.
- **Game list**: hovering the selected game no longer shows Steam's blue behind it.
- **Theme settings**: the What's new line under the title can be clicked.

</details>

<a name="v1-6-6"></a>

<details>
<summary><b>1.6.6</b> · Nov 29, 2026 · Game pages build cleanly: switching between games no longer stacks a page's cards on top of each other, and the Achievements card no longer shows Steam's plain look first.</summary>
<br>

**Fixes**
- **Game pages**: switching back and forth between games could leave a page's cards on top of each other (DLC over Achievements and the activity feed); cards now take their place as Steam adds them, before they're drawn.
- **Achievements card**: it appears in the theme's look straight away, while a page builds and when you come back to it.

**Under the hood**
- Three folders tidied: the Settings window's stylesheets sit with its scripts, the settings system and the menus have folders of their own, and the dialogs are grouped by kind.

</details>

<a name="v1-6-5"></a>

<details>
<summary><b>1.6.5</b> · Nov 29, 2026 · Fixes for what you reported on GitHub: non-Steam games get a full play bar and launch from anywhere, logos sit above the art's fade with the play bar moved below the art, and a new Logo place lets you put a game's logo wherever you like.</summary>
<br>

**New**
- **Logo place: Free**: Theme settings › Library › Logo place; right-click a game's art › Move the logo to drag it anywhere over the art and size it from any corner. It snaps to the middle, thirds and edges (hold Shift to place it freely), the arrow keys nudge it and + / − size it, and each game keeps its own place.

**Fixes**
- **Non-Steam games**: the play bar shows the program a game runs and when you last played it, and no longer a player count; PLAY on the Home stage and on covers launches them.
- **Game page logos**: they sit above the art's fade, no longer darkened; the centred logo is a little bigger.
- **Game page play bar**: it sits below the art, clear of the logo, and the art fades into the page without a line or a band of the last game's colours.
- **Move and size the logo**: its Done button is no longer dimmed.

**Performance**
- **Game pages**: the logo's place is worked out only when it changes, and the art no longer scrolls on a 3D layer of its own.

</details>

<a name="v1-6-4"></a>

<details>
<summary><b>1.6.4</b> · Nov 28, 2026 · Fixes for what you reported in the Discord thread, and three things you asked for: Join game back in a friend's menu, your Steam Wallet under your avatar, and What's New as a Home panel. Typing in library search and opening menus get lighter too.</summary>
<br>

**New**
- **Join game**: a friend's right-click menu shows their game again (Join or Launch, Watch, its pages and your game's invites); Theme settings › Friends › Game actions hides them.
- **Wallet on the rail**: Theme settings › Navigation › Under avatar shows your name, your Steam Wallet balance, or both; the balance stays blurred until you point at it.
- **What's New on Home**: a Home stage panel of your games' news, added from the Home switch's right-click menu.

**Fixes**
- **Toasts**: a friend's game in a toast shows their game's art, not the one you're playing.
- **Store game pages**: the release date is a chip of its own under the title, easy to find.
- **Store menus**: no more dimmed page or flicker while a menu opens and closes.
- **Home stage**: a non-Steam game shows the hours you played it.
- **Rail buttons**: the Games chip shows the gamepad the rail uses.

**Performance**
- **Library search**: what you type reaches Steam after the letter shows, a burst as one search: no stalls while typing.
- **Menus and the Friends dock**: no forced layouts when a rail menu opens or the window is restored; the Store's back-to-top button reads the scroll once.

</details>

<a name="v1-6-3"></a>

<details>
<summary><b>1.6.3</b> · Nov 28, 2026 · Collection pages grow into a place of their own: a header that previews the game you point at, and Wide and List views beside the grid. Home scrolls and hovers lighter, the Store's pages restyle faster, and every window gets overlay scrollbars.</summary>
<br>

**Collection pages**
- **Header**: pointing at a cover shows that game in the header (its art, last played, achievements, friends); a new Collections tab in Theme settings sets whether the header scrolls away, folds to a band or stays, and its art.
- **Wide view**: each game's wide header art, sharp at high DPI.
- **List view**: a table with a column for every sort order; click a heading to sort, right-click a row for the game's menu, Play and Install in the theme's look. Big collections build and scroll smoothly.
- **Dynamic collections**: the filter editor looks like Library Filters, across the page; the sort picker stays in the header while it's open.
- **Ready to play**: when the Library shows only ready-to-play games, a button beside the sort picker (on Home shelves too) turns it off.

**Library**
- **Hover cards**: a card stays on its own game's cover when you move quickly; a download shows as a line under the name.
- **Cover chips**: one progress mark for the game downloading, queued games only on hover; the release chip lines up with the sort tag.
- **Covers**: the next rows load ahead of Steam's grids, so scrolled-to covers show at once.

**Performance**
- **Home**: no window-wide restyles while hovering covers, and no layout reads while scrolling (forced layouts ~25 to ~2 ms/s).
- **Store**: the front page's style passes cost about a third of before.
- **Main window**: cheaper style passes and menu checks on a big Home.

**Everywhere**
- **Scrollbars**: overlay thumbs in every window, shown while a box scrolls; no more gutters.

**Fixes**
- **Startup**: "Connecting…" no longer stays over the account chooser; four or more accounts fit on one row.

**Under the hood**
- Theme settings' picture drawings and the collection pages' parts in files of their own; the profiler's CSS probe finishes again and covers web pages.

</details>

<a name="v1-6-2"></a>

<details>
<summary><b>1.6.2</b> · Nov 27, 2026 · Fixes for the five bugs you reported this week, an in-game overlay whose buttons all answer the mouse, and a calmer Library Home: even spacing, sort labels written from the game, and counts that read the same everywhere.</summary>
<br>

**Overlay**
- **Clicks**: Back to game, Exit game and the foot of the column answer the mouse again; Steam's empty toolbar area no longer lies over them.
- **Game Recording**: the timeline sits beside the theme's column instead of over it, and no longer fills the middle of the overlay with a grey box.
- **Settings**: Steam's settings window keeps its size instead of growing while open.
- **Back to game**: shows the overlay shortcut you set in Steam, not always Shift+Tab.
- **Exit game?**: no black corners around the dialog.

**Library Home**
- **Spacing**: even sides and even room above every shelf; Add shelf moves beside Arrange shelves in What's New's header.
- **Sort labels**: a sorted shelf's label is a corner chip written from the game ("493 h", "Not played", a review's score).
- **Collections**: a tile's count is a chip and names take two lines; a one-game collection shows its cover larger.
- **Counts**: one format everywhere, "3,760 of 3,973" when filtered.
- **Hover cards**: no zero play time ("Not played yet"), names on two lines over a deeper fade.
- **Sort picker**: only the chosen row is marked; picking no longer pops a cover's card.
- **Shelves**: Recent Games and Play Next keep their gaps after the Home stage.

**Fixes**
- **Store search**: hidden, ignored and wishlisted games stay hidden when you filter them out (#15).
- **Store trailers**: the quality list opens upward, all its choices in view (#16).
- **Profiles**: a long Steam ID or profile link stays in the card, cut with an ellipsis (#17).
- **Downloads**: the button reads "Downloading 1 of 2 · 21%", not "1 of 221%" (#18).
- **Friend Activity**: a daily summary's picture no longer covers the friend's name, and its chip sits at the line's end (#19).

</details>

<a name="v1-6-1"></a>

<details>
<summary><b>1.6.1</b> · Nov 27, 2026 · Steam's Taskbar Preferences now shows the tray menu its switches build, and the tray follows them. Text on a hovered or selected row is easier to read everywhere, and the dock's right-click opens Steam's full friend menu.</summary>
<br>

**Settings**
- **Taskbar Preferences**: beside the switches, the tray menu they build; hovering a switch lights what it changes.

**Tray**
- **Statuses**: the header offers only the statuses Steam made rows for, Offline too; pages and modes share one set of tiles.
- **Downloads**: the download line opens Downloads.

**Friends**
- **Dock**: right-clicking a friend opens Steam's full friend menu (Voice, Favorite, Manage, Trading) in the theme's look.

**Readability**
- **Hover and selected rows**: faint text, labels and offline names switch to the muted tone, so they pass contrast in every colour preset, in the client and on web pages.
- **Offline**: the offline colour passes contrast on raised surfaces too.

**Fixes**
- **Millennium Settings**: the Extend label stays with Brew Hub's page or in another language.
- **Brew Hub**: its settings page works from the keyboard, and Copy ticks once it copies.
- **Store**: a bundle slide in the hero no longer shows one of its games' art; the Discovery Queue banner's arrow follows the colour preset.
- **Toasts**: on Linux, in-game toasts no longer fall back to compact after a wait.

**Under the hood**
- Motion uses the theme's easing tokens everywhere; files near 40 KB are split by section; timers and observers that could run after a feature stopped are cancelled.
- Dev tools: the dialog launcher, element picker, profiler, dev reload and toast preview each do more.

</details>

<a name="v1-6-0"></a>

<details>
<summary><b>1.6.0</b> · Nov 26, 2026 · A release for speed and care. The theme stops making Steam lay pages out again while it is still building them, so game pages, Downloads, Settings and the Store do a fraction of the work they did. About a thousand style rules are written so Chromium can look them up instead of testing every element. The code underneath is easier to keep right, and Theme settings can now pick the Home stage's collection.</summary>
<br>

**Faster** (the theme's own work, measured with its profiler, 1.5.7 → 1.6.0)
- **Store**: the front page 49 → 4 ms, a sale page 72 → 10 ms, a game's page 38 → 14 ms.
- **Game page**: 24 → 16 ms to open, with almost no forced layout (9 → 1 ms).
- **Library**: dragging a game into a collection 80 → 43 ms; four returns to Home 34 → 28 ms.
- **Downloads**: 28 → 15 ms during a download, the speed graph redrawn only for a new sample; opening the page 10 → 8 ms.
- **Settings**: six Steam Settings pages 6.4 → 3.6 ms.
- **Styles**: selectors keyed by `:is()` written out across the client and web pages, nearly halving the cost of the theme's rules in each style pass.

**Home**
- **Featured games**: choosing Collection in Theme settings shows a Collection row to pick it, in the same searchable list as Home's shelves. The Games row has the stage's icon.

**Fixes**
- **What's New**: 6 cards across keeps three-line summaries on a wide window.
- **Scroll to top**: on a Store or Community page that opens already scrolled, the button shows at once.
- **Community**: avatar rings in a profile's small header use the theme's online and in-game colours.
- **Support**: the error strip follows the colour preset.
- **Store**: 1.5.0's cached game details are cleared from storage.
- **Overlay notes**: links in notes open only web addresses.
- **Live views** (downloads, the overlay, news): a refresh asked for right away is no longer put off until the next tick.

**Under the hood**
- Reads of size and position wait for layout or come from resize observers; the profiler times web pages too, arming a site and loading first on its next visit.
- Duplicate animations share one set of keyframes; long procedures are split by what they do; every empty `catch` says why.
- The class map is rebuilt from the installed client; the settings list lives in its own file; the dev reload loads on first use.
- `dev/css-check.py` finds `:is()` keys Chromium can't index and writes them out (`--fix-is`); `dev/audit.py` flags timers, observers and catches without a reason.

</details>

</details>

<details>
<summary><b>1.5 · Every Setting</b> · Nov 25 – 26, 2026 · 8 versions</summary>
<br>

> Every Steam Settings page redesigned, a start on any page, a cleaner theme

<a name="v1-5-7"></a>

<details>
<summary><b>1.5.7</b> · Nov 26, 2026 · Library covers say at a glance what's ready to play, Home's shelves and What's New are easier to arrange and read, Brew Hub 1.2 looks native again, Millennium Settings can open as a window, an overlay or a page, and a Store game page keeps its long extras out of the way.</summary>
<br>

**Library**
- **Covers**: one chip in each cover's corner says ready, not installed or updating, with a progress ring; click it to play or install. Coming soon, pre-load and new to library get a chip of their own.
- **Covers**: Library settings for the chips, friends playing, the Steam Deck badge (on hover or always) and dimming uninstalled games.
- **Home shelves**: Arrange shelves from a button, each shelf drawn beside its card, ↑/↓ to move it. A shelf's name opens a searchable picker with Remove shelf, and expanding a shelf slides the ones below smoothly.
- **Home shelves**: resting on a cover opens its card sideways, the covers beside it making room. Sort by is one button naming the order.
- **What's New**: cards end level and fill the row, their summary rising over the art on hover, with settings for pictures, the summary and how many cards fit across. Its settings show a preview of what "Only show product updates" keeps.

**Store**
- **Game page**: Early Access, the developers' AI and mature content notes are chips in the hero, each opening its text in a dialog; the bug-report banner's discussions link moves into the Early Access one.
- **Game page**: review quotes and developers' promo sections wait behind one Read more.
- **Game page**: a game not out yet shows its release date as a row in Buy.

**Millennium**
- **Settings open in**: a new Millennium tab in the theme's settings. Window keeps Millennium Settings in a window of its own; Overlay opens it as a dialog over the client (Esc or a click outside closes it); Page shows it inside the main window, as Millennium does.

**Plugins**
- **Brew Hub 1.2**: its new Unofficial tab (plugins from GitHub) in the theme's look: the add field where search sits, cards with their versions and release state, GitHub and Link buttons, and Remove from list.
- **Brew Hub**: Details leaves no gaps for a missing picture, description or latest change; README sections and tables, and the plugin's own settings page (its narrow layout, "copied" note and copy box), match the theme.

**Fixes**
- **Brew Hub 1.2**: no longer makes the client redraw every couple of seconds, and Millennium Settings keeps its pages with it installed.
- **Settings**: the current page's accent bar shows again in Steam Settings, Game Properties and Millennium Settings; the theme's settings window marks its current tab the same way.
- **Store hero**: a sale's slide no longer repeats its art in a small card over the art's own title or offers a wishlist heart; its bar names the sale over its tagline, beside View in store.
- **Store game page**: the summary strip ends level with the trailers instead of stretching far below them.
- **Friends dock**: over a Store or Community page, its menus open whole and no longer close at once under a friend's card.
- **Game page**: opens and scrolls more smoothly, with no long pause while the logo is measured.
- **Theme settings**: settings that don't apply are hidden until they do; opening Theme settings again brings its window to the front.

</details>

<a name="v1-5-6"></a>

<details>
<summary><b>1.5.6</b> · Nov 26, 2026 · Offline friends now really shows them in the dock, open or folded.</summary>
<br>

**Fixes**
- **Offline friends**: Shown lists offline friends in the dock (Steam's Offline section and your categories) and in the folded dock, behind a "+N"; Hidden keeps the dock as before. The Friends window lists everyone.
- **Friends list**: a folded Offline header no longer shows a "Sorting alphabetically" tip for a hidden button, and fills its row.
- **Rail**: a menu opened on hover no longer shows its button's tip over it.
- **Theme settings**: Logo place and the offline settings have their own icons.

</details>

<a name="v1-5-5"></a>

<details>
<summary><b>1.5.5</b> · Nov 26, 2026 · Fixes from your reports, a setting for where a game's logo sits, and two for offline friends.</summary>
<br>

**Library**
- **Logo place**: a new setting (Library › Game page). Centred keeps the logo above the play bar; Steam's leaves it where Steam puts it, and Move and size the logo works (#14).

**Friends**
- **Offline friends**: the dock's Offline section folded, open, or hidden (#14).
- **Offline group members**: a group chat's members list with or without them (#14).

**Fixes**
- **Game page**: on Linux, the Steam Play compatibility line shows under the Description instead of behind the art (#10).
- **Library**: on Linux and macOS, the filter buttons' icons match what each does (#12).
- **Store**: a game's languages no longer stack one letter per line on narrow pages; the column headers show as icons there (#13).
- **Discussions**: the search field no longer covers Start a New Discussion (#14).
- **Friends dock**: View profile opens the profile (#14).
- **Toasts**: the stage works on Linux.

</details>

<a name="v1-5-4"></a>

<details>
<summary><b>1.5.4</b> · Nov 26, 2026 · Millennium's settings switch pages and keep the theme's look on Millennium 3.7 (beta).</summary>
<br>

**Fixes**
- **Millennium settings**: on Millennium 3.7, clicking a page no longer leaves you on General.
- **Millennium settings**: every page keeps the theme's design on Millennium 3.7; the Themes page no longer shows Millennium's plain card.

</details>

<a name="v1-5-3"></a>

<details>
<summary><b>1.5.3</b> · Nov 26, 2026 · The store's front page hero shows only art Steam provides, so no more blank tiles, and a promotion like the Steam Awards shows as its own art with one button.</summary>
<br>

**Fixes**
- **Store hero**: a promotion (the Steam Awards) no longer shows an empty white box where the logo goes (#11); art comes only from what Steam lists for each game, never guessed file names.
- **Store hero**: the large title shows at its full size when a game has no logo.

**Store**
- **Store hero**: a promotion shows its art and "View in store" alone, the button in the same place as on every other slide; tab names and the slide count read on pale art.

</details>

<a name="v1-5-2"></a>

<details>
<summary><b>1.5.2</b> · Nov 26, 2026 · Toasts in a game show on the stage every time, in fullscreen too, instead of only sometimes.</summary>
<br>

**Fixes**
- **Toasts in game**: the stage now lands in its place in a game's overlay every time; before, the overlay could keep the window in Steam's corner, and the toast never showed.
- **Toasts in game**: a toast that still can't take the stage shows as a compact card for Steam's full time, instead of closing unseen.

</details>

<a name="v1-5-1"></a>

<details>
<summary><b>1.5.1</b> · Nov 25, 2026 · Menus in their own window lose their black edges on Linux, and Corners gains a Square choice.</summary>
<br>

**Fixes**
- **Menu windows**: Solid, the default on Linux, now applies without being chosen; the Steam menu keeps no strip on its left, and a menu's window is filled behind it, so nothing past its corners shows black. Buttons and cards in menus keep the Corners setting's radius (#6).

**Settings**
- **Corners**: a Square choice; the choices now run from Square to Round.
- **Appearance**: Fine-tune grouped: font, corners, contrast and animations, then glass and game art, then menus.

</details>

<a name="v1-5-0"></a>

<details>
<summary><b>1.5.0</b> · Nov 25, 2026 · Every page of Steam's Settings has its own design: a card on top that shows what the page's settings do, drawn from Steam's own rows. Steam can start on a Store or Community page with the theme's Library beside it, the Friends window keeps its screen, and the whole theme went through a quality pass.</summary>
<br>

**Settings**
- **A card for every page**: Account, Friends & Chat, Family, Security, Notifications, Interface, Store, Library, Downloads, Storage, Cloud, In Game, Accessibility, Controller, Game Recording, Voice, Remote Play, Broadcast and Music each open with a card that shows the page's effect instead of repeating its rows: a preview, your games, a wireframe or a picture.
- **In Game**: the performance monitor and a toast drawn where they'll show, following the page's switches.
- **Accessibility**: a slice of the Library at your UI scale, with high contrast and reduced motion.
- **Controller**: Steam's own drawings of its hardware, lit for the kinds connected; a controller's Details shows its face buttons as games will (layout, Nintendo swap, universal glyphs, rumble); Advanced Settings maps which controller families go through Steam Input; Add a new controller shows the cable and the Puck's note.
- **Security**: Steam Guard's state as a phone with its code; Deauthorize marked as the dangerous one in any language.
- **Interface**: the start page and the beta badge read in any language.
- **Steam's Home**: with Home set to Steam's, the Home tab shows its own settings instead of the stage's: hide What's New or the Add shelf row.
- **One copy button**: Settings, Game Properties, group chat invites and System Information share one, ticked once copied.

**Client**
- **Start on a page**: with Start Up Location on the Store or Community, the Library loads once under the splash so the theme's game list is there beside the page, and the splash draws the page you start on.
- **Splash with Steam's Home**: Steam's Home drawn as the wireframe (What's New, a shelf, Add shelf) with the greeting and no game's art, in the startup window's background too (Splash art applies with the theme's Home). With no art, the words sit in the box's outline alone.
- **Toasts**: one card for every kind, with the Compact sample in Settings › Notifications in each kind's colour.
- **Menus over the Store and Community**: they open reliably, after Reload UI too.

**Fixes**
- **Friends window**: it reopens where you left it, on either screen, including a second screen with another scale (#4); after Reload UI it no longer reopens by itself.
- **Store**: the front page's event dots follow Steam's renamed class.
- **Announcements**: a post is dated by when it came out, not by its event's date, so a post about an event months ahead (Next Fest) no longer sits on top as new.
- **Game page**: clickable stats no longer show Steam's hover tile.
- **Wishlist**: a review summary the theme can't read is no longer shown as positive.
- **Focus rings**: back on the Store's front page tiles, navigation buttons, Next Fest and Replay.
- **Library Manager**: its reload asks first during a voice call, as the theme's Reload UI does.

**Under the hood**
- A release audit of every file changed since 1.4.0: dead code and CSS removed, raw colours, spacing, durations and blurs moved onto tokens, the web pages' controls onto the shared button, field, chip and card tokens, and stale comments rewritten.
- Fewer layout reads: the legal pages, purchase history, the Store's account and game pages and Community discussions no longer read layout on every scroll or change.
- Features clean up only their own marks when they unload: a JS reload (a theming aid) keeps the rail's buttons.

</details>

</details>

<details>
<summary><b>1.4 · Your Colours</b> · Nov 24, 2026 · 6 versions</summary>
<br>

> Theme settings in a window of their own, colour presets, a quality pass

<a name="v1-4-5"></a>

<details>
<summary><b>1.4.5</b> · Nov 24, 2026 · The Friends window opens where you left it every time, a second screen included.</summary>
<br>

**Fixes**
- **Friends window**: the theme keeps its place and screen and opens it there every time, from the dock's Open chat window too; if that screen is gone, it opens where Steam puts it (#4).

</details>

<a name="v1-4-4"></a>

<details>
<summary><b>1.4.4</b> · Nov 24, 2026 · A Friends window left open when Steam closes comes back at startup, where you left it.</summary>
<br>

**Fixes**
- **Friends window**: left open when Steam closes, it reopens at startup in its last place, a second screen included, as in plain Steam (#4).

</details>

<a name="v1-4-3"></a>

<details>
<summary><b>1.4.3</b> · Nov 24, 2026 · The overlay's Exit game? shows in full, positive review scores keep their colour under any preset, and button and chip labels sit centred.</summary>
<br>

**Fixes**
- **Overlay**: Exit game? opens in a window sized to Steam's smaller dialog and was cut off, buttons included; its window now fits the dialog.
- **Store**: positive review scores no longer follow the colour preset (mixed and negative never did).
- **Store game page**: the Buy row's labels are centred, View Your Queue included.
- **Game page**: the feature chips' labels (Single-Player, Achievements…) are centred.

**Under the hood**
- The element picker (a theming aid) captures again.

</details>

<a name="v1-4-2"></a>

<details>
<summary><b>1.4.2</b> · Nov 24, 2026 · Home gets its own settings tab and a switch in the title bar, menus stop showing black on Linux, and the splash and startup screens show the right game and account.</summary>
<br>

**Settings**
- **Home tab**: the Home stage's games, details, picker, auto-switch and background, and Steam's own Home as a choice, all in the settings window (the stage's menu edits the same).
- **Home switch**: a button beside Friends & Chat turns the theme's Home on or off; a right click opens the stage's menu.
- **Menu windows**: Solid drops the shadow and rounded corners around menus in their own window; on by default on Linux, where they showed black (#6).
- **Menu hints** and **Keyboard shortcuts**: each can be turned off. The Downloads card opens on hover with Menus open on hover.
- The settings window also opens from the Steam menu and Millennium's Library Manager.

**Fixes**
- The startup bar shows your account while Steam signs in.
- The splash shows the game Home's stage opens on, so its art moves into the stage for every Games choice.

**Under the hood**
- Files past 40 KB are split into parts beside them.

</details>

<a name="v1-4-1"></a>

<details>
<summary><b>1.4.1</b> · Nov 24, 2026 · A corner for the Stage toast, page-first rail clicks, and the Store, Community and Help drawing the theme's own icons.</summary>
<br>

**Settings**
- **Stage position**: a new Corner choice puts the Stage toast at the bottom right, where Steam shows its own.
- **Click opens**: now starts at Page; a right-click still opens the menu.
- Toasts, the overlay and startup read their settings directly, without a style read each time.

**Look**
- Store, Community and Help icons use the theme's duotone set, following the text colour and the colour presets.
- System Information and the System Report show the theme's hardware icons.

**Under the hood**
- Shared helpers replace copies across the client; Home's panels no longer measure on every update.
- A toast preview for development (`dev/`), and the README shows the web pages.

</details>

<a name="v1-4-0"></a>

<details>
<summary><b>1.4.0</b> · Nov 24, 2026 · The theme's settings move out of Millennium into a window of their own, with colour presets, new options for every area, and a pass over the whole theme for leaks, speed and consistency.</summary>
<br>

**Settings**
- **Theme settings**: a window of its own, from the rail's Settings menu or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>`</kbd>, with a search and a tab per area. Changes apply at once, everywhere.
- **Moved from Millennium**: the options under Millennium → Themes → Steam Enhanced are gone; your choices there carry over on the first start.
- **Colours**: thirteen presets, or Custom to set each colour yourself, with a contrast mark on each.
- **New options**: high contrast, game art in dialogs, the rail's buttons, labels and hover menus, when the splash shows and its art, a still startup background, game page sections, rarity tiers, game icons, how the Friends dock starts and where chats open, friend cards and profile backgrounds, the toasts' place, time, queue and achievement art, the overlay's first view, panels, views, clock and play time, which sites are themed and page width.

**Fixes and polish**
- The overlay no longer opens blank when its last view was switched off.
- Achievements on a game page no longer leave observers behind.
- Friends' header art and avatars load for newer games, and Steam's "?" picture no longer shows as an avatar on Home.
- Rebuilt dialogs (About Steam, Add a Non-Steam Game, EULA, install, uninstall, System Information) show from their first frame.
- Search fields on Community guides and discussions are the theme's own, with a focus ring; the new-topic form shows focus too.
- Store account, wallet, phone, purchase history and licenses pages, sale trailers and Community buttons use the shared buttons, cards and menus.
- 32 px hit targets on the library's page arrows, Home's buttons, call tools and Store account pages.

**Under the hood**
- Theme updates no longer read layout while Steam changes the page: Home's stage, notifications, the friends list, the emoticon picker, Steam Settings, dialogs and SteamGridDB measure only when something resizes.
- Teardown cleans up everything it adds, for live reloads.
- Colours, corners, timing and stacking follow the theme's tokens throughout; dead rules and stale notes removed.

</details>

</details>

<details>
<summary><b>1.3 · A New Home</b> · Nov 21 – 23, 2026 · 3 versions</summary>
<br>

> Library Home drawn by the theme, library menus, a contrast and focus pass

<a name="v1-3-6"></a>

<details>
<summary><b>1.3.6</b> · Nov 23, 2026 · Friend chats as bubbles with a call bar, group chats in the dock, Group Settings and a dozen dialogs rebuilt, and a new startup.</summary>
<br>

**Friends**
- **Chats**: one-to-one chats as bubbles, with a rail of your open chats and a call bar for voice.
- **Friends dock**: group chats with a call bar and menus for their channels and members. The chat header's buttons share one line.
- **Menus**: the voice channel, message and member menus match the rest.
- **Group Settings**: led by the chat, its pages as tabs, every page in the theme's cards, rows and switches. Invite links show their time left and copy in one click.
- **Notifications** for a group chat: the levels as clear choices, each saying what it does.

**Dialogs**
- Rebuilt: a friend's Nickname and Notifications, Report content, Steam's friend picker (now a checklist), CD Keys and the Hardware Survey.
- Delete and revoke confirms are a compact card with a red action.

**Client**
- **Startup**: a new mark, a two-step bar, the Library drawn in as a wireframe, and a welcome back into the Library. Failed sign-ins and Steam Guard restyled.
- Store and Community pages and Steam links open after a game has run.
- Reload UI asks first during a voice call.

**Fixes and polish**
- Menus over a Store page stay on top of it.
- Startup no longer stalls after a reload during a voice call.
- The game page's Status stat lines up, and Play shows when it's busy.
- One look for initials tiles and eyebrows; missing focus and fallback states added.
- The link icon is duotone like the rest.

**Under the hood**
- Header, splash and web images recorded by one script (`dev/brand-art.js`).
- A startup preview and a dialog launcher for development (`dev/`).
- Duplicated helpers and styles folded into their shared versions.

</details>

<a name="v1-3-5"></a>

<details>
<summary><b>1.3.5</b> · Nov 22, 2026 · Friends menus and the tray menu in the theme's style, Game Properties redesigned, new keyboard shortcuts, and a faster client.</summary>
<br>

**Library**
- **Game Properties**: a redesign. Every setting row has the same layout and an icon of its own, and the game's hero art runs across the top of the window.
- **Right-click menus**: Home's and the game page's small menus and the text menu now match the game menu. The game menu also handles non-Steam games.
- **Dialogs**: Mark as Private and Exit Game rebuilt like the other dialogs, with the game's art, its name and a clear red action.

**Friends**
- **Friends dock**: the folded rail is in labelled sections (Chats, Favorites, Playing, Online, Groups), each person shown once. The rest go in a searchable flyout.
- **Menus**: the friend menu and the friends list's game, category and group chat menus all use the library menus' style.

**Client**
- **Tray menu**: you and your status first, then the download in progress, your recent games, Steam's pages as icon tiles, and Exit Steam in red.
- **Shortcuts**: <kbd>Ctrl</kbd>+<kbd>`</kbd> opens Steam Settings, <kbd>Ctrl</kbd>+<kbd>1</kbd> Millennium, <kbd>Ctrl</kbd>+<kbd>R</kbd> reloads the UI and <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> restarts Steam. The Settings and Steam menus show them on their rows.
- **Account menu**: each row says what it does.
- **Notifications**: tidier times, sale art and avatars.

**Plugins**
- **Brew Hub 1.1.0** support.

**Fixes and polish**
- Restart Steam works from every window.
- A game's Play row keeps its green when the menu has no bar.
- The friends dock keeps its list when the game list scrolls.
- Popups over Store pages get the theme's look.
- Exit Game and Delete Collection share one red button. A group's initials match in the dock and in its menu.
- 32 px hit targets and readable highlighted rows throughout.

**Under the hood**
- Each window loads the theme's stylesheets through a single import, so a full style pass is faster (about 58 ms down to 43 ms on Home).
- The theme's update passes no longer force layouts.
- A performance profiler for client windows (`dev/perf.js`, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>).
- One segmented control, danger button, card and chip everywhere. Shared helpers for library art, relative times and initials.

</details>

<a name="v1-3-0"></a>

<details>
<summary><b>1.3.0</b> · Nov 21, 2026 · A theme-drawn Library Home, rebuilt library menus and collection dialogs, and a release-wide pass on contrast, focus and motion.</summary>
<br>

**Library**
- **Library Home**: a cinematic stage for your recent games, favourites, a collection or your newest additions, over a board of panels: Favorites, Collections, Recently added and Friend activity. It fits the window, never scrolls, and you set all of it up from its own menus.
- **Right-click menus**: a game's menu has no submenus: Play, Favorite, Files, Hide and Uninstall sit in a bar over the rows, and Collections opens the theme's picker. Collection menus match.
- **New Collection** and **Delete Collection** dialogs rebuilt.
- **Library Filters**: one row of chips per section and a Clear button, over Store pages too.
- **Columns**: the game list and Friends dock scale with the window, fold away on small windows, and keep an adjusted width as a share of the window.

**Client**
- **Announcements** on the rail, with a news feed and right-click shortcuts.
- **Steam menus** keep their shadow, stay open when a Store page takes the focus back, and keep the windows they open in front.
- **Friends & Chat**: a click opens the menu, a right-click shows or folds the dock.
- **Game page**: a red Stop state for the play button.

**Store**
- **Store front**: event takeover art and a full-width take-under banner.
- **Steam Charts**: whole rows clickable again after Steam changed its markup.

**Plugins**
- **Brew Hub** support.

**Fixes and polish**
- Count badges, play buttons and faint labels now meet WCAG AA contrast.
- Every control the theme builds shows keyboard focus and has a 32 px target.
- Reduced motion also covers the library menus, the overlay's views and the snooze glow.
- The Game Properties settings icon is back, Brew Hub's Refresh hides when it should, and New Collection keeps the type you picked.
- Listeners, videos and background checks are released when they're done, and pause while Steam is hidden.

**Under the hood**
- The settings menu and the picker live in one shared place, and every image works through one fallback chain.
- New release checks: an audit of the whole theme and a design check of its rules.

</details>

</details>

<details>
<summary><b>1.2 · Store and Community</b> · Nov 18 – 20, 2026 · 2 versions</summary>
<br>

> Appearance settings, the Store and Community redesigned, one look for icons and menus

<a name="v1-2-1"></a>

<details>
<summary><b>1.2.1</b> · Nov 20, 2026 · Two fixes on top of 1.2.0.</summary>
<br>

**Fixes**

- **Menus with reduced motion**: with Steam's Reduce Motion or the theme's Animations: Reduced on, the theme's menus (the rail's page menus, Announcements, Downloads, Settings) opened in the wrong place, and over a Store or Community page some didn't show at all. They now open where they belong.
- **Library Manager settings**: the segmented controls and switches (Animations, Corners, Glass effects...) snapped back to their old value after a click. They now keep the value you pick.

</details>

<a name="v1-2-0"></a>

<details>
<summary><b>1.2.0</b> · Nov 18, 2026 · Appearance settings, a redesigned Store and Community, and one look for every icon, menu and search box.</summary>
<br>

**Settings**
- **Appearance tab**: Font (SN Pro by default, Xmind or Steam's Motiva Sans), Animations, Glass effects and Corners.
- **Library Home stage**: cycling speed, tray, height, strip and details, each a setting.
- **Adjustable widths**: drag the game list or the Friends dock to the width you want.
- **Web pages**: keep the theme on the Store and Community, or switch back to Steam's own.

**Client**
- **Navigation rail**: Store, Library, Community and Profile open menus of their pages, with the one you're on lit.
- **Downloads card** from the rail, a redesigned **account menu** and **Steam menu**, and tips on every title-bar button.
- **Title-bar search** with the game-type picker, and one search field across the client.
- **Millennium settings** and the **Library Manager** redesigned.
- **Game page**: status as a stat, clickable stats and achievement tips across the whole tile.
- **Icons**: duotone, in the text colour everywhere.

**Store**
- **Wishlist** around an options column, with a grid view.
- **Search**, **Cart**, **Age check** and **Checkout** redesigned.

**Community**
- **Reviews**, **guides**, comment threads and the hub header redesigned; hub Group Chat opens in the Friends dock.
- **Formatted text** (quotes, code, tables, spoilers) in one look on guides, posts, comments, reviews and profiles.
- **One search field** and **one breadcrumb trail** across the Store, Community and Support.

**Under the hood**
- Type and spacing on token scales, a split core, and large files split into parts.

</details>

</details>

<details>
<summary><b>1.1 · Plugins</b> · Nov 15, 2026 · 1 version</summary>
<br>

> Settings in Millennium, six plugins themed, one loading spinner

<a name="v1-1-0"></a>

<details>
<summary><b>1.1.0</b> · Nov 15, 2026 · Theme settings inside Millennium, six plugins themed to match, and one loading spinner everywhere.</summary>
<br>

**Settings**
- **Theme settings in Millennium**: Startup, Library, Overlay and Toasts tabs, no files to edit.
- **Accent colour**: pick it in Millennium's colour picker and the whole theme follows.
- **Loading spinner**: one spinner across the client and the web, in five styles (Refined by default). The splash screen follows your choice.

**Plugin support**, each themed to match when installed
- **[[Extendium](https://github.com/BossSloth/Extendium)](https://github.com/BossSloth/Extendium)**: Chrome extensions inside Steam's browser.
- **[[Size on Disk](https://github.com/k0d13/steam-size-on-disk)](https://github.com/k0d13/steam-size-on-disk)**: disk space per installed game.
- **[[Player Count](https://github.com/swindlesmccoop/playercount-badge)](https://github.com/swindlesmccoop/playercount-badge)**: live player counts, replacing the theme's own.
- **[[ProtonDB Library Badges](https://github.com/Yohlo/protondb-library-badges)](https://github.com/Yohlo/protondb-library-badges)**: compatibility tiers for Linux and Steam Deck.
- **[[Achievement Manager](https://github.com/madmaxgrey/AchievementManager)](https://github.com/madmaxgrey/AchievementManager)**: unlock and lock achievements.
- **[[SteamGridDB](https://github.com/DevsNate/SteamGridDB-Millennium)](https://github.com/DevsNate/SteamGridDB-Millennium)**: custom grids, heroes, logos and icons, with a redesigned window.

**Client**
- **Window cover and splash entrance** when Steam starts.
- **Menus**: submenus sized to the themed menu.
- **Overlay**: Settings fills its window, with a lighter modal veil.

**Community**
- **Market** and **Discussions home** redesigned, with smooth trailer playback.

**Under the hood**
- One shared token set for client and web, scoped client loading, and a full audit: dead code removed, performance and memory-leak fixes.

</details>

</details>

<details>
<summary><b>1.0 · The First Release</b> · Nov 13, 2026 · 1 version</summary>
<br>

> The first public release

<a name="v1-0-0"></a>

<details>
<summary><b>1.0.0</b> · Nov 13, 2026 · The Steam you always wanted. The first public release of Steam Enhanced, a Millennium theme that imagines what the Steam desktop client should look like.</summary>
<br>

**Client**
- **Library Home**: a cinematic hero stage over your recent games, with a glass tray of news, favourites and collections.
- **Game pages**: two columns, HowLongToBeat bars and achievement rarity tiers. Finish a game and it turns gold: *Mastered*.
- **Collections**: one view for one or all collections, grid or list, with drag and drop.
- **Friends dock**: grouped by game, collapsible to a slim rail, with Steam chat beside it.
- **Downloads**: live network and disk speed on a running graph, with Up Next underneath.
- **In-game overlay**: playtime stats, a rail of views and a drawer for the open one.
- **Startup, toasts, notifications, settings and dialogs**, all redesigned.

**Store, Community & Support**
- A cinema store front, redesigned game pages, browse pages, account pages and legal documents.
- Profiles, Activity, Hubs, Discussions and Inventory on the Community.
- Every Steam Support page.

</details>

</details>
