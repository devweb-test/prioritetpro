// Карта федеральных округов «Клиенты и география»: клик/Enter/Space по округу открывает панель заказчиков,
// повторный выбор того же округа, крестик, клик по затемнению и Esc — закрывают.
// Принцип — как у карты prioritet-test.ru/clients/: контуры встроены в страницу, панель выезжает справа поверх
// экрана (position: fixed, 100dvh), под ней затемнение с размытием, прокрутка страницы на это время стоит.
// Разметка и состояние свои: округ — <g role="button" tabindex="0" aria-controls="geo-panel" aria-expanded>,
// активный округ — .is-active, открытая панель — .geo-map__panel.is-open (+ .geo-panel-open на <html>).
// Цвета покоя/наведения/активного — pages/_geo.scss. Без JS: контуры через <use> (заливка покоя из regions.svg),
// панель стоит под картой с первым округом.
(() => {
  const root = document.querySelector('[data-geo-map]');
  if (!root) return;
  const panel = root.querySelector('#geo-panel');
  const regions = [...root.querySelectorAll('.geo-map__region')];
  const lists = [...panel.querySelectorAll('[data-region-list]')];
  const title = panel.querySelector('[data-geo-title]');
  const close = panel.querySelector('.geo-map__close');
  let current = null;
  let opener = null;

  // На узком экране у карты есть равноценный способ выбора из эскиза Figma.
  // Названия и ключи берутся из самой карты — единственный источник данных.
  const districts = document.createElement('div');
  districts.className = 'geo-map__districts';
  districts.setAttribute('role', 'group');
  districts.setAttribute('aria-labelledby', 'geo-map-title');
  const districtButtons = regions.map((region) => {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.className = 'btn-slant geo-map__district';
    button.type = 'button';
    button.dataset.region = region.dataset.region;
    button.setAttribute('aria-controls', 'geo-panel');
    button.setAttribute('aria-expanded', 'false');
    const name = region.getAttribute('aria-label') || '';
    const text = document.createElement('span');
    const suffix = ' федеральный округ';
    if (name.endsWith(suffix)) {
      text.append(name.slice(0, -suffix.length), document.createElement('br'), suffix.trim());
    } else {
      text.textContent = name;
    }
    label.append(text);
    button.append(label);
    districts.append(button);
    return button;
  });
  root.querySelector('.geo-map__head')?.after(districts);

  // Встроить контуры: <use href="regions.svg#key"> не пропускает CSS-цвет к заливке внешнего файла.
  // Файл уже в кэше (его загрузил <use>); группа копируется целиком, со своим translate.
  const getSvg = (url) => fetch(url)
    .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((text) => new DOMParser().parseFromString(text, 'image/svg+xml'));

  const src = regions[0]?.querySelector('use')?.getAttribute('href')?.split('#')[0];
  const starsImg = root.querySelector('img.geo-map__stars');
  if (src) {
    Promise.all([getSvg(src), starsImg ? getSvg(starsImg.src).catch(() => null) : null]).then(([doc, starsDoc]) => {
      regions.forEach((r) => {
        const g = doc.getElementById(r.dataset.region);
        const use = r.querySelector('use');
        if (!g || !use) return;
        const copy = document.importNode(g, true);
        copy.removeAttribute('id');
        use.replaceWith(copy);
      });
      // Звёзды-города тоже в странице: так каждую можно зажечь и мерцать отдельно. Своя <style> файла
      // (мерцание программиста) не берётся — анимация в pages/_geo.scss.
      if (starsDoc) {
        const svg = document.importNode(starsDoc.documentElement, true);
        svg.querySelectorAll('style').forEach((s) => s.remove());
        svg.setAttribute('class', 'geo-map__stars');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        starsImg.replaceWith(svg);
      }
      root.classList.add('is-inline');
      intro();
    }).catch(() => {});   // не загрузилось — остаются <use>: карта в покое видна, клики и панель работают
  }

  // Появление карты (≥1025, без reduced-motion): контуры вырисовываются → звёзды зажигаются кругами от Москвы
  // и дальше слегка мерцают → округа по очереди вспыхивают красным (цвет наведения) — подсказка, что они кликабельны.
  // Тайминги — в pages/_geo.scss; здесь только порядок: задержка звезды по расстоянию от Москвы, номер округа.
  function intro() {
    // Нельзя оставлять карту в ожидании первого появления после входа ниже неё.
    if (document.querySelector('[data-page-anchor]:target') || root.getBoundingClientRect().bottom < 0) return;
    if (!matchMedia('(min-width: 1025px) and (prefers-reduced-motion: no-preference)').matches) return;
    const MOSCOW = [211, 249];                                   // центр самой крупной звезды центра, координаты viewBox
    const ORDER = ['center', 'north-west', 'south', 'privolzhskiy', 'uralskiy', 'sibir', 'far-east'];   // от Москвы на восток
    regions.forEach((r) => {
      r.style.setProperty('--geo-i', ORDER.indexOf(r.dataset.region));
      r.querySelectorAll('path[stroke]').forEach((p) => p.setAttribute('pathLength', '1'));
    });
    const stars = [...root.querySelectorAll('svg.geo-map__stars path')];
    const dist = stars.map((p) => {
      const b = p.getBBox();
      return Math.hypot(b.x + b.width / 2 - MOSCOW[0], b.y + b.height / 2 - MOSCOW[1]);
    });
    const far = Math.max(1, ...dist);
    stars.forEach((p, i) => {
      p.style.setProperty('--geo-d', `${(dist[i] / far).toFixed(3)}`);          // 0 у Москвы … 1 у Чукотки
      p.style.setProperty('--geo-tw', `${(3.2 + ((i * 7) % 11) * .3).toFixed(1)}s`);   // мерцание 3.2–6.2 с, вразнобой
    });
    root.classList.add('is-intro-wait');

    const stage = root.querySelector('.geo-map__stage');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      root.classList.toggle('is-inview', e.isIntersecting);   // мерцание стоит, пока карта вне экрана
      if (!e.isIntersecting || root.classList.contains('is-intro') || root.dataset.introQueued) return;
      // при загрузке карта ждёт заголовок и «85» (очередь geo-reveal.js, сдвиг как у появления карты)
      const wait = window.geoSeqAt ? window.geoSeqAt(stage, +stage.dataset.revealAfter || 0) : 0;
      root.dataset.introQueued = '1';
      const go = () => { clearTimeout(timer); root.classList.add('is-intro'); };
      const timer = setTimeout(go, wait);
      document.addEventListener('geo-seq-stop', go, { once: true });   // пользователь прокрутил — не ждём
    }), { threshold: .35 });
    io.observe(stage);
  }

  // Панель и затемнение живут в <body>: у секции container-type и overflow: clip — fixed внутри неё не работает.
  const overlay = document.createElement('div');
  overlay.className = 'geo-map__overlay';
  overlay.setAttribute('aria-hidden', 'true');
  panel.classList.add('is-floating');
  document.body.append(overlay, panel);

  const lenis = () => window.lenis || window.__lenis;

  const set = (key) => {
    current = key;
    root.classList.toggle('is-open', !!key);
    panel.classList.toggle('is-open', !!key);
    overlay.classList.toggle('is-open', !!key);
    document.documentElement.classList.toggle('geo-panel-open', !!key);   // overflow: hidden на время панели
    if (key) lenis()?.stop?.(); else lenis()?.start?.();
    regions.forEach((r) => {
      const on = r.dataset.region === key;
      r.classList.toggle('is-active', on);
      r.setAttribute('aria-expanded', String(on));
    });
    districtButtons.forEach((button) => {
      button.setAttribute('aria-expanded', String(button.dataset.region === key));
    });
    lists.forEach((l) => {
      const on = l.dataset.regionList === key;
      l.hidden = !on;
      if (on) title.textContent = l.dataset.regionName;
    });
    panel.inert = !key;              // закрытая панель за краем — вне фокуса и дерева доступности
  };

  const shut = () => {
    if (!current) return;
    const back = opener?.getClientRects().length ? opener : regions.find((r) => r.dataset.region === current);
    set(null);
    opener = null;
    back?.focus({ preventScroll: true });
  };
  const toggle = (region, fromKey) => {
    if (current === region.dataset.region) return shut();
    opener = region;
    set(region.dataset.region);
    if (fromKey) close.focus({ preventScroll: true });   // с клавиатуры фокус уходит в панель
  };

  regions.forEach((r) => {
    r.addEventListener('click', () => toggle(r, false));
    r.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();             // пробел не прокручивает страницу
      toggle(r, true);
    });
  });
  districtButtons.forEach((button) => {
    button.addEventListener('click', () => toggle(button, true));
  });
  close.addEventListener('click', shut);
  overlay.addEventListener('click', shut);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });

  root.classList.add('is-ready');
  set(null);                         // со скриптом карта открывается без панели, как у программиста
})();
