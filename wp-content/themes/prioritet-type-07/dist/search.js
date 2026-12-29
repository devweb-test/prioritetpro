// Один диалог поиска. Каталог передаёт подсказки из своей текущей выдачи.
(() => {
  const search = document.querySelector('.home-search');
  if (!search) return;
  // карточки «в наличии» есть только на главной
  const initial = Array.from(document.querySelectorAll('.home-stock__list .home-stock__link'));
  let catalogRequest;
  const catalogURL = new URL('catalog.json', document.currentScript.src);
  const getCatalog = () => catalogRequest ??= fetch(catalogURL).then(response => {
    if (!response.ok) throw new Error('Каталог недоступен');
    return response.json();
  }).catch(error => { catalogRequest = undefined; throw error; });
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const query = search.querySelector('input');
  const local = typeof results !== 'undefined' && typeof results.suggest === 'function' ? results : null;
  const list = search.querySelector('.home-search__results');
  const searchStatus = search.querySelector('.home-search__status');
  const curtain = document.querySelector('.menu-curtain');
  const burger = document.querySelector('[aria-controls="menu-curtain"]');
  const headerSearch = document.querySelector('.header .home-search-toggle');
  let returnTo;
  document.querySelectorAll('.home-search-toggle').forEach(button => {
    button.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      returnTo = button;
      if (curtain?.open) {
        burger.click();
        returnTo = burger;
      }
      returnTo?.focus({ preventScroll: true });
      search.showModal();
      query.focus({ preventScroll: true });
    });
  });
  const closeSearch = () => {
    if (!search.open) return;
    search.close();
    // Вызов из шторки не оставляет нативному диалогу видимой цели возврата.
    for (const control of [returnTo, headerSearch, burger]) {
      if (!control?.getClientRects().length) continue;
      control.focus({ preventScroll: true });
      if (document.activeElement === control) break;
    }
  };
  search.querySelector('.home-search__close').addEventListener('click', closeSearch);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    closeSearch();
  });
  search.addEventListener('cancel', event => {
    event.preventDefault();
    closeSearch();
  });

  const normalize = text => text.toLocaleLowerCase('ru').replace(/[\s.,/‑–—-]+/g, ' ').trim();
  const fromCatalog = async term => {
    const products = new Map(initial.map(card => [card.href, { url: card.href, desc: card.querySelector('.card__type').textContent, model: card.querySelector('.card__name').textContent }]));
    try {
      const catalog = await getCatalog();
      Object.values(catalog.products).forEach(product => products.set(product.url, product));
    } catch { /* The inline stock list remains searchable. */ }
    const normalized = normalize(term);
    return [...products.values()].filter(item => normalize(item.desc + ' ' + item.model).includes(normalized));
  };
  let queryRevision = 0;
  async function update() {
    const revision = ++queryRevision;
    const term = query.value.trim();
    list.replaceChildren();
    searchStatus.textContent = '';
    if (!term || (!local && !normalize(term))) return;
    const matches = local ? local.suggest(term) : await fromCatalog(term);
    if (revision !== queryRevision) return;
    list.replaceChildren(...matches.map(item => {
      const link = el('a', '', item.desc);
      link.href = item.url;
      const row = el('li');
      row.append(link);
      return row;
    }));
    searchStatus.textContent = (local ? 'Найдено моделей: ' : 'Найдено: ') + matches.length;
  }
  query.addEventListener('input', update);
  if (local?.query) {
    query.value = local.query;
    update();
  }
})();
