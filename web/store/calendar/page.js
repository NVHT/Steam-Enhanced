/*
 * Your Personal Calendar (/personalcalendar): what page.css can't do alone. React draws the page
 * after it loads and again when a filter changes, so every observer pass repeats both (each
 * writes only on change):
 *
 *   - the filter bar's tag field becomes the shared search field (web/shared/search-field.css);
 *   - each Upcoming date ("December 8", Steam's words) is split into data-se-cal-month and
 *     data-se-cal-day, which its date tile draws as a month over a large day;
 *   - a day with one game draws its portrait hero capsule, which the tiles' landscape shape cut to
 *     a strip: it shows the game's main capsule instead (616×353, the tiles' shape), Steam's own
 *     address kept in data-se-cal-src and put back on teardown.
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  // The tag field's <input> (Steam's newer text field, BaGSzaWJ.css's filter bar .mNU4nhHun4w-)
  const TAG_FIELD = '.mNU4nhHun4w- .uAYuL5yu4SA- input.TIKXN-ViOCk-';
  // Upcoming's day cells' dates (.Q8hjz6kcb8w-: the Upcoming section; .TUgCewSfXl0-: a date)
  const DATES = '.Q8hjz6kcb8w- .TUgCewSfXl0-';
  // A single game's portrait art in an Upcoming day
  const HERO_ART = '.Q8hjz6kcb8w- .HeroCapsuleImageContainer img';

  web.define(async (dom) => {
    const $ = dom.scope();

    const splitDates = () => {
      for (const date of document.querySelectorAll(DATES)) {
        const text = date.textContent.trim();
        const day = text.match(/\d+/)?.[0];
        if (!day) {
          dom.unmark(date, 'data-se-cal-day');
          dom.unmark(date, 'data-se-cal-month');
          continue;
        }
        // The month is what's left once the day is out: "December 8", "8. Dezember", "8 de diciembre"
        dom.mark(date, 'data-se-cal-month', text.replace(day, '').replace(/^[\s,.]+|[\s,.]+$/g, '').replace(/\s+/g, ' '));
        dom.mark(date, 'data-se-cal-day', day);
      }
    };

    const capsules = new Map(); // appid -> promise of its main capsule's address (null: none loads)
    const landscapeArt = () => {
      for (const img of document.querySelectorAll(HERO_ART)) {
        const appid = img.closest('a')?.href.match(/\/app\/(\d+)/)?.[1];
        if (!appid) continue;
        if (!capsules.has(appid)) capsules.set(appid, dom.firstLoaded(dom.artURLs(appid, 'capsule')));
        capsules.get(appid).then((url) => {
          if (!url || !img.isConnected || img.src === url) return;
          if (!img.hasAttribute('data-se-cal-src')) dom.mark(img, 'data-se-cal-src', img.getAttribute('src') || '');
          img.removeAttribute('srcset');
          img.src = url;
        });
      }
    };

    const pass = () => {
      $.search(document.querySelector(TAG_FIELD));
      splitDates();
      landscapeArt();
    };
    pass();
    $.observe(pass);
    // The marks live only on the Upcoming section's dates, so they're cleared from there
    $.add(() => {
      for (const date of document.querySelectorAll(DATES)) {
        dom.unmark(date, 'data-se-cal-day');
        dom.unmark(date, 'data-se-cal-month');
      }
      for (const img of document.querySelectorAll(`${HERO_ART}[data-se-cal-src]`)) {
        img.src = img.getAttribute('data-se-cal-src');
        dom.unmark(img, 'data-se-cal-src');
      }
    });
    return () => $.destroy();
  });
})();
