(() => {
  const curtain = document.getElementById('menu-curtain');
  const burger = document.querySelector('[aria-controls="menu-curtain"]');
  const header = burger?.closest('.header');
  const logo = header?.previousElementSibling;
  if (!logo?.matches('.site-logo') || typeof curtain?.showModal !== 'function') return;

  const layout = curtain.querySelector('.menu-curtain__layout');
  const openLabel = burger.getAttribute('aria-label');
  curtain.setAttribute('data-lenis-prevent', '');
  let pausedScroll = null;

  function open() {
    // Только содержимое модального диалога доступно для мыши и клавиатуры.
    // Переносим настоящую шапку вместе с её обработчиками и фокусом.
    curtain.prepend(logo, header);
    curtain.hidden = false;
    curtain.removeAttribute('aria-hidden');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    curtain.showModal();
    layout.scrollTop = 0;
    burger.focus({ preventScroll: true });
    const scroll = window.lenis || window.__lenis;
    if (scroll && !scroll.isStopped) {
      scroll.stop();
      pausedScroll = scroll;
    }
    curtain.classList.add('menu-curtain--shown');
  }

  async function close() {
    if (!curtain.classList.contains('menu-curtain--shown')) return;
    curtain.classList.remove('menu-curtain--shown');
    await Promise.allSettled(layout.getAnimations().map(animation => animation.finished));
    curtain.close();
    curtain.before(logo, header);
    curtain.hidden = true;
    curtain.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', openLabel);
    pausedScroll?.start();
    pausedScroll = null;
    if (!document.querySelector('dialog[open]')) burger.focus({ preventScroll: true });
  }

  burger.addEventListener('click', () => curtain.open ? close() : open());
  const background = '.menu-curtain, .menu-curtain__layout, .menu-curtain__navigation, .menu-curtain__column';
  let startedOnBackground = false;
  curtain.addEventListener('pointerdown', event => {
    startedOnBackground = event.target.matches(background);
  });
  curtain.addEventListener('click', event => {
    if (startedOnBackground && event.target.matches(background)) close();
    startedOnBackground = false;
  });
  curtain.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
})();
