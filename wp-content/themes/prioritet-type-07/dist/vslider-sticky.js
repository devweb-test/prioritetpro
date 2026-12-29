// Вертикальный слайдер «стопка на sticky» (.vslider--sticky.vslider--manual): «Машина», «Сервис».
// Перенесено дословно из machine-vslider.js (вариант «наезд», решения владельца 14.12); теперь — для каждого
// такого слайдера на странице. Разметка — общий vslider (partials/vslider.php) с модификатором --manual: общий
// vslider.js его пропускает. Стопку делает CSS (components/_vslider.scss, --sticky): слайды 560 прилипают к верху
// окна, следующий в потоке наезжает на текущий. Скрипт считает, насколько въехал слайд t (v: 0 — его верх на 560
// под прилипшим, 1 — он сам у верха окна), и рисует:
//   • закрываемый слайд t−1 гаснет: #030507 до .85 × v;
//   • фото въезжающего проявляется: сдвиг −7 % → 0 и масштаб 1.15 → 1;
//   • текущий слайд (.is-current / .is-past) — какой въехал больше чем наполовину.
// Без JS и при reduced-motion остаётся стопка без эффектов. Если кадр выше окна — обычная лента.
document.querySelectorAll('.vslider--sticky.vslider--manual').forEach((slider) => {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let slides, photos;

  let current = -1;
  let frame = 0;
  let scrub = false;
  let flow = false;
  let heights = [];
  // The model toolbar is created after the slider is mounted.
  let dock;
  const inset = () => dock?.offsetHeight || 0;

  const setSlide = (index) => {
    if (index === current) return;
    current = index;
    slides.forEach((el, i) => {
      el.classList.toggle('is-current', i === index);
      el.classList.toggle('is-past', i < index);
    });
  };

  // въезд слайда t: от низа предыдущего (прилипшего) слайда до его верха
  const arrival = (t) => {
    if (t === 0) return 1;
    const h = heights[t - 1] || 1;
    const top = slides[t].getBoundingClientRect().top;
    return clamp(1 - (top - inset()) / h, 0, 1);
  };

  const tick = () => {
    frame = 0;
    if (flow) {
      const middle = window.innerHeight / 2;
      setSlide(window.Reveal?.flowIndex(slides, .5) ?? Math.max(0, slides.findLastIndex(el => el.getBoundingClientRect().top <= middle)));
      return;
    }
    const v = slides.map((el, t) => arrival(t));
    if (scrub) {
      slides.forEach((el, t) => {
        const next = t + 1 < slides.length ? v[t + 1] : 0;
        el.style.setProperty('--shade', (0.85 * next).toFixed(3));
        if (photos[t]) {
          const k = 1 - v[t];
          photos[t].style.transform = k > 0
            ? `translate3d(0, ${(-7 * k).toFixed(3)}%, 0) scale(${(1 + 0.15 * k).toFixed(4)})`
            : '';
        }
      });
    }
    let index = 0;
    v.forEach((value, t) => { if (value >= 0.5) index = t; });
    setSlide(index);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const mode = () => {
    heights = slides.map(el => el.getBoundingClientRect().height);
    flow = heights.some(h => h > window.innerHeight - inset());
    scrub = !flow && !reduce.matches;
    slider.classList.toggle('is-flow', flow);
    slider.classList.toggle('is-scrub', scrub);
    slides.forEach((el, t) => {
      el.style.removeProperty('--shade');
      if (photos[t]) photos[t].style.transform = '';
    });
    schedule();
  };

  slider.classList.add('is-ready');
  const observer = new ResizeObserver(mode);
  const refresh = () => {
    dock = slider.closest('.machine-page')?.querySelector('.model-dock');
    observer.disconnect();
    slides = [...slider.querySelectorAll('.vslider__slide')];
    // Technical drawings must stay at scale while the next slide comes in.
    photos = slides.map(el => el.dataset.view === 'drawing' ? null : el.querySelector('.vslider__shot'));
    current = -1;
    slides.forEach(el => observer.observe(el));
    mode();
  };
  slider.addEventListener('vslider:change', refresh);
  reduce.addEventListener('change', mode);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', mode);
  window.Reveal?.keepStage(slider, (index) => {
    if (index < 0) return;
    mode();
    setSlide(index);
    const before = heights.slice(0, index).reduce((sum, h) => sum + h, 0);
    return window.scrollY + slider.getBoundingClientRect().top - inset() + before + 1;
  }, () => current);
  refresh();
});
