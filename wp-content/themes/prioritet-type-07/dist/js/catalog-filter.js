// Каталог (page-templates/page-catalog.php): рабочие фильтры (решение владельца 14.12, вариант «а»).
// Состояние: категории (общая сетка partials/category-grid.php — как на главной: aria-pressed + .is-pressed,
// выбрать можно несколько), «в наличии», шасси (кнопки-переключатели) и диапазоны шкал (общий ползунок
// partials/range-filter.php, подписи и aria-valuetext ведёт leasing-range.js).
// На странице две копии фильтров — секция под категориями и липкая панель (catalog-dock.js); состояние одно:
// одноимённые контролы (data-category, data-chassis, data-filter-stock, шкала data-filter) переключаются вместе,
// «найдено» и сбросы обновляются в обеих копиях.
// Любое изменение сразу применяется к сетке машин (apply: карточки по data-атрибутам, пустые группы, «найдено: N»)
// и уходит событием 'catalog:change' на .catalog-page (detail — состояние ниже). Шкала во всю ширину — не фильтр.
// Сбросы — по макету: «очистить выбранные категории» и «очистить фильтры» неактивны, пока сбрасывать нечего.
(() => {
  const page = document.querySelector('.catalog-page');
  if (!page) return;

  const all = (selector) => Array.from(page.querySelectorAll(selector));
  const tiles = all('.home-categories__grid [data-category]');

  const stocks = all('[data-filter-stock]');
  const chassis = all('[data-chassis]');
  const scales = all('.catalog-filters .range-filter[data-filter]').map((scale) => ({
    name: scale.dataset.filter,
    lower: scale.querySelector('.min-input'),
    upper: scale.querySelector('.max-input'),
  })).filter((scale) => scale.lower && scale.upper);
  const resetsCategories = all('[data-reset="categories"]');
  const resetsFilters = all('[data-reset="filters"]');
  const founds = all('.catalog-filters__found-num');

  // Первая копия каждого контрола (секция на странице) — источник состояния
  const firstBy = (list, key) => list.filter((item, i) => list.findIndex((other) => key(other) === key(item)) === i);
  const tileKeys = firstBy(tiles, (tile) => tile.dataset.category);
  const chassisKeys = firstBy(chassis, (button) => button.dataset.chassis);
  const scaleKeys = firstBy(scales, (scale) => scale.name);

  const pressed = (button) => button.getAttribute('aria-pressed') === 'true';
  const press = (button, on) => {
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('is-pressed', on);
  };
  // Кнопка и её двойники в другой копии
  const twins = (button) => {
    if (button.dataset.category !== undefined) return tiles.filter((t) => t.dataset.category === button.dataset.category);
    if (button.dataset.chassis !== undefined) return chassis.filter((c) => c.dataset.chassis === button.dataset.chassis);
    if (button.hasAttribute('data-filter-stock')) return stocks;
    return [button];
  };
  const narrowed = ({ lower, upper }) => lower.value !== lower.min || upper.value !== upper.max;

  const state = () => ({
    categories: tileKeys.filter(pressed).map((tile) => tile.dataset.category),
    stock: Boolean(stocks[0] && pressed(stocks[0])),
    chassis: chassisKeys.filter(pressed).map((button) => button.dataset.chassis),
    ranges: Object.fromEntries(scaleKeys.filter(narrowed).map((s) => [s.name, [s.lower.valueAsNumber, s.upper.valueAsNumber]])),
  });

  // Карточки машин (.catalog-grid__item): data-category, data-stock, data-chassis, data-<шкала>. Плитка «В наличии»
  // (category 'stock') и переключатель «в наличии» оставляют только машины в наличии; остальные категории — «или».
  // У карточки нет значения шкалы — эта шкала её не скрывает. Группа без видимых карточек скрывается целиком.
  const cards = all('.catalog-grid__item');

  // При повороте или раскрытии телефона сетка и фильтры меняют высоту.
  // Возвращаем именно читаемую машину, а не прежний scrollY.
  let reading = null;
  let width = innerWidth;
  let restoreFrame = 0;
  let sampleFrame = 0;
  const sample = () => {
    sampleFrame = 0;
    if (restoreFrame || innerWidth !== width) return;
    const focus = document.activeElement?.closest('.catalog-grid__item');
    const visible = card => {
      const rect = card.getBoundingClientRect();
      return rect.top < innerHeight * .45 && rect.bottom > innerHeight * .25;
    };
    const card = focus && visible(focus) ? focus : cards.find(visible);
    reading = card ? { card, top: card.getBoundingClientRect().top } : null;
  };
  const queueSample = () => { if (!sampleFrame) sampleFrame = requestAnimationFrame(sample); };
  window.addEventListener('scroll', queueSample, { passive: true });
  window.addEventListener('pageshow', queueSample);
  page.addEventListener('catalog:change', queueSample);
  window.addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    cancelAnimationFrame(restoreFrame);
    restoreFrame = requestAnimationFrame(() => {
      restoreFrame = 0;
      if (reading?.card.getClientRects().length && !document.querySelector('dialog[open]')) {
        const box = reading.card.getBoundingClientRect();
        const y = scrollY + box.top - Math.max(-box.height * .45, Math.min(reading.top, innerHeight * .35));
        if (window.lenis) window.lenis.scrollTo(y, { immediate: true });
        else window.scrollTo({ top: y, behavior: 'instant' });
      }
      queueSample();
    });
  });
  const groups = all('.catalog-group');
  const noun = (n) => {
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return 'машина';
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return 'машины';
    return 'машин';
  };
  const matches = (card, { categories, stock: inStock, chassis: marks, ranges }) => {
    const kinds = categories.filter((id) => id !== 'stock');
    if ((inStock || categories.includes('stock')) && card.dataset.stock !== '1') return false;
    // У карточки может быть несколько категорий (id через пробел, из админки): показываем при общем id с выбранными
    const cardKinds = (card.dataset.category || '').split(/\s+/).filter(Boolean);
    if (kinds.length && !kinds.some((id) => cardKinds.includes(id))) return false;
    if (marks.length && !marks.includes(card.dataset.chassis)) return false;
    return Object.entries(ranges).every(([name, [from, to]]) => {
      const raw = card.dataset[name];
      if (raw === undefined || raw === '') return true;
      const value = Number(raw);
      return value >= from && value <= to;
    });
  };
  const apply = (detail) => {
    let shown = 0;
    cards.forEach((card) => {
      const on = matches(card, detail);
      card.hidden = !on;
      if (on) shown += 1;
    });
    groups.forEach((group) => { group.hidden = !group.querySelector('.catalog-grid__item:not([hidden])'); });
    founds.forEach((found) => { found.textContent = `${shown} ${noun(shown)}`; });
  };

  const emit = () => {
    const detail = state();
    const noCategories = !detail.categories.length;
    const noFilters = !detail.stock && !detail.chassis.length && !Object.keys(detail.ranges).length;
    resetsCategories.forEach((button) => { button.disabled = noCategories; });
    resetsFilters.forEach((button) => { button.disabled = noFilters; });
    apply(detail);
    page.dispatchEvent(new CustomEvent('catalog:change', { detail }));
  };

  [...tiles, ...chassis, ...stocks].forEach((button) => button.addEventListener('click', () => {
    const on = !pressed(button);
    twins(button).forEach((twin) => press(twin, on));
    emit();
  }));

  // Шкала: значение копируется в одноимённую шкалу другой копии (подписи там обновит её 'input')
  const setValue = (input, value) => {
    if (input.value === value) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  scales.forEach((scale) => ['lower', 'upper'].forEach((edge) => scale[edge].addEventListener('input', () => {
    scales.filter((other) => other !== scale && other.name === scale.name)
      .forEach((other) => setValue(other[edge], scale[edge].value));
    emit();
  })));

  // Сбросы: фокус уходит с погасшей кнопки на первую категорию / «в наличии» той же копии, чтобы не потеряться
  const scopeOf = (button) => button.closest('.catalog-dock') || page;
  const inScope = (list, scope) => list.find((item) => scopeOf(item) === scope);
  resetsCategories.forEach((reset) => reset.addEventListener('click', () => {
    tiles.forEach((tile) => press(tile, false));
    inScope(tiles, scopeOf(reset))?.focus();
    emit();
  }));
  resetsFilters.forEach((reset) => reset.addEventListener('click', () => {
    [...stocks, ...chassis].forEach((button) => press(button, false));
    scales.forEach(({ lower, upper }) => {
      setValue(lower, lower.min);
      setValue(upper, upper.max);
    });
    inScope(stocks, scopeOf(reset))?.focus();
    emit();
  }));

  // ?category=<id> (переход со страницы машины, js/machine-cats.js): выбрана только эта категория
  const wanted = new URLSearchParams(window.location.search).get('category');
  if (wanted && tileKeys.some((tile) => tile.dataset.category === wanted)) {
    tiles.forEach((tile) => press(tile, tile.dataset.category === wanted));
  }

  emit();
})();
