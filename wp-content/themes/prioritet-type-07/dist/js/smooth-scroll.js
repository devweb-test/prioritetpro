const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = window.matchMedia('(pointer: fine)').matches;   // колесо и трекпад, не тач

if (window.Lenis && !reduced && smooth) {
  const lenis = new Lenis({ duration: 1.7 });
  window.lenis = lenis;   // для переходов к слайду в vslider.js
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);

  document.querySelectorAll('a[href^="#"]:not(.page-nav__dot)').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const target = document.getElementById(a.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -60 });
    });
  });
}

// В компактном режиме кнопка открывает те же ссылки, которые рисуют индикатор.
(() => {
  const panel = document.getElementById('page-nav-links');
  const toggle = panel?.previousElementSibling;
  if (!toggle?.matches('.page-nav__toggle')) return;

  // Синхронно с _page-nav.scss, в том числе при смене основного указателя.
  const compact = matchMedia('(pointer: coarse), (width < 46.5rem), (width < 64rem) and (height < 28rem)');
  const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
  const nav = panel.parentElement;
  const links = Array.from(panel.children);
  links.forEach((link, index) => link.style.setProperty('--item', index));
  const pause = 700;
  let pausedScroll = null;
  let initial, picked, timer, touching, moved;

  // При близких якорях :target-current может выбрать следующий блок уже
  // при переходе к предыдущему. Барабан и его индикатор используют одну
  // линию отсчёта у шапки. Для обычных ссылок сохраняем нативную подсветку.
  const nativeCurrent = CSS.supports('scroll-target-group: auto') && CSS.supports('selector(:target-current)');
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let current;
  const markSection = () => {
    if (nativeCurrent && !compact.matches) {
      current?.removeAttribute('aria-current');
      current = null;
      return;
    }
    if (expanded()) return;
    const inset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop);
    const line = Math.max(inset + 1, Math.min(innerHeight * .25, inset + 64));
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    const index = atEnd ? links.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= line);
    const active = links[Math.max(index, 0)];
    if (active === current) return;
    current?.removeAttribute('aria-current');
    current = active;
    current.setAttribute('aria-current', 'location');
  };
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);

  const pick = link => {
    if (link === picked) return;
    picked?.removeAttribute('data-picked');
    picked = link;
    picked?.setAttribute('data-picked', '');
    if (link) panel.style.setProperty('--selected', links.indexOf(link));
  };
  const setOpen = open => {
    clearTimeout(timer);
    touching = false;
    moved = false;
    toggle.setAttribute('aria-expanded', String(open));
    panel.inert = compact.matches && !open;
    panel.toggleAttribute('data-lenis-prevent', open);
    if (!open) {
      // При сворачивании сохраняем выделение до исчезновения подписи.
      if (!compact.matches) pick(null);
      pausedScroll?.start();
      pausedScroll = null;
      return;
    }
    if (window.lenis && !window.lenis.isStopped) {
      pausedScroll = window.lenis;
      pausedScroll.stop();
    }
    pick(initial);
    initial.focus({ preventScroll: true });
    initial.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  const sync = () => {
    toggle.hidden = !compact.matches;
    setOpen(false);
    markSection();
  };
  sync();
  compact.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);

  const close = () => {
    setOpen(false);
    toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => {
    if (expanded()) return close();
    markSection();
    initial = current || links[0];
    setOpen(true);
  });

  // Меняем URL и прокручиваем страницу только при подтверждённом выборе.
  const go = link => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    if (expanded()) setOpen(false);
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
    target.focus({ preventScroll: true });
    if (window.lenis) {
      window.lenis.scrollTo(target, {
        offset: -parseFloat(getComputedStyle(target).scrollMarginTop),
        duration: .85,
      });
    } else {
      target.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
    }
  };

  // CSS Scroll Snap фиксирует строки. Читаем только номер строки в центре,
  // не меняя положение списка во время жеста или инерционной прокрутки.
  const settle = () => {
    clearTimeout(timer);
    if (!touching && moved) {
      timer = setTimeout(() => picked === initial ? close() : go(picked), pause);
    }
  };
  panel.addEventListener('scroll', () => {
    if (!expanded()) return;
    const index = Math.round(panel.scrollTop / links[0].offsetHeight);
    pick(links[Math.max(0, Math.min(index, links.length - 1))]);
    if (picked !== initial) moved = true;
    settle();
  }, { passive: true });
  panel.addEventListener('wheel', settle, { passive: true });
  panel.addEventListener('touchstart', () => {
    touching = true;
    clearTimeout(timer);
  }, { passive: true });
  const release = () => { touching = false; settle(); };
  panel.addEventListener('touchend', release, { passive: true });
  panel.addEventListener('touchcancel', release, { passive: true });
  panel.addEventListener('click', e => {
    const link = e.target.closest('.page-nav__dot');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(link);
  });

  nav.addEventListener('keydown', e => {
    if (!expanded() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target !== toggle) {
      e.preventDefault();
      go(picked);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const index = links.indexOf(picked);
      const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: links.length - 1 };
      const link = links[next[e.key]];
      if (!link) return;
      link.focus({ preventScroll: true });
      link.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
    }
  });
  nav.addEventListener('focusout', e => {
    if (expanded() && e.relatedTarget && !nav.contains(e.relatedTarget)) setOpen(false);
  });
})();
