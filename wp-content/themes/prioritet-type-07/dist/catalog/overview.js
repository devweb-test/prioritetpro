import {overviewFor} from "./content.js"
import {featuresFor} from "./features.js"

// Frame the bodywork and the livery, keeping the transparent roof and wheels
// outside the letterforms throughout the movement.
// Crop in percent: focal point x, y and image width relative to the line.
const paint = {
  'ats-6-0-40-5557': [42, 38, 400],
  'ats-3-0-30-jac-n120': [54, 50, 440],
  'ats-3-0-30-jac-n120-m': [72, 69, 360],
  'ats-2-0-40-4-jac-n120': [54, 50, 440],
  'ats-4-0-50-4-63934-3': [18, 44, 440],
  'ats-3-2-40-4-43265': [36, 46, 240],
  'ats-4-0-50-4-63934': [78, 48, 400],
  'ats-4-0-50-4-amt-4x2': [32, 52, 360],
  'ats-5-0-40-4-jac-n200-2': [66, 62, 400],
  'ats-6-0-70-4320-2': [30, 46, 280],
  'ats-3-0-50-4-43502-2k': [80, 46, 400],
  'ats-3-0-50-4-43502-2k-2': [70, 44, 240],
  'ats-6-0-50-43118-2': [22, 44, 440],
  'ats-7-0-70-43118': [84, 44, 400],
  'ats-10-0-70-6520': [92, 40, 360],
  'ats-3-0-50-4-43502-lk-krona': [42, 40, 440],
  'ats-4-0-40-4320-brodo': [12, 22, 280],
  'apt-9-0-100-65222': [8, 38, 440],
  'ap-5000-kamaz-65115': [6, 50, 440],
  'app-sollers-st9': [27.5, 50, 650],
  'app-jac-sunray-2': [74, 62, 280],
  'aps-3-0-50-43265-2': [22, 42, 440],
  'anr-3-0-130-65222-2': [94, 40, 320],
  'pns-110-43118': [64, 32, 320],
  acl: [16, 48, 360],
  'atsl-3-0-50-24-43118': [50, 56, 280],
  al: [26, 60, 440],
  'ppp-38-3-3-100-63934': [78, 58, 280],
  'ppp-48-amt-nv': [60, 22, 440],
  'ppp-48-65222': [34, 52, 360],
  aa: [82, 42, 360],
  'ats-3-0-30-jac-n120-mchs-2': [70, 68, 440]
}

function element(tag, role, text) {
  const part = document.createElement(tag)
  part.className = role === 'item' ? 'machine-specs__item' : 'metric-' + role
  if (text) part.textContent = text
  return part
}

function figure([value, unit, label, prefix]) {
  const item = element('div','item')
  const number = element('dd','value')
  if (prefix) number.append(element('small','unit',prefix), ' ')
  number.append(value)
  if (unit === '°') number.append(unit)
  else if (unit) number.append(' ',element('small','unit',unit))
  item.append(element('dt','label',label), number)
  return item
}

// Keep each catalogue tuple intact. Special equipment stays in its editorial
// order, between the extinguishing system and the crew/chassis readings.
const readingOrder = new Map([
  ['Вода', -3], ['Бак для пены', -2], ['Подача насоса', -1],
  ['Боевой расчёт', 1], ['Колёсная формула', 2], ['Двери кабины', 3],
  ['Мощность двигателя', 4], ['Максимальная скорость', 5],
  ['Полная масса', 6], ['Длина автомобиля', 7], ['Высота автомобиля', 8]
])

function overviewReadings(model, story) {
  // overviewFor already excludes readings duplicated in model.metrics.
  return [...model.metrics, ...story.figures].sort((a, b) =>
    (readingOrder.get(a[2]) ?? 0) - (readingOrder.get(b[2]) ?? 0))
}

// Never assign the full film's URL until the user opens the player.
function mountFilm(root) {
  const strip = root.querySelector('#film')
  const button = strip.querySelector('button')
  const teaser = strip.querySelector('video')
  const dialog = root.querySelector('#film-player')
  const player = dialog.querySelector('video')
  let film
  button.onclick = () => {
    if (!film || dialog.open) return
    teaser.pause()
    dialog.showModal()
    window.lenis?.stop()
    player.poster = film.poster
    player.src = film.full
    player.play().catch(() => {}) // Native controls stay available if playback is blocked.
  }
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('close', () => {
    player.pause()
    player.removeAttribute('src')
    player.removeAttribute('poster')
    player.load()
    window.lenis?.start()
  })
  return (model, next) => {
    if (dialog.open) dialog.close()
    film = next
    strip.hidden = !film
    if (!film) {
      teaser.removeAttribute('poster')
      return
    }
    const title = model.name + ' ' + model.base
    dialog.setAttribute('aria-label','Фильм — ' + title)
    button.setAttribute('aria-label','Посмотреть видео — ' + title + ', ' + film.duration)
    button.querySelector('.machine-film__duration').textContent = film.duration
    teaser.poster = film.poster
    return {zone:strip, video:teaser, source:film.preview, threshold:.35}
  }
}

