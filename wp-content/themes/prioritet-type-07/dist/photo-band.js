// Срез и текст остаются на месте. Движется только слой фото/видео.
// Воспроизведением роликов управляет video-visibility.js.
(() => {
  const items = [...document.querySelectorAll('.photo-band--plate, .photo-band[data-parallax]')]
    .filter(band => !band.closest('.header__body--fixed-media'))
    .map(band => ({
      band,
      layer: band.querySelector('.photo-band__layer'),
      top: band.dataset.parallax === 'top',
    }))
    .filter(item => item.layer);
  if (!items.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  const update = () => {
    frame = 0;
    if (reduce.matches) {
      items.forEach(({ layer }) => layer.style.removeProperty('transform'));
      return;
    }

    const vh = window.innerHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const shifts = [];
    for (const { band, layer, top } of items) {
      const r = band.getBoundingClientRect();
      if (!r.height || r.bottom < -100 || r.top > vh + 100) continue;
      // Ход ограничен реальным запасом кадра. Для полос с min()/calc()
      // этот запас уже рассчитан в CSS по пропорциям изображения.
      const slack = Math.max(0, (layer.getBoundingClientRect().height - r.height) / 2 - 1);
      const cap = parseFloat(getComputedStyle(band).getPropertyValue('--band-parallax')) * rem;
      const range = Number.isFinite(cap) ? Math.min(slack, cap) : slack;
      const progress = top ? -r.top / r.height : (vh - r.top) / (vh + r.height);
      const y = (2 * Math.max(0, Math.min(1, progress)) - 1) * range;
      shifts.push([layer, y.toFixed(2)]);
    }
    for (const [layer, y] of shifts) layer.style.transform = `translate3d(0, ${y}px, 0)`;
  };

  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduce.addEventListener('change', schedule);
  const sizes = new ResizeObserver(schedule);
  items.forEach(({ band }) => sizes.observe(band));
  update();
})();
