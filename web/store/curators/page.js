/*
 * Curators home (/curators/): the part CSS can't do alone. curators/page.css styles the page.
 *
 *   - Prices: every price is tagged [data-se-price] for the shared chip (shared/ui-price.css).
 *     Steam pages the recommendations in place, so new prices are tagged as they arrive.
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const PRICE = '.discount_block:not(.empty)';
  const AREA = '.page_content_ctn';

  web.define(async (dom) => {
    await dom.ready();
    const $ = dom.scope();
    const tagged = new Set();

    const tagPrices = () => {
      for (const price of document.querySelectorAll(`${AREA} ${PRICE}`)) {
        dom.tagPrice(price);
        tagged.add(price);
      }
      for (const price of tagged) if (!price.isConnected) tagged.delete(price);
    };
    tagPrices();
    $.observe(tagPrices, { filter: (record) => !!record.target.closest?.(AREA) });
    $.add(() => {
      for (const price of tagged) dom.untagPrice(price);
      tagged.clear();
    });

    return () => $.destroy();
  });
})();
