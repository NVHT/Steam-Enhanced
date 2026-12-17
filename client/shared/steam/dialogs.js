/*
 * Steam's parts, part 2 of 6 (continues stores.js): its modal calls and dialogs.
 */
((SE) => {
  const { run, steam } = SE;
  const fnSource = (fn) => (typeof fn === 'function' ? run(() => Function.prototype.toString.call(fn)) || '' : '');
  const exportWhere = (req, id, test) => steam.exportsOf(req, id).find((v) => typeof v === 'function' && test(fnSource(v))) || null;
  // Steam's own menus' rows ('Steam Root Menu'…), read off its (hidden) menu-bar buttons; the menu's
  // props sit a few levels above its button (60: client/header/menu/api.js's cap too)
  const rootMenuItems = (title) => {
    for (const button of document.querySelectorAll(`.${SE.C.RootMenuBar} .${SE.C.RootMenuButton}`)) {
      const items = SE.fromProps(button, 60, (p) => (p.title === title && Array.isArray(p.menuItems) ? p.menuItems : null));
      if (items) return items;
    }
    return null;
  };

  steam.define('showModal', {
    note: 'Steam’s modal call, show(element, window, options): client/shared/steam-confirm.js',
    module: {
      marks: ['Conflicting popout options'],
      pick: (src, id, req) => exportWhere(req, id, (s) => s.includes('bHideMainWindowForPopouts:!0')),
    },
  });

  steam.define('confirmDialog', {
    note: 'Steam’s confirm dialog and the React its module uses: client/shared/steam-confirm.js',
    module: {
      marks: ['bProgressDialog', '#Error_FailureNotice'],
      pick: (src, id, req) => {
        const Dialog = exportWhere(req, id, (s) => s.includes('bProgressDialog'));
        const [, alias] = src.match(/([\w$]+)\.useId\(\)/) || [];
        // The module build binds React inside its chunk (not an import): Millennium's copy of it
        const React = (alias && SE.importOf(src, alias, req)) || steam.get('react');
        return Dialog && React?.createElement ? { Dialog, React } : null;
      },
    },
  });

  // Its m_mapModalManager: window → manager
  steam.define('modalManagers', {
    note: 'Steam’s modal managers by window: Friends dock, Millennium settings',
    module: {
      marks: ['Stomping CModalManager'],
      pick: (src, id, req) => steam.exportsOf(req, id).map((v) => v?.m_mapModalManager)
        .find((map) => typeof map?.get === 'function' && typeof map.set === 'function'),
    },
  });

  /*
   * ModalPosition: the frame of every in-window dialog (the dim behind it, Esc and a click outside
   * through onEscKeypress). Millennium exports it, but finds it by a search that can miss on a
   * newer Steam, so Steam's modules are the fallback: its component reading the frame from context
   * (`….ModalPosition ?? frame`), by code, not its classes (the module build has no names for them).
   * No leading dot in the mark: Millennium rewrites a `.Name` string in a theme script as a selector.
   */
  const isComponent = (value) => typeof value === 'function' || Boolean(value?.$$typeof);
  steam.define('modalFrame', {
    note: 'Steam’s dialog frame, ModalPosition: client/settings/millennium/',
    live: () => {
      const exported = window.MILLENNIUM_API?.ModalPosition;
      return isComponent(exported) ? exported : null;
    },
    module: {
      marks: ['onEscKeypress', 'ModalPosition??'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v === 'function' && String(v).includes('ModalPosition??')),
    },
  });

  // exit(gameid, appid, accepted, canceled, window)
  steam.define('exitGameDialog', {
    note: 'Steam’s Exit game? prompt: client/home/stage/play-state.js',
    module: {
      marks: ['#GameAction_ConfirmExitGameTitle'],
      pick: (src, id, req) => exportWhere(req, id, (s) =>
        s.includes('#GameAction_ConfirmExitGameTitle') && s.includes('fnAccepted') && !s.includes('strDescription')),
    },
  });

  // open(window)
  steam.define('backupRestore', {
    note: 'Steam’s Backup and Restore: client/navigation/nav-rail.js',
    module: {
      marks: ['#BackupApps_Title', 'GetBackupsInFolder'],
      pick: (src, id, req) => {
        // The module build: the function the Steam menu's row calls, by its name in the chunk
        if (req.base) {
          const name = /#Menu_BackupRestore\x60,onClick:[\w$]+=>\{([\w$]+)\(/.exec(src)?.[1];
          const open = name && steam.local(src, name, req, id);
          return typeof open === 'function' ? open : null;
        }
        // Only that small module (webpack): a chunk holding the words exports hundreds of others
        const exports = steam.exportsOf(req, id);
        return (exports.length <= 2 && exports.find((fn) => typeof fn === 'function' && fn.length === 1)) || null;
      },
    },
    // The module build keeps it private: the Steam menu's own row, which takes the window too
    live: () => rootMenuItems('Steam Root Menu')?.find((item) => item?.name === '#Menu_BackupRestore')?.onClick,
  });

  steam.define('rootMenuItems', {
    note: 'A Steam menu’s rows (arg: its title, \x22Games Root Menu\x22): client/navigation/nav-rail.js',
    live: rootMenuItems,
  });

  steam.define('renameDialog', {
    note: 'Steam’s Change profile name dialog: client/header/menu/account.js',
    module: {
      marks: ['ChangePersonaDialog', 'Dialog_ChangePersonaName'],
      pick: (src, id, req) => exportWhere(req, id, (s) => s.length < 2000 && s.includes('ChangePersonaDialog')),
    },
  });

  steam.define('renameMenu', {
    note: 'Steam’s profile name menu: client/header/menu/account.js',
    module: {
      marks: ['Dialog_ChangePersonaName', 'setPersonaNameEresultCallback'],
      pick: (src, id, req) => exportWhere(req, id, (s) => s.includes('setPersonaNameEresultCallback') && s.includes('ownerWindow')),
    },
  });

  // Its class component export (the other export, the background, is a plain function)
  steam.define('miniProfile', {
    note: 'Steam’s MiniProfile card: client/friends/dock/friend-card.js',
    module: {
      marks: ['community_data_override', 'miniProfileBackdropBlur'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) => typeof v === 'function' && v.prototype?.render),
    },
  });
})(window.__se);
