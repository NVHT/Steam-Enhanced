/*
 * Part of the overlay's cards (overlay-cards.js): the Notes card, the theme's own from end to end.
 * The game's notes are read from Steam's notes file and drawn from their BBCode in the overlay's
 * page; a press in a note (or New note) opens the theme's editor over it, a window of our own laid
 * on the card's note (overlay-window.js `overWindow`), since only a window of its own gets the keys
 * you type in a game. What's written is saved to the same file as Steam's BBCode, a moment after the
 * last change and as the note, the card or the overlay goes, and Steam is asked to send it to the
 * cloud as its own Notes does. A picture pasted or dropped in (or picked) is uploaded as Steam's
 * Notes does (GameNotes.UploadImage) and written as its cloud picture. A note Steam's own window
 * changed while it was written here is kept, and what's written here saved beside it as a copy.
 * Kept on screen, the note last shown in the card is drawn in a window of our own
 * (overlay-window.js `ownPanel`), beside the card. Styles overlay-notes.css; its BBCode drawn and
 * written back in overlay-notes-bbcode.js.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const SHEETS = /^(?:core\/|client\/overlay\/overlay-(?:cards|window|notes)\.css$)/;
  const OWN = 'SteamEnhancedNotes'; // the panel's window
  const EDITOR = 'SteamEnhancedNoteEditor';
  const KEPT_KEY = 'se-ov-notes-kept';
  const NOTE_KEY = 'se-ov-notes-shown'; // each game's note last shown in the card, drawn: what the panel shows
  const PLACE_KEY = 'se-ov-note-place'; // where you left the panel, in the screen's pixels
  const SPELL_KEY = 'se-ov-notes-spell';
  const PANEL = { width: 320, height: 240, edge: 24 };
  const SAVE_MS = 1000; // saved this long after the last change
  const OK = 1; // Steam's EResult
  const NO_FILE = 9; // EResult FileNotFound: no notes yet
  const TOOLS = [
    [{ cmd: 'undo', icon: 'undo', token: 'Undo', plain: 'Undo', keys: 'Ctrl+Z' }, { cmd: 'redo', icon: 'redo', token: 'Redo', plain: 'Redo', keys: 'Ctrl+Y' }],
    'kinds',
    [
      { cmd: 'bold', letter: 'B', token: 'Bold', plain: 'Bold', keys: 'Ctrl+B' },
      { cmd: 'italic', letter: 'I', token: 'Italic', plain: 'Italic', keys: 'Ctrl+I' },
      { cmd: 'underline', letter: 'U', token: 'Underline', plain: 'Underline', keys: 'Ctrl+U' },
      { cmd: 'strikeThrough', letter: 'S', token: 'Strike', plain: 'Strikethrough', keys: 'Ctrl+Shift+X' },
      { cmd: 'code', icon: 'code', token: 'InlineCode', plain: 'Code', keys: 'Ctrl+Shift+C' },
    ],
    [
      { cmd: 'insertUnorderedList', icon: 'list', token: 'BulletedList', plain: 'Bulleted list' },
      { cmd: 'insertOrderedList', icon: 'list-ordered', token: 'OrderedList', plain: 'Numbered list' },
      { cmd: 'outdent', icon: 'outdent', token: 'OutdentList', plain: 'Outdent', keys: 'Ctrl+[' },
      { cmd: 'indent', icon: 'indent', token: 'IndentList', plain: 'Indent', keys: 'Ctrl+]' },
    ],
    [
      { cmd: 'align', value: 'left', icon: 'align-left', token: 'AlignLeft', plain: 'Align left' },
      { cmd: 'align', value: 'center', icon: 'align-center', token: 'AlignCenter', plain: 'Align center' },
      { cmd: 'align', value: 'right', icon: 'align-right', token: 'AlignRight', plain: 'Align right' },
    ],
    [
      { cmd: 'link', icon: 'link', token: 'InsertLink', plain: 'Insert link', keys: 'Ctrl+K' },
      { cmd: 'color', icon: 'palette', token: 'Color', plain: 'Text colour' },
      { cmd: 'picture', icon: 'photo', label: () => t('Add a picture') },
    ],
    [{ cmd: 'spellcheck', icon: 'spelling', token: 'EnableSpellcheck', plain: 'Spellcheck', last: true }],
  ];
  const KINDS = [
    { block: 'p', kind: 'text' },
    ...[1, 2, 3, 4, 5].map((n) => ({ block: `h${n}`, token: `HeadingLevel${n}`, plain: `Heading ${n}`, kind: `h${n}`, keys: `Ctrl+Shift+${n}` })),
    { block: 'pre', token: 'CodeBlock', plain: 'Code block', kind: 'code' },
  ];
  // A line's colours on offer: the note's own content, written into its BBCode as Steam's picker would
  const COLOURS = ['#e5484d', '#f76b15', '#ffc53d', '#46a758', '#0090ff', '#8e4ec6', '#d6409f', '#8b8d98'];
  const PICTURE_MAX = 10 * 1024 * 1024; // bytes: a bigger picture isn't sent
  const LISTED = new Set(['outdent', 'indent']); // only inside a list: elsewhere Chromium quotes the line
  const STATED = new Set(['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList']); // lit by Chromium's state

  parts.notes = (ns) => {
    const { button, icon, draw } = ns;
    const word = ({ token, plain, label }) => (token ? ns.word(`#FormattingToolbar_${token}`, plain) : label ? label() : t('Text'));
    // An empty note's words: CSS custom properties, on the card and in the windows of our own
    const writeWords = () => [['--se-ov-write', t('Start writing')], ['--se-ov-write-hint', t('The first line is the note’s name.')]];
    const words = () => `:root{${writeWords().map(([name, value]) => `${name}:${JSON.stringify(value)}`).join(';')}}`;
    const appid = () => Number(run(() => ns.overlay().appid)) || 0;

    /* ---------- Kept on screen: the note, in a window of our own ---------- */

    let kept = run(() => localStorage.getItem(KEPT_KEY)) === '1';
    let shownNotes = null; // NOTE_KEY's, read once
    const shownNote = () => (shownNotes ??= run(() => JSON.parse(localStorage.getItem(NOTE_KEY))) || {})[appid()];
    const panel = parts.ownPanel(ns, {
      name: OWN,
      window: 'Notes',
      own: 'se-ov-notes-own',
      box: 'se-ov-notes-panel',
      sheets: SHEETS,
      words,
      placeKey: PLACE_KEY,
      width: PANEL.width,
      height: PANEL.height,
      start: (scale) => [(screenX + innerWidth - PANEL.width - PANEL.edge) * scale, (screenY + PANEL.edge) * scale],
    });
    let showing = false;
    let drawn = { box: null, html: null };
    const drawPanel = () => {
      const box = panel.follow(showing && kept);
      const html = box && (shownNote() ?? '');
      if (!box || (drawn.box === box && drawn.html === html)) return;
      drawn = { box, html };
      box.classList.toggle('ProseMirror', !!html); // the card's look for a note
      // The note as render() draws it from its BBCode: no scripts or handlers
      if (html) box.innerHTML = html;
      else box.replaceChildren(el('p', 'se-ov-notes-none', t('Nothing here yet')));
    };
    // The note the card shows, for the panel
    const keepNote = (html) => {
      const id = appid();
      if (!kept || !id || html == null || shownNote() === html) return;
      shownNotes[id] = html;
      run(() => localStorage.setItem(NOTE_KEY, JSON.stringify(shownNotes)));
      drawPanel();
    };

    /* ---------- Steam's notes file ---------- */

    const appOf = (id) => run(() => SE.appStore().GetAppOverviewByAppID(id));
    // As Steam names a game's notes file (sp.js, GameNotesCloudStore)
    const fileOf = (id) => {
      const app = appOf(id);
      if (!SE.isShortcut(app)) return `notes_${id}`;
      return `notes_shortcut_${String(app.display_name || '').replace(/[!-/:-@ [\\\]^\x60]/g, '_')}`;
    };
    // Read alone: Steam's own loader deletes every picture no saved note has (STEAM-NOTES.md)
    const readNotes = async (id) => {
      const file = fileOf(id);
      const read = await ns.client().GameNotes.GetNotes(file, `${file}_images/`);
      if (read?.result === NO_FILE) return [];
      if (read?.result !== OK) throw new Error(`notes not read: ${read?.result}`); // never taken for none: a save would write over them
      return JSON.parse(read.notes).notes || [];
    };

    const { render, written, nodeOf } = parts.notesBB; // overlay-notes-bbcode.js

    /* ---------- Saving ---------- */

    let card = null; // the open card's record: { node, data (the notes, as read), ... }
    let fresh = null; // a new note not saved yet: Steam's shape, its `not_persisted` kept off
    // note id → { game, id, note, failed }: what's written here until its save lands (or fails: tried again at the next flush)
    const pending = new Map();
    // The notes as read, what's written here over them
    const listNow = () => {
      const game = appid();
      const mine = [...pending.values()].filter((entry) => entry.game === game).map((entry) => entry.note);
      const list = (card?.data || []).map((note) => mine.find((one) => one.id === note.id) || note);
      return [...list, ...[...mine, fresh].filter((note) => note && !list.some((one) => one.id === note.id))];
    };
    let queue = Promise.resolve();
    let saving = 0; // saves under way
    let failed = false;
    const bases = new Map(); // note id → its time_modified as last read or saved here: newer in the file, Steam's window wrote it
    // change(notes) → the notes to write: queued, each on the file as it is now (Steam's window or the cloud may have changed it); → whether it landed
    const save = (id, change) => {
      saving++;
      queue = queue.then(async () => {
        const notes = change(await readNotes(id));
        const body = { notes };
        const app = appOf(id);
        if (SE.isShortcut(app)) body.shortcut_name = app.display_name;
        const result = await ns.client().GameNotes.SaveNotes(fileOf(id), JSON.stringify(body));
        if (result !== OK) throw new Error(`notes not saved: ${result}`);
        run(() => ns.client().GameNotes.SyncToServer()); // its cloud copy, as Steam's own save asks for
        if (card && id === appid()) card.data = notes;
        failed = false;
        return true;
      }).catch((err) => {
        SE.debug.note(err, 'Notes');
        failed = true;
        return false;
      }).finally(() => {
        saving--;
        ns.sync();
      });
      return queue;
    };
    // The card's read, queued after the saves: never one from before a save, drawn after it landed
    const readQueued = (id) => {
      const read = queue.then(() => readNotes(id));
      queue = read.catch(() => { /* the card's load tells it; the saves after go on */ });
      return read;
    };
    // A note as written here, saved
    const put = (entry) => {
      const { game, id, note } = entry;
      entry.failed = false;
      save(game, (notes) => {
        const at = notes.findIndex((one) => one.id === id);
        if (at >= 0 && notes[at].time_modified > (bases.get(id) ?? Infinity)) {
          // Changed in Steam's own Notes meanwhile: theirs stays, what's written here goes beside it
          entry.copy ??= `${Date.now().toString(36)}c`; // one copy, however often it's tried
          const copy = { ...notes[at], id: entry.copy, title: note.title, content: note.content, time_created: note.time_modified, time_modified: note.time_modified };
          notes.push(copy);
          bases.set(copy.id, note.time_modified);
          if (writing?.id === id) writing.id = copy.id;
          if (picked.get(game) === id) picked.set(game, copy.id);
          editor?.tell(t('Steam’s Notes changed this note meanwhile: yours is saved as a new note'));
          return notes;
        }
        if (at >= 0) notes[at] = { ...notes[at], title: note.title, content: note.content, time_modified: note.time_modified };
        else notes.push(note);
        bases.set(id, note.time_modified);
        return notes;
      }).then((ok) => {
        if (pending.get(id) !== entry) return; // written again meanwhile: that save's
        if (ok) pending.delete(id);
        else entry.failed = true;
      });
    };

    /* ---------- The editor, a window of our own over the card's note ---------- */

    let writing = null; // { id, game (its appid, kept: the overlay's can go with the game before the last save), at: [x, y] where the note was pressed, in its own pixels, or null }
    let editor = null; // its parts, while its window is there: { doc, page, load(note), update() }
    let dirty = false;
    let saveWait = 0;
    let spell = run(() => localStorage.getItem(SPELL_KEY)) !== '0';

    // What's written, saved now (as the note, the card or the overlay goes)
    const flush = () => {
      clearTimeout(saveWait);
      for (const entry of pending.values()) if (entry.failed) put(entry); // not saved before: tried again
      if (!dirty || !editor || !writing) return;
      dirty = false;
      const { content, title } = written(editor.page);
      const { id, game } = writing;
      const made = fresh?.id === id ? fresh : null;
      if (made && !content) return; // a new note left empty isn't kept
      const time = Math.floor(Date.now() / 1000);
      const base = made || pending.get(id)?.note || card?.data?.find((note) => note.id === id) || { id, appid: game, ordinal: 0, time_created: time };
      // In listNow() until the save lands: the editor and the card show it, even after the card reads the file again
      const entry = { game, id, note: { ...base, title, content, time_modified: time } };
      pending.set(id, entry);
      put(entry);
      if (made) fresh = null; // pending, then in the file
      keepNote(render(content).innerHTML);
    };
    const changed = () => {
      dirty = true;
      clearTimeout(saveWait);
      saveWait = setTimeout(() => {
        flush();
        ns.sync();
      }, SAVE_MS);
      ns.sync();
    };

    const made = (win, box) => {
      const doc = win.document;
      run(() => doc.execCommand('defaultParagraphSeparator', false, 'p'));
      run(() => doc.execCommand('styleWithCSS', false, false));
      for (const [name, value] of writeWords()) doc.documentElement.style.setProperty(name, JSON.stringify(value));
      const scroller = el('div', 'se-ov-notes-text');
      const page = el('div', 'ProseMirror');
      page.contentEditable = 'true';
      page.spellcheck = spell;
      scroller.append(page);
      const exec = (cmd, value) => {
        run(() => doc.execCommand(cmd, false, value));
        page.focus();
        changed();
      };
      const range = () => {
        const sel = doc.getSelection();
        return sel.rangeCount && page.contains(sel.anchorNode) ? sel.getRangeAt(0) : null;
      };
      const within = (selector) => {
        const node = range()?.startContainer;
        return (node?.nodeType === 1 ? node : node?.parentElement)?.closest(selector) || null;
      };
      const inList = () => !!within('li');
      // Inline code: around what's picked, or off where the caret is
      const code = () => {
        const on = within('code');
        if (on && !on.closest('pre')) {
          on.replaceWith(...on.childNodes);
          changed();
          return;
        }
        const text = doc.getSelection().toString();
        if (text) exec('insertHTML', `<code>${SE.esc(text)}</code>`);
      };

      /* The link's address, asked in the tools' place */

      const linkRow = el('div', 'se-ov-notes-link');
      linkRow.hidden = true;
      const address = el('input');
      address.type = 'url';
      address.spellcheck = false;
      address.placeholder = 'https://';
      address.setAttribute('aria-label', word(TOOLS.flat().find((tool) => tool.cmd === 'link')));
      const apply = button('se-ov-pick', '', () => putLink());
      apply.textContent = t('Done');
      const cancel = button('se-ov-tool', t('Close'), () => askLink(false));
      cancel.append(icon('close-sm'));
      const field = el('label', 'se-ov-search se-ov-notes-address'); // the overlay's field look
      field.append(address);
      linkRow.append(field, apply, cancel);
      let linkPick = null; // the picked text while the address is typed
      function askLink(on) {
        kinds.show(false);
        if (on) {
          linkPick = range()?.cloneRange() || null;
          address.value = within('a')?.getAttribute('href') || '';
        }
        linkRow.hidden = !on;
        bar.hidden = on;
        if (on) address.focus();
        else page.focus();
      }
      function putLink() {
        const typed = address.value.trim();
        const href = !typed || /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
        const pick = linkPick;
        askLink(false);
        if (pick) {
          const sel = doc.getSelection();
          sel.removeAllRanges();
          sel.addRange(pick);
        }
        if (!href) exec('unlink');
        else if (pick && !pick.collapsed) exec('createLink', href);
        else exec('insertHTML', `<a href="${SE.esc(href)}">${SE.esc(href)}</a>`);
      }
      address.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Enter') putLink();
        else askLink(false);
      });

      /* A colour for what's picked, the words' or their background's: its swatches in the tools' place, or any colour */

      const colourRow = el('div', 'se-ov-notes-link se-ov-notes-colours');
      colourRow.hidden = true;
      let colourPick = null;
      function askColour(on) {
        kinds.show(false);
        if (on) colourPick = range()?.cloneRange() || null;
        colourRow.hidden = !on;
        bar.hidden = on;
        if (!on) page.focus();
      }
      const putColour = (colour) => {
        const pick = colourPick;
        askColour(false);
        if (!pick || pick.collapsed) return;
        const sel = doc.getSelection();
        sel.removeAllRanges();
        sel.addRange(pick);
        const back = colourFor.value === 'bgcolor';
        if (colour) {
          exec(back ? 'hiliteColor' : 'foreColor', colour);
          return;
        }
        // No colour: the picked words' colour marks unwrapped (Steam's and Chromium's)
        const marks = back ? 'span[style*="background"], [data-bb-tag="bgcolor"]' : 'font[color], [data-bb-tag="color"]';
        for (const node of [...page.querySelectorAll(marks)]) {
          if (pick.intersectsNode(node)) node.replaceWith(...node.childNodes);
        }
        changed();
      };
      // Text or background, for the swatches after it
      const colourFor = el('div', 'se-seg');
      colourFor.setAttribute('role', 'group');
      colourFor.value = 'color';
      for (const [value, label] of [['color', t('Text')], ['bgcolor', t('Background')]]) {
        const seg = button('', '', () => {
          colourFor.value = value;
          for (const one of colourFor.children) one.setAttribute('aria-pressed', String(one === seg));
        });
        seg.textContent = label;
        seg.setAttribute('aria-pressed', String(value === 'color'));
        colourFor.append(seg);
      }
      colourRow.append(colourFor);
      for (const colour of COLOURS) {
        const swatch = button('se-ov-tool se-ov-notes-swatch', colour, () => putColour(colour));
        swatch.style.setProperty('--se-ov-swatch', colour);
        colourRow.append(swatch);
      }
      // Any colour: Chromium's own picker
      const anyColour = el('label', 'se-ov-tool se-ov-notes-any');
      anyColour.title = t('Any colour');
      const anyInput = el('input');
      anyInput.type = 'color';
      anyInput.setAttribute('aria-label', t('Any colour'));
      anyInput.addEventListener('change', () => putColour(anyInput.value));
      anyColour.append(icon('palette'), anyInput);
      colourRow.append(anyColour);
      const plainColour = button('se-ov-pick', '', () => putColour(''));
      plainColour.textContent = t('No colour');
      const closeColour = button('se-ov-tool', t('Close'), () => askColour(false));
      closeColour.append(icon('close-sm'));
      colourRow.append(plainColour, closeColour);
      colourRow.addEventListener('mousedown', (event) => {
        if (event.target !== anyInput) event.preventDefault(); // the picked words stay picked (kept in colourPick for Any colour)
      });
      colourRow.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        askColour(false);
      });

      /* A picture, uploaded as Steam's Notes does, then laid where the caret was */

      const told = el('p', 'se-ov-notes-told');
      told.setAttribute('role', 'status');
      told.hidden = true;
      let toldWait = 0;
      const tell = (text) => {
        told.textContent = text;
        told.hidden = false;
        win.clearTimeout(toldWait);
        toldWait = win.setTimeout(() => { told.hidden = true; }, 6000);
      };
      const picker = el('input');
      picker.type = 'file';
      picker.accept = 'image/*';
      picker.hidden = true;
      const addPicture = async (file, at) => {
        if (!file || !/^image\//.test(file.type)) return;
        if (file.size > PICTURE_MAX) {
          tell(t('That picture is too big'));
          return;
        }
        const game = writing?.game ?? appid();
        let name = '';
        try {
          const data = new Uint8Array(await file.arrayBuffer());
          const answer = await SE.steamService('UploadImage', 'CGameNotes_UploadImage_Request', (ask) => {
            ask.set_file_prefix(`${fileOf(game)}_images/`);
            ask.set_mime_type(file.type);
            ask.set_data(data);
          }, { local: true });
          name = answer.filename || '';
        } catch (err) {
          SE.debug.note(err, 'Notes picture');
        }
        if (!name || !page.isConnected) {
          if (page.isConnected) tell(t('Steam couldn’t add the picture'));
          return;
        }
        const img = nodeOf('cloudimg', 'img', `[cloudimg src=\x22${name}\x22]`, ` src=\x22${name}\x22`);
        const where = at && page.contains(at.startContainer) ? at : null;
        if (where) {
          where.collapse(false);
          where.insertNode(img);
        } else page.append(img);
        changed();
      };
      picker.addEventListener('change', () => {
        const at = range()?.cloneRange() || null;
        addPicture(picker.files[0], at);
        picker.value = '';
      });

      // The picked lines' alignment, kept in their BBCode's arguments as Steam writes it ([p align="center"])
      const alignLines = (value) => {
        const at = range();
        if (!at) return;
        const lines = [...page.querySelectorAll('p, h1, h2, h3, h4, h5')].filter((line) => at.intersectsNode(line));
        for (const line of lines) {
          const args = (line.dataset.bbArgs || '').replace(/\s*align=\x22[^\x22]*\x22/i, '');
          const next = value === 'left' ? args : `${args} align=\x22${value}\x22`;
          if (next) line.dataset.bbArgs = next;
          else delete line.dataset.bbArgs;
          line.style.textAlign = value === 'left' ? '' : value;
        }
        page.focus();
        if (lines.length) changed();
      };

      /* The tools */

      const press = (tool) => {
        if (tool.cmd === 'code') code();
        else if (tool.cmd === 'link') askLink(true);
        else if (tool.cmd === 'align') alignLines(tool.value);
        else if (tool.cmd === 'color') askColour(true);
        else if (tool.cmd === 'picture') picker.click();
        else if (tool.cmd === 'spellcheck') {
          spell = !spell;
          page.spellcheck = spell;
          run(() => localStorage.setItem(SPELL_KEY, spell ? '1' : '0'));
          page.focus();
        } else if (!LISTED.has(tool.cmd) || inList()) exec(tool.cmd);
        update();
      };
      const foot = el('footer', 'se-ov-notes-foot');
      const bar = el('div', 'se-ov-notes-tools');
      bar.setAttribute('role', 'toolbar');
      const buttons = []; // [our button, its tool]
      const toolButton = (tool) => {
        const label = word(tool);
        const node = button('se-ov-tool', tool.keys ? `${label} (${tool.keys})` : label, () => press(tool));
        if (tool.letter) {
          node.append(el('span', 'se-ov-letter', tool.letter));
          node.dataset.letter = tool.letter;
        } else node.append(icon(tool.icon));
        if (tool.last) node.dataset.last = '';
        buttons.push([node, tool]);
        return node;
      };
      const menu = el('div', 'se-ov-menu se-ov-notes-kinds');
      const kindName = el('span');
      const kindButton = button('se-ov-pick se-ov-notes-kind', '', () => kinds.show(menu.hidden));
      kindButton.append(kindName, icon('chevron'));
      const setKind = (one) => exec('formatBlock', one.block);
      const items = KINDS.map((one) => {
        const item = button('se-ov-menu-item', '', () => {
          kinds.show(false);
          setKind(one);
        });
        item.setAttribute('role', 'menuitemradio');
        item.dataset.kind = one.kind;
        item.append(el('span', null, word(one)), ...(one.keys ? [el('kbd', null, one.keys)] : []));
        menu.append(item);
        return item;
      });
      const kinds = parts.menu(doc, kindButton, menu, () => page.focus());
      for (const group of TOOLS) {
        const box = el('div', 'se-ov-notes-group');
        if (group === 'kinds') box.append(kindButton, menu);
        else box.append(...group.map(toolButton));
        bar.append(box);
      }
      // A press on the tools leaves the caret where it is
      bar.addEventListener('mousedown', (event) => event.preventDefault());
      foot.append(told, bar, linkRow, colourRow, picker);

      // Keeping them true: what the caret is in
      function update() {
        const state = (cmd) => !!run(() => doc.queryCommandState(cmd));
        for (const [node, tool] of buttons) {
          const on = tool.cmd === 'code' ? !!within('code') && !within('pre')
            : tool.cmd === 'link' ? !!within('a')
              : tool.cmd === 'spellcheck' ? spell
                : tool.cmd === 'align' ? (within('p, h1, h2, h3, h4, h5')?.style.textAlign || 'left') === tool.value
                  : STATED.has(tool.cmd) && state(tool.cmd);
          SE.attr(node, 'aria-pressed', on ? 'true' : null);
          node.disabled = (tool.cmd === 'undo' || tool.cmd === 'redo') ? !run(() => doc.queryCommandEnabled(tool.cmd)) : LISTED.has(tool.cmd) && !inList();
        }
        const block = within('h1, h2, h3, h4, h5, pre')?.tagName.toLowerCase() || 'p';
        const at = Math.max(0, KINDS.findIndex((one) => one.block === block));
        SE.setText(kindName, word(KINDS[at]));
        items.forEach((item, i) => item.setAttribute('aria-checked', String(i === at)));
      }
      let frame = 0;
      const soon = () => {
        if (!frame) frame = win.requestAnimationFrame(() => {
          frame = 0;
          run(update);
        });
      };

      /* Keys, pasting */

      const KEYS = new Map();
      for (const tool of TOOLS.flat()) if (tool.keys) KEYS.set(tool.keys, () => press(tool));
      for (const one of KINDS) if (one.keys) KEYS.set(one.keys, () => setKind(one));
      const KEY_OF = { BracketLeft: '[', BracketRight: ']' };
      page.addEventListener('keydown', (event) => {
        const key = KEY_OF[event.code] || event.code.replace(/^(?:Key|Digit)/, '');
        const act = (event.ctrlKey || event.metaKey) && KEYS.get(`Ctrl+${event.shiftKey ? 'Shift+' : ''}${key}`);
        if (act) {
          event.preventDefault();
          act();
        } else if (event.key === 'Tab' && inList()) {
          event.preventDefault();
          exec(event.shiftKey ? 'outdent' : 'indent');
        } else if (event.key === 'Enter' && !event.shiftKey && within('pre')) {
          event.preventDefault(); // a new line in the code block, as Steam's
          exec('insertText', '\n');
        }
      });
      // Words alone, never another page's markup
      page.addEventListener('paste', (event) => {
        event.preventDefault();
        const file = [...event.clipboardData.files].find((one) => one.type.startsWith('image/'));
        if (file) addPicture(file, range()?.cloneRange() || null);
        else exec('insertText', event.clipboardData.getData('text/plain'));
      });
      page.addEventListener('drop', (event) => {
        event.preventDefault();
        const text = event.dataTransfer.getData('text/plain');
        const at = doc.caretRangeFromPoint(event.clientX, event.clientY);
        const file = [...event.dataTransfer.files].find((one) => one.type.startsWith('image/'));
        if (file) {
          addPicture(file, at);
          return;
        }
        if (!text || !at) return;
        doc.getSelection().removeAllRanges();
        doc.getSelection().addRange(at);
        exec('insertText', text);
      });
      page.addEventListener('input', changed);
      doc.addEventListener('selectionchange', soon);

      box.append(scroller, foot);
      editor = {
        doc, page, scroller,
        tell,
        load(note) {
          page.innerHTML = render(note?.content || '').innerHTML; // render's own drawing: no scripts or handlers
          if (note) bases.set(note.id, note.time_modified || 0);
          askLink(false);
          askColour(false);
          dirty = false;
          soon();
        },
        update,
      };
      editor.load(listNow().find((note) => note.id === writing?.id));
      return () => {
        flush(); // what's written, before the window goes
        run(() => win.cancelAnimationFrame(frame));
        win.clearTimeout(toldWait);
        run(() => doc.removeEventListener('selectionchange', soon));
        kinds.drop();
        editor = null;
      };
    };
    // Once it has the keys: the caret where the note was pressed, else at its end
    const up = (win) => {
      const { doc, page, scroller } = editor || {};
      if (!page) return;
      scroller.scrollTop = writing?.top || 0; // as the card's note was scrolled
      page.focus();
      const at = writing?.at && doc.caretRangeFromPoint(writing.at[0], writing.at[1]);
      const sel = doc.getSelection();
      if (at && page.contains(at.startContainer)) {
        sel.removeAllRanges();
        sel.addRange(at);
      } else {
        sel.selectAllChildren(page);
        sel.collapseToEnd();
      }
      win.requestAnimationFrame(() => run(editor?.update));
    };
    const over = parts.overWindow(ns, { name: EDITOR, own: 'se-ov-notes-editor', sheets: SHEETS, words, made, up });

    /* ---------- The card, in the overlay's page ---------- */

    const picked = new Map(); // a game's note shown in the card
    let view = null; // the card's parts: { area, update() }
    const shownOf = (list) => list.find((note) => note.id === (writing?.id ?? picked.get(appid()))) || list[0] || null;
    // The editor on `id`, what's written in the one before saved first; `at` and `top`: where the card's note was pressed, and its scroll
    const write = (id, at = null, top = 0) => {
      flush();
      picked.set(appid(), id);
      const switching = writing && writing.id !== id;
      writing = { id, game: appid(), at, top };
      if (switching && editor) editor.load(listNow().find((note) => note.id === id));
      ns.sync();
    };
    const newNote = () => {
      // One empty note at a time
      const empty = listNow().find((note) => !note.content);
      if (empty) return write(empty.id);
      const time = Math.floor(Date.now() / 1000);
      const app = appOf(appid());
      fresh = {
        id: Date.now().toString(36), // as Steam makes one
        ...(SE.isShortcut(app) ? { shortcut_name: app.display_name } : { appid: appid() }),
        ordinal: 0, time_created: time, time_modified: time, title: '', content: '',
      };
      write(fresh.id);
    };
    const remove = (note) => {
      if (writing?.id === note.id) {
        dirty = false;
        clearTimeout(saveWait);
      }
      pending.delete(note.id);
      if (fresh?.id === note.id) fresh = null;
      else save(appid(), (notes) => notes.filter((one) => one.id !== note.id));
      if (card) card.data = (card.data || []).filter((one) => one.id !== note.id);
      const next = listNow()[0];
      if (writing) {
        if (next) write(next.id);
        else writing = null;
      }
      ns.sync();
    };

    // Built into the card's box the first time it's drawn
    const reader = (box) => {
      const root = el('div', 'se-ov-notes');
      for (const [name, value] of writeWords()) root.style.setProperty(name, JSON.stringify(value));
      const head = el('header', 'se-ov-window-head');
      const saved = el('span', 'se-ov-notes-saved');
      saved.setAttribute('role', 'status');
      const savedText = el('span');
      saved.append(icon('check'), savedText);
      const bin = button('se-ov-tool', ns.word('#UserGameNotes_DeleteNote', 'Delete note'), () => ask(true));
      bin.append(icon('trash'));
      const add = button('se-ov-pick se-ov-notes-new', '', newNote);
      add.append(icon('plus'), el('span', null, ns.word('#UserGameNotes_NewNote', 'New note')));
      const tools = el('div', 'se-ov-notes-head-tools');
      tools.append(saved, bin, add, ...readKeep.nodes); // Keep on screen last, as in the other cards' heads

      // Deleting, asked in the head's tools' place
      const asking = el('div', 'se-ov-notes-ask');
      asking.setAttribute('role', 'alertdialog');
      asking.hidden = true;
      const question = el('b');
      const keep = button('se-ov-pick', '', () => ask(false));
      keep.textContent = t('Keep');
      const gone = button('se-ov-pick se-ov-notes-delete', '', () => {
        const note = shownOf(listNow());
        ask(false);
        if (note) remove(note);
      });
      gone.textContent = t('Delete');
      asking.append(question, keep, gone);
      function ask(on) {
        if (on) {
          const text = t('Delete “{name}”?', { name: shownOf(listNow())?.title || ns.word('#UserGameNotes_Untitled', 'Untitled') });
          question.textContent = text;
          asking.setAttribute('aria-label', text);
        }
        asking.hidden = !on;
        tools.hidden = on;
        if (on) keep.focus();
      }
      asking.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        ask(false);
      });
      head.append(ns.headingOf(def), tools, asking);

      const names = el('div', 'se-ov-notes-names');
      const area = el('div', 'se-ov-notes-area');
      const page = el('div', 'se-ov-notes-read');
      page.tabIndex = 0;
      let shown = null;
      page.addEventListener('click', (event) => {
        const link = event.target.closest('a[href]');
        if (link) {
          event.preventDefault();
          run(() => ns.overlay().AddWebPageRequest(link.href)); // the overlay's Browser: this page would leave
          return;
        }
        const rect = area.getBoundingClientRect();
        if (shown) write(shown.id, [event.clientX - rect.left, event.clientY - rect.top], page.scrollTop);
        else newNote();
      });
      page.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || event.target !== page) return;
        event.preventDefault();
        if (shown) write(shown.id, null, page.scrollTop);
        else newNote();
      });
      area.append(page);
      // No notes yet: the one thing to do, in the middle
      const none = el('div', 'se-ov-notes-none-yet');
      const start = button('se-ov-pick se-ov-notes-new', '', newNote);
      start.append(icon('plus'), el('span', null, ns.word('#UserGameNotes_NewNote', 'New note')));
      const art = el('span', 'se-ov-notes-none-art');
      art.append(icon('edit'));
      none.append(art, el('b'), start); // <b>: its words from CSS, the game page's
      root.append(head, names, area, none);
      box.replaceChildren(root);

      const update = () => {
        readKeep.update();
        const id = appid();
        const list = listNow();
        shown = shownOf(list);
        SE.attr(root, 'data-empty', list.length ? null : '');
        const busy = dirty || saving > 0;
        SE.attr(saved, 'data-state', failed ? 'failed' : busy ? 'busy' : null);
        saved.hidden = !writing && !failed;
        SE.setText(savedText, failed ? t('Not saved') : busy ? t('Saving…') : t('Saved'));
        bin.disabled = !shown;
        draw(names, [id, shown?.id, list.map((note) => [note.id, note.title, note.time_modified])], () =>
          list.map((note) => {
            const row = button('se-ov-notes-name', '', () => {
              if (writing) write(note.id);
              else {
                picked.set(id, note.id);
                ns.sync();
              }
            });
            if (note === shown) row.setAttribute('aria-current', 'true');
            row.append(el('span', null, note.title || ns.word('#UserGameNotes_Untitled', 'Untitled')),
              el('span', null, note === fresh ? t('Now') : SE.day(note.time_modified)));
            return row;
          }));
        if (editor && writing) return; // the editor has the note
        draw(page, [id, shown?.id, shown?.content], () => {
          const text = render(shown?.content || '');
          text.className = 'ProseMirror';
          return [text];
        });
        keepNote(page.firstChild?.innerHTML);
      };
      view = { area, update };
      return update;
    };

    const readKeep = parts.keepControls(ns, 'Notes', (on) => {
      kept = on;
      run(() => (on ? localStorage.setItem(KEPT_KEY, '1') : localStorage.removeItem(KEPT_KEY)));
      ns.sync(); // the panel opens beside the card, which stays open
    }, () => kept);

    const stop = () => {
      flush();
      writing = null;
      over.close();
    };
    const def = {
      window: 'Notes',
      title: t('Notes'),
      whole: true, // nothing of Steam's window is left to open but itself, beside the heading
      tools: () => [],
      load: readQueued,
      draw(c) {
        card = c;
        c.update ??= reader(c.node);
        run(c.update);
      },
      closed() {
        stop();
        card = null;
        view = null;
        fresh = null;
      },
      keep(on) {
        showing = on;
        drawPanel();
        // The editor while you write, in the card's place: gone with the card, the overlay or the room for it
        const there = on && writing && view?.area.isConnected && document.visibilityState === 'visible'
          && run(() => ns.overlay().overlay_active) !== false;
        const box = over.follow(there ? view.area : null);
        if (view) SE.attr(view.area, 'data-writing', box ? '' : null);
        if (box) run(editor?.update);
      },
      destroy() {
        stop();
        panel.close();
      },
    };
    return def;
  };
})(window.__se);
