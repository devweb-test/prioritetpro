// Появление секций «Технологий и подхода».
// Механика как в guarantee-reveal.js: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз);
// движение и задержки — в pages/_technologies.scss (подъём 2rem за 1 с, шаг 0,1 с).
// Группы размечены в шаблоне атрибутом data-reveal внутри секций с классом .technologies-section.
// Шапка, слоган, префутер, «Смотрите далее», параллакс фото и плашки подвала — общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  if (!Reveal.supported || Reveal.reduced) return;   // при reduced-motion — ни появления, ни контура

  // Корень сам может быть группой (тезис: разметку слогана даёт общий партиал, своих групп в нём нет).
  const roots = Reveal.blocks({ '.technologies-page [data-reveal-root]': '[data-reveal]' }, { all: true, self: 'instead' });
  if (!roots.length) return;

  // Контур «Эргономика» — прогресс по прокрутке (0…1) в --thesis-p, маска в pages/_technologies.scss (≥1025).
  // Старт: верх секции на 90 % высоты окна; финиш: центр секции в центре окна.
  const thesis = document.querySelector('.technologies-page .technologies-thesis');
  if (thesis) {
    let queued = false;
    const update = () => {
      queued = false;
      const rect = thesis.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * .9;
      const end = vh * .5 - rect.height / 2;
      const p = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      thesis.style.setProperty('--thesis-p', p.toFixed(4));
      // Сдвиг — на всём проходе секции: верх входит снизу (0) → низ уходит вверх (1); 0,5 = центр секции в центре окна.
      const m = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      thesis.style.setProperty('--thesis-m', m.toFixed(4));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }
})();
