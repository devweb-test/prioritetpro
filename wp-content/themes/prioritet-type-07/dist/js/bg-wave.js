// Волна градиента по тёмному фону (components/_bg-wave.scss): общий запуск для всех слоёв .bg-wave.
// Один раз при первом появлении слоя в экране и по событию 'bg-wave:run' на слое (смена марки шасси на «Партнёрах»).
// Код перенесён из partners-reveal.js без изменений порогов. Только ≥1025, при reduced-motion выключено.
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 1024px)');
  const wave = (layer) => {
    if (!layer || still.matches) return;
    const band = document.createElement('i');
    band.addEventListener('animationend', () => band.remove());
    layer.append(band);
  };

  const backgrounds = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    backgrounds.unobserve(entry.target);
    wave(entry.target);
  }), { threshold: .25, rootMargin: '0px 0px -10%' });

  document.querySelectorAll('.bg-wave').forEach((layer) => {
    backgrounds.observe(layer);
    layer.addEventListener('bg-wave:run', () => wave(layer));
  });
})();
