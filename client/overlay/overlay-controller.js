/*
 * Part of the overlay's cards (overlay-cards.js): the Controller card, in place of Steam's Controller
 * window (styles overlay-controller.css).
 *
 * Beside the buttons, as Achievements' lead: the layout in use, drawn as a pad (what's set lit, what
 * isn't dimmed), Steam Input's setting for the game, Edit (Steam's own window) and Browse layouts:
 * Recommended, Community and yours. The buttons in four groups, each with what it does in the layout:
 * the game's own name for its action where Steam has one, else what it sends (a key, a click, a pad
 * button), one action set at a time; those with nothing set can be hidden. A row and its part of the
 * pad light together under the pointer. Everything comes from Steam's
 * controller stores (window.ControllerStore, window.controllerConfiguratorStore): the layout is
 * the one Steam's window edits, loaded as that window loads it.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el, run, t } = SE;

  const NAME = 'Controller'; // Steam's window
  // EControllerBindingType
  const KEY = 1;
  const MOUSE = 2;
  const PAD = 3;
  const WHEEL = 4;
  const SHIFT = 5;
  const ACTION = 6;
  const STEAM = 7;
  // Steam's words for what a binding sends, by number (sp.js's binding pickers; the tail of each token)
  const KEYS = {
    40: 'Return', 41: 'Escape', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: 'Dash', 46: 'Equals', 47: 'Left_Bracket', 48: 'Right_Bracket',
    49: 'Backslash', 51: 'Semicolon', 52: 'Single_Quote', 53: 'Back_Tick', 54: 'Comma', 55: 'Period', 56: 'Forward_Slash', 57: 'CapsLock',
    70: 'Print_Screen', 71: 'Scroll_Lock', 72: 'Break', 73: 'Insert', 74: 'Home', 75: 'Page_Up', 76: 'Delete', 77: 'End', 78: 'Page_Down',
    79: 'Right_Arrow', 80: 'Left_Arrow', 81: 'Down_Arrow', 82: 'Up_Arrow', 83: 'KeyboardKey_Num_Lock', 84: 'Keypad_Forward_Slash',
    85: 'Keypad_Asterisk', 86: 'Keypad_Dash', 87: 'Keypad_Plus', 88: 'Keypad_Enter', 99: 'Keypad_Period', 100: 'LAlt', 101: 'LShift',
    102: 'LWin', 103: 'LControl', 104: 'RAlt', 105: 'RShift', 106: 'RWin', 107: 'RControl', 108: 'VolUp', 109: 'VolDown', 110: 'Mute',
    111: 'Play', 112: 'Stop', 113: 'Next', 114: 'Prev',
  };
  // The rest of EHIDKeyboardKey: letters from 4, digits 1 to 0 from 30, F1 from 58, the keypad's 1 to 0 from 89
  const keyName = (n) => KEYS[n]
    ?? (n >= 4 && n <= 29 ? String.fromCharCode(61 + n)
      : n >= 30 && n <= 39 ? String((n - 29) % 10)
        : n >= 58 && n <= 69 ? `F${n - 57}`
          : n >= 89 && n <= 98 ? `Keypad_${(n - 88) % 10}` : '');
  const MOUSE_KEYS = { 0: 'Button_Left', 1: 'Button_Right', 2: 'Button_Middle', 3: 'Button_Back', 4: 'Button_Forward', 5: 'Scroll_Up', 6: 'Scroll_Down' };
  const PAD_KEYS = {
    1: 'LeftTrigger', 2: 'RightTrigger', 3: 'A', 4: 'B', 5: 'Y', 6: 'X', 7: 'LeftBumper', 8: 'RightBumper', 9: 'LeftStick_Click',
    10: 'RightStick_Click', 11: 'Start', 12: 'Select', 14: 'DPad_Up', 15: 'DPad_Down', 16: 'DPad_Left', 17: 'DPad_Right',
    18: 'LeftStick_Up', 19: 'LeftStick_Down', 20: 'LeftStick_Left', 21: 'LeftStick_Right', 22: 'RightStick_Up', 23: 'RightStick_Down',
    24: 'RightStick_Left', 25: 'RightStick_Right',
  };
  // EControllerSourceMode: what a stick or trigger does when no game action names it
  const MODES = {
    1: 'Dpad', 2: 'Buttons', 3: 'FourButtons', 4: 'AbsoluteMouse', 5: 'RelativeMouse', 6: 'JoystickMove', 7: 'JoystickMouse',
    8: 'JoystickCamera', 9: 'ScrollWheel', 10: 'Trigger', 11: 'TouchMenu', 12: 'MouseJoystick', 13: 'MouseRegion', 14: 'RadialMenu',
    15: 'SingleButton', 16: 'Switches', 17: 'FlickStick', 18: '2DScrollwheel', 19: 'Hotbar', 20: 'Disabled', 26: 'JoystickToCameraAngles',
    27: 'FlickStickToCameraAngles',
  };
  // EControllerAction: Steam's own actions a button can run
  const STEAM_ACTIONS = {
    0: 'Change_Preset', 1: 'Show_Keyboard', 2: 'Screenshot', 3: 'Mouse_Position', 4: 'Toggle_Magnifier', 15: 'Controller_PowerOff',
    16: 'BigPicture_Minimize', 17: 'BigPicture_Open', 18: 'BigPicture_Quit', 23: 'Set_LED', 25: 'Add_ActionSet_Layer',
    26: 'Remove_ActionSet_Layer', 27: 'Hold_ActionSet_Layer', 28: 'Toggle_Lizard_Mode', 30: 'Quit_Application', 45: 'GR_Toggle',
    46: 'GR_Marker', 47: 'GR_Clip',
  };
  /*
   * A gamepad's buttons in four groups: [EControllerSource, EControllerModeInput, its name, its part
   * of the pad] (sp.js's glyph table; input 0 is a stick's own output, 13 a click or a trigger's full
   * pull). A name is a token of Steam's, or the pad's own short name where that's clearer.
   */
  const GROUPS = [
    [() => t('Triggers and bumpers'), [[6, 13, 'LT', 'LT'], [7, 13, 'RT', 'RT'], [5, 53, 'LB', 'LB'], [5, 54, 'RB', 'RB']]],
    [() => t('Face buttons'), [[4, 12, 'A', 'A'], [4, 10, 'B', 'B'], [4, 11, 'X', 'X'], [4, 9, 'Y', 'Y']]],
    [() => t('Sticks'), [[3, 0, () => t('Left stick'), 'L'], [3, 13, '#GamepadKey_LeftStick_Click', 'L3'],
      [12, 0, () => t('Right stick'), 'R'], [12, 13, '#GamepadKey_RightStick_Click', 'R3']]],
    [() => t('D-pad and menu'), [[13, 1, '#GamepadKey_DPad_Up', 'Up'], [13, 5, '#GamepadKey_DPad_Down', 'Down'],
      [13, 7, '#GamepadKey_DPad_Left', 'Left'], [13, 3, '#GamepadKey_DPad_Right', 'Right'],
      [5, 51, '#GamepadKey_Select', 'View'], [5, 52, '#GamepadKey_Start', 'Menu']]],
  ];
  /*
   * A gamepad, drawn (a generic one, as every controller Steam maps to a gamepad's buttons): each part
   * names the buttons of GROUPS it stands for in `data-part`. Fixed markup of the theme's, never Steam's.
   */
  const PAD_ART = `<svg class="se-ov-pad-art" viewBox="0 0 260 172" aria-hidden="true">
    <rect data-part="LT" class="se-ov-pad-part" x="52" y="3" width="34" height="14" rx="6"/>
    <rect data-part="RT" class="se-ov-pad-part" x="174" y="3" width="34" height="14" rx="6"/>
    <rect data-part="LB" class="se-ov-pad-part" x="38" y="19" width="60" height="10" rx="5"/>
    <rect data-part="RB" class="se-ov-pad-part" x="162" y="19" width="60" height="10" rx="5"/>
    <path class="se-ov-pad-body" d="M72 32H188C220 32 238 52 246 86L257 132C261 152 249 168 231 168C217 168 209 160 201 148L188 128H72L59 148C51 160 43 168 29 168C11 168-1 152 3 132L14 86C22 52 40 32 72 32Z"/>
    <g data-part="L L3" class="se-ov-pad-part"><circle class="se-ov-pad-well" cx="72" cy="74" r="20"/><circle cx="72" cy="74" r="13"/></g>
    <g data-part="R R3" class="se-ov-pad-part"><circle class="se-ov-pad-well" cx="160" cy="114" r="20"/><circle cx="160" cy="114" r="13"/></g>
    <rect data-part="Up" class="se-ov-pad-part" x="94" y="92" width="12" height="14" rx="2"/>
    <rect data-part="Down" class="se-ov-pad-part" x="94" y="122" width="12" height="14" rx="2"/>
    <rect data-part="Left" class="se-ov-pad-part" x="78" y="108" width="14" height="12" rx="2"/>
    <rect data-part="Right" class="se-ov-pad-part" x="108" y="108" width="14" height="12" rx="2"/>
    <rect data-part="View" class="se-ov-pad-part" x="108" y="66" width="14" height="9" rx="4.5"/>
    <rect data-part="Menu" class="se-ov-pad-part" x="138" y="66" width="14" height="9" rx="4.5"/>
    <g data-part="Y" class="se-ov-pad-part"><circle cx="190" cy="56" r="9"/><text x="190" y="60">Y</text></g>
    <g data-part="B" class="se-ov-pad-part"><circle cx="207" cy="73" r="9"/><text x="207" y="77">B</text></g>
    <g data-part="A" class="se-ov-pad-part"><circle cx="190" cy="90" r="9"/><text x="190" y="94">A</text></g>
    <g data-part="X" class="se-ov-pad-part"><circle cx="173" cy="73" r="9"/><text x="173" y="77">X</text></g>
  </svg>`;
  // Lights every row and part of the pad that stand for `from`'s buttons, or none
  const light = (map, from) => {
    for (const node of map.querySelectorAll('[data-lit]')) node.removeAttribute('data-lit');
    if (!from) return;
    const selector = from.dataset.part.split(' ').map((part) => `[data-part~=\x22${part}\x22]`).join(', ');
    for (const node of map.querySelectorAll(selector)) node.setAttribute('data-lit', '');
  };

  // EThirdPartyControllerConfiguration, as the game's Properties › Controller lists it
  const INPUT_CHOICES = [[0, '#AppProperties_SteamInputOff'], [1, '#AppProperties_SteamInputDefaultSettings'], [2, '#AppProperties_SteamInputOn']];
  const KINDS = ['recommended', 'community', 'yours'];

  const TYPED_MS = 250; // the layout search waits as the other cards' fields do

  parts.controller = (ns) => {
    const { button, icon, draw, client, textOf } = ns;
    // Steam's own word for a token, else the token's tail made readable
    const steamWord = (token, fallback) => ns.word(token, fallback ?? token.replace(/^#.*?_/, '').replace(/_/g, ' '));
    const nameOf = (name, short) => (typeof name === 'function' ? name() : name.startsWith('#') ? steamWord(name, short) : name);
    const configs = () => SE.global('controllerConfiguratorStore');
    const pads = () => run(() => SE.global('ControllerStore').m_controllerList) || run(() => configs().m_controllerList) || [];
    const details = (appid) => run(() => SE.global('appDetailsStore').GetAppDetails(appid));

    const view = { browse: false, kind: 'recommended', query: '', set: 0, appid: 0, unset: true };
    const asked = new Set(); // `appid:controller` whose layouts were asked for

    /* ---------- What a button does ---------- */

    // The game's name for its action: the set's binding types list every action with its name
    const actionName = (config, ref) => {
      const set = config.sets?.find((one) => one.key === ref?.action_set_key) || config.sets?.[view.set];
      for (const type of set?.action_binding_types || []) {
        const action = type.actions?.find((one) => one.key === ref?.action_key);
        if (action?.display_name) return action.display_name;
      }
      return '';
    };
    const bindingName = (config, binding) => {
      const friendly = binding.key_binding_data?.friendly_name_utf8;
      if (friendly) return friendly;
      switch (binding.type) {
        case ACTION: return actionName(config, binding.game_action);
        case KEY: return keyName(binding.keyboard_key?.key) && steamWord(`#KeyboardKey_${keyName(binding.keyboard_key.key)}`);
        case MOUSE:
        case WHEEL: {
          const name = MOUSE_KEYS[(binding.mouse_button ?? binding.mouse_wheel)?.button];
          return name ? steamWord(`#MouseKey_${name}`) : '';
        }
        case PAD: return PAD_KEYS[binding.gamepad_button?.button] ? steamWord(`#GamepadKey_${PAD_KEYS[binding.gamepad_button.button]}`) : '';
        case SHIFT: return t('Mode shift');
        case STEAM: {
          const name = STEAM_ACTIONS[binding.controller_action?.action];
          return name ? steamWord(`#ControllerActionKey_${name}`) : '';
        }
        default: return '';
      }
    };
    // What [source, input] does in the set: its group's input's first activator, else (a stick) the group itself
    const doesOf = (config, set, source, input) => {
      const id = set.source_bindings?.find((one) => one.key === source)?.active_group;
      const group = id != null && config.modes?.find((one) => one.modeid === id);
      if (!group) return '';
      const bindings = group.inputs?.find((one) => one.key === input)?.activators?.[0]?.bindings || [];
      const names = [...new Set(bindings.map((one) => bindingName(config, one)).filter(Boolean))];
      if (names.length) return names.join(' + ');
      if (input !== 0) return '';
      return actionName(config, group.game_action) || (MODES[group.mode] ? steamWord(`#ControllerConfigurator_SourceMode_${MODES[group.mode]}`) : '');
    };

    /* ---------- Layouts ---------- */

    const layoutName = (layout) => (layout?.Title === '$$$autosave' ? steamWord('#SettingsController_AutosaveName') : layout?.Title || '');
    const authorOf = (layout) => run(() => ns.friendStore().GetFriendState(layout.accountID).display_name) || '';
    const layoutsOf = (appid, pad, kind) => run(() => {
      const store = configs();
      if (kind === 'recommended') return store.GetOfficialConfigsForApp(appid, pad.eControllerType);
      if (kind === 'community') return store.GetWorkshopConfigsForApp(appid, pad.eControllerType);
      return store.GetUserConfigsForApp(appid, pad.eControllerType, ns.self()?.accountid);
    }) || [];
    const lineOf = (layout, kind) => {
      if (kind === 'recommended') return t('By the developers');
      const when = Number(layout.timeUpdated) ? t('Updated {when}', { when: SE.day(Number(layout.timeUpdated)) }) : '';
      if (kind === 'yours') return when || t('Made by you');
      return [authorOf(layout), when].filter(Boolean).join(' · ');
    };
    // As Steam's own picker does: the layout chosen, then the one to edit is loaded again
    const use = (appid, pad, url) => {
      run(() => configs().SetActiveConfigForApp(appid, pad.nControllerIndex, url, false));
      run(() => configs().EnsureEditingConfiguration(appid, pad.nControllerIndex));
      view.browse = false;
      ns.sync();
    };

    /* ---------- The card ---------- */

    let who = null; // the controller's name and charge, in the card's head
    let sets = null; // the action set picker
    let input = null; // Steam Input's picker, made once while the card is open
    let keys = null; // the layout search's key window, while browsing
    let typing = 0;
    const dropKeys = () => {
      keys?.();
      keys = null;
      clearTimeout(typing);
    };
    const card = {
      window: NAME,
      title: t('Controller'),
      whole: true,
      tall: true,
      tools() {
        who = el('span', 'se-ov-pad-who');
        sets = parts.choice(ns, t('Action set'), (index) => {
          view.set = index;
          ns.sync();
        });
        sets.node.classList.add('se-ov-pad-sets');
        const close = button('se-ov-tool', t('Close'), () => ns.hide(card));
        close.append(icon('close-sm'));
        return [who, sets.node, close];
      },
      closed() {
        sets?.drop();
        input?.drop();
        who = sets = input = null;
        dropKeys();
        view.browse = false;
        view.query = '';
      },
      destroy() {
        card.closed();
      },
      draw(c, appid) {
        if (view.appid !== appid) Object.assign(view, { appid, set: 0, browse: false });
        const pad = pads()[0];
        const store = configs();
        const config = pad && run(() => (store.m_appId === appid ? store.EditingConfiguration : null));
        if (pad && !asked.has(`${appid}:${pad.nControllerIndex}`)) {
          // Steam's layouts for the game, asked once
          asked.add(`${appid}:${pad.nControllerIndex}`);
          run(() => store.QueryConfigsForApp(appid, pad.nControllerIndex));
        }
        // The layout Steam's own window edits, loaded as that window loads it
        if (pad && !config) run(() => store.EnsureEditingConfiguration(appid, pad.nControllerIndex));
        const charge = pad && !pad.bCharging && pad.ucBatteryLevel > 0 && pad.ucBatteryLevel < 100 && (pad.bWireless || pad.bBluetooth)
          ? (pad.ucBatteryLevel / 100).toLocaleString(window.__seI18n?.locale, { style: 'percent' }) : '';
        SE.setText(who, pad ? [pad.strName, charge].filter(Boolean).join(' · ') : '');
        if (view.set >= (config?.sets?.length || 1)) view.set = 0;
        const setList = (config?.sets || []).map((one, id) => ({ id, name: one.display_name || t('Action set') }));
        sets?.set(setList, view.set);
        if (sets) sets.node.hidden = setList.length < 2 || view.browse;

        if (!pad) {
          draw(c.body, ['none', c.round], () => [el('p', 'se-ov-empty', t('Connect a controller to see what its buttons do'))]);
          return;
        }
        if (view.browse) {
          drawBrowse(c, appid, pad, config);
          return;
        }
        dropKeys(); // Browse left (Back, a layout used): its field went with it
        const set = config?.sets?.[view.set];
        const layout = run(() => store.GetConfigsForApp(appid).find((one) => one.URL === config.url));
        const steamInput = run(() => details(appid).eEnableThirdPartyControllerConfiguration);
        const groups = set && GROUPS.map(([label, keys]) => [label(), keys.map(([source, input, name, short]) => [nameOf(name, short), doesOf(config, set, source, input), short])]);
        const rows = groups ? groups.flatMap(([, keys]) => keys) : [];
        const setCount = rows.filter(([, does]) => does).length;
        draw(c.body, JSON.stringify([c.round, appid, groups, view.unset, layoutName(layout) || config?.display_name, steamInput]), () => {
          if (!config) return [el('p', 'se-ov-empty', t('Loading…'))];
          if (!groups) return [];
          const bound = new Set(rows.filter(([, does]) => does).map(([, , short]) => short));
          const whole = el('div', 'se-ov-pad-view');

          // The lead: the layout, drawn as the pad; Steam Input; Edit and Browse
          const lead = el('aside', 'se-ov-pad-lead');
          const art = el('div', 'se-ov-pad-drawn');
          art.innerHTML = PAD_ART; // the theme's own markup, nothing of Steam's in it
          for (const part of art.querySelectorAll('[data-part]')) {
            if (!part.dataset.part.split(' ').some((one) => bound.has(one))) part.setAttribute('data-unset', '');
          }
          const edit = button('se-ov-pad-btn se-ov-pad-use', '', () => ns.openInstead(card, NAME));
          edit.append(icon('edit'), t('Edit layout'));
          const browse = button('se-ov-pad-btn', '', () => {
            view.browse = true;
            ns.sync();
          });
          browse.textContent = t('Browse layouts');
          lead.append(
            el('h3', 'se-ov-pad-eyebrow', t('Layout [controller]')),
            art,
            textOf(layoutName(layout) || config.display_name || steamWord('#SettingsController_AutosaveName'), layout?.bOfficial ? t('By the developers') : layout ? lineOf(layout, layout.accountID === ns.self()?.accountid ? 'yours' : 'community') : ''),
          );
          if (steamInput != null) {
            input ||= parts.choice(ns, t('Steam Input'), (value) => {
              run(() => client().Apps.SetThirdPartyControllerConfiguration(view.appid, value));
              run(() => configs().ClearSelectedConfigCache(view.appid));
              ns.sync();
            });
            input.set(INPUT_CHOICES.map(([id, token]) => ({ id, name: steamWord(token) })), steamInput);
            lead.append(input.node);
          }
          lead.append(el('span', 'se-ov-pad-gap'), edit, browse);

          // The buttons: how many are set, Hide unset, then the four groups
          const main = el('div', 'se-ov-pad-main');
          const bar = el('div', 'se-ov-pad-bar');
          const hide = button('se-ov-switch', t('Hide unset'), () => {
            view.unset = !view.unset;
            ns.sync();
          });
          hide.setAttribute('role', 'switch');
          hide.setAttribute('aria-checked', String(!view.unset));
          const hideLabel = el('span', 'se-ov-pad-count se-ov-pad-hide', t('Hide unset'));
          hideLabel.setAttribute('aria-hidden', 'true'); // the switch's own label says it; a press on the words flips it too
          hideLabel.addEventListener('click', () => hide.click());
          bar.append(
            el('h3', 'se-ov-pad-eyebrow', t('Buttons')),
            el('span', 'se-ov-pad-count', t('{n} of {total} set', { n: setCount.toLocaleString(), total: rows.length.toLocaleString() })),
            hideLabel,
            hide,
          );
          const grid = el('div', 'se-ov-pad-groups');
          for (const [label, keys] of groups) {
            const shown = view.unset ? keys : keys.filter(([, does]) => does);
            if (!shown.length) continue;
            const group = el('section', 'se-ov-pad-group');
            group.append(el('p', 'se-ov-pad-group-name', label), ...shown.map(([name, does, short]) => {
              const row = el('div', 'se-ov-pad-row');
              row.dataset.part = short;
              row.append(el('span', 'se-ov-pad-key', name), el('b', does ? null : 'se-ov-pad-unset', does || t('Not set')));
              return row;
            }));
            grid.append(group);
          }
          if (!grid.childElementCount) grid.append(el('p', 'se-ov-empty', t('Nothing is set in this layout')));
          main.append(bar, grid);

          whole.append(lead, main);
          whole.addEventListener('pointerover', (event) => light(whole, event.target.closest?.('[data-part]')));
          whole.addEventListener('pointerleave', () => light(whole, null));
          return [whole];
        });
      },
    };

    const drawBrowse = (c, appid, pad, config) => {
      const lists = Object.fromEntries(KINDS.map((kind) => [kind, layoutsOf(appid, pad, kind)]));
      const query = view.query.trim().toLowerCase();
      const shown = lists[view.kind].filter((one) => !query || layoutName(one).toLowerCase().includes(query) || String(one.Description || '').toLowerCase().includes(query));
      const rows = shown.map((one) => [one.URL, layoutName(one), lineOf(one, view.kind), one.URL === config?.url]);
      if (!c.browse?.isConnected) {
        // Built once while browsing: what's typed stays as the list is drawn again
        c.browse = el('div', 'se-ov-pad-browse');
        const back = button('se-ov-tool se-ov-pad-back', t('Back'), () => {
          view.browse = false;
          view.query = '';
          ns.sync();
        });
        back.append(icon('arrow-right'));
        const find = parts.searchField(ns, t('Search layouts'), (typed) => {
          clearTimeout(typing);
          typing = setTimeout(() => {
            view.query = typed;
            ns.sync();
          }, TYPED_MS);
        }, { bare: true });
        dropKeys();
        keys = parts.catchKeys(find.input); // this page never gets the keys (overlay-keys.js)
        c.kinds = el('div', 'se-seg');
        c.kinds.setAttribute('role', 'group');
        c.kinds.setAttribute('aria-label', t('Layouts'));
        const bar = el('div', 'se-ov-pad-bar');
        bar.append(back, find.node, c.kinds);
        c.list = el('div', 'se-ov-pad-list');
        c.browse.append(bar, c.list);
        c.body.replaceChildren(c.browse);
        c.round = (c.round || 0) + 1; // the buttons are drawn again on the way back
      }
      draw(c.kinds, JSON.stringify([view.kind, KINDS.map((kind) => lists[kind].length)]), () => KINDS.map((kind) => {
        const node = button('', '', () => {
          view.kind = kind;
          ns.sync();
        });
        node.setAttribute('aria-pressed', String(kind === view.kind));
        node.append({ recommended: t('Recommended'), community: t('Community'), yours: t('Yours') }[kind]);
        if (lists[kind].length) node.append(el('b', null, lists[kind].length.toLocaleString()));
        return node;
      }));
      draw(c.list, JSON.stringify(rows), () => {
        if (!rows.length) return [el('p', 'se-ov-empty', t('Nothing here yet'))];
        return rows.map(([url, name, line, inUse]) => {
          const row = el('div', 'se-ov-pad-pick');
          row.append(textOf(name, line));
          if (inUse) row.append(el('span', 'se-ov-pad-tag', t('In use')));
          else {
            const pick = button('se-ov-pad-btn se-ov-pad-use', '', () => use(appid, pad, url));
            pick.textContent = t('Use this layout');
            row.append(pick);
          }
          return row;
        });
      });
    };
    return card;
  };
})(window.__se);
