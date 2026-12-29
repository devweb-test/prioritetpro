const footer = document.querySelector('.footer');
const bg = footer && footer.querySelector('.footer__bg-img');

if (footer && bg) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let trackWindow = false;
  const update = () => {
    raf = 0;
    const r = footer.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.top > vh) return;
    let shift;
    if (trackWindow) {
      // В длинном подвале фото следует за окном. Высота аккордеона в расчёт не входит.
      const travel = Math.max(0, -r.top);
      shift = Math.max(travel * .84, travel + vh - bg.offsetHeight);
    } else {
      const progress = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      shift = (progress - 0.5) * 300;   // ±150 — запас десктопного слоя
    }
    bg.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
  };
  const onScroll = () => { if (!reduced.matches && !raf) raf = requestAnimationFrame(update); };
  const syncMotion = () => {
    trackWindow = getComputedStyle(bg).getPropertyValue('--footer-track') === '1';
    if (reduced.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      bg.style.removeProperty('transform');
    } else {
      onScroll();
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', syncMotion);
  reduced.addEventListener('change', syncMotion);
  syncMotion();
}
