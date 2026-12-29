// Параллакс плашки со срезом (.photo-band[data-parallax], components/_photo-band.scss).
// Слой .photo-band__layer выше плашки на --band-parallax сверху и снизу и едет навстречу прокрутке
// в пределах этого запаса: плашка входит снизу экрана — кадр смещён вверх, уходит сверху — вниз.
// Только ≥1025 и без reduced-motion.
const bands = [...document.querySelectorAll('.photo-band[data-parallax]')];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const wide = window.matchMedia('(min-width: 1025px)');

// Играет ли ролик плашки (вне экрана, reduced-motion) — общий video-visibility.js.

if (bands.length) {
  const items = bands
    .map((band) => ({ band, layer: band.querySelector('.photo-band__layer') }))
    .filter((item) => item.layer);
  let raf = 0;

  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    items.forEach(({ band, layer }) => {
      if (!wide.matches || reduce.matches) { layer.style.transform = ''; return; }
      const r = band.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      // ход = запас слоя с каждой стороны, но не больше --band-parallax (rem → px по корневому шрифту)
      const slack = Math.max(0, (layer.offsetHeight - band.offsetHeight) / 2);
      const cap = parseFloat(getComputedStyle(band).getPropertyValue('--band-parallax'))
        * parseFloat(getComputedStyle(document.documentElement).fontSize);
      // --backdrop — фон секции: слой может быть меньше секции (под ним её фон), ход = --band-parallax
      const range = band.classList.contains('photo-band--backdrop') && Number.isFinite(cap) ? cap
        : Number.isFinite(cap) ? Math.min(slack, cap) : slack;
      // data-parallax="top" — плашка в самом верху страницы (шапка «Каталога»): ход считается не от прохода через
      // экран, а от ухода плашки вверх — весь запас (−range → +range) отрабатывается за её высоту прокрутки.
      // Обычный режим на первом экране успевает пройти лишь ~40 % хода.
      const progress = band.dataset.parallax === 'top'
        ? Math.min(1, Math.max(0, -r.top / r.height))
        : Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      layer.style.transform = `translate3d(0, ${((progress - 0.5) * 2 * range).toFixed(2)}px, 0)`;
    });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  reduce.addEventListener('change', onScroll);
  wide.addEventListener('change', onScroll);
  update();
}
