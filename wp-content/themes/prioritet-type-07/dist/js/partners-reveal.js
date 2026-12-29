// Появление блоков «Партнёров»: «Стратегическое партнёрство», «Наши партнёры», «Приоритет Цистерны».
// Скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз); движение и задержки — в pages/_partners.scss.
// Заголовок страницы с крошками появляется без скрипта: sections/_header.scss.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  const blocks = {
    '.partners-strategic': '.content-block, .partners-strategic__brands, .partners-strategic__row',
    '.partners-block': '.content-block__head, .logo-card',
    '.partners-tank': '.partners-tank__title, .partners-tank__photos li, .partners-tank__logo, .partners-tank__plate',
  };

  Reveal.blocks(blocks);

  // ---------- Волна градиента по тёмному фону ----------
  // Общий слой и запуск при появлении — components/_bg-wave.scss + src/js/bg-wave.js.
  // Здесь только повтор при смене марки шасси.
  const strategic = document.querySelector('.partners-strategic');
  if (strategic) strategic.addEventListener('chassis:change', () => {
    strategic.querySelector('.bg-wave')?.dispatchEvent(new Event('bg-wave:run'));
  });
})();
