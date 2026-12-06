/*
 * The theme's video player, for trailers in the game page viewer (app/viewer.js).
 *
 *   const player = createPlayer(dom);
 *   stage.append(player.element);
 *   await player.load({ hls, mp4, poster, title, onLost });   // true once its media is in
 *   player.unload();  player.destroy();
 *
 * Steam streams trailers as HLS (and DASH). HLS plays through hls.js (its classic build,
 * web/store/vendor/hls.min.js, added on first use), else natively where the browser can.
 * A plain MP4 / WebM plays as is. load() resolves false when nothing here can play the trailer,
 * and onLost() runs when one that was playing breaks and nothing else can take over, so the
 * caller can fall back to Steam's own player.
 *
 * Controls: play / pause, seek (with buffered range), time, mute + volume, quality (HLS levels,
 * "Auto" first), fullscreen. Keys while the player has focus: Space / K play-pause, M mute,
 * F fullscreen, J / L back / forward 10 s. The bar fades out while playing and the pointer
 * rests; any movement brings it back.
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  /**
   * hls.js, its classic (UMD) build: a plain script that sets window.Hls. Added only when a
   * trailer first needs it, resolved against this script, with its ?v=.
   */
  const VENDOR = '../vendor/hls.min.js';
  const SELF = document.currentScript?.src;
  /**
   * How long a source may stay silent (nothing arriving) before its metadata, until the next is
   * tried: one that is only slow keeps its turn. hls.js gets longer, as it retries on its own.
   */
  const QUIET_MS = 10000;
  const HLS_QUIET_MS = 30000;
  const IDLE_MS = 2200;
  const STEP_S = 10;

  /** hls.js, added once from the theme's vendor folder. */
  let hlsLibrary = null;

  const addVendor = () =>
    new Promise((resolve) => {
      if (window.Hls || !SELF) {
        resolve();
        return;
      }
      const url = new URL(VENDOR, SELF);
      url.search = new URL(SELF).search;
      const script = document.createElement('script');
      script.src = url.href;
      script.dataset.seFeature = 'hls';
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', resolve, { once: true });
      (document.head ?? document.documentElement).append(script);
    });

  const loadHls = () => {
    // A page with an AMD loader would take the build as a module instead: then window.Hls stays
    // unset and trailers use Steam's player, as when the file fails.
    hlsLibrary ??= addVendor().then(() => {
      if (window.Hls?.isSupported?.()) return window.Hls;
      console.warn('[Steam Enhanced] hls.js unavailable; trailers fall back to Steam\'s player');
      return null;
    });
    return hlsLibrary;
  };

  const time = (seconds) => {
    if (!Number.isFinite(seconds)) return '0:00';
    const s = Math.floor(seconds % 60);
    const m = Math.floor(seconds / 60) % 60;
    const h = Math.floor(seconds / 3600);
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  };

  const createPlayer = (dom) => {
    const { el, scope, t } = dom;
    const life = scope();
    let hls = null;
    let ticket = 0;
    let waiting = null; // the source waited for (mediaReady): { alive(), done(ok) }
    let broken = null; // what a media error means for the source in the player

    const video = el('video', { class: 'se-player__video', playsInline: true, preload: 'metadata' });
    const button = (mod, label) => el('button', { class: `se-player__btn se-player__btn--${mod}`, type: 'button', 'aria-label': label, title: label });

    const play = button('play', t('Play'));
    const mute = button('mute', t('Mute'));
    const volume = el('input', { class: 'se-player__volume', type: 'range', min: '0', max: '1', step: '0.05', value: '1', 'aria-label': t('Volume') });
    const clock = el('span', { class: 'se-player__time', 'aria-hidden': 'true' });
    const seek = el('input', { class: 'se-player__seek', type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': t('Seek') });
    const quality = el('select', { class: 'se-player__quality', 'aria-label': t('Quality') });
    const full = button('full', t('Fullscreen'));
    const big = button('big', t('Play'));
    const status = el('div', { class: 'se-player__status', role: 'status' });

    const bar = el('div', { class: 'se-player__bar' }, [
      seek,
      el('div', { class: 'se-player__row' }, [
        play,
        el('div', { class: 'se-player__sound' }, [mute, volume]),
        clock,
        el('span', { class: 'se-player__spacer' }),
        quality,
        full,
      ]),
    ]);
    const element = el('div', { class: 'se-player', tabIndex: 0, 'data-se-paused': '' }, [video, big, status, bar]);

    // Quality: the web's one dropdown (web/shared/select.js) over the <select>, which stays hidden
    // as its source
    const qualityMenu = window.__seWeb?.parts?.select?.enhanceSelect(dom, life, quality);
    const showQuality = (shown) => {
      quality.hidden = !shown;
      if (qualityMenu?.root) qualityMenu.root.hidden = !shown;
    };

    /* ---------- State → controls ---------- */

    const renderPlay = () => {
      const paused = video.paused;
      element.toggleAttribute('data-se-paused', paused);
      const label = paused ? t('Play') : t('Pause');
      play.setAttribute('aria-label', label);
      play.title = label;
    };

    const renderTime = () => {
      const duration = video.duration;
      if (document.activeElement !== seek && Number.isFinite(duration) && duration > 0) {
        seek.value = String(Math.round((video.currentTime / duration) * 1000));
      }
      const buffered = video.buffered.length ? video.buffered.end(video.buffered.length - 1) : 0;
      seek.style.setProperty('--se-played', `${(Number(seek.value) / 10).toFixed(2)}%`);
      seek.style.setProperty('--se-buffered', Number.isFinite(duration) && duration > 0 ? `${((buffered / duration) * 100).toFixed(2)}%` : '0%');
      clock.textContent = `${time(video.currentTime)} / ${time(duration)}`;
    };

    const renderSound = () => {
      const silent = video.muted || video.volume === 0;
      element.toggleAttribute('data-se-muted', silent);
      const label = silent ? t('Unmute') : t('Mute');
      mute.setAttribute('aria-label', label);
      mute.title = label;
      volume.value = String(video.muted ? 0 : video.volume);
      volume.style.setProperty('--se-level', `${Number(volume.value) * 100}%`);
    };

    const setStatus = (text) => {
      status.textContent = text;
      status.hidden = !text;
    };

    /** HLS levels as the quality menu: "Auto", then each height, highest first. */
    const renderLevels = () => {
      const levels = hls?.levels ?? [];
      showQuality(levels.length >= 2);
      if (levels.length < 2) return;
      const options = levels
        .map((level, i) => ({ i, height: level.height || 0 }))
        .filter((level) => level.height)
        .sort((a, b) => b.height - a.height);
      quality.replaceChildren(
        el('option', { value: '-1', text: t('Auto') }),
        ...options.map((level) => el('option', { value: String(level.i), text: `${level.height}p` })),
      );
      quality.value = String(hls.autoLevelEnabled ? -1 : hls.currentLevel);
      qualityMenu?.();
    };

    /* ---------- Controls → video ---------- */

    const toggle = () => (video.paused ? video.play().catch(() => {}) : video.pause());
    const toggleFull = () => (document.fullscreenElement === element ? document.exitFullscreen() : element.requestFullscreen?.());

    life.listen(play, 'click', toggle);
    life.listen(big, 'click', toggle);
    life.listen(video, 'click', toggle);
    life.listen(video, 'dblclick', toggleFull);
    life.listen(full, 'click', toggleFull);
    life.listen(mute, 'click', () => {
      if (video.muted || video.volume === 0) {
        video.muted = false;
        if (video.volume === 0) video.volume = 0.5;
      } else {
        video.muted = true;
      }
    });
    life.listen(volume, 'input', () => {
      video.volume = Number(volume.value);
      video.muted = video.volume === 0;
    });
    life.listen(seek, 'input', () => {
      if (Number.isFinite(video.duration)) video.currentTime = (Number(seek.value) / 1000) * video.duration;
      renderTime();
    });
    life.listen(quality, 'change', () => {
      if (hls) hls.currentLevel = Number(quality.value); // -1: back to automatic
    });

    for (const type of ['play', 'pause', 'ended']) life.listen(video, type, renderPlay);
    for (const type of ['timeupdate', 'durationchange', 'progress', 'seeked', 'loadedmetadata']) life.listen(video, type, renderTime);
    life.listen(video, 'volumechange', renderSound);
    life.listen(video, 'waiting', () => element.setAttribute('data-se-waiting', ''));
    for (const type of ['playing', 'canplay', 'pause']) life.listen(video, type, () => element.removeAttribute('data-se-waiting'));
    life.listen(document, 'fullscreenchange', () => element.toggleAttribute('data-se-full', document.fullscreenElement === element));

    /* Keys while focus is in the player (the viewer keeps ← / → for stepping between trailers). */
    life.listen(element, 'keydown', (event) => {
      if (event.target === volume || event.target === seek || event.target === quality) return;
      const key = event.key.toLowerCase();
      if (key === ' ' || key === 'k') toggle();
      else if (key === 'm') mute.click();
      else if (key === 'f') toggleFull();
      else if (key === 'j') video.currentTime = Math.max(0, video.currentTime - STEP_S);
      else if (key === 'l') video.currentTime = Math.min(video.duration || Infinity, video.currentTime + STEP_S);
      else return;
      event.preventDefault();
      event.stopPropagation();
    });

    /* The bar rests out of sight while playing and the pointer is still. */
    let idle = 0;
    const wake = () => {
      element.removeAttribute('data-se-idle');
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (!video.paused && !bar.matches(':hover, :focus-within')) element.setAttribute('data-se-idle', '');
      }, IDLE_MS);
    };
    life.listen(element, 'pointermove', wake);
    life.listen(element, 'keydown', wake);
    life.listen(video, 'play', wake);
    life.add(() => clearTimeout(idle));

    /* ---------- Loading ---------- */

    life.listen(video, 'error', () => broken?.());

    const start = () => video.play().catch(() => renderPlay()); // autoplay may be refused: the big play button stays

    const dropSource = () => {
      const old = hls;
      hls = null; // before destroy(): whatever it still reports belongs to no one
      broken = null;
      old?.destroy();
      showQuality(false);
    };

    const unload = () => {
      ticket += 1;
      dropSource();
      waiting?.done(false);
      video.pause();
      video.removeAttribute('src');
      video.removeAttribute('poster');
      video.load();
      setStatus('');
      renderPlay();
      renderTime();
    };

    /** True once the source's metadata is in; false when done(false) ends it or nothing arrives for `quiet` ms. */
    const mediaReady = (quiet) =>
      new Promise((resolve) => {
        const wait = scope();
        let timer = 0;
        const done = (ok) => {
          if (!wait.alive) return;
          wait.destroy();
          waiting = null;
          resolve(ok);
        };
        const alive = () => {
          clearTimeout(timer);
          timer = setTimeout(() => done(false), quiet);
        };
        wait.add(() => clearTimeout(timer));
        wait.listen(video, 'loadedmetadata', () => done(true));
        wait.listen(video, 'progress', alive);
        waiting = { alive, done };
        alive();
      });

    /** A file (or the browser's own HLS) as the source. `lost(at, going)`: it broke after it was ready. */
    const openFile = (url, lost) => {
      broken = () => {
        const at = video.currentTime;
        const going = !video.paused;
        broken = null;
        if (waiting) waiting.done(false);
        else lost(at, going);
      };
      const ready = mediaReady(QUIET_MS);
      video.src = url;
      return ready;
    };

    /**
     * A stream through hls.js. A fatal error gets one try at recovery per kind (the network: load
     * on; the media: hls.js re-attaches and carries on from where it was), then the source is given up.
     */
    const openStream = async (manifest, mine, lost) => {
      const Hls = await loadHls();
      if (!Hls || mine !== ticket) return false;
      const { Events, ErrorTypes } = Hls;
      const stream = new Hls({ capLevelToPlayerSize: true, startLevel: -1 });
      hls = stream;
      const tried = new Set();
      let kept = 0; // where a media recovery left off, until the video is back there

      const recover = (type, at, going) => {
        if (tried.has(type)) return false;
        tried.add(type);
        const parsed = stream.levels?.length > 0;
        if (type === ErrorTypes.NETWORK_ERROR) {
          if (parsed) stream.startLoad();
          else stream.loadSource(manifest);
        } else if (type === ErrorTypes.MEDIA_ERROR && parsed) {
          kept = at;
          stream.recoverMediaError();
          if (going) start(); // re-attaching pauses the video
        } else return false;
        waiting?.alive();
        return true;
      };
      const fail = (type) => {
        if (hls !== stream) return;
        const at = video.currentTime || kept;
        const going = !video.paused;
        if (recover(type, at, going)) return;
        dropSource();
        if (waiting) waiting.done(false);
        else lost(at, going);
      };

      broken = () => fail(ErrorTypes.MEDIA_ERROR);
      stream.on(Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        console.warn('[Steam Enhanced] trailer stream failed:', data.type, data.details);
        fail(data.type);
      });
      stream.on(Events.MANIFEST_PARSED, renderLevels);
      stream.on(Events.LEVEL_SWITCHED, () => {
        if (quality.value !== '-1') {
          quality.value = String(stream.currentLevel);
          qualityMenu?.();
        }
      });
      for (const event of [Events.MANIFEST_LOADED, Events.LEVEL_LOADED, Events.FRAG_LOADING, Events.FRAG_LOADED]) {
        stream.on(event, () => waiting?.alive());
      }

      const ready = mediaReady(HLS_QUIET_MS);
      stream.loadSource(manifest);
      stream.attachMedia(video);
      const ok = await ready;
      if (!ok && hls === stream) dropSource();
      return ok && mine === ticket;
    };

    /**
     * Load a trailer and start it. Order: hls.js (adaptive, with the quality menu), the
     * browser's own HLS where it claims it (Chromium can answer "maybe" yet never load, so it is
     * timed out), then MP4 / WebM. Resolves true once a source's media is in, false when nothing
     * here can play it. A source that breaks later hands over to the next one, from where it was;
     * with none left, onLost().
     */
    const load = async ({ hls: manifest, mp4, poster, title, onLost } = {}) => {
      unload();
      const mine = ticket;
      if (poster) video.poster = poster;
      element.setAttribute('aria-label', title ? t('Trailer: {title}', { title }) : t('Trailer'));

      const sources = [];
      const next = async (at, going) => {
        setStatus(t('Loading…'));
        while (sources.length) {
          const ok = await sources.shift()();
          if (mine !== ticket) return false;
          if (!ok) continue;
          setStatus('');
          renderSound();
          if (at > 0) video.currentTime = at;
          if (going) start();
          return true;
        }
        dropSource();
        setStatus('');
        return false;
      };
      const lost = async (at, going) => {
        const ok = await next(at, going);
        if (!ok && mine === ticket) onLost?.();
      };

      if (manifest) {
        sources.push(() => openStream(manifest, mine, lost));
        if (video.canPlayType('application/vnd.apple.mpegurl')) sources.push(() => openFile(manifest, lost));
      }
      if (mp4) sources.push(() => openFile(mp4, lost));
      return next(0, true);
    };

    renderPlay();
    renderTime();
    renderSound();
    showQuality(false);
    setStatus('');

    return {
      element,
      load,
      unload,
      focus: () => element.focus({ preventScroll: true }),
      destroy() {
        unload();
        life.destroy();
        element.remove();
      },
    };
  };

  web.parts.player = { createPlayer };
})();
