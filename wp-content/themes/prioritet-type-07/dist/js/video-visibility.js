// Общее правило сайта для видео: ролик, которого не видно, не играет (AGENTS.md §7, «Видео»).
// Подключается на всех страницах (functions.php, общий список скриптов).
//
// • Фоновые ролики (атрибут autoplay): играют, пока их зона на экране, вне экрана — пауза, при возврате — снова play.
// • Ролики с controls и прочие без autoplay: скрипт их не запускает, но играющий ролик ставит на паузу, когда он ушёл с экрана.
// • Зона видимости — сам <video>, а если он внутри [data-video-zone] или .photo-band — этот контейнер. У неподвижного
//   ролика (position: fixed, шапка «О компании») прямоугольник = экран, поэтому смотрим на контейнер и добавляем
//   к его низу --band-extend (столько ролик ещё виден под плашкой сквозь вырез следующего блока).
// • Ролик внутри .is-covered (закреплённый hero главной закрыт контентом) — тоже невидим.
// • Вкладка в фоне — пауза; prefers-reduced-motion — фоновые ролики стоят на первом кадре.
// • data-video-manual на <video> или предке — ролик ведёт свой скрипт, здесь не трогаем.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const items = [...document.querySelectorAll('video')]
    .filter((video) => !video.closest('[data-video-manual]'))
    .map((video) => ({
      video,
      auto: video.hasAttribute('autoplay'),
      zone: video.closest('[data-video-zone]') || video.closest('.photo-band') || video,
      extend: 0,
    }));
  if (!items.length) return;

  // --band-extend в rem → px; пересчитывается только на resize, не на каждый кадр прокрутки
  const measureExtend = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    items.forEach((item) => {
      item.extend = item.zone === item.video
        ? 0
        : (parseFloat(getComputedStyle(item.zone).getPropertyValue('--band-extend')) || 0) * rem;
    });
  };

  const isVisible = ({ video, zone, extend }) => {
    if (document.hidden || video.closest('.is-covered')) return false;
    const r = zone.getBoundingClientRect();
    if (!r.width && !r.height) return false;                 // display: none
    return r.bottom + extend > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  };

  let raf = 0;
  const sync = () => {
    raf = 0;
    items.forEach((item) => {
      const { video, auto } = item;
      const visible = isVisible(item);
      if (!visible || (auto && reduce.matches)) {
        if (!video.paused) video.pause();
      } else if (auto && !reduce.matches && video.paused) {
        video.play().catch(() => {});
      }
    });
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(sync); };

  const applyMotion = () => {
    items.forEach(({ video, auto }) => {
      if (!auto) return;
      if (reduce.matches) { video.removeAttribute('autoplay'); video.pause(); }
    });
    schedule();
  };

  // браузер сам запускает autoplay-ролики при загрузке — сразу останавливаем те, что вне экрана
  items.forEach(({ video, auto }) => { if (auto) video.addEventListener('play', schedule); });

  measureExtend();
  applyMotion();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { measureExtend(); schedule(); });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('hero:cover', schedule, true);    // home-reveal.js: hero закрыт / открыт
  reduce.addEventListener('change', applyMotion);
})();
