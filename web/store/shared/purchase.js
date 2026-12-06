/*
 * Purchase boxes (shared/purchase.css): every price in them, and in a bundle's item rows
 * (.tab_item, package/), is tagged [data-se-price] for the shared chip (shared/ui-price.css), a
 * discount's block and a plain price alike. Steam rewrites a box's price when an edition's
 * dropdown changes, so new prices are tagged as they arrive.
 */
(() => {
  'use strict';
  const web = window.__seWeb;

  const AREA = '#game_area_purchase';
  const PRICE = `${AREA} .discount_block:not(.empty), ${AREA} .game_purchase_price, .tab_item .discount_block:not(.empty)`;

  web.define(async (dom) => {
    await dom.ready();
    const $ = dom.scope();
    const tagged = new Set();

    const tagPrices = () => {
      for (const price of document.querySelectorAll(PRICE)) {
        dom.tagPrice(price);
        tagged.add(price);
      }
      for (const price of tagged) if (!price.isConnected) tagged.delete(price);
    };
    tagPrices();
    $.observe(tagPrices, { filter: (record) => !!record.target.closest?.(`${AREA}, .tab_item`) });
    $.add(() => {
      for (const price of tagged) dom.untagPrice(price);
      tagged.clear();
    });

    return () => $.destroy();
  });
})();
