// Появление секций «Миссии и ценностей»: «Наша миссия», «Наше видение», рост производства, ценности, слайдер.
// Механика как в guarantee-reveal.js: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз);
// движение и задержки — в pages/_mission.scss (подъём 2rem за 1 с, шаг 0,1 с, только от 1025 px).
// Остальные группы размечены в шаблоне атрибутом data-reveal. Шапка, слоган, префутер, «Смотрите далее»,
// слайдер (vslider.js), плашки и кнопки — общие скрипты/компоненты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  // Заголовки и тексты «Миссии» и «Видения» — из общего content-block (наблюдаются по классам, как у «Лизинга»).
  const blocks = {
    '.mission-page .mission-intro': '.content-block__head, .content-block__text',
    '.mission-page .vision': '.content-block__head, .content-block__text',
    '.mission-page .growth': '[data-reveal], [data-grow]',   // data-grow — ряд столбцов: растут снизу, без прозрачности
    '.mission-page .core-advantages': '[data-reveal]',
    '.mission-page .vslider': '[data-reveal]',
  };

  Reveal.blocks(blocks);
})();
