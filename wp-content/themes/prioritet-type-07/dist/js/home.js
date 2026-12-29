// Главная: выбор категорий, плашка «N машин подходит», карусель «В наличии на складе», видео.
// Выбор категорий техники в карусель не подставляет (пометка владельца): карусель всегда показывает
// машины в наличии, а под сеткой категорий появляется плашка с числом подходящих машин и кнопкой «Показать».
// Число пересчитывается при каждом изменении набора; источник — снимок каталога catalog.json.
// «Показать» ведёт на /catalog/: маршрута каталога с фильтрами пока нет (см. qa/home-audit.md).
(() => {
  const page = document.querySelector('.home-page');
  if (!page) return;

  const filters = Array.from(page.querySelectorAll('[data-category]'));
  const selected = new Set(filters.filter((f) => f.getAttribute('aria-pressed') === 'true').map((f) => f.dataset.category));
  const match = page.querySelector('.home-match');
  const matchNum = match && match.querySelector('.home-match__num');
  const matchNoun = match && match.querySelector('.home-match__noun');
  let catalogRequest;
  const media = new URL('../assets/img/home/', document.currentScript.src);
  const getCatalog = () => catalogRequest ??= fetch(new URL('catalog.json', media)).then((response) => {
    if (!response.ok) throw new Error('Каталог недоступен');
    return response.json();
  }).catch((error) => { catalogRequest = undefined; throw error; });

  // 1 машина подходит · 2 машины подходят · 5 машин подходит
  const noun = (n) => {
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return 'машина подходит';
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return 'машины подходят';
    return 'машин подходит';
  };

  let revision = 0;
  const recount = async () => {
    if (!match) return;
    const current = ++revision;
    if (!selected.size) { match.hidden = true; return; }
    const availableOnly = selected.has('stock');
    const categories = [...selected].filter((key) => key !== 'stock');
    try {
      const catalog = await getCatalog();
      const urls = categories.length
        ? [...new Set(categories.flatMap((key) => catalog.categories[key] || []))]
        : Object.keys(catalog.products);
      const count = urls.map((url) => catalog.products[url]).filter((item) => item && (!availableOnly || item.stock)).length;
      if (current !== revision) return;
      matchNum.textContent = String(count);
      matchNoun.textContent = noun(count);
      match.hidden = false;
      // подъём при первом появлении — один раз (pages/_home.scss, .home-match.is-rising)
      if (!match.dataset.shown) {
        match.dataset.shown = '1';
        match.classList.add('is-rising');
        const plate = match.querySelector('.home-match__plate');
        const done = (e) => { if (e.target !== plate) return; match.classList.remove('is-rising'); plate.removeEventListener('animationend', done); };
        plate.addEventListener('animationend', done);
      }
    } catch {
      if (current === revision) match.hidden = true;
    }
  };

  filters.forEach((filter) => filter.addEventListener('click', () => {
    const id = filter.dataset.category;
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    filter.setAttribute('aria-pressed', String(selected.has(id)));
    filter.classList.toggle('is-pressed', selected.has(id));
    recount();
  }));

  // Лента «В наличии на складе»: стрелок нет (в макете их нет) — листание прокруткой, клавишами и перетаскиванием.
  const track = page.querySelector('.home-stock__list');
  const mediaPreference = matchMedia('(prefers-reduced-motion: reduce)');
  if (track) {
    const cards = () => [...track.querySelectorAll('.home-stock__link')];
    const slide = (direction) => {
      const [first, second] = cards();
      if (!second) return;
      const stride = second.offsetLeft - first.offsetLeft;
      const x = track.scrollLeft;
      const limit = track.scrollWidth - track.clientWidth;
      const index = direction < 0 ? Math.ceil((x - 1) / stride) - 1 : Math.floor((x + 1) / stride) + 1;
      track.scrollTo({ left: Math.max(0, Math.min(limit, index * stride)), behavior: mediaPreference.matches ? 'instant' : 'smooth' });
    };
    track.addEventListener('keydown', (e) => {
      if (e.target !== track || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Home' || e.key === 'End') track.scrollLeft = e.key === 'Home' ? 0 : track.scrollWidth;
      else slide(e.key === 'ArrowRight' ? 1 : -1);
    });
    // Перетаскивание мышью (палец и трекпад листают нативно). Во время хода snap выключен, после отпускания —
    // инерция по скорости последних движений и мягкий доезд к ближайшей карточке; клик после хода > 5 px гасится.
    const snapTo = (x) => {
      const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      const limit = track.scrollWidth - track.clientWidth;
      const points = cards().map((c) => c.offsetLeft - pad).concat(limit);
      const target = points.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), 0);
      return Math.max(0, Math.min(limit, target));
    };
    let drag = null;
    let moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, left: track.scrollLeft, t: e.timeStamp, v: 0, captured: false };
      moved = false;
    });
    track.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 5) return;
      if (!drag.captured) { track.setPointerCapture(e.pointerId); track.classList.add('is-dragging'); drag.captured = true; }
      moved = true;
      const prev = track.scrollLeft;
      track.scrollLeft = drag.left - dx;
      const dt = Math.max(1, e.timeStamp - drag.t);
      drag.v = .8 * ((track.scrollLeft - prev) / dt) + .2 * drag.v;   // px/мс, сглажено
      drag.t = e.timeStamp;
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { v, captured } = drag;
      drag = null;
      if (!captured) return;
      track.classList.remove('is-dragging');
      const glide = mediaPreference.matches ? 0 : v * 260;          // инерция
      const target = snapTo(track.scrollLeft + glide);
      track.style.scrollSnapType = 'none';                           // доезд без конфликта со snap
      track.scrollTo({ left: target, behavior: mediaPreference.matches ? 'instant' : 'smooth' });
      const restore = () => { track.style.scrollSnapType = ''; };
      if ('onscrollend' in window && !mediaPreference.matches) track.addEventListener('scrollend', restore, { once: true });
      else setTimeout(restore, 600);
    };
    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', (e) => e.preventDefault());

  }

  // Видео: играют только видимые; reduced-motion — на паузе. Кнопки остановки нет (решение владельца 10.12).
  const videos = Array.from(page.querySelectorAll('video'));
  const visible = new Set();
  let paused = mediaPreference.matches;
  function syncVideos() {
    videos.forEach((video) => {
      if (paused || !visible.has(video) || document.hidden || video.closest('.is-covered')) video.pause();
      else video.play().catch(() => {});
    });
  }
  mediaPreference.addEventListener('change', () => { paused = mediaPreference.matches; syncVideos(); });
  document.addEventListener('visibilitychange', syncVideos);
  page.addEventListener('hero:cover', syncVideos);   // закреплённый hero закрыт контентом (home-reveal.js)
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
    syncVideos();
  }, { threshold: 0.1 });
  videos.forEach((video) => observer.observe(video));
  syncVideos();
})();
