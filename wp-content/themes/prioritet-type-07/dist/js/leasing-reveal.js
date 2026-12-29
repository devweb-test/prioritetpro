// Появление блоков «Лизинга»: фотолента, «Преимущества лизинга», панель калькулятора.
// Механика как в partners-reveal.js: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз);
// движение и задержки — в components/_leasing.scss (те же кривые, длительности и шаг, что у «Партнёров»).
// Группы размечены в шаблонах атрибутом data-reveal; заголовок и текст «Преимуществ» — из общего content-block
// (наблюдается текст, а не .content-block__body: в body лежит список пунктов со своим появлением).
// Шапка, слоган, префутер, «Смотрите далее» и плашки подвала — общие скрипты (header-scroll, slogan, prefooter).
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  const blocks = {
    '.leasing-photo-band': '[data-reveal]',
    '.leasing-benefits-section': '.content-block__head, .content-block__text, [data-reveal]',
    '.leasing-calculator': '[data-reveal]',
  };

  Reveal.blocks(blocks);
})();
