/*
 * The theme's settings, part 2 of 3 (client/shared/settings/settings.js names what they do), listed between
 * settings-palette.js and settings.js: the schema, every setting and its choices. This base holds the
 * helpers and joins the parts, each a run of tabs, listed right after it: settings-schema-look.js
 * (Appearance to Home), settings-schema-areas.js (Library to Developer). Shared with settings.js on
 * window.__seSettingsSchemaParts.
 */
((SE) => {
  const { t } = SE;

  // A choice: its value, its label, the option stylesheet it switches on (none for the
  // default) and its name in Millennium's old Conditions (`from`, for the first run: the English,
  // given beside a translated label)
  const opt = (v, label, file = null, from = label) => ({ v, label, file, from });
  const ON = opt('on', t('On'), null, 'yes');
  const off = (file) => opt('off', t('Off'), file, 'no');

  /*
   * Each setting: key, tab, label, hint, and its choices. def: its default, else the first
   * choice (type 'multi': any of them on, all by default; type 'text': a string).
   * section: the heading its tab groups it under; requires: [[key, value or [values]], ...] the settings it
   * applies with (the window hides it otherwise, and a section left empty; a 'multi' setting holds
   * a value while that choice is on);
   * visual: its choices drawn as pictures
   * (client/settings/theme/theme-settings-pictures.css); hide (multi): a selector, % standing for a
   * choice (or { choice: selector }, a Steam class through SE.C), whose matches go while that choice is off (client/loader.js applyOptions); type
   * 'text': a kept string, no choices, drawn as a button opening the theme's picker (picker: its
   * choices, client/settings/theme/theme-settings-data.js PICKERS). scope says where its stylesheets
   * go: client windows (the default), web pages, or both. from: its name in Millennium's old
   * Conditions. The palette's choices are the presets and Custom (its colours under the key
   * 'palette-custom').
   */
  const SCHEMA = [];
  // A part's settings join in list order, so the tabs keep theirs
  const add = (items) => {
    // A 'multi' setting is a set of the choices turned on (all by default), kept in list order
    for (const item of items) item.def ??= item.type === 'multi' ? item.values.map((c) => c.v) : item.values[0].v;
    SCHEMA.push(...items);
  };

  window.__seSettingsSchemaParts = { SCHEMA, opt, ON, off, add };
})(window.__se);
