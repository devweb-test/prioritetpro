// Галерея «Площадок» (.production-gallery[data-production-gallery], pages/_production.scss): листание фото
// кнопками-панелями слева/справа и стрелками клавиатуры. Слайды — <figure hidden>, виден один.
// При одном фото панели — декор (<span aria-hidden>), скрипт ничего не делает. Реакций в макете нет (Q3).
(() => {
  document.querySelectorAll('[data-production-gallery]').forEach((root) => {
    const slides = Array.from(root.querySelectorAll('.production-gallery__slide'));
    const prev = root.querySelector('[data-gallery-prev]');
    const next = root.querySelector('[data-gallery-next]');
    if (slides.length < 2 || !prev || !next) return;

    let current = Math.max(0, slides.findIndex((slide) => !slide.hidden));
    const show = (index) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => { slide.hidden = i !== current; });
    };

    prev.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
    });
  });
})();
