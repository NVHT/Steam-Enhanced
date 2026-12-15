/*
 * Continues overlay-media.js: the Media card's grid (styles overlay-media.css).
 *
 * What it lists: a game's screenshots, clips and the play sessions Steam recorded in the background,
 * searched, on the tab and in order, drawn day by day a page at a time behind Show more; a session's
 * picture as Steam's scrubber asks one. The tiles' screenshot items and pictures are Game Overview's
 * too (overlay-media.js `shotItem`, `shotButton`).
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const PAGE = 120; // tiles drawn at a time, the rest behind Show more
  const LIVE_POSTER_MS = 20000;
  const ORDER = { new: (a, b) => b.at - a.at, old: (a, b) => a.at - b.at };

  // `shots`: the screenshots Steam's Media page reads, every game's; `view` and `search` the card's own
  parts.mediaGrid = ({ ns, view, search, shots, grs, lengthOf, timeOf }) => {
    const { button, icon, draw } = ns;

    /* ---------- What it lists ---------- */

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

    /*
     * The grid's items, searched, on the tab and in order. The card is drawn each second: the screenshots
     * and clips are made again only when Steam's lists, the search, tab or order change; the few
     * recordings are merged in each time, a live one's length still growing
     */
    const matches = (item) => !search.shown || item.text.toLocaleLowerCase().includes(search.shown);
    const onTab = (item) => view.tab === 'all' || item.type === view.tab;
    let listed = { key: null };
    const listOf = (gameid) => {
      const clips = (run(() => grs().GetClipSummariesForGame(view.game)) || []).filter((clip) => !clip.temporary);
      // Steam answers a new copy of its clip list each time: its clips stay the same objects until one changes
      const key = [shots(), view.game, search.shown, view.tab, view.sort, ...clips];
      if (key.length !== listed.key?.length || key.some((one, i) => one !== listed.key[i])) {
        const found = [
          ...shots().filter((shot) => String(shot.strGameID) === view.game).map(shotItem),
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

    /* ---------- Tiles ---------- */

    function picture(url) {
      const img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => img.remove(); // deleted from the disk: the ground shows
      img.src = url;
      return img;
    }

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

    /* ---------- The grid ---------- */

    // Draws `c.grid` for the game being played; → the picked item (null: none listed) and each tab's count
    const drawGrid = (c, gameid) => {
      const { list, counts, recording } = listOf(gameid);
      // A session being recorded grows with no event of Steam's: drawn again while one is listed
      if (recording && !growing) growing = SE.poll(() => ns.sync(), LIVE_POSTER_MS);
      else if (!recording && growing) {
        growing.disconnect();
        growing = null;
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
      return { picked, counts };
    };

    // The card closed: its tiles, list, pictures and poll let go
    const letGo = () => {
      tiles = new Map();
      listed = { key: null };
      for (const url of posters.values()) if (url) URL.revokeObjectURL(url);
      posters.clear();
      posterAsked.clear();
      growing?.disconnect();
      growing = null;
    };

    return { shotItem, picture, thumb, draw: drawGrid, letGo };
  };
})(window.__se);
