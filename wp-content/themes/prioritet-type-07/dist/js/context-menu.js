// Контекстное меню раздела: открывается последней крошкой, закрывается кликом мимо плашек и Esc.
// Тот же диалог открывает пункт раздела в шапке со стрелкой (li.is-section, partials/header.php):
// на странице без меню раздела пункт остаётся обычной ссылкой.
(() => {
  const menu = document.getElementById('context-menu');
  if (!menu || typeof menu.showModal !== 'function') return;

  document.querySelectorAll('.header__topbar > .menu-item.is-section > a').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-expanded', 'false');
    link.setAttribute('aria-controls', 'context-menu');
  });
  const toggles = [...document.querySelectorAll('[aria-controls="context-menu"]')];
  if (!toggles.length) return;
  let toggle = toggles[0];

  toggles.forEach(button => button.addEventListener('click', event => {
    event.preventDefault(); // у пункта шапки — не переходить по ссылке
    if (menu.open) return;
    toggle = button;
    menu.showModal();
    menu.focus(); // иначе фокус уходит на первую плашку и она выглядит наведённой
    menu.getBoundingClientRect(); // фиксирует прозрачное состояние, иначе растворения не будет
    menu.classList.add('context-menu--open');
    toggle.setAttribute('aria-expanded', 'true');
  }));

  const close = async () => {
    menu.classList.remove('context-menu--open');
    await Promise.allSettled(menu.getAnimations().map(animation => animation.finished));
    if (menu.open) menu.close();
  };

  menu.addEventListener('click', event => {
    if (!event.target.closest('.plate')) close();
  });
  menu.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  // Браузер может закрыть диалог и сам (повторный Esc).
  menu.addEventListener('close', () => {
    menu.classList.remove('context-menu--open');
    toggle.setAttribute('aria-expanded', 'false');
    if (!document.querySelector('dialog[open]')) toggle.focus({ preventScroll: true });
  });
  // Возврат кнопкой «Назад»: страница из кэша не должна остаться под меню.
  window.addEventListener('pageshow', event => {
    if (event.persisted && menu.open) menu.close();
  });
})();
