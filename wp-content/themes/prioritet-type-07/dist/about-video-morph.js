// «О компании» и «Производство». Окно и необязательная серая подложка приходят к одному контуру из PHP.
// На всём пути меняем опорные точки тех же кривых, включая скругления.
(() => {
  const frame = document.querySelector('.about-video__frame');
  if (!frame || !frame.querySelector('.about-video__video')) return;
  const paths = {
    win: frame.querySelector('#about-video-cut path'),
    rim: frame.querySelector('.about-video__rim'),
  };
  if (!paths.win) return;
  const wide = window.matchMedia('(min-width: 1025px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const from = 'M252 0 C320 0 385 0 450 0 L888 0 C950 0 1010 0 1070 0 L1180 0 C1240 0 1300 0 1360 0 L1683 0 C1732 0 1771 39 1771 88 L1771 822 C1771 871 1732 910 1683 910 L390 910 C340 910 300 910 260 910 L88 910 C39 910 0 871 0 822 L0 88 C0 39 39 0 88 0 Z';
  const to = paths.win.getAttribute('d');
  const numbers = /-?[0-9]+(?:[.][0-9]+)?/g;
  if (!to || from.replace(numbers, '') !== to.replace(numbers, '')) return;
  const start = from.match(numbers).map(Number);
  const delta = to.match(numbers).map((value, i) => Number(value) - start[i]);
  const interpolate = (t) => {
    let i = 0;
    return to.replace(numbers, () => (start[i] + delta[i++] * t).toFixed(2));
  };

  // v3: старт уже с искривлённой формы (первые 25 % хода обрезаны), ход вдвое короче, ease-out к финалу.
  // Окно и кайма идут каждый своим ходом: кайма заканчивает позже по прокрутке и догоняет её медленнее,
  // поэтому во время движения запаздывает за окном и доезжает уже после него.
  const CUT = 0.25;                                   // доля пути формы, пропущенная в начале
  const LAYERS = {
    // v4: старт позже (верх кадра на 75 % экрана, а не на 90 %), окно доходит, когда кадр по центру экрана;
    // окно почти без своей инерции — плавность уже даёт прокрутка Lenis, двойное сглаживание ощущалось лагом
    win: { range: 1, follow: 0.35 },                  // окно: финал — кадр по центру, 35 % остатка за кадр
    rim: { range: 1.15, follow: 0.1 },                // кайма: финал на 15 % хода позже, 10 % остатка за кадр
  };
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  const shown = { win: -1, rim: -1 };                 // отображаемый ход слоя (с инерцией)
  const last = { win: -1, rim: -1 };
  let raf = 0;
  let prevTime = 0;

  const apply = (key, p) => {
    if (!paths[key] || p === last[key]) return;
    last[key] = p;
    const t = CUT + (1 - CUT) * easeOut(p);
    paths[key].setAttribute('d', p >= 1 ? to : interpolate(t));
  };

  const measure = (range, r) => {
    const vh = window.innerHeight;
    const start = vh * 0.75;                          // верх кадра на 75 % высоты экрана — начало
    const end = start - (start - (vh - r.height) / 2) * range;
    return Math.min(1, Math.max(0, (start - r.top) / Math.max(1, start - end)));
  };

  const tick = (now) => {
    raf = 0;
    if (!wide.matches || reduce.matches) {
      shown.win = shown.rim = 1;
      apply('win', 1); apply('rim', 1);
      return;
    }
    const dt = prevTime ? Math.min(64, now - prevTime) : 16.7;
    prevTime = now;
    const rect = frame.getBoundingClientRect();
    let moving = false;
    Object.entries(LAYERS).forEach(([key, { range, follow }]) => {
      if (!paths[key]) return;
      const target = measure(range, rect);
      if (shown[key] < 0) shown[key] = target;        // первая отрисовка — без догоняния
      const k = 1 - Math.pow(1 - follow, dt / 16.7);  // одинаковая инерция при любой частоте кадров
      shown[key] += (target - shown[key]) * k;
      if (Math.abs(target - shown[key]) < 0.001) shown[key] = target;
      else moving = true;
      apply(key, shown[key] >= 0.999 ? 1 : Math.round(shown[key] * 1000) / 1000);
    });
    if (moving) raf = requestAnimationFrame(tick);
    else prevTime = 0;
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // пауза ролика вне экрана — общий video-visibility.js

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  wide.addEventListener('change', onScroll);
  reduce.addEventListener('change', onScroll);
  onScroll();
})();
