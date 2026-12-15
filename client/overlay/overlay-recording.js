/*
 * Part of the overlay's cards (overlay-cards.js): the Game Recording card, in place of what Steam's
 * Game Recording button does (its recording video, which Open recording here and Steam's own timeline
 * at the top of the screen still open, left as Steam draws them).
 *
 * How Steam records, as three tiles (gamerecording_background_mode); what it's recording now and the
 * room its recordings take on the disk; then Video, Audio, Storage and Shortcuts two to a line: what
 * Steam's Game Recording page leads with, in its words, written as that page writes them. A shortcut
 * is set as Steam's Set Hotkey dialog sets it: pressed into it (Escape leaves it as it was), named by
 * Steam (Settings.RenderHotkey), or unbound: Add marker, and Instant clip or Start and stop by the mode.
 * With Select processes, the apps playing sound, each recorded or not, as Steam's page lists them.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const NAME = 'Timeline'; // the toolbar's Game Recording button
  const RELOAD_MS = 30000; // the disk use is asked again this often while the card is open
  // The tiles, in the order they're read: Steam's mode, its icon
  const TILES = [[1, 'repeat'], [2, 'record'], [0, 'stop']];
  const GROUPS = [['video', () => t('Video')], ['audio', () => t('Audio')], ['storage', () => t('Storage')]];
  // Steam's choices, as its Game Recording page lists them (sp.js)
  const MODES = [[0, 'Never'], [1, 'Always'], [2, 'Manual']]; // gamerecording_background_mode
  const MINUTES = [15, 30, 60, 120]; // what it keeps, as '<n>min'
  const QUALITY = [['preset_ultra', 'Ultra'], ['preset_default', 'High'], ['preset_medium', 'Medium'], ['preset_low', 'Low']];
  const HEIGHTS = [0, 2160, 1440, 1200, 1080, 720, 480];
  const FPS = [60, 30];
  const CLIP_SECONDS = [10, 20, 30, 45, 60, 120, 300];
  const AUDIO = ['GameOnly', 'AllSystem', 'SelectProcesses']; // gamerecording_background_audio 0–2
  const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta']); // held for the key a shortcut takes

  /* ---------- Writing Steam's settings ---------- */

  // The client settings this card writes: CMsgClientSettings's field numbers and kinds (sp.js)
  const FIELDS = {
    gamerecording_background_mode: [18212, 'int'],
    gamerecording_background_max_keep: [18202, 'string'],
    gamerecording_video_bitrate: [18210, 'string'],
    gamerecording_background_a_m: [18209, 'bool'],
    gamerecording_max_fps: [18214, 'int'],
    gamerecording_video_maxheight: [18225, 'int'],
    gamerecording_ic_seconds: [18216, 'float'],
    gamerecording_background_path: [18201, 'string'],
    gamerecording_background_audio: [18213, 'int'],
    gamerecording_automatic_gain_control: [18227, 'bool'],
    gamerecording_force_mic_mono: [18226, 'bool'],
    gamerecording_background_mk: [18207, 'hotkey'],
    gamerecording_background_tg: [18208, 'hotkey'],
    gamerecording_hotkey_ic: [18215, 'hotkey'],
  };
  // Steam's SetSetting takes one CMsgClientSettings field, protobuf-encoded, in base64
  const varint = (n) => {
    const out = [];
    let v = n >>> 0;
    while (v > 127) {
      out.push((v & 127) | 128);
      v >>>= 7;
    }
    out.push(v);
    return out;
  };
  const field = (number, wire, payload) => [...varint(number * 8 + wire), ...payload];
  const float32 = (value) => [...new Uint8Array(new Float32Array([value]).buffer)]; // little-endian, as protobuf's fixed32
  const utf8 = (text) => [...new TextEncoder().encode(text || '')];
  const bytes = (payload) => [...varint(payload.length), ...payload];
  // CMsgHotkey: key_code 1, alt 2, shift 3, ctrl 4, meta 5, display_name 6 (sp.js)
  const hotkey = (key) => [
    ...field(1, 0, varint(key.key_code)),
    ...['alt_key', 'shift_key', 'ctrl_key', 'meta_key'].flatMap((name, i) => field(i + 2, 0, [key[name] ? 1 : 0])),
    ...field(6, 2, bytes(utf8(key.display_name))),
  ];
  const encode = (name, value) => {
    const [number, kind] = FIELDS[name];
    const body = kind === 'bool' ? field(number, 0, [value ? 1 : 0])
      : kind === 'int' ? field(number, 0, varint(value))
        : kind === 'float' ? field(number, 5, float32(value))
          : field(number, 2, bytes(kind === 'hotkey' ? hotkey(value) : utf8(value)));
    return btoa(String.fromCharCode(...body));
  };
  // A protobuf message's fields as [number, value]: varints as numbers, fixed32 as floats, bytes as bytes
  const fieldsOf = (bytes) => {
    const out = [];
    let at = 0;
    const next = () => {
      let n = 0;
      let shift = 0;
      let b;
      do {
        b = bytes[at++];
        n += (b & 127) * 2 ** shift;
        shift += 7;
      } while (b & 128 && at < bytes.length);
      return n;
    };
    while (at < bytes.length) {
      const tag = next();
      const wire = tag & 7;
      const number = Math.floor(tag / 8);
      if (wire === 0) out.push([number, next()]);
      else if (wire === 2) {
        const length = next();
        out.push([number, bytes.subarray(at, at + length)]);
        at += length;
      } else if (wire === 5) {
        out.push([number, new DataView(bytes.buffer, bytes.byteOffset + at, 4).getFloat32(0, true)]);
        at += 4;
      } else if (wire === 1) at += 8;
      else break; // a group: none in these messages
    }
    return out;
  };
  // An audio session's fields (sp.js: sessions 1, each { id 1, name 2, is_system 3, is_muted 4, is_captured 6, recent_peak 7, is_game 8, is_steam 9, is_saved 10 })
  const SESSION = { 1: 'id', 2: 'name', 3: 'is_system', 4: 'is_muted', 6: 'is_captured', 7: 'recent_peak', 8: 'is_game', 9: 'is_steam', 10: 'is_saved' };
  const sessionsOf = (raw) => {
    const bytes = ArrayBuffer.isView(raw) ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
      : typeof raw === 'string' ? Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)) : new Uint8Array(raw);
    const text = new TextDecoder();
    return fieldsOf(bytes).filter(([n]) => n === 1).map(([, body]) => {
      const one = {};
      for (const [n, value] of fieldsOf(body)) {
        const key = SESSION[n];
        if (key) one[key] = value instanceof Uint8Array ? text.decode(value) : key === 'recent_peak' ? value : !!value;
      }
      return one;
    });
  };
  // Steam's page leaves out the system, the game, Steam, and a music player you haven't kept (sp.js)
  const PLAYERS = /spotify.exe|SpotifyWidgetProvider.exe|vlc.exe|wmplayer.exe|winamp.exe|foobar2000.exe|itunes.exe/i;
  const listed = (one) => !one.is_system && !one.is_game && !one.is_steam && (one.is_saved || !(PLAYERS.test(one.id) || PLAYERS.test(one.name)));
  const PEAK_FULL = 0.75; // a peak this loud fills the meter, as Steam's

  // Steam's own word for a token, else the token's tail made readable; `%1$s` filled, its markup (<1></1>) dropped
  const steamWord = (token, fill) => {
    const word = SE.steamWord(token) ?? token.replace(/^#.*_/, '');
    return word.replace('%1$s', fill ?? '').replace(/<\/?\d+>/g, '');
  };

  parts.recording = (ns) => {
    const { overlay, client, button, icon, textOf, draw } = ns;

    /* ---------- The controls that set them ---------- */

    const settings = () => run(() => SE.global('settingsStore').clientSettings) || {};
    const write = (name, value) => {
      run(() => client().Settings.SetSetting(encode(name, value)));
      ns.sync();
    };
    const toggle = (label, on, name) => {
      const node = button('se-ov-switch', label, () => write(name, !on));
      node.setAttribute('role', 'switch');
      node.setAttribute('aria-checked', String(!!on));
      return node;
    };
    const pickers = []; // made for this draw, let go at the next
    const recorders = []; // the shortcuts' key windows (overlay-keys.js), let go at the next draw too
    const picker = (items, current, name) => {
      const one = parts.choice(ns, '', (value) => write(name, value));
      one.set(items, current);
      pickers.push(one);
      return one.node;
    };
    const drop = () => {
      for (const one of pickers.splice(0)) one.drop();
      for (const done of recorders.splice(0)) done();
    };
    const folder = (path) => {
      const change = button('se-ov-rec-btn', '', async () => {
        const picked = await Promise.resolve(run(() => client().System.OpenFileDialog({
          strTitle: steamWord('#Settings_GameRecording_Path_Title'), strInitialFile: path || '', bChooseDirectory: true,
        }))).catch(() => '');
        if (picked) write('gamerecording_background_path', picked);
      });
      change.textContent = steamWord('#Settings_InGame_ChangeFolder');
      return change;
    };
    /*
     * A shortcut (`name`, a CMsgHotkey setting) as its keys: pressed, it waits for new ones in a key
     * window of our own (this page never gets the keys), as Steam's Set Hotkey dialog does: the
     * modifiers wait for their key, Escape leaves it as it was. Unbind beside it while it's bound
     */
    const keysOf = (key, name, label) => {
      const node = el('span', 'se-ov-rec-keys');
      const set = button('se-ov-rec-set', t('Set the shortcut for {name}', { name: label }), null);
      set.dataset.seWait = t('Press the keys');
      const shown = key?.key_code ? key.display_name || '' : steamWord('#Settings_Hotkey_Modal_NotBound');
      set.append(...shown.split(/\s*\+\s*/).map((part) => el('kbd', null, part)));
      set.addEventListener('se-keys', (event) => {
        const { key: pressed, keyCode, shift, ctrl, alt, meta } = event.detail;
        if (MODIFIERS.has(pressed)) return;
        event.preventDefault();
        if (pressed === 'Escape') return;
        const next = { key_code: keyCode, alt_key: alt, shift_key: shift, ctrl_key: ctrl, meta_key: meta, display_name: '' };
        // Steam names it in its own words; else the keys as pressed
        const plain = [ctrl && 'Ctrl', alt && 'Alt', shift && 'Shift', meta && 'Meta', pressed.length === 1 ? pressed.toUpperCase() : pressed].filter(Boolean).join(' + ');
        Promise.resolve(run(() => client().Settings.RenderHotkey(next)))
          .catch(() => '')
          .then((said) => write(name, { ...next, display_name: said || plain }));
      });
      recorders.push(parts.catchKeys(set, { all: true }));
      node.append(set);
      if (key?.key_code) {
        const unbind = button('se-ov-tool', steamWord('#Hotkey_Modal_Unbind'), () => write(name, {
          key_code: 0, alt_key: false, shift_key: false, ctrl_key: false, meta_key: false, display_name: steamWord('#Settings_Hotkey_Modal_NotBound'),
        }));
        unbind.append(icon('close-sm'));
        node.append(unbind);
      }
      return node;
    };
    const number = (n) => n.toLocaleString(window.__seI18n?.locale);

    /*
     * Select processes: the apps playing sound, each with its level and whether it's recorded, as
     * Steam's page lists them (GameRecording.RegisterForAudioSessionsChanged, told again as the
     * levels move: the rows are kept and only their marks and meters change)
     */
    const procs = el('div', 'se-ov-rec-procs');
    const procRows = new Map(); // session id → { node, name, fill, flip, session }
    let audioSub = null;
    let sessions = [];
    let painting = 0;
    const paint = () => {
      painting = 0;
      const shown = sessions.filter(listed);
      const seen = new Set();
      for (const one of shown) {
        seen.add(one.id);
        let r = procRows.get(one.id);
        if (!r) {
          r = { node: el('div', 'se-ov-rec-proc'), name: el('span', 'se-ov-rec-proc-name'), fill: el('i') };
          const meter = el('span', 'se-ov-rec-level');
          meter.setAttribute('aria-hidden', 'true');
          meter.append(r.fill);
          r.flip = button('se-ov-switch', '', () => run(() => client().GameRecording.SetAudioSessionCaptureState(r.session.id, r.session.name, !r.session.is_captured)));
          r.flip.setAttribute('role', 'switch');
          r.node.append(r.name, meter, r.flip);
          procRows.set(one.id, r);
        }
        r.session = one;
        const name = one.name || steamWord('#Settings_GameRecording_AudioRecording_UnknownProcess');
        SE.setText(r.name, name);
        r.flip.setAttribute('aria-label', name);
        r.flip.setAttribute('aria-checked', String(!!one.is_captured));
        SE.attr(r.node, 'data-muted', one.is_muted ? '' : null);
        r.fill.style.transform = `scaleX(${Math.min(1, (one.recent_peak || 0) / PEAK_FULL)})`;
      }
      for (const [id, r] of procRows) {
        if (seen.has(id)) continue;
        r.node.remove();
        procRows.delete(id);
      }
      const rows = shown.map((one) => procRows.get(one.id).node);
      if (rows.length !== procs.childElementCount || rows.some((node, i) => procs.children[i] !== node)) {
        procs.replaceChildren(...(rows.length ? rows : [el('p', 'se-ov-empty', t('No other app is playing sound'))]));
      }
    };
    const listen = (on) => {
      if (!on) {
        run(() => audioSub?.unregister());
        audioSub = null;
        cancelAnimationFrame(painting);
        painting = 0;
        return;
      }
      if (audioSub) return;
      audioSub = run(() => client().GameRecording.RegisterForAudioSessionsChanged((raw) => {
        sessions = run(() => sessionsOf(raw)) || [];
        painting ||= requestAnimationFrame(paint);
      })) || null;
    };

    // What Steam's page leads with: [label, line, control(), group]; with recording off, nothing
    const rowsOf = (all) => {
      const mode = all.gamerecording_background_mode ?? 0;
      if (mode === 0) return [];
      const rows = [];
      const word = (name) => steamWord(`#Settings_GameRecording_${name}`);
      if (mode === 1) {
        const kept = Number(/^(\d+)min$/.exec(all.gamerecording_background_max_keep || '')?.[1]) || 0;
        const minutes = kept && !MINUTES.includes(kept) ? [...MINUTES, kept].sort((a, b) => a - b) : MINUTES;
        rows.push([word('Length'), '', () => picker(
          minutes.map((n) => ({ id: `${n}min`, name: steamWord('#Settings_GameRecording_Length_Choice_Minutes', number(n)) })), `${kept}min`, 'gamerecording_background_max_keep'
        ), 'video']);
        const seconds = Number(all.gamerecording_ic_seconds) || 0;
        rows.push([word('InstantClipDropdown_Label'), '', () => picker(
          [...new Set([...CLIP_SECONDS, ...(seconds ? [seconds] : [])])].sort((a, b) => a - b)
            .map((n) => ({ id: n, name: steamWord('#Settings_GameRecording_InstantClipDropdown_Option', number(n)) })),
          seconds, 'gamerecording_ic_seconds'
        ), 'video']);
      }
      rows.push([word('RecordingQuality'), '', () => picker(
        QUALITY.map(([id, name]) => ({ id, name: word(`BitRate_${name}_Short`) })),
        QUALITY.some(([id]) => id === all.gamerecording_video_bitrate) ? all.gamerecording_video_bitrate : 'preset_default', 'gamerecording_video_bitrate'
      ), 'video']);
      rows.push([word('MaxFrameRate'), '', () => picker(
        [...new Set([...(all.gamerecording_max_fps ? [all.gamerecording_max_fps] : []), ...FPS])].map((n) => ({ id: n, name: String(n) })),
        all.gamerecording_max_fps || FPS[0], 'gamerecording_max_fps'
      ), 'video']);
      rows.push([word('VideoMaxHeight'), word('VideoMaxHeight_Description'), () => picker(
        [...new Set([...HEIGHTS, all.gamerecording_video_maxheight || 0])]
          .map((n) => ({ id: n, name: n ? steamWord('#Settings_GameRecording_VideoMaxHeight_Pixels', number(n)) : word('VideoMaxHeight_Auto') })),
        all.gamerecording_video_maxheight || 0, 'gamerecording_video_maxheight'
      ), 'video']);
      for (const [name, token, line] of [['gamerecording_background_a_m', 'AudioRecording_Mic', ''],
        ['gamerecording_force_mic_mono', 'AudioRecording_MicMono', 'AudioRecording_MicMono_Description'],
        ['gamerecording_automatic_gain_control', 'AudioRecording_AGC', 'AudioRecording_AGC_Description']]) {
        rows.push([word(token), line ? word(line) : '', () => toggle(word(token), all[name], name), 'audio']);
      }
      rows.push([word('AudioSelection_Title'), '', () => picker(
        AUDIO.map((name, id) => ({ id, name: word(`AudioSelection_${name}`) })), all.gamerecording_background_audio ?? 0, 'gamerecording_background_audio'
      ), 'audio']);
      rows.push([word('Path'), all.gamerecording_background_path || '', () => folder(all.gamerecording_background_path), 'storage']);
      return rows;
    };

    // Steam's loaders for the game's recording (g_GRS.GetTimelineLoaderForGame); a new play session may
    // get its own: the Media card's recordings too (overlay-media-grid.js)
    ns.timelineLoadersOf = (gameid) =>
      [...(run(() => SE.global('g_GRS').m_mapTimelineLoaders.values()) || [])].map((one) => one.loader)
        .filter((loader) => String(run(() => loader.GetGameID())) === gameid);
    // How long Steam has been recording this play session, in ms; 0 while it isn't
    const liveOf = (gameid) => {
      for (const loader of ns.timelineLoadersOf(gameid)) {
        for (const id of run(() => [...loader.m_mapRunningTimelines.values()].map((one) => one.m_metadata?.timeline_id)) || []) {
          const ms = Number(run(() => loader.GetRunningTimelineDurationMS(id))) || 0;
          if (ms) return ms;
        }
      }
      return 0;
    };
    const span = (ms) => {
      const s = Math.floor(ms / 1000);
      const two = (n) => String(n).padStart(2, '0');
      return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
    };

    // The recordings' room on the disk, as Settings › Storage: the background recordings, the clips and what's free
    let disk = null;
    let diskAt = -Infinity;
    const readDisk = async (path) => {
      diskAt = performance.now();
      const grs = SE.global('g_GRS');
      const [kept, clips, free] = await Promise.all([grs.GetTotalDiskSpaceUsage(path, true), grs.GetTotalDiskSpaceUsage(path, false), grs.GetAvailableDiskSpace()]);
      disk = { kept: Number(kept) || 0, clips: Number(clips) || 0, free: Number(free) || 0 };
      ns.sync();
    };

    const tile = (mode, picked, name, line, glyph) => {
      const node = button('se-ov-rec-mode', '', () => write('gamerecording_background_mode', mode));
      node.setAttribute('aria-pressed', String(picked));
      node.append(icon(glyph), textOf(name, line));
      return node;
    };
    const row = (label, line, control) => {
      const node = el('div', 'se-ov-rec-row');
      node.append(textOf(label, line), control);
      return node;
    };

    const card = {
      window: NAME,
      title: t('Game Recording'),
      whole: true,
      tall: true,
      tools() {
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [close];
      },
      closed() {
        drop();
        listen(false);
      },
      destroy() {
        card.closed();
      },
      draw(c, appid, gameid) {
        const all = settings();
        const mode = all.gamerecording_background_mode ?? 0;
        listen(mode !== 0 && all.gamerecording_background_audio === 2); // the processes only while they're shown
        if (!c.modes) {
          // Built once: the tiles, what it's doing now, the settings
          c.modes = el('div', 'se-ov-rec-modes');
          c.modes.setAttribute('role', 'group');
          c.modes.setAttribute('aria-label', steamWord('#Settings_GameRecording_RecordingMode_Header2'));
          c.now = el('div', 'se-ov-rec-now');
          c.state = el('b', 'se-ov-rec-state');
          c.state.setAttribute('role', 'status');
          c.meter = el('div', 'se-ov-rec-meter');
          c.meter.append(el('i', 'se-ov-rec-kept'), el('i', 'se-ov-rec-clips'));
          c.disk = el('span', 'se-ov-rec-disk');
          c.where = el('div', 'se-ov-rec-where');
          c.where.append(c.meter, c.disk);
          const open = button('se-ov-pick se-ov-go', '', () => run(() => overlay().ChangeTimelineExpansion(true)));
          open.append(icon('video'), t('Open recording'));
          c.now.append(c.state, c.where, open);
          c.groups = el('div', 'se-ov-rec-groups');
          c.body.replaceChildren(c.modes, c.now, c.groups);
        }

        // Now: recording and for how long, then the disk
        const live = liveOf(gameid);
        SE.attr(c.now, 'data-live', live ? '' : null);
        SE.setText(c.state, live ? t('Recording · {length}', { length: span(live) }) : mode === 0 ? t('Recording is off') : t('Not recording'));
        if (performance.now() - diskAt > RELOAD_MS) readDisk(all.gamerecording_background_path || '').catch(() => { /* Steam's recording store not up: the meter stays hidden */ });
        c.where.hidden = !disk;
        if (disk) {
          const whole = disk.kept + disk.clips + disk.free || 1;
          c.meter.firstChild.style.flexGrow = String(disk.kept / whole);
          c.meter.lastChild.style.flexGrow = String(disk.clips / whole);
          SE.setText(c.disk, t('Recordings {kept} · clips {clips} · {free} free', { kept: SE.bytes(disk.kept), clips: SE.bytes(disk.clips), free: SE.bytes(disk.free) }));
        }

        const keep = Number(/^(\d+)min$/.exec(all.gamerecording_background_max_keep || '')?.[1]) || 0;
        const toggleKeys = all.gamerecording_background_tg?.key_code ? all.gamerecording_background_tg.display_name : '';
        const names = Object.fromEntries(MODES.map(([id, name]) => [id, steamWord(`#Settings_GameRecording_RecordingMode_${name}`)]));
        draw(c.modes, [mode, keep, toggleKeys, names], () => TILES.map(([id, glyph]) => tile(id, id === mode, names[id], {
          1: keep ? t('Keeps the last {n} min', { n: keep.toLocaleString(window.__seI18n?.locale) }) : t('Keeps your play as you go'),
          2: toggleKeys ? t('{keys} starts and stops it', { keys: toggleKeys }) : t('Starts when you press its shortcut'),
          0: t('Nothing is recorded'),
        }[id], glyph)));

        // The settings by group, two to a line; Off has none
        const rows = rowsOf(all);
        const values = Object.keys(all).filter((name) => name.startsWith('gamerecording_')).map((name) => all[name]);
        draw(c.groups, [mode, rows.map(([label, line]) => [label, line]), values], () => {
          drop();
          if (mode === 0) return [el('p', 'se-ov-empty', t('Pick how Steam records to see its settings'))];
          const nodes = GROUPS.map(([id, word]) => {
            const mine = rows.filter((one) => one[3] === id);
            if (!mine.length) return null;
            const group = el('section', 'se-ov-rec-group');
            group.append(el('h3', 'se-ov-rec-eyebrow', word()), ...mine.map(([label, line, control]) => row(label, line, control())));
            if (id === 'audio' && all.gamerecording_background_audio === 2) {
              group.append(el('h4', 'se-ov-rec-sub', steamWord('#Settings_GameRecording_AudioRecording_AdditionalProcesses')), procs);
            }
            return group;
          }).filter(Boolean);
          const keys = el('section', 'se-ov-rec-group');
          const shortcut = (token, name, fill) => {
            const label = steamWord(token, fill);
            return row(label, '', keysOf(all[name], name, label));
          };
          keys.append(el('h3', 'se-ov-rec-eyebrow', t('Shortcuts')),
            shortcut('#Settings_GameRecording_Hotkey_AddMarker', 'gamerecording_background_mk'));
          // As Steam's page: Instant clip while it records in the background, Start and stop while you do
          if (mode === 1) keys.append(shortcut('#Settings_Hotkey_TakeInstantClip', 'gamerecording_hotkey_ic', number(Number(all.gamerecording_ic_seconds) || 0)));
          if (mode === 2) keys.append(shortcut('#Settings_GameRecording_Hotkey_ToggleRecording', 'gamerecording_background_tg'));
          nodes.push(keys);
          return nodes;
        });
      },
    };
    return card;
  };
})(window.__se);
