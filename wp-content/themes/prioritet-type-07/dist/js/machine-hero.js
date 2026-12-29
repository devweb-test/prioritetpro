// «Машина»: параллакс шапки при прокрутке (решение владельца 14.12). Скрипт только пишет --hero-y = scrollY
// (px, без единиц) на .machine-hero, пока шапка в зоне видимости; скорости слоёв — в pages/_machine.scss.
// При reduced-motion переменная не нужна (стили там её не читают) — не пишем.
(() => {
  const hero = document.querySelector('.machine-hero');
  if (!hero) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const tick = () => {
    frame = 0;
    if (reduce.matches) { hero.style.removeProperty('--hero-y'); return; }
    const limit = hero.offsetHeight + window.innerHeight;   // дальше шапки не видно — не двигаем
    hero.style.setProperty('--hero-y', Math.min(window.scrollY, limit).toFixed(1));
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduce.addEventListener('change', schedule);
  tick();
})();
