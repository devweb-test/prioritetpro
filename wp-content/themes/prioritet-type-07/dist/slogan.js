// Слоган «фото в буквах» (components/_slogan.scss).
// 1) Параллакс: фото внутри букв (background-clip: text) смещается по вертикали при прокрутке.
// 2) ≥1025: появление «уменьшением» — каждая строка .slogan__line въезжает увеличенной и
//    сжимается до 1 со своей скоростью. Фото переносится на строки (.slogan--zoom), размер и
//    позиция пересчитаны в px от бокса текста, поэтому кадр непрерывен и масштабируется вместе с буквами.
// 3) Тезис (.slogan--thesis): строки контура .slogan__outline-line сдвигаются по горизонтали за прокруткой,
//    соседние — в разные стороны (±10 единиц композиции от места макета, на месте — когда блок посередине окна).
// Без библиотек: requestAnimationFrame. prefers-reduced-motion: reduce — всё выключено.
(function () {
  'use strict';

  var roots = document.querySelectorAll('.slogan');
  if (!roots.length) { return; }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { return; }

  var ZOOM_MIN = 1025;            // ниже — только параллакс (на ≤1024 — cover с запасом по высоте)
  // Строка въезжает чуть крупнее и ниже своего места и мягко садится; нижние строки идут дальше
  // и потому быстрее (глубина). Масштаб от центра строки. Ход привязан к прокрутке, но сглажен
  // инерцией (EASE за кадр 60 Гц), поэтому шаги колеса не дают рывков.
  var START = [1.08, 1.12, 1.16]; // стартовый масштаб строки
  var LIFT = [40, 70, 100];       // стартовый сдвиг вниз, px при корне 16 (масштабируется с rem)
  var SPAN = [0.4, 0.4, 0.4];     // ход строки в долях окна: от входа снизу до 60 % окна (к центру блока всё на месте)
  var EASE = 0.08;                // доля пути к цели за кадр

  // Диапазон смещения фото: ±140 px на десктопе, ±60 px на планшете/мобильном.
  function range() { return window.innerWidth <= 768 ? 60 : 140; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function pick(list, i) { return list[Math.min(i, list.length - 1)]; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  var items = [];
  each(roots, function (root) {
    var text = root.querySelector('.slogan__text');
    if (text) { items.push({ root: root, text: text, lines: text.querySelectorAll('.slogan__line'), outline: root.querySelectorAll('.slogan__outline-line'), zoom: false }); }
  });
  if (!items.length) { return; }

  // Сброс к исходному виду (фото на .slogan__text) и, если можно, перенос фото на строки.
  function setup(item) {
    var text = item.text;
    item.root.classList.remove('slogan--zoom');
    text.style.removeProperty('--slogan-progress');
    text.style.backgroundPositionY = text.style.width = text.style.height = text.style.boxSizing = '';
    each(item.lines, function (line) {
      line.style.backgroundImage = line.style.backgroundSize = line.style.backgroundPosition = '';
      line.style.transform = line.style.opacity = '';
      line.style.left = line.style.top = line.style.width = line.style.transformOrigin = '';
    });
    item.zoom = false;

    var cs = getComputedStyle(text);
    var photo = cs.backgroundImage;
    if (window.innerWidth < ZOOM_MIN || !item.lines.length || !photo || photo === 'none') { return; }

    // Ширина фото в px: «100% auto» / «96rem auto». cover/contain — эффект не включаем.
    var w = text.clientWidth;
    var size = cs.backgroundSize.split(' ');
    var imgW = /%$/.test(size[0]) ? w * parseFloat(size[0]) / 100 : /px$/.test(size[0]) ? parseFloat(size[0]) : NaN;
    if (!(imgW > 0) || (size[1] && size[1] !== 'auto')) { return; }
    var posX = cs.backgroundPositionX;
    var x = /%$/.test(posX) ? (w - imgW) * parseFloat(posX) / 100 : /px$/.test(posX) ? parseFloat(posX) : NaN;
    if (isNaN(x)) { return; }

    // Положение букв в потоке (до выноса строк): бокс текста строки относительно .slogan__text.
    var rng = document.createRange();
    function ink(line) {
      rng.selectNodeContents(line);
      var r = rng.getBoundingClientRect(), p = text.getBoundingClientRect();
      return { x: r.left - p.left, y: r.top - p.top, w: line.getBoundingClientRect().width, tw: r.width };
    }
    var before = Array.prototype.map.call(item.lines, ink);
    var box = text.getBoundingClientRect();

    item.root.classList.add('slogan--zoom');
    text.style.boxSizing = 'border-box';
    text.style.width = box.width + 'px';                       // строки вне потока: размер бокса фиксируем
    text.style.height = box.height + 'px';
    each(item.lines, function (line, i) {
      line.style.left = '0px';
      line.style.top = '0px';
      line.style.width = before[i].w + 'px';
      var now = ink(line);                                   // строка вне потока: подгоняем буквы к прежнему месту
      var left = before[i].x - now.x, top = before[i].y - now.y;   // от padding-box .slogan__text
      line.style.left = left.toFixed(2) + 'px';
      line.style.top = top.toFixed(2) + 'px';
      line._i = i;
      line._t = undefined;
      line.style.transformOrigin = (now.x + now.tw / 2).toFixed(2) + 'px 50%';   // центр самих букв, а не бокса
      line._dy = top;
      line._x = (x - left).toFixed(2) + 'px';
      line.style.backgroundImage = photo;
      line.style.backgroundSize = imgW.toFixed(2) + 'px auto';
    });
    item.zoom = true;
  }

  var ticking = false;

  function smooth(t) { return t * t * (3 - 2 * t); }   // smoothstep: мягкий старт и мягкая посадка
  var rem = 16;
  var frame = 0, last = 0;

  // Цели по прокрутке. Фото (параллакс) — сразу, строки — через инерцию в animate().
  function update() {
    ticking = false;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (item) {
      var rect = item.root.getBoundingClientRect();
      var total = vh + rect.height;
      if (total <= 0) { return; }
      // progress: 0 — секция только вошла снизу, 1 — ушла за верх вьюпорта.
      var p = clamp01((vh - rect.top) / total) * 2 - 1;
      if (item.outline.length) {
        item.root.style.setProperty('--thesis-progress', p.toFixed(4));
        return;
      }
      var y = p * (item.root.classList.contains('slogan--detail') ? Math.min(range(), rect.height * .15) : range());

      if (!item.zoom) {
        if (window.innerWidth < ZOOM_MIN && item.text.hasAttribute('data-fill')) {
          item.text.style.setProperty('--slogan-progress', p.toFixed(4));
          return;
        }
        item.text.style.backgroundPositionY = 'calc(var(--slogan-bg-y) + ' + y.toFixed(2) + 'px)';
        return;
      }
      var top = item.text.getBoundingClientRect().top;   // сам .slogan__text не трансформируется
      each(item.lines, function (line) {
        line._goal = clamp01((vh - (top + line._dy)) / (vh * pick(SPAN, line._i)));
        if (line._t === undefined) { line._t = line._goal; }
        line.style.backgroundPosition = line._x + ' calc(var(--slogan-bg-y) + ' + (y - line._dy).toFixed(2) + 'px)';
      });
    });
    if (!frame) { last = 0; frame = window.requestAnimationFrame(animate); }
  }

  function paint(line) {
    var e = smooth(line._t), k = 1 - e, i = line._i;
    var s = 1 + (pick(START, i) - 1) * k;
    var dy = pick(LIFT, i) * rem / 16 * k;
    line.style.transform = k < 0.0005 ? 'none' : 'translate3d(0,' + dy.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    line.style.opacity = smooth(clamp01(line._t * 1.6)).toFixed(3);
  }

  function animate(now) {
    var dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    var a = 1 - Math.pow(1 - EASE, dt / 16.7);
    var moving = false;
    items.forEach(function (item) {
      if (!item.zoom) { return; }
      each(item.lines, function (line) {
        var d = line._goal - line._t;
        if (Math.abs(d) > 0.0005) { line._t += d * a; moving = true; } else { line._t = line._goal; }
        paint(line);
      });
    });
    frame = moving ? window.requestAnimationFrame(animate) : 0;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  var resizeTimer;
  window.matchMedia('(max-width: 1024px)').addEventListener('change', reset);
  function reset() {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    items.forEach(setup);
    update();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(reset, 100); });
  window.addEventListener('load', reset);
  document.addEventListener('slogan:change', reset);   // шрифты и раскладка готовы — пересчитать смещения строк
  reset();
})();
