// Листание плёнки «Хроника событий» (.history-strip, pages/_history.scss).
// Принцип программиста (prioritet-test.ru/history/: tiny-slider, autoWidth, mouseDrag, touch) — без библиотеки:
// лента — обычный блок с горизонтальной прокруткой. Трекпад (свайп вбок) и тач листают её нативно,
// вертикальное колесо и свайп вверх-вниз уходят странице (Lenis ловит только вертикаль), поэтому страница не «залипает».
// Здесь — только то, чего нет у нативной прокрутки: перетаскивание мышью и стрелки клавиатуры на ленте в фокусе.
// Сверхпрокрутка у краёв ленты (пружина трекпада) не открывает белое: overscroll-behavior-x: none и чёрная
// подложка у окна ленты — pages/_history.scss.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-history-strip]').forEach((strip) => {
    let startX = 0;
    let startLeft = 0;
    let pointer = null;
    let moved = false;
    const frames = [...strip.querySelectorAll('.history-strip__frame')];
    let viewportWidth = innerWidth;
    let logical = { index: 0, fraction: 0 };
    const leading = (el) => el.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
    const rememberFrame = () => {
      if (viewportWidth !== innerWidth || !frames.length) return;
      const index = Math.max(0, frames.findLastIndex(el => leading(el) <= strip.scrollLeft + 1));
      const start = leading(frames[index]);
      const span = frames[index + 1] ? leading(frames[index + 1]) - start : frames[index].getBoundingClientRect().width;
      logical = { index, fraction: Math.min(1, Math.max(0, (strip.scrollLeft - start) / Math.max(1, span))) };
    };
    strip.addEventListener('scroll', rememberFrame, { passive: true });
    window.addEventListener('resize', () => {
      if (viewportWidth === innerWidth || !frames.length) return;
      viewportWidth = innerWidth;
      const { index, fraction } = logical;
      const start = leading(frames[index]);
      const span = frames[index + 1] ? leading(frames[index + 1]) - start : frames[index].getBoundingClientRect().width;
      strip.scrollTo({ left: start + span * fraction, behavior: 'instant' });
      rememberFrame();
    });
    rememberFrame();

    strip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      pointer = e.pointerId;
      moved = false;
      startX = e.clientX;
      startLeft = strip.scrollLeft;
    });

    strip.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - startX;
      if (!moved) {
        if (Math.abs(dx) < 4) return;          // клик без сдвига остаётся кликом
        moved = true;
        strip.setPointerCapture(pointer);
        strip.classList.add('is-dragging');
      }
      strip.scrollLeft = startLeft - dx;
    });

    const end = (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      strip.classList.remove('is-dragging');
    };
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', end);
    strip.addEventListener('lostpointercapture', end);

    // после перетаскивания отпускание кнопки не считается кликом по кадру
    strip.addEventListener('click', (e) => {
      if (!moved) return;
      moved = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    // Блик по надписи «Хроника событий» (.history-strip__kicker): пока ленту листают, светлая полоса бежит по буквам —
    // проходит надпись за каждые ~40 % ширины окна прокрутки; через .5 с после остановки гаснет.
    const host = strip.closest('.history-strip');
    const glare = host && host.querySelector('.history-strip__kicker');
    if (glare) {
      let idle = 0;
      let graf = 0;
      strip.addEventListener('scroll', () => {
        if (reduced.matches) { host.classList.remove('is-glare'); return; }
        if (!graf) {
          graf = requestAnimationFrame(() => {
            graf = 0;
            const p = (strip.scrollLeft / (strip.clientWidth * .4)) % 1;
            glare.style.setProperty('--glare', p.toFixed(4));
          });
        }
        host.classList.add('is-glare');
        clearTimeout(idle);
        idle = setTimeout(() => host.classList.remove('is-glare'), 500);
      }, { passive: true });
    }

    strip.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const frame = strip.querySelector('.history-strip__frame:not(.history-strip__frame--title)');
      const step = frame ? frame.getBoundingClientRect().width : strip.clientWidth * .6;
      strip.scrollBy({ left: e.key === 'ArrowRight' ? step : -step, behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  });

  // Белый угол над периодом кончается ровно у левого края фото периода (--history-photo-x, pages/_history.scss).
  // В CSS — формула по полям и сетке, но на узких экранах колонку с годами раздвигает ширина контурных цифр,
  // и фото уходит правее половины: берём фактический край фото (у всех периодов он один).
  const page = document.querySelector('.history-page');
  const photo = page && page.querySelector('.history-period__photo');
  if (page && photo) {
    const syncCorner = () => page.style.setProperty('--history-photo-x', `${photo.getBoundingClientRect().left - page.getBoundingClientRect().left}px`);
    syncCorner();
    window.addEventListener('resize', syncCorner);
    if (document.fonts) document.fonts.ready.then(syncCorner);
  }

  // Параллакс книги ([data-history-parallax] в .history-book): тот же принцип, что у photo-band.js —
  // слой едет навстречу прокрутке в пределах ±4rem; в середине прохода блока через экран стоит как в кадре макета.
  // Все ширины, кроме режима уменьшенного движения.
  const layers = [...document.querySelectorAll('[data-history-parallax]')];

  if (!layers.length) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    layers.forEach((layer) => {
      if (reduced.matches) { layer.style.transform = ''; return; }
      const r = layer.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const range = Math.max(0, Math.min(4 * rem, -layer.offsetTop, layer.offsetTop + layer.offsetHeight - r.height));
      const progress = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      layer.style.transform = `translate3d(0, ${((progress - 0.5) * 2 * range).toFixed(2)}px, 0)`;
    });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  reduced.addEventListener('change', onScroll);
  update();
})();
