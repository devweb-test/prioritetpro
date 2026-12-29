// «Машина»: выбор категории из шапки (решение владельца 14.12).
// Кнопка категории (.machine-hero__type) открывает шторку .machine-cats с общей сеткой категорий
// (partials/category-grid.php). Проявление — как у шторки меню (menu-curtain.js): класс --shown, гашение .5 с.
// Категория машины выбрана заранее (aria-pressed на сервере); нажатие на неё закрывает шторку, на другую —
// переход в каталог с одной выбранной категорией: /catalog/?category=<id>#catalog-results (catalog-filter.js).
// Закрытие: крестик, Esc, нажатие по фону вне плит. На время шторки плавная прокрутка (Lenis) стоит.
(() => {
  const dialog = document.getElementById('machine-cats');
  const openers = document.querySelectorAll('button[aria-controls="machine-cats"]');
  const catalog = document.querySelector('.catalog-page');
  const filters = new Map(Array.from(catalog.querySelectorAll('.catalog-categories [data-category]'),
    tile => [tile.dataset.category, tile]));
  let opener;
  if (!dialog || !openers.length || typeof dialog.showModal !== 'function') return;

  const body = dialog.querySelector('.machine-cats__body');
  const closeButton = dialog.querySelector('.machine-cats__close');
  const tiles = [...dialog.querySelectorAll('[data-category]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lenis = () => window.lenis || window.__lenis;

  const open = (button) => {
    if (dialog.open) return;
    opener = button;
    tiles.forEach(tile => {
      const key = tile.dataset.category;
      const on = catalog.hidden ? key === dialog.dataset.current :
        filters.get(key)?.getAttribute('aria-pressed') === 'true';
      tile.setAttribute('aria-pressed', String(on));
      tile.classList.toggle('is-pressed', on);
    });
    lenis()?.stop?.();
    dialog.showModal();
    opener.setAttribute('aria-expanded', 'true');
    dialog.getBoundingClientRect();
    dialog.classList.add('machine-cats--shown');
    (tiles.find((tile) => tile.getAttribute('aria-pressed') === 'true') || tiles[0])?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!dialog.open) return;
    dialog.classList.remove('machine-cats--shown');
    const done = () => { if (dialog.open && !dialog.classList.contains('machine-cats--shown')) dialog.close(); };
    if (reduce.matches) done(); else window.setTimeout(done, 500);
  };
  dialog.addEventListener('close', () => {
    dialog.classList.remove('machine-cats--shown');
    opener.setAttribute('aria-expanded', 'false');
    lenis()?.start?.();
    opener.focus({preventScroll:true});
  });
  openers.forEach(button => {
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const menu = button.closest('.menu-curtain[open]');
      if (!menu) return open(button);
      menu.addEventListener('close', () => open(button), {once:true});
      menu.querySelector('[aria-controls="menu-curtain"]').click();
    });
  });
  closeButton?.addEventListener('click', close);

  // Esc: гасим плавно, а не мгновенным закрытием диалога
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });

  // нажатие по фону (сам диалог, поле вокруг сетки, щели между плитами)
  dialog.addEventListener('click', (event) => {
    if (!event.target.closest('[data-category], .machine-cats__close')) close();
  });

  tiles.forEach((tile) => tile.addEventListener('click', () => {
    if (!dialog.classList.contains('machine-cats--shown')) return;
    if (!catalog.hidden) {
      // Reuse the catalogue's multi-select, URL state and results jump.
      dialog.addEventListener('close', () => {
        filters.get(tile.dataset.category).click();
        catalog.querySelector('.catalog-filters__show').click();
      }, {once:true});
      close();
      return;
    }
    if (tile.getAttribute('aria-pressed') === 'true') { close(); return; }
    tiles.forEach((other) => {
      const on = other === tile;
      other.setAttribute('aria-pressed', String(on));
      other.classList.toggle('is-pressed', on);
    });
    const url = new URL(body?.dataset.catalog || '/catalog/', window.location.href);
    url.searchParams.set('category', tile.dataset.category);
    url.hash = 'catalog-results';
    window.location.assign(url.toString());
  }));
})();
