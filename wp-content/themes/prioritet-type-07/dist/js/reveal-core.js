// Общее появление блоков при прокрутке (шаг 4: reveal-скрипты — в один модуль, qa/system-proposal.md §3.1).
// Механика всех страниц: группа, вошедшая в экран, получает .is-shown один раз (затем наблюдение снимается —
// при обратной прокрутке повтора нет); движение и задержки — в SCSS страниц и компонентов (reveal-gate:
// от 1025 px, без reduced-motion, со скриптами). Корень, чьи группы наблюдаются, получает .is-reveal-ready —
// без него CSS группы не прячет (без JS всё видно).
// Пороги по умолчанию — .35 и 10 % снизу: не у самой кромки экрана, иначе появление не видно.
//
// Страничные *-reveal.js подключаются после этого файла и вызывают:
//   Reveal.blocks({ '<корень>': '<группы>' } | ['<корень>', …], opts) — группы корней под наблюдение, корню .is-reveal-ready;
//     opts.all   — корней по селектору несколько (querySelectorAll), иначе первый;
//     opts.self  — 'instead': корень сам группа, если он [data-reveal] (тогда его группы не ищутся);
//                  'also': корень-группа плюс его группы;
//     opts.options — пороги { threshold, rootMargin } или функция группы → пороги (null — по умолчанию).
//   Reveal.observe(el, { threshold, rootMargin, group, before }) — одна цель:
//     group  — кому ставить .is-shown (элемент или список; по умолчанию сама цель; [] — никому);
//     before — вызывается перед .is-shown (своя задержка, очередь и т. п.).
//   Reveal.reduced — prefers-reduced-motion: reduce на момент загрузки.
// Каждый получивший .is-shown элемент получает событие 'reveal:shown' (всплывает) — для своей логики страниц.
(() => {
  const DEFAULT = { threshold: .35, rootMargin: '0px 0px -10%' };
  const supported = 'IntersectionObserver' in window;
  const meta = new Map();      // цель → { io, group, before }
  const observers = new Map();     // 'threshold|rootMargin' → IntersectionObserver

  const show = (el) => {
    el.classList.add('is-shown');
    el.dispatchEvent(new CustomEvent('reveal:shown', { bubbles: true }));
  };

  function reveal(target) {
    const rec = meta.get(target);
    if (!rec) return;
    if (rec.before) rec.before(target);
    rec.group.forEach(show);
    for (const el of [target, ...rec.group]) {
      meta.get(el)?.io.unobserve(el);
      meta.delete(el);
    }
  }

  // Вход по якорю, восстановление позиции и возврат из кеша истории.
  // Не ждём пересечения с экраном для уже пройденных групп.
  function restore(entry = false) {
    requestAnimationFrame(() => {
      if (!window.scrollY) return;
      const passed = [...meta.keys()].filter(el => el.getBoundingClientRect().top < innerHeight && el.getClientRects().length);
      passed.forEach(reveal);
      if (!entry || !document.getAnimations) return;
      // При открытии посередине сразу показываем видимую часть и всё выше.
      // Дальнейшие группы, циклы, переходы кнопок и сцены прокрутки не затрагиваем.
      for (const anim of document.getAnimations()) {
        const el = anim.effect?.target;
        if (!(anim instanceof CSSAnimation) || anim.timeline !== document.timeline ||
            !el?.closest('.is-shown, .header__title-block, .home-hero') ||
            !Number.isFinite(anim.effect.getComputedTiming().endTime) ||
            el.getBoundingClientRect().top >= innerHeight) continue;
        anim.finish();
      }
    });
  }
  window.addEventListener('pageshow', () => restore(true));
  window.addEventListener('hashchange', () => restore(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) restore(); });

  const observerFor = (options) => {
    const opts = { ...DEFAULT, ...options };
    const key = `${opts.threshold}|${opts.rootMargin}`;
    if (!observers.has(key)) {
      const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) reveal(entry.target);
      }), { threshold: opts.threshold, rootMargin: opts.rootMargin });
      observers.set(key, io);
    }
    return observers.get(key);
  };

  const observe = (el, { group, before, ...options } = {}) => {
    if (!supported || !el) return;
    const io = observerFor(options);
    const list = group == null ? [el] : (group instanceof Element ? [group] : [...group]);
    meta.set(el, { io, group: list, before });
    io.observe(el);
  };

  const groupsOf = (root, selector, self) => {
    if (self && root.matches('[data-reveal]')) {
      if (self === 'instead') return [root];
      return [root, ...root.querySelectorAll(selector)];
    }
    return [...root.querySelectorAll(selector)];
  };

  const blocks = (map, { all = false, self = null, options = null } = {}) => {
    if (!supported) return [];
    const entries = Array.isArray(map) ? map.map((s) => [s, '[data-reveal]']) : Object.entries(map);
    const roots = [];
    entries.forEach(([selector, groups]) => {
      const found = all ? [...document.querySelectorAll(selector)] : [document.querySelector(selector)].filter(Boolean);
      found.forEach((root) => {
        groupsOf(root, groups, self).forEach((group) => {
          observe(group, (typeof options === 'function' ? options(group) : options) || {});
        });
        root.classList.add('is-reveal-ready');
        roots.push(root);
      });
    });
    return roots;
  };

  // Один координатор на страницу: при смене режима только активная сцена
  // возвращает позицию. Запоминаем индекс ДО пересчёта размеров и классов.
  const stages = [];
  let viewport = { width: innerWidth, height: innerHeight };
  let activeStage = null;
  let resizeFrame = 0;
  let pending = null;
  const remember = () => {
    if (pending || viewport.width !== innerWidth || viewport.height !== innerHeight) return;
    const line = innerHeight * .35;
    // Вне сцены ничего не прокручиваем. При стыке двух сцен выигрывает
    // та, внутри которой находится линия чтения, с ближайшим верхом.
    activeStage = stages.map(rec => ({ rec, rect: rec.section.getBoundingClientRect() }))
      .filter(({ rect }) => rect.top <= 0 && rect.bottom >= line)
      .sort((a, b) => b.rect.top - a.rect.top)[0]?.rec || null;
  };
  const keepStage = (section, destination, capture = () => undefined) => {
    stages.push({ section, destination, capture });
    remember();
  };
  window.addEventListener('scroll', remember, { passive: true });
  window.addEventListener('resize', () => {
    const rotated = (viewport.width > viewport.height) !== (innerWidth > innerHeight);
    const changed = viewport.width !== innerWidth || rotated || Math.abs(viewport.height - innerHeight) > viewport.height * .2;
    if (changed && activeStage && !pending) pending = { rec: activeStage, stage: activeStage.capture() };
    viewport = { width: innerWidth, height: innerHeight };
    if (!pending) { remember(); return; }
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      const { rec, stage } = pending;
      // CSS уже использует новые размеры; контроллер пересчитывает точку назначения.
      const top = rec.destination(stage);
      if (Number.isFinite(top)) {
        const lenis = window.lenis || window.__lenis;
        if (lenis?.scrollTo) lenis.scrollTo(top, { immediate: true });
        else window.scrollTo({ top, behavior: 'instant' });
      }
      pending = null;
      remember();
    });
  });

  // Порог для обычной ленты: высокий экран не должен сразу активировать
  // следующий короткий кадр, когда выбранный только дошёл до верха.
  const flowIndex = (slides, fraction = .35) => Math.max(0, slides.findLastIndex((el, i) => {
    const limit = i > 0 ? Math.min(innerHeight * fraction, slides[i - 1].getBoundingClientRect().height * .5) : innerHeight * fraction;
    return el.getBoundingClientRect().top <= limit;
  }));

  window.Reveal = {
    keepStage,
    flowIndex,
    supported,
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    observe,
    blocks,
  };
})();
