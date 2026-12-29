/* H1: плавный кегль + ужатие слова, которое не влезает в колонку (решение владельца 15.12, AGENTS.md §7).
   Логика — дословно из образца src/experiments/h1-fit/index.html (wrapWords, fit):
   - текст H1 делится на единицы набора .w по обычному пробелу (неразрывный — от PHP-типографа — не делит);
   - внутри единицы после дефиса и «/» — точка переноса <wbr>, каждый кусок ужимается сам;
   - единица шире колонки ужимается font-size в em, в H1 публикации не сильнее 0.75, дальше — в кегле
     заголовка и переносится по слогам (.is-hyph: hyphens auto, словарь браузера, lang="ru");
   - межстрочное задаёт само слово (CSS: у .h1[data-fit] line-height 0, у .w — var(--lh-h1)), строка с ужатым
     словом ниже вместе с ним.
   Работает на всех [data-fit]: H1 (partials/page-heading.php) и заголовок баннера с фото в буквах
   (.career--hero, partials/career.php — владелец 18.12, audit.md §4 п. 5а). Без JS — тот же плавный кегль с обычным переносом.

   Крупнейшие надписи [data-fill] (решение владельца 16.12, AGENTS.md §7): H1 104 («О нас», «Производство» —
   page-heading 'about') и слоганы с фото в буквах (partials/slogan.php, кроме тезиса). На ≤1024 каждая строка
   сама занимает ширину колонки, но не крупнее 80 (5rem): строки разного кегля, плакатно; межстрочное строки —
   от её кегля (CSS --fill-lh). Строки — .slogan__line или куски H1 между <br> (обёртка .fill-line). ≥1025 — как раньше. */
(() => {
  // Перенос по слогам — только H1 публикации (решение владельца 16.12): там слово ужимается не сильнее ×0.75,
  // дальше переносится. H1 страницы не переносится — слово ужимается до ширины колонки без предела.
  const minK = h => h.classList.contains('h1--post') ? .75 : 0;
  const fillMQ = window.matchMedia('(max-width: 1024px)');
  const FILL_MAX = 5;                                               // rem: не крупнее десктопного H1 80

  function wrapWords(h) {
    for (const node of [...h.childNodes]) {
      if (node.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      node.textContent.split(/( +)/).forEach(part => {           // обычный пробел делит, неразрывный — нет
        if (!part) return;
        if (/^ +$/.test(part)) { frag.append(part); return; }
        // внутри единицы — точки переноса после дефиса и косой черты: каждый кусок ужимается сам,
        // слово с дефисом делится по нему, а не втискивается целиком
        part.split(/(?<=[-\/])/).forEach((piece, i) => {
          if (i) frag.append(document.createElement('wbr'));
          const s = document.createElement('span'); s.className = 'w'; s.textContent = piece; frag.append(s);
        });
      });
      node.replaceWith(frag);
    }
  }

  function fit(h) {
    const words = h.querySelectorAll('.w');
    words.forEach(w => { w.style.fontSize = ''; w.classList.remove('is-fit', 'is-hyph'); });
    const avail = contentWidth(h);
    if (avail <= 0) return;
    words.forEach(w => {
      const width = w.getBoundingClientRect().width;
      if (width <= avail + .5) return;
      const k = avail / width * .995;
      if (k >= minK(h)) { w.style.fontSize = k.toFixed(4) + 'em'; w.classList.add('is-fit'); }
      else w.classList.add('is-hyph');
    });
  }

  // Строки надписи: .slogan__line, иначе куски между <br> оборачиваются в .fill-line (<br> остаются: ≥1025 — как было)
  function lineEls(el) {
    const own = el.querySelectorAll(':scope > .slogan__line, :scope > .fill-line');
    if (own.length) return [...own];
    const groups = [[]];
    [...el.childNodes].forEach(n => (n.nodeName === 'BR' ? groups.push([]) : groups[groups.length - 1].push(n)));
    return groups.filter(g => g.some(n => n.textContent.trim())).map(g => {
      const s = document.createElement('span');
      s.className = 'fill-line';
      g[0].before(s);
      s.append(...g);
      return s;
    });
  }

  function contentWidth(el) {
    const cs = getComputedStyle(el);
    return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  }

  function columnWidth(el) {
    const cs = getComputedStyle(el);
    return contentWidth(el.parentElement) - ['marginLeft', 'marginRight', 'paddingLeft', 'paddingRight']
      .reduce((sum, p) => sum + (parseFloat(cs[p]) || 0), 0);
  }

  function fill(el, on) {
    const lines = el.fillLines || (el.fillLines = lineEls(el));
    el.style.fontSize = '';
    lines.forEach(l => { l.style.fontSize = ''; });
    el.classList.toggle('is-filled', on);
    if (!on) return;
    // ширина колонки — контентный бокс родителя минус поля самой надписи (у слогана бокс бывает fit-content)
    const cs = getComputedStyle(el);
    const avail = columnWidth(el);
    if (avail <= 0 || !lines.length) return;
    const base = parseFloat(cs.fontSize);
    const max = FILL_MAX * parseFloat(getComputedStyle(document.documentElement).fontSize);
    // ширина строки пропорциональна кеглю (трекинг в em) — один замер на строку
    const sizes = lines.map(l => Math.min(max, base * avail / l.getBoundingClientRect().width * .995));
    const top = Math.max(...sizes);
    el.style.fontSize = top.toFixed(2) + 'px';                     // запас фона (.12em / .2em) — от крупной строки
    lines.forEach((l, i) => { l.style.fontSize = (sizes[i] / top).toFixed(4) + 'em'; });
  }

  const heads = [...document.querySelectorAll('[data-fit]:not([data-fill])')];
  const fills = [...document.querySelectorAll('[data-fill]')];
  if (!heads.length && !fills.length) return;
  heads.forEach(wrapWords);
  fills.forEach(el => { if (el.hasAttribute('data-fit')) wrapWords(el); });

  const last = new WeakMap();
  const fontKey = el => {
    const s = getComputedStyle(el);
    return [s.fontFamily, s.fontSize, s.fontWeight, s.letterSpacing].join(':');
  };
  let frame = 0;
  function run() {
    frame = 0;
    const on = fillMQ.matches;
    heads.forEach(h => {
      const key = `${contentWidth(h)}:${fontKey(h)}`;
      if (last.get(h) === key) return;
      last.set(h, key);
      fit(h);
    });
    fills.forEach(el => {
      const key = on ? `fill:${columnWidth(el)}` : `fit:${contentWidth(el)}:${fontKey(el)}`;
      if (last.get(el) === key) return;
      if (el.hasAttribute('data-fit')) el.querySelectorAll('.w').forEach(x => { x.style.fontSize = ''; x.classList.remove('is-fit', 'is-hyph'); });
      fill(el, on);
      if (!on && el.hasAttribute('data-fit')) fit(el);
      // На входе из fill кегль ещё инлайновый; кешируем уже раскладку CSS.
      last.set(el, on ? key : `fit:${contentWidth(el)}:${fontKey(el)}`);
    });
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(run); };
  const fontsChanged = () => { [...heads, ...fills].forEach(el => last.delete(el)); schedule(); };
  fillMQ.addEventListener('change', schedule);
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    new Set([...heads, ...fills, ...fills.map(el => el.parentElement)]).forEach(el => observer.observe(el));
  }
  document.fonts?.ready.then(fontsChanged);
  document.fonts?.addEventListener('loadingdone', fontsChanged);
  run();
})();
