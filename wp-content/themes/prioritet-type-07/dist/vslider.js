// Вертикальный слайдер (общий компонент: «Миссия», «Вакансии»), механика Moxion /industries/
// (component---src-pages-industries-js, веб-архив 2024-08): смена фото не по таймеру, а вслед за прокруткой.
//   • слайд = один экран прокрутки (высота секции = N × 100vh, сцена закреплена);
//   • прогресс сглаживается: a += (r − a) × 0.1 каждый кадр (поверх Lenis);
//   • входящий слой едет снизу: translateY((1 − r) × 100%), картинка в нём встречно −80 % × (1 − r);
//   • уходящий слой: scale(1 − .2n), картинка scale(1 + .2n) и opacity 1 − n;
//   • текущий слайд (текст плашки, пункт меню) — когда новое фото прошло половину экрана.
// Без JS, в режиме стопки и при reduced-motion — переключение классами без движения (CSS).
(() => {
  // .vslider--stack / --manual — листание задаёт сама страница («Доставка»: delivery-reveal.js, «Машина»:
  // vslider-sticky.js), здесь не трогаем
  const sections = Array.from(document.querySelectorAll('[data-vslider]:not(.vslider--stack, .vslider--manual)'));
  if (!sections.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scene = window.matchMedia('(width >= 40rem) and (height >= 35rem)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const scrollToY = (y) => {
    const lenis = window.lenis || window.__lenis;
    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.scrollTo(y, { immediate: reduce.matches });
    } else {
      window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  };

  const init = (section) => {
    const slides = Array.from(section.querySelectorAll('.vslider__slide'));
    const media = slides.map((el) => el.querySelector('.vslider__media'));
    const copies = Array.from(section.querySelectorAll('.vslider__copy'));
    const items = Array.from(section.querySelectorAll('.vslider__item'));
    const arrow = section.querySelector('.vslider__arrow');
    const stage = section.querySelector('.vslider__stage');
    const panel = section.querySelector('.vslider__panel-wrap--overlay');
    const nav = section.querySelector('.vslider__items');
    const photos = media.map(el => el.querySelector('img'));
    const count = slides.length;
    if (!count) return;

    let current = -1;
    let currentNav = -1;
    let target = 0;      // прогресс по прокрутке, в слайдах: 0 … count − 1
    let eased = 0;       // сглаженный
    let enter = 1;       // въезд секции снизу (для зума первого фото): 0 … 1
    let enterEased = 1;
    let frame = 0;
    let scrub = false;
    let pinned = false;
    let step = 1;
    let cardTop = 0;
    let offset = 0;      // где сцена стоит в секции до закрепления (у --panel-lead плашка выше фото на 302 при 1920)

    const measureOffset = () => {
      if (!stage) return;
      const prev = stage.style.position;
      stage.style.position = 'static';
      offset = stage.getBoundingClientRect().top - section.getBoundingClientRect().top;
      stage.style.position = prev;
    };

    section.classList.add('is-ready');

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = rect.top + offset;   // верх сцены, как если бы она не была закреплена
      target = clamp(-top / step, 0, count - 1);
      enter = clamp((vh - top) / vh, 0, 1);
    };

    const setSlide = (index) => {
      if (index === current) return;
      current = index;
      slides.forEach((el, i) => {
        el.classList.toggle('is-current', i === index);
        el.classList.toggle('is-past', i < index);
      });
      copies.forEach((el, i) => {
        el.classList.toggle('is-current', i === index);
        el.setAttribute('aria-hidden', i === index ? 'false' : 'true');
      });
    };

    const setNav = (index) => {
      if (index === currentNav) return;
      currentNav = index;
      items.forEach((el, i) => {
        el.classList.toggle('is-current', i === index);
        if (i === index) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
    };

    const paint = () => {
      slides.forEach((el, t) => {
        const r = t === 0 ? 1 : clamp(eased - (t - 1), 0, 1);   // въезд слоя t
        const n = clamp(eased - t, 0, 1);                        // уход слоя t под следующий
        const img = media[t];
        if (t === 0) {
          el.style.transform = `scale(${1 - 0.2 * n})`;
          img.style.transform = `scale(${1 + 0.2 * n + 0.2 * (1 - enterEased)})`;
        } else {
          el.style.transform = `translate3d(0, ${(1 - r) * 100}%, 0) scale(${1 - 0.2 * n})`;
          img.style.transform = `translate3d(0, ${-80 * (1 - r)}%, 0) scale(${1 + 0.2 * n})`;
        }
        img.style.opacity = String(1 - n);
      });
    };

    const clear = () => {
      slides.forEach((el, t) => {
        el.style.transform = '';
        media[t].style.transform = '';
        media[t].style.opacity = '';
        el.style.removeProperty('--shade');
        if (photos[t]) photos[t].style.transform = '';
      });
    };

    // Как в фотостопке «Машины», но плашка находится внутри движущегося кадра.
    const paintCards = () => {
      const progress = clamp((cardTop - stage.getBoundingClientRect().top) / step, 0, count - 1);
      const index = Math.round(progress);
      setSlide(index);
      setNav(index);
      if (reduce.matches) return;
      slides.forEach((slide, i) => {
        const cover = clamp(progress - i, 0, 1);
        const enter = clamp(i - progress, 0, 1);
        slide.style.setProperty('--shade', (cover * .85).toFixed(3));
        if (photos[i]) photos[i].style.transform = enter
          ? `translateY(${-7 * enter}%) scale(${1 + .15 * enter})` : '';
      });
    };

    const tick = () => {
      frame = 0;
      if (!pinned) return paintCards();
      measure();
      if (scrub) {
        eased += (target - eased) * 0.1;
        enterEased += (enter - enterEased) * 0.1;
        if (Math.abs(target - eased) < 0.0005) eased = target;
        if (Math.abs(enter - enterEased) < 0.0005) enterEased = enter;
        paint();
      } else {
        eased = target;
        enterEased = enter;
      }
      const index = clamp(Math.ceil(eased + 0.5) - 1, 0, count - 1);
      setSlide(index);
      setNav(index);
      // кадры крутятся, пока сглаживание не догнало прокрутку
      if (scrub && (eased !== target || enterEased !== enter)) frame = requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const mode = () => {
      pinned = scene.matches;
      section.classList.toggle('is-pinned', pinned);
      // Длинная плашка не должна перекрывать подписи навигации.
      if (pinned && panel && nav && panel.offsetTop + panel.offsetHeight + 16 > nav.offsetTop) {
        pinned = false;
        section.classList.remove('is-pinned');
      }
      scrub = pinned && !reduce.matches;
      section.classList.toggle('is-scrub', scrub);
      section.classList.toggle('is-reduced', reduce.matches);
      clear();
      if (!pinned) {
        step = stage.getBoundingClientRect().height / count || 1;
        // Если карточка выше окна, сначала прокручиваем её до конца текста.
        cardTop = Math.min(0, window.innerHeight - step);
        section.style.setProperty('--card-top', cardTop + 'px');
        schedule();
        return;
      }
      section.style.removeProperty('--card-top');
      step = stage.getBoundingClientRect().height || window.innerHeight;
      measureOffset();
      measure();
      eased = target;
      enterEased = enter;
      if (scrub) paint();
      schedule();
    };

    // слайд t стоит целиком, когда секция прокручена на t экранов
    const goTo = (index) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      scrollToY(top + offset + clamp(index, 0, count - 1) * step + 1);
    };

    items.forEach((el, i) => {
      el.addEventListener('click', () => { if (pinned) goTo(i); });
    });

    if (arrow) {
      arrow.addEventListener('click', () => {
        if (!pinned) return;
        if (current < count - 1) goTo(current + 1);
        else scrollToY(section.getBoundingClientRect().bottom + window.scrollY);   // с последнего — к следующей секции
      });
    }

    reduce.addEventListener('change', mode);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', mode);
    document.fonts?.addEventListener('loadingdone', mode);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(mode);
      observer.observe(section);
      if (stage) observer.observe(stage);
    }
    window.Reveal?.keepStage(section, (index) => {
      if (index < 0) return;
      mode();
      eased = target = index;
      setSlide(index);
      setNav(index);
      if (!pinned) return window.scrollY + stage.getBoundingClientRect().top + index * step + 1;
      if (scrub) paint();
      return window.scrollY + section.getBoundingClientRect().top + offset + index * step + 1;
    }, () => current);
    mode();
  };

  sections.forEach(init);
})();
