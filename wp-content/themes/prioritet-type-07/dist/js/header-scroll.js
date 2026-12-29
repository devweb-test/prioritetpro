(() => {
  const header = document.querySelector('.site-logo + .header');
  if (!header) return;
  const bar = header.querySelector('.header__topbar');
  let previous = window.scrollY;
  const syncControls = () => {
    if (bar) bar.inert = header.classList.contains('header--scrolled') && !header.classList.contains('header--fixed');
  };
  const scrolled = (y) => {
    header.classList.toggle('header--scrolled', y > 0);
    document.body.classList.toggle('page-scrolled', y > 0);
  };
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    scrolled(y);
    if (y > 0 && header.closest('dialog[open]')) {
      previous = y;
      return;
    }
    if (y === 0 || (y > previous && y > 50 && !bar?.contains(document.activeElement))) {
      header.classList.remove('header--fixed');
    } else if (y > 0 && y < previous) {
      header.classList.add('header--fixed');
    }
    previous = y;
    syncControls();
  }, { passive: true });
  window.addEventListener('pageshow', () => {
    previous = window.scrollY;
    scrolled(previous);
    header.classList.toggle('header--fixed', previous > 0);
    syncControls();
  });
})();
