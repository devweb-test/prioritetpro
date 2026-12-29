// «Машина»: выбор категории из шапки (решение владельца 14.12).
// Кнопка категории (.machine-hero__type) открывает шторку .machine-cats с общей сеткой категорий
// (partials/category-grid.php). Проявление — как у шторки меню (menu-curtain.js): класс --shown, гашение .5 с.
// Категория машины выбрана заранее (aria-pressed на сервере); нажатие на неё закрывает шторку, на другую —
// переход в каталог с одной выбранной категорией: /catalog/?category=<id>#catalog-results (catalog-filter.js).
// Закрытие: крестик, Esc, нажатие по фону вне плит. На время шторки плавная прокрутка (Lenis) стоит.
(() => {
  const dialog = document.getElementById('machine-cats');
  const opener = document.querySelector('.machine-hero__type[aria-controls="machine-cats"]');
  if (!dialog || !opener || typeof dialog.showModal !== 'function') return;

  const body = dialog.querySelector('.machine-cats__body');
  const closeButton = dialog.querySelector('.machine-cats__close');
  const tiles = [...dialog.querySelectorAll('[data-category]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lenis = () => window.lenis || window.__lenis;

  const open = () => {
    if (dialog.open) return;
    lenis()?.stop?.();
    dialog.showModal();
    opener.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('machine-cats--shown')));
    (tiles.find((tile) => tile.getAttribute('aria-pressed') === 'true') || tiles[0])?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!dialog.open) return;
    dialog.classList.remove('machine-cats--shown');
    opener.setAttribute('aria-expanded', 'false');
    const done = () => {
      if (dialog.classList.contains('machine-cats--shown')) return;   // открыли снова, пока гасла
      if (dialog.open) dialog.close();
      lenis()?.start?.();
      opener.focus({ preventScroll: true });
    };
    if (reduce.matches) done(); else window.setTimeout(done, 500);
  };

  // выбранная на сервере категория (aria-pressed) получает и класс общего оформления выбора, как на главной (home.js)
  tiles.forEach((tile) => tile.classList.toggle('is-pressed', tile.getAttribute('aria-pressed') === 'true'));

  opener.setAttribute('aria-expanded', 'false');
  opener.addEventListener('click', open);
  closeButton?.addEventListener('click', close);

  // Esc: гасим плавно, а не мгновенным закрытием диалога
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });

  // нажатие по фону (сам диалог, поле вокруг сетки, щели между плитами)
  dialog.addEventListener('click', (event) => {
    if (!event.target.closest('[data-category], .machine-cats__close')) close();
  });

  tiles.forEach((tile) => tile.addEventListener('click', () => {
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
