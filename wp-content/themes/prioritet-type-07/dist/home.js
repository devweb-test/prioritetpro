import {initSelection} from "./catalog/selection.js"

const page = document.querySelector('.home-page')
const ready = initSelection()
window.PrioritetCatalogReady = ready
const filters = [...page.querySelectorAll('.home-category[data-category]')]
const match = page.querySelector('.home-match')
const track = page.querySelector('.home-stock__list')
const family = page.querySelector('[data-model-family]')
const catalogURL = new URL(family.pathname, new URL(window.OFFLINE_ROOT,location.href).href)
const modelLink = page.querySelector('.home-hero__model')
const plural = new Intl.PluralRules('ru')
const hasCategory = (model,id) => model.link.parentElement.dataset.category.split(/\s+/).includes(id)

function renderCatalog({models,attach}) {
  const category = new URL(family.href).searchParams.get('category')
  family.firstElementChild.append(' · ' + models.filter(m => hasCategory(m,category)).length)
  const stock = models.filter(m => m.stock)
  track.replaceChildren(...stock.map(model => {
    const link = document.createElement('a')
    link.className = 'home-stock__link'
    link.style.setProperty('--landscape',model.link.style.getPropertyValue('--landscape'))
    link.href = window.offlineProductURL(model.key)
    const card = model.link.querySelector('.card').cloneNode(true)
    card.querySelector('.card__media img').src = model.thumbnail
    card.classList.add('card--stock')
    const badge = card.querySelector('.card__badge') || document.createElement('span')
    badge.className = 'card__badge'
    badge.textContent = model.offer.status || 'В наличии'
    card.prepend(badge)
    link.append(card)
    const item = document.createElement('div')
    item.append(link)
    attach(link,model)
    return item
  }))
  const recount = selected => {
    match.hidden = !selected.length
    if (match.hidden) return
    const categories = selected.filter(key => key !== 'stock')
    const available = selected.includes('stock')
    const list = available ? stock : models
    const n = list.filter(m => !categories.length || categories.some(id => hasCategory(m,id))).length
    const url = new URL(catalogURL)
    if (available) url.searchParams.set('stock','1')
    if (categories.length) url.searchParams.set('category',categories.join(','))
    url.hash = 'catalog-results'
    match.querySelector('a').href = url
    match.querySelector('.home-match__num').textContent = n
    match.querySelector('.home-match__noun').textContent = {one:'машина',few:'машины',many:'машин'}[plural.select(n)]
  }
  const press = (button, active) => {
    button.setAttribute('aria-pressed', String(active))
    button.classList.toggle('is-pressed', active)
  }
  function restoreFilters() {
    const selected = history.state?.homeCategories || []
    for (const button of filters) press(button, selected.includes(button.dataset.category))
    recount(selected)
  }
  filters.forEach(button => button.addEventListener('click', () => {
    press(button, button.getAttribute('aria-pressed') !== 'true')
    const homeCategories = filters.filter(f => f.getAttribute('aria-pressed') === 'true').map(f => f.dataset.category)
    history.replaceState({...history.state, homeCategories}, '')
    recount(homeCategories)
  }))
  restoreFilters()
  addEventListener('popstate', restoreFilters)
}
ready.then(renderCatalog).catch(error => {
  console.error(error)
  track.closest('section').hidden = true
  filters.forEach(button => button.onclick = () => {
    const key = button.dataset.category
    location.assign('/catalog/?'+(key === 'stock' ? 'stock=1' : 'category='+key)+'#catalog-results')
  })
})

page.addEventListener('click',async event => {
  const button = event.target.closest('[data-doc]')
  if (!button) return
  const {doc,year,forModel} = button.dataset
  try {
    const {models,request} = await ready
    const target = new URL(modelLink.href)
    const model = forModel !== undefined && models.find(m => m.key === target.hash.slice(1) ||
      new URL(window.offlineProductURL(m.key)).pathname.replace(/index\.html$/,'') === target.pathname.replace(/index\.html$/,''))
    if (forModel !== undefined && !model) return location.assign(modelLink.href)
    request.open({doc,year,models:model ? [model] : []})
  } catch (error) {
    console.error(error)
    location.assign(forModel !== undefined ? modelLink.href : '/contacts/')
  }
})

