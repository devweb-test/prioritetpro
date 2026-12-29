// Появление секций и параллакс слогана «Охраны труда».
// 1) Появление. Механика как в guarantee-reveal.js / technologies-reveal.js: скрипт только отмечает группы, вошедшие
//    в экран (.is-shown, один раз — после срабатывания наблюдение снимается, повтора нет); движение и задержки —
//    в pages/_labor-safety.scss (подъём 2rem за 1 с, шаг 0,1 с; от 1025 px, без reduced-motion). Группы размечены
//    в шаблоне атрибутом data-reveal внутри корней [data-reveal-root]: заголовок и текст C2, слоган, шесть пунктов
//    плашки с иконками (правая колонка — с задержкой .1 с), карьерный блок.
// 2) Параллакс фото в буквах «Безопасность – ключевой приоритет» и появление строк «уменьшением» — общий
//    src/js/slogan.js (тот же, что на «Партнёрах», «Гарантии», «Миссии»); своей логики здесь нет. Обработчик
//    labor-safety в functions.php подключает только этот файл, поэтому, если slogan.js на странице нет, он
//    подгружается отсюда из той же папки dist/js (один раз; в превью и при общем подключении — пропуск).
// Шапка (видео — video-visibility.js, параллакс плашки — photo-band.js), префутер, «Смотрите далее» и подвал —
// общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  const page = document.querySelector('.labor-page');
  if (!page) return;

  // ---- слоган: общий slogan.js ----
  const self = document.currentScript;
  if (page.querySelector('.slogan') && self && self.src && !document.querySelector('script[src*="/slogan.js"]')) {
    const slogan = document.createElement('script');
    slogan.src = self.src.replace(/labor-reveal\.js(\?.*)?$/, 'slogan.js$1');
    slogan.defer = true;
    document.body.appendChild(slogan);
  }

  // ---- появление групп (общий reveal-core.js; при reduced-motion не включается — всё видно сразу) ----
  if (Reveal.reduced) return;
  // корень сам может быть группой — тогда его вложенные группы не ищутся
  Reveal.blocks({ '.labor-page [data-reveal-root]': '[data-reveal]' }, { all: true, self: 'instead' });
})();
