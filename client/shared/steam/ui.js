/*
 * Steam's parts, part 6 of 6 (continues services.js): React, its tooltip, and class names read
 * from Steam's source.
 */
((SE) => {
  const { run, steam } = SE;
  const fnSource = (fn) => (typeof fn === 'function' ? run(() => Function.prototype.toString.call(fn)) || '' : '');

  steam.define('react', {
    note: 'Steam’s React (Millennium’s SP_REACT): every theme element drawn in Steam’s tree',
    global: ['SP_REACT', (r) => typeof r.createElement === 'function' && typeof r.useState === 'function'],
    module: {
      marks: ['createElement', 'useState', 'Fragment'],
      pick: (src, id, req) => [run(() => req(id)), ...steam.exportsOf(req, id)].find((v) =>
        typeof v?.createElement === 'function' && typeof v.cloneElement === 'function' && typeof v.useState === 'function'),
    },
  });

  // { Switch, Route }: react-router's, told by their render code (a Switch clones its matched
  // child with computedMatch; a Route reads it)
  const renderOf = (fn) => (typeof fn?.prototype?.render === 'function' ? run(() => String(fn.prototype.render)) || '' : '');
  steam.define('router', {
    note: 'Steam’s react-router Switch and Route: client/downloads/page/native.js',
    module: {
      marks: ['computedMatch', 'withRouter('],
      pick: (src, id, req) => {
        const exports = steam.exportsOf(req, id);
        const Switch = exports.find((fn) => /computedMatch:/.test(renderOf(fn)) && renderOf(fn).includes('Children.forEach'));
        const Route = exports.find((fn) => /props\.computedMatch\s*\?/.test(renderOf(fn)));
        return Switch && Route ? { Switch, Route } : null;
      },
    },
  });

  // { createPortal, flushSync }: Steam's own (plugins' copies may not render in its windows)
  steam.define('reactDom', {
    note: 'Steam’s ReactDOM (Millennium’s SP_REACTDOM): client/shared/popups/popup-layer.js',
    global: ['SP_REACTDOM', (d) => typeof d.createPortal === 'function' && typeof d.flushSync === 'function'],
    module: {
      marks: ['.createPortal'],
      pick: (src, id, req) => {
        for (const call of src.matchAll(/([\w$]+)\.createPortal\b/g)) {
          const dom = SE.importOf(src, call[1], req);
          if (typeof dom?.createPortal === 'function' && typeof dom.flushSync === 'function') return dom;
        }
        return null;
      },
    },
  });

  // { React, DOM, Tooltip }: the modules that held them in recent webpack builds first, then the
  // tooltip's own module and the modules it requires
  const KNOWN_MODULE_IDS = [63696, 7470, 47438];
  const DEPENDENCY = /\b\w+\((\d+)\)/g;
  const isTooltipSource = (src) => src.includes('tool-tip-source') && src.includes('toolTipContent');
  const complete = (found) => (found.React && found.DOM && found.Tooltip ? found : null);
  const inspect = (found, mod) => {
    for (const exp of [mod, mod?.default].filter(Boolean)) {
      if (exp.createElement && exp.useState && exp.Component) found.React = exp;
      if (typeof exp.createRoot === 'function') found.DOM = exp;
      for (const candidate of Object.values(exp)) {
        if (isTooltipSource(fnSource(candidate))) found.Tooltip = candidate;
      }
    }
  };
  const perBundle = new WeakMap();
  steam.define('tooltip', {
    note: 'Steam’s tooltip component and its React and ReactDOM: client/shared/native-tooltips.js',
    module: {
      marks: [],
      pick: (src, id, req) => {
        let found = perBundle.get(req);
        if (!found) {
          perBundle.set(req, (found = {}));
          for (const known of KNOWN_MODULE_IDS) if (req.m?.[known]) inspect(found, run(req, known));
          if (complete(found)) return found;
        }
        if (!isTooltipSource(src)) return null;
        inspect(found, run(req, id));
        // The module build exports neither: Steam's own through Millennium
        found.React ||= steam.get('react');
        const dom = steam.get('reactDom');
        if (typeof dom?.createRoot === 'function') found.DOM ||= dom;
        // webpack's numbered requires (a module build chunk has none: no walk over its whole text)
        if (req.m) for (const dep of new Set(Array.from(src.matchAll(DEPENDENCY), (match) => match[1]))) {
          if (req.m[dep]) inspect(found, run(req, dep));
        }
        return complete(found);
      },
    },
  });

  // Class names written out in webpack's class maps, gone from the module build
  steam.define('libraryDivider', {
    note: 'The library’s LibraryWindowDivider class: client/shared/native-tooltips.js',
    module: {
      marks: ['LibraryWindowDivider'],
      pick: (src, id, req) => {
        const mod = run(req, id);
        return [mod, mod?.default].find((exp) => typeof exp?.LibraryWindowDivider === 'string')?.LibraryWindowDivider;
      },
    },
  });

  // { URLBar: 'hash', … }; a newer Steam writes the readable name after the hash ("_2m_or… URLBarText")
  const PAIR = /([A-Za-z_$][\w$]*):\x22([\w-]{5,40})(?: [\w-]+)?\x22/g;
  steam.define('urlBarClasses', {
    note: 'The address bar’s classes: client/browser/url-bar.js (else read off the live bar)',
    module: {
      marks: ['URLBarReplacement:', 'URLBarText:'],
      pick: (src) => {
        const found = {};
        for (const [, name, hash] of src.matchAll(PAIR)) found[name] = hash;
        return found.URLBar && found.URL ? found : null;
      },
    },
  });

  // { hover, row }: the module build names no classes, so they're read off the game list's friends
  // icon, whose tooltip is a div of one row div per friend in the game (GetFriendsInGame)
  steam.define('friendHoverClasses', {
    note: 'A friend hover’s classes: client/friends/friend-hover.js',
    module: {
      marks: ['GetFriendsInGame', 'toolTipContent'],
      pick: (src) => {
        const row = /GetFriendsInGame\([\w$.]+\)[^]{0,200}?\(\x60div\x60,\{className:([\w$]+)/.exec(src)?.[1];
        const tip = /toolTipContent:\(0,[\w$]+\.jsx\)\(\x60div\x60,\{className:([\w$]+),children:[\w$]+\}\)/.exec(src)?.[1];
        const found = { hover: steam.constOf(src, tip), row: steam.constOf(src, row) };
        return found.hover && found.row ? found : null;
      },
    },
  });
})(window.__se);
