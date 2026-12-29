// Появление секций «Клиенты и география»: лид, карта с панелью регионов, клиенты, слоган.
// Механика как в about-reveal.js / guarantee-reveal.js: скрипт только отмечает группы, вошедшие в экран
// (.is-shown, один раз, затем unobserve — повтора после прокрутки нет); движение и задержки — в pages/_geo.scss
// (подъём 2rem за 1 с, шаг .1 с; от 1025 px, без reduced-motion). Группы размечены в шаблоне атрибутом data-reveal.
// Шапка, префутер, «Смотрите далее», фотолента, слоган и плашки подвала — общие скрипты, здесь не трогаются.
// Наблюдение, пороги и .is-shown — общий reveal-core.js (подключается раньше).
(() => {
  if (!Reveal.supported) return;

  const blocks = [
    '.geo-page .geo-map',       // цифра «85» и карта
    '.geo-page .geo-clients',   // плитки клиентов (шаг по колонке — --reveal-delay в шаблоне)
    '.geo-page .geo-wishes',    // заголовок и два автографа
  ];

  // Очередь при загрузке: заголовок страницы (H1 открывается шторкой, sections/_header.scss) идёт первым,
  // блоки первого экрана — после него. SEQ_AFTER_H1 — от старта шторки H1; группа может добавить свой сдвиг
  // data-reveal-after (мс; карта ждёт, пока соберётся «85»).
  // Ждут только группы, которые видны без прокрутки. Как только пользователь начал прокручивать, очередь
  // снимается: ожидание сбрасывается, всё недоигранное догоняет сразу — пустого места при быстрой прокрутке нет.
  const SEQ_AFTER_H1 = 1100;
  const h1Anim = document.querySelector('.header__title-block > .h1')?.getAnimations?.()[0];
  const seqStart = h1Anim && h1Anim.startTime != null ? h1Anim.startTime + SEQ_AFTER_H1 : SEQ_AFTER_H1;
  const now = () => document.timeline.currentTime ?? performance.now();
  let seqOn = scrollY < 40;                                   // открыли страницу не сверху — очереди нет
  const firstScreen = (el) => el.getBoundingClientRect().top + scrollY < innerHeight;
  // для geo-map.js (интро карты): сколько ждать элементу el, мс
  window.geoSeqAt = (el, after = 0) => (seqOn && firstScreen(el) ? Math.max(0, seqStart + after - now()) : 0);
  const stopSeq = () => {
    if (!seqOn) return;
    seqOn = false;
    document.querySelectorAll('.geo-page [style*="--geo-seq"]').forEach((el) => el.style.removeProperty('--geo-seq'));
    document.dispatchEvent(new Event('geo-seq-stop'));
    removeEventListener('scroll', onFirstScroll);
  };
  const onFirstScroll = () => { if (scrollY > 40) stopSeq(); };
  addEventListener('scroll', onFirstScroll, { passive: true });
  setTimeout(stopSeq, Math.max(0, seqStart + 2000 - now()));   // очередь давно отыграла — больше не нужна

  // перед .is-shown (общий reveal-core.js, пороги по умолчанию) — своё ожидание в очереди первого экрана
  const queueDelay = (el) => {
    const wait = window.geoSeqAt(el, +el.dataset.revealAfter || 0);
    if (wait > 0) el.style.setProperty('--geo-seq', `${(wait / 1000).toFixed(2)}s`);
  };

  // Параллакс слоёв «85» и карты: --geo-px = прокрутка от верха страницы, пока секция не ушла вверх (px);
  // --geo-out 0…1 — проход дорожки, на которой залип холст (уход «85»). Коэффициенты — pages/_geo.scss
  // (.geo-map.has-parallax). В стопке смещается только контур цифр.
  const map = document.querySelector('.geo-page .geo-map');
  const track = map?.querySelector('.geo-map__track');
  const frame = map?.querySelector('.geo-map__frame');
  const stage = map?.querySelector('.geo-map__stage');
  if (map && track && frame && stage) {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const stacked = matchMedia('(max-width: 1024px)');
    const figure = map.querySelector('.geo-figure');
    let raf = 0;
    let pinTop = 0;
    // Точка прилипания композиции (карта + заголовок «Выберите…»): низ заголовка = низ окна − нижнее поле секции.
    // В низком окне — не выше, чем верх карты у верха окна (поле 2rem): карта важнее заголовка.
    const place = () => {
      const pad = parseFloat(getComputedStyle(map).paddingBottom) || 0;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      pinTop = Math.round(Math.max(innerHeight - frame.offsetHeight - pad, 2 * rem - stage.offsetTop));
      map.style.setProperty('--geo-pin-top', `${pinTop}px`);
    };
    const update = () => {
      raf = 0;
      if (!motion.matches) return;
      const r = map.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;            // секция вне экрана — не трогаем
      if (stacked.matches) {
        if (!figure) return;
        const box = figure.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (innerHeight - box.top) / (innerHeight + box.height)));
        map.style.setProperty('--geo-depth', (progress * 2 - 1).toFixed(4));
        return;
      }
      const limit = r.bottom + scrollY;                                    // низ секции в координатах страницы
      map.style.setProperty('--geo-px', Math.min(Math.max(scrollY, 0), limit).toFixed(1));
      const pin = track.offsetHeight - frame.offsetHeight;
      const passed = pinTop - track.getBoundingClientRect().top;
      map.style.setProperty('--geo-out', pin > 0 ? Math.min(Math.max(passed / pin, 0), 1).toFixed(3) : 0);
    };
    const mode = () => {
      map.classList.toggle('has-parallax', motion.matches && !stacked.matches);
      map.style.removeProperty('--geo-depth');
      if (!motion.matches || stacked.matches) {
        ['--geo-pin-top', '--geo-px', '--geo-out'].forEach(name => map.style.removeProperty(name));
        update();
        return;
      }
      place(); update();
    };
    addEventListener('scroll', () => { if (motion.matches) raf ||= requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', mode);
    motion.addEventListener('change', mode);
    mode();
  }

  // Лента отзывов (решение владельца 15.12): плашки, видимые хотя бы краем, появляются по очереди слева направо
  // (шаг .1 с) — частично видимая третья тоже, иначе не понять, что ленту можно листать. Порог по площади плашки
  // (.35) тут не годится: край третьей виден на 23–40 %. Дальше при листании ленты каждая вошедшая плашка
  // появляется своим ходом, по одной. Появившаяся не прячется.
  const reviews = document.querySelector('.geo-page .geo-reviews');
  const strip = reviews?.querySelector('.geo-reviews__track');
  if (reviews && strip) {
    const cards = [...strip.querySelectorAll('.geo-review[data-reveal]')];
    let live = false;
    let raf = 0;
    const inView = (card) => {
      const r = card.getBoundingClientRect();
      const s = strip.getBoundingClientRect();
      return r.right > Math.max(s.left, 0) + 1 && r.left < Math.min(s.right, innerWidth) - 1
        && r.top < innerHeight * .9 && r.bottom > 0;
    };
    const sweep = () => {
      raf = 0;
      if (!live) return;
      if (strip.getBoundingClientRect().bottom < 0) {
        cards.forEach(card => card.classList.add('is-shown'));
        live = false;
        return;
      }
      cards.filter((card) => !card.classList.contains('is-shown') && inView(card))
        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
        .forEach((card, i) => {
          card.style.setProperty('--reveal-delay', `${(i * .1).toFixed(1)}s`);
          card.classList.add('is-shown');
        });
    };
    const queue = () => { raf ||= requestAnimationFrame(sweep); };
    // вход ленты в экран (20 % площади) — один раз; .is-shown ставит sweep, а не модуль (group: [])
    Reveal.observe(strip, { threshold: .2, group: [], before: () => { live = true; sweep(); } });
    strip.addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    reviews.classList.add('is-reveal-ready');
  }

  blocks.forEach((selector) => {
    const root = document.querySelector(selector);
    if (!root) return;
    root.querySelectorAll('[data-reveal]').forEach((group) => Reveal.observe(group, { before: queueDelay }));
    root.classList.add('is-reveal-ready');
  });
})();
