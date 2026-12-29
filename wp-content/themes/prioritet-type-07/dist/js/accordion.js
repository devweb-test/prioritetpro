// Плавное раскрытие аккордеона (components/_accordion.scss): анимируется высота details.accordion__item.
// Открытие: open = true сразу (содержимое уже в потоке), высота растёт от строки заголовка до полной.
// Закрытие: .is-closing (фон раскрытого и минус гаснут сразу), высота сжимается до строки, затем open = false.
// Повторный клик посреди анимации разворачивает её с текущей высоты.
// Открыт только один пункт в группе .accordion: при открытии остальные плавно сворачиваются одновременно.
// Без JS то же самое делает атрибут name у details (эксклюзивная группа браузера); скрипт его снимает,
// иначе браузер закрывал бы соседей мгновенно, без анимации. При reduced-motion — без анимации, тоже по одному.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DURATION = 450;
  const EASING = 'cubic-bezier(.4, 0, .2, 1)';

  document.querySelectorAll('.accordion').forEach((group) => {
    const items = [...group.querySelectorAll('.accordion__item')]
      .filter((item) => item.querySelector('.accordion__summary') && typeof item.animate === 'function');

    const controls = new Map();

    items.forEach((item) => {
      const summary = item.querySelector('.accordion__summary');
      item.removeAttribute('name');
      let anim = null;

      const stop = () => {
        const from = item.offsetHeight;               // текущая высота, в том числе посреди анимации
        if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
        return from;
      };

      const run = (from, to, closing) => {
        item.style.overflow = 'hidden';
        anim = item.animate({ height: [`${from}px`, `${to}px`] }, { duration: DURATION, easing: EASING });
        anim.onfinish = () => {
          anim = null;
          if (closing) {
            item.open = false;
            item.classList.remove('is-closing');
          }
          item.style.overflow = '';
        };
      };

      const isOpen = () => item.open && !item.classList.contains('is-closing');

      const open = () => {
        const from = stop();
        item.classList.remove('is-closing');
        item.open = true;
        run(from, item.offsetHeight, false);
      };

      const close = () => {
        if (!isOpen()) return;
        if (reduce.matches) { stop(); item.open = false; return; }
        const from = stop();
        item.classList.add('is-closing');
        run(from, summary.offsetHeight, true);
      };

      controls.set(item, { isOpen, close });

      summary.addEventListener('click', (event) => {
        event.preventDefault();
        const opening = !isOpen();
        if (opening) items.forEach((other) => { if (other !== item) controls.get(other).close(); });

        if (reduce.matches) { stop(); item.classList.remove('is-closing'); item.open = opening; return; }
        if (opening) open(); else close();
      });
    });
  });

  // Одинаковое поведение в подвале и шторке. У каждой навигации своё состояние.
  function initNavigation(menu, index, block, selector) {
    const panels = [...menu.querySelectorAll(selector)];
    if (!panels.length) return;

    // При каждом открытии шторки раскрываем раздел текущей страницы.
    // В подвале сохраняем прежний выбор по умолчанию — «Компания».
    const dialog = menu.closest('dialog');
    const initial = dialog ? panels.findIndex(links => links.parentElement.querySelector('[aria-current]')) : 0;
    let selected = initial;
    const controls = panels.map((links, i) => {
      const title = links.previousElementSibling;
      const button = document.createElement('button');
      const panel = document.createElement('div');
      panel.id = `${block}-links-${index}-${i}`;
      panel.className = `${block}__panel`;
      button.type = 'button';
      button.className = `${block}__toggle`;
      button.setAttribute('aria-label', title.textContent.trim());
      button.setAttribute('aria-controls', panel.id);
      links.before(button, panel);
      panel.append(links);
      button.addEventListener('click', () => {
        selected = selected === i ? -1 : i;
        render();
      });
      return { button, panel };
    });

    function render() {
      if (dialog && !dialog.open) return;
      const compact = controls[0].button.offsetWidth > 0;
      controls.forEach(({ button, panel }, i) => {
        const open = !compact || selected === i;
        button.setAttribute('aria-expanded', String(open));
        panel.inert = !open;
      });
    }

    render();
    // В закрытой шторке у кнопки нет размеров. Измеряем сразу после showModal().
    if (dialog) new MutationObserver(() => {
      if (!dialog.open) return;
      selected = initial;
      render();
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
    // Следим за переключением раскладки, не за меняющейся высотой списков.
    new ResizeObserver(() => {
      const focused = controls.findIndex(({ panel }) => panel.contains(document.activeElement));
      if (focused !== -1) selected = focused;
      render();
    }).observe(controls[0].button);
  }

  document.querySelectorAll('.footer--layout .footer__menu').forEach((menu, i) =>
    initNavigation(menu, i, 'footer', '.footer__menu-group > .footer__links'));
  document.querySelectorAll('.menu-curtain__navigation').forEach((menu, i) =>
    initNavigation(menu, i, 'menu-curtain', '.menu-curtain__column > li > .menu-curtain__children'));
})();
