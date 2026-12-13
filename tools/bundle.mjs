#!/usr/bin/env node
/*
 * Builds the client's stylesheet bundles: one file per distinct list of stylesheets a window
 * gets (client/loader.js), so a window loads one stylesheet instead of ~200 @imports.
 *
 *   node tools/bundle.mjs           write dist/css/
 *   node tools/bundle.mjs --check   exit 1 when dist/css/ is out of date
 *
 * The loader names a bundle by a hash of its file list (listKey, the same function as in
 * client/loader.js) and falls back to the plain @imports when that bundle doesn't exist.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'dist', 'css');
const check = process.argv.includes('--check');

const source = readFileSync(join(root, 'client', 'loader.js'), 'utf8');
const slice = (from, to) => {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`loader.js: cannot find ${from}`);
  return source.slice(start, end);
};
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  `${slice('const GROUPS = {', 'GROUPS.apart')}GROUPS.apart = { test: () => false };
   ${slice('const FEATURES = [', '\n  ];\n')}\n  ];
   this.GROUPS = GROUPS; this.FEATURES = FEATURES;`,
  sandbox,
);
const { GROUPS, FEATURES } = sandbox;
const regexGroups = Object.fromEntries(
  Object.entries(GROUPS).filter(([, test]) => typeof test?.exec === 'function'),
);
const evalGroups = (title) => {
  const set = new Set(['all']);
  for (const [name, test] of Object.entries(regexGroups)) if (test.test(title)) set.add(name);
  if (set.has('desktop') || set.has('overlay')) set.add('tiers');
  if (set.has('desktop') && !set.has('main')) set.add('apart');
  return set;
};

const TITLES = [
  'Steam', 'Steam Settings', 'Friends List', 'Steam Games List', 'Steam Big Picture Mode', 'Library Manager',
  'Properties', 'Chat', 'SteamBrowser_Find', 'notificationtoasts_1_desktop', 'SP Overlay: Game',
  'OverlayBrowser_1', 'OverlayTab1_1', 'QuickAccess_1', 'MainMenu_1', 'Menu', 'Account Menu', 'Store Supernav',
  'Steam Enhanced Popup Layer Menu', 'Welcome to Steam', 'Sign in to Steam',
];

const FILES = FEATURES.flatMap(([group, folder, files]) => files.map((file) => [group, folder + file]));
const listKey = (files) => {
  let h = 0x811c9dc5;
  for (const ch of files.join('\n')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};

const lists = new Map();
for (const title of TITLES) {
  const groups = evalGroups(title);
  const css = [];
  for (const [group, file] of FILES) if (groups.has(group) && file.endsWith('.css') && !css.includes(file)) css.push(file);
  if (css.length) lists.set(listKey(css), css);
}

const URL_RE = /url\(\s*(["']?)([^"')]+)\1\s*\)/g;
const rewrite = (file, css) =>
  css.replace(URL_RE, (whole, quote, target) => {
    if (/^(?:data:|https?:|#|%23|\/)/i.test(target)) return whole;
    const abs = posix.normalize(posix.join(posix.dirname(file), target));
    const rel = relative(outDir, join(root, abs)).split('\\').join('/');
    return `url(${quote}${rel}${quote})`;
  });

const strip = (css) => {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== ch) j += css[j] === '\\' ? 2 : 1;
      out += css.slice(i, j + 1);
      i = j + 1;
    } else if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 2;
    } else {
      out += ch;
      i++;
    }
  }
  return out.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{2,}/g, '\n').trim();
};

const build = (files) =>
  files
    .map((file) => {
      const css = readFileSync(join(root, file), 'utf8').replace(/^@charset[^;]*;\s*/i, '');
      if (/@import/i.test(css)) throw new Error(`${file}: @import cannot be bundled`);
      return `/* ${file} */\n${strip(rewrite(file, css))}`;
    })
    .join('\n');

const wanted = new Map([...lists].map(([key, files]) => [`${key}.css`, build(files)]));
wanted.set('index.json', `${JSON.stringify(Object.fromEntries([...lists]), null, 1)}\n`);

if (check) {
  const stale = [];
  for (const [name, content] of wanted) {
    const path = join(outDir, name);
    if (!existsSync(path) || readFileSync(path, 'utf8') !== content) stale.push(name);
  }
  if (existsSync(outDir)) for (const name of readdirSync(outDir)) if (!wanted.has(name)) stale.push(name);
  if (stale.length) {
    console.error(`dist/css is out of date: ${stale.join(', ')}. Run node tools/bundle.mjs`);
    process.exit(1);
  }
  console.log(`dist/css is up to date (${lists.size} bundles)`);
} else {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const [name, content] of wanted) writeFileSync(join(outDir, name), content);
  for (const [key, files] of lists) console.log(`${key}.css  ${files.length} files`);
}