;(() => {
  // Лента техники — прокрутка, клавиатура и перетаскивание.
  const mediaPreference = matchMedia('(prefers-reduced-motion: reduce)');
  if (track) {
    const cards = () => [...track.children];
    const slide = (direction) => {
      const [first, second] = cards();
      if (!second) return;
      const stride = second.offsetLeft - first.offsetLeft;
      const x = track.scrollLeft;
      const limit = track.scrollWidth - track.clientWidth;
      const index = direction < 0 ? Math.ceil((x - 1) / stride) - 1 : Math.floor((x + 1) / stride) + 1;
      track.scrollTo({ left: Math.max(0, Math.min(limit, index * stride)), behavior: mediaPreference.matches ? 'instant' : 'smooth' });
    };
    track.addEventListener('keydown', (e) => {
      if (e.target !== track || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Home' || e.key === 'End') track.scrollLeft = e.key === 'Home' ? 0 : track.scrollWidth;
      else slide(e.key === 'ArrowRight' ? 1 : -1);
    });
    // Перетаскивание мышью (палец и трекпад листают нативно). Во время хода snap выключен, после отпускания —
    // инерция по скорости последних движений и мягкий доезд к ближайшей карточке; клик после хода > 5 px гасится.
    const snapTo = (x) => {
      const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      const limit = track.scrollWidth - track.clientWidth;
      const points = cards().map((c) => c.offsetLeft - pad).concat(limit);
      const target = points.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), 0);
      return Math.max(0, Math.min(limit, target));
    };
    let drag = null;
    let moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, left: track.scrollLeft, t: e.timeStamp, v: 0, captured: false };
      moved = false;
    });
    track.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 5) return;
      if (!drag.captured) { track.setPointerCapture(e.pointerId); track.classList.add('is-dragging'); drag.captured = true; }
      moved = true;
      const prev = track.scrollLeft;
      track.scrollLeft = drag.left - dx;
      const dt = Math.max(1, e.timeStamp - drag.t);
      drag.v = .8 * ((track.scrollLeft - prev) / dt) + .2 * drag.v;   // px/мс, сглажено
      drag.t = e.timeStamp;
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { v, captured } = drag;
      drag = null;
      if (!captured) return;
      track.classList.remove('is-dragging');
      const glide = mediaPreference.matches ? 0 : v * 260;          // инерция
      const target = snapTo(track.scrollLeft + glide);
      track.classList.add('is-gliding');                           // доезд без конфликта со snap
      track.scrollTo({ left: target, behavior: mediaPreference.matches ? 'instant' : 'smooth' });
      const restore = () => { track.classList.remove('is-gliding'); };
      if (mediaPreference.matches || Math.abs(target - track.scrollLeft) < 1) restore();
      else if ('onscrollend' in window) track.addEventListener('scrollend', restore, { once: true });
      else setTimeout(restore, 600);
    };
    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', (e) => e.preventDefault());

  }

  // Видео: играют только видимые; reduced-motion — на паузе. Кнопки остановки нет (решение владельца 10.12).
  const videos = Array.from(page.querySelectorAll('.home-hero video'));
  const forest = page.querySelector('.home-hero__film[data-scene="0"] video');
  forest.defaultPlaybackRate = forest.playbackRate = 2;
  const visible = new Set();
  let paused = mediaPreference.matches;
  function syncVideos() {
    videos.forEach((video) => {
      const scene = video.closest('.home-hero__film');
      const inactive = scene && scene.dataset.scene !== scene.closest('.home-hero').dataset.slide;
      if (paused || !visible.has(video) || document.hidden || inactive || video.closest('.is-covered')) {
        video.pause();
      } else if (video.paused) {
        video.play().catch(() => {});
      }
    });
  }
  mediaPreference.addEventListener('change', () => { paused = mediaPreference.matches; syncVideos(); });
  document.addEventListener('visibilitychange', syncVideos);
  page.addEventListener('hero:cover', syncVideos);   // закреплённый hero закрыт контентом (home-reveal.js)
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
    syncVideos();
  }, { threshold: 0.1 });
  videos.forEach((video) => observer.observe(video));
  syncVideos();
})();

