// Появление секций «Истории»: 1999, периоды (название и годы, фото, события), плёнки «Хроника событий»,
// фото, «25 лет», книга. Механика как в about-reveal.js: скрипт только отмечает группы, вошедшие в экран
// (.is-shown, один раз — при обратной прокрутке не повторяется); движение и задержки — в pages/_history.scss
// (подъём 2rem за 1 с; без reduced-motion). Группы размечены в шаблоне атрибутом data-reveal
// внутри блоков [data-history-block]. Шапка, префутер, «Смотрите далее», параллакс фото — общие скрипты.
// Принцип программиста (prioritet-test.ru/history/): число «1999» досчитывает от 1000 при появлении.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  if (!Reveal.supported) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // счётчик 1000 → 1999 за 1.5 с (как у программиста); конечный текст — исходный, позиция числа не меняется
  const countUp = (el) => {
    const target = parseInt(el.dataset.countTo, 10);
    if (!Number.isFinite(target)) return;
    const from = 10 ** (String(target).length - 1);
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1500);
      el.textContent = p < 1 ? String(Math.floor(from + (target - from) * (1 - (1 - p) ** 3))) : String(target);
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = String(from);
    requestAnimationFrame(step);
  };

  // счётчик — по событию общего модуля, в тот же момент, что .is-shown
  if (!reduce) {
    document.addEventListener('reveal:shown', (event) => {
      if (event.target.closest('.history-page')) event.target.querySelectorAll('[data-count-to]').forEach(countUp);
    });
  }

  // пороги по умолчанию — те же, что у «О компании» и «Гарантии»; высокие группы (фото, лента плёнки) на низком
  // экране не набирают 35 % — для них порог 10 %. Корень-группа наблюдается вместе со своими группами.
  Reveal.blocks({ '.history-page [data-history-block]': '[data-reveal]' }, {
    all: true,
    self: 'also',
    options: (group) => (group.offsetHeight > window.innerHeight * .6 ? { threshold: .1 } : null),
  });
})();