export function mountOverview(root) {
  const copy = root.querySelector('#overview p')
  const metrics = document.createElement('dl')
  metrics.className = 'machine-specs machine-intro__figures'
  metrics.setAttribute('aria-label','Основные характеристики')
  copy.parentElement.after(metrics)
  const features = root.querySelector('#features')
  const setFilm = mountFilm(root)
  const slogan = features.querySelector('.slogan')
  const slider = features.querySelector('.vslider')
  const stage = slider.querySelector('.vslider__stage')
  const template = stage.querySelector('.vslider__slide').cloneNode(true)
  template.classList.remove('is-current')
  // A local still can have a matching silent clip. The existing photograph
  // remains the fallback for reduced motion, load errors or blocked autoplay.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clips = new Map()
  const eligible = item => item.visible && !document.hidden && !root.hidden &&
    !reduced.matches && !document.querySelector('dialog[open]') &&
    (!item.zone.classList.contains('vslider__slide') || item.zone.classList.contains('is-current'))
  const syncClip = item => {
    const {video} = item
    if (!eligible(item)) {
      clearTimeout(item.timer)
      item.timer = 0
      video.pause()
      if (reduced.matches) video.classList.remove('is-playing')
      return
    }
    if (!video.paused || item.timer) return
    // Passing a slide on the way to an anchor must not start a download.
    item.timer = setTimeout(() => {
      item.timer = 0
      if (!eligible(item)) return
      if (!video.hasAttribute('src')) video.src = item.source
      video.play().catch(() => {})
    }, video.hasAttribute('src') ? 0 : 240)
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = clips.get(entry.target)
      if (!item) continue
      item.visible = entry.intersectionRatio >= item.threshold
      syncClip(item)
    }
  }, {threshold:[.35,.7]})
  const syncClips = () => clips.forEach(syncClip)
  const active = new MutationObserver(syncClips)
  const covers = new MutationObserver(syncClips)
  for (const dialog of document.querySelectorAll('dialog'))
    covers.observe(dialog,{attributes:true,attributeFilter:['open']})
  covers.observe(root,{attributes:true,attributeFilter:['hidden']})
  function watch(item) {
    clips.set(item.zone,item)
    observer.observe(item.zone)
  }
  reduced.addEventListener('change', syncClips)
  document.addEventListener('visibilitychange', syncClips)
  return model => {
    const story = overviewFor(model)
    const figures = overviewReadings(model, story)
    const details = featuresFor(model, story)
    copy.textContent = story.description
    metrics.replaceChildren(...figures.map(figure))
    metrics.hidden = !figures.length
    observer.disconnect()
    active.disconnect()
    clips.forEach(({video, timer}) => {
      clearTimeout(timer)
      video.pause()
      video.removeAttribute('src')
      video.load()
    })
    clips.clear()
    const preview = setFilm(model,story.film)
    if (preview) watch(preview)
    features.hidden = !details.length
    if (!features.hidden) {
      const [x,y,size] = paint[model.key] || [50,50,280]
      const photo = new URL(model.hero, document.baseURI)
      slogan.style.setProperty('--slogan-photo','url("' + photo.href + '")')
      slogan.style.setProperty('--detail-x',x + '%')
      slogan.style.setProperty('--detail-size',size + '%')
      slogan.style.setProperty('--slogan-bg-y',y + '%')
      document.dispatchEvent(new Event('slogan:change'))
    }
    slider.style.setProperty('--vslider-count', details.length)
    const slides = details.map(({headline, detail, alt, category, example, poster, clip, view, position, zoom}) => {
      const slide = template.cloneNode(true)
      const image = slide.querySelector('img')
      if (view) slide.dataset.view = view
      const shot = slide.querySelector('.vslider__shot')
      if (position) shot.style.setProperty('--shot-focus', position)
      if (zoom) shot.style.setProperty('--shot-scale', zoom)
      const label = slide.querySelector('.vslider__category')
      if (category) label.textContent = category
      else label.remove()
      if (example) {
        const caption = document.createElement('span')
        caption.className = 'caption caption--white vslider__credit'
        caption.textContent = example
        slide.querySelector('.vslider__media').append(caption)
      }
      slide.querySelector('.vslider__heading').textContent = headline
      slide.querySelector('.vslider__text').textContent = detail
      image.alt = alt
      image.src = poster
      if (clip) {
        const video = document.createElement('video')
        video.setAttribute('aria-hidden','true')
        video.muted = video.playsInline = true
        video.preload = 'none'
        video.onplaying = () => { if (!video.paused) video.classList.add('is-playing') }
        video.onerror = () => video.classList.remove('is-playing')
        image.after(video)
        watch({zone:slide,video,source:clip,threshold:.7})
        active.observe(slide,{attributes:true,attributeFilter:['class']})
      }
      return slide
    })
    stage.replaceChildren(...slides)
    slider.dispatchEvent(new Event('vslider:change'))
  }
}
