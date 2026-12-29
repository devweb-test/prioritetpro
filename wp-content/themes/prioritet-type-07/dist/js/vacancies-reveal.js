// Появление блоков «Вакансий»: заголовок «Актуальные вакансии», карточки вакансий, форма обратной связи.
// Заголовок страницы с крошками (page-heading) появляется общим CSS при загрузке (sections/_header.scss).
// Механика как в leasing-reveal.js и guarantee-reveal.js: скрипт только отмечает группы, вошедшие в экран
// (.is-shown, один раз; после unobserve повтора при прокрутке нет); движение и задержки — в components/_vacancies.scss.
// Карточки (.vacancies__cell[data-reveal]) наблюдаются по одной, как строки шасси на «Гарантии»; шаг 0,1 с — nth-child в SCSS.
// Шапка, page-heading, слоган, префутер, «Смотрите далее» и плашки подвала — общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  const blocks = {
    '.vacancies-page .vacancies-section': '.content-block__head, .content-block__text, [data-reveal]',
    // форма — общий partials/feedback.php, разметку не трогаем: наблюдаем её заголовок и саму форму
    '.vacancies-page .feedback': '.feedback__title, .form',
  };

  Reveal.blocks(blocks);
})();
