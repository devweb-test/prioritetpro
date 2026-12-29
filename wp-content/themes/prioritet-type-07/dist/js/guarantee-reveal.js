// Появление секций «Гарантии»: лента «5 лет поддержки», шасси (таблица по маркам), условия, фотолента, рекламации.
// Механика как в leasing-reveal.js: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз);
// движение и задержки — в pages/_guarantee.scss (подъём 2rem за 1 с, та же кривая и шаг, что у «Лизинга»).
// Группы размечены в шаблоне атрибутом data-reveal. Шапка, слоган, префутер, «Смотрите далее»,
// параллакс фотоленты и плашки подвала — общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  const blocks = {
    '.guarantee-page .guarantee-hero': '[data-reveal]',
    '.guarantee-page .chassis': '[data-reveal]',
    '.guarantee-page .warranty-terms': '[data-reveal]',
    '.guarantee-page .guarantee-photo-band': '[data-reveal]',
    '.guarantee-page .complaints': '[data-reveal]',
  };

  Reveal.blocks(blocks);
})();
