// «Доставка и оплата»: слайдер способов доставки (стопка), линия иконок, появление секций.
//
// Слайдер — общая разметка vslider (partials/vslider.php) с модификатором --stack; общий vslider.js его пропускает.
// Листание «открытием» (решение владельца 12.12): сцена высотой слайда закреплена у верха окна (CSS), текущий
// слайд уезжает вверх ровно с прокруткой и открывает следующий, который лежит под ним. Полос и стрелки нет.
// Всё считается прямо от положения прокрутки, без своего сглаживания (плавность даёт Lenis):
//   • уезжающий слайд (n: 0 → 1): сдвиг −100 % × n, картинка уходит быстрее (−15 % × n), без масштаба (решение владельца 12.12);
//   • открываемый (v: 0 → 1): выходит из затемнения (#030507, .85 → 0), картинка подрастает 0.9 → 1;
//   • текущий слайд — какой открыт больше чем наполовину.
// При reduced-motion остаётся только сдвиг слайдов (это прокрутка, а не эффект).
// На всех ширинах CSS определяет высоту кадра. Без JS кадры идут подряд.
//
// Линия способов (.delivery-steps): активная иконка = текущий слайд; клик по иконке ведёт к своему слайду.
// Появление: скрипт только отмечает группы, вошедшие в экран (.is-shown, один раз; пороги как у «Гарантии»);
// движение и задержки — в pages/_delivery.scss. Группы размечены атрибутом data-reveal, карточки банков — по классу.
(() => {
  const page = document.querySelector('.delivery-page');
  if (!page) return;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const scrollToY = (y) => {
    const lenis = window.lenis || window.__lenis;
    if (lenis && typeof lenis.scrollTo === 'function') lenis.scrollTo(y, { immediate: reduce.matches });
    else window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
  };

  // ---------- слайдер стопкой ----------
  const slider = page.querySelector('.vslider--stack');
  let goTo = () => {};
  if (slider) {
    const slides = [...slider.querySelectorAll('.vslider__slide')];
    const media = slides.map((el) => el.querySelector('.vslider__media'));
    const items = [...slider.querySelectorAll('.vslider__item')];
    const arrow = slider.querySelector('.vslider__arrow');
    const stage = slider.querySelector('.vslider__stage');
    const count = slides.length;

    let start = 0;       // верх секции в документе: с него сцена закреплена
    let step = 0;        // высота слайда = ход прокрутки на один слайд
    let current = -1;
    let frame = 0;
    let scrub = false;
    let stacked = false;

    const layout = () => {
      start = slider.getBoundingClientRect().top + window.scrollY;
      step = stage.getBoundingClientRect().height || 1;
    };

    const progress = (sy) => clamp((sy - start) / step, 0, count - 1);

    const setSlide = (index) => {
      if (index === current) return;
      current = index;
      slides.forEach((el, i) => {
        el.classList.toggle('is-current', i === index);
        el.classList.toggle('is-past', i < index);
      });
      items.forEach((el, i) => {
        el.classList.toggle('is-current', i === index);
        if (i === index) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      });
    };

    // Вариант «наезд» (.vslider--over, для сравнения — в превью ?z=over): прежний Z-порядок, новый слайд сверху.
    // Новый въезжает снизу поверх текущего (+100 % → 0), картинка в нём проявляется сдвигом −15 % → 0 и подрастает
    // 0.9 → 1 (решение владельца 12.12); текущий стоит и гаснет (.85) без масштаба; тень от верхнего края нового.
    // ?z=shrink — тот же «наезд», но картинка нового слайда на появлении уменьшается 1.1 → 1, а не растёт 0.9 → 1
    const zParam = new URLSearchParams(window.location.search).get('z');
    if (zParam === 'over' || zParam === 'shrink') slider.classList.add('vslider--over');
    const zoomFrom = zParam === 'shrink' ? 1.1 : 0.9;
    const over = () => slider.classList.contains('vslider--over');

    const paint = (sy) => {
      const p = progress(sy);
      slides.forEach((el, t) => {
        const n = clamp(p - t, 0, 1);                        // уход слайда t
        const v = t === 0 ? 1 : clamp(p - (t - 1), 0, 1);    // приход слайда t
        if (over()) {
          el.style.transform = v < 1 ? `translate3d(0, ${(100 * (1 - v)).toFixed(3)}%, 0)` : '';
          if (!scrub) return;
          el.style.setProperty('--shade', (0.85 * n).toFixed(3));
          media[t].style.transform = `translate3d(0, ${(-15 * (1 - v)).toFixed(3)}%, 0) scale(${(zoomFrom + (1 - zoomFrom) * v).toFixed(4)})`;
          return;
        }
        el.style.transform = n ? `translate3d(0, ${(-100 * n).toFixed(3)}%, 0)` : '';
        if (!scrub) return;
        el.style.setProperty('--shade', (0.85 * (1 - v)).toFixed(3));
        media[t].style.transform = `translate3d(0, ${(-15 * n).toFixed(3)}%, 0) scale(${(0.9 + 0.1 * v).toFixed(4)})`;
      });
    };

    const clear = () => slides.forEach((el, t) => {
      el.style.removeProperty('--shade');
      media[t].style.transform = '';
    });

    const tick = () => {
      frame = 0;
      const sy = window.scrollY;
      if (stacked) {
        paint(sy);
        setSlide(Math.round(progress(sy)));
      } else {
        setSlide(window.Reveal?.flowIndex(slides) ?? 0);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };

    const mode = () => {
      // Источник режима — сама сцена. Это работает и при переключении CSS на стенде.
      stacked = getComputedStyle(stage).position === 'sticky';
      scrub = stacked && !reduce.matches;
      slider.classList.toggle('is-scrub', scrub);
      slider.classList.toggle('is-reduced', reduce.matches);
      // При обычном ресайзе текущий сдвиг фото сохраняется до следующего кадра.
      if (!scrub) clear();
      if (!stacked) slides.forEach((el) => { el.style.transform = ''; });
      layout();
      schedule();
    };

    const destination = index => stacked
      ? start + index * step + 1
      : window.scrollY + slides[index].getBoundingClientRect().top;

    goTo = (i) => {
      const index = clamp(i, 0, count - 1);
      layout();
      scrollToY(destination(index));
    };

    items.forEach((el, i) => el.addEventListener('click', () => goTo(i)));
    if (arrow) {
      arrow.addEventListener('click', () => {
        if (current < count - 1) goTo(current + 1);
        else scrollToY(slider.getBoundingClientRect().bottom + window.scrollY);   // с последнего — к следующей секции
      });
    }

    slider.classList.add('is-ready');
    reduce.addEventListener?.('change', mode);
    new ResizeObserver(mode).observe(stage);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => { layout(); schedule(); });
    window.addEventListener('load', () => { layout(); schedule(); });   // картинки и шрифты сдвигают верх сцены
    window.Reveal?.keepStage(slider, (index) => {
      if (index < 0) return;
      layout();
      setSlide(index);
      return destination(index);
    }, () => current);
    mode();
  }

  // ---------- линия способов ↔ слайдер ----------
  // «Сервис»: слайдер не стопка «Доставки», а общий --sticky («Машина», js/vslider-sticky.js) — он сам ставит
  // .is-current; слайд i у верха окна, когда прокрутка ушла от верха слайдера на i высот слайда.
  const sticky = slider ? null : page.querySelector('.vslider--sticky');
  if (sticky) {
    goTo = (i) => {
      const slides = sticky.querySelectorAll('.vslider__slide');
      const index = clamp(i, 0, slides.length - 1);
      const top = sticky.getBoundingClientRect().top + window.scrollY;
      // У закреплённого кадра координата уже равна нулю, в том числе при ходе назад.
      const offset = [...slides].slice(0, index).reduce((sum, slide) => sum + slide.getBoundingClientRect().height, 0);
      scrollToY(top + offset + 1);
    };
  }
  const linked = slider || sticky;
  const line = page.querySelector('.delivery-steps');
  if (line && linked) {
    const items = [...line.querySelectorAll('.delivery-steps__item')];
    const slides = [...linked.querySelectorAll('.vslider__slide')];
    let active = -1;
    const sync = () => {
      const index = slides.findIndex((slide) => slide.classList.contains('is-current'));
      if (index < 0 || index === active) return;
      active = index;
      items.forEach((item) => {
        const on = Number(item.dataset.slide) === index;
        item.classList.toggle('is-active', on);
        if (on) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current');
      });
    };
    new MutationObserver(sync).observe(linked, { subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();

    items.forEach((item) => item.querySelector('.delivery-steps__btn')?.addEventListener('click', () => {
      goTo(Number(item.dataset.slide));
    }));
  }

  // ---------- появление (общий reveal-core.js) ----------

  const blocks = {
    '.delivery-page .delivery-intro': '[data-reveal]',
    '.delivery-page .delivery-info': '[data-reveal]',
    '.delivery-page .delivery-requisites': '[data-reveal], .banks__item',
  };

  Reveal.blocks(blocks);
})();
