/*
 * Part of the overlay's cards (overlay-cards.js): the Media card, in place of Steam's Screenshots
 * window (styles overlay-media.css).
 *
 * A game's screenshots, clips and background recordings, day by day, newest first; All / Screenshots /
 * Clips / Recordings over them and a search through captions and clip names. The one picked is told in
 * full beside them: a screenshot uploads to your Community profile with a caption, a spoiler mark and
 * who can see it (as Steam's uploader), is copied, shown in its folder or deleted; a clip is trimmed,
 * then saved as a video file (Steam's own export, its presets) or uploaded to your profile with a title
 * and who can see it, its link to copy (Steam's chat upload), or deleted; a recording opens in
 * Steam's own recording video. Pressing the big picture opens Steam's Media viewer.
 * The fields take the keys through a window of our own (overlay-keys.js `catchKeys`).
 *
 * Its screenshot loader and tiles are Game Overview's too (overlay-overview.js: `load`, `shotItem`,
 * `shotButton`).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const SHOTS_STEP = 1000; // Steam's own page size
  const TYPED_MS = 250;
  const DISK_MS = 30000; // the disk use is asked again this often while the card is open
  const TRIM_STEP_MS = 1000; // an arrow key moves a trim handle this far
  const TRIM_MIN_MS = 1000;
  const STRIP_FRAMES = 10; // pictures along a clip's trim strip
  const STRIP_PX = 160; // their longer side, as Steam's timeline asks for them
  const EXPORTED = 1; // Steam's clip export result: Success
  // Steam's EUCMFilePrivacyState, as its uploader maps its choices (library.js)
  const PRIVACY = [
    { id: 8, name: () => t('Public') },
    { id: 4, name: () => t('Friends only') },
    { id: 16, name: () => t('Unlisted') },
    { id: 2, name: () => t('Private') },
  ];
  // EPublishedFileVisibility, which Steam's clip upload takes (its chat sends a clip Unlisted)
  const CLIP_PRIVACY = [
    { id: 0, name: () => t('Public') },
    { id: 1, name: () => t('Friends only') },
    { id: 3, name: () => t('Unlisted') },
    { id: 2, name: () => t('Private') },
  ];
  const OK = 1; // EResult OK: g_GRS.UploadClip's and DeleteClip's answer
  const PAGE = 120; // tiles drawn at a time, the rest behind Show more
  // Steam's own export presets (its Share sheet): kb/s by width and frame rate
  const SIZES = [[3840, 2160], [1920, 1080], [1280, 720]];
  const RATES = [60, 30];
  const BITRATE = { 3840: { 60: 30000, 30: 24000 }, 1920: { 60: 12000, 30: 8000 }, 1280: { 60: 5000, 30: 4000 } };
  const QUALITY = [
    { id: 'high', share: 1, name: () => t('High') },
    { id: 'medium', share: 0.6, name: () => t('Medium') },
    { id: 'low', share: 0.35, name: () => t('Low') },
  ];
  const TABS = [
    { id: 'all', name: () => t('All') },
    { id: 'screenshot', name: () => t('Screenshots') },
    { id: 'clip', name: () => t('Clips') },
    { id: 'recording', name: () => t('Recordings') },
  ];

  // 0:42, 1:12:04
  const lengthOf = (ms) => {
    const s = Math.round(Number(ms) / 1000) || 0;
    const mm = Math.floor(s / 60) % 60;
    const ss = String(s % 60).padStart(2, '0');
    return s >= 3600 ? `${Math.floor(s / 3600)}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
  };
  const clock = new Intl.DateTimeFormat(window.__seI18n?.locale, { hour: 'numeric', minute: '2-digit' });
  const timeOf = (sec) => clock.format(sec * 1000);
  // A game ID's app: a non-Steam game's sits in the top 32 bits, its low 24 left 0 (Steam's CGameID); past 2^53, so BigInt
  const appOfGame = (id) => {
    const big = BigInt(id);
    return Number(big & 0xffffffn) || Number(big >> 32n);
  };

  parts.media = (ns) => {
    const { button, icon, draw, client, overlay } = ns;
    const grs = () => SE.global('g_GRS');

    /* ---------- What Steam has ---------- */

    let shots = { total: -1, list: [] }; // every game's, as Steam's Media page reads them
    const readShots = async () => {
      const api = client().Screenshots;
      const total = await api.GetAllAppsLocalScreenshotsCount();
      if (total === shots.total) return shots.list;
      const list = [];
      for (let i = 0; i < total; i += SHOTS_STEP) list.push(...await api.GetAllAppsLocalScreenshotsRange(i, Math.min(total, i + SHOTS_STEP) - 1));
      shots = { total, list };
      return list;
    };
    const forgetShots = () => {
      shots = { total: -1, list: [] };
      if (shown) shown.at = -Infinity;
    };

    // `id` stays the same through an upload, so the pick holds; `media`: the id Steam's Media viewer knows it by
    const shotItem = (shot) => ({
      type: 'screenshot',
      id: `${shot.strGameID}_${shot.hHandle}`,
      media: shot.bUploaded && shot.ugcHandle ? shot.ugcHandle : `${shot.strGameID}_${shot.hHandle}`,
      at: shot.nCreated,
      url: shot.strUrl.startsWith('https://') ? shot.strUrl : `https://steamloopback.host/${shot.strUrl}`,
      ratio: shot.nWidth / shot.nHeight || 0,
      shot,
      text: shot.strCaption || '',
    });
    const clipItem = (clip) => ({
      type: 'clip',
      id: clip.clip_id,
      at: Number(clip.date_clipped || clip.date_recorded) || 0,
      url: clip.thumbnail_url || '',
      ms: Number(clip.duration_ms) || 0,
      clip,
      text: clip.name || '',
    });
    /*
     * A session's picture, as Steam's scrubber asks one (g_GRS.LoadThumbnails with a recording's id, an
     * offset in µs from that recording's zero): the middle of its longest recording, or a little before
     * the end of one still being made, asked again as it grows (each LIVE_POSTER_MS, as the card draws
     * it again with its length), as Steam's own tile does; a finished one once per card. '' until it's in
     * and where Steam had none
     */
    const LIVE_POSTER_MS = 20000;
    let growing = null; // SE.poll while a session is being recorded
    const posters = new Map(); // recording_id → object URL, '' while asked or where Steam had none
    const posterAsked = new Map(); // a live recording's id → when its picture was last asked
    const posterOf = (recordings, runningMS) => {
      const length = (r) => Number(r.duration_ms) || Math.max(runningMS - (Number(r.start_offset_ms) || 0), 0);
      const r = [...(recordings || [])].sort((a, b) => length(b) - length(a))[0];
      if (!r?.recording_id) return '';
      const id = r.recording_id;
      const live = !Number(r.duration_ms);
      const stale = live && performance.now() - (posterAsked.get(id) ?? -Infinity) > LIVE_POSTER_MS - 1000; // the poll lands about on time
      if (!posters.has(id) || stale) {
        if (!posters.has(id)) posters.set(id, '');
        if (live) posterAsked.set(id, performance.now());
        const ms = length(r);
        const at = Number(r.duration_ms) ? ms / 2 : Math.max(ms - 5000, 0);
        // Its offsets count from the recording's zero where Steam gives one (sp.js FindRecordingAndOffset…)
        const zero = Number(r.recording_zero_timeline_offset_ms);
        const from = Number.isFinite(zero) ? (Number(r.start_offset_ms) || 0) + at - zero : at;
        Promise.resolve(grs().LoadThumbnails(id, undefined, undefined, [Math.max(Math.floor(from * 1000), 0)], 512, true))
          .then((got) => {
            const data = run(() => got[0].image_data());
            if (!data?.length || !posters.has(id)) return;
            const old = posters.get(id); // the live one's last picture, kept until this one is in
            posters.set(id, URL.createObjectURL(new Blob([data], { type: 'image/jpeg' })));
            if (old) URL.revokeObjectURL(old);
            ns.sync();
          })
          .catch(() => { /* Steam's recording store couldn't read it: the plain tile stays */ });
      }
      return posters.get(id);
    };
    /*
     * The play sessions Steam recorded in the background, from every loader of the game (overlay-recording.js):
     * those it listed, and the one running now (m_mapRunningTimelines), its length still growing
     */
    const recordingItems = (gameid) => {
      const sessions = new Map(); // timeline_id → item
      for (const loader of ns.timelineLoadersOf?.(gameid) || []) {
        const running = run(() => [...loader.m_mapRunningTimelines.values()].map((one) => one.m_metadata)) || [];
        const live = new Set(running.map((metadata) => metadata?.timeline_id));
        for (const metadata of [...(run(() => loader.m_rgTimelineMetadata.map((one) => one.metadata)) || []), ...running]) {
          const id = metadata?.timeline_id;
          if (!id || sessions.has(id)) continue;
          const runningMS = Number(run(() => loader.GetRunningTimelineDurationMS(id))) || 0;
          const ms = Number(metadata.duration_ms) || runningMS;
          sessions.set(id, {
            type: 'recording',
            id,
            at: Number(metadata.date_recorded) || 0,
            url: posterOf(metadata.recordings, runningMS),
            ms,
            live: live.has(id), // being recorded now
            text: '',
          });
        }
      }
      return [...sessions.values()];
    };

    // Game Overview's tile too: Steam's Media viewer on it
    const shotButton = ({ type, id, media = id, at, url, length, ratio }) => {
      const shot = button('se-ov-shot', SE.day(at), () => run(() => overlay().ShowMedia({ initialItem: { type, id: media } })));
      if (ratio) shot.style.setProperty('--se-ov-ratio', ratio);
      if (url) shot.append(picture(url));
      if (length) shot.append(el('span', null, length));
      return shot;
    };
    function picture(url) {
      const img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => img.remove(); // deleted from the disk: the ground shows
      img.src = url;
      return img;
    }

    let disk = { at: -Infinity, bytes: 0 };
    const readDisk = async () => {
      disk.at = performance.now();
      const asked = await Promise.allSettled([
        client().Screenshots.GetTotalDiskSpaceUsage(),
        grs().GetTotalDiskSpaceUsage('', true),
        grs().GetTotalDiskSpaceUsage('', false),
      ]);
      disk = { at: disk.at, bytes: asked.reduce((sum, one) => sum + (Number(one.value) || 0), 0) };
      ns.sync();
    };

    /* ---------- What you pick and type ---------- */

    const view = { of: '', game: '', tab: 'all', sort: 'new', pick: '' }; // of: the game being played
    const search = { shown: '', wait: 0 };
    const typed = (words) => {
      clearTimeout(search.wait);
      search.wait = setTimeout(() => {
        search.shown = words.trim().toLocaleLowerCase();
        ns.sync();
      }, TYPED_MS);
    };
    // The picked item's form, started again for each pick
    let form = { id: '' };
    const formFor = (item) => {
      if (form.id !== item.id) {
        form = {
          id: item.id,
          caption: item.shot?.strCaption || '',
          spoiler: !!item.shot?.bSpoilers,
          privacy: PRIVACY[0].id,
          seen: CLIP_PRIVACY[0].id,
          link: item.clip?.published_file_id && item.clip.published_file_id !== '0'
            ? `https://steamcommunity.com/sharedfiles/filedetails/?id=${item.clip.published_file_id}` : '',
          from: 0,
          to: item.ms || 0,
          size: 1,
          rate: 0,
          quality: 'high',
          busy: '',
          said: '',
          asking: false,
        };
      }
      return form;
    };
    // `by`: the action it tells of, for a clip's two panels (status)
    const say = (words, by = form.busy) => {
      form.saidBy = by;
      form.busy = '';
      form.said = words;
      ns.sync();
    };

    /* ---------- What you do here ---------- */

    const upload = async (item) => {
      const { strGameID: game, hHandle: handle } = item.shot;
      const f = form; // another pick meanwhile starts a form of its own
      f.busy = 'upload';
      f.said = '';
      ns.sync();
      let ok = false;
      try {
        const api = client();
        await api.Apps.SetLocalScreenshotCaption(game, handle, f.caption.trim());
        await api.Apps.SetLocalScreenshotSpoiler(game, handle, f.spoiler);
        ok = !!await api.Screenshots.UploadLocalScreenshot(game, handle, f.privacy);
      } catch (err) {
        SE.debug.note(err, 'screenshot upload');
      }
      if (ok) forgetShots();
      if (f === form) say(ok ? t('Uploaded to your profile') : t('The screenshot couldn’t be uploaded'));
    };

    // Not while it's being saved or uploaded: Steam's converter would lose its source
    const remove = async (item) => {
      const f = form;
      if (f.busy) return;
      f.asking = false;
      f.busy = 'delete';
      ns.sync();
      // Neither throws on a refusal: DeleteClip answers an EResult, DeleteLocalScreenshots { bSuccess }
      let ok = false;
      try {
        if (item.type === 'clip') ok = await grs().DeleteClip(item.id) === OK;
        else ok = !!(await client().Screenshots.DeleteLocalScreenshots([{ gameID: item.shot.strGameID, rgHandles: [item.shot.hHandle] }]))?.bSuccess;
      } catch (err) {
        SE.debug.note(err, 'media delete');
      }
      if (ok) forgetShots();
      if (f !== form) return;
      if (!ok) {
        say(t('It couldn’t be deleted'));
        return;
      }
      view.pick = '';
      form = { id: '' };
      ns.sync();
    };

    const copy = async (item) => {
      try {
        const path = await client().Screenshots.GetLocalScreenshotPath(item.shot.strGameID, item.shot.hHandle);
        await client().System.CopyFilesToClipboard([path]);
        say(t('Copied'));
      } catch (err) {
        SE.debug.note(err, 'screenshot copy');
        say(t('It couldn’t be copied'));
      }
    };

    const settingsOf = (f) => {
      const [width, height] = SIZES[f.size];
      const fps = RATES[f.rate];
      const share = QUALITY.find((one) => one.id === f.quality).share;
      return { bitrate_kbps: Math.round(BITRATE[width][fps] * share), width, height, frames_per_second: fps };
    };
    // As Steam's own estimate: kb/s over the length kept
    const sizeOf = (f) => (settingsOf(f).bitrate_kbps * 1024 * ((f.to - f.from) / 1000)) / 8;

    /*
     * Where to save it is asked in Steam's file dialog; a trimmed clip is first saved as a temporary clip
     * of the part kept, then exported and let go, as Steam's Share sheet does.
     */
    const saveVideo = async (item) => {
      const { clip } = item;
      const f = form;
      let path = '';
      try {
        path = await client().System.OpenFileDialog({
          strTitle: t('Save video'),
          bSaveMode: true,
          strInitialFile: `${(clip.name || t('Clip')).replace(/[\\/:*?\x22<>|]+/g, ' ').trim()}.mp4`,
          rgFilters: [{ rFilePatterns: ['*.mp4'], strFileTypeName: 'MP4', bUseAsDefault: true }],
        });
      } catch { /* the dialog closed without a file */ }
      if (!path || f !== form) return;
      f.busy = 'save';
      f.said = '';
      ns.sync();
      let temp = '';
      let ok = false;
      try {
        let id = clip.clip_id;
        if (f.from > 0 || f.to < item.ms) {
          const start = Number(clip.start_offset_ms) || 0;
          const at = (ms) => ({ timeline_id: clip.start_timeline_id, offset_ms: String(Math.round(start + ms)) });
          const made = await grs().SaveClip(clip.game_id, clip.clip_id, clip.name || '', at(f.from), at(f.to), true, false);
          temp = made?.clipSummary?.clip_id || '';
          if (!temp) throw new Error(`clip not made: ${made?.result}`);
          id = temp;
        }
        ok = await grs().ExportClip(id, path, settingsOf(f), false) === EXPORTED;
      } catch (err) {
        SE.debug.note(err, 'clip export');
      }
      if (temp) run(() => grs().DeleteClip(temp));
      if (f === form) say(ok ? t('Saved') : t('The video couldn’t be saved'));
    };

    /*
     * As Steam's chat sends a clip (g_GRS.UploadClip): it answers the page's address once it's up. A
     * trimmed clip uploads the part kept, saved first as a lasting clip of its own (nothing of Steam's
     * uploads a temporary one), let go again when the upload fails.
     */
    const uploadClip = async (item) => {
      const { clip } = item;
      const f = form;
      f.busy = 'upload';
      f.said = '';
      ns.sync();
      let url = '';
      let trimmed = '';
      try {
        let id = clip.clip_id;
        if (f.from > 0 || f.to < item.ms) {
          const start = Number(clip.start_offset_ms) || 0;
          const at = (ms) => ({ timeline_id: clip.start_timeline_id, offset_ms: String(Math.round(start + ms)) });
          const made = await grs().SaveClip(clip.game_id, clip.clip_id, f.caption.trim() || clip.name || '', at(f.from), at(f.to), false, false);
          id = trimmed = made?.clipSummary?.clip_id || '';
          if (!id) throw new Error(`clip not made: ${made?.result}`);
        }
        const done = await grs().UploadClip(id, f.caption.trim() || clip.name || '', '', f.seen);
        if (done?.eResult === OK) url = done.strURL || '';
      } catch (err) {
        SE.debug.note(err, 'clip upload');
      }
      if (trimmed && !url) run(() => grs().DeleteClip(trimmed));
      if (f !== form) return;
      if (url) f.link = url;
      say(url ? t('Uploaded to your profile') : t('The clip couldn’t be uploaded'));
    };

    /*
     * A clip's pictures along its length, as Steam's timeline asks for them (g_GRS.LoadThumbnails: JPEG
     * bytes at offsets in µs from the clip's start), one ask per clip while the card is open
     */
    const strips = new Map(); // clip_id → Promise of object URLs ('' where Steam had none)
    const stripOf = (item) => {
      const id = item.clip.clip_id;
      if (!strips.has(id)) {
        const at = Array.from({ length: STRIP_FRAMES }, (_, i) => Math.floor(((i + 0.5) * item.ms * 1000) / STRIP_FRAMES));
        strips.set(id, Promise.resolve(grs().LoadThumbnails(undefined, id, undefined, at, STRIP_PX, false))
          .then((got) => [...(got || [])].map((one) => {
            const data = run(() => one.image_data());
            return data?.length ? URL.createObjectURL(new Blob([data], { type: 'image/jpeg' })) : '';
          }))
          .catch(() => [])); // Steam's recording store couldn't read it: the plain strip stays
      }
      return strips.get(id);
    };
    const letGoStrips = () => {
      for (const urls of strips.values()) urls.then((list) => list.forEach((url) => url && URL.revokeObjectURL(url)));
      strips.clear();
      for (const url of posters.values()) if (url) URL.revokeObjectURL(url);
      posters.clear();
      posterAsked.clear();
    };

    /* ---------- Parts ---------- */

    // A labelled pick button and its menu: { node, set(items, current), drop }
    const choice = (label, picked) => parts.choice(ns, label, picked);

    const thumb = (item, className) => {
      const box = el('span', `se-ov-media-thumb ${className}`);
      box.setAttribute('aria-hidden', 'true');
      box.append(icon(item.type === 'screenshot' ? 'photo' : 'video'));
      if (item.url) box.append(picture(item.url));
      return box;
    };

    let tiles = new Map(); // id → the grid's tile, as last drawn
    let tilesPick = null; // the tile shown as picked
    const tile = (item) => {
      // Under each its time (the grid is by day), a clip its name; what it is on the art's corner
      const label = item.live ? t('Recording now') : item.clip?.name || timeOf(item.at);
      const node = button('se-ov-media-tile', label, () => {
        view.pick = item.id;
        ns.sync();
      });
      node.setAttribute('aria-current', 'false'); // the pick's is flipped on in place (draw)
      tiles.set(item.id, node);
      const art = thumb(item, '');
      if (item.ms) art.append(el('span', 'se-ov-media-length', lengthOf(item.ms)));
      if (item.live) art.append(el('span', 'se-ov-media-live', t('Live')));
      else if (item.type !== 'screenshot') art.append(el('span', 'se-ov-media-kind', item.type === 'clip' ? t('Clip') : t('Session')));
      if (item.shot?.bUploaded) {
        const mark = el('span', 'se-ov-media-up');
        mark.title = t('On your profile');
        mark.append(icon('globe'));
        art.append(mark);
      }
      node.append(art, el('span', 'se-ov-media-when', label));
      return node;
    };

    const toolButton = (name, label, press) => {
      const node = button('se-ov-tool', label, press);
      node.append(icon(name));
      return node;
    };
    const asked = (item) => {
      const box = el('div', 'se-ov-media-ask');
      box.setAttribute('role', 'alertdialog');
      const question = item.type === 'clip' ? t('Delete this clip?') : t('Delete this screenshot?');
      box.setAttribute('aria-label', question);
      const keep = button('se-ov-pick', '', () => {
        form.asking = false;
        ns.sync();
      });
      keep.textContent = t('Keep');
      const gone = button('se-ov-pick se-ov-media-delete', '', () => remove(item));
      gone.textContent = t('Delete');
      box.append(el('b', null, question), keep, gone);
      return box;
    };

    const fields = []; // the side's fields' key windows, let go when it's drawn again
    const letGoFields = () => {
      for (const done of fields.splice(0)) done();
    };

    const toggle = (name, line, on, flip) => {
      const row = el('div', 'se-ov-media-switch');
      const words = el('span', 'se-ov-row-text');
      words.append(el('b', null, name), el('span', null, line));
      const node = button('se-ov-switch', name, flip);
      node.setAttribute('role', 'switch');
      node.setAttribute('aria-checked', String(on));
      row.append(words, node);
      return row;
    };

    const pickers = []; // the side's menus, let go when it's drawn again
    const sideChoice = (label, items, current, picked) => {
      const one = choice(label, (id) => picked(id));
      one.set(items, current);
      pickers.push(one);
      return one.node;
    };
    const letGoPickers = () => {
      for (const one of pickers.splice(0)) one.drop();
    };

    // A clip's panels each tell only of their own action (`by`)
    const status = (f, by) => {
      const busy = { upload: t('Uploading…'), save: t('Saving…'), delete: t('Deleting…') }[f.busy];
      const mine = !by || (f.busy ? f.busy === by : f.saidBy === by);
      const node = el('p', 'se-ov-media-status', mine ? busy || f.said : '');
      node.setAttribute('role', 'status');
      return node;
    };

    const uploadPanel = (item, f) => {
      const clip = item.type === 'clip';
      const panel = el('div', 'se-ov-media-panel');
      const head = el('div', 'se-ov-media-panel-head');
      head.append(icon('globe'), el('b', null, t('Upload to your Community profile')));
      const field = el('label', 'se-ov-media-field');
      const caption = el('input');
      caption.type = 'text';
      caption.value = f.caption;
      caption.placeholder = clip ? t('Title') : t('Caption');
      caption.setAttribute('aria-label', caption.placeholder);
      caption.addEventListener('input', () => {
        f.caption = caption.value;
      });
      field.append(caption);
      fields.push(parts.catchKeys(caption)); // this page never gets the keys (overlay-keys.js)
      const who = el('div', 'se-ov-media-line');
      const key = clip ? 'seen' : 'privacy';
      who.append(el('span', null, t('Who can see it')),
        sideChoice('', (clip ? CLIP_PRIVACY : PRIVACY).map((one) => ({ id: one.id, name: one.name() })), f[key], (id) => {
          f[key] = id;
          ns.sync();
        }));
      const go = button('se-ov-media-primary', '', () => (clip ? uploadClip(item) : upload(item)));
      go.disabled = !!f.busy;
      go.append(icon('globe'), el('span', null, t('Upload')));
      const acts = el('div', 'se-ov-media-acts');
      acts.append(go);
      if (clip && f.link) {
        // Its page on your profile, to send where you like
        const link = button('se-ov-pick', '', async () => say(await SE.copy(f.link) ? t('Link copied') : t('It couldn’t be copied'), 'upload'));
        link.append(icon('copy'), el('span', null, t('Copy link')));
        acts.append(link);
      }
      panel.append(head, field);
      if (!clip) {
        panel.append(toggle(t('Spoiler'), t('Blurred until someone opens it'), f.spoiler, () => {
          f.spoiler = !f.spoiler;
          ns.sync();
        }));
      }
      panel.append(who, acts, status(f, clip ? 'upload' : ''));
      return panel;
    };

    /*
     * The part kept: two handles over the clip's length and its pictures, dragged or moved with the arrow
     * keys. The playhead follows the pointer over the strip, or the handle moved; the big picture (`art`)
     * shows the clip's nearest picture there meanwhile
     */
    const trimmer = (item, f, art) => {
      const strip = el('div', 'se-ov-media-trim');
      const frames = el('span', 'se-ov-media-trim-frames');
      let shots = [];
      stripOf(item).then((urls) => {
        shots = urls;
        frames.replaceChildren(...urls.map((url) => {
          const img = el('img');
          img.alt = '';
          if (url) img.src = url;
          return img;
        }));
      });
      const head = el('span', 'se-ov-media-trim-head');
      head.hidden = true;
      const peekImg = el('img', 'se-ov-media-peek');
      peekImg.alt = '';
      peekImg.hidden = true;
      art.append(peekImg);
      // At `ms` into the clip, or put away (null)
      const peek = (ms) => {
        const shot = ms == null ? '' : shots[Math.min(STRIP_FRAMES - 1, Math.floor((ms / item.ms) * STRIP_FRAMES))];
        head.hidden = ms == null;
        if (ms != null) {
          strip.style.setProperty('--se-ov-at', ms / item.ms);
          head.dataset.at = lengthOf(ms);
        }
        peekImg.hidden = !shot;
        if (shot) peekImg.src = shot;
      };
      let box = null; // the strip's place, read as the pointer comes in: it doesn't move under it
      strip.addEventListener('pointerenter', () => { box = strip.getBoundingClientRect(); });
      strip.addEventListener('pointermove', (event) => {
        if (!box?.width || event.buttons) return; // a handle being dragged shows its own place
        peek(Math.min(item.ms, Math.max(0, ((event.clientX - box.left) / box.width) * item.ms)));
      });
      strip.addEventListener('pointerleave', () => peek(null));
      const kept = el('span', 'se-ov-media-trim-kept');
      const place = () => {
        strip.style.setProperty('--se-ov-from', f.from / item.ms);
        strip.style.setProperty('--se-ov-to', f.to / item.ms);
        SE.setText(words, t('Keep {from} – {to}', { from: lengthOf(f.from), to: lengthOf(f.to) }));
        SE.setText(share, t('{kept} of {all}', { kept: lengthOf(f.to - f.from), all: lengthOf(item.ms) }));
        SE.setText(size, t('About {size}', { size: SE.bytes(sizeOf(f)) }));
        undo.hidden = f.from === 0 && f.to === item.ms;
      };
      const move = (end, ms) => {
        const at = Math.round(Math.min(item.ms, Math.max(0, ms)));
        if (end === 'from') f.from = Math.min(at, f.to - TRIM_MIN_MS);
        else f.to = Math.max(at, f.from + TRIM_MIN_MS);
        f.from = Math.max(0, f.from);
        f.to = Math.min(item.ms, f.to);
        place();
        peek(f[end]);
      };
      const handle = (end, label) => {
        const node = el('span', 'se-ov-media-trim-end');
        node.dataset.end = end;
        node.tabIndex = 0;
        node.setAttribute('role', 'slider');
        node.setAttribute('aria-label', label);
        node.setAttribute('aria-valuemin', '0');
        node.setAttribute('aria-valuemax', String(Math.round(item.ms / 1000)));
        const value = () => node.setAttribute('aria-valuenow', String(Math.round(f[end] / 1000)));
        value();
        node.addEventListener('keydown', (event) => {
          const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
          if (!step) return;
          event.preventDefault();
          move(end, f[end] + step * TRIM_STEP_MS);
          value();
        });
        node.addEventListener('blur', () => peek(null));
        // Read once at the press: the strip doesn't move while a handle does
        node.addEventListener('pointerdown', (event) => {
          event.preventDefault();
          const box = strip.getBoundingClientRect();
          node.setPointerCapture(event.pointerId);
          const drag = (e) => {
            move(end, ((e.clientX - box.left) / box.width) * item.ms);
            value();
          };
          const stop = () => {
            peek(null);
            node.removeEventListener('pointermove', drag);
            node.removeEventListener('pointerup', stop);
            node.removeEventListener('pointercancel', stop);
          };
          node.addEventListener('pointermove', drag);
          node.addEventListener('pointerup', stop);
          node.addEventListener('pointercancel', stop);
        });
        return node;
      };
      strip.append(frames, kept, head, handle('from', t('Start')), handle('to', t('End')));
      const line = el('div', 'se-ov-media-line');
      const words = el('b', 'se-ov-media-keep');
      const share = el('span');
      const undo = button('se-ov-tool', t('Undo trim'), () => {
        f.from = 0;
        f.to = item.ms;
        place();
        for (const node of strip.querySelectorAll('[role="slider"]')) node.setAttribute('aria-valuenow', String(Math.round(f[node.dataset.end] / 1000)));
      });
      undo.append(icon('undo'));
      line.append(words, share, undo);
      const size = el('span', 'se-ov-media-size');
      place();
      return { strip, line, size };
    };

    const exportPanel = (item, f, size) => {
      const panel = el('div', 'se-ov-media-panel');
      const head = el('div', 'se-ov-media-panel-head');
      head.append(el('b', null, t('Save as a video file')), el('span', null, 'MP4'));
      const set = (key) => (id) => {
        f[key] = id;
        ns.sync();
      };
      const shape = el('div', 'se-ov-media-line');
      shape.append(
        sideChoice(t('Size'), SIZES.map(([w, h], i) => ({ id: i, name: `${w} × ${h}` })), f.size, set('size')),
        sideChoice(t('Frame rate'), RATES.map((fps, i) => ({ id: i, name: String(fps) })), f.rate, set('rate')));
      const grade = el('div', 'se-ov-media-line');
      grade.append(sideChoice(t('Quality'), QUALITY.map((one) => ({ id: one.id, name: one.name() })), f.quality, set('quality')), size);
      const go = button('se-ov-media-primary', '', () => saveVideo(item));
      go.disabled = !!f.busy;
      go.append(icon('drive-download'), el('span', null, t('Save video')));
      const acts = el('div', 'se-ov-media-acts');
      acts.append(go);
      panel.append(head, shape, grade, acts, status(f, 'save'));
      return panel;
    };

    const side = (item) => {
      letGoFields();
      letGoPickers();
      const f = formFor(item);
      const node = el('div', 'se-ov-media-side');
      const big = button('se-ov-media-big', item.type === 'recording' ? t('Open recording') : t('Open in Steam’s media viewer'), () => {
        if (item.type === 'recording') run(() => overlay().ChangeTimelineExpansion(true));
        else run(() => overlay().ShowMedia({ initialItem: { type: item.type, id: item.media || item.id } }));
      });
      const art = thumb(item, 'se-ov-media-thumb-big');
      if (item.type !== 'screenshot') {
        const play = el('span', 'se-ov-media-play');
        play.append(icon('play'));
        art.append(play);
      }
      big.append(art);
      node.append(big);

      const when = `${SE.day(item.at)} · ${timeOf(item.at)}`;
      const about = el('div', 'se-ov-media-about');
      let title = when;
      let line = '';
      if (item.type === 'screenshot') {
        title = item.shot.strCaption || when;
        line = [item.shot.strCaption ? when : '', item.shot.nWidth ? `${item.shot.nWidth} × ${item.shot.nHeight}` : '',
          item.shot.bUploaded ? t('On your profile') : ''].filter(Boolean).join(' · ');
      } else if (item.type === 'clip') {
        title = item.clip.name || when;
        line = [item.clip.name ? when : '', t('A clip you saved')].filter(Boolean).join(' · ');
      } else if (item.live) line = t('Recording now · {length}', { length: lengthOf(item.ms) });
      else line = t('Whole session · {length}', { length: lengthOf(item.ms) });
      about.append(el('b', null, title), el('span', null, line));
      const tools = el('div', 'se-ov-media-tools');
      if (item.type === 'screenshot') {
        tools.append(
          toolButton('copy', t('Copy'), () => copy(item)),
          toolButton('folder', t('Show in folder'), () => run(() => client().Screenshots.ShowScreenshotsOnDisk(item.shot.strGameID))));
      }
      if (item.type !== 'recording') {
        const trash = toolButton('trash', t('Delete'), () => {
          form.asking = true;
          ns.sync();
        });
        trash.disabled = !!f.busy; // a save or upload under way still reads it
        tools.append(trash);
      }
      const top = el('div', 'se-ov-media-top');
      top.append(about, f.asking ? asked(item) : tools);

      if (item.type === 'clip' && item.ms >= TRIM_MIN_MS * 2) {
        const trim = trimmer(item, f, art);
        node.append(trim.strip, trim.line, top, exportPanel(item, f, trim.size), uploadPanel(item, f));
      } else if (item.type === 'screenshot') {
        node.append(top, item.shot.bUploaded ? status(f) : uploadPanel(item, f));
      } else if (item.type === 'recording') {
        const open = button('se-ov-media-primary', '', () => run(() => overlay().ChangeTimelineExpansion(true)));
        open.append(icon('video'), el('span', null, t('Open recording')));
        const acts = el('div', 'se-ov-media-acts');
        acts.append(open);
        node.append(top, acts);
      } else node.append(top, status(f));
      return node;
    };

    /*
     * The grid's items, searched, on the tab and in order. The card is drawn each second: the screenshots
     * and clips are made again only when Steam's lists, the search, tab or order change; the few
     * recordings are merged in each time, a live one's length still growing
     */
    const ORDER = { new: (a, b) => b.at - a.at, old: (a, b) => a.at - b.at };
    const matches = (item) => !search.shown || item.text.toLocaleLowerCase().includes(search.shown);
    const onTab = (item) => view.tab === 'all' || item.type === view.tab;
    let listed = { key: null };
    let gameIds = { shots: null, of: '', ids: [] }; // the Game picker's, made again with the screenshots
    const listOf = (gameid) => {
      const clips = (run(() => grs().GetClipSummariesForGame(view.game)) || []).filter((clip) => !clip.temporary);
      // Steam answers a new copy of its clip list each time: its clips stay the same objects until one changes
      const key = [shots.list, view.game, search.shown, view.tab, view.sort, ...clips];
      if (key.length !== listed.key?.length || key.some((one, i) => one !== listed.key[i])) {
        const found = [
          ...shots.list.filter((shot) => String(shot.strGameID) === view.game).map(shotItem),
          ...clips.map(clipItem),
        ].filter(matches);
        const counts = { all: found.length, screenshot: 0, clip: 0, recording: 0 };
        for (const item of found) counts[item.type]++;
        listed = { key, counts, list: found.filter(onTab).sort(ORDER[view.sort]) };
      }
      const recordings = view.game === gameid ? recordingItems(gameid) : [];
      const counts = { ...listed.counts };
      const mine = recordings.filter(matches);
      counts.all += mine.length;
      counts.recording += mine.length;
      const tabbed = mine.filter(onTab);
      return {
        list: tabbed.length ? [...listed.list, ...tabbed].sort(ORDER[view.sort]) : listed.list,
        counts,
        recording: recordings.some((item) => item.live),
      };
    };

    /* ---------- The card ---------- */

    let letGo = null; // the search field's key window
    let shown = null; // the card while it's open
    let tabButtons = [];
    let games = null;
    let sorts = null;
    let diskText = null;
    const card = {
      window: 'Screenshots',
      title: t('Media'),
      whole: true,
      tall: true,
      alone: true, // as Game Overview: it takes the other cards' place, as wide as the bar
      load: async (appid, gameid) => (await readShots()).filter((shot) => String(shot.strGameID) === gameid),
      shotItem,
      shotButton,
      tools() {
        const tabs = el('div', 'se-seg');
        tabs.setAttribute('role', 'group');
        tabs.setAttribute('aria-label', t('Show'));
        tabButtons = TABS.map((tab) => {
          const node = button('', '', () => {
            view.tab = tab.id;
            ns.sync();
          });
          node.append(tab.name(), el('b'));
          tabs.append(node);
          return { tab, node };
        });
        const find = parts.searchField(ns, t('Search captions'), typed, { bare: true });
        letGo = parts.catchKeys(find.input); // this page never gets the keys (overlay-keys.js)
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [tabs, find.node, close];
      },
      closed() {
        letGo?.();
        letGo = null;
        letGoFields();
        letGoPickers();
        games?.drop();
        sorts?.drop();
        games = sorts = diskText = shown = null;
        clearTimeout(search.wait);
        search.shown = '';
        // An open Delete prompt doesn't come back; a save or upload under way keeps its form, which it ends
        form.asking = false;
        if (!form.busy) form = { id: '' };
        tiles = new Map();
        listed = { key: null };
        letGoStrips();
        growing?.disconnect();
        growing = null;
      },
      destroy() {
        card.closed();
      },
      draw(c, appid, gameid) {
        shown = c;
        if (view.of !== gameid) Object.assign(view, { of: gameid, game: gameid, pick: '' });
        if (!c.main) {
          // Built once: the pickers and the grid's box stay, the tiles and the side are drawn again
          games = choice(t('Game'), (id) => {
            Object.assign(view, { game: id, pick: '' });
            ns.sync();
          });
          sorts = choice(t('Sort'), (id) => {
            view.sort = id;
            ns.sync();
          });
          diskText = el('span', 'se-ov-media-disk');
          const bar = el('div', 'se-ov-media-bar');
          bar.append(games.node, sorts.node, diskText);
          c.grid = el('div', 'se-ov-media-days');
          c.main = el('div', 'se-ov-media-main');
          c.main.append(bar, c.grid);
          c.side = el('div', 'se-ov-media-beside');
          c.body.replaceChildren(c.main, c.side);
        }
        if (performance.now() - disk.at > DISK_MS) readDisk().catch(() => { /* Steam's stores not up: the size stays out */ });
        SE.setText(diskText, disk.bytes ? t('{size} on disk', { size: SE.bytes(disk.bytes) }) : '');

        if (gameIds.shots !== shots.list || gameIds.of !== gameid) {
          gameIds = { shots: shots.list, of: gameid, ids: [...new Set([gameid, ...shots.list.map((shot) => String(shot.strGameID))])] };
        }
        games.set(gameIds.ids.map((id) => ({ id, name: SE.gameName(run(() => appOfGame(id))) || id })), view.game);
        sorts.set([{ id: 'new', name: t('Newest') }, { id: 'old', name: t('Oldest') }], view.sort);

        const { list, counts, recording } = listOf(gameid);
        // A session being recorded grows with no event of Steam's: drawn again while one is listed
        if (recording && !growing) growing = SE.poll(() => ns.sync(), LIVE_POSTER_MS);
        else if (!recording && growing) {
          growing.disconnect();
          growing = null;
        }
        for (const { tab, node } of tabButtons) {
          node.setAttribute('aria-pressed', String(tab.id === view.tab));
          SE.setText(node.lastChild, counts[tab.id].toLocaleString());
        }
        const picked = list.find((item) => item.id === view.pick) || list[0] || null;
        view.pick = picked?.id || '';

        // More drawn keeps the grid where it was; a new tab, game or search starts from its top, a page long
        const where = `${view.game}\n${view.tab}\n${view.sort}\n${search.shown}`;
        const at = c.where === where ? c.grid.scrollTop : 0;
        if (c.where !== where) c.more = PAGE;
        c.where = where;
        draw(c.grid, [where, list.length, list.slice(0, c.more).map((item) => [item.id, item.url, item.ms, !!item.live, !!item.shot?.bUploaded])], () => {
          tiles = new Map();
          tilesPick = null;
          if (!list.length) return [el('p', 'se-ov-empty', search.shown ? t('Nothing found') : t('Nothing here yet'))];
          const days = []; // the whole list's, so a day cut by the page still counts all of its items
          for (const item of list) {
            const day = SE.day(item.at);
            if (days.at(-1)?.day !== day) days.push({ day, items: [] });
            days.at(-1).items.push(item);
          }
          let left = c.more;
          const rows = days.flatMap(({ day, items }) => {
            if (left <= 0) return [];
            const head = el('div', 'se-ov-media-day');
            head.append(el('b', null, day), el('span', null, t.n(items.length, '{n} item', '{n} items', { n: items.length.toLocaleString() })));
            const grid = el('div', 'se-ov-media-grid');
            grid.append(...items.slice(0, left).map(tile));
            left -= items.length;
            return [head, grid];
          });
          if (list.length > c.more) {
            const more = button('se-ov-pick se-ov-media-more', '', () => {
              const next = list[c.more]?.id; // the button goes with the grid drawn again: focus moves on to what it showed
              c.more += PAGE;
              ns.sync();
              tiles.get(next)?.focus();
            });
            more.textContent = t('Show more');
            rows.push(more);
          }
          return rows;
        });
        if (at && c.grid.scrollTop !== at) c.grid.scrollTop = at;
        // A pick only moves the mark, the grid stays
        if (tilesPick !== view.pick) {
          tiles.get(tilesPick)?.setAttribute('aria-current', 'false');
          tiles.get(view.pick)?.setAttribute('aria-current', 'true');
          tilesPick = view.pick;
        }

        const f = picked ? formFor(picked) : null;
        c.side.hidden = !picked;
        draw(c.side, picked ? [picked.id, picked.url, picked.ms, !!picked.live, picked.text, !!picked.shot?.bUploaded, f.spoiler, f.privacy, f.seen, f.size, f.rate, f.quality, f.busy, f.said, f.asking] : [],
          () => (picked ? [side(picked)] : []));
      },
    };
    return card;
  };
})(window.__se);
