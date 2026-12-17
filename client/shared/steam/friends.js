/*
 * Steam's parts, part 4 of 6 (continues menus.js): Friends & Chat.
 */
((SE) => {
  const { run, steam } = SE;
  const fnSource = (fn) => (typeof fn === 'function' ? run(() => Function.prototype.toString.call(fn)) || '' : '');
  const exportWhere = (req, id, test) => steam.exportsOf(req, id).find((v) => typeof v === 'function' && test(fnSource(v))) || null;

  // { mount(friends, chats, el), dom (its ReactDOM, createRoot writable), jsx }. The module build
  // mounts it only outside the client: none there
  steam.define('friendsEmbed', {
    note: 'Steam’s Friends & Chat list, mounted in an element: client/friends/dock/embed.js',
    module: {
      marks: ['PopupFriendsListDimensions', 'elTarget'],
      pick: (src, id, req) => {
        // The module build: its local mount(friends, chats, el), `(0,Dom.createRoot)(el).render((0,J.jsx)(…elTarget:el…))`.
        // Dom and J are CommonJS modules loaded by imported loaders (`J=$me()`, `Dom=n(qhe())`, a getter
        // wrapper): each loader called again returns its module object, the one Steam's calls read
        if (req.base) {
          const m = /function ([\w$]+)\([\w$]+,[\w$]+,([\w$]+)\)\{[^{}]{0,120}?\(0,([\w$]+)\.createRoot\)\(\2\)\.render\(\(0,([\w$]+)\.jsx\)[^]{0,400}?elTarget:\2\}/.exec(src);
          if (!m) return null;
          const esc = (name) => name.replace(/\$/g, '\\$');
          const loaded = (name, wrapped) => {
            const loader = new RegExp(`(?:^|[^\\w$])${esc(name)}=${wrapped ? '[\\w$]+\\(' : ''}([\\w$]+)\\(\\)`).exec(src)?.[1];
            const load = loader && steam.local(src, loader, req, id);
            return typeof load === 'function' ? run(load) : null;
          };
          const mount = steam.local(src, m[1], req, id);
          const dom = loaded(m[3], true);
          const jsx = loaded(m[4], false);
          const descriptor = dom && Object.getOwnPropertyDescriptor(dom, 'createRoot');
          if (typeof mount !== 'function' || typeof jsx?.jsx !== 'function') return null;
          return typeof descriptor?.value === 'function' && descriptor.writable ? { mount, dom, jsx } : null;
        }
        for (const fn of steam.exportsOf(req, id)) {
          if (typeof fn !== 'function' || fn.prototype?.render || fn.length !== 3) continue;
          const body = fnSource(fn);
          if (!body.includes('elTarget')) continue;
          const calls = [...body.matchAll(/\(0,\s*([\w$]+)\.createRoot\s*\)/g)];
          if (calls.length !== 1) continue;
          const dom = SE.importOf(src, calls[0][1], req);
          const descriptor = dom && Object.getOwnPropertyDescriptor(dom, 'createRoot');
          if (typeof descriptor?.value !== 'function' || !descriptor.writable) continue;
          let jsx;
          for (const call of src.matchAll(/([\w$]+)\.jsx\b/g)) {
            const candidate = SE.importOf(src, call[1], req);
            if (typeof candidate?.jsx === 'function' && typeof candidate?.jsxs === 'function') {
              jsx = candidate;
              break;
            }
          }
          return { mount: fn, dom, jsx };
        }
        return null;
      },
    },
  });

  // { proto, descriptor, windowKey }: the FriendsUI class whose title setter writes this[windowKey].document.title
  steam.define('friendsTitle', {
    note: 'The Friends window’s title setter: client/friends/dock/embed.js',
    module: {
      marks: ['FriendsUI Browser context missing from owner window', '.document.title'],
      pick: (src, id, req) => {
        for (const value of steam.exportsOf(req, id)) {
          const proto = value?.prototype;
          const descriptor = proto && Object.getOwnPropertyDescriptor(proto, 'title');
          if (!descriptor?.configurable || typeof descriptor.set !== 'function') continue;
          const match = /this\.([\w$]+)\.document\.title\s*=/.exec(fnSource(descriptor.set));
          if (match) return { proto, descriptor, windowKey: match[1] };
        }
        return null;
      },
    },
  });

  // show(browserContext, context, friend, event): its props and bForcePopup
  steam.define('friendMenu', {
    note: 'Steam’s friend menu: client/friends/dock/ui.js',
    module: {
      marks: ['bForcePopup', 'browserContext:'],
      pick: (src, id, req) => exportWhere(req, id, (s) =>
        s.includes('bForcePopup') && /browserContext:[\w$]+,context:[\w$]+,friend:[\w$]+,ownerWindow:/.test(s)),
    },
  });

  // The getter, not the setter beside it in the same module (`win.__FriendsUIBrowserContext = …`)
  steam.define('friendsBrowserContext', {
    note: 'The friends UI’s browser context for a window: client/friends/dock/ui.js',
    module: {
      marks: ['__FriendsUIBrowserContext'],
      pick: (src, id, req) => exportWhere(req, id, (s) =>
        s.includes('__FriendsUIBrowserContext') && !/__FriendsUIBrowserContext\s*=/.test(s)),
    },
  });
})(window.__se);
