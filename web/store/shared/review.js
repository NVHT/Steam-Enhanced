/*
 * One look for every store review score (shared/ui.css .se-review): the score in its tone's
 * colour, then a muted "· 1,234 reviews". web.parts.review.chip({ tone, label, count, href })
 * builds one (front/hero.js, app/hero.js, search/page.js). Steam's own summaries, in the ranked
 * tabs' and Explore's previews (.tab_review_summary) and the game hover card
 * (.hover_review_summary), are drawn as one here: Steam's nodes stay, hidden, as the source
 * ([data-se-review]), and a summary is redrawn when its words change (Steam reuses them).
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const TONES = ['positive', 'mixed', 'negative'];

  // Steam's tone class on its words (.game_review_summary.positive …), 'none' without one
  const toneOf = (node) => TONES.find((name) => node?.classList.contains(name)) ?? 'none';

  const SUMMARY = '.tab_review_summary, .hover_review_summary';
  // "(1,234)", "(608 reviews)" → "1,234"
  const countIn = (text) => /\d(?:[\d,.\s]*\d)?/.exec(text ?? '')?.[0].trim() ?? '';
  // A tooltip's "…of the 1,234 user reviews…" → "1,234"
  const countInTip = (tip) => /(\d[\d,.]*)\s+user reviews/i.exec(tip ?? '')?.[1] ?? '';

  const chip = ({ tone, label, count, href }) => {
    const { el, t } = web.dom;
    // count is Steam's formatted number ("1,234"): its digits pick the plural, its text is shown
    const reviews = Number(String(count).replace(/\D/g, ''));
    return el(href ? 'a' : 'span', { class: 'se-review', 'data-se-tone': tone, href }, [
      label,
      count && el('span', { class: 'se-review__count', text: t.n(reviews, '{n} review', '{n} reviews', { n: count }) }),
    ]);
  };

  web.parts.review = { chip, toneOf, countIn, countInTip };

  web.define((dom) => {
    const { mark, unmark, squash } = dom;
    const life = dom.scope();

    const draw = (summary) => {
      const words = summary.querySelector('.game_review_summary');
      if (!words) return;
      const own = summary.querySelector(':scope > .se-review');
      const label = squash(words.textContent);
      const tone = toneOf(words);
      const key = `${tone}|${label}`;
      if (own?.getAttribute('data-se-review-key') === key) return;
      // The count is what Steam writes after its words ("(25)", "(608 reviews)"), else the tooltip's
      const rest = [...summary.childNodes]
        .filter((node) => node !== own && node !== words && !node.classList?.contains('title'))
        .map((node) => node.textContent)
        .join(' ');
      const count = countIn(rest) || countInTip(summary.getAttribute('data-tooltip-html'));
      const next = chip({ tone, label, count });
      next.setAttribute('data-se-review-key', key);
      if (own) own.replaceWith(next);
      else summary.append(next);
      mark(summary, 'data-se-review');
    };

    const pass = () => {
      for (const summary of document.querySelectorAll(SUMMARY)) draw(summary);
    };

    life.observe(pass, {
      filter: (record) => Boolean(record.target.closest?.(`${SUMMARY}, #tab_preview_container, #global_hover`)),
    });
    dom.ready().then(() => life.alive && pass());

    return () => {
      life.destroy();
      for (const summary of document.querySelectorAll('[data-se-review]')) {
        summary.querySelector(':scope > .se-review')?.remove();
        unmark(summary, 'data-se-review');
      }
    };
  });
})();
