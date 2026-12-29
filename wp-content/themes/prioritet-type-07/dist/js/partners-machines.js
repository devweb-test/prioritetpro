// Машины «Стратегического партнёрства»: камера поворачивается вокруг правой машины. Она стоит, остальные три
// едут справа налево на свои места, дальние быстрее ближних.
// Ход идёт по времени с затуханием: один раз, когда ряд появился в экране, и при каждой смене марки шасси
// (событие chassis:change). От прокрутки не зависит и назад не проигрывается: при смене ряд сразу встаёт в начало хода.
// Скрипт пишет --machines-away: 1 — начало хода, 0 — композиция макета.
// Дистанция каждой машины (--machine-shift) задана в pages/_partners.scss. Без JS — сразу макет;
// при reduced-motion и на ≤1024 набор машин меняется без движения.
(() => {
  const root = document.querySelector('.partners-strategic');
  const row = root && root.querySelector('.partners-strategic__machines');
  if (!row) return;

  const DURATION = 1800;  // ход камеры, мс
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 1025px)');
  const images = [...row.querySelectorAll('img')];

  const ease = (t) => 1 - (1 - t) ** 4;      // быстрый старт, долгое затухание
  const setAway = (value) => row.style.setProperty('--machines-away', value.toFixed(4));

  let run = 0;            // номер хода: новый отменяет предыдущий
  const play = () => {
    if (reduced.matches || !desktop.matches) { ++run; setAway(0); return; }
    const id = ++run;
    let start = 0;
    const step = (now) => {
      if (id !== run) return;
      start = start || now;
      const t = Math.min(1, (now - start) / DURATION);
      setAway(1 - ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    setAway(1);
    requestAnimationFrame(step);
  };

  // ---------- Появление в экране ----------
  if (!reduced.matches && desktop.matches) {
    setAway(1);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!run) play();   // если марку уже сменили, ход запускает смена
    }, { threshold: .5 });
    observer.observe(row);
  }

  const stopMotion = () => {
    if (reduced.matches || !desktop.matches) { ++run; setAway(0); }
  };
  reduced.addEventListener('change', stopMotion);
  desktop.addEventListener('change', stopMotion);

  // ---------- Смена марки ----------
  // Новые файлы грузим до подмены, чтобы ряд не мигнул пустым; битый файл ход не останавливает.
  const load = (src) => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  };

  let request = 0;        // номер клика: если за время загрузки выбрали другую марку, прежний набор не ставим
  const change = async (sources) => {
    const id = ++request;
    const fresh = images.map((img, i) => (sources[i] && img.getAttribute('src') !== sources[i] ? sources[i] : ''));
    if (fresh.some(Boolean)) await Promise.all(fresh.filter(Boolean).map(load));
    if (id !== request) return;
    images.forEach((img, i) => { if (fresh[i]) img.setAttribute('src', fresh[i]); });
    if (!reduced.matches && desktop.matches) play();
  };

  root.addEventListener('chassis:change', (event) => change(event.detail.machines));
})();
