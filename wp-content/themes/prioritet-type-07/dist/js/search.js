// Окно поиска (из эксперимента home-1920). Enter — штатный WP-поиск, список под полем — подсказки по снимку каталога.
(() => {
  const search = document.querySelector('.home-search');
  if (!search) return;
  // карточки «в наличии» есть только на главной
  const initial = Array.from(document.querySelectorAll('.home-stock__list .home-stock__link'));
  let catalogRequest;
  // Тема: файлы снимка лежат рядом со сборкой, ссылки ведут на текущий сайт.
  const media = new URL('../assets/img/home/', document.currentScript.src);
  const local = url => window.offlinePageURL(new URL(url).pathname);
  const adapt = data => {
    Object.values(data.products).forEach(item => {
      item.url = local(item.url);
      if (item.img) item.img = new URL(item.img.split('/').pop(), media).href;
    });
    return data;
  };
  const getCatalog = () => catalogRequest ??= fetch(new URL('catalog.json', media)).then(response => {
    if (!response.ok) throw new Error('Каталог недоступен');
    return response.json().then(adapt);
  }).catch(error => { catalogRequest = undefined; throw error; });
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const query = search.querySelector('input');
  const results = search.querySelector('.home-search__results');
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
  let queryRevision = 0;
  query.addEventListener('input', async () => {
    const revision = ++queryRevision;
    const term = normalize(query.value);
    results.replaceChildren();
    searchStatus.textContent = '';
    if (!term) return;
    const products = new Map(initial.map(card => [card.href, { url: card.href, desc: card.querySelector('.card__type').textContent, model: card.querySelector('.card__name').textContent }]));
    try {
      const catalog = await getCatalog();
      Object.values(catalog.products).forEach(product => products.set(product.url, product));
    } catch { /* The inline stock list remains searchable. */ }
    if (revision !== queryRevision) return;
    const matches = [...products.values()].filter(item => normalize(`${item.desc} ${item.model}`).includes(term));
    results.replaceChildren(...matches.map(item => {
      const link = el('a', '', item.desc);
      link.href = item.url;
      const row = el('li');
      row.append(link);
      return row;
    }));
    searchStatus.textContent = `Найдено в снимке каталога: ${matches.length}`;
  });
})();
