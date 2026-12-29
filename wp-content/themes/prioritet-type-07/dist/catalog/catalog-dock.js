(() => {
  const dock = document.querySelector('[data-catalog-dock]');
  const filters = document.querySelector('.catalog-filters:not(.catalog-filters--dock)');
  if (!dock || !filters) return;

  const header = document.querySelector('.header');
  const toggles = Array.from(dock.querySelectorAll('[data-dock-toggle]'));
  const more = Array.from(dock.querySelectorAll('[data-dock-more]'));
  const source = filters.querySelector('.catalog-filters__actions');
  const results = document.getElementById('catalog-results');
  const bar = dock.querySelector('.catalog-dock__bar');
  let docked = false;
  let open = false;
  let raf = 0;
  let lastTop = -1;
  let followUntil = 0;

  const headerBottom = () => {
    if (!header) return 0;
    return Math.max(0, Math.round(header.getBoundingClientRect().bottom));
  };

  // раскрытая панель: «фильтры» становится «Показать» (стрелка вниз, как у кнопки фильтров страницы)
  const label = (button, isOpen) => {
    const span = button.querySelector('span');
    if (span) span.textContent = isOpen ? 'Показать' : 'фильтры';
    button.classList.toggle('btn-slant--filter', !isOpen);
    button.classList.toggle('btn-slant--down', isOpen);
  };

  const render = () => {
    dock.classList.toggle('is-docked', docked);
    dock.classList.toggle('is-open', docked && open);
    dock.inert = !docked;
    more.forEach((el) => { el.inert = !(docked && open); });
    toggles.forEach((button) => {
      button.setAttribute('aria-expanded', String(docked && open));
      label(button, docked && open);
    });
  };

  // «Показать»: панель уезжает, страница — к началу сетки машин (как «Показать» у фильтров страницы)
  const showResults = () => {
    const target = results;
    if (window.lenis) window.lenis.scrollTo(target, { offset: -parseFloat(getComputedStyle(target).scrollMarginTop) });
    else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  let lastActions = -1;
  const update = () => {
    raf = 0;
    // высота ряда кнопок (две строки на узких) — высота свёрнутой полосы
    const rowH = bar.offsetHeight;
    if (rowH && rowH !== lastActions) {
      dock.parentElement.style.setProperty('--dock-actions-h', `${rowH}px`);
      lastActions = rowH;
    }
    const top = headerBottom();
    results.style.setProperty('--catalog-header', (header?.offsetHeight || 0) + 'px');
    if (top !== lastTop) {
      dock.style.setProperty('--dock-top', `${top}px`);
      lastTop = top;
    }
    if (performance.now() < followUntil) raf = requestAnimationFrame(update);
    // После «Показать» под кнопками остаётся пустое поле секции.
    const next = !!filters.getClientRects().length && (open || source.getBoundingClientRect().top <= top || results.getBoundingClientRect().top <= rowH + (header?.offsetHeight || 0) + 1);
    if (next !== docked) {
      docked = next;
      if (!docked) open = false;
      render();
    }
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  const follow = () => {
    followUntil = performance.now() + 800;
    schedule();
  };

  const setOpen = (value) => {
    if (open === value) return;
    open = value;
    render();
    if (!open) schedule();   // после закрытия — снова по положению фильтров страницы
  };

  toggles.forEach((button) => button.addEventListener('click', () => {
    if (!open) { setOpen(true); return; }
    setOpen(false);
    showResults();
  }));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false);
    if (docked) toggles[0]?.focus();
  });
  // клик мимо раскрытой панели только закрывает её — по карточке под ней не переходим
  document.addEventListener('click', (event) => {
    if (!open || dock.contains(event.target)) return;
    if (header && header.contains(event.target)) { setOpen(false); return; }   // шапка сайта работает как обычно
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  }, true);

  if (header) {
    new MutationObserver(follow).observe(header, { attributes: true, attributeFilter: ['class', 'style'] });
    header.addEventListener('transitionend', schedule);
  }
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', schedule);
  const resize = new ResizeObserver(schedule);
  resize.observe(bar);
  resize.observe(filters);
  render();
  update();
})();
