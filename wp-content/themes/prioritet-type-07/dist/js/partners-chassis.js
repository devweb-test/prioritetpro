(() => {
  // Выбор марки шасси на странице «Партнёры». Без JS остаётся марка из разметки (KAMAZ).
  // Буквы связки и логотип кнопки меняются, только если у марки заданы data-letters / data-cta-logo;
  // в макете они есть лишь у KAMAZ, у остальных марок связка и кнопка остаются как есть.
  // Адрес кнопки не трогаем (Q3: ссылка по маркам не задана, остаётся /catalog/).
  const root = document.querySelector('.partners-strategic');
  if (!root) return;

  const marks = [...root.querySelectorAll('.partners-strategic__mark')];
  if (!marks.length) return;

  const plus = root.querySelector('[data-chassis-plus]');
  const letters = root.querySelector('[data-chassis-letters]');
  const ctaLogo = root.querySelector('[data-chassis-cta-logo]');

  const swap = (img, src) => {
    if (img && src && img.getAttribute('src') !== src) img.setAttribute('src', src);
  };

  const select = (mark) => {
    marks.forEach((item) => item.setAttribute('aria-pressed', item === mark ? 'true' : 'false'));
    swap(letters, mark.dataset.letters);
    swap(ctaLogo, mark.dataset.ctaLogo);
    if (plus && mark.dataset.name) plus.setAttribute('alt', `Приоритет и ${mark.dataset.name}`);
  };

  marks.forEach((mark) => mark.addEventListener('click', () => {
    if (mark.getAttribute('aria-pressed') === 'true') return;   // марка уже выбрана
    select(mark);
    // Ряд машин меняет и раздвигает partners-machines.js
    root.dispatchEvent(new CustomEvent('chassis:change', { detail: { machines: (mark.dataset.machines || '').split(' ').filter(Boolean) } }));
  }));
})();