// Сюжеты переключаются вручную. Текст, переходы и видео меняются вместе.
(() => {
  const hero = document.querySelector('.home-hero');
  const arrows = document.querySelector('.home-hero-cut .slider-arrows');
  const panels = [...hero.querySelectorAll('[data-panel]')];
  const title = hero.querySelector('h1');
  const titleLink = title.querySelector('a');
  const modelTargets = hero.querySelectorAll('[data-krona-link]');
  function syncModelLinks() {
    for (const link of modelTargets) {
      if (hero.dataset.slide === '0') link.href = modelLink.href;
      else link.removeAttribute('href');
    }
  }
  syncModelLinks();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  function show(step) {
    const focusInPanel = panels[index].contains(document.activeElement) || document.activeElement === titleLink;
    panels[index].hidden = true;
    index = (index + step + panels.length) % panels.length;
    const panel = panels[index];
    panel.hidden = false;
    hero.dataset.slide = panel.dataset.panel;
    const words = panel.dataset.head.split('|');
    syncModelLinks();
    titleLink.firstElementChild.textContent = words[0];
    titleLink.lastElementChild.textContent = words[1];
    arrows.querySelector('b').textContent = String(index+1).padStart(2,'0');
    hero.dispatchEvent(new CustomEvent('hero:cover',{bubbles:true}));
    if (focusInPanel) panel.querySelector('a,button').focus({preventScroll:true});
    if (!reduce.matches) {
      title.getAnimations().filter(a=>a.id==='slide-in').forEach(a=>a.cancel());
      title.animate([{opacity:0,translate:'0 .55rem'},{opacity:1,translate:'0 0'}],{
        id:'slide-in', duration:550, easing:'cubic-bezier(.2,.7,.2,1)'
      });
    }
  }
  arrows.querySelectorAll('button').forEach(b=>b.onclick=()=>show(Number(b.dataset.step)));
  for (const area of [hero,arrows]) area.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault(); show(e.key==='ArrowRight'?1:-1);
  });
  let origin, moved;
  hero.addEventListener('pointerdown', e=>{
    if(!e.isPrimary || e.button!==0)return;
    moved=false;
    origin=[e.clientX,e.clientY];
  });
  hero.addEventListener('pointerup', e=>{
    if(!origin || !e.isPrimary)return;
    const dx=e.clientX-origin[0], dy=e.clientY-origin[1];
    origin=null;
    moved=Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.8;
    if(moved)show(dx<0?1:-1);
  });
  hero.addEventListener('pointercancel',()=>{origin=null});
  hero.addEventListener('click',e=>{
    if(moved && e.detail){e.preventDefault();e.stopPropagation();moved=false}
  },true);

})();

// Анимации главной с общей логикой Reveal.
(() => {
  if (!Reveal.supported) return;
  const wide = window.matchMedia('(min-width: 1025px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  setupReveal();
  function setupReveal() {
    // Ряд (data-reveal-row) появляется целиком, как только в экран вошла любая его плашка:
    // крайняя плашка, видная лишь частью, не остаётся скрытой.
    // Пороги по умолчанию (общий reveal-core.js), те же, что у «Лизинга».
    const rowOf = (item) => {
      const row = item.dataset.revealRow;
      return row ? page.querySelectorAll(`[data-reveal-row="${row}"]`) : item;
    };

    // hero — первый экран: появляется сразу при загрузке (подпись на высоком окне лежит в нижних 10 % и иначе ждала бы прокрутки)
    page.querySelectorAll('.home-hero [data-reveal]').forEach((item) => item.classList.add('is-shown'));
    page.querySelectorAll('[data-reveal]:not(.home-category):not(.home-hero [data-reveal])')
      .forEach((group) => Reveal.observe(group, { group: rowOf(group) }));

    const grid = page.querySelector('.home-categories__grid');
    if (grid) {
      Reveal.observe(grid, { threshold: .2, group: grid.querySelectorAll('.home-category[data-reveal]') });
    }
    page.classList.add('is-reveal-ready');
  }

  // Ссылки и стрелки остаются в потоке даже на низких экранах.
  // Камера отъезжает только у пейзажа и машины.
  const hero = page.querySelector('.home-hero');
  if (!hero) return;
  const layers = [...hero.querySelectorAll('[data-hero-depth]')];
  const fleet = hero.querySelector('.home-hero__stage');
  let raf = 0;
  const update = () => {
    raf = 0;
    const rect = hero.getBoundingClientRect();
    const covered = rect.bottom <= 0;
    if (covered !== hero.classList.contains('is-covered')) {
      hero.classList.toggle('is-covered', covered);
      hero.dispatchEvent(new CustomEvent('hero:cover', { bubbles: true }));
    }
    if (covered) return;
    const y = reduce.matches ? 0 : Math.max(0, -rect.top);
    layers.forEach(el => {
      const depth = wide.matches ? Number(el.dataset.depthWide) : Number(el.dataset.heroDepth);
      el.style.setProperty('--hero-y', (y * (1 - depth)).toFixed(1) + 'px');
    });
    fleet.style.setProperty('--hero-scale', wide.matches ? 1 - .05 * y / rect.height : 1);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  reduce.addEventListener('change', onScroll);
  window.addEventListener('resize', onScroll);
  update();
})();
