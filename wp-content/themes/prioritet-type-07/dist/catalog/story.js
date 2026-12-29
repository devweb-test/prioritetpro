import {mountOverview} from "./overview.js"

function mountManagerArt(block, button) {
    var path = block.querySelector('.next-page__path');
    var fromD = block.getAttribute('data-morph-from');
    var target = block.getAttribute('data-morph-to');
    if (!path || !fromD || !target) { return; }

    var DUR = 1200;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var NUM = /-?\d*\.?\d+/g;
    var a = fromD.match(NUM).map(Number), b = target.match(NUM).map(Number);
    var parts = fromD.split(NUM);
    if (a.length !== b.length) { return; }
    var restD = path.getAttribute('d');

    var progress = 0, raf = null, from = 0, to = 0, t0 = 0;
    function bezier(p1x, p1y, p2x, p2y) {
      function curve(t, a, b) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; }
      return function (x) {
        var lo = 0, hi = 1, mid, i;
        for (i = 0; i < 20; i++) {
          mid = (lo + hi) / 2;
          if (curve(mid, p1x, p2x) < x) { lo = mid; } else { hi = mid; }
        }
        return curve(mid, p1y, p2y);
      };
    }
    var ease = bezier(.165, .84, .44, 1);

    function paint(p) {
      if (p <= 0) { path.setAttribute('d', restD); return; }
      if (p >= 1) { path.setAttribute('d', target); return; }
      var out = parts[0], i;
      for (i = 0; i < a.length; i++) { out += (a[i] + (b[i] - a[i]) * p).toFixed(2) + parts[i + 1]; }
      path.setAttribute('d', out);
    }

    function animate(next) {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      if (reduced.matches) { progress = next; paint(progress); return; }
      from = progress; to = next; t0 = 0;
      function step(ts) {
        if (!t0) { t0 = ts; }
        var k = Math.min(1, (ts - t0) / DUR);
        progress = from + (to - from) * ease(k);
        paint(progress);
        if (k < 1) { raf = requestAnimationFrame(step); } else { raf = null; progress = to; paint(progress); }
      }
      raf = requestAnimationFrame(step);
    }

    var hovering = false, focusing = false;
    function sync() { animate(hovering || focusing ? 1 : 0); }

    // One hover zone for title + arrow: no gap between them, no enter/leave flicker.
    var link = button;
    if (link) {
      link.addEventListener('pointerenter', function () { hovering = true; sync(); });
      link.addEventListener('pointerleave', function () { hovering = false; sync(); });
      link.addEventListener('focus', function () { focusing = button.matches(':focus-visible'); sync(); });
      link.addEventListener('blur', function () { focusing = false; sync(); });
    }
    paint(0);
}

export function storyRenderer(root, results) {
  const overview = mountOverview(root)
  const manager = root.querySelector('#manager')
  mountManagerArt(manager.querySelector('.next-page__art'), manager.querySelector('[data-doc="КП"]'))
  const list = root.querySelector('#warranty .chassis__list')
  const note = root.querySelector('[data-warranty-copy]')
  const rows = new Map(Array.from(list.children, row => {
    const make = row.querySelector('img').getAttribute('src').split('chassis-').pop().split('.')[0]
    return [row.dataset.warrantyModel || make, row]
  }))
  const ribbon = root.querySelector('.card-ribbon')
  bindRibbon(ribbon)
  const catalog = Array.from(results.page.querySelectorAll('.catalog-grid__link'), results.vehicle)
  function render(m) {
    overview(m)
    const brand = rows.get(m.key) || rows.get(m.make)
    list.replaceChildren(...[brand, rows.get('prioritet')].filter(Boolean))
    note.hidden = !!brand
    note.textContent = brand ? '' : 'Гарантия завода «Приоритет» распространяется на надстройку и оборудование. Условия гарантии на шасси ' + m.base + ' уточняйте у отдела продаж.'
    // Keep an active selection if the recommendation belongs to that selection.
    const score = other => 8 * (m.category === other.category) + 4 * results.links.includes(other.link) +
      2 * (m.make === other.make) + Number(other.stock)
    const candidates = catalog.filter(other => other !== m).sort((a,b) => score(b) - score(a))
    ribbon.replaceChildren(...candidates.slice(0,6).map(other => {
      const item = document.createElement('li')
      item.className = 'machine-related__item'
      const link = document.createElement('a')
      link.className = 'machine-related__link'
      link.href = (window.OFFLINE_ROUTE_PATH||window.OFFLINE_ORIGINAL_PATH) + (results.links.includes(other.link) ? results.search : '') + '#' + other.key
      const card = other.link.querySelector('article').cloneNode(true)
      link.setAttribute('aria-label',other.name+' [ '+other.base+' ]')
      link.append(card)
      item.append(link)
      return item
    }))
    ribbon.scrollLeft = 0
  }
  return render
}

// Match the stock ribbon on the home page. Let the browser handle touch and trackpad.
function bindRibbon(track) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const slideTo = x => track.scrollTo({left:x,behavior:reduced.matches ? 'instant' : 'smooth'})
  let drag, moved = false
  track.addEventListener('keydown', e => {
    if (e.target !== track || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return
    const [a,b] = track.children
    if (!b) return
    e.preventDefault()
    const step = b.offsetLeft - a.offsetLeft
    const i = e.key === 'ArrowLeft' ? Math.ceil((track.scrollLeft-1)/step)-1 : Math.floor((track.scrollLeft+1)/step)+1
    slideTo(e.key === 'Home' ? 0 : e.key === 'End' ? track.scrollWidth : i*step)
  })
  track.addEventListener('dragstart', e => e.preventDefault())
  track.addEventListener('pointerdown', e => {
    moved = false
    if (e.pointerType === 'mouse' && e.button === 0)
      drag = {id:e.pointerId,x:e.clientX,left:track.scrollLeft,t:e.timeStamp,v:0}
  })
  track.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId || !(e.buttons & 1)) return
    const dx = e.clientX-drag.x
    if (!moved && Math.abs(dx)<5) return
    if (!moved) {
      track.setPointerCapture(e.pointerId)
      track.classList.add('is-dragging')
      moved = true
    }
    const last = track.scrollLeft
    track.scrollLeft = drag.left - dx
    drag.v = .8*(track.scrollLeft-last)/Math.max(1,e.timeStamp-drag.t) + .2*drag.v
    drag.t = e.timeStamp
  })
  const end = e => {
    if (drag?.id !== e.pointerId) return
    const {v,t} = drag
    drag = null
    if (!moved) return
    const x = track.scrollLeft + (reduced.matches || e.timeStamp-t>100 ? 0 : v*260)
    const limit = track.scrollWidth-track.clientWidth
    const start = track.firstElementChild.offsetLeft
    const targets = Array.from(track.children,c => Math.min(limit,c.offsetLeft-start))
    const nearest = targets.reduce((a,b) => Math.abs(x-a)<Math.abs(x-b) ? a : b)
    slideTo(nearest)
    track.classList.remove('is-dragging')
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) track.addEventListener(type,end)
  track.addEventListener('click', e => {
    if (moved && e.detail) { e.preventDefault(); e.stopPropagation(); moved=false }
  },true)
}
