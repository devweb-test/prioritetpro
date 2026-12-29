// Появление секций «О компании»: лид, слоган, видео-блок, «наш коллектив», цифры, клиенты, награды, слово основателя.
// Механика как в guarantee-reveal.js: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз);
// движение и задержки — в pages/_about.scss (подъём 2rem за 1 с, шаг .1 с; от 1025 px, без reduced-motion).
// Группы размечены в шаблоне атрибутом data-reveal; у «нашего коллектива» (общий content-block) — заголовок и текст.
// Шапка, префутер, «Смотрите далее», параллакс фотоленты и плашки подвала — общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  // ролик видео-блока (вне экрана, «уменьшить движение») — общий video-visibility.js
  const blocks = {
    '.about-page .about-lead': '[data-reveal]',
    '.about-page .about-slogan': '[data-reveal]',
    // видео-блок не здесь: его появление — морфинг маски по прокрутке (about-video-morph.js)
    '.about-page .about-team': '.content-block__head, .content-block__text',
    '.about-page .figures': '[data-reveal]',
    '.about-page .about-clients': '[data-reveal]',
    '.about-page .about-awards': '[data-reveal]',
    '.about-page .about-leader': '[data-reveal]',
  };

  const watch = (group) => Reveal.observe(group, { group });

  Object.entries(blocks).forEach(([selector, groups]) => {
    const root = document.querySelector(selector);
    if (!root || !Reveal.supported) return;
    root.querySelectorAll(groups).forEach(watch);
    root.classList.add('is-reveal-ready');
  });
})();
