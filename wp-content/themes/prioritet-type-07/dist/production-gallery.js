// Горизонтальные галереи площадок, публикаций и машин.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-production-gallery]').forEach(root => {
    const stage = root.querySelector('.production-gallery__stage');
    const slides = Array.from(stage.querySelectorAll('.production-gallery__slide'));
    const count = slides.length;
    if (count < 2) return;

    const prev = root.querySelector('[data-gallery-prev]');
    const next = root.querySelector('[data-gallery-next]');
    const counter = root.querySelector('[data-gallery-current]');
    const wrap = i => (i + count) % count;
    // По два запасных кадра на краях: сосед виден даже во время перехода через начало.
    const extra = 2;
    const duplicate = slide => {
      const copy = slide.cloneNode(true);
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      return copy;
    };
    stage.prepend(...slides.slice(-extra).map(duplicate));
    stage.append(...slides.slice(0, extra).map(duplicate));
    const frames = Array.from(stage.children);
    const move = (i, offset = 0) => `translate3d(${offset - (i + extra) * 100}%,0,0)`;
    let index = 0;
    let drag = null;
    let animation = null;
    let queued = 0;

    let currentFrame;
    function highlight(i) {
      const frame = frames[i + extra];
      if (currentFrame === frame) return;
      currentFrame?.classList.remove('is-current');
      currentFrame = frame;
      currentFrame.classList.add('is-current');
    }

    function select(i) {
      highlight(i);
      frames.forEach(frame => {
        frame.setAttribute('aria-hidden', String(frame.inert || frame !== slides[index]));
      });
      counter.textContent = String(index + 1).padStart(2, '0');
      root.style.setProperty('--progress', (index + 1) / count * 100 + '%');
    }

    function settle() {
      animation?.cancel();
      animation = null;
      root.classList.remove('is-moving');
      stage.style.transform = move(index);
      select(index);
      const step = queued;
      queued = 0;
      if (step) change(step);
    }

    function change(step, offset = 0) {
      if (drag) return;
      if (animation) { queued = step; return; }
      const from = index;
      const to = index + step;
      index = wrap(to);
      if (reduced.matches || !stage.animate) return settle();
      root.classList.add('is-moving');
      select(to);
      animation = stage.animate(
        [{ transform: move(from, offset) }, { transform: move(to) }],
        { duration: step ? 500 : 240, easing: 'ease', fill: 'both' }
      );
      animation.onfinish = settle;
    }

    prev.addEventListener('click', () => change(-1));
    next.addEventListener('click', () => change(1));
    root.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      change(e.key === 'ArrowLeft' ? -1 : 1);
    });

    // Вертикальные жесты остаются у страницы. Вся лента следует за пальцем.
    stage.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || drag || animation) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, width: stage.clientWidth, offset: 0 };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!drag.active) {
        const dy = e.clientY - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        if (Math.abs(dx) <= Math.abs(dy)) { drag = null; return; }
        drag.active = true;
      }
      drag.offset = Math.max(-100, Math.min(100, 100 * dx / drag.width));
      if (reduced.matches) return;
      stage.style.transform = move(index, drag.offset);
      highlight(index - Math.round(drag.offset / 100));
    });
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { offset, active, t, width } = drag;
      drag = null;
      if (!active) return;
      const distance = Math.abs(offset) * width / 100;
      const pass = distance >= Math.min(80, width * .18) || (distance > 22 && e.timeStamp - t < 300);
      change(e.type === 'pointerup' && pass ? -Math.sign(offset) : 0, offset);
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => stage.addEventListener(type, release));
    reduced.addEventListener('change', settle);
    frames.forEach(frame => { frame.hidden = false; });
    root.classList.add('is-ready');
    settle();
  });
})();
