// Появление блоков главной: hero (заголовок и подпись), вступление «О компании», промо-блоки,
// категории (рядами), «В наличии», «Руководство» и мозаика плашек (рядами), карьерный блок.
// Механика как в leasing-reveal.js / guarantee-reveal.js: скрипт только отмечает группы [data-reveal],
// вошедшие в экран (.is-shown, один раз, затем unobserve) — повтора при прокрутке вверх-вниз нет.
// Движение и задержки — в pages/_home.scss (подъём 2rem за 1 с, та же кривая, шаг .1 с как у «Партнёров»).
// Параллакс hero — слои (видео, дымка, машина, трава, затемнение снизу, заголовок) уходят вверх с разной скоростью (data-hero-depth);
// при scrollY = 0 сдвиг 0, поэтому вид без прокрутки совпадает с видом без анимации.
// Появление блоков — только от 1025 px; параллакс и закрепление hero — на всех ширинах (≤1024 сцена в --u, pages/_home.scss).
// При prefers-reduced-motion CSS оставляет блоки видимыми; наблюдение сохраняется для смены режима.
// Шапка, префутер, «Смотрите далее», волна плашек (bg-wave.js), кнопки, подвал — общие скрипты.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  if (!Reveal.supported) return;
  const wide = window.matchMedia('(min-width: 1025px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let measureTiles = () => {};

  const page = document.querySelector('.home-page');
  if (!page) return;
  setupReveal();
  function setupReveal() {
    // Ряд (data-reveal-row) появляется целиком, как только в экран вошла любая его плашка:
    // крайняя плашка, видная лишь частью, не остаётся скрытой.
    // Пороги по умолчанию (общий reveal-core.js), те же, что у «Лизинга».
    const rowOf = (item) => {
      const row = item.dataset.revealRow;
      return row ? page.querySelectorAll(`[data-reveal-row="${row}"]`) : item;
    };

    // hero — первый экран: появляется сразу при загрузке (подпись на высоком окне лежит в нижних 10 % и иначе ждала бы прокрутки)
    page.querySelectorAll('.home-hero [data-reveal]').forEach((item) => item.classList.add('is-shown'));
    page.querySelectorAll('[data-reveal]:not(.home-category):not(.home-hero [data-reveal])')
      .forEach((group) => Reveal.observe(group, { group: rowOf(group) }));

    // Категории до появления сдвинуты за правый край экрана — наблюдаем саму сетку (она на месте), не карточки.
    // Мозаика плашек: каждая прилетает по лучу от левой верхней плашки (её центр — начало координат).
    // Старт — место + 0.6 × вектор от «О нас»; длительность растёт с расстоянием, плюс свой разброс у каждой,
    // поэтому скорости разные. Ближние к «О нас» — выше по слоям. Запуск — когда мозаика вошла в экран.
    const mosaic = page.querySelector('[data-reveal-tiles]');
    if (mosaic) {
      const tiles = Array.from(mosaic.querySelectorAll('.plate--tile'));
      // Плитки имеют общего offsetParent; не учитываем transform предыдущего запуска.
      const centre = el => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2];
      measureTiles = () => {
        if (!wide.matches || reduce.matches || !tiles.length || mosaic.classList.contains('is-shown')) return;
        const [ox, oy] = centre(tiles[0]);
        const vectors = tiles.map((tile) => { const [x, y] = centre(tile); return [x - ox, y - oy]; });
        const far = Math.max(...vectors.map(([dx, dy]) => Math.hypot(dx, dy))) || 1;
        tiles.forEach((tile, i) => {
          const [dx, dy] = vectors[i];
          const d = Math.hypot(dx, dy) / far;
          tile.style.setProperty('--tile-fx', `${(dx * .6).toFixed(1)}px`);
          tile.style.setProperty('--tile-fy', `${(dy * .6).toFixed(1)}px`);
          tile.style.setProperty('--tile-dur', `${(.9 + d * .7 + ((i * 7) % 5) * .08).toFixed(2)}s`);
          tile.style.setProperty('--tile-z', String(20 - Math.round(d * 10)));
        });
      };
      measureTiles();
      Reveal.observe(mosaic, { threshold: 0, rootMargin: '0px' });
    }

    const grid = page.querySelector('.home-categories__grid');
    if (grid) {
      Reveal.observe(grid, { threshold: .2, group: grid.querySelectorAll('.home-category[data-reveal]') });
    }
    page.classList.add('is-reveal-ready');
  }

  // Параллакс hero: hero закреплён (sticky), контент наезжает со скоростью прокрутки (1), слои hero уходят вверх
  // медленнее — каждый на свою долю (data-hero-depth): чем ближе к зрителю, тем быстрее. Вверх со скоростью < 1 слой
  // никогда не обгоняет край наезжающего контента, поэтому снизу ничего не оголяется.
  const hero = page.querySelector('.home-hero');
  if (!hero) return;
  // ≤1024 hero низкий (523 кадра): надпись и подпись едут вместе с землёй (data-hero-depth-sm), а не догоняют машину
  const depthOf = (el) => parseFloat((!wide.matches && el.dataset.heroDepthSm) || el.dataset.heroDepth) || 0;
  let layers = [];
  const readLayers = () => { layers = [...hero.querySelectorAll('[data-hero-depth]')].map((el) => [el, depthOf(el)]); };
  readLayers();
  wide.addEventListener('change', readLayers);
  // вуаль за надписью выезжает снизу быстрее контента (data-hero-rise > 1), её ход не ограничиваем
  const risers = [...hero.querySelectorAll('[data-hero-rise]')].map((el) => [el, parseFloat(el.dataset.heroRise) || 0]);
  // ≥1025 — «отъезд + спуск» (выбор владельца 11.12): камера отходит и опускается вместе с прокруткой, всё уходит
  // вверх, ближнее быстрее: белый слой со срезом — самый ближний план (1), надпись и подпись .7 (надпись уменьшается
  // до .85 и гаснет к 25 % хода, подпись — к 12 %, чтобы белый край не резал полупрозрачные буквы), машина с землёй .4
  // и 1 → .95 от нижнего края (отъезд, колёса в траве), лес .12 без масштаба (иначе оголяются края кадра).
  // ≤1024 — послойный параллакс по data-hero-depth / data-hero-depth-sm (ниже). p — доля пройденной высоты hero.
  const part = (s) => hero.querySelector(s);
  const D = { video: part('.home-hero__layer'), stage: part('.home-hero__stage'), title: part('.home-hero__title'), model: part('.home-hero__model') };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const syncMode = () => {
    hero.classList.toggle('home-hero--descend', wide.matches && !reduce.matches);
    [...new Set([...layers.concat(risers).map(([el]) => el), ...Object.values(D)])].forEach(el => {
      ['translate', 'scale', 'opacity'].forEach(prop => el.style.removeProperty(prop));
    });
    measureTiles();
  };
  syncMode();
  wide.addEventListener('change', syncMode);
  const runDescend = (scrolled) => {
    const p = scrolled / hero.offsetHeight;
    D.video.style.cssText = `translate: 0 ${(-.12 * scrolled).toFixed(1)}px`;
    D.stage.style.cssText = `translate: 0 ${(-.4 * scrolled).toFixed(1)}px; scale: ${(1 - .05 * p).toFixed(4)}`;
    D.title.style.cssText = p ? `translate: 0 ${(-.7 * scrolled).toFixed(1)}px; scale: ${(1 - .15 * clamp01(p / .25)).toFixed(4)}; opacity: ${(1 - clamp01(p / .25)).toFixed(3)}` : '';
    D.model.style.cssText = p ? `translate: 0 ${(-.7 * scrolled).toFixed(1)}px; opacity: ${(1 - clamp01(p / .12)).toFixed(3)}` : '';
  };
  let raf = 0;
  const update = () => {
    raf = 0;
    const scrolled = Math.max(0, -page.getBoundingClientRect().top);
    const covered = scrolled >= hero.offsetHeight;
    if (covered !== hero.classList.contains('is-covered')) {
      hero.classList.toggle('is-covered', covered);
      hero.dispatchEvent(new CustomEvent('hero:cover', { bubbles: true }));   // home.js ставит видео на паузу
    }
    if (covered || reduce.matches) return;
    if (wide.matches) { runDescend(scrolled); return; }
    layers.forEach(([el, depth]) => {
      const y = Math.min(.95, depth) * scrolled;
      el.style.translate = y ? `0 ${(-y).toFixed(2)}px` : '';
    });
    risers.forEach(([el, speed]) => { el.style.translate = scrolled ? `0 ${(-speed * scrolled).toFixed(2)}px` : ''; });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  const refresh = () => { syncMode(); onScroll(); };
  reduce.addEventListener('change', refresh);
  window.addEventListener('resize', () => { measureTiles(); onScroll(); });
  update();
})();
