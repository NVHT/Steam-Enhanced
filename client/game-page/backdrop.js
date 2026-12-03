/*
 * Window backdrop (Appearance › Window backdrop, Game art): on a game's page its hero art, on Home the
 * featured game's (client/home/stage/stage.js backdropApp), blurred, behind the window: the page, the rail, the title bar, the game list and the Friends dock.
 * options/appearance/backdrop-art.css lets it through; this draws it and says when.
 *
 * Blurred once, not by a CSS filter: the art is read small (readArt, play-bar.js), blurred here and
 * stretched over the window, its shapes still told apart. Two canvases take turns, so a switch is a
 * fade of opacity alone, on the compositor (a fade of the palette's tokens restyled the window:
 * KNOWN-AND-LEFT.md). Its colours are the art's, evenly dimmed; only light art is held back further,
 * softly, so text over it reads.
 *
 * Steam's boxes between the window and the surfaces are told by walking up from them (THROUGH), not
 * by class: each is marked data-se-through once, inert until <html> has data-se-backdrop.
 */
((SE) => {
  const ns = window.__seGamePageParts;
  if (!ns) return;
  const { backdropOn, live, readArt, routeApp } = ns;
  const { C } = SE;

  // Run again (a dev reload): the last run's layer goes
  live.backdrop?.stop();

  const ON = 'data-se-backdrop';
  const MARK = 'data-se-through';
  // The last: Steam's friends list in the dock (its chat, beside it, stays solid)
  const THROUGH = `.${C.TopBar}, .${C.GameListHomeAndSearch_Container}, .${C.AppDetailsTransitionGroup}, [data-se-hs], .se-fd-steam .friendlist`;
  const SAMPLE = 192; // px wide: enough for the art's shapes
  const BLUR_R = 2; // px of the sample, three passes: about 1.3% of the art's width
  const DIM = 0.6;
  // What the blur and the dimming take from the colour, given back and more: most to muted colours,
  // so grey-teal art shows its teal and a vivid sky doesn't turn neon
  const SATURATE = 1.8;
  const SATURATE_MUTED = 3.4;
  // Light past KNEE (a grey of 255) eases into LIGHT: the tones backdrop-art.css sets keep 4.5:1 there
  const KNEE = 56;
  const LIGHT = 79;
  const GAMMA = 2.2;
  const KEEP = 12; // games whose picture is kept, the last shown

  const pictures = new Map(); // appid → ImageData, oldest first
  const missed = new Set(); // games none of whose art could be read
  let alive = true;
  let layer = null;
  let shown = 0; // the game on the layer
  let reading = 0;
  let details = null; // SE.whenArtDetails' wait

  // One pass of a box blur along a row or column, as a running sum; the ends repeat
  function blurLine(from, to, start, step, count) {
    const at = (i) => start + Math.min(count - 1, Math.max(0, i)) * step;
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (let i = -BLUR_R; i <= BLUR_R; i++) sum += from[at(i) + k];
      for (let i = 0; i < count; i++) {
        to[start + i * step + k] = sum / (BLUR_R * 2 + 1);
        sum += from[at(i + BLUR_R + 1) + k] - from[at(i - BLUR_R) + k];
      }
    }
  }

  function measurePicture({ data, width, height }) {
    const a = Float32Array.from(data);
    const b = new Float32Array(a.length);
    // Three box blurs are near a Gaussian
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < height; y++) blurLine(a, b, y * width * 4, 4, width);
      for (let x = 0; x < width; x++) blurLine(b, a, x * 4, width * 4, height);
    }
    const out = new ImageData(width, height);
    for (let i = 0; i < a.length; i += 4) {
      const luma = 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2];
      const own = [a[i], a[i + 1], a[i + 2]];
      const top = Math.max(...own);
      const muted = top > 0 ? Math.min(...own) / top : 1; // 0: a pure colour, 1: grey
      const saturate = SATURATE + (SATURATE_MUTED - SATURATE) * muted;
      const [r, g, bl] = own.map((v) => Math.min(255, Math.max(0, luma + (v - luma) * saturate)) * DIM);
      // Its light, not its luma: a vivid red has little luma and still washes out text
      const light = (0.2126 * r ** GAMMA + 0.7152 * g ** GAMMA + 0.0722 * bl ** GAMMA) ** (1 / GAMMA);
      const room = LIGHT - KNEE;
      const scale = light > KNEE ? (KNEE + room * (1 - Math.exp((KNEE - light) / room))) / light : 1;
      out.data.set([r * scale, g * scale, bl * scale, 255], i);
    }
    return out;
  }

  function keep(appid, picture) {
    pictures.delete(appid);
    pictures.set(appid, picture);
    while (pictures.size > KEEP) pictures.delete(pictures.keys().next().value);
  }

  async function readPicture(appid) {
    if (reading === appid || missed.has(appid)) return;
    reading = appid;
    const app = SE.run(() => SE.appStore().GetAppOverviewByAppID(appid));
    // Without a hero, its cover, as its page has it (game-hero.js)
    for (const url of [...SE.heroURLs(appid).slice(0, 4), ...SE.coverURLs(app, SE.appStore()).slice(0, 3)]) {
      const picture = await readArt(new Image(), new URL(url, location.href).href, SAMPLE, measurePicture, { idle: false });
      if (!alive || reading !== appid) return;
      if (!picture) continue;
      reading = 0;
      keep(appid, picture);
      place();
      return;
    }
    reading = 0;
    missed.add(appid);
    // A newer game's addresses come with its details: tried again then
    details?.cancel();
    details = SE.whenArtDetails(appid, () => {
      missed.delete(appid);
      if (alive) place();
    });
    place();
  }

  // Steam can redraw a wrapper: asked each pass, a few steps up from four boxes
  function markThrough() {
    for (const box of document.querySelectorAll(THROUGH)) {
      for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) SE.mark(el, MARK);
    }
  }

  function draw(appid, picture) {
    if (!layer?.isConnected) {
      layer = document.createElement('div');
      layer.className = 'se-backdrop';
      layer.setAttribute('aria-hidden', 'true');
      // Inline: its stylesheet comes a moment after the setting, and the layer must never be in the
      // page's flow
      layer.style.cssText = 'position: fixed; inset: 0; z-index: -1; pointer-events: none';
      layer.append(document.createElement('canvas'), document.createElement('canvas'));
      document.body.prepend(layer);
      shown = 0;
    }
    if (shown === appid) return;
    shown = appid;
    const last = layer.querySelector('[data-on]');
    const next = [...layer.children].find((canvas) => canvas !== last);
    next.width = picture.width;
    next.height = picture.height;
    next.getContext('2d', { willReadFrequently: true })?.putImageData(picture, 0, 0);
    last?.removeAttribute('data-on');
    next.setAttribute('data-on', '');
  }

  // Home's featured game, while the theme's Home is the page
  const HOME = /^\/library(\/home)?\/?$/;
  const homeApp = () =>
    (HOME.test(SE.run(() => SE.mainWindow().m_history.location.pathname) || '') && window.__seHomeStageParts?.backdropApp?.()) || 0;

  /** The backdrop for the page shown: a game page's pass, Home's, its next game, Steam's route, a setting. */
  function place() {
    if (!alive) return;
    const home = backdropOn() ? homeApp() : 0;
    const appid = home || (backdropOn() ? routeApp() : 0);
    // On Home a game without art to read keeps the last one's: the window would restyle at its turn
    if (home && missed.has(home) && layer?.isConnected && shown) {
      markThrough();
      SE.mark(document.documentElement, ON);
      return;
    }
    if (!appid || missed.has(appid)) {
      SE.unmark(document.documentElement, ON);
      if (!backdropOn()) layer?.remove();
      return;
    }
    const picture = pictures.get(appid);
    if (picture) draw(appid, picture);
    else readPicture(appid);
    // Not read yet: the last game's stays until it is
    if (!layer?.isConnected || !shown) return;
    markThrough();
    SE.mark(document.documentElement, ON);
  }

  const unlisten = SE.run(() => SE.mainWindow().m_history.listen(place));
  const offSettings = SE.settings?.on(place);

  live.backdrop = {
    stop() {
      alive = false;
      details?.cancel();
      if (typeof unlisten === 'function') unlisten();
      offSettings?.();
      layer?.remove();
      SE.unmark(document.documentElement, ON);
      document.querySelectorAll(`[${MARK}]`).forEach((el) => SE.unmark(el, MARK));
    },
  };

  Object.assign(ns, { placeBackdrop: place });
})(window.__se);
