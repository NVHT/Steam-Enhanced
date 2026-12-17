/*
 * Steam's parts, part 3 of 6 (continues dialogs.js): its context menus.
 */
((SE) => {
  const { steam } = SE;

  steam.define('gameMenuClass', {
    note: 'Steam’s library game menu class (BuildManageSubmenu), when exported: client/library/game-menu.js',
    module: {
      marks: ['BuildManageSubmenu'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v?.prototype?.BuildManageSubmenu === 'function'),
    },
  });

  steam.define('contextMenuManagerClass', {
    note: 'Steam’s context menu manager class (CreateContextMenuInstance): client/library/game-menu.js',
    module: {
      marks: ['m_rgActiveSubmenus', 'm_setHiddenMenus'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v?.prototype?.CreateContextMenuInstance === 'function'),
    },
  });

  // Its m_mapManagers: window → this window's context menu manager
  steam.define('contextMenuRegistry', {
    note: 'Steam’s context menu managers by window: client/shared/popups/popup-layer.js',
    module: {
      marks: ['GetContextMenuManagerFromWindow', 'm_mapManagers'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) =>
        typeof SE.run(() => v?.m_mapManagers?.get(window))?.CreateContextMenuInstance === 'function'),
    },
  });

  // show, the menu component, its options and launch source, from the call Steam makes on a right click
  const CALL =
    /\(0,([\w$]+)\.([\w$]+)\)\(\(0,[\w$]+\.jsx\)\(([\w$]+)\.([\w$]+),\{overview:[\w$]+,client:\x22mostavailable\x22,launchSource:([\w$]+)\.([\w$]+)[^}]*\}\),[\w$]+,\(0,([\w$]+)\.([\w$]+)\)\(\)\)/;
  // The module build calls them by their names in the chunk: show(jsx(Menu, {…launchSource: 600…}), e, options())
  const CHUNK_CALL =
    /([\w$]+)\(\(0,[\w$]+\.jsx\)\(([\w$]+),\{overview:[\w$]+,client:\x60mostavailable\x60,launchSource:(\d+),[^}]*\}\),[\w$]+,([\w$]+)\(\)\)/;
  steam.define('openGameMenu', {
    note: 'Steam’s game right-click menu and its show call: client/library/open-game-menu.js',
    module: {
      marks: ['mostavailable'],
      pick: (src, id, req) => {
        if (req.base) {
          const c = CHUNK_CALL.exec(src);
          const [show, menu, options] = c ? [c[1], c[2], c[4]].map((name) => steam.local(src, name, req, id)) : [];
          if (typeof show !== 'function' || !menu || typeof options !== 'function') return null;
          return { show, menu, options, launchSource: Number(c[3]) };
        }
        const m = CALL.exec(src);
        if (!m) return null;
        const from = (alias, name) => SE.importOf(src, alias, req)?.[name];
        const show = from(m[1], m[2]);
        const menu = from(m[3], m[4]);
        const options = from(m[7], m[8]);
        if (typeof show !== 'function' || !menu || typeof options !== 'function') return null;
        return { show, menu, options, launchSource: from(m[5], m[6]) };
      },
    },
  });

  // arg: which of the menu bar's modules; { id, req, src }, read by client/header/menu/api.js
  const MENU_MARKS = {
    menus: ['disabledItemClass', 'parentalFeature', 'menuItems'],
    submenu: ['OnSubMenuMouseEnter', 'bInGamepadUI'],
    registry: ['m_mapManagers', 'GetContextMenuManagerFromWindow'],
  };
  steam.define('menuModule', {
    note: 'The menu bar’s modules (arg: menus, submenu, registry): client/header/menu/api.js',
    module: {
      marks: (key) => MENU_MARKS[key] || ['\0'],
      pick: (src, id, req) => ({ id, req, src }),
    },
  });
})(window.__se);
