const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = window.matchMedia('(pointer: fine)').matches;   // колесо и трекпад, не тач

// Учитываем и программный перевод фокуса после тапа, например при открытии меню.
// На том же устройстве можно сразу продолжить навигацию с клавиатуры.
document.addEventListener('pointerdown', (event) => {
  document.documentElement.toggleAttribute('data-touch-focus', event.pointerType === 'touch');
}, { capture: true, passive: true });
document.addEventListener('keydown', (event) => {
  if (event.isComposing || event.key === 'Unidentified') return;
  document.documentElement.removeAttribute('data-touch-focus');
}, true);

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
      const dock = target.id === 'catalog-results' && document.querySelector('.catalog-dock__bar');
      lenis.scrollTo(target, { offset: dock ? -dock.offsetHeight : -60 });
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
  const dots = Array.from(panel.children);
  const targetOf = link => document.getElementById(link.hash.slice(1));
  const dynamic = document.body.classList.contains('page--catalog');
  let links = dynamic ? [] : dots;
  let sections = links.map(targetOf);
  const numberLinks = () => {
    nav.style.setProperty('--sections', links.length);
    links.forEach((link, index) => link.style.setProperty('--item', index));
  };
  const pause = 700;
  let pausedScroll = null;
  let initial, picked, timer, drag, moved, swiped;

  // При близких якорях :target-current может выбрать следующий блок уже
  // при переходе к предыдущему. Барабан и его индикатор используют одну
  // линию отсчёта у шапки. Для обычных ссылок сохраняем нативную подсветку.
  const nativeCurrent = CSS.supports('scroll-target-group: auto') && CSS.supports('selector(:target-current)');
  let current;
  const markSection = () => {
    if (nativeCurrent && !compact.matches) {
      current?.removeAttribute('aria-current');
      current = null;
      return;
    }
    if (!sections.length || expanded()) return;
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
    moved = false;
    toggle.setAttribute('aria-expanded', String(open));
    panel.inert = compact.matches && !open;
    panel.toggleAttribute('data-lenis-prevent', open);
    if (!open) {
      drag = null;
      panel.classList.remove('is-dragging');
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
  // Catalog and machine share one document here. Optional sections depend on the model.
  const refresh = () => {
    const next = dots.filter(dot => {
      const section = targetOf(dot);
      return section && !section.closest('[hidden]') &&
        (!section.hasAttribute('data-photos') || section.querySelector('[data-production-gallery]:not([hidden])'));
    });
    if (next.length === links.length && next.every((link, i) => link === links[i])) return;
    current?.removeAttribute('aria-current');
    current = null;
    links = next;
    sections = links.map(targetOf);
    panel.replaceChildren(...links);
    numberLinks();
    sync();
  };
  if (dynamic) {
    const views = new MutationObserver(refresh);
    document.querySelectorAll('main, [data-page-anchor], [data-production-gallery]').forEach(section =>
      views.observe(section, { attributes: true, attributeFilter: ['hidden'] }));
    refresh();
  } else {
    numberLinks();
  }
  sync();
  compact.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);

  const close = () => {
    setOpen(false);
    toggle.focus({ preventScroll: true });
  };
  const open = () => {
    markSection();
    initial = current || links[0];
    setOpen(true);
  };
  toggle.addEventListener('click', () => expanded() ? close() : open());

  // Меняем URL и прокручиваем страницу только при подтверждённом выборе.
  const go = link => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    if (expanded()) setOpen(false);
    // The full-size model uses the hash for its identifier. Preserve it and the
    // catalog back stack, including when using the compact wheel menu.
    if (target.closest('.machine-page')) {
      const section = link.hash.slice(1);
      const key = location.hash.split('/')[0];
      history.replaceState(history.state, '', section === 'model' ? key : key + '/' + (section === 'comparison' ? 'compare' : section));
      const jump = document.querySelector('.machine-showroom [data-section="' + section + '"]:not([data-doc])');
      if (jump) { jump.click(); return; }
    } else if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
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

  // Переход только после отпускания и остановки на строке.
  const rowHeight = () => links[0].getBoundingClientRect().height;
  const rowIndex = n => Math.max(0, Math.min(Math.round(n), links.length - 1));
  const settle = () => {
    clearTimeout(timer);
    if (!drag && moved) {
      timer = setTimeout(() => picked === initial ? close() : go(picked), pause);
    }
  };
  panel.addEventListener('scroll', () => {
    if (!expanded()) return;
    pick(links[rowIndex(panel.scrollTop / rowHeight())]);
    if (picked !== initial) moved = true;
    settle();
  }, { passive: true });
  panel.addEventListener('wheel', settle, { passive: true });
  // Один жест от закрытых точек, от строки или от фона открытого меню.
  // Захват остаётся у nav, даже когда под пальцем меняется кнопка или ссылка.
  nav.addEventListener('pointerdown', e => {
    if (!compact.matches || !e.isPrimary || e.button !== 0 || !links.length) return;
    if (e.target !== toggle && !panel.contains(e.target)) return;
    clearTimeout(timer);
    swiped = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  nav.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dy = drag.y - e.clientY;
    if (!swiped) {
      if (Math.abs(dy) < 6 || Math.abs(dy) < Math.abs(e.clientX - drag.x)) return;
      nav.setPointerCapture(e.pointerId);
      swiped = true;
      panel.classList.add('is-dragging');
      if (!expanded()) open();
      drag.step = rowHeight();
      drag.top = panel.scrollTop;
    }
    panel.scrollTop = drag.top + dy;
  });
  const release = e => {
    if (drag?.id !== e.pointerId) return;
    const { top, step } = drag;
    drag = null;
    if (swiped) {
      const delta = panel.scrollTop - top;
      let index = rowIndex(panel.scrollTop / step);
      // Короткий уверенный свайп тоже переводит барабан на одну строку.
      if (e.type === 'pointerup' && Math.abs(delta) > step * .3 && index === rowIndex(top / step)) {
        index = rowIndex(index + Math.sign(delta));
      }
      panel.classList.remove('is-dragging');
      panel.scrollTo({ top: index * step, behavior: reduced ? 'instant' : 'smooth' });
    }
    settle();
  };
  nav.addEventListener('pointerup', release);
  nav.addEventListener('pointercancel', release);
  nav.addEventListener('lostpointercapture', e => { if (e.target === nav) release(e); });
  nav.addEventListener('dragstart', e => { if (expanded()) e.preventDefault(); });
  nav.addEventListener('click', e => {
    if (!swiped || !e.detail) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  panel.addEventListener('click', e => {
    if (e.target === panel && expanded()) return close();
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

// Подсказка только у свободно прокручиваемых лент без собственных стрелок.
document.querySelectorAll('.card-ribbon, [data-history-strip], .geo-reviews__track').forEach(track => {
  const host = track.parentElement;
  const items = track.querySelector('.history-strip__track') || track;
  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'ribbon-hint';
  hint.setAttribute('aria-label', 'Листать вправо');
  hint.hidden = true;
  host.classList.add('has-ribbon-hint');
  track.after(hint);

  function measure() {
    hint.hidden = !track.clientWidth || track.scrollWidth <= track.clientWidth + 1;
    if (hint.hidden) return;
    const photo = track.querySelector('.card__media');
    const center = track.offsetTop + (photo || track).offsetHeight / 2;
    hint.style.setProperty('--track-center', center + 'px');
    if (track.scrollLeft > 1) dismiss();
  }

  function dismiss() {
    if (hint === document.activeElement) track.focus({preventScroll: true});
    hint.inert = true;
    hint.classList.add('is-dismissed');
    track.removeEventListener('scroll', onScroll);
    resize.disconnect();
    content.disconnect();
  }

  function onScroll() {
    if (Math.abs(track.scrollLeft) > 1) dismiss();
  }

  hint.addEventListener('click', () => {
    const [first, second] = items.children;
    const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth;
    track.scrollBy({left: step, behavior: reduced.matches ? 'instant' : 'smooth'});
  });
  track.addEventListener('scroll', onScroll, {passive: true});
  const resize = new ResizeObserver(measure);
  resize.observe(host);
  resize.observe(track);
  // Карточки главной и рекомендации подгружаются после разметки.
  const content = new MutationObserver(measure);
  content.observe(items, {childList: true});
  measure();
});
