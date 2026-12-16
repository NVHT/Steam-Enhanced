/*
 * The theme's settings, part 1 of 3 (client/shared/settings/settings.js names what they do), listed first:
 * the colour palette's base tokens, the presets that set them, and a Custom palette filled from a
 * base. Shared with settings-schema.js, settings.js and the Custom editor (theme-settings.js) on
 * window.__seSettingsPaletteParts.
 */
(() => {
  const COLOUR = /^(?:#[0-9a-f]{6}|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(?:0|1|0?\.\d+)\s*\))$/i;
  const { t } = window.__se;

  /*
   * The colour palette: the base tokens of core/tokens.css a preset sets, by key. The settings
   * window's Custom editor shows them in this order, under their `group` (the editor's section:
   * Surfaces, States and lines, Text, Accent).
   */
  const PALETTE_TOKENS = [
    ['bg', '--se-bg', t('Background'), t('Surfaces')],
    ['sidebar', '--se-sidebar', t('Sidebar'), t('Surfaces')],
    ['surface', '--se-surface', t('Surface'), t('Surfaces')],
    ['surface2', '--se-surface-2', t('Raised surface'), t('Surfaces')],
    ['field', '--se-field', t('Field'), t('Surfaces')],
    ['ink', '--se-bg-ink', t('Deepest ink'), t('Surfaces')],
    ['hover', '--se-hover', t('Hover'), t('States and lines')],
    ['selected', '--se-selected', t('Selected'), t('States and lines')],
    ['track', '--se-track', t('Track'), t('States and lines')],
    ['border', '--se-border-strong', t('Strong border'), t('States and lines')],
    ['hairline', '--se-hairline', t('Hairline'), t('States and lines')],
    ['divider', '--se-divider', t('Divider'), t('States and lines')],
    ['strong', '--se-text-strong', t('Strong'), t('Text')],
    ['text', '--se-text', t('Text'), t('Text')],
    ['dim', '--se-text-dim', t('Dim'), t('Text')],
    ['muted', '--se-text-muted', t('Muted'), t('Text')],
    ['faint', '--se-text-faint', t('Faint'), t('Text')],
    ['accent', '--se-color-accent', t('Accent'), t('Accent')],
    ['onAccent', '--se-on-accent', t('On the accent'), t('Accent')],
    ['play', '--se-play', t('Play'), t('Accent')],
  ].map(([key, token, label, group]) => ({ key, token, label, group }));

  // Text colours and what they sit on, for the editor's contrast marks (WCAG AA, 4.5:1); Play is a
  // ground under white words
  const READ_ON = { strong: 'selected', text: 'surface2', dim: 'surface2', muted: 'selected', faint: 'surface2', onAccent: 'accent', play: 'strong' };

  const LINES = { hairline: 'rgba(255, 255, 255, .06)', divider: 'rgba(255, 255, 255, .08)' };
  /*
   * The presets: Enhanced is tokens.css's own values; each other preset sets every token but Play
   * (tokens.css's green: only Custom sets its own). A
   * preset's `group` is the mood the settings window files it under (Neutral, Cool, Warm, Vivid,
   * Systems; Enhanced alone under Default, with Custom). Five a group, each with an accent hue of
   * its own; Systems keep their design systems' own colours.
   */
  const PRESETS = [
    {
      v: 'enhanced', label: t('Enhanced'), group: t('Default'), colors: {
        bg: '#171a20', sidebar: '#1d2128', surface: '#1f242b', surface2: '#262c35', field: '#15181d', ink: '#0f1115',
        hover: '#2c3440', selected: '#33404f', track: '#3a424d', border: '#4a525e', ...LINES,
        strong: '#ffffff', text: '#e6e8eb', dim: '#b8c0c8', muted: '#a2acb7', faint: '#8994a2', accent: '#7cc4ff', onAccent: '#0f1115',
        play: '#388620',
      },
    },
    {
      v: 'void', label: t('Void'), group: t('Neutral'), colors: {
        bg: '#000000', sidebar: '#000000', surface: '#0a0a0a', surface2: '#141414', field: '#000000', ink: '#000000',
        hover: '#1c1c1c', selected: '#262626', track: '#303030', border: '#3d3d3d', ...LINES,
        strong: '#ffffff', text: '#e6e6e6', dim: '#bababa', muted: '#929292', faint: '#7f7f7f', accent: '#ffffff', onAccent: '#000000',
      },
    },
    {
      v: 'ash', label: t('Ash'), group: t('Neutral'), colors: {
        bg: '#161718', sidebar: '#191b1c', surface: '#1e2021', surface2: '#26282a', field: '#111213', ink: '#0a0a0b',
        hover: '#2e3033', selected: '#37393c', track: '#404447', border: '#505458', ...LINES,
        strong: '#ffffff', text: '#e7e8ea', dim: '#c2c4c7', muted: '#b0b3b5', faint: '#989c9f', accent: '#b5c2cf', onAccent: '#121315',
      },
    },
    {
      v: 'pewter', label: t('Pewter'), group: t('Neutral'), colors: {
        bg: '#191b18', sidebar: '#1d1e1c', surface: '#222421', surface2: '#292c28', field: '#141514', ink: '#0c0d0c',
        hover: '#323531', selected: '#3a3e3a', track: '#444943', border: '#545a53', ...LINES,
        strong: '#ffffff', text: '#e7e9e7', dim: '#c3c6c2', muted: '#b1b5b0', faint: '#9a9e99', accent: '#a9c4a2', onAccent: '#111410',
      },
    },
    {
      v: 'smoke', label: t('Smoke'), group: t('Neutral'), colors: {
        bg: '#171618', sidebar: '#1b191c', surface: '#201e21', surface2: '#28262a', field: '#121113', ink: '#0a0a0b',
        hover: '#302e33', selected: '#39373c', track: '#444047', border: '#545058', ...LINES,
        strong: '#ffffff', text: '#e8e7ea', dim: '#c4c2c7', muted: '#b3b0b5', faint: '#9c989f', accent: '#bba8d9', onAccent: '#131116',
      },
    },
    {
      v: 'clay', label: t('Clay'), group: t('Neutral'), colors: {
        bg: '#181616', sidebar: '#1c1a1a', surface: '#211f1f', surface2: '#292626', field: '#131111', ink: '#0b0a0a',
        hover: '#322f2f', selected: '#3c3737', track: '#464141', border: '#585151', ...LINES,
        strong: '#ffffff', text: '#e9e7e7', dim: '#c6c2c2', muted: '#b5b0b0', faint: '#9e9999', accent: '#d1a3a0', onAccent: '#151010',
      },
    },
    {
      v: 'abyss', label: t('Abyss'), group: t('Cool'), colors: {
        bg: '#0b1619', sidebar: '#0e1b1f', surface: '#122126', surface2: '#1c2b30', field: '#080f12', ink: '#04090a',
        hover: '#243338', selected: '#2e3e42', track: '#394a4e', border: '#4d5e63', ...LINES,
        strong: '#ffffff', text: '#d7eef0', dim: '#b0c5c8', muted: '#96abae', faint: '#819598', accent: '#5fe1e8', onAccent: '#070d0f',
      },
    },
    {
      v: 'nebula', label: t('Nebula'), group: t('Cool'), colors: {
        bg: '#0d0f1e', sidebar: '#12152b', surface: '#151833', surface2: '#1d2142', field: '#0a0c18', ink: '#07081a',
        hover: '#232852', selected: '#2c315e', track: '#343a6b', border: '#454c80', ...LINES,
        strong: '#ffffff', text: '#e8e9ff', dim: '#c3c6ee', muted: '#a9add6', faint: '#8b90bf', accent: '#a493ff', onAccent: '#120b33',
      },
    },
    {
      v: 'aurora', label: t('Aurora'), group: t('Cool'), colors: {
        bg: '#10141e', sidebar: '#131723', surface: '#161b29', surface2: '#1c2233', field: '#0c0f17', ink: '#07090d',
        hover: '#22293f', selected: '#28314b', track: '#2f3958', border: '#3b486d', ...LINES,
        strong: '#ffffff', text: '#dfe4f1', dim: '#b4bcd4', muted: '#a1aac4', faint: '#8892af', accent: '#55f0bb', onAccent: '#091813',
      },
    },
    {
      v: 'storm', label: t('Storm'), group: t('Cool'), colors: {
        bg: '#14191f', sidebar: '#171c23', surface: '#1c2129', surface2: '#222932', field: '#101418', ink: '#0a0c0f',
        hover: '#29313d', selected: '#303a48', track: '#384454', border: '#455468', ...LINES,
        strong: '#ffffff', text: '#e2e7ee', dim: '#bac3cf', muted: '#a7b1be', faint: '#8f99a8', accent: '#facc15', onAccent: '#191402',
      },
    },
    {
      v: 'coral', label: t('Coral'), group: t('Cool'), colors: {
        bg: '#0f1420', sidebar: '#131927', surface: '#171e2e', surface2: '#20283a', field: '#0a0e17', ink: '#05070c',
        hover: '#283146', selected: '#313b53', track: '#3c4762', border: '#515d79', ...LINES,
        strong: '#ffffff', text: '#e3e8f4', dim: '#bcc3d2', muted: '#a6aec0', faint: '#9099ad', accent: '#ff8a65', onAccent: '#1a0c06',
      },
    },
    {
      v: 'ember', label: t('Ember'), group: t('Warm'), colors: {
        bg: '#1a1614', sidebar: '#1e1a18', surface: '#241f1c', surface2: '#2e2926', field: '#120f0e', ink: '#0a0908',
        hover: '#37312d', selected: '#413b37', track: '#4d4742', border: '#625b56', ...LINES,
        strong: '#ffffff', text: '#f2e6dc', dim: '#c9beb6', muted: '#b0a69f', faint: '#9a918a', accent: '#ffb366', onAccent: '#100d0c',
      },
    },
    {
      v: 'rosewood', label: t('Rosewood'), group: t('Warm'), colors: {
        bg: '#1a1316', sidebar: '#1f171a', surface: '#251b20', surface2: '#2f252a', field: '#120d0f', ink: '#0a0809',
        hover: '#372d32', selected: '#41363c', track: '#4e4247', border: '#62565b', ...LINES,
        strong: '#ffffff', text: '#f0dfe5', dim: '#c7b8be', muted: '#afa0a5', faint: '#9b8c91', accent: '#ff8fab', onAccent: '#100b0d',
      },
    },
    {
      v: 'olive', label: t('Olive'), group: t('Warm'), colors: {
        bg: '#1a1b13', sidebar: '#1e1f16', surface: '#24251b', surface2: '#2d2e21', field: '#14150f', ink: '#0c0c09',
        hover: '#373829', selected: '#414330', track: '#4d4e39', border: '#5f6247', ...LINES,
        strong: '#ffffff', text: '#ecede3', dim: '#cbcdbc', muted: '#babca9', faint: '#a4a691', accent: '#bfca72', onAccent: '#13140b',
      },
    },
    {
      v: 'mulberry', label: t('Mulberry'), group: t('Warm'), colors: {
        bg: '#1a1416', sidebar: '#1f171a', surface: '#241b1e', surface2: '#2d2226', field: '#140f11', ink: '#0c090a',
        hover: '#372a2e', selected: '#413137', track: '#4d3a40', border: '#604850', ...LINES,
        strong: '#ffffff', text: '#ece4e7', dim: '#ccbdc2', muted: '#bbaab0', faint: '#a59399', accent: '#c77dff', onAccent: '#140d1a',
      },
    },
    {
      v: 'linen', label: t('Linen'), group: t('Warm'), colors: {
        bg: '#1a1714', sidebar: '#1f1b17', surface: '#24211b', surface2: '#2d2822', field: '#14120f', ink: '#0c0a09',
        hover: '#37322a', selected: '#413b31', track: '#4d453a', border: '#605648', ...LINES,
        strong: '#ffffff', text: '#ece9e4', dim: '#ccc6bd', muted: '#bbb4aa', faint: '#a59d93', accent: '#f0e0c0', onAccent: '#181613',
      },
    },
    {
      v: 'crimson', label: t('Crimson'), group: t('Vivid'), colors: {
        bg: '#1a1214', sidebar: '#1f1518', surface: '#261a1d', surface2: '#301f24', field: '#120c0e', ink: '#0a0708',
        hover: '#38262b', selected: '#432d33', track: '#50373e', border: '#654a51', ...LINES,
        strong: '#ffffff', text: '#f3e3e6', dim: '#cbb8bc', muted: '#b8a3a8', faint: '#a28d92', accent: '#ff5c6c', onAccent: '#1a0a0d',
      },
    },
    {
      v: 'citrus', label: t('Citrus'), group: t('Vivid'), colors: {
        bg: '#151710', sidebar: '#1a1c14', surface: '#1f2218', surface2: '#282c1f', field: '#0f110b', ink: '#080906',
        hover: '#303526', selected: '#3a402e', track: '#464d38', border: '#5b634b', ...LINES,
        strong: '#ffffff', text: '#eaf0d8', dim: '#c3c9b0', muted: '#adb39b', faint: '#979d86', accent: '#c6f05a', onAccent: '#12160a',
      },
    },
    {
      v: 'magenta', label: t('Magenta'), group: t('Vivid'), colors: {
        bg: '#180f1a', sidebar: '#1d1320', surface: '#231726', surface2: '#2e1f32', field: '#110a13', ink: '#09050a',
        hover: '#37263c', selected: '#432e48', track: '#503857', border: '#674b6e', ...LINES,
        strong: '#ffffff', text: '#f3e1f5', dim: '#cbb6ce', muted: '#b8a2bb', faint: '#a28ca6', accent: '#f472d0', onAccent: '#1d0a1a',
      },
    },
    {
      v: 'cobalt', label: t('Cobalt'), group: t('Vivid'), colors: {
        bg: '#0c1120', sidebar: '#0f1527', surface: '#131a2f', surface2: '#1b233b', field: '#080b16', ink: '#04060c',
        hover: '#242e4a', selected: '#2d3858', track: '#384467', border: '#4c5a80', ...LINES,
        strong: '#ffffff', text: '#e1e8fa', dim: '#b9c2d8', muted: '#a3adc5', faint: '#8d97af', accent: '#4f8dff', onAccent: '#030817',
      },
    },
    {
      v: 'emerald', label: t('Emerald'), group: t('Vivid'), colors: {
        bg: '#0d1712', sidebar: '#101c16', surface: '#14221b', surface2: '#1c2c24', field: '#09100c', ink: '#040805',
        hover: '#24372d', selected: '#2d4237', track: '#384f43', border: '#4c6658', ...LINES,
        strong: '#ffffff', text: '#ddf3e6', dim: '#b5cbbe', muted: '#9fb5a8', faint: '#899f92', accent: '#22e06a', onAccent: '#03160b',
      },
    },
    // Systems: other design systems' dark palettes, their names kept as they are in every language
    {
      v: 'fluent', label: 'Fluent', group: t('Systems'), colors: {
        bg: '#202020', sidebar: '#1c1c1c', surface: '#2b2b2b', surface2: '#323232', field: '#1d1d1d', ink: '#141414',
        hover: '#3a3a3a', selected: '#404040', track: '#454545', border: '#5a5a5a', ...LINES,
        strong: '#ffffff', text: '#f3f3f3', dim: '#d1d1d1', muted: '#c5c5c5', faint: '#9e9e9e', accent: '#60cdff', onAccent: '#000000',
      },
    },
    {
      v: 'metro', label: 'Metro', group: t('Systems'), colors: {
        bg: '#000000', sidebar: '#0a0a0a', surface: '#141414', surface2: '#1f1f1f', field: '#000000', ink: '#000000',
        hover: '#2b2b2b', selected: '#333333', track: '#3d3d3d', border: '#4d4d4d', ...LINES,
        strong: '#ffffff', text: '#ffffff', dim: '#cccccc', muted: '#b3b3b3', faint: '#999999', accent: '#1ba1e2', onAccent: '#000000',
      },
    },
    {
      v: 'vgui2', label: 'VGUI2', group: t('Systems'), colors: {
        bg: '#2e3529', sidebar: '#343b2e', surface: '#3a4233', surface2: '#3e4637', field: '#262c22', ink: '#1d211a',
        hover: '#475240', selected: '#4b5843', track: '#5a6a50', border: '#6e7d63', ...LINES,
        strong: '#ffffff', text: '#dee5d7', dim: '#cdd4c6', muted: '#c8d0c0', faint: '#a9b39e', accent: '#c4b550', onAccent: '#1d1b08',
      },
    },
    {
      v: 'apple', label: 'Apple Dark Mode', group: t('Systems'), colors: {
        bg: '#1c1c1e', sidebar: '#232325', surface: '#2c2c2e', surface2: '#3a3a3c', field: '#161618', ink: '#0f0f10',
        hover: '#48484a', selected: '#4e4e50', track: '#58585c', border: '#636366', ...LINES,
        strong: '#ffffff', text: '#f5f5f7', dim: '#d1d1d6', muted: '#d1d1d6', faint: '#aeaeb2', accent: '#0a84ff', onAccent: '#000000',
      },
    },
    {
      v: 'material', label: 'Material 3', group: t('Systems'), colors: {
        bg: '#141218', sidebar: '#19171d', surface: '#1d1b20', surface2: '#2b2930', field: '#0f0d13', ink: '#0d0b10',
        hover: '#36333d', selected: '#4a4458', track: '#49454f', border: '#5b5763', ...LINES,
        strong: '#ffffff', text: '#e6e0e9', dim: '#ddd7e0', muted: '#cac4d0', faint: '#a49eac', accent: '#d0bcff', onAccent: '#381e72',
      },
    },
  ];
  const presetOf = (v) => PRESETS.find((preset) => preset.v === v) || PRESETS[0];

  // A Custom palette as kept: every token a colour, any missing one from `base`
  const fillPalette = (colors, base = PRESETS[0].colors) => {
    const out = {};
    for (const { key } of PALETTE_TOKENS) {
      const value = typeof colors?.[key] === 'string' ? colors[key].trim() : '';
      out[key] = COLOUR.test(value) ? value.toLowerCase() : base[key] || PRESETS[0].colors[key];
    }
    return out;
  };

  window.__seSettingsPaletteParts = { COLOUR, PALETTE_TOKENS, PRESETS, READ_ON, fillPalette, presetOf };
})();
