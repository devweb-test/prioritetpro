// Появление общих блоков низа страницы — механика как в partners-reveal.js: скрипт только ставит .is-shown,
// когда блок вошёл в экран (один раз); движение и задержки — в SCSS блока:
// префутер (sections/_prefooter.scss), «Смотрите далее» (components/_next-page.scss), плашки подвала (components/_plate.scss).
(() => {
  if (!('IntersectionObserver' in window)) return;

  const watch = (selector, options) => {
    const blocks = document.querySelectorAll(selector);
    if (!blocks.length) return;
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-shown');
      observer.unobserve(entry.target);
    }), options);
    blocks.forEach((block) => {
      observer.observe(block);
      block.classList.add('is-reveal-ready');
    });
  };

  // не у самой кромки экрана, иначе появление не видно
  watch('.prefooter, .next-page', { threshold: .35, rootMargin: '0px 0px -10%' });
  // плашки стартуют чуть раньше, чем верх ряда покажется из-под нижней кромки: подъём виден с первого кадра
  watch('.footer__plates', { threshold: 0, rootMargin: '0px 0px 10%' });
})();
